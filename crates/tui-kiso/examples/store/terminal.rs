use std::io;

use chrono::NaiveDate;
use ratatui::crossterm::{
    event::{
        DisableBracketedPaste, DisableMouseCapture, EnableBracketedPaste, EnableMouseCapture,
        Event, KeyCode, KeyEvent, KeyEventKind, KeyModifiers, MouseButton, MouseEventKind,
    },
    execute,
};
use tui_kiso::{set_background, set_foreground, Accent};

#[cfg(feature = "graphics")]
use super::action::Route;
use super::action::{Action, Panel, Plot};
use super::app::Store;
use super::layout::{Layout, CELL};
use super::scene::surface::Surface;
use super::scene::Scene;
#[cfg(feature = "graphics")]
use super::scene::Target;
use crate::Screen;

#[cfg(feature = "graphics")]
use ratatui::crossterm::event::{
    KeyboardEnhancementFlags, PopKeyboardEnhancementFlags, PushKeyboardEnhancementFlags,
};
#[cfg(feature = "graphics")]
use tui_kiso::graphics::{Graphics, Region, Svg, TerminalInput};

#[cfg(not(feature = "graphics"))]
struct TerminalInput;

#[cfg(not(feature = "graphics"))]
impl TerminalInput {
    fn read(&mut self) -> io::Result<Event> {
        ratatui::crossterm::event::read()
    }

    fn poll(&mut self) -> io::Result<bool> {
        ratatui::crossterm::event::poll(std::time::Duration::ZERO)
    }
}

#[derive(Clone, Copy, PartialEq, Eq)]
pub(crate) enum Mode {
    Pixels,
    Hybrid,
    Text,
}

pub(crate) fn run(
    first: Screen,
    accent: Accent,
    light: bool,
    mode: Mode,
    today: Option<NaiveDate>,
) -> io::Result<()> {
    let mut terminal = ratatui::try_init()?;
    #[cfg(feature = "graphics")]
    let mut enhanced_keys = false;
    let result = (|| {
        #[cfg(feature = "graphics")]
        let mut input = TerminalInput::new()?;
        #[cfg(not(feature = "graphics"))]
        let mut input = TerminalInput;
        #[cfg(feature = "graphics")]
        let mut detect = |input: &mut TerminalInput| -> io::Result<_> {
            let graphics = input.detect_graphics()?;
            if graphics
                .as_ref()
                .is_some_and(Graphics::supports_keyboard_enhancement)
            {
                execute!(
                    io::stdout(),
                    PushKeyboardEnhancementFlags(
                        KeyboardEnhancementFlags::DISAMBIGUATE_ESCAPE_CODES
                    )
                )?;
                enhanced_keys = true;
            }
            Ok(graphics)
        };
        #[cfg(feature = "graphics")]
        let (graphics, detect_on_switch) = if mode == Mode::Text {
            (None, Some(detect))
        } else {
            (detect(&mut input)?, None)
        };
        #[cfg(feature = "graphics")]
        let terminal_background = graphics.as_ref().and_then(Graphics::light_background);
        #[cfg(not(feature = "graphics"))]
        let (terminal_background, _) = (None, mode);
        let mut store = Store::new(first, accent, light, today, terminal_background);
        terminal.hide_cursor()?;
        execute!(io::stdout(), EnableMouseCapture, EnableBracketedPaste)?;
        run_loop(
            &mut terminal,
            &mut store,
            &mut input,
            #[cfg(feature = "graphics")]
            graphics,
            #[cfg(feature = "graphics")]
            detect_on_switch,
            #[cfg(feature = "graphics")]
            matches!(mode, Mode::Hybrid),
        )
    })();
    let mut out = io::stdout();
    #[cfg(feature = "graphics")]
    if enhanced_keys {
        let _ = execute!(out, PopKeyboardEnhancementFlags);
    }
    let _ = execute!(out, DisableMouseCapture, DisableBracketedPaste);
    let _ = set_background(&mut out, None);
    let _ = set_foreground(&mut out, None);
    let restore = ratatui::try_restore();
    result.and(restore)
}

