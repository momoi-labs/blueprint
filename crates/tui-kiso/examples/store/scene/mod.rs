mod dashboards;
mod products;
mod range_menu;
mod reports;
mod shell;
pub(super) mod surface;
mod systems;
mod table;

use kiso_tokens::Rgb;
use tui_kiso::blend;

use super::action::{Action, Overlay, Panel, Plot, Route};
use super::app::Store;
use super::layout::{area, Area, Hit, Layout, CELL};
use surface::{Font, Surface, BODY, BUTTON, LABEL};

const BADGE_HEIGHT: f32 = 20.;
const BADGE_FONT: Font = Font::new(11., 400).mono();
const BADGE_DOT: f32 = 6.;
const BADGE_DOT_GAP: f32 = 4.;
const BADGE_STATUS_PAD: f32 = 9.;

pub use surface::Target;

pub const NAV: [(Route, &str, &str, &str); 4] = [
    (
        Route::Overview,
        "Overview",
        include_str!("../assets/layout-dashboard.svg"),
        "▦",
    ),
    (
        Route::Products,
        "Products",
        include_str!("../assets/package.svg"),
        "▣",
    ),
    (
        Route::Charts,
        "Charts",
        include_str!("../assets/chart-line.svg"),
        "∿",
    ),
    (
        Route::Reports,
        "Reports",
        include_str!("../assets/file-text.svg"),
        "▤",
    ),
];

pub struct Scene<'a, 's> {
    pub s: Surface<'a>,
    app: &'s Store,
    layout: Layout,
    scrolls: bool,
    preview: bool,
}

impl<'a, 's> Scene<'a, 's> {
    pub fn new(s: Surface<'a>, app: &'s Store, preview: bool) -> Self {
        let narrow = s.width < s.density(1024., 700.);
        let scroll_step = s.density(32., 16.);
        Self {
            s,
            app,
            layout: Layout::new(narrow, scroll_step, 0., 0.),
            scrolls: false,
            preview,
        }
    }

    pub fn draw(mut self) -> (Target<'a>, Layout) {
        let k = *self.s.t.tokens();
        let (width, height) = (self.s.width, self.s.height);
        self.s.fill(area(0., 0., width, height), k.background);
        let login = self.app.route() == Route::Login;
        let expanded = self.app.expanded().is_some();
        let head = if login || expanded {
            0.
        } else {
            self.s.density(60., 48.)
        };
        let footer = if self.preview {
            0.
        } else {
            self.s.density(22., 16.)
        };
        let bottom = (height - footer).max(head);
        if bottom - head < self.s.density(60., 48.) || width < self.s.density(240., 200.) {
            self.s.text(
                8.,
                22.,
                width - 16.,
                "Make the terminal larger.",
                BODY,
                k.foreground,
            );
            return (self.s.target, self.layout);
        }
        self.layout = Layout::new(self.layout.narrow, self.layout.scroll_step, head, bottom);
        let side = if head == 0. || self.layout.narrow {
            0.
        } else if self.app.rail() {
            self.s.density(60., 40.)
        } else {
            self.s.density(248., 160.)
        };
        let inset = self.s.density(24., 16.);
        if !login && !expanded {
            self.shell(side, head);
            if self.s.pixels() {
                self.guides(side, head, bottom);
            }
        }
        let clip = area(side, head, width - side, bottom - head);
        self.s.begin_clip(clip);
        self.scrolls = true;
        let scroll = if self.s.pixels() {
            self.app.scroll_top()
        } else {
            (self.app.scroll_top() / CELL[1]).round() * CELL[1]
        };
        let page = area(
            side + inset,
            head + inset - scroll,
            (width - side - inset * 2.).max(0.),
            clip.h,
        );
        let end = match self.app.route() {
            Route::Login => self.login(page),
            Route::Overview => self.dashboard(page, false),
            Route::Charts => self.dashboard(page, true),
            Route::Products => self.products(page),
            Route::Detail => self.detail(page),
            Route::Edit | Route::Create => self.form(page),
            Route::Reports => self.reports(page),
            Route::Report => self.report(page),
        };
        self.layout.measure_content(end, inset, scroll);
        self.scrolls = false;
        self.s.end_clip();
        if self.layout.scroll_limit() > 0. && !self.preview {
            let rail = area(
                width - self.s.density(4., 8.),
                head,
                self.s.density(3., 8.),
                bottom - head,
            );
            let viewport = rail.h;
            let thumb = (viewport * viewport / (viewport + self.layout.scroll_limit())).max(16.);
            let start =
                (viewport - thumb).max(0.) * (scroll / self.layout.scroll_limit()).clamp(0., 1.);
            self.s
                .fill(area(rail.x, rail.y + start, rail.w, thumb), k.border_strong);
        }
        if !self.preview {
            self.footer(bottom);
        }
        if let Some(overlay) = self.app.overlay() {
            self.layout.reset_targets();
            self.overlay(overlay, side, head);
        }
        (self.s.target, self.layout)
    }

    fn hit(&mut self, area: Area, action: Action) {
        self.layout.add_hit(
            Hit {
                area,
                action,
                scrolls: self.scrolls,
            },
            self.s.clip,
            true,
        );
    }

    fn mouse_only(&mut self, area: Area, action: Action) {
        self.layout.add_hit(
            Hit {
                area,
                action,
                scrolls: self.scrolls,
            },
            self.s.clip,
            false,
        );
    }

