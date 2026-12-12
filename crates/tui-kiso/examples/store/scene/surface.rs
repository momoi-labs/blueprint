use kiso_tokens::Rgb;
use ratatui::{buffer::Buffer, layout::Rect, style::Modifier, text::Line, widgets::Widget};
use tui_kiso::{Field, Theme};
use unicode_segmentation::UnicodeSegmentation;
use unicode_width::UnicodeWidthStr;

#[cfg(feature = "graphics")]
use tui_kiso::graphics::{Region, Shape, Svg, TextStyle};

use super::super::layout::{area, Area, CELL};

#[derive(Clone, Copy)]
pub struct Font {
    size: f32,
    bold: u16,
    mono: bool,
    end: bool,
    underline: bool,
    spacing: f32,
}

impl Font {
    pub const fn new(size: f32, bold: u16) -> Self {
        Self {
            size,
            bold,
            mono: false,
            end: false,
            underline: false,
            spacing: 0.,
        }
    }

    pub const fn mono(self) -> Self {
        Self { mono: true, ..self }
    }

    pub const fn right(self) -> Self {
        Self { end: true, ..self }
    }

    pub const fn link(self) -> Self {
        Self {
            underline: true,
            ..self
        }
    }

    pub const fn spaced(self, spacing: f32) -> Self {
        Self { spacing, ..self }
    }

    #[cfg(feature = "graphics")]
    fn svg(self) -> TextStyle {
        TextStyle {
            size: self.size,
            weight: self.bold,
            mono: self.mono,
            spacing: self.spacing,
            end: self.end,
            underline: self.underline,
        }
    }
}

pub const LABEL: Font = Font::new(12., 400);
pub const BODY: Font = Font::new(14., 400);
pub const BUTTON: Font = Font::new(14., 500);
pub const CAPS: Font = Font::new(11., 500).mono().spaced(0.9);
pub const NUM: Font = Font::new(12., 400).mono();
pub const SECTION: Font = Font::new(16., 600);
pub const HEADING: Font = Font::new(22., 600);

pub enum Target<'a> {
    Text {
        buffer: &'a mut Buffer,
        #[cfg(feature = "graphics")]
        regions: Option<&'a mut Vec<Region>>,
        #[cfg(feature = "graphics")]
        zoom: i8,
    },
    #[cfg(feature = "graphics")]
    Pixels(Svg, Option<&'a mut Option<Svg>>),
}

pub struct Surface<'a> {
    pub target: Target<'a>,
    pub t: Theme,
    pub width: f32,
    pub height: f32,
    pub clip: Area,
}

impl<'a> Surface<'a> {
    pub fn text_target(buffer: &'a mut Buffer, t: Theme) -> Self {
        let width = f32::from(buffer.area.width) * CELL[0];
        let height = f32::from(buffer.area.height) * CELL[1];
        Self {
            target: Target::Text {
                buffer,
                #[cfg(feature = "graphics")]
                regions: None,
                #[cfg(feature = "graphics")]
                zoom: 0,
            },
            t,
            width,
            height,
            clip: area(0., 0., width, height),
        }
    }

    #[cfg(feature = "graphics")]
    pub fn pixel_target(width: f32, height: f32, t: Theme) -> Self {
        Self {
            target: Target::Pixels(Svg::new(width, height), None),
            t,
            width,
            height,
            clip: area(0., 0., width, height),
        }
    }

    #[cfg(feature = "graphics")]
    pub fn hybrid_target(
        buffer: &'a mut Buffer,
        t: Theme,
        regions: &'a mut Vec<Region>,
        zoom: i8,
    ) -> Self {
        let mut surface = Self::text_target(buffer, t);
        if let Target::Text {
            regions: plots,
            zoom: scale,
            ..
        } = &mut surface.target
        {
            *plots = Some(regions);
            *scale = zoom;
        }
        surface
    }

    pub fn hybrid(&self) -> bool {
        #[cfg(feature = "graphics")]
        return matches!(
            self.target,
            Target::Text {
                regions: Some(_),
                ..
            }
        );
        #[cfg(not(feature = "graphics"))]
        false
    }

