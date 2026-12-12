use ratatui::{
    symbols::Marker,
    text::Span,
    widgets::{Axis, Chart, Dataset, GraphType, Sparkline},
};
use tui_kiso::{blend, Meter};

use super::super::data::{Sample, SALES, STOCK};
use super::surface::{Font, CAPS, HEADING, NUM, SECTION};
use super::table::{Cell, Column, Row};
use super::{area, Action, Area, Panel, Plot, Scene, BODY, BUTTON, LABEL};

const PAUSE: &str = include_str!("../assets/pause.svg");
const PLAY: &str = r#"<path d="M7 4l13 8-13 8z"/>"#;
const REFRESH: &str = include_str!("../assets/refresh-cw.svg");
const EXPAND: &str = include_str!("../assets/maximize-2.svg");
const MINIMIZE: &str = include_str!("../assets/minimize-2.svg");

type Metric<'a> = (&'a str, &'a str, &'a str, &'a str);

const METRICS: [Metric<'static>; 4] = [
    ("Revenue", "$18,420", "+12.4%", "$2,030 more than August"),
    ("Orders", "312", "+9.1%", "26 more than August"),
    ("Average order", "$59.04", "+3.0%", "$1.73 more than August"),
    ("Shipped on time", "96%", "+2%", "Above the 95% target"),
];

fn controls(a: Area, width: f32, height: f32, stacked: bool, align_right: bool) -> Area {
    let x = if stacked && !align_right {
        a.x
    } else {
        a.right() - width
    };
    let y = a.y
        + if stacked {
            a.h - height
        } else {
            (a.h - height) / 2.
        };
    area(x, y, width, height)
}

impl Scene<'_, '_> {
    pub(super) fn dashboard(&mut self, a: Area, charts: bool) -> f32 {
        let k = *self.s.t.tokens();
        let gap = self.s.density(16., 8.);
        if let Some(plot) = self.app.expanded() {
            let h = (a.h - self.s.density(342., 128.)).max(self.s.plot_height(96.));
            return self.chart(
                area(a.x, a.y, a.w, 0.),
                plot,
                self.app.slice(plot),
                h,
                !charts,
                true,
            );
        }
        let title = if charts { "Charts" } else { "Overview" };
        let desc = if charts {
            "Sales and stock in the range, and the systems behind the shop."
        } else {
            "Sales and orders this month, and the products to restock."
        };
        let stack = a.w < self.s.density(if charts { 580. } else { 620. }, 610.);
        let head_h = self
            .s
            .density(if stack { 95. } else { 46. }, if stack { 64. } else { 48. });
        self.s.text(
            a.x,
            a.y + self.s.density(21., 12.),
            a.w,
            title,
            HEADING,
            k.foreground,
        );
        let body_w = if stack {
            a.w
        } else {
            a.w - self.s.density(299., 306.)
        };
        self.s.para(
            area(a.x, a.y + self.s.density(28., 16.), body_w, 0.),
            desc,
            LABEL,
            k.foreground,
        );
        self.range_buttons(area(a.x, a.y, a.w, head_h), charts, stack);
        let mut y = a.y + head_h + gap;
        let sheet_top = y;
        let mut frames = Vec::new();
        if !charts {
            let columns = if self.s.pixels() {
                if self.s.width <= 400. {
                    1
                } else if self.s.width <= 1050. {
                    2
                } else {
                    4
                }
            } else if a.w >= 520. {
                4
            } else {
                2
            };
            let bottom = self.stats(area(a.x, y, a.w, 0.), columns, &METRICS);
            frames.push(area(a.x, y, a.w, bottom - y));
            y = bottom + gap;
        }
        let bottom = self.panel_grid(area(a.x, y, a.w, 0.), charts, gap, &mut frames);
        self.s
            .sheet_ticks(&frames, area(a.x, sheet_top, a.w, bottom - sheet_top), gap);
        bottom
    }

