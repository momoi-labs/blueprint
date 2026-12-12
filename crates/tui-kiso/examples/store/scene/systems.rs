use super::surface::{BUTTON, CAPS, LABEL};
use super::{area, Area, Scene};

const NODES: [(&str, &str, &str); 7] = [
    ("Route", "best-gear.ninja", "https://best-gear.ninja"),
    (
        "Repository",
        "tabiandsmoke/storefront",
        "git.best-gear.ninja/storefront · branch: main",
    ),
    ("Image", "storefront:2026.09.18", "Built 18 Sep, 142 MB"),
    ("Service", "shop-web", "3 replicas · port: 8000"),
    ("Service", "shop-orders", "1 replica"),
    ("Database", "shop-db", "postgres:17 · volume: shop-data"),
    ("Cache · failed", "shop-cache", "redis:7"),
];
const ROWS: [usize; NODES.len()] = [0, 0, 1, 2, 2, 3, 3];
const RIGHT_COLUMN: [bool; NODES.len()] = [false, true, true, false, true, false, true];
const CONNECTIONS: &str = "Repository builds Image. Route forwards to Web. Image deploys Web and Orders. Web and Orders use Database. Web uses the failed Cache.";

impl Scene<'_, '_> {
    pub(super) fn systems(&mut self, a: Area) -> f32 {
        #[cfg(feature = "graphics")]
        if self.s.pixels() {
            let diagram = pixels::Diagram::layout(&self.s, a);
            let bounds = diagram.bounds();
            let glass = self.glass();
            self.panel(bounds, "Shop systems");
            diagram.draw(&mut self.s, glass);
            return bounds.bottom();
        }
        let k = *self.s.t.tokens();
        let row = 64.;
        let h = 96. + row * 4.;
        let top = self.panel(area(a.x, a.y, a.w, h), "Shop systems");
        let pad = 8.;
        let width = (a.w - pad * 3.) / 2.;
        let y = top + 8.;
        for (i, (kind, title, detail)) in NODES.into_iter().enumerate() {
            let layer = ROWS[i];
            let right = RIGHT_COLUMN[i];
            let x = if right {
                a.x + width + pad * 2.
            } else {
                a.x + pad
            };
            let rect = area(x, y + row * layer as f32, width, 48.);
            self.s
                .panel(rect, k.surface, if i == 6 { k.danger } else { k.border });
            self.s.text(
                x + 8.,
                rect.y + 12.,
                width - 16.,
                kind,
                CAPS,
                if i == 6 {
                    k.danger_on_dark
                } else {
                    k.muted_foreground
                },
            );
            self.s.text(
                x + 8.,
                rect.y + 28.,
                width - 16.,
                title,
                BUTTON,
                k.foreground,
            );
            self.s.text(
                x + 8.,
                rect.y + 44.,
                width - 16.,
                detail,
                LABEL,
                k.muted_foreground,
            );
        }
        let connections = y + row * 3. + 48. + pad;
        let wrapped = self.s.para(
            area(a.x + pad, connections, a.w - pad * 2., 0.),
            CONNECTIONS,
            LABEL,
            k.muted_foreground,
        );
        a.y + h.max(connections - a.y + wrapped + pad)
    }
}

#[cfg(feature = "graphics")]
mod pixels {
    use kiso_tokens::Rgb;

    use super::super::surface::{Font, Surface, NUM};
    use super::{area, Area, BUTTON, CAPS, CONNECTIONS, LABEL, NODES, RIGHT_COLUMN, ROWS};

    const LINE_HEIGHT: f32 = 18.;
    const CARD_PADDING: f32 = 8.;
    const LABEL_HEIGHT: f32 = 16.;
    const LEFT_INSET: f32 = 32.;
    const RIGHT_INSET: f32 = 12.;
    const GUTTER: f32 = 44.;
    const FONTS: [Font; 3] = [CAPS, BUTTON, LABEL];
    type Point = [f32; 2];

    struct Wire {
        points: Vec<Point>,
        arrow: bool,
    }

