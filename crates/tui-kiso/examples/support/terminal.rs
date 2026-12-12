use super::*;
use ratatui::crossterm::{
    event::{DisableBracketedPaste, DisableMouseCapture, EnableBracketedPaste, EnableMouseCapture},
    execute,
};
use std::io;

pub(super) fn run(terminal: &mut ratatui::DefaultTerminal, app: App, text: bool) -> io::Result<()> {
    let mut out = io::stdout();
    let result = (|| {
        terminal.hide_cursor()?;
        execute!(out, EnableMouseCapture, EnableBracketedPaste)?;
        interactive(terminal, app, text)
    })();
    let _ = execute!(out, DisableMouseCapture, DisableBracketedPaste);
    result
}

fn interactive(
    terminal: &mut ratatui::DefaultTerminal,
    mut app: App,
    text: bool,
) -> io::Result<()> {
    #[cfg(feature = "graphics")]
    let mut input = tui_kiso::graphics::TerminalInput::new()?;
    #[cfg(feature = "graphics")]
    let mut graphics = if text {
        None
    } else {
        input.detect_graphics().unwrap_or_default()
    };
    #[cfg(feature = "graphics")]
    let mut pixels = graphics.is_some();
    #[cfg(feature = "graphics")]
    let mut visible = false;
    #[cfg(not(feature = "graphics"))]
    let _ = text;
    let mut colors = None;
    let mut redraw = true;
    let mut hits = demo::Hits::default();
    while !app.quit {
        if redraw {
            terminal.autoresize()?;
            let size = terminal.size()?;
            let theme = app.theme();
            let tokens = theme.tokens();
            let next = (tokens.background, tokens.foreground);
            if colors != Some(next) {
                set_background(&mut io::stdout(), Some(next.0))?;
                set_foreground(&mut io::stdout(), Some(next.1))?;
                colors = Some(next);
            }
            let mut frame = ComponentFrame::new(size.width, size.height);
            hits = app.draw(&mut frame);
            #[cfg(feature = "graphics")]
            if let Some(backend) = &mut graphics {
                if pixels {
                    let cell = backend.cell_pixels();
                    let svg = frame.svg(theme, cell.map(f32::from));
                    pixels = backend.present(&svg, size, cell).is_ok();
                    visible = true;
                }
                if visible && !pixels {
                    let _ = backend.clear();
                    terminal.resize(size.into())?;
                    visible = false;
                }
            }
            #[cfg(not(feature = "graphics"))]
            let visible = false;
            if !visible {
                terminal.draw(|f| f.render_widget(&frame, f.area()))?;
            }
        }
        #[cfg(feature = "graphics")]
        let event = input.read()?;
        #[cfg(not(feature = "graphics"))]
        let event = ratatui::crossterm::event::read()?;
        #[cfg(feature = "graphics")]
        if let Event::Key(key) = event {
            if key.kind != KeyEventKind::Release
                && key.code == KeyCode::Char('g')
                && (app.editing().is_none() || key.modifiers.contains(KeyModifiers::CONTROL))
            {
                if graphics.is_none() {
                    graphics = input.detect_graphics().unwrap_or_default();
                }
                pixels = !pixels && graphics.is_some();
                redraw = true;
                continue;
            }
        }
        redraw = app.event(&hits, event);
    }
    #[cfg(feature = "graphics")]
    if let Some(backend) = &mut graphics {
        let _ = backend.clear();
    }
    Ok(())
}

impl App {
    pub(super) fn event(&mut self, hits: &demo::Hits, event: Event) -> bool {
        match event {
            Event::Key(key) if key.kind != KeyEventKind::Release => self.key(key),
            Event::Paste(s) => {
                let Some(editing) = self.editing() else { return false };
                let mut chars = s.chars().peekable();
                while let Some(ch) = chars.next() {
                    if ch == '\r' && chars.peek() == Some(&'\n') {
                        continue;
                    }
                    if editing == demo::Editing::Multiline && matches!(ch, '\r' | '\n') {
                        self.key(KeyCode::Enter.into());
                    } else if !ch.is_control() {
                        self.key(KeyCode::Char(ch).into());
                    }
                }
            }
            Event::Mouse(mouse) => return self.mouse(hits, mouse),
            Event::Resize(..) => self.scroll.follow(),
            _ => return false,
        }
        true
    }
}