enum Drag {
    Plot(Plot, usize),
    Move(Panel, [f32; 2]),
    Resize(Panel, f32),
}

fn run_loop(
    terminal: &mut ratatui::DefaultTerminal,
    store: &mut Store,
    input: &mut TerminalInput,
    #[cfg(feature = "graphics")] mut graphics: Option<Graphics>,
    #[cfg(feature = "graphics")] mut detect_on_switch: Option<
        impl FnOnce(&mut TerminalInput) -> io::Result<Option<Graphics>>,
    >,
    #[cfg(feature = "graphics")] hybrid: bool,
) -> io::Result<()> {
    #[cfg(feature = "graphics")]
    let mut use_pixels = graphics.is_some();
    #[cfg(not(feature = "graphics"))]
    let use_pixels = false;

    let mut shown_graphics = false;
    let mut colors = None;
    let mut redraw = true;
    let mut layout = Layout::default();
    let mut unit = CELL;
    let mut drag = None;
    let mut anchor = None;
    let mut pending = None;
    #[cfg(feature = "graphics")]
    let mut display_scroll = [None; 2];
    let mut zoom = 0_i8;

    while !store.quit() {
        if redraw {
            terminal.autoresize()?;
            let tokens = *store.theme().tokens();
            let next_colors = (tokens.background, tokens.foreground);
            if colors != Some(next_colors) {
                let mut out = io::stdout();
                set_background(&mut out, Some(tokens.background))?;
                set_foreground(&mut out, Some(tokens.foreground))?;
                colors = Some(next_colors);
            }
            #[cfg(feature = "graphics")]
            if let Some(graphics) = &mut graphics {
                if use_pixels && hybrid {
                    unit = CELL;
                    let cell = graphics.cell_pixels();
                    let mut regions = Vec::new();
                    let mut draw = |app: &Store| {
                        draw_hybrid(terminal.current_buffer_mut(), app, &mut regions, zoom)
                    };
                    layout = draw(store);
                    if fit_scroll(store, &layout, anchor.take()) {
                        layout = draw(store);
                    }
                    let result = graphics.present_regions(regions, cell, || {
                        terminal.flush()?;
                        terminal.swap_buffers();
                        Ok(())
                    });
                    if result.is_err() {
                        use_pixels = false;
                        store.apply(Action::GraphicsLost, layout.narrow);
                    }
                    shown_graphics = true;
                } else if use_pixels {
                    let cells = terminal.size()?;
                    let cell = graphics.cell_pixels();
                    let w = f32::from(cells.width) * f32::from(cell[0]);
                    let h = f32::from(cells.height) * f32::from(cell[1]);
                    if w >= 240. && h >= 124. {
                        let scale = (f32::from(cell[1]) / 18. * (1. + f32::from(zoom) / 10.))
                            .min(w / 256.)
                            .min(h / 180.);
                        unit = [f32::from(cell[0]) / scale, f32::from(cell[1]) / scale];
                        let draw = |store: &Store| {
                            let mut overlay = None;
                            let mut surface =
                                Surface::pixel_target(w / scale, h / scale, store.theme());
                            if store.overlay().is_none() {
                                surface = surface.with_overlay(&mut overlay);
                            }
                            let (Target::Pixels(svg, _), next) =
                                Scene::new(surface, store, false).draw()
                            else {
                                unreachable!()
                            };
                            let region = Region {
                                area: cells.into(),
                                svg: svg.finish(),
                                overlay: overlay.map(Svg::finish),
                            };
                            (region, next)
                        };
                        let (mut region, mut next) = draw(store);
                        if fit_scroll(store, &next, anchor.take()) {
                            (region, next) = draw(store);
                        }
                        shown_graphics = true;
                        if graphics
                            .present_regions(vec![region], cell, || Ok(()))
                            .is_ok()
                        {
                            layout = next;
                        } else {
                            use_pixels = false;
                            store.apply(Action::GraphicsLost, next.narrow);
                        }
                    } else {
                        graphics.clear()?;
                        shown_graphics = false;
                    }
                }
                if !use_pixels && shown_graphics {
                    graphics.clear()?;
                    terminal.current_buffer_mut().reset();
                    terminal.resize(terminal.size()?.into())?;
                    shown_graphics = false;
                }
            }
            if !shown_graphics {
                unit = CELL;
                terminal.draw(|frame| {
                    let buf = frame.buffer_mut();
                    let (_, next) =
                        Scene::new(Surface::text_target(buf, store.theme()), store, false).draw();
                    layout = if fit_scroll(store, &next, anchor.take()) {
                        Scene::new(Surface::text_target(buf, store.theme()), store, false)
                            .draw()
                            .1
                    } else {
                        next
                    };
                })?;
            }
        }

        redraw = true;
        let event = match pending.take() {
            Some(event) => event,
            None => input.read()?,
        };
        match event {
            Event::Key(key) if key.kind != KeyEventKind::Release => {
                let ctrl = key.modifiers.contains(KeyModifiers::CONTROL);
                if (key.code == KeyCode::Char('g')
                    && (ctrl || !store.typing())
                    && store.overlay().is_none())
                    || (key.code == KeyCode::Enter && store.focus() == Some(Action::Mode))
                {
                    anchor = toggle_mode(
                        store,
                        &layout,
                        #[cfg(feature = "graphics")]
                        input,
                        #[cfg(feature = "graphics")]
                        &mut graphics,
                        #[cfg(feature = "graphics")]
                        &mut detect_on_switch,
                        #[cfg(feature = "graphics")]
                        &mut use_pixels,
                        #[cfg(feature = "graphics")]
                        &mut display_scroll,
                    )?;
                } else if shown_graphics
                    && (!store.typing() || ctrl)
                    && zoom_key(key.code, &mut zoom)
                {
                    anchor = Some(ScrollAnchor::at(store, &layout));
                    store.show_focus();
                } else {
                    store.key(key, &layout);
                    if store.typing() && field_character(key) {
                        while input.poll()? {
                            match input.read()? {
                                Event::Key(key) if field_character(key) => store.key(key, &layout),
                                next => {
                                    pending = Some(next);
                                    break;
                                }
                            }
                        }
                    }
                }
            }
            Event::Paste(text) if store.typing() => store.paste(&text),
            Event::Mouse(mouse) => {
                let xy = [
                    (f32::from(mouse.column) + 0.5) * unit[0],
                    (f32::from(mouse.row) + 0.5) * unit[1],
                ];
                let step = layout.scroll_step * 3.;
                match mouse.kind {
                    MouseEventKind::ScrollUp | MouseEventKind::ScrollDown => {
                        let up = mouse.kind == MouseEventKind::ScrollUp;
                        if shown_graphics && mouse.modifiers.contains(KeyModifiers::CONTROL) {
                            zoom_key(KeyCode::Char(if up { '+' } else { '-' }), &mut zoom);
                            anchor = Some(ScrollAnchor::at(store, &layout));
                        } else {
                            store.scroll(if up { -step } else { step }, &layout);
                        }
                    }
                    MouseEventKind::Down(MouseButton::Left) => {
                        if let Some((plot, i)) = layout.plot(xy) {
                            drag = Some(Drag::Plot(plot, i));
                            store.apply(Action::PickDate(plot), layout.narrow);
                            store.inspect(plot, i);
                        } else if let Some(action) = layout.hit(xy) {
                            if action == Action::Mode {
                                anchor = toggle_mode(
                                    store,
                                    &layout,
                                    #[cfg(feature = "graphics")]
                                    input,
                                    #[cfg(feature = "graphics")]
                                    &mut graphics,
                                    #[cfg(feature = "graphics")]
                                    &mut detect_on_switch,
                                    #[cfg(feature = "graphics")]
                                    &mut use_pixels,
                                    #[cfg(feature = "graphics")]
                                    &mut display_scroll,
                                )?;
                            } else if let Action::Panel(panel) = action {
                                drag = Some(Drag::Move(panel, xy));
                                store.apply(Action::PaneDrag(panel), layout.narrow);
                            } else if let Action::ResizePanel(panel) = action {
                                drag = Some(Drag::Resize(panel, xy[0]));
                                store.apply(action, layout.narrow);
                            } else {
                                store.apply(action, layout.narrow);
                            }
                        }
                    }
                    MouseEventKind::Up(MouseButton::Left) => {
                        redraw = end_drag(store, &layout, drag.take(), xy);
                    }
                    MouseEventKind::Moved | MouseEventKind::Drag(MouseButton::Left) => {
                        if let Some((plot, i)) = layout.plot(xy) {
                            redraw = store.inspected(plot) != Some(i);
                            store.inspect(plot, i);
                        } else {
                            redraw = false;
                        }
                    }
                    _ => redraw = false,
                }
            }
            Event::Resize(_, _) => {
                anchor = Some(ScrollAnchor::at(store, &layout));
                #[cfg(feature = "graphics")]
                if let Some(graphics) = &mut graphics {
                    graphics.clear()?;
                }
                terminal.resize(terminal.size()?.into())?;
            }
            _ => redraw = false,
        }
    }
    let _ = (use_pixels, &mut shown_graphics);
    #[cfg(feature = "graphics")]
    if let Some(mut graphics) = graphics {
        graphics.clear()?;
    }
    Ok(())
}

