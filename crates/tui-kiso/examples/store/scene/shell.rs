use tui_kiso::Scrim;

use super::surface::{CAPS, HEADING, SECTION};
use super::{area, Action, Area, Overlay, Route, Scene, BODY, BUTTON, LABEL, NAV};

const MARK: &str = include_str!("../assets/shop-mark.svg");
const MENU: &str = include_str!("../assets/menu.svg");
const RAIL: &str = include_str!("../assets/panel-left-close.svg");
const USER: &str = include_str!("../assets/circle-user.svg");

const KEYS: [(&str, &str); 13] = [
    ("o p c r", "Overview, Products, Charts, Reports"),
    ("Tab / Shift+Tab", "Next or previous control"),
    ("Enter / Esc", "Activate a control or go back"),
    ("Up / Down, PgUp / PgDn", "Select a row or scroll"),
    ("/, n, e", "Search, create, edit a product"),
    ("Ctrl+U, Ctrl+S", "Clear a field, save a product"),
    ("t, Space, f", "Pick a range, pause, refresh Overview"),
    (
        "Left / Right, v, s, e",
        "Inspect a date, expand Orders or Stock, show exact values",
    ),
    ("y, w", "Focus Shop systems, export the monthly report"),
    ("b, u, d", "Sidebar, account, change theme"),
    (
        "g, + / - / 0",
        "Switch graphics and text, zoom or reset graphics",
    ),
    ("?, F1", "Keyboard help"),
    ("q, Ctrl+C", "Quit"),
];

impl Scene<'_, '_> {
    pub(super) fn shell(&mut self, side: f32, head: f32) {
        let k = *self.s.t.tokens();
        let width = self.s.width;
        let pixels = self.s.pixels();
        let toggle_w = self.s.density(32., 24.);
        let toggle = area(
            side + self.s.density(20., 8.),
            self.s.density(13., 8.),
            toggle_w,
            self.s.density(32., 24.),
        );
        self.s.fill(area(0., 0., width, head), self.glass());
        if side > 0. {
            self.navigation(
                area(0., 0., side, self.layout.bottom),
                head,
                !self.app.rail(),
            );
        } else {
            let mark = area(
                self.s.density(64., 40.),
                self.s.density(14., 7.),
                self.s.density(32., 16.),
                self.s.density(32., 20.),
            );
            self.s.asset(mark, MARK, "煙", k.foreground);
        }
        self.s
            .fill(area(0., head - self.s.density(1., 0.), width, 1.), k.border);
        self.icon_button(
            toggle,
            if self.layout.narrow { MENU } else { RAIL },
            "≡",
            Action::Sidebar,
        );
        let account = area(
            width - self.s.density(52., 32.),
            toggle.y,
            toggle.w,
            toggle.h,
        );
        self.icon_button(account, USER, "◎", Action::Account);
        let badge_x = self.s.density(width - 141., width - 128.);
        if width > 320. {
            self.badge(
                badge_x,
                self.s.density(19.5, 10.),
                "Shop open",
                k.foreground,
                false,
            );
        }
        let cr_x = side
            + if self.layout.narrow {
                self.s.density(108., 64.)
            } else {
                self.s.density(64., 40.)
            };
        let cr_width = (badge_x - cr_x - 14.).max(0.);
        let baseline = self.s.density(34., 28.);
        if cr_width > self.s.density(85., 104.) {
            let mut x = cr_x;
            let mut rest = cr_width;
            if cr_width > self.s.density(172., 216.) {
                let label = "Back office";
                self.s.text(x, baseline, rest, label, LABEL, k.foreground);
                let gap = self.s.text_width(label, LABEL) + self.s.density(10., 8.);
                self.s
                    .text(x + gap, baseline, 8., "/", LABEL, k.muted_foreground);
                let advance = gap + self.s.density(12., 16.);
                x += advance;
                rest -= advance;
            }
            let domain = self.app.route().nav();
            match self.app.route() {
                Route::Detail | Route::Edit | Route::Create | Route::Report => {
                    let label = domain.name();
                    let span = self.s.text_width(label, LABEL) + 4.;
                    self.link(
                        area(x, baseline - 18., span, if pixels { 26. } else { 28. }),
                        label,
                        Action::Go(domain),
                        LABEL,
                    );
                    x += span + self.s.density(8., 4.);
                    rest -= span + self.s.density(8., 4.);
                    self.s.text(x, baseline, 8., "/", LABEL, k.muted_foreground);
                    x += 12.;
                    rest -= 12.;
                    if self.app.route() == Route::Edit && rest > self.s.density(170., 200.) {
                        let record = &self.app.product().name;
                        let span = self.s.text_width(record, LABEL).min(rest - 44.);
                        self.link(
                            area(x, baseline - 18., span, if pixels { 26. } else { 28. }),
                            record,
                            Action::Go(Route::Detail),
                            LABEL,
                        );
                        x += span + 12.;
                        rest -= span + 12.;
                        self.s.text(x, baseline, rest, "Edit", LABEL, k.foreground);
                    } else {
                        let title = if self.app.route() == Route::Report {
                            super::super::data::MONTHS[self.app.month()].name.to_owned()
                        } else {
                            self.app.title()
                        };
                        self.s.text(x, baseline, rest, &title, LABEL, k.foreground);
                    }
                }
                _ => self.s.text(
                    x,
                    baseline,
                    rest,
                    self.app.route().name(),
                    LABEL,
                    k.foreground,
                ),
            }
        }
    }

