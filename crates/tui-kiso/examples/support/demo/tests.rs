use super::*;
use KeyCode::*;

fn example(name: &'static str) -> App {
    let mut app = App::new(Theme::truecolor(ACCENTS[0].tokens(false)), 0, false);
    app.open(page(name));
    app.main = true;
    app
}

fn keys(app: &mut App, codes: &[KeyCode]) {
    for code in codes {
        app.key((*code).into());
    }
}

fn screen(app: &App, width: u16, height: u16) -> (String, Hits) {
    let mut frame = ComponentFrame::new(width, height);
    let hits = app.draw(&mut frame);
    let text = frame.content.iter().map(|cell| cell.symbol()).collect();
    (text, hits)
}

#[test]
fn every_page_and_state_is_reachable_and_draws_at_both_sizes() {
    let all = states();
    let mut ids = std::collections::HashSet::new();
    assert_eq!(found("").len(), PAGES.len());
    for (index, (id, events, _)) in all.iter().enumerate() {
        assert!(ids.insert(id), "{id}");
        for (w, h, light) in [(80, 24, true), (100, 30, false)] {
            let mut app = App::new(Theme::truecolor(ACCENTS[0].tokens(light)), 0, light);
            for event in events {
                if app.main {
                    screen(&app, w, h);
                }
                app.key(*event);
            }
            if index < PAGES.len() {
                assert_eq!(index, app.page, "{id}");
            }
            if id.ends_with("-rail") {
                assert!(!app.demo.live, "{id}");
                assert_eq!(
                    app.overlay.is_some(),
                    wave_08::opens(PAGES[app.page].0),
                    "{id}"
                );
            }
            let mut frame = ComponentFrame::new(w, h);
            app.draw(&mut frame);
            assert!(frame.content.iter().any(|c| c.symbol() != " "), "{id}");
            #[cfg(feature = "graphics")]
            {
                let svg = frame.svg(&app.theme, [9., 18.]);
                assert!(svg.contains("<text") && svg.ends_with("</svg>"), "{id}");
                assert!(!svg.contains("NaN"), "{id}");
            }
        }
    }
}

#[test]
fn validation_moves_focus_and_saves_the_corrected_value() {
    let mut app = example("Form");
    let save = KeyEvent::new(Char('s'), KeyModifiers::CONTROL);
    app.key(save);
    assert_eq!(app.form.focus, 1);
    assert!(screen(&app, 80, 24).0.contains("Another application"));
    keys(&mut app, &[Char('2'), Tab, Char('g')]);
    app.key(save);
    assert!(!app.form.changed);
    assert!(screen(&app, 100, 30).0.contains("Form accepted"));
    for _ in 0..8 {
        app.key(Tab.into());
        screen(&app, 80, 24);
    }
    assert!(screen(&app, 80, 24).0.contains("Deploy"));
}

#[test]
fn pointer_and_keys_edit_one_state_across_resizes() {
    let mut app = example("Switch");
    app.key(Enter.into());
    let (_, hits) = screen(&app, 100, 30);
    app.click(&hits, (hits.body.x + 19, hits.body.y + 3));
    assert!(app.demo.field.as_ref().unwrap().checked());
    assert!(screen(&app, 80, 24).0.contains("Enabled"));
    app.key(Char(' ').into());
    assert!(!app.demo.field.as_ref().unwrap().checked());
    let mut app = example("Select");
    keys(&mut app, &[Enter, Enter, Down]);
    assert_eq!(app.demo.field.as_ref().unwrap().list, Some(1));
    app.key(Enter.into());
    assert_eq!(app.demo.field.as_ref().unwrap().chosen(), 1);
    let mut app = example("Chart");
    app.key(Enter.into());
    let (_, hits) = screen(&app, 80, 24);
    app.click(&hits, (hits.body.right() - 1, hits.body.y + 2));
    assert_eq!(app.demo.selected, 59);
    app.key(Enter.into());
    assert!(screen(&app, 100, 30).0.contains("18:59"));
}

#[test]
fn overlays_skip_disabled_choices_and_restore_the_draft() {
    let mut app = example("DropdownMenu");
    keys(&mut app, &[Enter, Down, Down, Down]);
    assert_eq!(app.overlay, Some(4));
    keys(&mut app, &[Up, Enter]);
    assert!(app.demo.status().contains("Copy URL"));
    let mut app = example("Modal");
    app.key(Enter.into());
    app.key(KeyEvent::new(Char('u'), KeyModifiers::CONTROL));
    keys(&mut app, &[Char('g'), Enter, Enter]);
    assert_eq!(app.query, "g");
    keys(&mut app, &[Char('x'), Esc, Enter]);
    assert_eq!(app.query, "g");
}