    pub fn plot_height(&self, text: f32) -> f32 {
        #[cfg(feature = "graphics")]
        if let Target::Text {
            regions: Some(_),
            zoom,
            ..
        } = self.target
        {
            return (9. + f32::from(zoom)) * CELL[1];
        }
        self.density(162., text)
    }

    #[cfg(feature = "graphics")]
    pub fn graphic(&mut self, rect: Area, fill: Rgb, draw: impl FnOnce(&mut Surface, Area)) {
        let Target::Text {
            buffer,
            regions: Some(regions),
            ..
        } = &mut self.target
        else {
            return;
        };
        let visible = rect
            .cells()
            .intersection(self.clip.cells())
            .intersection(buffer.area);
        if visible.is_empty() {
            return;
        }
        let width = f32::from(visible.width) * CELL[0];
        let height = f32::from(visible.height) * CELL[1];
        let mut canvas = Surface::pixel_target(width, height, self.t);
        canvas.fill(canvas.clip, fill);
        let local = area(
            rect.x - f32::from(visible.x) * CELL[0],
            rect.y - f32::from(visible.y) * CELL[1],
            rect.w,
            rect.h,
        );
        draw(&mut canvas, local);
        if let Target::Pixels(svg, _) = canvas.target {
            regions.push(Region {
                area: visible,
                svg: svg.finish(),
                overlay: None,
            });
            for pos in visible.positions() {
                buffer[pos].set_diff_option(ratatui::buffer::CellDiffOption::Skip);
            }
        }
    }

    #[cfg(feature = "graphics")]
    pub fn with_overlay(mut self, overlay: &'a mut Option<Svg>) -> Self {
        if let Target::Pixels(_, layer) = &mut self.target {
            *layer = Some(overlay);
        }
        self
    }

    pub fn foreground(&mut self, bounds: Area, draw: impl FnOnce(&mut Self)) {
        #[cfg(feature = "graphics")]
        if let Target::Pixels(svg, Some(overlay)) = &mut self.target {
            let Some(visible) = bounds.intersect(self.clip) else {
                return;
            };
            let clipped = visible.w < bounds.w || visible.h < bounds.h;
            let layer = overlay.get_or_insert_with(|| Svg::new(self.width, self.height));
            std::mem::swap(svg, layer);
            if clipped {
                svg.draw(Shape::Clip(self.clip.units()));
            }
            draw(self);
            if let Target::Pixels(svg, Some(Some(layer))) = &mut self.target {
                if clipped {
                    svg.draw(Shape::EndClip);
                }
                std::mem::swap(svg, layer);
            }
            return;
        }
        let _ = bounds;
        draw(self);
    }

    pub fn pixels(&self) -> bool {
        match self.target {
            Target::Text { .. } => false,
            #[cfg(feature = "graphics")]
            Target::Pixels(..) => true,
        }
    }

    pub fn density(&self, pixels: f32, text: f32) -> f32 {
        if self.pixels() {
            pixels
        } else {
            text
        }
    }

    pub fn begin_clip(&mut self, clip: Area) {
        self.clip = clip;
        #[cfg(feature = "graphics")]
        if let Target::Pixels(svg, _) = &mut self.target {
            svg.draw(Shape::Clip(clip.units()));
        }
    }

    pub fn end_clip(&mut self) {
        self.clip = area(0., 0., self.width, self.height);
        #[cfg(feature = "graphics")]
        if let Target::Pixels(svg, _) = &mut self.target {
            svg.draw(Shape::EndClip);
        }
    }

    pub fn fill(&mut self, rect: Area, fill: Rgb) {
        let Some(rect) = rect.intersect(self.clip) else {
            return;
        };
        match &mut self.target {
            Target::Text { buffer, .. } => {
                let rect = rect.cells().intersection(buffer.area);
                let style = self.t.fg(self.t.tokens().foreground).bg(self.t.color(fill));
                for position in rect.positions() {
                    buffer[position].reset();
                    buffer[position].set_style(style);
                }
            }
            #[cfg(feature = "graphics")]
            Target::Pixels(svg, _) => svg.draw(Shape::Rect(rect.units(), fill)),
        }
    }

