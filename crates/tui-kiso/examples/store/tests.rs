use chrono::NaiveDate;
use ratatui::{
    buffer::Buffer,
    crossterm::event::{KeyCode, KeyEvent, KeyModifiers},
    layout::Rect,
};

use super::{
    action::{Action, Panel, Plot, Route},
    app::{shop_accent, Store},
    data::MONTHS,
    layout::Layout,
    scene::{surface::Surface, Scene},
};
use crate::Screen;

fn store(screen: Screen) -> Store {
    Store::new(
        screen,
        shop_accent(),
        true,
        NaiveDate::from_ymd_opt(2026, 12, 12),
        None,
    )
}

fn text(app: &Store) -> (String, Layout) {
    let mut buffer = Buffer::empty(Rect::new(0, 0, 120, 42));
    let (_, layout) = Scene::new(Surface::text_target(&mut buffer, app.theme()), app, false).draw();
    let rows = buffer
        .content()
        .chunks(120)
        .map(|row| row.iter().map(|cell| cell.symbol()).collect::<String>());
    (rows.collect::<Vec<_>>().join("\n"), layout)
}

fn send(app: &mut Store, code: KeyCode, modifiers: KeyModifiers) {
    let (_, layout) = text(app);
    app.key(KeyEvent::new(code, modifiers), &layout);
}

#[test]
fn refresh_keeps_pinned_samples_and_both_fixed_ranges() {
    let pin = NaiveDate::from_ymd_opt(2024, 4, 12).unwrap();
    let mut app = Store::new(Screen::Dashboard, shop_accent(), true, Some(pin), None);
    let dates = |app: &Store, plot| {
        app.slice(plot)
            .iter()
            .map(|sample| sample.date)
            .collect::<Vec<_>>()
    };
    send(&mut app, KeyCode::Char('c'), KeyModifiers::NONE);
    app.select_range(Plot::Orders, 2, 4);
    let stock = dates(&app, Plot::Stock);

    send(&mut app, KeyCode::Char('o'), KeyModifiers::NONE);
    send(&mut app, KeyCode::Char(' '), KeyModifiers::NONE);
    let orders = dates(&app, Plot::Orders);
    send(&mut app, KeyCode::Char('f'), KeyModifiers::NONE);
    assert_eq!(orders, dates(&app, Plot::Orders));
    assert_eq!(app.timeline().last().unwrap().date, pin);

    let (_, layout) = text(&app);
    let button = layout.focus_area(Action::Refresh).unwrap();
    let hit = layout.hit([button.x + button.w / 2., button.y + button.h / 2.]);
    assert_eq!(hit, Some(Action::Refresh));
    app.apply(hit.unwrap(), layout.narrow);
    assert!(text(&app).0.contains("Shop activity refreshed."));
    assert_eq!(orders, dates(&app, Plot::Orders));

    send(&mut app, KeyCode::Char('c'), KeyModifiers::NONE);
    assert_eq!(stock, dates(&app, Plot::Stock));
}

#[test]
fn warning_routes_to_its_record_and_only_a_save_clears_it() {
    let mut app = store(Screen::Dashboard);
    send(&mut app, KeyCode::Char('1'), KeyModifiers::NONE);
    assert_eq!(app.route(), Route::Detail);
    assert_eq!(app.product().sku, "SMK-0303");
    send(&mut app, KeyCode::Char('e'), KeyModifiers::NONE);
    for _ in 0..3 {
        send(&mut app, KeyCode::Tab, KeyModifiers::NONE);
    }
    assert_eq!(app.focus(), Some(Action::ProductField(4)));
    send(&mut app, KeyCode::Char('u'), KeyModifiers::CONTROL);
    app.paste("51");
    assert!(text(&app).0.contains("Unsaved changes"));
    app.apply(Action::Discard, false);
    assert!(app
        .attention()
        .any(|(_, record)| record.sku == app.product().sku));
    app.apply(Action::ProductField(4), false);
    send(&mut app, KeyCode::Char('u'), KeyModifiers::CONTROL);
    app.paste("51");
    send(&mut app, KeyCode::Char('s'), KeyModifiers::CONTROL);
    send(&mut app, KeyCode::Esc, KeyModifiers::NONE);
    send(&mut app, KeyCode::Esc, KeyModifiers::NONE);
    let (shown, _) = text(&app);
    assert_eq!(app.route(), Route::Overview);
    assert!(shown.contains("2 of 7 products need attention"));
    assert!(!shown.contains("SMK-0303"));
}

