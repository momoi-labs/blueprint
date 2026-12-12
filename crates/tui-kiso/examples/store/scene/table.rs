use kiso_tokens::Rgb;
use ratatui::{
    layout::Constraint,
    style::Modifier,
    text::Line,
    widgets::{StatefulWidget, TableState, Widget},
};
use tui_kiso::Table;

use crate::Tone;

use super::surface::{BODY, CAPS, LABEL};
use super::{area, Action, Area, Scene, BADGE_HEIGHT};

const CELL_NUMBER: super::Font = super::Font::new(14., 400).mono();
const CELL_CODE: super::Font = super::Font::new(13., 400).mono();

#[derive(Clone, Copy)]
pub struct Column {
    pub label: &'static str,
    pub weight: f32,
    pub numeric: bool,
    pub min_cells: u16,
}

impl Column {
    pub const fn text(label: &'static str, weight: f32) -> Self {
        Self {
            label,
            weight,
            numeric: false,
            min_cells: 0,
        }
    }

    pub const fn number(label: &'static str, weight: f32) -> Self {
        Self {
            label,
            weight,
            numeric: true,
            min_cells: 0,
        }
    }

    pub const fn min_cells(self, min_cells: u16) -> Self {
        Self { min_cells, ..self }
    }
}

pub struct Cell {
    value: String,
    tone: Option<Tone>,
    code: bool,
}

impl Cell {
    pub fn text(value: impl Into<String>) -> Self {
        Self {
            value: value.into(),
            tone: None,
            code: false,
        }
    }

    pub fn number(value: impl ToString) -> Self {
        Self {
            value: value.to_string(),
            tone: None,
            code: true,
        }
    }

    pub fn status(value: &str, tone: Tone) -> Self {
        Self {
            value: value.into(),
            tone: Some(tone),
            code: true,
        }
    }
}

pub struct Row {
    pub cells: Vec<Cell>,
    pub action: Option<Action>,
}

impl Row {
    pub fn new(cells: impl IntoIterator<Item = Cell>) -> Self {
        Self {
            cells: cells.into_iter().collect(),
            action: None,
        }
    }

    pub fn link(mut self, action: Action) -> Self {
        self.action = Some(action);
        self
    }
}