    pub fn panel(&mut self, rect: Area, fill: Rgb, border: Rgb) {
        if self.pixels() {
            self.fill(rect, border);
            self.fill(rect.inset(1.), fill);
        } else {
            self.fill(rect, fill);
        }
    }

    pub fn sheet_ticks(&mut self, frames: &[Area], sheet: Area, gap: f32) {
        if !self.pixels() {
            return;
        }
        let ink = self.t.tokens().corner_mark;
        let length = 4.;
        let half_gap = gap / 2.;
        for frame in frames {
            for (edge_x, sheet_x, dx) in
                [(frame.x, sheet.x, -1.), (frame.right(), sheet.right(), 1.)]
            {
                let x = (edge_x + dx * half_gap).round() - 1.;
                for (edge_y, sheet_y, dy) in [
                    (frame.y, sheet.y, -1.),
                    (frame.bottom(), sheet.bottom(), 1.),
                ] {
                    let y = (edge_y + dy * half_gap).round() - 1.;
                    if (edge_x - sheet_x).abs() < 1. {
                        self.fill(area(x.min(x + dx * (length - 1.)), y, length, 1.), ink);
                    }
                    if (edge_y - sheet_y).abs() < 1. {
                        self.fill(area(x, y.min(y + dy * (length - 1.)), 1., length), ink);
                    }
                }
            }
        }
    }

    pub fn outline(&mut self, rect: Area, color: Rgb) {
        if self.pixels() {
            self.fill(area(rect.x, rect.y, rect.w, 1.), color);
            self.fill(area(rect.x, rect.bottom() - 1., rect.w, 1.), color);
            self.fill(area(rect.x, rect.y, 1., rect.h), color);
            self.fill(area(rect.right() - 1., rect.y, 1., rect.h), color);
        } else {
            let start = self.clip.x.max(rect.x);
            let text = if start > rect.x { "" } else { "▌" };
            self.text(start, rect.y + 12., 8., text, LABEL, color);
        }
    }

    pub fn text_width(&self, text: &str, font: Font) -> f32 {
        #[cfg(feature = "graphics")]
        if self.pixels() {
            return font.svg().width(text);
        }
        let _ = (font.size, font.mono, font.spacing);
        text.width() as f32 * CELL[0]
    }

    fn fitting_prefix(&self, text: &str, width: f32, font: Font) -> usize {
        let boundaries: Vec<_> = text
            .grapheme_indices(true)
            .map(|(i, _)| i)
            .chain([text.len()])
            .collect();
        let index = boundaries.partition_point(|&end| self.text_width(&text[..end], font) <= width);
        boundaries[index.saturating_sub(1)]
    }