#[cfg(feature = "graphics")]
#[test]
fn attention_heading_leaves_the_entire_products_link_clickable() {
    let app = store(Screen::Dashboard);
    for width in [1280., 1998.] {
        let (_, layout) = Scene::new(
            Surface::pixel_target(width, 1152., app.theme()),
            &app,
            false,
        )
        .draw();
        let link = layout.focus_area(Action::AllProducts).unwrap();
        for fraction in [0.1, 0.5, 0.9] {
            let point = [link.x + link.w * fraction, link.y + link.h / 2.];
            assert_eq!(layout.hit(point), Some(Action::AllProducts));
        }
    }
}

#[test]
fn searches_and_invalid_create_keep_the_record_selection_and_draft() {
    let mut app = store(Screen::List);
    app.apply(Action::Search, true);
    app.paste("smk-0303");
    assert_eq!(app.rows(), [2]);
    app.apply(Action::Clear, true);
    app.apply(Action::Search, true);
    app.paste("no such product");
    assert!(text(&app).0.contains("No product matches this search."));
    app.apply(Action::Clear, true);
    app.apply(Action::Search, true);
    app.paste("grappling");
    assert_eq!(app.rows(), [3]);
    send(&mut app, KeyCode::Enter, KeyModifiers::NONE);
    send(&mut app, KeyCode::Enter, KeyModifiers::NONE);
    assert_eq!(app.product().sku, "GRP-0015");
    app.apply(Action::Tab(1), true);
    assert!(text(&app).0.contains("Delivery from the supplier"));
    app.apply(Action::Tab(2), true);
    assert!(text(&app).0.contains("Returned"));
    app.apply(Action::Go(Route::Create), true);
    app.paste("Training gear");
    app.apply(Action::ProductField(1), true);
    app.paste("SMK-0303");
    app.apply(Action::ProductField(3), true);
    app.paste("18.5");
    app.apply(Action::Save, true);
    assert_eq!(
        app.draft_fields()[1].error.as_deref(),
        Some("Another product uses this SKU.")
    );
    assert_eq!(app.draft_fields()[0].value(), "Training gear");
    send(&mut app, KeyCode::Char('u'), KeyModifiers::CONTROL);
    app.paste("TRN-0199");
    app.apply(Action::Save, true);
    assert_eq!(app.route(), Route::Detail);
    assert_eq!(app.product().sku, "TRN-0199");
    assert_eq!(
        app.sold_products()
            .into_iter()
            .filter(|p| p.sku == "TRN-0199")
            .count(),
        1
    );
}

#[test]
fn charts_share_date_inspection_and_keep_ranges_when_expanded() {
    let mut app = store(Screen::Charts);
    app.apply(Action::Preset(0), false);
    app.inspect(Plot::Orders, 1);
    assert_eq!(app.slice(Plot::Orders)[1].values, [13, 0, 0]);
    assert_eq!(
        app.slice(Plot::Orders)[1].date,
        app.slice(Plot::Stock)[1].date
    );
    assert_eq!(
        [app.inspected(Plot::Orders), app.inspected(Plot::Stock)],
        [Some(1), Some(1)]
    );
    app.apply(Action::Expand(Plot::Stock), false);
    send(&mut app, KeyCode::Esc, KeyModifiers::NONE);
    assert_eq!(app.focus(), Some(Action::Expand(Plot::Stock)));
    assert_eq!(app.slice(Plot::Orders).len(), 7);
    send(&mut app, KeyCode::Char('y'), KeyModifiers::NONE);
    assert_eq!(app.focus(), Some(Action::Panel(Panel::Systems)));
    app.select_range(Plot::Orders, 2, 4);
    assert_eq!(app.slice(Plot::Orders).len(), 3);
    app.apply(Action::Range, false);
    app.apply(Action::RangeField(0), false);
    send(&mut app, KeyCode::Char('u'), KeyModifiers::CONTROL);
    app.paste("now-13d");
    app.apply(Action::RangeField(1), false);
    send(&mut app, KeyCode::Char('u'), KeyModifiers::CONTROL);
    app.paste("now");
    app.apply(Action::RangeApply, false);
    assert_eq!(app.slice(Plot::Orders).len(), 13);
}