#[test]
fn clicking_the_rename_draft_keeps_the_dialog_open_until_save() {
    let mut app = example("Modal");
    keys(&mut app, &[Enter]);
    app.key(KeyEvent::new(Char('u'), KeyModifiers::CONTROL));
    keys(&mut app, &[Char('S'), Char('a'), Char('v'), Char('e')]);
    let mut frame = ComponentFrame::new(100, 30);
    let hits = app.draw(&mut frame);
    let locate = |label: &str| {
        frame.area.rows().find_map(|row| {
            let cells: Vec<_> = row.positions().map(|at| frame[at].symbol()).collect();
            let chars: Vec<_> = label.split("").filter(|part| !part.is_empty()).collect();
            cells.windows(chars.len()).position(|part| part == chars)
                .map(|x| (row.x + x as u16, row.y))
        }).unwrap()
    };
    let old_name = app.demo.machine.clone();
    app.click(&hits, locate("Save▏"));
    assert_eq!(app.overlay, Some(1));
    assert_eq!(app.demo.machine, old_name);
    app.click(&hits, locate("Save  "));
    assert_eq!(app.overlay, None);
    assert_eq!(app.demo.machine, "Save");
}

#[test]
fn list_empty_clear_details_and_return_keep_the_filter() {
    let mut app = example("ListPage");
    keys(&mut app, &[Char('z'), Enter]);
    assert!(screen(&app, 80, 24).0.contains("No machines"));
    keys(&mut app, &[Esc, Char('u'), Char('s'), Down, Enter]);
    assert!(screen(&app, 80, 24).0.contains("pg-archive"));
    app.key(Esc.into());
    assert!(app.editing().is_some());
    assert_eq!(app.demo.records().len(), 2);
}

#[test]
fn panes_resize_move_open_and_return_to_the_same_selection() {
    let mut app = example("PaneGrid");
    let before = screen(&app, 100, 30).0;
    app.key(Right.into());
    assert_ne!(screen(&app, 100, 30).0, before);
    keys(&mut app, &[Char('m'), Enter]);
    assert!(screen(&app, 80, 24).0.contains("postgres.conf"));
    app.key(Esc.into());
    assert_eq!(app.demo.selected, 1);
    let mut app = example("Split");
    keys(&mut app, &[Enter, Tab, Enter]);
    assert!(screen(&app, 80, 24).0.contains("postgres:18"));
}

#[test]
fn editing_keeps_secrets_chips_and_cancelled_changes_separate() {
    let mut app = example("PasswordInput");
    keys(&mut app, &[Enter, Char('g'), Char('p')]);
    let reveal = KeyEvent::new(Char('r'), KeyModifiers::CONTROL);
    assert!(!screen(&app, 100, 30).0.contains("gp"));
    app.key(reveal);
    assert!(screen(&app, 100, 30).0.contains("gp"));
    let mut app = example("ChipInput");
    keys(&mut app, &[Enter, Char('d'), Char('b'), Enter]);
    assert_eq!(app.demo.field.as_ref().unwrap().chip_list().len(), 3);
    keys(&mut app, &[Left, Backspace]);
    assert_eq!(app.demo.field.as_ref().unwrap().chip_list().len(), 2);
    let mut app = example("CodeEditor");
    app.key(Char('a').into());
    app.key(KeyEvent::new(Char('s'), KeyModifiers::CONTROL));
    let saved = app.demo.saved.clone();
    keys(&mut app, &[Char('b'), Esc]);
    assert_eq!(app.demo.field.as_ref().unwrap().value(), saved);
}

#[test]
fn picker_cancel_restores_the_theme_and_scopes_survive_reopening() {
    let mut app = example("ThemePicker");
    let original = app.theme;
    keys(&mut app, &[Enter, Right, Down]);
    assert_ne!(app.theme, original);
    app.key(Esc.into());
    assert_eq!(app.theme, original);
    let mut app = example("ScopeSwitcher");
    keys(&mut app, &[Enter, Down, Enter, Enter]);
    assert_eq!(app.overlay, Some(wave_08::CURRENT + 1));
    assert!(screen(&app, 80, 24).0.contains("pg-replica"));
}

#[test]
fn paste_keeps_shortcuts_literal_and_normalizes_editor_line_breaks() {
    let mut app = example("Textarea");
    let hits = Hits::default();
    app.key(Enter.into());
    assert!(app.event(&hits, Event::Paste("g?\r\nnext\rlast".into())));
    assert_eq!(app.demo.editor().unwrap().value(), "g?\nnext\nlast");
    let mut app = example("Input");
    app.key(Enter.into());
    assert!(app.event(&hits, Event::Paste("g/\r\n?x".into())));
    assert_eq!(app.demo.editor().unwrap().value(), "g/?x");
}