fn field_character(key: KeyEvent) -> bool {
    matches!(key.code, KeyCode::Char(_))
        && key.kind != KeyEventKind::Release
        && (key.modifiers - KeyModifiers::SHIFT).is_empty()
}

fn end_drag(store: &mut Store, layout: &Layout, drag: Option<Drag>, xy: [f32; 2]) -> bool {
    match drag {
        Some(Drag::Plot(plot, start)) => {
            let Some((end_plot, end)) = layout.plot(xy) else {
                return false;
            };
            if plot != end_plot || start == end {
                return false;
            }
            store.select_range(plot, start, end);
        }
        Some(Drag::Move(panel, start)) => {
            if (start[0] - xy[0]).hypot(start[1] - xy[1]) < 6. {
                return false;
            }
            let Some((to, after, own_row)) = layout.pane_drop(xy) else {
                return false;
            };
            store.move_panel(panel, to, after, own_row);
        }
        Some(Drag::Resize(panel, start)) => {
            let delta = layout.columns_dragged(xy[0] - start);
            if delta == 0 {
                return false;
            }
            store.resize_panel(panel, delta);
        }
        None => return false,
    }
    true
}

#[derive(Clone, Copy)]
struct ScrollAnchor {
    control: Option<(Action, f32)>,
    fraction: f32,
}