#[cfg(feature = "graphics")]
#[test]
fn shop_systems_stays_reachable_as_the_pixel_viewport_changes() {
    use super::scene::Target;

    let action = Action::Panel(Panel::Systems);
    for (width, height) in [
        (390., 844.),
        (1000., 800.),
        (1023., 800.),
        (1024., 800.),
        (1280., 800.),
        (1440., 800.),
    ] {
        let mut app = store(Screen::Charts);
        let view = |app: &Store, height, preview| {
            Scene::new(
                Surface::pixel_target(width, height, app.theme()),
                app,
                preview,
            )
            .draw()
        };
        let (_, start) = view(&app, height, false);
        app.key(
            KeyEvent::new(KeyCode::Char('y'), KeyModifiers::NONE),
            &start,
        );
        assert_eq!(app.focus(), Some(action));
        app.reveal(&start);
        let (_, focused) = view(&app, height, false);
        let heading = focused.focus_area(action).unwrap();
        assert!(heading.y >= focused.top && heading.bottom() <= focused.bottom);
        assert_eq!(
            focused.hit([heading.x + 16., heading.y + 16.]),
            Some(action)
        );
        app.key(KeyEvent::new(KeyCode::End, KeyModifiers::NONE), &focused);
        let (target, end) = view(&app, height, false);
        assert_eq!(app.scroll_top(), end.scroll_limit());
        let Target::Pixels(svg, ..) = target else {
            unreachable!()
        };
        assert!(svg.finish().contains(">redis:7</text>"));

        let app = store(Screen::Charts);
        let (_, preview) = view(&app, height, true);
        let full_height = height + preview.scroll_limit().ceil();
        let (target, full) = view(&app, full_height, true);
        assert_eq!(full.scroll_limit(), 0.);
        let Target::Pixels(svg, ..) = target else {
            unreachable!()
        };
        let markup = svg.finish();
        for (label, count) in [
            ("build", 1),
            (":8000", 1),
            ("deploy", 2),
            ("DATABASE_URL", 1),
            ("REDIS_URL", 1),
        ] {
            assert_eq!(
                markup.matches(&format!(">{label}</text>")).count(),
                count,
                "{label} at {width}px"
            );
        }
        println!(
            "{width:4.0}px panel=({:.0},{:.0}) full screenshot={full_height:.0}px scroll={:.0}px",
            heading.x,
            heading.y,
            end.scroll_limit()
        );
    }
}

#[test]
fn expanded_chart_scrolls_to_exact_values_without_resizing() {
    let mut app = store(Screen::Dashboard);
    app.apply(Action::Expand(Plot::Orders), false);
    app.apply(Action::Exact(Plot::Orders), false);
    let (_, start) = text(&app);
    send(&mut app, KeyCode::PageDown, KeyModifiers::NONE);
    let (visible, after) = text(&app);
    assert_eq!(start.scroll_limit(), after.scroll_limit());
    assert!(visible.contains("Timestamp"));
    assert!(visible.contains("Returns"));
}

#[test]
fn reports_keep_selection_and_show_the_actual_month() {
    let mut app = store(Screen::Reports);
    send(&mut app, KeyCode::Down, KeyModifiers::NONE);
    send(&mut app, KeyCode::Enter, KeyModifiers::NONE);
    assert_eq!(app.route(), Route::Report);
    assert_eq!(MONTHS[app.month()].id, "2026-08");
    assert!(text(&app).0.contains("$57.31"));
    assert_eq!(MONTHS[app.month()].samples().len(), 31);
    send(&mut app, KeyCode::Esc, KeyModifiers::NONE);
    assert_eq!(app.focus(), Some(Action::Month(1)));
}

#[cfg(feature = "graphics")]
#[test]
fn calendar_labels_fit_in_the_compact_picker() {
    use super::scene::Target;

    let mut app = store(Screen::Charts);
    app.apply(Action::Range, true);
    app.apply(Action::RangeCalendar(0), true);
    let (target, _) =
        Scene::new(Surface::pixel_target(390., 844., app.theme()), &app, false).draw();
    let Target::Pixels(svg, _) = target else {
        unreachable!()
    };
    let markup = svg.finish();
    for day in ["09-13", "09-16", "10-22"] {
        assert!(markup.contains(&format!(">{day}</text>")), "{day}");
    }
}

#[cfg(feature = "graphics")]
#[test]
fn products_keep_the_intended_target_at_the_compact_boundary() {
    use super::scene::Target;

    let mut app = store(Screen::List);
    for (width, full) in [
        (390., false),
        (640., false),
        (641., true),
        (1000., true),
        (1280., true),
        (1440., true),
    ] {
        let (target, layout) =
            Scene::new(Surface::pixel_target(width, 800., app.theme()), &app, true).draw();
        let Target::Pixels(svg, _) = target else {
            unreachable!()
        };
        let contents = svg.finish();
        assert_eq!(contents.contains(">SKU</text>"), full);
        assert_eq!(contents.contains(">PRICE</text>"), full);
        for name in ["PRODUCT", "STOCK", "STATUS"] {
            assert!(
                contents.contains(&format!(">{name}</text>")),
                "{name} at {width}px"
            );
        }
        let row = layout.focus_area(Action::Product(2)).unwrap();
        let point = [row.x + row.w * 0.5, row.y + row.h * 0.5];
        let action = layout.hit(point);
        assert_eq!(action, Some(Action::Product(2)));
        println!(
            "Products {width:4.0}px columns={} SMK-0303=({:.0},{:.0}) {:.0}x{:.0}",
            if full { 5 } else { 3 },
            row.x,
            row.y,
            row.w,
            row.h
        );
        app.apply(action.unwrap(), layout.narrow);
        assert!(app.title().contains("Smoke bomb"));
        app = store(Screen::List);
    }
}

