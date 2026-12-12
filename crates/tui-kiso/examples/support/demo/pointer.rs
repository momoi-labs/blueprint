use super::*;
use ratatui::crossterm::event::{MouseButton, MouseEvent, MouseEventKind};

#[derive(Clone, Copy)]
pub(crate) enum Action {
    Field(usize),
    Option(usize),
    Choose(usize),
    Press(usize),
    Radio(usize),
    FormRadio(usize, usize),
    Save(usize),
    Overlay(usize),
    Page(usize),
    Accent(usize),
    Range(usize),
    Detail(usize),
    Edit,
    Activate,
    Inspect,
    Resize,
    Key(KeyCode),
    Ignore,
}

enum Pointer {
    Click { point: (u16, u16), target: Option<(Rect, Action)> },
    Drag { column: u16, area: Rect },
    Release,
}

#[derive(Default)]
pub(crate) struct Hits {
    pub sidebar: Option<Rect>,
    pub body: Rect,
    targets: Vec<(Rect, Action)>,
}

impl Hits {
    pub fn add(&mut self, rect: Rect, action: Action) {
        if !rect.is_empty() {
            self.targets.push((rect, action));
        }
    }

    pub(super) fn divider(&mut self, area: Rect, x: u16, y: u16, height: u16) {
        self.add(
            Rect::new(x, y, 2, height).intersection(area),
            Action::Resize,
        );
    }

    pub fn options(&mut self, rect: Rect, selected: usize) {
        let rows = rect.height.saturating_sub(2);
        let start = selected.saturating_sub(usize::from(rows.saturating_sub(1)));
        self.add(rect, Action::Ignore);
        for n in 0..rows {
            self.add(
                Rect::new(rect.x, rect.y + 1 + n, rect.width, 1),
                Action::Option(start + n as usize),
            );
        }
    }