    fn fit<'s>(&self, text: &'s str, width: f32, font: Font) -> std::borrow::Cow<'s, str> {
        if self.text_width(text, font) <= width {
            return text.into();
        }
        let ellipsis = if self.pixels() { "..." } else { "…" };
        let available = width - self.text_width(ellipsis, font);
        if available < 0. {
            return "".into();
        }
        let end = self.fitting_prefix(text, available, font);
        format!("{}{ellipsis}", &text[..end]).into()
    }

    pub fn text(&mut self, x: f32, baseline: f32, width: f32, text: &str, font: Font, color: Rgb) {
        if width <= 0. || baseline < self.clip.y || baseline - 14. > self.clip.bottom() {
            return;
        }
        let text = self.fit(text, width, font);
        match &mut self.target {
            Target::Text { buffer: buf, .. } => {
                let y = ((baseline - 4.) / CELL[1]).floor().max(0.) as u16;
                let line_width = text.width() as f32 * CELL[0];
                let left = if font.end { x - line_width } else { x };
                let clip = self.clip.cells().intersection(buf.area);
                let col = (left / CELL[0]).round().max(0.) as u16;
                if y >= clip.y && y < clip.bottom() && col >= clip.x && col < clip.right() {
                    let mut style = self.t.fg(color);
                    if font.bold >= 600 {
                        style = style.add_modifier(Modifier::BOLD);
                    }
                    if font.underline {
                        style = style.add_modifier(Modifier::UNDERLINED);
                    }
                    buf.set_stringn(
                        col,
                        y,
                        text.as_ref(),
                        usize::from(clip.right() - col),
                        style,
                    );
                }
            }
            #[cfg(feature = "graphics")]
            Target::Pixels(svg, _) => {
                svg.draw(Shape::Text([x, baseline], &text, font.svg(), color))
            }
        }
    }

    pub fn wrap(&self, text: &str, width: f32, font: Font, break_after: &[char]) -> Vec<String> {
        let mut lines = Vec::new();
        for source in text.lines() {
            let mut row = String::new();
            for mut word in source.split_whitespace() {
                let join = if row.is_empty() {
                    word.to_owned()
                } else {
                    format!("{row} {word}")
                };
                if self.text_width(&join, font) <= width {
                    row = join;
                    continue;
                }
                if !row.is_empty() {
                    lines.push(std::mem::take(&mut row));
                }
                while self.text_width(word, font) > width {
                    let end = self.fitting_prefix(word, width, font);
                    if end == 0 {
                        break;
                    }
                    let end = word[..end].rfind(break_after).map_or(end, |i| {
                        i + word[i..].chars().next().unwrap().len_utf8()
                    });
                    lines.push(word[..end].to_owned());
                    word = &word[end..];
                }
                row.push_str(word);
            }
            lines.push(row);
        }
        lines
    }

    pub fn para(&mut self, rect: Area, text: &str, font: Font, color: Rgb) -> f32 {
        let line = self.density(18., 16.);
        let mut y = rect.y + self.density(13., 12.);
        for row in self.wrap(text, rect.w, font, &[]) {
            self.text(rect.x, y, rect.w, &row, font, color);
            y += line;
        }
        y - rect.y - self.density(13., 12.)
    }

    pub fn widget(&mut self, rect: Area, widget: impl Widget) {
        let (Target::Text { buffer: buf, .. }, Some(draw)) =
            (&mut self.target, rect.intersect(self.clip))
        else {
            return;
        };
        {
            let clip = self.clip.cells().intersection(buf.area);
            let [x, y] = [
                (rect.x / CELL[0]).round() as i32,
                (rect.y / CELL[1]).round() as i32,
            ];
            let w = ((rect.right() / CELL[0]).round() as i32 - x).max(0) as u16;
            let h = ((rect.bottom() / CELL[1]).round() as i32 - y).max(0) as u16;
            let visible = draw.cells().intersection(clip);
            let positions = || {
                visible.positions().filter_map(|cell| {
                    let col = (i32::from(cell.x) - x) as u16;
                    let row = (i32::from(cell.y) - y) as u16;
                    (col < w && row < h).then_some((cell, (col, row)))
                })
            };
            let mut paint = Buffer::empty(Rect::new(0, 0, w, h));
            for (cell, offset) in positions() {
                paint[offset] = buf[cell].clone();
            }
            widget.render(paint.area, &mut paint);
            for (cell, offset) in positions() {
                buf[cell] = paint[offset].clone();
            }
        }
    }

    pub fn field(
        &mut self,
        rect: Area,
        field: &Field,
        focused: bool,
        editable: bool,
        icon: Option<&str>,
    ) {
        let k = *self.t.tokens();
        let border = if field.error.is_some() {
            k.danger
        } else if focused {
            k.focus
        } else {
            k.border
        };
        let fill = if editable { k.surface } else { k.secondary };
        self.panel(rect, fill, border);
        if self.pixels() {
            let left = if let Some(paths) = icon {
                self.icon(
                    area(rect.x + 10., rect.y + (rect.h - 16.) / 2., 16., 16.),
                    paths,
                    "",
                    k.muted_foreground,
                );
                34.
            } else {
                10.
            };
            let x = rect.x + left;
            let y = rect.y + rect.h / 2. + 5.;
            let width = (rect.w - left - 10.).max(0.);
            let value = field.value();
            let caret = match &field.input {
                tui_kiso::Control::Text {
                    cursor,
                    secret,
                    shown,
                    ..
                } => {
                    let value = if *secret && !*shown {
                        "•".repeat(value.graphemes(true).count())
                    } else {
                        value.to_owned()
                    };
                    Some((value, *cursor))
                }
                _ => None,
            };
            if let Some((value, cursor)) = caret {
                let mut before = value.graphemes(true).take(cursor).collect::<String>();
                let after = value.graphemes(true).skip(cursor).collect::<String>();
                while focused && self.text_width(&before, BODY) > width - 2. {
                    let Some(first) = before.graphemes(true).next() else {
                        break;
                    };
                    before.drain(..first.len());
                }
                let ink = if value.is_empty() {
                    k.muted_foreground
                } else {
                    k.foreground
                };
                let text = if value.is_empty() {
                    field.placeholder.clone()
                } else {
                    format!("{before}{after}")
                };
                let content = |s: &mut Self| {
                    s.text(x, y, width, &text, BODY, ink);
                    if focused && editable {
                        s.fill(
                            area(x + s.text_width(&before, BODY), y - 13., 1., 16.),
                            k.foreground,
                        );
                    }
                };
                if focused && editable {
                    self.foreground(rect, content);
                } else {
                    content(self);
                }
            }
        } else {
            let span_width = ((rect.w - 16.) / CELL[0]).max(1.) as usize;
            let spans = field.spans(&self.t, span_width, focused && editable);
            self.widget(
                area(rect.x + 8., rect.y, rect.w - 16., 16.),
                Line::from(spans),
            );
            if focused || field.error.is_some() {
                self.outline(rect, border);
            }
        }
    }

    pub fn icon(&mut self, rect: Area, paths: &str, glyph: &str, ink: Rgb) {
        if rect.intersect(self.clip).is_none() {
            return;
        }
        #[cfg(feature = "graphics")]
        if let Target::Pixels(svg, _) = &mut self.target {
            svg.draw(Shape::Icon(rect.units(), paths, ink));
            return;
        }
        let _ = paths;
        self.text(rect.x, rect.y + rect.h / 2. + 4., rect.w, glyph, BODY, ink);
    }

    pub fn asset(&mut self, rect: Area, svg_markup: &str, glyph: &str, ink: Rgb) {
        #[cfg(feature = "graphics")]
        if let Target::Pixels(svg, _) = &mut self.target {
            svg.draw(Shape::Asset(rect.units(), svg_markup, ink));
            return;
        }
        let _ = svg_markup;
        self.text(rect.x, rect.y + rect.h / 2. + 4., rect.w, glyph, BODY, ink);
    }

    pub fn dot(&mut self, x: f32, y: f32, radius: f32, ink: Rgb) {
        #[cfg(feature = "graphics")]
        if let Target::Pixels(svg, _) = &mut self.target {
            svg.draw(Shape::Circle([x, y], radius, ink));
            return;
        }
        let _ = radius;
        self.text(x, y + 6., 8., "•", LABEL, ink);
    }

    pub fn path(
        &mut self,
        points: &[[f32; 2]],
        color: Rgb,
        width: f32,
        dashed: bool,
        fill: Option<Rgb>,
    ) {
        #[cfg(feature = "graphics")]
        if let Target::Pixels(svg, _) = &mut self.target {
            svg.draw(Shape::Path {
                points,
                color,
                width,
                dashed,
                fill,
            });
            return;
        }
        let _ = (width, fill);
        let glyph = if dashed { "┄" } else { "─" };
        for &[x, y] in points {
            self.text(x, y + 10., 8., glyph, LABEL, color);
        }
    }
}