#[cfg(feature = "graphics")]
fn hybrid(
    app: &Store,
    width: u16,
    height: u16,
    zoom: i8,
) -> (Buffer, Vec<tui_kiso::graphics::Region>, Layout) {
    let mut cells = Buffer::empty(Rect::new(0, 0, width, height));
    let mut regions = Vec::new();
    let surface = Surface::hybrid_target(&mut cells, app.theme(), &mut regions, zoom);
    let (_, layout) = Scene::new(surface, app, false).draw();
    (cells, regions, layout)
}

#[cfg(feature = "graphics")]
#[test]
fn hybrid_charts_share_the_visible_plot_with_mouse_and_keyboard() {
    use super::layout::CELL;
    use ratatui::buffer::CellDiffOption;

    let mut app = store(Screen::Charts);
    for zoom in [-4, 0, 6] {
        let (cells, regions, layout) = hybrid(&app, 120, 36, zoom);
        let orders = regions[0].area;
        let y = (f32::from(orders.top()) + 0.5) * CELL[1];
        let at = |col: u16| layout.plot([(f32::from(col) + 0.5) * CELL[0], y]);
        assert_eq!(at(orders.left()), Some((Plot::Orders, 0)));
        assert_eq!(at(orders.right() - 1), Some((Plot::Orders, 29)));
        assert_eq!(at(orders.left() - 1), None);
        for region in &regions {
            assert!(region.area.bottom() < cells.area.bottom());
            assert!(region
                .area
                .positions()
                .all(|p| cells[p].diff_option == CellDiffOption::Skip));
        }
    }
    app.inspect(Plot::Orders, 0);
    let (cells, regions, _) = hybrid(&app, 222, 64, 0);
    assert_eq!(regions.len(), 3);
    let text: String = cells.content().iter().map(|c| c.symbol()).collect();
    assert!(text.contains("2026-11-13 Orders 11 Returns 1"));
    assert!(text.contains("2026-11-13 Throwing 224 Footwear 35 Vanishing 29"));
    app.apply(Action::Help, false);
    assert!(hybrid(&app, 222, 64, 0).1.is_empty());
}

#[cfg(feature = "graphics")]
#[test]
fn hybrid_plots_yield_to_floating_controls() {
    use super::action::Overlay;

    for (action, overlay) in [
        (Action::RangeCalendar(0), Overlay::Calendar(0)),
        (Action::Account, Overlay::Account),
        (Action::Sidebar, Overlay::Drawer),
    ] {
        let mut app = store(Screen::Charts);
        let (_, regions, layout) = hybrid(&app, 80, 36, 0);
        assert!(layout.narrow);
        assert!(!regions.is_empty());
        if matches!(action, Action::RangeCalendar(_)) {
            app.apply(Action::Range, layout.narrow);
        }
        app.apply(action, layout.narrow);
        assert_eq!(app.overlay(), Some(overlay));
        assert!(hybrid(&app, 80, 36, 0).1.is_empty());
    }
}

#[cfg(feature = "graphics")]
#[test]
fn hybrid_sku_cells_hit_the_rendered_row_and_keep_the_draft() {
    use super::layout::CELL;
    for screen in [Screen::Dashboard, Screen::List] {
        for width in [80, 120, 222] {
            let mut app = store(screen);
            let (cells, _, layout) = hybrid(&app, width, 64, 0);
            let (x, y) = cells
                .content()
                .chunks(width as usize)
                .enumerate()
                .find_map(|(row, line)| {
                    let label: String = line.iter().map(|c| c.symbol()).collect();
                    label
                        .find("Smoke bomb")
                        .map(|i| (label[..i].chars().count(), row))
                })
                .unwrap();
            let hit = layout
                .hit([(x as f32 + 0.5) * CELL[0], (y as f32 + 0.5) * CELL[1]])
                .unwrap();
            app.apply(hit, layout.narrow);
            assert_eq!(app.product().sku, "SMK-0303");
            app.apply(Action::Go(Route::Edit), layout.narrow);
            app.apply(Action::ProductField(0), layout.narrow);
            app.paste("g");
            let (cells, regions, _) = hybrid(&app, width, 36, 0);
            assert!(regions.is_empty());
            let text: String = cells.content().iter().map(|c| c.symbol()).collect();
            assert!(text.contains("Smoke bomb, greyg"));
        }
    }
}
