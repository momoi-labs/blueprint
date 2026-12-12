use super::surface::{HEADING, SECTION};
use super::table::{Cell, Column, Row};
use super::{area, Action, Area, Route, Scene, BODY, BUTTON, LABEL};

impl Scene<'_, '_> {
    pub(super) fn products(&mut self, a: Area) -> f32 {
        let k = *self.s.t.tokens();
        let h = self.s.density(36., 16.);
        let gap = self.s.density(16., 16.);
        self.s.text(
            a.x,
            a.y + self.s.density(21., 12.),
            a.w - 148.,
            "Products",
            HEADING,
            k.foreground,
        );
        let create = area(
            a.right() - self.s.density(141., 144.),
            a.y,
            self.s.density(141., 144.),
            h,
        );
        self.button(create, "Create product", Action::Go(Route::Create), true);
        let query = self.app.query();
        let search = area(
            a.x,
            a.y + h + gap,
            a.w.min(self.s.density(322., 360.)) - 32.,
            h,
        );
        self.s.field(
            search,
            &query,
            self.focus(Action::Search),
            true,
            Some(include_str!("../assets/search.svg")),
        );
        self.hit(search, Action::Search);
        if !query.value().is_empty() {
            let clear = area(
                search.right(),
                search.y,
                self.s.density(61., 64.).min(a.right() - search.right()),
                h,
            );
            self.button(clear, "Clear", Action::Clear, false);
        }
        let compact = self.compact(a);
        let mut columns = vec![Column::text("Product", if compact { 52. } else { 39. })];
        if !compact {
            columns.extend([Column::text("SKU", 16.), Column::number("Price", 14.)]);
        }
        columns.extend([
            Column::number("Stock", if compact { 17. } else { 11. }).min_cells(5),
            Column::text("Status", if compact { 31. } else { 20. }).min_cells(14),
        ]);
        let rows: Vec<_> = self
            .app
            .matching()
            .map(|(id, p)| {
                let mut cells = vec![Cell::text(&p.name)];
                if !compact {
                    cells.extend([Cell::number(&p.sku), Cell::number(p.price())]);
                }
                let (status, tone) = p.status();
                cells.extend([Cell::number(p.stock), Cell::status(status, tone)]);
                Row::new(cells).link(Action::Product(id))
            })
            .collect();
        let y = search.bottom() + gap;
        if self.app.catalog_size() == 0 {
            self.s
                .text(a.x, y + 18., a.w, "No products yet", SECTION, k.foreground);
            return y
                + 24.
                + self.s.para(
                    area(a.x, y + 24., a.w, 0.),
                    "A product appears here once you create one.",
                    BODY,
                    k.muted_foreground,
                );
        }
        let footer = format!("{} of {} products", rows.len(), self.app.catalog_size());
        self.table(
            area(a.x, y, a.w, 0.),
            &columns,
            &rows,
            &footer,
            "No product matches this search.",
        )
    }

    pub(super) fn detail(&mut self, a: Area) -> f32 {
        let k = *self.s.t.tokens();
        let p = self.app.product();
        let h = self.s.density(36., 16.);
        let gap = self.s.density(16., 16.);
        self.s.text(
            a.x,
            a.y + self.s.density(22., 12.),
            a.w,
            &p.name,
            HEADING,
            k.foreground,
        );
        let stacked = a.w < self.s.density(480., 428.);
        let button = area(
            if stacked { a.x } else { a.right() - 126. },
            a.y + if stacked { h + 4. } else { 0. },
            126.,
            h,
        );
        self.button(button, "Edit product", Action::Go(Route::Edit), true);
        let tab_y = button.bottom() + gap;
        let tab_w = (a.w / 3.).clamp(58., self.s.density(100., 96.));
        for (i, label) in ["Overview", "Stock", "Orders"].into_iter().enumerate() {
            let band = area(a.x + i as f32 * tab_w, tab_y, tab_w, h);
            self.button(band, label, Action::Tab(i), i == self.app.product_tab());
        }
        let y = tab_y + h + gap;
        match self.app.product_tab() {
            1 => {
                let columns = [
                    Column::text("Date", 19.),
                    Column::text("Reason", 44.),
                    Column::number("Change", 16.),
                    Column::number("In stock", 21.),
                ];
                let rows = if p.sold == 0 {
                    vec![Row::new([
                        Cell::text("Today"),
                        Cell::text("Opening stock"),
                        Cell::number(p.stock),
                        Cell::number(p.stock),
                    ])]
                } else {
                    vec![
                        Row::new([
                            Cell::text("Sep 26"),
                            Cell::text(format!("Order {}", p.order_id(0))),
                            Cell::number(-2),
                            Cell::number(p.stock),
                        ]),
                        Row::new([
                            Cell::text("Sep 19"),
                            Cell::text("Stock count"),
                            Cell::number(-1),
                            Cell::number(p.stock.saturating_add(2)),
                        ]),
                        Row::new([
                            Cell::text("Sep 02"),
                            Cell::text("Delivery from the supplier"),
                            Cell::number(format!("+{}", p.reorder)),
                            Cell::number(p.stock.saturating_add(3)),
                        ]),
                    ]
                };
                self.table(area(a.x, y, a.w, 0.), &columns, &rows, "", "")
            }
            2 if p.sold == 0 => {
                self.s
                    .text(a.x, y + 15., a.w, "No orders yet", SECTION, k.foreground);
                y + 20.
                    + self.s.para(
                        area(a.x, y + 20., a.w, 0.),
                        "Orders appear here when a customer buys this product.",
                        BODY,
                        k.muted_foreground,
                    )
            }
            2 => {
                let columns = [
                    Column::text("Order", 16.),
                    Column::text("Date", 15.),
                    Column::text("Customer", 35.),
                    Column::number("Units", 12.),
                    Column::text("Status", 22.),
                ];
                let rows: Vec<_> = ["Rin Quietstep", "Taro Nightwalk", "Mika Rooftop"]
                    .into_iter()
                    .enumerate()
                    .map(|(i, customer)| {
                        let (status, tone) = if i == 2 {
                            ("Returned", crate::Tone::Neutral)
                        } else {
                            ("Shipped", crate::Tone::Success)
                        };
                        Row::new([
                            Cell::number(p.order_id(i)),
                            Cell::text(["Sep 26", "Sep 22", "Sep 19"][i]),
                            Cell::text(customer),
                            Cell::number([2, 1, 3][i]),
                            Cell::status(status, tone),
                        ])
                    })
                    .collect();
                self.table(area(a.x, y, a.w, 0.), &columns, &rows, "", "")
            }
            _ => {
                let mut y = y;
                let name_w = self.s.density(142., 144.).min(a.w * 0.47);
                for (name, value) in [
                    ("Status", p.status().0.to_owned()),
                    ("SKU", p.sku.clone()),
                    ("Category", p.category.clone()),
                    ("Price", p.price()),
                    ("In stock", format!("{} units", p.stock)),
                    ("Reorder at", format!("{} units", p.reorder)),
                    ("Sold this month", format!("{} units", p.sold)),
                    ("Catalog note", p.note.to_string()),
                ] {
                    let row = self.s.density(30., 16.);
                    self.s.text(
                        a.x,
                        y + self.s.density(14., 12.),
                        name_w - 8.,
                        name,
                        LABEL,
                        k.muted_foreground,
                    );
                    let height = self.s.para(
                        area(a.x + name_w, y, a.w - name_w, 0.),
                        &value,
                        BUTTON,
                        k.foreground,
                    );
                    y += row.max(height);
                }
                y
            }
        }
    }

