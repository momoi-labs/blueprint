use super::*;
use std::cell::RefCell;
use tui_kiso::{Control, LogState};

mod pointer;
mod samples;
pub(super) use pointer::{Action, Hits};

#[derive(Clone, Copy, PartialEq, Eq)]
pub(super) enum Editing {
    Line,
    Multiline,
}

const REGIONS: [&str; 6] = [
    "eu-west-1",
    "eu-west-2",
    "eu-central-1",
    "us-east-1",
    "us-west-2",
    "ap-south-1",
];
const VIEWS: [&str; 3] = ["Summary", "Logs", "Settings"];
const NODES: [&str; 5] = ["app", "pool", "pri", "rep", "arc"];

pub(super) struct Demo {
    name: &'static str,
    pub live: bool,
    pub scope: usize,
    pub machine: String,
    message: String,
    field: Option<Field>,
    saved: String,
    selected: usize,
    expanded: bool,
    dragging: bool,
    split: u16,
    order: [usize; 3],
    log: RefCell<LogState>,
}

impl Demo {
    pub(super) fn status(&self) -> &str {
        &self.message
    }

    pub(super) fn new(name: &'static str) -> Self {
        let field = match name {
            "Input" => Field::text("Image", "nginx:alpine"),
            "PasswordInput" => Field::text("Token", "Access token").secret(),
            "Textarea" => Field::area("Notes", "Describe the change"),
            "Checkbox" => Field::checkbox("Start on boot"),
            "Switch" => Field::switch("Backups"),
            "RadioGroup" => Field::radio("Size", ["Small", "Medium", "Large"]),
            "Select" => Field::select("Region", REGIONS),
            "Combobox" => Field::combobox("Region", REGIONS, "Type a region"),
            "ChipInput" => Field::chips("Hosts", "Add a host").with_chips(["web-1", "web-2"]),
            "FilterInput" | "Search" | "ListPage" => {
                Field::text("Filter machines", "Name or region")
            }
            "CodeEditor" => {
                Field::area("compose.yaml", "").filled("services:\n  db:\n    image: postgres:18")
            }
            "FileDropzone" => Field::text("Local file", "Path to a file"),
            "FormPage" | "FormField" => Field::text("Name", "Machine name").filled("pg-main-2"),
            _ => return Self::empty(name),
        };
        Self {
            saved: field.value().to_owned(),
            field: Some(field),
            ..Self::empty(name)
        }
    }

    fn empty(name: &'static str) -> Self {
        Self {
            name,
            live: page(name) >= page("ConsoleShell"),
            scope: wave_08::CURRENT,
            machine: "pg-main-2".into(),
            message: String::new(),
            field: None,
            saved: String::new(),
            selected: 0,
            expanded: false,
            dragging: false,
            split: 50,
            order: [0, 1, 2],
            log: RefCell::default(),
        }
    }

    fn available(&self) -> bool {
        self.field.is_some()
            || self.live
            || matches!(
                self.name,
                "Button"
                    | "IconButton"
                    | "Link"
                    | "FormActions"
                    | "Alert"
                    | "EmptyState"
                    | "Disclosure"
                    | "Lifecycle"
                    | "Toast"
                    | "Split"
                    | "Table"
                    | "Page"
                    | "LogView"
                    | "Tabs"
                    | "Detail"
                    | "Pagination"
                    | "Steps"
                    | "StepBar"
                    | "StepList"
                    | "Diagram"
                    | "Chart"
                    | "Sidebar"
                    | "Header"
                    | "PageHeader"
                    | "Breadcrumb"
                    | "CodeBlock"
                    | "Card"
            )
    }

    pub(super) fn hints(&self) -> Option<Vec<(&'static str, &'static str)>> {
        if !self.available() {
            return None;
        }
        if !self.live {
            return Some(vec![
                ("enter", "try"),
                ("tab", "components"),
                ("g", "display"),
                ("?", "help"),
                ("esc", "back"),
            ]);
        }
        let mut keys = match self.name {
            "PasswordInput" => vec![("ctrl+r", "show/hide")],
            "CodeEditor" | "FormPage" | "Textarea" => vec![("ctrl+s", "save")],
            "Checkbox" | "Switch" => vec![("space", "toggle")],
            "ChipInput" => vec![("enter", "add"), ("←", "choose"), ("backspace", "remove")],
            "PaneGrid" => vec![("←/→", "resize"), ("tab", "pane"), ("m", "move")],
            "Split" => vec![("←/→", "resize"), ("tab", "pane")],
            "Slide" | "PresenterView" | "PerspectiveStack" => {
                vec![("←/→", "slide"), ("home", "first"), ("end", "last")]
            }
            "Chart" => vec![("←/→", "sample"), ("enter", "expand")],
            "LogView" => vec![("↑/↓", "scroll"), ("end", "follow")],
            "Table" | "Page" | "ListPage" | "FilterInput" | "Search" => {
                vec![("↑/↓", "row"), ("enter", "details")]
            }
            "Input" | "FormField" | "FileDropzone" => vec![("enter", "check")],
            _ => vec![("arrows", "choose"), ("enter", "activate")],
        };
        keys.extend([
            (
                if self.editor().is_some() {
                    "ctrl+g"
                } else {
                    "g"
                },
                "display",
            ),
            ("F1", "help"),
            ("esc", "back"),
        ]);
        Some(keys)
    }