    fn focus(&self, action: Action) -> bool {
        !self.preview && self.app.focus() == Some(action)
    }

    fn button(&mut self, a: Area, label: &str, action: Action, primary: bool) {
        let k = *self.s.t.tokens();
        let focused = self.focus(action);
        let (fill, ink) = if primary {
            (k.primary, k.primary_foreground)
        } else {
            (k.surface, k.foreground)
        };
        let border = if focused { k.focus } else { k.border };
        self.s.panel(
            a,
            if focused && !primary {
                k.selected
            } else {
                fill
            },
            border,
        );
        if focused {
            self.s.outline(a, border);
        }
        let inset = self.s.density(10., 8.);
        self.s.text(
            a.x + inset,
            a.y + a.h / 2. + self.s.density(5., 4.),
            a.w - 2. * inset,
            label,
            BUTTON,
            ink,
        );
        self.hit(a, action);
    }

    fn icon_button(&mut self, a: Area, paths: &str, glyph: &str, action: Action) {
        let k = *self.s.t.tokens();
        let size = self.s.density(16., 8.);
        if self.focus(action) {
            self.s.panel(a, k.selected, k.focus);
            self.s.outline(a, k.focus);
        }
        let y = if self.s.pixels() {
            a.y + (a.h - size) / 2.
        } else {
            a.y
        };
        self.s.icon(
            area(a.x + (a.w - size) / 2., y, size, self.s.density(size, a.h)),
            paths,
            glyph,
            k.foreground,
        );
        self.hit(a, action);
    }

    fn link(&mut self, a: Area, text: &str, action: Action, font: Font) {
        let k = *self.s.t.tokens();
        if self.focus(action) {
            self.s.fill(a, k.selected);
        }
        self.s.text(
            a.x,
            a.y + a.h / 2. + self.s.density(5., 4.),
            a.w,
            text,
            font.link(),
            k.link,
        );
        self.hit(a, action);
    }

    fn disclosure(&mut self, a: Area, text: &str, open: bool, action: Action, font: Font) {
        let k = *self.s.t.tokens();
        if self.focus(action) {
            self.s.fill(a, k.selected);
            self.s.outline(a, k.focus);
        }
        let y = a.y + a.h / 2. + self.s.density(5., 4.);
        if self.s.pixels() {
            let path = if open {
                [[a.x, y - 10.], [a.x + 8., y - 10.], [a.x + 4., y - 2.]]
            } else {
                [[a.x, y - 10.], [a.x + 8., y - 6.], [a.x, y - 2.]]
            };
            self.s
                .path(&path, k.foreground, 0., false, Some(k.foreground));
        } else {
            self.s
                .text(a.x, y, 8., if open { "▾" } else { "▸" }, font, k.foreground);
        }
        self.s
            .text(a.x + 16., y, a.w - 16., text, font, k.foreground);
        self.hit(a, action);
    }

    fn panel(&mut self, a: Area, label: &str) -> f32 {
        let k = *self.s.t.tokens();
        let h = self.s.density(48., 24.);
        self.s.panel(a, self.glass(), k.border);
        self.s.text(
            a.x + self.s.density(16., 8.),
            a.y + self.s.density(29., 14.),
            a.w - 32.,
            label,
            surface::SECTION,
            k.foreground,
        );
        if self.s.pixels() {
            self.s.fill(area(a.x, a.y + h - 1., a.w, 1.), k.border);
        }
        a.y + h
    }

    fn glass(&self) -> Rgb {
        let k = self.s.t.tokens();
        blend(&[k.background, k.surface], 0.45)
    }

    fn badge_insets(dot: bool) -> (f32, f32) {
        if dot {
            (
                BADGE_STATUS_PAD + BADGE_DOT + BADGE_DOT_GAP,
                BADGE_STATUS_PAD,
            )
        } else {
            (8., 8.)
        }
    }

    fn badge_width(&self, label: &str, dot: bool) -> f32 {
        let (start, end) = Self::badge_insets(dot);
        start + end + self.s.text_width(label, BADGE_FONT)
    }

    fn badge(&mut self, x: f32, y: f32, label: &str, ink: Rgb, dot: bool) {
        let k = *self.s.t.tokens();
        let (start, end) = Self::badge_insets(dot);
        let w = self.badge_width(label, dot);
        if self.s.pixels() {
            let surface = if dot { k.surface } else { self.glass() };
            let base = if ink == k.foreground {
                surface
            } else if dot {
                blend(&[surface, ink], 0.1)
            } else {
                blend(&[surface, ink], 0.07)
            };
            let border = if ink == k.foreground {
                k.border
            } else if dot {
                blend(&[base, ink], 0.3)
            } else {
                blend(&[k.border, ink], 0.3)
            };
            self.s.panel(area(x, y, w, BADGE_HEIGHT), base, border);
        }
        if dot {
            self.s.dot(
                x + BADGE_STATUS_PAD + BADGE_DOT / 2.,
                y + BADGE_HEIGHT / 2.,
                BADGE_DOT / 2.,
                ink,
            );
        }
        let baseline = y + BADGE_HEIGHT / 2. + if dot { 3. } else { 4. };
        self.s
            .text(x + start, baseline, w - end, label, BADGE_FONT, ink);
    }

    fn compact(&self, a: Area) -> bool {
        if self.s.pixels() {
            self.s.width <= 640.
        } else {
            a.w < 568.
        }
    }
}