impl ScrollAnchor {
    fn at(app: &Store, layout: &Layout) -> Self {
        let fraction = if layout.scroll_limit() > 0. {
            app.scroll_top() / layout.scroll_limit()
        } else {
            0.
        };
        let control = (app.scroll_top() > 0.)
            .then(|| layout.scroll_anchor())
            .flatten();
        Self { control, fraction }
    }
}

fn fit_scroll(app: &mut Store, layout: &Layout, anchor: Option<ScrollAnchor>) -> bool {
    let before = app.scroll_top();
    if let Some(anchor) = anchor {
        let control = anchor.control.and_then(|(action, offset)| {
            layout
                .focus_area(action)
                .map(|area| before + area.y - layout.top - offset)
        });
        app.set_scroll_top(
            control.unwrap_or(anchor.fraction * layout.scroll_limit()),
            layout.scroll_limit(),
        );
    } else {
        app.set_scroll_top(before, layout.scroll_limit());
    }
    app.reveal(layout) || (app.scroll_top() - before).abs() > 0.1
}

#[cfg(feature = "graphics")]
fn draw_hybrid(
    buffer: &mut ratatui::buffer::Buffer,
    app: &Store,
    regions: &mut Vec<Region>,
    zoom: i8,
) -> Layout {
    buffer.reset();
    regions.clear();
    let surface = Surface::hybrid_target(buffer, app.theme(), regions, zoom);
    Scene::new(surface, app, false).draw().1
}