    impl Wire {
        fn draw(&self, s: &mut Surface<'_>, ink: Rgb, dotted: bool) {
            if dotted {
                let mut next_dot = 1.;
                for (index, pair) in self.points.windows(2).enumerate() {
                    let [x, y] = pair[0];
                    let [dx, dy] = direction(pair[0], pair[1]);
                    let length = (pair[1][0] - x).abs() + (pair[1][1] - y).abs();
                    let stop = if index + 2 == self.points.len() {
                        length - 7.
                    } else {
                        length
                    };
                    while next_dot < stop {
                        s.dot(x + dx * next_dot, y + dy * next_dot, 1.1, ink);
                        next_dot += 4.;
                    }
                    next_dot -= length;
                }
            } else {
                s.path(&self.points, ink, 1.25, false, None);
            }
            if let [.., prev, tip] = self.points.as_slice() {
                if self.arrow {
                    let [dx, dy] = direction(*prev, *tip);
                    let x = tip[0] - dx * 7.;
                    let y = tip[1] - dy * 7.;
                    let head = [*tip, [x - dy * 4., y + dx * 4.], [x + dy * 4., y - dx * 4.]];
                    s.path(&head, ink, 0., false, Some(ink));
                }
            }
        }
    }

    fn direction([x, y]: Point, [end_x, end_y]: Point) -> Point {
        let dx = end_x - x;
        let dy = end_y - y;
        let length = dx.abs() + dy.abs();
        [dx / length, dy / length]
    }

    struct EdgeLabel {
        text: &'static str,
        bounds: Area,
    }

    struct Routes {
        solid: [Wire; 7],
        cache: Wire,
        labels: [EdgeLabel; 6],
        junctions: [Point; 2],
    }

    fn routes(s: &Surface<'_>, a: Area, cards: [Area; NODES.len()]) -> Routes {
        let [route, repo, image, web, orders, db, cache] = cards;
        let web_x = web.x + web.w / 2.;
        let orders_x = orders.x + orders.w / 2.;
        let web_y = web.y + web.h / 2.;
        let cache_y = cache.y + cache.h / 2.;
        let forward_x = web.x - 20.;
        let forward_y = route.bottom() + 20.;
        let deploy_y = image.bottom() + 27.;
        let db_y = web.bottom() + 32.;
        let cache_x = cache.x - 20.;
        let cache_crossing_gap = 5.;
        let label = |text, center_x, center_y| {
            let width = s.text_width(text, NUM).ceil() + 8.;
            EdgeLabel {
                text,
                bounds: area(
                    center_x - width / 2.,
                    center_y - LABEL_HEIGHT / 2.,
                    width,
                    LABEL_HEIGHT,
                ),
            }
        };
        let beside = |text, x, y| {
            let mut label = label(text, x, y);
            label.bounds.x = if x + label.bounds.w + 8. <= a.right() {
                x + 4.
            } else {
                x - 4. - label.bounds.w
            };
            label
        };
        Routes {
            solid: [
                Wire {
                    points: vec![[orders_x, repo.bottom()], [orders_x, image.y]],
                    arrow: true,
                },
                Wire {
                    points: vec![
                        [web_x, route.bottom()],
                        [web_x, forward_y],
                        [forward_x, forward_y],
                        [forward_x, web_y],
                        [web.x, web_y],
                    ],
                    arrow: true,
                },
                Wire {
                    points: vec![[orders_x, image.bottom()], [orders_x, orders.y]],
                    arrow: true,
                },
                Wire {
                    points: vec![[orders_x, deploy_y], [web_x, deploy_y], [web_x, web.y]],
                    arrow: true,
                },
                Wire {
                    points: vec![[web_x, web.bottom()], [web_x, db.y]],
                    arrow: true,
                },
                Wire {
                    points: vec![
                        [orders_x, orders.bottom()],
                        [orders_x, db_y],
                        [cache_x + cache_crossing_gap, db_y],
                    ],
                    arrow: false,
                },
                Wire {
                    points: vec![[cache_x - cache_crossing_gap, db_y], [web_x, db_y]],
                    arrow: false,
                },
            ],
            cache: Wire {
                points: vec![
                    [web.right(), web_y],
                    [cache_x, web_y],
                    [cache_x, cache_y],
                    [cache.x, cache_y],
                ],
                arrow: true,
            },
            labels: [
                beside("build", orders_x, (repo.bottom() + image.y) / 2.),
                beside(":8000", forward_x, (image.y + image.bottom()) / 2.),
                label("deploy", (web_x + orders_x) / 2., deploy_y - 11.),
                beside("deploy", orders_x, (deploy_y + orders.y) / 2.),
                label("DATABASE_URL", web_x, db_y + 36.),
                beside("REDIS_URL", cache_x, db_y + 36.),
            ],
            junctions: [[orders_x, deploy_y], [web_x, db_y]],
        }
    }

