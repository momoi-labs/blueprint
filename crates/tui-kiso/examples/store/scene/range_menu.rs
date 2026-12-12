use super::super::data::PERIODS;
use super::surface::SECTION;
use super::{area, Action, Area, Overlay, Scene, BODY, LABEL};

impl Scene<'_, '_> {
    pub(super) fn range_menu(&mut self, overlay: Overlay, room: Area, side: f32, head: f32) {
        let k = *self.s.t.tokens();
        let pad = self.s.density(12., 8.);
        let item = self.s.density(32., 16.);
        let width = (room.w - 2. * pad).min(self.s.density(436., 448.));
        let x = (room.w - width - pad).max(side.min(room.w - width));
        let y =
            (head + self.s.density(64., 32.)).min((room.h - self.s.density(312., 224.)).max(pad));
        let desired = if overlay == Overlay::Range {
            self.s.density(390., 240.)
        } else {
            self.s.density(432., 240.)
        };
        let height = desired.min(room.h - y - pad);
        let panel = area(x, y, width, height);
        self.mouse_only(room, Action::Close);
        self.s.panel(panel, k.popover, k.border);
        let title = match overlay {
            Overlay::Zones => "Time zone",
            Overlay::Calendar(0) => "Choose start date",
            Overlay::Calendar(_) => "Choose end date",
            _ => "Time range",
        };
        self.s.text(
            x + pad,
            y + self.s.density(22., 13.),
            width - 72.,
            title,
            SECTION,
            k.foreground,
        );
        let action = if overlay == Overlay::Range {
            Action::Close
        } else {
            Action::BackToRange
        };
        self.button(
            area(panel.right() - self.s.density(63., 64.), y, 60., item),
            if action == Action::Close {
                "Close"
            } else {
                "Back"
            },
            action,
            false,
        );
        let content = area(
            x + pad,
            y + item + pad,
            width - 2. * pad,
            (height - item - pad * 2.).max(item),
        );
        self.s.begin_clip(content);
        self.scrolls = true;
        let offset = if self.s.pixels() {
            self.app.overlay_top()
        } else {
            (self.app.overlay_top() / 16.).round() * 16.
        };
        let list = area(content.x, content.y - offset, content.w, content.h);
        let bottom = match overlay {
            Overlay::Zones => self.zones(list, item),
            Overlay::Calendar(index) => self.calendar(list, item, index),
            _ => self.range_fields(list, item),
        };
        self.layout.measure_overlay(content, bottom, offset);
        self.s.end_clip();
        self.scrolls = false;
    }

    fn range_fields(&mut self, a: Area, item: f32) -> f32 {
        let k = *self.s.t.tokens();
        let gap = self.s.density(8., 0.);
        let current = self.app.range();
        let mut y = a.y;
        let status = if current.fixed.is_some() {
            "Paused"
        } else {
            "Live"
        };
        self.s.text(
            a.x,
            y + self.s.density(21., 12.),
            62.,
            status,
            BODY,
            k.foreground,
        );
        self.button(
            area(a.x + 64., y, a.w.min(192.) - 64., item),
            if current.fixed.is_some() {
                "Back to live"
            } else {
                "Pause"
            },
            Action::Pause,
            false,
        );
        y += item + gap;
        let each = a.w / 3.;
        for (i, (label, _)) in PERIODS.into_iter().enumerate() {
            let selected = current.fixed.is_none() && current.preset() == Some(i);
            self.button(
                area(a.x + i as f32 * each, y, each - gap, item),
                label,
                Action::Preset(i),
                selected,
            );
        }
        y += item + gap;
        let cal = self.s.density(88., 80.);
        for (i, field) in self.app.range_fields().iter().enumerate() {
            let label = format!("{} ({})", field.label, current.zone.name());
            self.s.text(
                a.x,
                y + self.s.density(15., 12.),
                a.w,
                &label,
                LABEL,
                k.foreground,
            );
            y += self.s.density(20., 16.);
            let area = area(a.x, y, a.w - cal - 4., item);
            let action = Action::RangeField(i);
            self.s.field(area, field, self.focus(action), true, None);
            self.hit(area, action);
            self.button(
                super::area(a.right() - cal, y, cal, item),
                "Calendar",
                Action::RangeCalendar(i),
                false,
            );
            y += item + gap;
            if let Some(error) = &field.error {
                y += self
                    .s
                    .para(super::area(a.x, y, a.w, 0.), error, LABEL, k.danger_on_dark);
            }
        }
        y += self.s.para(
            area(a.x, y, a.w, 0.),
            "Enter a date or a range such as now-7d to now.",
            LABEL,
            k.muted_foreground,
        );
        self.button(area(a.x, y, 86., item), "Reset", Action::RangeReset, false);
        self.button(
            area(a.x + 94., y, 86., item),
            "Apply",
            Action::RangeApply,
            true,
        );
        y += item + gap;
        self.button(
            area(a.x, y, a.w, item),
            &format!("Time zone ({})", current.zone.name()),
            Action::Zones,
            false,
        );
        y + item
    }

    fn calendar(&mut self, a: Area, item: f32, field: usize) -> f32 {
        let k = *self.s.t.tokens();
        let range = self.app.range();
        let selected = range
            .candidate(
                self.app.range_fields()[field].value(),
                self.app.timeline(),
                field == 1,
            )
            .map(|time| time.with_timezone(&range.zone).date_naive());
        let cols = ((a.w / self.s.density(68., 64.)).floor() as usize).clamp(2, 7);
        let w = a.w / cols as f32;
        let pitch = item + self.s.density(4., 0.);
        self.s.text(
            a.x,
            a.y + 12.,
            a.w,
            &format!("Dates in {}", range.zone.name()),
            LABEL,
            k.muted_foreground,
        );
        for index in 0..self.app.timeline().len() {
            let day = &self.app.timeline()[index];
            let column = index % cols;
            let row = index / cols;
            let label = range.day(day, "%m-%d");
            let chosen = selected.is_some_and(|date| range.day(day, "%F") == date.to_string());
            self.button(
                area(
                    a.x + column as f32 * w,
                    a.y + item + row as f32 * pitch,
                    w - self.s.density(4., 0.),
                    item,
                ),
                &label,
                Action::PickDay(index),
                chosen,
            );
        }
        a.y + item + self.app.timeline().len().div_ceil(cols) as f32 * pitch
    }

    fn zones(&mut self, a: Area, item: f32) -> f32 {
        let k = *self.s.t.tokens();
        let field = area(a.x, a.y, a.w, item);
        self.s.field(
            field,
            &self.app.zone_query(),
            self.focus(Action::ZoneQuery),
            true,
            None,
        );
        self.hit(field, Action::ZoneQuery);
        let current = self.app.range().zone;
        let matches = self.app.zone_matches();
        let mut y = field.bottom() + self.s.density(8., 0.);
        if matches.is_empty() {
            self.s.text(
                a.x,
                y + 12.,
                a.w,
                "No matching time zones.",
                LABEL,
                k.muted_foreground,
            );
            return y + item;
        }
        for (index, zone) in matches {
            self.button(
                area(a.x, y, a.w, item),
                zone.name(),
                Action::Zone(index),
                zone == current,
            );
            y += item;
        }
        y
    }
}