#[cfg(all(test, feature = "graphics"))]
#[test]
fn hybrid_redraw_after_fitting_scroll_only_skips_final_plot_cells() {
    use ratatui::buffer::{Buffer, CellDiffOption};
    use ratatui::layout::Rect;

    let date = NaiveDate::from_ymd_opt(2026, 12, 12);
    let mut app = Store::new(Screen::Charts, super::app::shop_accent(), true, date, None);
    let mut buffer = Buffer::empty(Rect::new(0, 0, 120, 36));
    let mut regions = Vec::new();
    let layout = draw_hybrid(&mut buffer, &app, &mut regions, 0);
    app.key(KeyCode::Char('y').into(), &layout);
    let layout = draw_hybrid(&mut buffer, &app, &mut regions, 0);
    let first: Vec<_> = regions
        .iter()
        .flat_map(|region| region.area.positions())
        .collect();
    assert!(fit_scroll(&mut app, &layout, None));
    draw_hybrid(&mut buffer, &app, &mut regions, 0);
    let in_final_plot = |pos| regions.iter().any(|region| region.area.contains(pos));
    assert!(first.into_iter().any(|pos| !in_final_plot(pos)));
    for pos in buffer.area.positions() {
        assert_eq!(
            buffer[pos].diff_option == CellDiffOption::Skip,
            in_final_plot(pos)
        );
    }
}

fn zoom_key(code: KeyCode, zoom: &mut i8) -> bool {
    *zoom = match code {
        KeyCode::Char('+' | '=') => (*zoom + 1).min(8),
        KeyCode::Char('-' | '_') => (*zoom - 1).max(-4),
        KeyCode::Char('0') => 0,
        _ => return false,
    };
    true
}

fn toggle_mode(
    store: &mut Store,
    layout: &Layout,
    #[cfg(feature = "graphics")] input: &mut TerminalInput,
    #[cfg(feature = "graphics")] graphics: &mut Option<Graphics>,
    #[cfg(feature = "graphics")] detect_on_switch: &mut Option<
        impl FnOnce(&mut TerminalInput) -> io::Result<Option<Graphics>>,
    >,
    #[cfg(feature = "graphics")] use_pixels: &mut bool,
    #[cfg(feature = "graphics")] display_scroll: &mut [Option<(Route, ScrollAnchor)>; 2],
) -> io::Result<Option<ScrollAnchor>> {
    #[cfg(feature = "graphics")]
    {
        if let Some(detect) = detect_on_switch.take() {
            *graphics = detect(input)?;
        }
        if graphics.is_some() {
            let previous = usize::from(*use_pixels);
            let anchor = ScrollAnchor::at(store, layout);
            display_scroll[previous] = Some((store.route(), anchor));
            *use_pixels ^= true;
            if layout.scroll_limit() <= 0. {
                if let Some((route, saved)) = display_scroll[usize::from(*use_pixels)] {
                    if route == store.route() {
                        return Ok(Some(saved));
                    }
                }
            }
            return Ok(Some(anchor));
        }
    }
    let _ = layout;
    store.apply(Action::GraphicsUnavailable, layout.narrow);
    Ok(None)
}