    fn navigation(&mut self, a: Area, head: f32, full: bool) {
        let k = *self.s.t.tokens();
        self.s.fill(a, k.sidebar);
        self.s.fill(area(a.x, a.y, a.w, head), k.accent_surface);
        self.s.fill(area(a.right() - 1., a.y, 1., a.h), k.border);
        let mark_x = a.x
            + if full {
                self.s.density(18., 8.)
            } else {
                self.s.density(14., 12.)
            };
        let mark = area(
            mark_x,
            a.y + self.s.density(14., 1.),
            self.s.density(32., 16.),
            self.s.density(32., 24.),
        );
        self.s.asset(mark, MARK, "煙", k.foreground);
        if full {
            let x = a.x + self.s.density(57.5, 32.);
            self.s.text(
                x,
                a.y + self.s.density(25., 17.),
                a.w - (x - a.x) - 6.,
                "Tabi & Smoke",
                LABEL,
                k.foreground,
            );
            self.s.text(
                x,
                a.y + self.s.density(43., 34.),
                a.w - (x - a.x) - 6.,
                "Ninja supply, back office",
                LABEL,
                k.muted_foreground,
            );
            self.s.text(
                a.x + self.s.density(16., 8.),
                a.y + head + self.s.density(24., 14.),
                a.w - 24.,
                "SHOP",
                CAPS,
                k.muted_foreground,
            );
            self.s.text(
                a.x + self.s.density(16., 8.),
                a.y + head + self.s.density(128., 78.),
                a.w - 24.,
                "INSIGHTS",
                CAPS,
                k.muted_foreground,
            );
        }
        if self.app.rail() && !self.layout.narrow {
            self.hit(area(a.x, a.y, a.w, head), Action::Home);
        }
        for (i, (route, label, icon, glyph)) in NAV.into_iter().enumerate() {
            let center = a.y
                + head
                + if self.s.pixels() {
                    [48.5, 82.5, 152., 186.][i]
                } else {
                    [32., 48., 96., 112.][i]
                };
            let pitch = self.s.density(32., 16.);
            let row = area(a.x, center - pitch / 2., a.w - 1., pitch);
            let action = Action::Go(route);
            let active = self.app.route().nav() == route;
            let focused = self.focus(action);
            if active || focused {
                if !self.s.pixels() || focused {
                    self.s.fill(row, k.selected);
                }
                let mark = area(
                    row.x,
                    row.y + self.s.density(2., 0.),
                    self.s.density(2., 8.),
                    pitch - self.s.density(4., 0.),
                );
                if self.s.pixels() {
                    self.s.fill(mark, if focused { k.focus } else { k.primary });
                } else {
                    self.s
                        .text(mark.x, center + 4., mark.w, "▌", LABEL, k.primary);
                }
            }
            let ink = if active || focused {
                k.foreground
            } else {
                k.muted_foreground
            };
            let size = self.s.density(14., 8.);
            let icon_x = a.x
                + if full {
                    self.s.density(26., 12.)
                } else {
                    self.s.density(23., 16.)
                };
            self.s.icon(
                area(icon_x, center - size / 2., size, size),
                icon,
                glyph,
                ink,
            );
            if full {
                let x = a.x + self.s.density(47.5, 32.);
                self.s.text(
                    x,
                    center + self.s.density(5., 4.),
                    a.right() - x - 16.,
                    label,
                    BUTTON,
                    ink,
                );
                if route == Route::Products && self.app.attention().next().is_some() {
                    self.s
                        .dot(a.right() - self.s.density(20., 12.), center, 3., k.warning);
                }
            }
            self.hit(row, action);
        }
        if self.s.pixels() {
            self.s
                .fill(area(a.x + 8., a.y + head + 107., a.w - 17., 1.), k.border);
        }
    }