    fn panel_grid(&mut self, a: Area, charts: bool, gap: f32, frames: &mut Vec<Area>) -> f32 {
        let split = a.w >= self.s.density(640., 484.);
        let plot_height = self.s.plot_height(if charts { 96. } else { 80. });
        let categories = self.app.category_totals();
        let mut y = a.y;
        let unit = self.layout.pane_track(a.w, gap);
        for line in self.app.panels(split) {
            let min_h = line
                .iter()
                .filter_map(|(panel, _)| match panel {
                    Panel::Orders => Some(self.chart_height(
                        Plot::Orders,
                        self.app.slice(Plot::Orders).len(),
                        plot_height,
                        !charts,
                    )),
                    Panel::Stock => Some(self.chart_height(
                        Plot::Stock,
                        self.app.slice(Plot::Stock).len(),
                        plot_height,
                        false,
                    )),
                    _ => None,
                })
                .fold(0., f32::max);
            let mut x = a.x;
            let mut bottom = y;
            for (panel, span) in line {
                let width = unit * f32::from(span) - gap;
                let rect = area(x, y, width, 0.);
                let actions_width = if panel == Panel::Attention {
                    self.attention_link_width(width)
                } else {
                    self.s.density(52., 44.)
                };
                let head = area(x, y, width - actions_width, self.s.density(36., 16.));
                let edge = match panel {
                    Panel::Orders => self.chart(
                        rect,
                        Plot::Orders,
                        self.app.slice(Plot::Orders),
                        plot_height,
                        !charts,
                        true,
                    ),
                    Panel::Stock => self.chart(
                        rect,
                        Plot::Stock,
                        self.app.slice(Plot::Stock),
                        plot_height,
                        false,
                        true,
                    ),
                    Panel::Shipping => {
                        self.shipping(rect, if charts { &[] } else { &categories }, true, min_h)
                    }
                    Panel::Categories => self.shipping(rect, &categories, false, min_h),
                    Panel::Systems => self.systems(rect),
                    Panel::Attention => self.attention(rect),
                };
                let pane = area(x, y, width, edge - y);
                frames.push(pane);
                self.layout.add_pane(panel, pane, self.s.clip);
                let action = Action::Panel(panel);
                self.hit(head, action);
                let focus = *self.s.t.tokens();
                if self.focus(action) {
                    self.s.outline(head, focus.focus);
                }
                if split && !matches!(panel, Panel::Systems | Panel::Attention) {
                    let grip = area(
                        pane.right() - self.s.density(8., 8.),
                        pane.y + self.s.density(36., 16.),
                        self.s.density(8., 8.),
                        (pane.h - 36.).max(1.),
                    );
                    let action = Action::ResizePanel(panel);
                    self.hit(grip, action);
                    if self.focus(action) {
                        self.s.fill(
                            area(
                                grip.right() - self.s.density(2., 8.),
                                grip.y,
                                self.s.density(2., 8.),
                                grip.h,
                            ),
                            focus.focus,
                        );
                    }
                }
                bottom = bottom.max(edge);
                x += width + gap;
            }
            y = bottom + gap;
        }
        y - gap
    }

    fn range_buttons(&mut self, a: Area, charts: bool, stacked: bool) {
        let k = *self.s.t.tokens();
        let h = self.s.density(36., 16.);
        let pause_w = self.s.density(35., 24.);
        let range_w = self.s.density(154., 144.);
        let refresh_w = if charts { 0. } else { self.s.density(99., 80.) };
        let buttons = controls(a, pause_w + range_w + refresh_w, h, stacked, false);
        let paused = self.app.range().fixed.is_some();
        self.s.panel(buttons, k.surface, k.border);
        self.icon_button(
            area(buttons.x, buttons.y, pause_w, h),
            if paused { PLAY } else { PAUSE },
            if paused { "▶" } else { "Ⅱ" },
            Action::Pause,
        );
        let x = buttons.x + pause_w;
        let range = self.app.range();
        let label = if let Some((start, end)) = range.fixed {
            let days = self.app.timeline();
            format!(
                "{} to {}",
                range.day(&days[start], "%m-%d"),
                range.day(&days[end], "%m-%d")
            )
        } else {
            format!("Last {} days", range.days)
        };
        self.button(
            area(x, buttons.y, range_w, h),
            if self.s.pixels() { "" } else { &label },
            Action::Range,
            false,
        );
        if self.s.pixels() {
            self.s.icon(
                area(x + 11., buttons.y + 11., 14., 14.),
                if paused {
                    PAUSE
                } else {
                    include_str!("../assets/radio.svg")
                },
                "",
                k.foreground,
            );
            self.s.text(
                x + 34.,
                buttons.y + 23.,
                range_w - 56.,
                &label,
                BUTTON,
                k.foreground,
            );
            self.s.icon(
                area(x + range_w - 24., buttons.y + 11., 14., 14.),
                include_str!("../assets/chevron-down.svg"),
                "v",
                k.foreground,
            );
        }
        if !charts {
            let x = x + range_w;
            self.button(
                area(x, buttons.y, refresh_w, h),
                if self.s.pixels() { "" } else { "Refresh" },
                Action::Refresh,
                false,
            );
            if self.s.pixels() {
                self.s.icon(
                    area(x + 12., buttons.y + 11., 14., 14.),
                    REFRESH,
                    "↻",
                    k.foreground,
                );
                self.s.text(
                    x + 34.,
                    buttons.y + 23.,
                    64.,
                    "Refresh",
                    BUTTON,
                    k.foreground,
                );
            }
        }
    }

