use std::{fmt::Write, sync::LazyLock};

use kiso_tokens::Rgb;

const INTER: &[u8] = include_bytes!("fonts/inter-latin-400-normal.ttf");
const INTER_MEDIUM: &[u8] = include_bytes!("fonts/inter-latin-500-normal.ttf");
const INTER_SEMIBOLD: &[u8] = include_bytes!("fonts/inter-latin-600-normal.ttf");
const MONO: &[u8] = include_bytes!("fonts/jetbrains-mono-latin-400-normal.ttf");

#[derive(Clone, Copy)]
pub struct TextStyle {
    pub size: f32,
    pub weight: u16,
    pub mono: bool,
    pub spacing: f32,
    pub end: bool,
    pub underline: bool,
}

impl TextStyle {
    pub fn width(self, text: &str) -> f32 {
        static FACES: LazyLock<[rustybuzz::Face<'static>; 4]> = LazyLock::new(|| {
            [INTER, INTER_MEDIUM, INTER_SEMIBOLD, MONO]
                .map(|bytes| rustybuzz::Face::from_slice(bytes, 0).expect("packaged font"))
        });
        let face = &FACES[match (self.mono, self.weight) {
            (true, _) => 3,
            (_, 600..) => 2,
            (_, 500..) => 1,
            _ => 0,
        }];
        let mut buffer = rustybuzz::UnicodeBuffer::new();
        buffer.push_str(text);
        let glyphs = rustybuzz::shape(face, &[], buffer);
        let advance: i32 = glyphs
            .glyph_positions()
            .iter()
            .map(|glyph| glyph.x_advance)
            .sum();
        advance as f32 * self.size / face.units_per_em() as f32
            + self.spacing * glyphs.len().saturating_sub(1) as f32
    }
}

fn escape(text: &str) -> String {
    let mut escaped = String::with_capacity(text.len());
    for ch in text.chars() {
        match ch {
            '&' => escaped.push_str("&amp;"),
            '<' => escaped.push_str("&lt;"),
            '>' => escaped.push_str("&gt;"),
            '"' => escaped.push_str("&quot;"),
            '\'' => escaped.push_str("&#39;"),
            '\t' | '\n' | '\r' => escaped.push(ch),
            ch if !ch.is_control() => escaped.push(ch),
            _ => {}
        }
    }
    escaped
}

fn color([r, g, b]: Rgb) -> String {
    format!("#{r:02x}{g:02x}{b:02x}")
}