    pub(super) fn guides(&mut self, side: f32, head: f32, bottom: f32) {
        let k = *self.s.t.tokens();
        let ink = tui_kiso::blend(&[k.background, k.border], 0.5);
        let width = self.s.width - side;
        for x in [side + 52., self.s.width - 52.] {
            self.s.fill(area(x, head, 1., bottom - head), ink);
        }
        let midpoint = side + width / 2.;
        self.s
            .path(&[[midpoint, head], [midpoint, bottom]], ink, 1., true, None);
        let halfway = (head + bottom) / 2.;
        self.s.path(
            &[[side, halfway], [self.s.width, halfway]],
            ink,
            1.,
            true,
            None,
        );
    }

    pub(super) fn footer(&mut self, bottom: f32) {
        let k = *self.s.t.tokens();
        let rect = area(0., bottom, self.s.width, self.s.height - bottom);
        self.s.panel(rect, self.glass(), k.border);
        let y = bottom + self.s.density(15., 12.);
        let label = if self.s.pixels() {
            "Pixels"
        } else if self.s.hybrid() {
            "Hybrid"
        } else {
            "Text"
        };
        let hint = if self.app.notice().is_empty() {
            if self.app.route() == Route::Login {
                "Tab next  Enter sign in  Esc quit"
            } else {
                "o Overview   p Products   c Charts   r Reports"
            }
        } else {
            self.app.notice()
        };
        let help = self.s.density(64., 64.);
        self.link(area(8., bottom, 58., rect.h), label, Action::Mode, LABEL);
        self.s.text(
            72.,
            y,
            self.s.width - help - 78.,
            hint,
            LABEL,
            k.muted_foreground,
        );
        if self.app.route() != Route::Login {
            self.link(
                area(self.s.width - help, bottom, help - 8., rect.h),
                "Help",
                Action::Help,
                LABEL,
            );
        }
    }