    pub fn labels<'a>(
        &mut self,
        buf: &Buffer,
        area: Rect,
        labels: impl IntoIterator<Item = &'a str>,
        action: impl Fn(usize) -> Action,
    ) {
        let labels: Vec<_> = labels.into_iter().collect();
        for row in area.intersection(buf.area).rows() {
            let line: String = row.positions().map(|at| buf[at].symbol()).collect();
            for (n, label) in labels.iter().enumerate() {
                for (index, _) in line.match_indices(label) {
                    let end = index + label.len();
                    if line[..index].ends_with(|c: char| c.is_alphanumeric() || c == '-')
                        || line[end..].starts_with(|c: char| c.is_alphanumeric() || c == '-')
                    {
                        continue;
                    }
                    let x = row.x + unicode_width::UnicodeWidthStr::width(&line[..index]) as u16;
                    let width = unicode_width::UnicodeWidthStr::width(*label) as u16;
                    self.add(
                        Rect::new(x.saturating_sub(1), row.y, width + 2, 1).intersection(row),
                        action(n),
                    );
                }
            }
        }
    }
}
impl App {
    pub(crate) fn register_targets(&self, hits: &mut Hits, buf: &Buffer, can_try: bool, overlay: Option<Hits>) {
        let name = PAGES[self.page].0;
        let screen = buf.area;
        if self.blocked() {
            hits.targets.clear();
        }
        if self.layer.is_some() {
            return;
        }
        if self.find.is_some() {
            let items = found(&self.query);
            let center = screen.centered(Constraint::Length(60), Constraint::Fill(1));
            hits.labels(
                buf,
                center,
                items.iter().map(|(_, page)| PAGES[*page].0),
                |i| Action::Page(items[i].1),
            );
            return;
        }
        if self.picker.is_some() {
            let menu = screen.centered(
                Constraint::Length(60),
                Constraint::Length(ACCENTS.len() as u16 + 8),
            );
            hits.add(menu, Action::Ignore);
            hits.labels(buf, menu, ["Dark", "Light"], |i| {
                if self.light == (i == 1) {
                    Action::Ignore
                } else {
                    Action::Key(KeyCode::Right)
                }
            });
            for (i, row) in menu.rows().skip(5).take(ACCENTS.len()).enumerate() {
                hits.add(row, Action::Accent(i));
            }
            return;
        }
        if self.filters.is_open() {
            hits.labels(buf, screen, ["‹", "›", "enter", "esc"], |i| {
                Action::Key([KeyCode::Left, KeyCode::Right, KeyCode::Enter, KeyCode::Esc][i])
            });
            return;
        }
        if self.panel.is_some() {
            hits.labels(buf, screen, ["‹", "›"], |i| {
                Action::Key(if i == 0 {
                    KeyCode::Left
                } else {
                    KeyCode::Right
                })
            });
            return;
        }
        if let Some(overlay) = overlay {
            hits.targets = overlay.targets;
            return;
        }
        if let Some(side) = hits.sidebar {
            for row in side.rows() {
                let label: String = row.positions().map(|at| buf[at].symbol()).collect();
                if let Some(i) = PAGES.iter().position(|(name, _)| *name == label.trim()) {
                    hits.add(row, Action::Page(i));
                }
            }
        }
        let area = hits.body;
        if self.demo.live {
            return;
        }
        match name {
            "Form" => hits.labels(buf, area, ["Cancel", "Deploy"], |i| {
                Action::Field(self.form.fields.len() + i)
            }),
            "DetailSelect" => hits.labels(buf, area, ["Daily", "Hourly", "Off"], |i| {
                if i == 1 {
                    Action::Ignore
                } else {
                    Action::Detail(i)
                }
            }),
            "AccentSelector" => {
                for (i, _) in ACCENTS.iter().enumerate() {
                    for dy in [3, 6, 9, 12] {
                        hits.add(
                            Rect::new(area.x + 1 + i as u16 * 3, area.y + dy, 2, 1),
                            Action::Accent(i),
                        );
                    }
                }
            }
            "TimeRangeControl" | "Dashboard" => {
                hits.labels(buf, area, wave_06::RANGES, Action::Range)
            }
            "Filters" => hits.add(area, Action::Key(KeyCode::Char('f'))),
            "LoudAlert" => hits.labels(buf, area, ["←", "→", "↑", "↓", "p"], |i| {
                Action::Key(
                    [
                        KeyCode::Left,
                        KeyCode::Right,
                        KeyCode::Up,
                        KeyCode::Down,
                        KeyCode::Char('p'),
                    ][i],
                )
            }),
            "ThemePicker" => hits.add(area, Action::Key(KeyCode::Char('t'))),
            _ if wave_08::opens(name) => hits.add(area, Action::Key(KeyCode::Enter)),
            _ if can_try => {
                let t = &self.theme;
                for row in area.rows() {
                    let text: String = row.positions().map(|at| buf[at].symbol()).collect();
                    if text.trim().is_empty()
                        || text.trim_start().to_lowercase().starts_with("disabled")
                    {
                        continue;
                    }
                    hits.add(row, Action::Key(KeyCode::Enter));
                    for at in row.positions() {
                        let cell = &buf[at];
                        if cell.bg == t.color(t.tokens().disabled_surface)
                            || cell.fg == t.color(t.tokens().disabled)
                        {
                            hits.add(Rect::new(at.x, at.y, 1, 1), Action::Ignore);
                        }
                    }
                }
            }
            _ => {}
        }
    }
}

impl App {
    pub(crate) fn mouse(&mut self, hits: &Hits, mouse: MouseEvent) -> bool {
        let point = (mouse.column, mouse.row);
        match mouse.kind {
            MouseEventKind::Down(MouseButton::Left) => self.click(hits, point),
            MouseEventKind::Drag(MouseButton::Left) => {
                return self.demo.pointer(Pointer::Drag { column: mouse.column, area: hits.body });
            }
            MouseEventKind::Up(MouseButton::Left) => {
                return self.demo.pointer(Pointer::Release);
            }
            MouseEventKind::ScrollUp | MouseEventKind::ScrollDown => {
                if hits.sidebar.is_some_and(|area| area.contains(point.into())) && !self.blocked() {
                    self.main = false;
                }
                self.key(
                    if mouse.kind == MouseEventKind::ScrollUp {
                        KeyCode::Up
                    } else {
                        KeyCode::Down
                    }
                    .into(),
                );
            }
            _ => return false,
        }
        true
    }