pub enum Shape<'a> {
    Rect([f32; 4], Rgb),
    Segments([f32; 3], f64, Rgb, Rgb),
    Scrim([f32; 4], Rgb, f32),
    Clip([f32; 4]),
    EndClip,
    Text([f32; 2], &'a str, TextStyle, Rgb),
    Circle([f32; 2], f32, Rgb),
    Path {
        points: &'a [[f32; 2]],
        color: Rgb,
        width: f32,
        dashed: bool,
        fill: Option<Rgb>,
    },
    Icon([f32; 4], &'a str, Rgb),
    Asset([f32; 4], &'a str, Rgb),
}

pub struct Svg {
    content: String,
    clip_id: u32,
}

impl Svg {
    pub fn new(width: f32, height: f32) -> Self {
        Self {
            content: format!(
                r#"<svg xmlns="http://www.w3.org/2000/svg" width="{width}" height="{height}">"#
            ),
            clip_id: 0,
        }
    }

    pub fn finish(mut self) -> String {
        self.content.push_str("</svg>");
        self.content
    }

    pub fn draw(&mut self, shape: Shape<'_>) {
        match shape {
            Shape::Rect(bounds, fill) => self.rect(bounds, fill),
            Shape::Segments(track, fraction, ink, empty) => {
                self.segments(track, fraction, ink, empty)
            }
            Shape::Scrim(bounds, ink, opacity) => self.scrim(bounds, ink, opacity),
            Shape::Clip(bounds) => self.clip(bounds),
            Shape::EndClip => self.end_clip(),
            Shape::Text([x, y], label, style, ink) => self.text(x, y, label, style, ink),
            Shape::Circle([x, y], radius, fill) => self.circle(x, y, radius, fill),
            Shape::Path {
                points,
                color,
                width,
                dashed,
                fill,
            } => self.path(points, color, width, dashed, fill),
            Shape::Icon(bounds, paths, ink) => self.icon(bounds, paths, ink),
            Shape::Asset(bounds, markup, ink) => self.asset(bounds, markup, ink),
        }
    }

    fn rect(&mut self, [x, y, w, h]: [f32; 4], fill: Rgb) {
        if w > 0. && h > 0. {
            write!(
                self.content,
                r#"<rect x="{x:.2}" y="{y:.2}" width="{w:.2}" height="{h:.2}" fill="{}"/>"#,
                color(fill)
            )
            .unwrap();
        }
    }

    fn segments(&mut self, [x, y, width]: [f32; 3], fraction: f64, ink: Rgb, track: Rgb) {
        let count = ((width + 2.) / 8.).floor().max(0.) as usize;
        let filled = (count as f64 * fraction.clamp(0., 1.)).round() as usize;
        for index in 0..count {
            self.rect(
                [x + index as f32 * 8., y, 6., 8.],
                if index < filled { ink } else { track },
            );
        }
    }

    fn scrim(&mut self, [x, y, w, h]: [f32; 4], fill: Rgb, opacity: f32) {
        write!(
            self.content,
            r#"<rect x="{x}" y="{y}" width="{w}" height="{h}" fill="{}" opacity="{opacity}"/>"#,
            color(fill)
        )
        .unwrap();
    }

    fn clip(&mut self, [x, y, w, h]: [f32; 4]) {
        self.clip_id += 1;
        let id = self.clip_id;
        write!(self.content, r#"<defs><clipPath id="c{id}"><rect x="{x:.2}" y="{y:.2}" width="{w:.2}" height="{h:.2}"/></clipPath></defs><g clip-path="url(#c{id})">"#).unwrap();
    }

    fn end_clip(&mut self) {
        self.content.push_str("</g>");
    }

    fn text(&mut self, x: f32, baseline: f32, text: &str, font: TextStyle, ink: Rgb) {
        let family = if font.mono {
            "JetBrains Mono, monospace"
        } else {
            "Inter, sans-serif"
        };
        let anchor = if font.end { "end" } else { "start" };
        let decoration = if font.underline { "underline" } else { "none" };
        write!(self.content,
            r#"<text x="{x:.2}" y="{baseline:.2}" font-family="{family}" font-size="{}" font-weight="{}" letter-spacing="{}" text-anchor="{anchor}" text-decoration="{decoration}" fill="{}" xml:space="preserve">{}</text>"#,
            font.size, font.weight, font.spacing, color(ink), escape(text),
        ).unwrap();
    }

    fn circle(&mut self, x: f32, y: f32, radius: f32, fill: Rgb) {
        write!(
            self.content,
            r#"<circle cx="{x:.2}" cy="{y:.2}" r="{radius}" fill="{}"/>"#,
            color(fill)
        )
        .unwrap();
    }

    fn path(&mut self, points: &[[f32; 2]], ink: Rgb, width: f32, dashed: bool, fill: Option<Rgb>) {
        let Some((&[x, y], rest)) = points.split_first() else {
            return;
        };
        write!(self.content, r#"<path d="M{x:.2} {y:.2}"#).unwrap();
        for [x, y] in rest {
            write!(self.content, "L{x:.2} {y:.2}").unwrap();
        }
        let fill = fill.map(color).unwrap_or_else(|| "none".into());
        let dash = if dashed {
            r#" stroke-dasharray="5 3""#
        } else {
            ""
        };
        write!(
            self.content,
            r#"" fill="{fill}" stroke="{}" stroke-width="{width}"{dash}/>"#,
            color(ink)
        )
        .unwrap();
    }

    fn icon(&mut self, [x, y, w, h]: [f32; 4], paths: &str, ink: Rgb) {
        write!(self.content, r#"<svg x="{x}" y="{y}" width="{w}" height="{h}" viewBox="0 0 24 24" fill="none" stroke="{}" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round">{paths}</svg>"#, color(ink)).unwrap();
    }

    fn asset(&mut self, [x, y, w, h]: [f32; 4], svg: &str, ink: Rgb) {
        let Some(svg) = svg.strip_prefix("<svg ") else {
            return;
        };
        write!(
            self.content,
            r#"<svg x="{x}" y="{y}" width="{w}" height="{h}" {}"#,
            svg.replace("currentColor", &color(ink))
        )
        .unwrap();
    }
}