    struct Card {
        bounds: Area,
        lines: [Vec<String>; 3],
    }

    fn cards(s: &Surface<'_>, a: Area) -> [Card; NODES.len()] {
        let width = (a.w - LEFT_INSET - GUTTER - RIGHT_INSET) / 2.;
        let mut lines = NODES.map(|(kind, title, details)| {
            let [kind_font, title_font, detail_font] = FONTS;
            [
                (kind, kind_font),
                (title, title_font),
                (details, detail_font),
            ]
            .map(|(text, font)| s.wrap(text, width - CARD_PADDING * 2., font, &['/', ':']))
        });
        let heights = lines.each_ref().map(|groups| {
            let count: usize = groups.iter().map(Vec::len).sum();
            72. + LINE_HEIGHT * count.saturating_sub(3) as f32
        });
        let row_height = [
            heights[0].max(heights[1]),
            heights[2],
            heights[3].max(heights[4]),
            heights[5].max(heights[6]),
        ];
        let top = a.y + 62.;
        let image = top + row_height[0] + 44.;
        let services = image + row_height[1] + 68.;
        let dependencies = services + row_height[2] + 104.;
        let row_y = [top, image, services, dependencies];
        std::array::from_fn(|i| {
            let x = if RIGHT_COLUMN[i] {
                a.right() - RIGHT_INSET - width
            } else {
                a.x + LEFT_INSET
            };
            let row = ROWS[i];
            Card {
                bounds: area(x, row_y[row], width, row_height[row]),
                lines: std::mem::take(&mut lines[i]),
            }
        })
    }

    pub(super) struct Diagram {
        panel: Area,
        cards: [Card; NODES.len()],
        routes: Routes,
        summary: Vec<String>,
    }

    impl Diagram {
        pub(super) fn bounds(&self) -> Area {
            self.panel
        }

        pub(super) fn layout(s: &Surface<'_>, mut panel: Area) -> Self {
            let cards = cards(s, panel);
            let routes = routes(s, panel, cards.each_ref().map(|card| card.bounds));
            let summary = s.wrap(CONNECTIONS, panel.w - 32., LABEL, &[]);
            panel.h = cards[6].bounds.bottom() - panel.y + summary.len() as f32 * LINE_HEIGHT + 32.;
            Self {
                panel,
                cards,
                routes,
                summary,
            }
        }