    fn searchable(&self) -> bool {
        matches!(self.name, "FilterInput" | "Search" | "ListPage")
    }
    fn editor(&self) -> Option<&Field> {
        self.field
            .as_ref()
            .filter(|f| self.live && !self.expanded && is_text(f))
    }

    fn records(&self) -> Vec<&'static Machine> {
        let query = self.field.as_ref().map_or("", Field::value).to_lowercase();
        MACHINES
            .iter()
            .filter(|m| m.name.contains(&query) || m.region.contains(&query))
            .collect()
    }

    fn count(&self) -> usize {
        match self.name {
            "Table" | "Page" | "ListPage" | "FilterInput" | "Search" => self.records().len(),
            "Pagination" => 9,
            "Slide" | "PresenterView" | "PerspectiveStack" | "Steps" | "StepBar" | "StepList" => 4,
            "Diagram" => NODES.len(),
            "Chart" => 60,
            "Split" | "FormActions" | "Button" | "IconButton" | "Header" => 2,
            "Tabs" | "Detail" | "DetailPage" | "PaneGrid" | "ConsoleShell" | "BottomNav"
            | "Sidebar" | "Breadcrumb" => 3,
            _ => 1,
        }
    }

    fn apply_field(&mut self, key: KeyEvent) -> bool {
        let search = self.searchable();
        let Some(field) = self.field.as_mut() else {
            return false;
        };
        let submit =
            key.code == KeyCode::Char('s') && key.modifiers.contains(KeyModifiers::CONTROL);
        if search && matches!(key.code, KeyCode::Up | KeyCode::Down | KeyCode::Enter) {
            return false;
        }
        if key.code == KeyCode::Esc && field.list.is_none() {
            if search && !field.value().is_empty() {
                *field = Field::text("Filter machines", "Name or region");
                self.selected = 0;
                return true;
            }
            if matches!(self.name, "FormPage" | "CodeEditor") {
                *field = field.clone().filled(&self.saved);
                field.error = None;
                self.message.clear();
            }
            return false;
        }
        if matches!(key.code, KeyCode::Tab | KeyCode::BackTab) {
            field.close();
            return false;
        }
        if (submit && matches!(field.input, Control::Text { .. } | Control::Area { .. }))
            || (key.code == KeyCode::Enter && matches!(field.input, Control::Text { .. }))
        {
            let value = field.value().trim();
            let error = match self.name {
                "FileDropzone"
                    if !Path::new(value).is_file() || std::fs::File::open(value).is_err() =>
                {
                    Some("File not found. Enter a path to a readable file.")
                }
                "FormPage" | "FormField" if value == "pg-main-1" => {
                    Some("That name is in use. Choose another name.")
                }
                _ if value.is_empty() => Some("Enter a value to continue."),
                _ => None,
            };
            if let Some(error) = error {
                field.error = Some(error.into());
                self.message.clear();
            } else {
                self.saved = field.value().to_owned();
                self.message = match self.name {
                    "FileDropzone" => format!("Selected {value}"),
                    "FormPage" | "CodeEditor" => "Saved for this session.".into(),
                    _ => "Valid value.".into(),
                };
            }
            return true;
        }
        let mut edit = key;
        if matches!(field.input, Control::Radio(..)) {
            edit.code = match edit.code {
                KeyCode::Up => KeyCode::Left,
                KeyCode::Down => KeyCode::Right,
                code => code,
            };
        }
        if field.key(edit) {
            self.message.clear();
            if search {
                self.selected = 0;
            }
        }
        true
    }

    pub(super) fn key(&mut self, key: KeyEvent) -> bool {
        use KeyCode::*;
        if !self.available() {
            return false;
        }
        if !self.live {
            if key.code == Enter || (self.searchable() && key.code == Char('/')) {
                self.live = true;
                return true;
            }
            if !matches!(key.code, Left | Right | Up | Down | Char(' ' | '[' | ']')) {
                return false;
            }
            self.live = true;
        }
        if self.expanded && key.code == Esc {
            self.expanded = false;
            return true;
        }
        if !self.expanded && self.apply_field(key) {
            return true;
        }
        if self.name == "LogView" && self.log.borrow_mut().key(key.code) {
            return true;
        }
        let count = self.count();
        match key.code {
            Esc if page(self.name) < page("ConsoleShell") => {
                self.live = false;
                self.message.clear();
            }
            Tab | BackTab if matches!(self.name, "Split" | "PaneGrid") => {
                self.selected =
                    (self.selected + if key.code == Tab { 1 } else { count - 1 }) % count;
            }
            Left | Right if matches!(self.name, "Split" | "PaneGrid") => {
                let step = if self.name == "PaneGrid" { 25 } else { 5 };
                self.split = self
                    .split
                    .saturating_add_signed(if key.code == Left { -step } else { step })
                    .clamp(25, 75);
            }
            Char('m') if self.name == "PaneGrid" => {
                let next = (self.selected + 1) % 3;
                self.order.swap(self.selected, next);
                self.selected = next;
            }
            Left | Up | Char('[') => self.selected = self.selected.saturating_sub(1),
            Right | Down | Char(']') => {
                self.selected = (self.selected + 1).min(count.saturating_sub(1))
            }
            Home => self.selected = 0,
            End => self.selected = count.saturating_sub(1),
            Enter | Char(' ') if count > 0 => self.activate(),
            Char('/') if self.searchable() => {}
            _ => return false,
        }
        true
    }

    fn activate(&mut self) {
        match self.name {
            "Table" | "Page" | "ListPage" | "Search" | "FilterInput" | "Disclosure" | "Tooltip"
            | "Chart" | "MediaPreview" | "Card" | "Toast" | "Lifecycle" | "Alert"
            | "EmptyState" | "CodeBlock" => self.expanded = !self.expanded,
            "Split" | "PaneGrid" => self.expanded = !self.expanded,
            "Button" | "IconButton" | "FormActions" => {
                self.message = if self.selected == 0 {
                    "Changes discarded."
                } else {
                    "Saved for this session."
                }
                .into()
            }
            "Slide" | "PresenterView" | "PerspectiveStack" | "Steps" | "StepBar" | "StepList" => {
                self.selected = (self.selected + 1) % self.count()
            }
            "Header" | "PageHeader" | "Link" | "Breadcrumb" | "SiteSection" | "FeatureGrid"
            | "FeatureList" => self.expanded = !self.expanded,
            _ => {}
        }
    }
}