impl Scene<'_, '_> {
    pub(super) fn table(
        &mut self,
        a: Area,
        columns: &[Column],
        rows: &[Row],
        footer: &str,
        empty: &str,
    ) -> f32 {
        let k = *self.s.t.tokens();
        let frame_width = self.s.density(1., 0.);
        let header_h = self.s.density(33., 16.);
        let row_h = self.s.density(40., 16.);
        let body_h = row_h * rows.len().max(1) as f32;
        let footer_h = if footer.is_empty() {
            0.
        } else {
            self.s.density(35., 16.)
        };
        let panel = area(
            a.x,
            a.y,
            a.w,
            2. * frame_width + header_h + body_h + footer_h,
        );
        let content = panel.inset(frame_width);
        let body_y = content.y + header_h;
        let foot_y = body_y + body_h;
        let row_area = |index| area(content.x, body_y + index as f32 * row_h, content.w, row_h);
        let pad = self
            .s
            .density(if self.s.width <= 480. { 8. } else { 12. }, 16.);
        self.s.panel(panel, k.surface, k.border);
        let sum: f32 = columns.iter().map(|c| c.weight).sum();

        if self.s.pixels() {
            let mut start = content.x;
            let bounds: Vec<_> = columns
                .iter()
                .map(|column| {
                    let size = content.w * column.weight / sum;
                    let band = (start + pad, start + size - pad);
                    start += size;
                    band
                })
                .collect();
            self.s
                .fill(area(content.x, content.y, content.w, header_h), k.muted);
            for (col, &(left, right)) in columns.iter().zip(&bounds) {
                self.draw_cell(
                    &col.label.to_ascii_uppercase(),
                    CAPS,
                    [left, right, content.y + header_h / 2. + 3.5],
                    col.numeric,
                    k.foreground,
                );
            }
            for (i, row) in rows.iter().enumerate() {
                let hit = row_area(i);
                let middle = hit.y + hit.h / 2.;
                if row.action.is_some_and(|action| self.focus(action)) {
                    self.s.fill(hit, k.selected);
                    self.s.outline(hit, k.focus);
                }
                self.s.fill(area(hit.x, hit.y, hit.w, 1.), k.border);
                for (j, (cell, &(left, right))) in row.cells.iter().zip(&bounds).enumerate() {
                    let col = columns[j];
                    if let Some(tone) = cell.tone {
                        let ink = match tone {
                            Tone::Danger => k.danger_on_dark,
                            Tone::Success => k.success_on_dark,
                            Tone::Neutral => k.foreground,
                        };
                        if right - left >= self.badge_width(&cell.value, true) {
                            self.badge(
                                left,
                                middle - BADGE_HEIGHT / 2. + 2.,
                                &cell.value,
                                ink,
                                true,
                            );
                        } else {
                            self.draw_cell(
                                &cell.value,
                                LABEL,
                                [left, right, middle + 5.],
                                false,
                                ink,
                            );
                        }
                    } else {
                        let font = if j == 0 && row.action.is_some() {
                            BODY.link()
                        } else if col.numeric {
                            CELL_NUMBER
                        } else if cell.code {
                            CELL_CODE
                        } else {
                            BODY
                        };
                        let color = if j == 0 && row.action.is_some() {
                            k.link
                        } else {
                            k.foreground
                        };
                        self.draw_cell(
                            &cell.value,
                            font,
                            [left, right, middle + 5.],
                            col.numeric,
                            color,
                        );
                    }
                }
            }
            if rows.is_empty() {
                self.s
                    .fill(area(content.x, body_y, content.w, 1.), k.border);
            }
            if footer_h > 0. {
                self.s
                    .fill(area(content.x, foot_y, content.w, 1.), k.border);
            }
        } else {
            let theme = self.s.t;
            let total = ((a.w / 8.).round() as u16)
                .saturating_sub(2 + 2 * columns.len().saturating_sub(1) as u16);
            let sizes: Vec<_> = columns
                .iter()
                .skip(1)
                .map(|column| {
                    let desired = (f32::from(total) * (column.weight / sum)).round() as u16;
                    desired.max(column.min_cells.min(total / 2))
                })
                .collect();
            let remaining = total.saturating_sub(sizes.iter().sum::<u16>());
            let widths: Vec<_> = std::iter::once(remaining)
                .chain(sizes)
                .map(Constraint::Length)
                .collect();
            let num: Vec<_> = columns
                .iter()
                .enumerate()
                .filter(|(_, c)| c.numeric)
                .map(|(i, _)| i)
                .collect();
            let table = Table::new(&theme, std::iter::empty::<Vec<String>>(), widths.clone())
                .header(columns.iter().map(|c| c.label))
                .numeric(num.clone());
            self.s.widget(area(a.x, a.y, a.w, header_h), table);
            for (i, row) in rows.iter().enumerate() {
                let line = row_area(i);
                if line.intersect(self.s.clip).is_none() {
                    continue;
                }
                let values = row.cells.iter().enumerate().map(|(index, cell)| {
                    if let Some(tone) = cell.tone {
                        Line::from(tone.badge(&theme, &cell.value))
                    } else if index == 0 && row.action.is_some() {
                        Line::styled(
                            cell.value.as_str(),
                            theme.link().add_modifier(Modifier::UNDERLINED),
                        )
                    } else {
                        Line::raw(cell.value.as_str())
                    }
                });
                let table = Table::new(&theme, [values], widths.clone()).numeric(num.clone());
                let selected = row.action.is_some_and(|action| self.focus(action));
                self.s.widget(line, RecordRow(table, selected));
            }
        }

        if rows.is_empty() {
            self.s.text(
                content.x + pad,
                body_y + self.s.density(25., 12.),
                content.w - self.s.density(2. * pad, 26.),
                empty,
                BODY,
                k.muted_foreground,
            );
        }
        if !footer.is_empty() {
            self.s.text(
                content.x + pad,
                foot_y + self.s.density(22., 12.),
                content.w - self.s.density(2. * pad, 26.),
                footer,
                LABEL,
                if self.s.pixels() {
                    k.foreground
                } else {
                    k.muted_foreground
                },
            );
        }
        for (i, row) in rows.iter().enumerate() {
            if let Some(action) = row.action {
                self.hit(row_area(i), action);
            }
        }
        panel.bottom()
    }

    fn draw_cell(
        &mut self,
        text: &str,
        font: super::Font,
        [left, right, y]: [f32; 3],
        numeric: bool,
        color: Rgb,
    ) {
        let (x, font) = if numeric {
            (right, font.right())
        } else {
            (left, font)
        };
        self.s.text(x, y, right - left, text, font, color);
    }
}

struct RecordRow<'a>(Table<'a>, bool);

impl Widget for RecordRow<'_> {
    fn render(self, area: ratatui::layout::Rect, buf: &mut ratatui::buffer::Buffer) {
        let state = if self.1 { Some(0) } else { None };
        StatefulWidget::render(
            self.0,
            area,
            buf,
            &mut TableState::new().with_selected(state),
        );
    }
}
