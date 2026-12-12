use kiso_tokens::Rgb;
use ratatui::buffer::Buffer;
use ratatui::layout::Rect;
use ratatui::style::Modifier;
use unicode_width::UnicodeWidthStr;

use super::{Shape, Svg, TextStyle};
use crate::component_frame::{Layer, Paint};
use crate::theme::drawn_rgb;
use crate::{ComponentFrame, Theme};

mod marks;

const BODY: TextStyle = TextStyle {
    size: 14.,
    weight: 400,
    mono: false,
    spacing: 0.,
    end: false,
    underline: false,
};

struct Painter<'a> {
    svg: Svg,
    theme: &'a Theme,
    width: f32,
}

impl ComponentFrame {
    pub fn asset(&mut self, area: Rect, svg: &'static str, ink: Rgb) {
        self.layer(area, Paint::Asset(svg, ink));
    }

    pub fn svg(&self, theme: &Theme, cell: [f32; 2]) -> String {
        let aspect = cell[0] / cell[1];
        let width = if aspect.is_finite() && aspect > 0. {
            18. * aspect
        } else {
            9.
        };
        let w = f32::from(self.area.width) * width;
        let h = f32::from(self.area.height) * 18.;
        let mut painter = Painter {
            svg: Svg::new(w, h),
            theme,
            width,
        };
        painter.rect([0., 0., w, h], theme.tokens().background);
        let mut masked = vec![false; self.content.len()];
        let mut layers = Vec::new();
        let mut fields = vec![false; self.content.len()];
        for layer in self.layers.iter().rev() {
            let visible = layer.area.intersection(self.area) == layer.area
                && layer.area.positions().zip(&layer.cells).all(|(at, cell)| {
                    !masked[self.index_of(at.x, at.y)]
                        && !fields[self.index_of(at.x, at.y)]
                        && self[at] == *cell
                });
            if visible {
                for at in layer.area.positions() {
                    let index = self.index_of(at.x, at.y);
                    if matches!(layer.paint, Paint::Field(_)) {
                        fields[index] = true;
                    } else {
                        masked[index] = true;
                    }
                }
                layers.push(layer);
            }
        }
        for y in self.area.rows().map(|row| row.y) {
            painter.row(self, y, &masked, &fields);
        }
        for layer in layers {
            painter.layer(layer, self.area);
        }
        painter.svg.finish()
    }
}