#[cfg(feature = "graphics")]
pub(crate) fn export_graphics(dir: &std::path::Path, date: Option<NaiveDate>) -> io::Result<usize> {
    use ratatui::{
        buffer::{Buffer, Cell},
        layout::Rect,
    };
    use std::fmt::Write as _;
    use std::fs;
    use tui_kiso::graphics::Rasterizer;
    use tui_kiso::Theme;

    let today =
        date.unwrap_or_else(|| NaiveDate::from_ymd_opt(2026, 12, 12).expect("gallery date"));
    let outputs = [
        ("dashboard-default", Screen::Dashboard),
        ("crud-list", Screen::List),
        ("crud-empty", Screen::List),
        ("crud-detail", Screen::Detail),
        ("crud-detail-stock", Screen::Detail),
        ("crud-detail-orders", Screen::Detail),
        ("crud-create", Screen::Create),
        ("crud-edit", Screen::Detail),
        ("crud-edit-dirty", Screen::Detail),
        ("charts-default", Screen::Charts),
        ("reports-default", Screen::Reports),
        ("report-2026-09", Screen::Report(0)),
        ("report-2026-08", Screen::Report(1)),
        ("report-2026-07", Screen::Report(2)),
    ];
    fs::create_dir_all(dir)?;
    let rasterizer = Rasterizer::default();
    let accent = super::app::shop_accent();
    let themes = [("light", true), ("dark", false)];
    let mut gallery = crate::json::Gallery::new(
        themes.map(|(name, light)| (format!("stone-{name}"), accent.tokens(light))),
        0,
    );
    let mut metadata = format!("{{\n  \"date\": \"{today}\",\n  \"screens\": [\n");
    for (i, (name, screen)) in outputs.into_iter().enumerate() {
        let mut store = Store::new(screen, accent, true, Some(today), None);
        store.preview_state(name);
        let mut text = Buffer::empty(Rect::new(0, 0, 128, 110));
        Scene::new(Surface::text_target(&mut text, store.theme()), &store, true).draw();
        let text: Vec<String> = (0..text.area.height)
            .map(|y| {
                (0..text.area.width)
                    .map(|x| text[(x, y)].symbol())
                    .collect::<String>()
                    .trim_end()
                    .to_owned()
            })
            .collect();
        fs::write(dir.join(format!("{name}.txt")), text.join("\n").trim_end())?;
        let mut dims = Vec::new();
        let mut states = Vec::new();
        for (size, width, viewport) in [("wide", 1280, 800), ("compact", 390, 844)] {
            let (_, layout) = Scene::new(
                Surface::pixel_target(width as f32, viewport as f32, store.theme()),
                &store,
                true,
            )
            .draw();
            let height = viewport + layout.scroll_limit().ceil() as u32;
            let cols = (width as f32 / CELL[0]).round() as u16;
            let rows = (viewport as f32 / CELL[1]).ceil() as u16;
            let mut text = Buffer::empty(Rect::new(0, 0, cols, rows));
            let (_, layout) =
                Scene::new(Surface::text_target(&mut text, store.theme()), &store, true).draw();
            let rows = rows + (layout.scroll_limit() / CELL[1]).ceil() as u16;
            let mut buffers = Vec::new();
            let mut colors = Vec::new();
            for (theme, light) in themes {
                store.change_theme(light);
                let (target, _) = Scene::new(
                    Surface::pixel_target(width as f32, height as f32, store.theme()),
                    &store,
                    true,
                )
                .draw();
                let Target::Pixels(svg, _) = target else {
                    unreachable!()
                };
                fs::write(
                    dir.join(format!("{name}-{size}-{theme}.png")),
                    rasterizer.png(&svg.finish(), width, height)?,
                )?;

                let text_theme = Theme::truecolor(accent.tokens(light));
                let mut buffer = Buffer::empty(Rect::new(0, 0, cols, rows));
                Scene::new(Surface::text_target(&mut buffer, text_theme), &store, true).draw();
                crate::html::opaque(&mut buffer, &text_theme);
                buffers.push(buffer);
                let mut terminal = Cell::default();
                terminal.set_style(text_theme.base());
                colors.push(terminal);
            }
            states.push(gallery.state(size, size, &buffers, &colors, &[], &[]));
            dims.push(format!("\"{size}\": [{width}, {height}]"));
        }
        gallery.page(name, &store.title(), "", states);
        if i > 0 {
            metadata.push_str(",\n");
        }
        write!(metadata, "    {{\"id\": \"{name}\", {}}}", dims.join(", "))
            .expect("format preview");
    }
    metadata.push_str("\n  ]\n}\n");
    fs::write(dir.join("index.json"), metadata)?;
    fs::write(dir.join("text.json"), gallery.finish())?;
    Ok(outputs.len() * 4)
}
