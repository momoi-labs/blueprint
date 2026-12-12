use super::super::data::{METHOD, MONTHS};
use super::surface::{HEADING, SECTION};
use super::table::{Cell, Column, Row};
use super::{area, Action, Area, Plot, Scene, BODY, LABEL};

impl Scene<'_, '_> {
    pub(super) fn reports(&mut self, a: Area) -> f32 {
        let k = *self.s.t.tokens();
        self.s.text(
            a.x,
            a.y + self.s.density(21., 12.),
            a.w,
            "Reports",
            HEADING,
            k.foreground,
        );
        let start = a.y + self.s.density(28., 16.);
        let desc = self.s.para(
            area(a.x, start, a.w, 0.),
            "One report for each closed month. Open a month to read or print it.",
            LABEL,
            k.foreground,
        );
        let y = start + desc + self.s.density(16., 16.);
        let compact = self.compact(a);
        let show_shipping = !compact || a.w >= self.s.density(540., 456.);
        let mut columns = vec![
            Column::text("Month", if compact { 48. } else { 30. }),
            Column::number("Orders", 14.),
            Column::number("Revenue", 19.),
        ];
        if show_shipping {
            columns.push(Column::number(
                if compact {
                    "On time"
                } else {
                    "Shipped on time"
                },
                19.,
            ));
        }
        if !compact {
            columns.push(Column::text("Prepared", 18.));
        }
        let rows: Vec<_> = MONTHS
            .iter()
            .enumerate()
            .map(|(i, month)| {
                let mut cells = vec![
                    Cell::text(month.name),
                    Cell::number(month.orders),
                    Cell::number(month.revenue),
                ];
                if show_shipping {
                    cells.push(Cell::number(format!("{}%", month.on_time)));
                }
                if !compact {
                    cells.push(Cell::text(month.prepared));
                }
                Row::new(cells).link(Action::Month(i))
            })
            .collect();
        self.table(area(a.x, y, a.w, 0.), &columns, &rows, "3 reports", "")
    }

    pub(super) fn report(&mut self, a: Area) -> f32 {
        let k = *self.s.t.tokens();
        let month = &MONTHS[self.app.month()];
        let gap = self.s.density(16., 8.);
        let h = self.s.density(36., 16.);
        let wide = a.w >= self.s.density(660., 592.);
        let title = self.app.title();
        self.s.text(
            a.x,
            a.y + self.s.density(12., 12.),
            a.w,
            "Shop report",
            LABEL,
            k.muted_foreground,
        );
        let title_y = a.y + self.s.density(22., 16.);
        let title_h = self.s.para(
            area(a.x, title_y, a.w - if wide { 140. } else { 0. }, 0.),
            &title,
            HEADING,
            k.foreground,
        );
        let meta_y = title_y + title_h + 4.;
        let meta = format!(
            "Back office · {} · prepared on {}",
            month.period, month.prepared
        );
        let meta_h = self
            .s
            .para(area(a.x, meta_y, a.w, 0.), &meta, LABEL, k.muted_foreground);
        let (action_x, action_y) = if wide {
            (a.right() - 134., a.y + self.s.density(14., 16.))
        } else {
            (a.x, meta_y + meta_h + gap)
        };
        self.button(
            area(action_x, action_y, 134., h),
            "Print report",
            Action::Export,
            false,
        );
        let mut y = (action_y + h).max(meta_y + meta_h) + gap;
        if !self.app.notice().is_empty() {
            y += self.s.para(
                area(a.x, y, a.w, 0.),
                self.app.notice(),
                LABEL,
                k.foreground,
            ) + gap;
        }
        y += self
            .s
            .para(area(a.x, y, a.w, 0.), &month.summary(), BODY, k.foreground)
            + gap;
        let section = self.s.density(27., 24.);
        self.s.text(
            a.x,
            y + self.s.density(16., 12.),
            a.w,
            "Summary",
            SECTION,
            k.foreground,
        );
        let shipping = format!("{}%", month.on_time);
        let metrics = [
            ("Revenue", month.revenue, "", "After refunds, before tax"),
            ("Orders", month.orders, "", "Paid orders in the month"),
            ("Average order", month.average, "", "Revenue for each order"),
            ("Shipped on time", &shipping, "", "The target is 95%"),
        ];
        let cols = if wide { 4 } else { 2 };
        y = self.stats(area(a.x, y + section, a.w, 0.), cols, &metrics) + gap;
        self.disclosure(
            area(a.x, y, 92., h),
            "Sales",
            self.app.sales_open(),
            Action::Sales,
            SECTION,
        );
        y += h + gap;
        if self.app.sales_open() {
            let samples = month.samples();
            let note = "Orders paid and returned each day of the month.";
            y += self
                .s
                .para(area(a.x, y, a.w, 0.), note, LABEL, k.muted_foreground);
            y = self.chart(
                area(a.x, y, a.w, 0.),
                Plot::Monthly,
                &samples,
                self.s.density(162., 80.),
                true,
                false,
            ) + gap;
            let height = self.s.density(112., 56.);
            let top = self.panel(area(a.x, y, a.w, height), "Shipping");
            let pad = self.s.density(17., 8.);
            self.meter(
                area(a.x + pad, top + 12., a.w - 2. * pad, h),
                "Orders shipped on time",
                month.on_time,
                100,
                &shipping,
            );
            y += height + gap;
        }
        self.s
            .text(a.x, y + 15., a.w, "Products", SECTION, k.foreground);
        y += section;
        self.s.text(
            a.x,
            y + 14.,
            a.w,
            "Products by units sold",
            LABEL,
            k.muted_foreground,
        );
        y += section;
        let compact = self.compact(a);
        let mut columns = vec![Column::text("Product", if compact { 59. } else { 33. })];
        if !compact {
            columns.extend([
                Column::text("SKU", 14.),
                Column::text("Category", 15.),
                Column::number("Price", 11.),
            ]);
        }
        columns.extend([
            Column::number("Sold", 10.),
            Column::text("Stock", if compact { 31. } else { 17. }),
        ]);
        let rows: Vec<_> = self
            .app
            .sold_products()
            .into_iter()
            .map(|p| {
                let mut cells = vec![Cell::text(&p.name)];
                if !compact {
                    cells.extend([
                        Cell::number(&p.sku),
                        Cell::text(&p.category),
                        Cell::number(p.price()),
                    ]);
                }
                let (status, tone) = p.status();
                cells.extend([Cell::number(p.sold), Cell::status(status, tone)]);
                Row::new(cells)
            })
            .collect();
        y = self.table(area(a.x, y, a.w, 0.), &columns, &rows, "", "") + gap;
        self.disclosure(
            area(a.x, y, 100., h),
            "Method",
            self.app.method_open(),
            Action::Method,
            SECTION,
        );
        y += h;
        if self.app.method_open() {
            y += self
                .s
                .para(area(a.x, y + 4., a.w, 0.), METHOD, BODY, k.muted_foreground)
                + 4.;
        }
        y
    }
}
