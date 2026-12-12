use super::{Painter, Rgb, Shape};

pub(super) fn symbol(label: &str) -> bool {
    let mut chars = label.chars();
    chars.next().is_some_and(|c| {
        chars.next().is_none()
            && ("╭╮╯╰┌┐┘┤┴─━═│┃┄┈└├┬┼╌╱╲╳▀▁▂▃▄▅▆▇█▌▏▐░▕▖▗▘▝▲▸▾◂◆◉○●◐✓✕⟳⌕⋯←↑→↓↗".contains(c)
                || matches!(c, '⠀'..='⣿' | '\u{e0b4}' | '\u{e0b6}'))
    })
}

impl Painter<'_> {
    pub(super) fn spinner(&mut self, cx: f32, cy: f32, tick: u32, ink: Rgb) {
        let points: Vec<_> = (0..=15)
            .map(|i| {
                let angle = (tick % 10) as f32 * std::f32::consts::TAU / 10. + i as f32 * 0.31;
                [cx + angle.cos() * 4.5, cy + angle.sin() * 4.5]
            })
            .collect();
        self.line(&points, ink, 1.8);
    }

    pub(super) fn check(&mut self, x: f32, y: f32, ink: Rgb) {
        self.line(&[[x - 4., y], [x - 1., y + 3.], [x + 4., y - 3.]], ink, 2.);
    }

    pub(super) fn mark(&mut self, s: &str, x: f32, y: f32, w: f32, ink: Rgb, bg: Rgb) {
        let (cx, cy) = (x + w / 2., y + 9.);
        match s {
            "●" | "○" | "◉" | "◐" => {
                self.svg.draw(Shape::Circle([cx, cy], 4.5, ink));
                if s != "●" {
                    self.svg.draw(Shape::Circle([cx, cy], 3.2, bg));
                }
                if s == "◉" {
                    self.svg.draw(Shape::Circle([cx, cy], 2., ink));
                }
                if s == "◐" {
                    self.rect([cx - 3., cy - 3., 3., 6.], ink);
                }
            }
            "✓" => self.check(cx, cy, ink),
            "✕" | "╳" => {
                self.line(&[[cx - 4., cy - 4.], [cx + 4., cy + 4.]], ink, 1.6);
                self.line(&[[cx + 4., cy - 4.], [cx - 4., cy + 4.]], ink, 1.6);
            }
            "⋯" => {
                for dx in [-5., 0., 5.] {
                    self.svg.draw(Shape::Circle([cx + dx, cy], 1.4, ink));
                }
            }
            "⟳" => {
                self.spinner(cx, cy, 0, ink);
                self.line(
                    &[[cx + 3., cy - 4.], [cx, cy - 4.], [cx, cy - 7.]],
                    ink,
                    1.5,
                );
            }
            "⌕" => {
                self.svg.draw(Shape::Circle([cx - 1., cy - 1.], 4., ink));
                self.svg.draw(Shape::Circle([cx - 1., cy - 1.], 2.7, bg));
                self.line(&[[cx + 1., cy + 1.], [cx + 4., cy + 4.]], ink, 1.5);
            }
            "←" | "↑" | "→" | "↓" | "↗" | "▸" | "▾" | "◂" | "▲" => {
                let (a, b) = match s {
                    "←" | "◂" => (-1., 0.),
                    "↑" | "▲" => (0., -1.),
                    "↓" | "▾" => (0., 1.),
                    "↗" => (0.7, -0.7),
                    _ => (1., 0.),
                };
                let tip = [cx + 4. * a, cy + 4. * b];
                if "←↑→↓↗".contains(s) {
                    self.line(&[[cx - 4. * a, cy - 4. * b], tip], ink, 1.4);
                }
                self.line(
                    &[
                        [cx + 3.5 * b, cy - 3.5 * a],
                        tip,
                        [cx - 3.5 * b, cy + 3.5 * a],
                    ],
                    ink,
                    1.5,
                );
            }
            "◆" => self.line(
                &[
                    [cx - 4., cy],
                    [cx, cy - 4.],
                    [cx + 4., cy],
                    [cx, cy + 4.],
                    [cx - 4., cy],
                ],
                ink,
                2.,
            ),
            "═" => {
                self.rect([x, cy - 2., w, 1.], ink);
                self.rect([x, cy + 1., w, 1.], ink);
            }
            "┄" | "┈" | "╌" => self.svg.draw(Shape::Path {
                points: &[[x, cy], [x + w, cy]],
                color: ink,
                width: 1.,
                dashed: true,
                fill: None,
            }),
            "─" | "━" | "├" | "└" | "┬" | "┼" => {
                let left = if matches!(s, "├" | "└") { cx } else { x };
                self.rect(
                    [left, cy - 1., x + w - left, if s == "━" { 2. } else { 1. }],
                    ink,
                );
                if matches!(s, "├" | "└" | "┬" | "┼") {
                    self.rect(
                        [
                            cx,
                            if s == "┬" { cy } else { y },
                            1.,
                            if matches!(s, "┬" | "└") { 9. } else { 18. },
                        ],
                        ink,
                    );
                }
            }
            "╭" | "╮" | "╯" | "╰" | "┌" | "┐" | "┘" => {
                let end = if matches!(s, "╭" | "╰" | "┌") {
                    x + w
                } else {
                    x
                };
                let bottom = if matches!(s, "╭" | "╮" | "┌" | "┐") {
                    y + 18.
                } else {
                    y
                };
                self.line(&[[end, cy - 0.5], [cx, cy - 0.5], [cx, bottom]], ink, 1.);
            }
            "┤" => self.line(&[[x, cy], [cx, cy], [cx, y], [cx, y + 18.]], ink, 1.),
            "┴" => self.line(&[[x, cy], [x + w, cy], [cx, cy], [cx, y]], ink, 1.),
            "│" | "┃" => self.rect([cx, y, if s == "┃" { 2. } else { 1. }, 18.], ink),
            "╱" | "╲" => {
                let (a, b) = if s == "╱" { (x, x + w) } else { (x + w, x) };
                self.line(&[[a, y + 18.], [b, y]], ink, 1.);
            }
            "▀" => self.rect([x, y, w, 9.], ink),
            "▌" | "▐" | "▏" | "▕" | "▖" | "▗" | "▘" | "▝" => {
                let right = matches!(s, "▐" | "▕" | "▗" | "▝");
                let width = if matches!(s, "▏" | "▕") {
                    1.
                } else {
                    w / 2.
                };
                let top = if matches!(s, "▖" | "▗") { cy } else { y };
                let height = if matches!(s, "▖" | "▗" | "▘" | "▝") {
                    9.
                } else {
                    18.
                };
                self.rect(
                    [if right { x + w - width } else { x }, top, width, height],
                    ink,
                );
            }
            "░" => self.svg.draw(Shape::Scrim([x, y, w, 18.], ink, 0.3)),
            "\u{e0b4}" | "\u{e0b6}" => self.svg.draw(Shape::Circle([cx, cy], w / 2., ink)),
            _ => {
                let ch = s.chars().next().unwrap_or_default() as u32;
                if (0x2581..=0x2588).contains(&ch) {
                    let h = (ch - 0x2580) as f32 * 18. / 8.;
                    self.rect([x, y + 18. - h, w, h], ink);
                } else if let Some(tick) = (0..10).find(|i| crate::braille(*i) == s) {
                    self.spinner(cx, cy, tick, ink);
                } else {
                    for (i, bit) in [1, 8, 2, 16, 4, 32, 64, 128].into_iter().enumerate() {
                        if ch & bit != 0 {
                            self.svg.draw(Shape::Circle(
                                [
                                    x + w * (0.25 + (i % 2) as f32 * 0.5),
                                    y + 2.25 + (i / 2) as f32 * 4.5,
                                ],
                                1.25,
                                ink,
                            ));
                        }
                    }
                }
            }
        }
    }
}