        pub(super) fn draw(self, s: &mut Surface<'_>, glass: Rgb) {
            let Self {
                panel,
                cards,
                routes,
                summary,
            } = self;
            let k = *s.t.tokens();
            let summary_width = panel.w - 32.;
            let summary_y = cards[6].bounds.bottom() + 16.;
            for (
                i,
                Card {
                    bounds: card,
                    lines,
                },
            ) in cards.into_iter().enumerate()
            {
                let failed = i == 6;
                let width = card.w - CARD_PADDING * 2.;
                s.panel(card, k.surface, if failed { k.danger } else { k.border });
                let tones = [
                    if failed {
                        k.danger_on_dark
                    } else {
                        k.muted_foreground
                    },
                    k.foreground,
                    k.muted_foreground,
                ];
                let mut extra = 0.;
                for (((group, font), offset), ink) in
                    lines.into_iter().zip(FONTS).zip([17., 39., 59.]).zip(tones)
                {
                    let baseline = card.y + offset + extra;
                    for (i, line) in group.iter().enumerate() {
                        let y = baseline + i as f32 * LINE_HEIGHT;
                        s.text(card.x + CARD_PADDING, y, width, line, font, ink);
                    }
                    extra += group.len().saturating_sub(1) as f32 * LINE_HEIGHT;
                }
            }
            for wire in routes.solid {
                wire.draw(s, k.border_strong, false);
            }
            routes.cache.draw(s, k.danger, true);
            for [x, y] in routes.junctions {
                s.dot(x, y, 2.8, k.border_strong);
            }
            for EdgeLabel { text, bounds } in routes.labels {
                s.fill(bounds, glass);
                let ink = if text == "REDIS_URL" {
                    k.danger_on_dark
                } else {
                    k.foreground
                };
                s.text(bounds.x + 4., bounds.y + 12., bounds.w - 8., text, NUM, ink);
            }
            for (i, line) in summary.iter().enumerate() {
                let y = summary_y + 13. + i as f32 * LINE_HEIGHT;
                s.text(
                    panel.x + 16.,
                    y,
                    summary_width,
                    line,
                    LABEL,
                    k.muted_foreground,
                );
            }
        }
    }

    #[cfg(test)]
    #[test]
    fn routes_keep_labels_and_cards_clear() {
        use crate::store::app::shop_accent;
        use tui_kiso::Theme;

        let s = Surface::pixel_target(1440., 1800., Theme::truecolor(shop_accent().light));
        for panel_width in [192., 342., 728., 729., 952., 975., 984., 1144.] {
            let Diagram {
                panel,
                cards,
                routes,
                ..
            } = Diagram::layout(&s, area(24., 80., panel_width, 0.));
            let cards = cards.map(|card| card.bounds);
            let wires = routes.solid.iter().chain([&routes.cache]);
            let arrow_tips: Vec<_> = wires
                .clone()
                .filter(|wire| wire.arrow)
                .map(|wire| *wire.points.last().unwrap())
                .collect();
            let [_, _, image, web, orders, db, cache] = cards;
            let top = |card: Area| [card.x + card.w / 2., card.y];
            assert_eq!(
                arrow_tips,
                [
                    top(image),
                    [web.x, web.y + web.h / 2.],
                    top(orders),
                    top(web),
                    top(db),
                    [cache.x, cache.y + cache.h / 2.]
                ]
            );
            assert_eq!(routes.solid[3].points[0], routes.junctions[0]);
            assert_eq!(routes.solid[6].points[1], routes.junctions[1]);

            for (i, label) in routes.labels.iter().enumerate() {
                assert!(panel.contains([label.bounds.x, label.bounds.y]));
                assert!(
                    panel.contains([label.bounds.right(), label.bounds.bottom()]),
                    "{} {:?} at {panel_width}px",
                    label.text,
                    label.bounds
                );
                for other in &routes.labels[i + 1..] {
                    assert!(label.bounds.intersect(other.bounds).is_none());
                }
                for card in cards {
                    assert!(label.bounds.intersect(card).is_none());
                }
            }
            for (index, wire) in wires.enumerate() {
                for segment in wire.points.windows(2) {
                    let [[x, y], [end_x, end_y]] = [segment[0], segment[1]];
                    assert_ne!([x, y], [end_x, end_y]);
                    assert!(x == end_x || y == end_y);
                    assert!(panel.contains([x, y]) && panel.contains([end_x, end_y]));
                    let bounds = area(
                        x.min(end_x) - 0.75,
                        y.min(end_y) - 0.75,
                        (x - end_x).abs() + 1.5,
                        (y - end_y).abs() + 1.5,
                    );
                    for card in cards {
                        assert!(bounds.intersect(card.inset(1.)).is_none());
                    }
                    for label in &routes.labels {
                        if index != 4 || label.text != "DATABASE_URL" {
                            assert!(
                                bounds.intersect(label.bounds).is_none(),
                                "{} at {panel_width}px",
                                label.text
                            );
                        }
                    }
                }
            }
        }
    }
}