    pub(super) fn overlay(&mut self, overlay: Overlay, side: f32, head: f32) {
        let k = *self.s.t.tokens();
        let room = area(0., 0., self.s.width, self.s.height);
        let pitch = self.s.density(34., 24.);
        let pad = self.s.density(12., 8.);
        match overlay {
            Overlay::Drawer => {
                self.scrim(room, Action::Close);
                let w = room.w.min(self.s.density(270., 192.));
                self.navigation(area(0., 0., w, room.h), head, true);
                self.button(area(w - 48., 8., 40., pitch), "×", Action::Close, false);
            }
            Overlay::Account | Overlay::Theme => {
                let labels: &[(&str, Action)] = if overlay == Overlay::Account {
                    &[("Theme", Action::Theme), ("Sign out", Action::SignOut)]
                } else {
                    &[
                        ("Light", Action::Light(true)),
                        ("Dark", Action::Light(false)),
                        ("System", Action::SystemTheme),
                    ]
                };
                self.mouse_only(room, Action::Close);
                let x = (room.w - 222.).max(8.);
                let a = area(x, head + 4., 206., pitch * (labels.len() + 1) as f32 + pad);
                self.s.panel(a, k.popover, k.border);
                self.s.text(
                    x + pad,
                    a.y + pitch * 0.7,
                    a.w - pad * 2.,
                    if overlay == Overlay::Account {
                        "Aki Morino"
                    } else {
                        "Theme"
                    },
                    SECTION,
                    k.foreground,
                );
                for (i, &(label, action)) in labels.iter().enumerate() {
                    self.button(
                        area(x + pad, a.y + pitch * (i + 1) as f32, a.w - pad * 2., pitch),
                        label,
                        action,
                        overlay == Overlay::Theme && action == self.app.theme_choice(),
                    );
                }
            }
            Overlay::Range | Overlay::Calendar(_) | Overlay::Zones => {
                self.range_menu(overlay, room, side, head)
            }
            Overlay::Help => {
                self.scrim(room, Action::Close);
                let w = (room.w - 32.).min(700.);
                let h = (room.h - 32.).min(pitch * 14. + 24.);
                let a = area((room.w - w) / 2., (room.h - h) / 2., w, h);
                self.s.panel(a, k.popover, k.border);
                self.s.text(
                    a.x + pad,
                    a.y + pitch * 0.7,
                    a.w - 80.,
                    "Keyboard shortcuts",
                    HEADING,
                    k.foreground,
                );
                self.button(
                    area(a.right() - 70., a.y + 2., 62., pitch),
                    "Close",
                    Action::Close,
                    false,
                );
                let clip = area(a.x + pad, a.y + pitch + 4., a.w - pad * 2., h - pitch - 10.);
                self.s.begin_clip(clip);
                let mut y = clip.y - self.app.overlay_top();
                for (keys, label) in KEYS {
                    self.s.text(
                        clip.x + 2.,
                        y + self.s.density(15., 12.),
                        clip.w,
                        keys,
                        CAPS,
                        k.foreground,
                    );
                    if clip.w > self.s.density(515., 540.) {
                        self.s.text(
                            clip.x + 212.,
                            y + self.s.density(15., 12.),
                            clip.w - 212.,
                            label,
                            LABEL,
                            k.muted_foreground,
                        );
                        y += self.s.density(26., 16.);
                    } else {
                        y += self.s.density(18., 16.);
                        y += self.s.para(
                            area(clip.x + 2., y, clip.w - 4., 0.),
                            label,
                            LABEL,
                            k.muted_foreground,
                        ) + self.s.density(7., 0.);
                    }
                }
                self.layout.measure_overlay(clip, y, self.app.overlay_top());
                self.s.end_clip();
            }
            Overlay::Leave(_) | Overlay::Reset => {
                self.scrim(room, Action::Close);
                let w = (room.w - 32.).min(480.);
                let h = self.s.density(152., 112.);
                let a = area((room.w - w) / 2., (room.h - h) / 2., w, h);
                self.s.panel(a, k.popover, k.border);
                let leaving = matches!(overlay, Overlay::Leave(_));
                let (title, message) = if leaving {
                    ("Discard changes?", "The changes in this form will be lost.")
                } else {
                    (
                        "Reset password",
                        "Ask the shop owner to reset your password.",
                    )
                };
                self.s.text(
                    a.x + pad,
                    a.y + pitch,
                    a.w - pad * 2.,
                    title,
                    HEADING,
                    k.foreground,
                );
                self.s.para(
                    area(a.x + pad, a.y + pitch + 6., a.w - pad * 2., 0.),
                    message,
                    BODY,
                    k.foreground,
                );
                self.button(
                    area(a.x + pad, a.bottom() - pitch - pad, 96., pitch),
                    if leaving { "Keep editing" } else { "Close" },
                    Action::Close,
                    false,
                );
                if leaving {
                    self.button(
                        area(
                            a.x + pad + 104.,
                            a.bottom() - pitch - pad,
                            (a.w - 120.).min(160.),
                            pitch,
                        ),
                        "Discard",
                        Action::Leave,
                        true,
                    );
                }
            }
        }
    }