    pub(super) fn form(&mut self, a: Area) -> f32 {
        let k = *self.s.t.tokens();
        let title = self.app.title();
        let editing = self.app.route() == Route::Edit;
        let h = self.s.density(36., 16.);
        let width = a.w.min(self.s.density(540., 528.));
        let error = self.app.draft_fields().iter().any(|f| f.error.is_some());
        let dirty = self.app.draft_dirty();
        let message = match (error, editing, dirty) {
            (true, true, _) => "Fix the marked fields, then save.",
            (true, false, _) => "Fix the marked fields, then create the product.",
            (false, true, true) => "Unsaved changes. Save them before you leave.",
            (false, true, false) => "Saved.",
            _ => "A name, SKU, category, price and opening stock.",
        };
        self.s.text(
            a.x,
            a.y + self.s.density(22., 12.),
            a.w,
            &title,
            HEADING,
            k.foreground,
        );
        let mut y = a.y + h;
        y += self.s.para(
            area(a.x, y, width, 0.),
            message,
            LABEL,
            if error {
                k.danger_on_dark
            } else {
                k.muted_foreground
            },
        );
        y += self.s.density(14., 16.);
        for (i, field) in self.app.draft_fields().iter().enumerate() {
            let label = if i == 0 || i == 1 && !editing || i == 3 && !editing {
                format!("{} *", field.label)
            } else {
                field.label.clone()
            };
            self.s.text(
                a.x,
                y + self.s.density(14., 12.),
                width,
                &label,
                BUTTON,
                k.foreground,
            );
            let rect = area(a.x, y + self.s.density(22., 16.), width, h);
            let action = Action::ProductField(i);
            let editable = i != 1 || !editing;
            self.s
                .field(rect, field, self.focus(action), editable, None);
            if editable {
                self.hit(rect, action);
            }
            y = rect.bottom() + self.s.density(4., 0.);
            let note = match i {
                1 if editing => "The SKU stays the same for the life of the product.".to_owned(),
                1 => "Three letters, a dash and four digits.".to_owned(),
                4 if editing => {
                    format!("The shop reorders at {} units.", self.app.product().reorder)
                }
                _ => String::new(),
            };
            if let Some(error) = &field.error {
                y += self
                    .s
                    .para(area(a.x, y, width, 0.), error, LABEL, k.danger_on_dark);
            } else if !note.is_empty() {
                y += self
                    .s
                    .para(area(a.x, y, width, 0.), &note, LABEL, k.muted_foreground);
            }
            y += self.s.density(10., 0.);
        }
        let button_y = y + self.s.density(4., 16.);
        if editing && !dirty {
            let disabled = area(a.x, button_y, 88., h);
            self.s.panel(disabled, k.disabled_surface, k.border);
            self.s.text(
                disabled.x + 10.,
                disabled.y + h / 2. + self.s.density(5., 4.),
                disabled.w - 20.,
                "Save",
                BUTTON,
                k.subtle_foreground,
            );
        } else {
            self.button(
                area(a.x, button_y, 96., h),
                if editing { "Discard" } else { "Cancel" },
                Action::Discard,
                false,
            );
            self.button(
                area(a.x + 104., button_y, (width - 104.).min(142.), h),
                if editing { "Save" } else { "Create product" },
                Action::Save,
                true,
            );
        }
        button_y + h
    }
}