impl Painter<'_> {
    fn rect(&mut self, bounds: [f32; 4], ink: Rgb) {
        self.svg.draw(Shape::Rect(bounds, ink));
    }

    fn outline(&mut self, [x, y, w, h]: [f32; 4], ink: Rgb, size: f32) {
        let size = size.min(w).min(h);
        self.rect([x, y, w, size], ink);
        self.rect([x, y + h - size, w, size], ink);
        self.rect([x, y, size, h], ink);
        self.rect([x + w - size, y, size, h], ink);
    }

    fn line(&mut self, points: &[[f32; 2]], color: Rgb, width: f32) {
        self.svg.draw(Shape::Path {
            points,
            color,
            width,
            dashed: false,
            fill: None,
        });
    }

    fn row(&mut self, buf: &Buffer, y: u16, masked: &[bool], fields: &[bool]) {
        let top = f32::from(y - buf.area.y) * 18.;
        let r = self.theme.tokens();
        let cw = self.width;
        let cell = |x| &buf[(buf.area.x + x, y)];
        let show = |x| !masked[buf.index_of(buf.area.x + x, y)];
        let field = |x| fields[buf.index_of(buf.area.x + x, y)];
        let mut x = 0;
        while x < buf.area.width {
            let start = x;
            let bg = cell(x).bg;
            x += 1;
            while x < buf.area.width && cell(x).bg == bg && show(x) == show(start) {
                x += 1;
            }
            if show(start) {
                if let Some(rgb) = drawn_rgb(bg).filter(|rgb| *rgb != r.background) {
                    self.rect(
                        [f32::from(start) * cw, top, f32::from(x - start) * cw, 18.],
                        rgb,
                    );
                }
            }
        }
        x = 0;
        while x < buf.area.width {
            let start = x;
            let at = cell(x);
            let s = at.symbol();
            let left = f32::from(start) * cw;
            x = x.saturating_add(s.width().max(1) as u16);
            if !show(start) || s == " " || s.is_empty() {
                continue;
            }
            let ink = drawn_rgb(at.fg).unwrap_or(r.foreground);
            if !field(start)
                && matches!(s, "▗" | "▝" | "▐")
                && start + 1 < buf.area.width
                && (field(start + 1) || !show(start + 1))
            {
                continue;
            }
            if !field(start)
                && matches!(s, "▖" | "▘" | "▌")
                && start > 0
                && (field(start - 1) || !show(start - 1))
            {
                continue;
            }
            if marks::symbol(s) {
                if matches!(s, "─" | "━" | "═" | "┄" | "┈" | "╌" | "▄" | "▀" | "█" | "░")
                {
                    while x < buf.area.width && show(x) && cell(x) == at {
                        x += 1;
                    }
                }
                self.mark(
                    s,
                    left,
                    top,
                    f32::from(x - start) * cw,
                    ink,
                    drawn_rgb(at.bg).unwrap_or(r.background),
                );
                continue;
            }
            let mut label = String::from(s);
            while x < buf.area.width && show(x) {
                let next = cell(x);
                if field(start) != field(x)
                    || next.bg != at.bg
                    || marks::symbol(next.symbol())
                    || (next.symbol() != " " && (next.fg != at.fg || next.modifier != at.modifier))
                {
                    break;
                }
                if next.symbol() == " " && (x + 1 == buf.area.width || cell(x + 1).symbol() == " ")
                {
                    break;
                }
                label.push_str(next.symbol());
                x = x.saturating_add(next.symbol().width().max(1) as u16);
            }
            let label = label.trim_end();
            let numeric = label.starts_with(|c: char| c.is_ascii_digit() || c == '$');
            let edit = field(start)
                || drawn_rgb(at.bg) == Some(r.input)
                || (drawn_rgb(at.bg) == Some(r.primary)
                    && (start > 0 && drawn_rgb(cell(start - 1).bg) == Some(r.input)
                        || x < buf.area.width && drawn_rgb(cell(x).bg) == Some(r.input)));
            let mono = edit
                || numeric
                || label.contains("://")
                || label.contains('/')
                || label.contains("  ");
            let style = TextStyle {
                weight: if at.modifier.contains(Modifier::BOLD) {
                    600
                } else {
                    400
                },
                underline: at.modifier.contains(Modifier::UNDERLINED),
                mono,
                size: if edit {
                    (cw / 0.6).min(16.)
                } else if mono {
                    13.
                } else {
                    14.
                },
                spacing: if edit { (cw - 9.6).max(0.) } else { 0. },
                ..BODY
            };
            let room = f32::from(x - start) * cw;
            self.label([left, top + 14.], label, style, ink, room);
        }
    }

    fn label(&mut self, [x, y]: [f32; 2], text: &str, mut style: TextStyle, color: Rgb, room: f32) {
        if room <= 0. || text.is_empty() {
            return;
        }
        let width = style.width(text);
        if width > room {
            style.size *= room / width;
        }
        self.svg.draw(Shape::Text([x, y], text, style, color));
    }

    fn layer(&mut self, layer: &Layer, viewport: Rect) {
        let area = layer.area;
        let x = f32::from(area.x - viewport.x) * self.width;
        let y = f32::from(area.y - viewport.y) * 18.;
        let w = f32::from(area.width) * self.width;
        let h = f32::from(area.height) * 18.;
        let r = self.theme.tokens();
        let bg = drawn_rgb(layer.cells[0].bg).unwrap_or(r.background);
        let cy = y + h / 2.;
        match &layer.paint {
            Paint::Plot {
                series,
                scale,
                grid,
                cursor,
            } => {
                let surface = layer
                    .cells
                    .iter()
                    .find(|cell| drawn_rgb(cell.bg) != Some(r.selected))
                    .and_then(|cell| drawn_rgb(cell.bg))
                    .unwrap_or(r.background);
                self.rect([x, y, w, h], surface);
                self.svg.draw(Shape::Clip([x, y, w, h]));
                let pad = if *grid { 9. } else { 2. };
                let height = (h - 2. * pad).max(1.);
                if *grid {
                    for dy in [0., height / 2., height] {
                        self.svg.draw(Shape::Path {
                            points: &[[x, y + pad + dy], [x + w, y + pad + dy]],
                            color: r.border,
                            width: 1.,
                            dashed: true,
                            fill: None,
                        });
                    }
                }
                if let Some(cursor) = cursor {
                    let at = x + cursor * w;
                    self.line(&[[at, y], [at, y + h]], r.focus, 1.);
                }
                let n = series
                    .iter()
                    .map(|(_, v)| v.len())
                    .max()
                    .unwrap_or_default();
                let (lo, hi) = *scale;
                let factor = crate::meter::scale_factor(lo, hi);
                let range = hi * factor - lo * factor;
                for (color, values) in series {
                    let ink = drawn_rgb(*color).unwrap_or(r.link);
                    let mut points = Vec::new();
                    for (i, value) in values.iter().chain([&None]).enumerate() {
                        if let Some(value) = value.filter(|n| n.is_finite()) {
                            let fx = if n > 1 {
                                i as f32 / (n - 1) as f32
                            } else {
                                0.5
                            };
                            let fy = if hi > lo {
                                ((value.clamp(lo, hi) * factor - lo * factor) / range) as f32
                            } else {
                                0.5
                            };
                            let point = [x + fx * w, y + pad + (1. - fy) * height];
                            points.push(point);
                            if *cursor == Some(fx) {
                                self.svg.draw(Shape::Circle(point, 4., ink));
                            }
                        } else {
                            match points.as_slice() {
                                [] => {}
                                [point] => self.svg.draw(Shape::Circle(*point, 2., ink)),
                                path => self.line(path, ink, if *grid { 2. } else { 1.5 }),
                            }
                            points.clear();
                        }
                    }
                }
                self.svg.draw(Shape::EndClip);
            }
            Paint::Field(flags) => {
                let inset = if area.height > 1 && layer.cells[0].symbol() == "▄" {
                    9.
                } else {
                    0.
                };
                let (color, stroke) = if flags.disabled {
                    (r.border, 1.)
                } else if flags.invalid {
                    (r.danger, 2.)
                } else if flags.focused {
                    (r.focus, 2.)
                } else {
                    (r.border_strong, 1.)
                };
                self.outline([x, y + inset, w, h - 2. * inset], color, stroke);
            }
            Paint::Asset(svg, ink) => self.svg.draw(Shape::Asset([x, y, w, h], svg, *ink)),
            Paint::Meter {
                fraction,
                ink,
                surface,
            } => {
                self.rect([x, y, w, h], *surface);
                self.svg.draw(Shape::Segments(
                    [x, cy - 4., w],
                    *fraction,
                    *ink,
                    r.secondary,
                ));
            }
            Paint::Value(text) => {
                self.rect([x, y, w, h], bg);
                self.label(
                    [x, y + 15.],
                    text,
                    TextStyle {
                        size: 18.,
                        weight: 600,
                        ..BODY
                    },
                    r.foreground,
                    w + 2.,
                );
            }
            Paint::Button {
                label,
                fill,
                ink,
                surface,
                focused,
                loading,
            } => {
                self.rect([x, y, w, h], *surface);
                let height = if area.height == 1 { 18. } else { 36. };
                let bounds = [x, cy - height / 2., w, height];
                if let Some(fill) = fill {
                    self.rect(bounds, *fill);
                }
                if *focused {
                    self.outline(bounds, r.focus, 2.);
                }
                let style = TextStyle {
                    weight: 500,
                    ..BODY
                };
                let pad = if loading.is_some() { 18. } else { 0. };
                let left = x + ((w - style.width(label) - pad) / 2.).max(0.);
                let clipped = w < 18.;
                if clipped {
                    self.svg.draw(Shape::Clip([x, y, w, h]));
                }
                if let Some(tick) = loading {
                    self.spinner(left + 6., cy, *tick, *ink);
                }
                if marks::symbol(label) {
                    self.mark(
                        label,
                        x + w / 2. - 7.,
                        cy - 9.,
                        14.,
                        *ink,
                        fill.unwrap_or(*surface),
                    );
                } else {
                    self.label([left + pad, cy + 5.], label, style, *ink, w - pad);
                }
                if clipped {
                    self.svg.draw(Shape::EndClip);
                }
            }
            Paint::Switch {
                on,
                track,
                thumb,
                surface,
                focus,
            } => {
                self.rect([x, y, w, h], *surface);
                self.rect([x, cy - 8., w, 16.], *track);
                let inset = 2_f32.min(w / 8.);
                self.rect(
                    [
                        x + inset + if *on { w / 2. } else { 0. },
                        cy - 6.,
                        w / 2. - 2. * inset,
                        12.,
                    ],
                    *thumb,
                );
                if *focus {
                    self.outline([x, y, w, h], r.focus, 2.);
                }
            }
            Paint::Check {
                checked,
                mixed,
                flags,
                surface,
            } => {
                self.rect([x, y, w, h], *surface);
                let clipped = w < 18.;
                if clipped {
                    self.svg.draw(Shape::Clip([x, y, w, h]));
                }
                let cx = x + w / 2.;
                let (fill, ink) = if flags.disabled {
                    (r.disabled_surface, r.disabled)
                } else if *checked || *mixed {
                    (r.primary, r.primary_foreground)
                } else {
                    (r.input, r.border_strong)
                };
                self.rect([cx - 7., cy - 7., 14., 14.], fill);
                if *mixed {
                    self.rect([cx - 4., cy - 1., 8., 2.], ink);
                } else if *checked {
                    self.check(cx, cy, ink);
                } else {
                    self.outline([cx - 7., cy - 7., 14., 14.], ink, 1.);
                }
                if !flags.disabled && (flags.focused || flags.invalid) {
                    self.outline(
                        [cx - 9., cy - 9., 18., 18.],
                        if flags.invalid { r.danger } else { r.focus },
                        1.5,
                    );
                }
                if clipped {
                    self.svg.draw(Shape::EndClip);
                }
            }
        }
    }
}