    pub(super) fn scrim(&mut self, room: Area, action: Action) {
        let theme = self.s.t;
        if self.s.pixels() {
            #[cfg(feature = "graphics")]
            if let super::Target::Pixels(svg, _) = &mut self.s.target {
                svg.draw(tui_kiso::graphics::Shape::Scrim(
                    [room.x, room.y, room.w, room.h],
                    theme.tokens().foreground,
                    0.25,
                ));
            }
        } else {
            self.s.widget(room, Scrim::new(&theme));
        }
        self.mouse_only(room, action);
    }

    pub(super) fn login(&mut self, page: Area) -> f32 {
        let k = *self.s.t.tokens();
        let width = page.w.min(510.);
        let x = page.x + (page.w - width) / 2.;
        let base = page.y + self.s.density(42., 16.);
        let pitch = self.s.density(38., 24.);
        self.s
            .asset(area(x, base, 32., 32.), MARK, "煙", k.foreground);
        self.s.text(
            x + 40.,
            base + 21.,
            width - 40.,
            "Tabi & Smoke",
            SECTION,
            k.foreground,
        );
        self.s.text(
            x,
            base + 55.,
            width,
            "Sign in to the back office",
            HEADING,
            k.foreground,
        );
        let mut y = base + 65.;
        y += self.s.para(
            area(x, y, width, 0.),
            "Use the email address the shop invited.",
            BODY,
            k.muted_foreground,
        ) + 12.;
        if let Some(failure) = self.app.login_failure() {
            let (title, message) = failure.text();
            y += self.s.para(area(x, y, width, 0.), title, SECTION, k.danger);
            y += self
                .s
                .para(area(x, y, width, 0.), message, LABEL, k.muted_foreground)
                + 10.;
        }
        for (i, field) in self.app.login_fields().iter().enumerate() {
            self.s
                .text(x, y + 12., width, &field.label, LABEL, k.foreground);
            let a = area(x, y + 16., width - if i == 1 { 80. } else { 0. }, pitch);
            let action = Action::LoginField(i);
            self.s.field(a, field, self.focus(action), true, None);
            self.hit(a, action);
            if i == 1 {
                let shown = matches!(field.input, tui_kiso::Control::Text { shown: true, .. });
                self.button(
                    area(a.right() + 4., a.y, 76., pitch),
                    if shown { "Hide" } else { "Show" },
                    Action::TogglePassword,
                    false,
                );
            }
            y += pitch + 24.;
        }
        self.button(area(x, y, 104., pitch), "Sign in", Action::SignIn, true);
        self.link(
            area(x + 116., y, 120., pitch),
            "Reset password",
            Action::ResetPassword,
            LABEL,
        );
        y += pitch + 12.;
        self.button(
            area(x, y, width.min(190.), pitch),
            "Trouble signing in?",
            Action::LoginHelp,
            false,
        );
        if self.app.login_help() {
            y += pitch + self.s.para(area(x, y + pitch + 4., width, 0.),
                "No account yet? Ask the shop owner to invite your email.\nLocked out? Wait 15 minutes, or ask the shop owner.",
                LABEL, k.muted_foreground);
        }
        y + pitch
    }
}