fn is_text(field: &Field) -> bool {
    matches!(
        field.input,
        Control::Text { .. } | Control::Area { .. } | Control::Combo { .. } | Control::Chips { .. }
    )
}

impl App {
    pub(super) fn blocked(&self) -> bool {
        self.layer.is_some()
            || self.find.is_some()
            || self.picker.is_some()
            || self.panel.is_some()
            || self.overlay.is_some()
            || self.filters.is_open()
    }

    pub(super) fn editing(&self) -> Option<Editing> {
        if self.layer.is_some() {
            return None;
        }
        if self.find.is_some() || (self.overlay.is_some() && wave_08::types(PAGES[self.page].0)) {
            return Some(Editing::Line);
        }
        if !self.main || self.blocked() {
            return None;
        }
        let field = if self.page == FORM {
            self.form.focused().filter(|field| is_text(field))
        } else {
            self.demo.editor()
        }?;
        Some(if matches!(field.input, Control::Area { .. }) {
            Editing::Multiline
        } else {
            Editing::Line
        })
    }

    pub(super) fn select_accent(&mut self, index: usize) {
        self.accent = index;
        self.theme = self.theme.with_tokens(ACCENTS[index].tokens(self.light));
    }

    pub(super) fn submit(&mut self) {
        self.form_accepted = false;
        for i in [1, 2] {
            let field = &mut self.form.fields[i];
            if field.value().trim().is_empty() || field.value() == "laya" {
                field.error = Some(
                    if field.value() == "laya" {
                        "Another application is called this."
                    } else {
                        "Enter a value to continue."
                    }
                    .into(),
                );
                self.form.focus_at(i);
                self.scroll.follow();
                return;
            }
        }
        self.form.mark_saved();
        self.form_accepted = true;
    }
}

impl Demo {
    pub(super) fn confirm(&mut self, theme: &Theme, query: &str, pick: usize) {
        self.message = match self.name {
            "ScopeSwitcher" => {
                if let Some(index) =
                    tui_kiso::ScopeSwitcher::new(theme, wave_08::SCOPES, self.scope)
                        .query(query)
                        .pick(pick)
                {
                    self.scope = index;
                }
                format!("Scope: {}", wave_08::SCOPES[self.scope])
            }
            "Modal" if pick == 1 && !query.trim().is_empty() => {
                self.machine = query.trim().into();
                format!("Renamed to {}.", self.machine)
            }
            "Question" if pick == 1 => "Delete confirmed in the example.".into(),
            "CommandPalette" => {
                let label = wave_08::commands(query)
                    .into_iter()
                    .flat_map(|(_, commands)| commands)
                    .nth(pick);
                format!("Selected {}", label.map_or("", |command| command.0))
            }
            "DropdownMenu" => format!(
                "Selected {}",
                ["Open", "Restart", "Copy URL", "Move", "Delete"][pick]
            ),
            "Drawer" => if pick == 0 {
                "Restart selected."
            } else {
                "Open selected."
            }
            .into(),
            _ => String::new(),
        };
    }
}

#[cfg(test)]
mod tests;
