use ratatui::crossterm::event::{
    Event, KeyCode, KeyEvent, KeyEventKind, KeyModifiers, MouseButton, MouseEvent, MouseEventKind,
};
use termina::event as source;

pub(super) fn convert(event: termina::Event) -> Option<Event> {
    Some(match event {
        termina::Event::Key(key) => Event::Key(KeyEvent::new_with_kind(
            match key.code {
                source::KeyCode::Char(ch) => KeyCode::Char(ch),
                source::KeyCode::Escape => KeyCode::Esc,
                source::KeyCode::Enter => KeyCode::Enter,
                source::KeyCode::Backspace => KeyCode::Backspace,
                source::KeyCode::Delete => KeyCode::Delete,
                source::KeyCode::Tab => KeyCode::Tab,
                source::KeyCode::BackTab => KeyCode::BackTab,
                source::KeyCode::Up => KeyCode::Up,
                source::KeyCode::Down => KeyCode::Down,
                source::KeyCode::Left => KeyCode::Left,
                source::KeyCode::Right => KeyCode::Right,
                source::KeyCode::Home => KeyCode::Home,
                source::KeyCode::End => KeyCode::End,
                source::KeyCode::PageUp => KeyCode::PageUp,
                source::KeyCode::PageDown => KeyCode::PageDown,
                source::KeyCode::Function(number) => KeyCode::F(number),
                _ => return None,
            },
            modifiers(key.modifiers),
            match key.kind {
                source::KeyEventKind::Press => KeyEventKind::Press,
                source::KeyEventKind::Repeat => KeyEventKind::Repeat,
                source::KeyEventKind::Release => KeyEventKind::Release,
            },
        )),
        termina::Event::Mouse(mouse) => Event::Mouse(MouseEvent {
            kind: match mouse.kind {
                source::MouseEventKind::Down(button) => MouseEventKind::Down(mouse_button(button)),
                source::MouseEventKind::Up(button) => MouseEventKind::Up(mouse_button(button)),
                source::MouseEventKind::Drag(button) => MouseEventKind::Drag(mouse_button(button)),
                source::MouseEventKind::Moved => MouseEventKind::Moved,
                source::MouseEventKind::ScrollUp => MouseEventKind::ScrollUp,
                source::MouseEventKind::ScrollDown => MouseEventKind::ScrollDown,
                source::MouseEventKind::ScrollLeft => MouseEventKind::ScrollLeft,
                source::MouseEventKind::ScrollRight => MouseEventKind::ScrollRight,
            },
            column: mouse.column,
            row: mouse.row,
            modifiers: modifiers(mouse.modifiers),
        }),
        termina::Event::Paste(text) => Event::Paste(text),
        termina::Event::FocusIn => Event::FocusGained,
        termina::Event::FocusOut => Event::FocusLost,
        _ => return None,
    })
}

fn modifiers(input: source::Modifiers) -> KeyModifiers {
    let mut result = KeyModifiers::NONE;
    for (from, to) in [
        (source::Modifiers::SHIFT, KeyModifiers::SHIFT),
        (source::Modifiers::CONTROL, KeyModifiers::CONTROL),
        (source::Modifiers::ALT, KeyModifiers::ALT),
        (source::Modifiers::SUPER, KeyModifiers::SUPER),
        (source::Modifiers::HYPER, KeyModifiers::HYPER),
        (source::Modifiers::META, KeyModifiers::META),
    ] {
        result.set(to, input.contains(from));
    }
    result
}

fn mouse_button(button: source::MouseButton) -> MouseButton {
    match button {
        source::MouseButton::Left => MouseButton::Left,
        source::MouseButton::Middle => MouseButton::Middle,
        source::MouseButton::Right => MouseButton::Right,
    }
}