    pub(super) fn stats(&mut self, a: Area, columns: usize, metrics: &[Metric<'_>]) -> f32 {
        let k = *self.s.t.tokens();
        let row = self.s.density(128., 64.);
        let width = a.w / columns as f32;
        let h = row * metrics.len().div_ceil(columns) as f32;
        self.s.panel(area(a.x, a.y, a.w, h), self.glass(), k.border);
        for (i, &(label, value, delta, detail)) in metrics.iter().enumerate() {
            let x = a.x + (i % columns) as f32 * width;
            let y = a.y + (i / columns) as f32 * row;
            let pad = self.s.density(17., 8.);
            if self.s.pixels() {
                if i % columns != 0 {
                    self.s.fill(area(x, y, 1., row), k.border);
                }
                if i / columns != 0 {
                    self.s.fill(area(x, y, width, 1.), k.border);
                }
            }
            self.s.text(
                x + pad,
                y + self.s.density(31., 12.),
                width - pad * 2.,
                label,
                LABEL,
                k.foreground,
            );
            let badge_w = self.badge_width(delta, false);
            if !delta.is_empty() && self.s.pixels() {
                self.badge(
                    x + width - pad - badge_w,
                    y + 17.,
                    delta,
                    k.success_on_dark,
                    false,
                );
            } else if !delta.is_empty() {
                let right = x + width - 8.;
                self.s.text(
                    right,
                    y + 28.,
                    width * 0.52,
                    delta,
                    NUM.right(),
                    k.success_on_dark,
                );
            }
            self.s.text(
                x + pad,
                y + self.s.density(76., 28.),
                width - pad * 2.,
                value,
                Font::new(30., if self.s.pixels() { 400 } else { 600 }).mono(),
                k.foreground,
            );
            self.s.para(
                area(x + pad, y + self.s.density(93., 32.), width - pad * 2., 0.),
                detail,
                LABEL,
                k.muted_foreground,
            );
        }
        a.y + h
    }

    fn attention_link_width(&self, pane_width: f32) -> f32 {
        self.s.density(104., 144.).min(pane_width * 0.48)
    }

    fn attention(&mut self, a: Area) -> f32 {
        let k = *self.s.t.tokens();
        let compact = self.compact(a);
        let heading = self.s.density(29., 24.);
        let link_w = self.attention_link_width(a.w);
        self.s.text(
            a.x,
            a.y + self.s.density(17., 14.),
            a.w - link_w - 8.,
            "Needs attention",
            SECTION,
            k.foreground,
        );
        self.link(
            area(a.right() - link_w, a.y, link_w, heading - 4.),
            "View all products",
            Action::AllProducts,
            LABEL,
        );
        let mut columns = vec![Column::text("Product", if compact { 56. } else { 31.3 })];
        if !compact {
            columns.extend([
                Column::text("SKU", 20.7),
                Column::number("Reorder at", 11.).min_cells(10),
            ]);
        }
        columns.extend([
            Column::number(
                if compact { "Stock" } else { "In stock" },
                if compact { 17. } else { 14.4 },
            )
            .min_cells(if compact { 5 } else { 8 }),
            Column::text("Status", if compact { 30. } else { 22.6 }).min_cells(14),
        ]);
        let rows: Vec<_> = self
            .app
            .attention()
            .map(|(id, p)| {
                let mut cells = vec![Cell::text(&p.name)];
                if !compact {
                    cells.extend([Cell::number(&p.sku), Cell::number(p.reorder)]);
                }
                let (status, tone) = p.status();
                cells.extend([Cell::number(p.stock), Cell::status(status, tone)]);
                Row::new(cells).link(Action::Warning(id))
            })
            .collect();
        let footer = format!(
            "{} of {} products need attention",
            rows.len(),
            self.app.catalog_size()
        );
        self.table(
            area(a.x, a.y + heading, a.w, 0.),
            &columns,
            &rows,
            &footer,
            "Every product is above its reorder point.",
        )
    }

    fn shipping(&mut self, a: Area, categories: &[(&str, u64)], on_time: bool, min_h: f32) -> f32 {
        let pad = self.s.density(17., 8.);
        let row = self.s.density(46., 16.);
        let spark = categories.is_empty() && self.app.route() == super::Route::Charts;
        let h = self.s.density(62., 24.)
            + row * (categories.len() + usize::from(on_time)) as f32
            + if spark {
                self.s.density(80., 64.)
            } else {
                self.s.density(16., 8.)
            };
        let h = h.max(min_h);
        let mut y = self.panel(
            area(a.x, a.y, a.w, h),
            if on_time {
                "Shipping"
            } else {
                "Units sold by category"
            },
        ) + self.s.density(16., 0.);
        let track = a.w - pad * 2.;
        if on_time {
            self.meter(
                area(a.x + pad, y, track, row),
                "Orders shipped on time",
                96,
                100,
                "96%",
            );
            y += row + self.s.density(4., 0.);
        }
        for &(name, count) in categories {
            self.meter(
                area(a.x + pad, y, track, row),
                name,
                count,
                120,
                &count.to_string(),
            );
            y += row;
        }
        if spark {
            self.sparkline(
                area(a.x + pad, y + 4., track, self.s.density(72., 64.)),
                self.app.slice(Plot::Orders),
            );
        }
        a.y + h
    }

    pub(super) fn meter(&mut self, a: Area, label: &str, value: u64, max: u64, unit: &str) {
        let k = *self.s.t.tokens();
        if self.s.pixels() {
            self.s
                .text(a.x, a.y + 13., a.w * 0.8, label, LABEL, k.foreground);
            self.s.text(
                a.right(),
                a.y + 13.,
                a.w * 0.2,
                unit,
                NUM.right(),
                k.foreground,
            );
            #[cfg(feature = "graphics")]
            if let super::Target::Pixels(svg, _) = &mut self.s.target {
                svg.draw(tui_kiso::graphics::Shape::Segments(
                    [a.x, a.y + 26., a.w],
                    value as f64 / max as f64,
                    k.foreground,
                    k.hatch,
                ));
            }
        } else {
            let theme = self.s.t;
            let meter = Meter::new(&theme, label, value as f64)
                .range(0., max as f64)
                .value_text(unit)
                .indent(0);
            self.s.widget(a, meter);
        }
    }

    fn sparkline(&mut self, a: Area, samples: &[Sample]) {
        let k = *self.s.t.tokens();
        self.s.text(
            a.x,
            a.y + 12.,
            a.w,
            "Orders per day in the range",
            LABEL,
            k.muted_foreground,
        );
        let chart = area(a.x, a.y + 20., a.w, a.h - 20.);
        #[cfg(feature = "graphics")]
        if self.s.hybrid() && self.app.overlay().is_none() {
            self.s.graphic(chart, self.glass(), |s, rect| {
                let path = points(rect.inset(1.), samples, 0, maximum(samples, false), false);
                s.path(&path, k.foreground, 1.5, false, None);
            });
            return;
        }
        if self.s.pixels() {
            let points = points(chart, samples, 0, maximum(samples, false), false);
            self.s.path(&points, k.foreground, 1.5, false, None);
        } else {
            let data: Vec<_> = samples.iter().map(|p| u64::from(p.values[0])).collect();
            self.s.widget(
                chart,
                Sparkline::default().data(&data).style(self.s.t.text()),
            );
        }
    }

    fn chart_height(&self, plot: Plot, samples: usize, plot_h: f32, summary: bool) -> f32 {
        let heading = self.s.density(58., 24.);
        let exact = if self.app.exact_values(plot) {
            self.s
                .density(68. + 40. * samples as f32, 32. + 16. * samples as f32)
        } else {
            0.
        };
        heading + plot_h + self.summary_height(plot, summary) + self.s.density(111., 44.) + exact
    }

    fn summary_height(&self, plot: Plot, summary: bool) -> f32 {
        if summary {
            self.s
                .density(if plot == Plot::Monthly { 133. } else { 127. }, 64.)
        } else {
            self.s.density(28., 16.)
        }
    }

    pub(super) fn chart(
        &mut self,
        a: Area,
        plot: Plot,
        samples: &[Sample],
        plot_h: f32,
        summary: bool,
        expandable: bool,
    ) -> f32 {
        let stock = plot == Plot::Stock;
        let k = *self.s.t.tokens();
        let title = if stock {
            "Stock by category"
        } else {
            "Orders per day"
        };
        let pad = self.s.density(17., 8.);
        let heading = self.s.density(58., 24.);
        let exact = self.app.exact_values(plot);
        let summary_h = self.summary_height(plot, summary);
        let h = self.chart_height(plot, samples.len(), plot_h, summary);
        self.s.panel(area(a.x, a.y, a.w, h), self.glass(), k.border);
        self.s.text(
            a.x + pad,
            a.y + self.s.density(35., 14.),
            a.w - pad * 2. - 44.,
            title,
            SECTION,
            k.foreground,
        );
        if expandable {
            let full = self.app.expanded() == Some(plot);
            let button = area(
                a.right() - self.s.density(48., 40.),
                a.y + self.s.density(13., 0.),
                self.s.density(32., 32.),
                self.s.density(32., 16.),
            );
            self.icon_button(
                button,
                if full { MINIMIZE } else { EXPAND },
                if full { "↙" } else { "↗" },
                Action::Expand(plot),
            );
        }
        if self.s.pixels() {
            self.s
                .fill(area(a.x, a.y + heading - 1., a.w, 1.), k.border);
        }
        let graph = if self.s.pixels() {
            area(
                a.x + pad + 56.,
                a.y + heading + 24.,
                a.w - 2. * pad - 76.,
                plot_h,
            )
        } else {
            area(a.x + pad, a.y + heading, a.w - 2. * pad, plot_h)
        };
        self.plot(graph, plot, samples);
        let y = graph.bottom() + self.s.density(40., 4.);
        let labels: &[&str] = if stock { &STOCK } else { &SALES };
        let content = area(a.x + pad, y, a.w - 2. * pad, 0.);
        if summary {
            self.chart_summary(content, plot, samples, title, labels);
        } else {
            self.legend(content, labels, stock);
        }
        let button_y = y + summary_h + self.s.density(3., 0.);
        let button = area(
            a.x + pad,
            button_y,
            if self.s.pixels() { 160. } else { 184. },
            self.s.density(34., 16.),
        );
        self.disclosure(
            button,
            "View exact values",
            exact,
            Action::Exact(plot),
            BODY,
        );
        if exact {
            let exact_y = button.bottom() + self.s.density(6., 4.);
            self.s.text(
                content.x,
                exact_y + 12.,
                content.w,
                "Collected samples (UTC)",
                NUM,
                k.muted_foreground,
            );
            let mut columns = vec![Column::text("Timestamp", 48.)];
            columns.extend(labels.iter().map(|label| Column::number(label, 26.)));
            let rows: Vec<_> = samples
                .iter()
                .map(|sample| {
                    let date = if a.w > 500. {
                        format!("{} 00:00", sample.date)
                    } else {
                        sample.date.to_string()
                    };
                    let mut cells = vec![Cell::number(date)];
                    cells.extend(sample.values[..labels.len()].iter().map(Cell::number));
                    Row::new(cells)
                })
                .collect();
            return self.table(
                area(content.x, exact_y + self.s.density(21., 16.), content.w, 0.),
                &columns,
                &rows,
                "",
                "",
            ) + self.s.density(16., 8.);
        }
        a.y + h
    }

    fn plot(&mut self, a: Area, plot: Plot, samples: &[Sample]) {
        let stock = plot == Plot::Stock;
        let labels: &[&str] = if stock { &STOCK } else { &SALES };
        let k = *self.s.t.tokens();
        let date = |sample: &Sample, format: &str| {
            if plot == Plot::Monthly {
                sample.date.format(format).to_string()
            } else {
                self.app.range().day(sample, format)
            }
        };
        let max = maximum(samples, stock);
        #[cfg(feature = "graphics")]
        if self.s.hybrid() && self.app.overlay().is_none() {
            let graph = self.hybrid_plot(a, plot, samples, date);
            self.hit(graph, Action::PickDate(plot));
            self.layout
                .add_plot(plot, graph.inset(3.), graph, self.s.clip, samples.len());
            return;
        }
        let full_x = a.right();
        let layout_area;
        if self.s.pixels() {
            layout_area = area(a.x - 5., a.y - 5., a.w + 10., a.h + 10.);
            let pos = |index: usize| {
                a.x + a.w * index as f32 / samples.len().saturating_sub(1).max(1) as f32
            };
            let plot_bottom = a.bottom();
            for tick in [0, max / 2, max] {
                let y = plot_bottom - a.h * tick as f32 / max as f32;
                self.s
                    .path(&[[a.x, y], [full_x, y]], k.border, 0.55, false, None);
                self.s.text(
                    a.x - 8.,
                    y + 4.,
                    44.,
                    &tick.to_string(),
                    NUM.right(),
                    k.foreground,
                );
            }
            let stride = ((81. * (samples.len() - 1) as f32 / a.w).ceil() as usize).max(1);
            for (i, sample) in samples.iter().enumerate().rev().step_by(stride) {
                let x = pos(i);
                self.s
                    .path(&[[x, a.y], [x, plot_bottom]], k.border, 0.55, false, None);
                self.s.fill(area(x, plot_bottom, 1., 6.), k.border_strong);
                self.s.text(
                    x - 16.,
                    plot_bottom + 16.,
                    40.,
                    &date(sample, "%m-%d"),
                    Font::new(11., 400).mono(),
                    k.foreground,
                );
            }
            if !(samples.len() - 1).is_multiple_of(stride) {
                self.s.path(
                    &[[a.x, a.y], [a.x, plot_bottom]],
                    k.border,
                    0.55,
                    false,
                    None,
                );
            }
            let background = self.glass();
            series(&mut self.s, a, samples, stock, background);
            if let Some(index) = self.app.inspected(plot).filter(|&i| i < samples.len()) {
                self.s.foreground(layout_area, |s| {
                    let x = pos(index);
                    let sample = samples[index];
                    crosshair(s, a, samples, stock, index, background);
                    let w = 142.;
                    let left = if x + w + 10. < a.right() {
                        x + 10.
                    } else {
                        (x - w - 10.).max(a.x)
                    };
                    let p = area(left, a.y + 10., w, 37. + 18. * labels.len() as f32);
                    s.panel(p, k.popover, k.border);
                    s.text(
                        left + 12.,
                        p.y + 21.,
                        w - 24.,
                        &date(&sample, "%F"),
                        NUM,
                        k.foreground,
                    );
                    for (i, label) in labels.iter().enumerate() {
                        let y = p.y + 41. + i as f32 * 18.;
                        s.text(left + 12., y, w - 34., label, LABEL, k.foreground);
                        s.text(
                            p.right() - 12.,
                            y,
                            30.,
                            &sample.values[i].to_string(),
                            NUM.right(),
                            k.foreground,
                        );
                    }
                });
            }
        } else {
            let data: Vec<Vec<(f64, f64)>> = labels
                .iter()
                .enumerate()
                .map(|(series, _)| {
                    samples
                        .iter()
                        .enumerate()
                        .map(|(i, sample)| {
                            let value = if stock {
                                sample.values[..=series].iter().sum()
                            } else {
                                sample.values[series]
                            };
                            (i as f64, f64::from(value))
                        })
                        .collect()
                })
                .collect();
            let theme = self.s.t;
            let datasets = data
                .iter()
                .enumerate()
                .map(|(i, points)| {
                    Dataset::default()
                        .marker(if i == 0 { Marker::Braille } else { Marker::Dot })
                        .graph_type(GraphType::Line)
                        .style(theme.fg(if i == 0 {
                            k.foreground
                        } else if i == 1 {
                            k.link
                        } else {
                            k.muted_foreground
                        }))
                        .data(points)
                })
                .collect();
            let mid = samples.len() / 2;
            let last = samples.len() - 1;
            let dates = [0, mid, last].map(|i| Span::raw(date(&samples[i], "%m-%d")));
            let axis = Axis::default()
                .bounds([0., last.max(1) as f64])
                .labels(dates)
                .style(theme.muted());
            let range = Axis::default()
                .bounds([0., f64::from(max)])
                .labels([Span::raw("0"), Span::raw(max.to_string())])
                .style(theme.muted());
            let chart = Chart::new(datasets).x_axis(axis).y_axis(range);
            self.s.widget(a, chart);
            layout_area = area(
                a.x + 4. * super::CELL[0],
                a.y,
                a.w - 4. * super::CELL[0],
                a.h,
            );
            if let Some(index) = self.app.inspected(plot).filter(|&i| i <= last) {
                let sample = samples[index];
                let mut values = vec![date(&sample, "%m-%d")];
                values.extend(
                    labels
                        .iter()
                        .enumerate()
                        .map(|(i, label)| format!("{label} {}", sample.values[i])),
                );
                self.s.text(
                    a.x + 8.,
                    a.y + 12.,
                    a.w - 16.,
                    &values.join("  "),
                    NUM,
                    k.foreground,
                );
            }
        }
        if self.focus(Action::PickDate(plot)) {
            self.s.outline(layout_area, k.focus);
        }
        self.hit(layout_area, Action::PickDate(plot));
        self.layout
            .add_plot(plot, a, layout_area, self.s.clip, samples.len());
    }

    #[cfg(feature = "graphics")]
    fn hybrid_plot(
        &mut self,
        a: Area,
        plot: Plot,
        samples: &[Sample],
        date: impl Fn(&Sample, &str) -> String,
    ) -> Area {
        use super::CELL;
        if samples.is_empty() {
            return a;
        }
        let k = *self.s.t.tokens();
        let stock = plot == Plot::Stock;
        let labels: &[&str] = if stock { &STOCK } else { &SALES };
        let inspected = self.app.inspected(plot).filter(|&i| i < samples.len());
        let max = maximum(samples, stock);
        let left = (a.x / CELL[0]).round() * CELL[0];
        let top = (a.y / CELL[1]).round() * CELL[1];
        let rows = if a.w < 440. && stock { 2. } else { 1. };
        let chart = area(
            left + 5. * CELL[0],
            top + rows * CELL[1],
            (a.w / CELL[0]).round() * CELL[0] - 6. * CELL[0],
            a.h - (rows + 1.) * CELL[1],
        );
        let background = self.glass();
        self.s.graphic(chart, background, |s, rect| {
            let graph = rect.inset(3.);
            for t in [0., 0.5, 1.] {
                let y = graph.y + t * graph.h;
                let x = graph.x + t * graph.w;
                s.path(
                    &[[graph.x, y], [graph.right(), y]],
                    k.border,
                    0.55,
                    false,
                    None,
                );
                s.path(
                    &[[x, graph.y], [x, graph.bottom()]],
                    k.border,
                    0.55,
                    false,
                    None,
                );
            }
            series(s, graph, samples, stock, background);
            if let Some(index) = inspected {
                crosshair(s, graph, samples, stock, index, background);
            }
        });
        for (tick, y) in [(max, chart.y + 12.), (0, chart.bottom() - 4.)] {
            self.s.text(
                chart.x - CELL[0],
                y,
                4. * CELL[0],
                &tick.to_string(),
                NUM.right(),
                k.muted_foreground,
            );
        }
        let last = samples.len() - 1;
        for (i, x) in [
            (0, chart.x),
            (last / 2, chart.x + chart.w / 2. - 20.),
            (last, chart.right() - 40.),
        ] {
            if i == last / 2 && chart.w < 144. && i != 0 {
                continue;
            }
            self.s.text(
                x,
                chart.bottom() + 12.,
                40.,
                &date(&samples[i], "%m-%d"),
                NUM,
                k.muted_foreground,
            );
        }
        if let Some(i) = inspected {
            let sample = &samples[i];
            let mut values = vec![date(sample, "%F")];
            values.extend(
                labels
                    .iter()
                    .enumerate()
                    .map(|(i, label)| format!("{label} {}", sample.values[i])),
            );
            self.s.para(
                area(left, top, a.w, rows * CELL[1]),
                &values.join("  "),
                NUM,
                k.foreground,
            );
        }
        if self.focus(Action::PickDate(plot)) {
            self.s
                .outline(area(left, chart.y, CELL[0], chart.h), k.focus);
        }
        chart
    }

    fn legend(&mut self, a: Area, labels: &[&str], _stock: bool) {
        let k = *self.s.t.tokens();
        let width = a.w / labels.len() as f32;
        for (i, label) in labels.iter().enumerate() {
            let x = a.x + width * i as f32;
            let y = a.y + self.s.density(10., 8.);
            if self.s.pixels() {
                self.s
                    .path(&[[x, y], [x + 22., y]], k.foreground, 1.5, i > 0, None);
            }
            self.s.text(
                x + self.s.density(30., 0.),
                y + 4.,
                width - self.s.density(32., 0.),
                label,
                NUM,
                k.foreground,
            );
        }
    }

    fn chart_summary(
        &mut self,
        a: Area,
        plot: Plot,
        samples: &[Sample],
        title: &str,
        labels: &[&str],
    ) {
        let k = *self.s.t.tokens();
        let monthly = plot == Plot::Monthly;
        self.s.text(
            a.x,
            a.y + self.s.density(16., 12.),
            a.w,
            &format!("{title}: summary"),
            NUM,
            k.foreground,
        );
        let row = self.s.density(31., 16.);
        let mut y = a.y + self.s.density(41., 28.);
        let first = a.x + a.w * if monthly { 0.56 } else { 0.70245 } - 8.;
        let second = a.x + a.w * 0.79 - 8.;
        let last = a.right() - 8.;
        for (x, label) in [
            (a.x + 8., "SERIES"),
            (first, if monthly { "P50" } else { "AVG" }),
            (last, "CURRENT"),
        ] {
            self.s.text(
                x,
                y,
                a.w / 4.,
                label,
                if x > a.x + 8. { CAPS.right() } else { CAPS },
                k.foreground,
            );
        }
        if monthly {
            self.s
                .text(second, y, a.w / 4., "P95", CAPS.right(), k.foreground);
        }
        for (i, label) in labels.iter().enumerate() {
            if self.s.pixels() {
                self.s.fill(area(a.x, y + 8., a.w, 1.), k.border);
            }
            y += row;
            if self.s.pixels() {
                self.s.path(
                    &[[a.x + 8., y - 4.], [a.x + 36., y - 4.]],
                    k.foreground,
                    1.5,
                    i > 0,
                    None,
                );
            }
            self.s.text(
                a.x + self.s.density(44., 8.),
                y,
                a.w / 2.,
                &format!("{}. {label}", i + 1),
                NUM,
                k.foreground,
            );
            let values: Vec<_> = samples.iter().map(|sample| sample.values[i]).collect();
            let mean = (f64::from(values.iter().sum::<u32>()) / values.len() as f64).round() as u32;
            let last_value = values[values.len() - 1];
            let first_value = if monthly {
                percentile(&values, 0.5)
            } else {
                mean
            };
            self.s.text(
                first,
                y,
                40.,
                &first_value.to_string(),
                NUM.right(),
                k.foreground,
            );
            if monthly {
                self.s.text(
                    second,
                    y,
                    40.,
                    &percentile(&values, 0.95).to_string(),
                    NUM.right(),
                    k.foreground,
                );
            }
            self.s.text(
                last,
                y,
                40.,
                &last_value.to_string(),
                NUM.right(),
                k.foreground,
            );
        }
        if self.s.pixels() {
            self.s.fill(area(a.x, y + 8., a.w, 1.), k.border);
        }
    }

}

fn series(
    s: &mut super::surface::Surface,
    a: Area,
    samples: &[Sample],
    stock: bool,
    background: kiso_tokens::Rgb,
) {
    let k = *s.t.tokens();
    let max = maximum(samples, stock);
    if stock {
        for i in (0..STOCK.len()).rev() {
            let mut path = points(a, samples, i, max, true);
            path.extend([[a.right(), a.bottom()], [a.x, a.bottom()]]);
            let fill = blend(&[background, k.foreground], [0.12, 0.25, 0.42][i]);
            s.path(&path, k.foreground, 1., i > 0, Some(fill));
        }
    } else {
        let step = samples.len().div_ceil(12);
        for i in 0..2 {
            let path = points(a, samples, i, max, false);
            s.path(&path, k.foreground, 1.5, i != 0, None);
            for (sample, &[x, y]) in path.iter().enumerate() {
                if (sample + i * (step / 2)).is_multiple_of(step) {
                    s.panel(
                        area(x - 2.5, y - 2.5, 5., 5.),
                        if i == 0 { background } else { k.foreground },
                        k.foreground,
                    );
                }
            }
        }
    }
}

fn crosshair(
    s: &mut super::surface::Surface,
    a: Area,
    samples: &[Sample],
    stock: bool,
    index: usize,
    background: kiso_tokens::Rgb,
) {
    let k = *s.t.tokens();
    let x = a.x + a.w * index as f32 / samples.len().saturating_sub(1).max(1) as f32;
    if !stock {
        let max = maximum(samples, false);
        let step = samples.len().div_ceil(12);
        for (i, &value) in samples[index].values.iter().enumerate().take(2) {
            if !(index + i * (step / 2)).is_multiple_of(step) {
                let y = a.bottom() - a.h * value as f32 / max as f32;
                s.panel(
                    area(x - 2.5, y - 2.5, 5., 5.),
                    if i == 0 { background } else { k.foreground },
                    k.foreground,
                );
            }
        }
    }
    s.path(
        &[[x, a.y], [x, a.bottom()]],
        k.border_strong,
        1.,
        true,
        None,
    );
}

fn percentile(values: &[u32], p: f64) -> u32 {
    let mut sorted = values.to_vec();
    sorted.sort_unstable();
    let rank = (sorted.len() - 1) as f64 * p;
    let low = f64::from(sorted[rank.floor() as usize]);
    let high = f64::from(sorted[rank.ceil() as usize]);
    (low + (high - low) * rank.fract()).round() as u32
}

fn maximum(samples: &[Sample], stock: bool) -> u32 {
    let peak = samples
        .iter()
        .map(|sample| {
            if stock {
                sample.values.iter().sum()
            } else {
                sample.values[0]
            }
        })
        .max()
        .unwrap_or(1);
    let step = if stock { 100 } else { 2 };
    peak.max(step).div_ceil(step) * step
}

fn points(a: Area, samples: &[Sample], series: usize, max: u32, stacked: bool) -> Vec<[f32; 2]> {
    samples
        .iter()
        .enumerate()
        .map(|(i, sample)| {
            let value = if stacked {
                sample.values[..=series].iter().sum()
            } else {
                sample.values[series]
            };
            [
                a.x + a.w * i as f32 / samples.len().saturating_sub(1).max(1) as f32,
                a.bottom() - a.h * value as f32 / max as f32,
            ]
        })
        .collect()
}