    pub(crate) fn click(&mut self, hits: &Hits, point: (u16, u16)) {
        let Some(&(rect, action)) = hits
            .targets
            .iter()
            .rev()
            .find(|(r, _)| r.contains(point.into()))
        else {
            if self.blocked() {
                self.key(KeyCode::Esc.into());
            } else if self.page == FORM {
                if let Some(field) = self.form.focused_mut() {
                    field.close();
                }
            } else {
                self.demo.pointer(Pointer::Click { target: None, point });
            }
            return;
        };
        if matches!(action, Action::Ignore) {
            return;
        }
        if !self.blocked() {
            self.main = true;
        }
        match action {
            Action::Page(index) => {
                self.find = None;
                self.query.clear();
                self.open(index);
                self.main = true;
            }
            Action::Key(key) => self.key(key.into()),
            Action::Field(index) => {
                self.form.focus_at(index);
                self.scroll.follow();
                match self.form.focused().map(|f| &f.input) {
                    None | Some(Control::Select(..) | Control::Combo { .. }) => {
                        self.key(KeyCode::Enter.into())
                    }
                    Some(Control::Text { secret: true, .. })
                        if point.0 >= rect.x + self.form.label_width() as u16 + 26 =>
                    {
                        self.key(KeyEvent::new(KeyCode::Char('r'), KeyModifiers::CONTROL));
                    }
                    Some(Control::Check(_) | Control::Switch(_)) => {
                        self.key(KeyCode::Char(' ').into())
                    }
                    _ => {}
                }
            }
            Action::Option(index) if self.page == FORM => {
                if let Some(field) = self.form.focused_mut() {
                    field.list = Some(index);
                    self.key(KeyCode::Enter.into());
                }
            }
            Action::Overlay(index) => {
                self.overlay = Some(index);
                self.key(KeyCode::Enter.into());
            }
            Action::Accent(index) => {
                self.picker = None;
                self.select_accent(index);
            }
            Action::Save(index) => self.key(if index == 0 {
                KeyCode::Esc.into()
            } else {
                KeyEvent::new(KeyCode::Char('s'), KeyModifiers::CONTROL)
            }),
            Action::Range(index) => self.range = index,
            Action::Detail(index) => self.detail = index,
            Action::FormRadio(index, choice) => self.form.choose_radio(index, choice),
            action => {
                self.demo.pointer(Pointer::Click { target: Some((rect, action)), point });
            }
        }
    }
}

impl Demo {
    fn pointer(&mut self, pointer: Pointer) -> bool {
        match pointer {
            Pointer::Click { point, target } => self.click(target, point),
            Pointer::Drag { column, area } if self.dragging && area.width > 0 => {
                let x = u32::from(column.saturating_sub(area.x));
                self.split = (x * 100 / u32::from(area.width)).clamp(25, 75) as u16;
                return true;
            }
            Pointer::Drag { .. } => {}
            Pointer::Release => self.dragging = false,
        }
        false
    }

    fn click(&mut self, target: Option<(Rect, Action)>, point: (u16, u16)) {
        let Some((rect, action)) = target else {
            if let Some(field) = &mut self.field {
                field.close();
            }
            return;
        };
        match action {
            Action::Option(index) => {
                if let Some(field) = &mut self.field {
                    field.list = Some(index);
                    self.key(KeyCode::Enter.into());
                }
            }
            Action::Radio(index) => {
                if let Some(field) = self.field.take() {
                    self.field = Some(field.choose(index));
                }
            }
            Action::Edit => match self.name {
                "Switch" | "Checkbox" => {
                    self.key(KeyCode::Char(' ').into());
                }
                "Select" | "Combobox" => {
                    self.key(KeyCode::Enter.into());
                }
                "PasswordInput" if point.0 >= rect.right().saturating_sub(6) => {
                    self.key(KeyEvent::new(KeyCode::Char('r'), KeyModifiers::CONTROL));
                }
                _ => {}
            },
            Action::Choose(i) | Action::Press(i) => {
                self.selected = i;
                if matches!(action, Action::Press(_)) {
                    self.activate();
                }
            }
            Action::Activate => self.activate(),
            Action::Inspect => {
                self.selected = (f32::from(point.0 - rect.x) * 59.
                    / f32::from(rect.width.saturating_sub(1).max(1)))
                .round() as usize
            }
            Action::Resize => self.dragging = true,
            _ => {}
        }
    }

}
