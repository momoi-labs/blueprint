use chrono::{NaiveDate, Utc};
use chrono_tz::TZ_VARIANTS;
use ratatui::crossterm::event::{KeyCode, KeyEvent, KeyModifiers};
use tui_kiso::{Accent, Field, Theme};

use super::action::{Action, Overlay, Panel, Plot, Route};
use super::data::{self, Record, Sample, MONTHS, PERIODS, PRODUCTS};
use super::layout::Layout;
use super::range::{self, Range};
use super::report;
use crate::{Failure, Screen};

pub(crate) fn shop_accent() -> Accent {
    let stone = Accent::by_name("stone").expect("Stone accent");
    let snes = Accent::by_name("snes").expect("SNES neutral colors");
    fn combine(neutral: kiso_tokens::Theme, accent: kiso_tokens::Theme) -> kiso_tokens::Theme {
        kiso_tokens::Theme {
            primary: accent.primary,
            primary_foreground: accent.primary_foreground,
            primary_hover: accent.primary_hover,
            accent: accent.accent,
            accent_surface: accent.accent_surface,
            accent_surface_hover: accent.accent_surface_hover,
            focus: accent.focus,
            ring: accent.ring,
            link: accent.link,
            selected: accent.selected,
            code_name: accent.code_name,
            ..neutral
        }
    }
    Accent {
        name: "stone",
        light: combine(snes.light, stone.light),
        dark: combine(snes.dark, stone.dark),
    }
}

pub(super) struct PanelGrid {
    rows: Vec<Vec<Panel>>,
    sizes: [u8; 6],
}

impl PanelGrid {
    fn new(rows: impl IntoIterator<Item = Vec<Panel>>) -> Self {
        Self {
            rows: rows.into_iter().collect(),
            sizes: [8, 4, 12, 4, 8, 12],
        }
    }

    fn lines(&self, split: bool) -> Vec<Vec<(Panel, u8)>> {
        let mut lines = Vec::new();
        for row in &self.rows {
            let mut remaining = 12;
            let mut line = Vec::new();
            for &panel in row {
                let size = if split { self.size(panel) } else { 12 };
                if size > remaining {
                    lines.push(std::mem::take(&mut line));
                    remaining = 12;
                }
                line.push((panel, size));
                remaining -= size;
            }
            lines.push(line);
        }
        lines
    }

    pub(super) fn size(&self, panel: Panel) -> u8 {
        self.sizes[panel as usize]
    }

    fn resize(&mut self, panel: Panel, delta: i8) {
        self.sizes[panel as usize] = self
            .size(panel)
            .saturating_add_signed(delta)
            .clamp(panel.min(), 12);
    }

    fn step(&mut self, panel: Panel, delta: isize) {
        let order: Vec<_> = self.rows.iter().flatten().copied().collect();
        let Some(at) = order.iter().position(|id| *id == panel) else {
            return;
        };
        let next = at.saturating_add_signed(delta).min(order.len() - 1);
        let other = order[next];
        for id in self.rows.iter_mut().flatten() {
            if *id == panel {
                *id = other;
            } else if *id == other {
                *id = panel;
            }
        }
    }

    fn toggle_row(&mut self, panel: Panel) {
        let Some((row, col)) = self.location(panel) else {
            return;
        };
        if col > 0 {
            let split = self.rows[row].split_off(col);
            self.rows.insert(row + 1, split);
        } else if row > 0 {
            let line = self.rows.remove(row);
            self.rows[row - 1].extend(line);
        }
    }

    fn location(&self, panel: Panel) -> Option<(usize, usize)> {
        self.rows.iter().enumerate().find_map(|(row, panels)| {
            panels
                .iter()
                .position(|id| *id == panel)
                .map(|col| (row, col))
        })
    }

    fn move_to(&mut self, from: Panel, to: Panel, after: bool, own_row: bool) {
        if from == to {
            return;
        }
        let Some((row, col)) = self.location(from) else {
            return;
        };
        self.rows[row].remove(col);
        self.rows.retain(|line| !line.is_empty());
        let Some((row, col)) = self.location(to) else {
            return;
        };
        if own_row {
            self.rows.insert(row + usize::from(after), vec![from]);
        } else {
            self.rows[row].insert(col + usize::from(after), from);
        }
    }
}

struct Draft {
    fields: [Field; 5],
    original: [String; 5],
}

impl Draft {
    fn new(record: Option<&Record>) -> Self {
        let original = match record {
            Some(p) => [
                p.name.clone(),
                p.sku.clone(),
                p.category.clone(),
                data::money(p.cents),
                p.stock.to_string(),
            ],
            None => [
                String::new(),
                String::new(),
                "Tools".into(),
                String::new(),
                "0".into(),
            ],
        };
        let fields = std::array::from_fn(|i| {
            let label = ["Name", "SKU", "Category", "Price (USD)", "Stock"][i];
            Field::text(label, "").filled(&original[i])
        });
        Self { fields, original }
    }

    fn dirty(&self) -> bool {
        self.fields
            .iter()
            .zip(&self.original)
            .any(|(field, value)| field.value() != value)
    }

    fn copy_fields(&self) -> [Field; 5] {
        self.fields.each_ref().map(Clone::clone)
    }

    fn edit(&mut self, index: usize, key: KeyEvent) {
        self.fields[index].key(key);
    }

    #[cfg(feature = "graphics")]
    fn replace(&mut self, index: usize, value: &str) {
        self.fields[index] = self.fields[index].clone().filled(value);
    }

    fn errors(&mut self, products: &[Record], current: Option<usize>) -> Option<usize> {
        let [name, sku, _, price, stock] = self.fields.each_ref().map(|field| field.value().trim());
        let errors = [
            name.is_empty().then_some("Enter a product name."),
            if !data::valid_sku(sku) {
                Some("Use three letters, a dash and four digits, like SHU-0406.")
            } else if products
                .iter()
                .enumerate()
                .any(|(i, p)| Some(i) != current && p.sku == sku)
            {
                Some("Another product uses this SKU.")
            } else {
                None
            },
            data::cents(price)
                .is_none()
                .then_some("Enter a price like 24.00."),
            (!data::digits(stock) || stock.parse::<u64>().is_err())
                .then_some("Enter a whole number, 0 or more."),
        ];
        for (field, error) in self.fields.iter_mut().zip(errors) {
            field.error = error.map(str::to_owned);
        }
        errors.iter().position(Option::is_some)
    }

    fn record(&self, current: Option<&Record>) -> Record {
        let [name, sku, category, price, stock] =
            self.fields.each_ref().map(|field| field.value().trim());
        Record {
            name: name.into(),
            sku: sku.into(),
            category: if category.is_empty() {
                "Tools"
            } else {
                category
            }
            .into(),
            stock: stock.parse().expect("checked stock"),
            cents: data::cents(price).expect("checked price"),
            reorder: current.map_or(10, |p| p.reorder),
            sold: current.map_or(0, |p| p.sold),
            note: current.map_or("New in the catalog.".into(), |p| p.note.clone()),
        }
    }
}

fn sample_date(as_of: Option<NaiveDate>) -> NaiveDate {
    as_of.unwrap_or_else(|| Utc::now().date_naive())
}

pub(super) struct Store {
    route: Route,
    products: Vec<Record>,
    product: usize,
    tab: usize,
    query: Field,
    draft: Draft,
    month: usize,
    login: [Field; 2],
    login_failure: Option<Failure>,
    login_help: bool,
    range: [Range; 2],
    range_fields: [Field; 2],
    zone_query: Field,
    as_of: Option<NaiveDate>,
    dates: [Vec<Sample>; 2],
    grids: [PanelGrid; 2],
    date: [Option<usize>; 3],
    expanded: Option<Plot>,
    exact: [bool; 3],
    sales: bool,
    method: bool,
    theme: Theme,
    light: bool,
    theme_system: bool,
    system_light: bool,
    accent: Accent,
    overlay: Option<Overlay>,
    rail: bool,
    focus: Option<Action>,
    prior_focus: Option<Action>,
    detail_from: Route,
    scroll: f32,
    previous_scroll: [f32; 3],
    help_scroll: f32,
    follow_focus: bool,
    notice: String,
    quit: bool,
}

impl Store {
    pub(super) fn new(
        first: Screen,
        accent: Accent,
        light: bool,
        as_of: Option<NaiveDate>,
        terminal_background: Option<bool>,
    ) -> Self {
        let products: Vec<_> = PRODUCTS.iter().map(Record::from).collect();
        let draft = Draft::new(products.first());
        let theme = Theme::new(accent.tokens(light));
        let today = sample_date(as_of);
        let mut store = Self {
            route: Route::Overview,
            products,
            product: 0,
            tab: 0,
            query: Field::text("Search products", "Search by name or SKU"),
            draft,
            month: 0,
            login: [
                Field::text("Email", "name@example.com").filled("aki@best-gear.ninja"),
                Field::text("Password", "").filled("quiet-steps").secret(),
            ],
            login_failure: None,
            login_help: false,
            range: [Range::default(); 2],
            range_fields: [Field::text("From", ""), Field::text("To", "")],
            zone_query: Field::text("Search time zones", "Search time zones"),
            as_of,
            dates: [
                data::shop_samples(today, false),
                data::shop_samples(today, true),
            ],
            grids: [
                PanelGrid::new([vec![Panel::Orders, Panel::Shipping], vec![Panel::Attention]]),
                PanelGrid::new([
                    vec![Panel::Orders, Panel::Categories],
                    vec![Panel::Stock, Panel::Shipping],
                    vec![Panel::Systems],
                ]),
            ],
            date: [None; 3],
            expanded: None,
            exact: [false; 3],
            sales: true,
            method: false,
            theme,
            accent,
            light,
            theme_system: false,
            system_light: terminal_background
                .or_else(|| {
                    std::env::var("COLORFGBG")
                        .ok()
                        .and_then(|value| value.rsplit(';').next()?.parse::<u8>().ok())
                        .map(|background| background >= 7 && background != 8)
                })
                .unwrap_or(light),
            overlay: None,
            rail: false,
            focus: None,
            prior_focus: None,
            detail_from: Route::Products,
            scroll: 0.,
            previous_scroll: [0.; 3],
            help_scroll: 0.,
            follow_focus: true,
            notice: String::new(),
            quit: false,
        };
        let route = match first {
            Screen::Login(failure) => {
                store.login_failure = failure;
                if matches!(failure, Some(Failure::Refused)) {
                    store.login[1] = store.login[1].clone().filled("");
                }
                Route::Login
            }
            Screen::List => Route::Products,
            Screen::Detail | Screen::Delete => Route::Detail,
            Screen::Create => Route::Create,
            Screen::Dashboard => Route::Overview,
            Screen::Charts => Route::Charts,
            Screen::Reports => Route::Reports,
            Screen::Report(month) => {
                store.month = month;
                Route::Report
            }
        };
        store.open(route);
        store
    }

    pub(super) fn route(&self) -> Route {
        self.route
    }

    pub(super) fn catalog_size(&self) -> usize {
        self.products.len()
    }

    pub(super) fn matching(&self) -> impl Iterator<Item = (usize, &Record)> + '_ {
        let needle = self.query.value().trim().to_lowercase();
        self.products
            .iter()
            .enumerate()
            .filter(move |(_, product)| {
                format!("{} {}", product.name, product.sku)
                    .to_lowercase()
                    .contains(&needle)
            })
    }

    pub(super) fn sold_products(&self) -> Vec<&Record> {
        let mut sorted: Vec<_> = self.products.iter().collect();
        sorted.sort_by_key(|product| std::cmp::Reverse(product.sold));
        sorted
    }

    pub(super) fn category_totals(&self) -> Vec<(&str, u64)> {
        data::categories(&self.products)
    }

    pub(super) fn product(&self) -> &Record {
        &self.products[self.product]
    }

    pub(super) fn product_tab(&self) -> usize {
        self.tab
    }

    pub(super) fn query(&self) -> Field {
        self.query.clone()
    }

    pub(super) fn draft_fields(&self) -> [Field; 5] {
        self.draft.copy_fields()
    }

    pub(super) fn draft_dirty(&self) -> bool {
        self.draft.dirty()
    }

    pub(super) fn month(&self) -> usize {
        self.month
    }

    pub(super) fn login_fields(&self) -> [Field; 2] {
        self.login.each_ref().map(Clone::clone)
    }

    pub(super) fn login_failure(&self) -> Option<Failure> {
        self.login_failure
    }

    pub(super) fn login_help(&self) -> bool {
        self.login_help
    }

    pub(super) fn timeline(&self) -> &[Sample] {
        &self.dates[0]
    }

    pub(super) fn range_fields(&self) -> [Field; 2] {
        self.range_fields.each_ref().map(Clone::clone)
    }

    pub(super) fn zone_query(&self) -> Field {
        self.zone_query.clone()
    }

    pub(super) fn zone_matches(&self) -> Vec<(usize, chrono_tz::Tz)> {
        range::zones(self.zone_query.value(), self.range().zone)
    }

    pub(super) fn inspected(&self, plot: Plot) -> Option<usize> {
        self.date[plot.slot()]
    }

    pub(super) fn expanded(&self) -> Option<Plot> {
        self.expanded
    }

    pub(super) fn exact_values(&self, plot: Plot) -> bool {
        self.exact[plot.slot()]
    }

    pub(super) fn sales_open(&self) -> bool {
        self.sales
    }

    pub(super) fn method_open(&self) -> bool {
        self.method
    }

    pub(super) fn theme(&self) -> Theme {
        self.theme
    }

    pub(super) fn change_theme(&mut self, light: bool) {
        self.theme_system = false;
        self.light = light;
        self.theme = self.theme.with_tokens(self.accent.tokens(light));
    }

    pub(super) fn theme_choice(&self) -> Action {
        if self.theme_system {
            Action::SystemTheme
        } else {
            Action::Light(self.light)
        }
    }

    pub(super) fn overlay(&self) -> Option<Overlay> {
        self.overlay
    }

    pub(super) fn rail(&self) -> bool {
        self.rail
    }

    pub(super) fn focus(&self) -> Option<Action> {
        self.focus
    }

    pub(super) fn show_focus(&mut self) {
        self.follow_focus = true;
    }

    pub(super) fn scroll_top(&self) -> f32 {
        self.scroll
    }

    pub(super) fn set_scroll_top(&mut self, amount: f32, limit: f32) {
        self.scroll = amount.clamp(0., limit);
    }

    pub(super) fn overlay_top(&self) -> f32 {
        self.help_scroll
    }

    pub(super) fn notice(&self) -> &str {
        &self.notice
    }

    pub(super) fn quit(&self) -> bool {
        self.quit
    }

    #[cfg(feature = "graphics")]
    pub(super) fn preview_state(&mut self, name: &str) {
        match name {
            "crud-empty" => self.products.clear(),
            "crud-detail-stock" => self.tab = 1,
            "crud-detail-orders" => self.tab = 2,
            "crud-edit" | "crud-edit-dirty" => {
                self.open(Route::Edit);
                if name == "crud-edit-dirty" {
                    let original = self.product();
                    let amount = original.stock + original.reorder;
                    self.draft.replace(4, &amount.to_string());
                }
            }
            _ => {}
        }
    }

    pub(super) fn title(&self) -> String {
        match self.route {
            Route::Detail => self.products[self.product].name.clone(),
            Route::Edit => format!("Edit {}", self.products[self.product].name),
            Route::Create => "New product".into(),
            Route::Report => format!("Tabi & Smoke, {}", MONTHS[self.month].name),
            _ => self.route.name().into(),
        }
    }

    pub(super) fn rows(&self) -> Vec<usize> {
        self.matching().map(|(index, _)| index).collect()
    }

    pub(super) fn attention(&self) -> impl Iterator<Item = (usize, &Record)> + '_ {
        self.products
            .iter()
            .enumerate()
            .filter(|(_, p)| p.stock <= p.reorder)
    }

    fn warnings(&self) -> impl Iterator<Item = usize> + '_ {
        self.attention().map(|(index, _)| index)
    }

    pub(super) fn panels(&self, split: bool) -> Vec<Vec<(Panel, u8)>> {
        self.grids[usize::from(self.route == Route::Charts)].lines(split)
    }

    fn grid_mut(&mut self) -> &mut PanelGrid {
        &mut self.grids[usize::from(self.route == Route::Charts)]
    }

    pub(super) fn move_panel(&mut self, from: Panel, to: Panel, after: bool, own_row: bool) {
        self.grid_mut().move_to(from, to, after, own_row);
        self.focus = Some(Action::Panel(from));
        self.follow_focus = true;
    }

    pub(super) fn resize_panel(&mut self, panel: Panel, delta: i8) {
        self.grid_mut().resize(panel, delta);
        self.focus = Some(Action::ResizePanel(panel));
        self.follow_focus = true;
    }

    pub(super) fn range(&self) -> Range {
        self.range[usize::from(self.route == Route::Charts)]
    }

    fn range_mut(&mut self) -> &mut Range {
        &mut self.range[usize::from(self.route == Route::Charts)]
    }

    pub(super) fn slice(&self, plot: Plot) -> &[Sample] {
        let (first, last) = self.range().bounds();
        &self.dates[plot.slot()][first..=last]
    }

    pub(super) fn inspect(&mut self, plot: Plot, index: usize) {
        if plot == Plot::Monthly {
            self.date[2] = Some(index.min(MONTHS[self.month].length as usize - 1));
        } else {
            let bound = self.range().bounds().1 - self.range().bounds().0;
            let index = Some(index.min(bound));
            self.date[0] = index;
            self.date[1] = index;
        }
    }

    pub(super) fn select_range(&mut self, plot: Plot, first: usize, last: usize) {
        if plot != Plot::Monthly && first != last {
            let (start, end) = self.range().bounds();
            self.range_mut().fixed = Some((
                (start + first.min(last)).min(end),
                (start + first.max(last)).min(end),
            ));
            self.date[..2].fill(None);
        }
    }

    fn open(&mut self, route: Route) {
        self.route = route;
        self.overlay = None;
        self.expanded = None;
        self.notice.clear();
        self.scroll = match route {
            Route::Overview => self.previous_scroll[0],
            Route::Products => self.previous_scroll[1],
            Route::Reports => self.previous_scroll[2],
            _ => 0.,
        };
        self.focus = match route {
            Route::Login => Some(Action::LoginField(0)),
            Route::Create => {
                self.draft = Draft::new(None);
                Some(Action::ProductField(0))
            }
            Route::Edit => {
                self.draft = Draft::new(self.products.get(self.product));
                Some(Action::ProductField(0))
            }
            Route::Reports => Some(Action::Month(self.month)),
            Route::Products => {
                let rows = self.rows();
                rows.iter()
                    .copied()
                    .find(|&id| id == self.product)
                    .or_else(|| rows.first().copied())
                    .map(Action::Product)
            }
            _ => None,
        };
        self.follow_focus = false;
    }

    fn go(&mut self, route: Route) {
        if route == self.route {
            self.close();
            return;
        }
        if matches!(self.route, Route::Edit | Route::Create) && self.draft.dirty() {
            self.show(Overlay::Leave(route), Some(Action::Close));
            return;
        }
        self.remember_scroll();
        self.open(route);
    }

    fn remember_scroll(&mut self) {
        match self.route {
            Route::Overview => self.previous_scroll[0] = self.scroll,
            Route::Products => self.previous_scroll[1] = self.scroll,
            Route::Reports => self.previous_scroll[2] = self.scroll,
            _ => {}
        }
    }

    fn show(&mut self, overlay: Overlay, first: Option<Action>) {
        if self.overlay.is_none() {
            self.prior_focus = self.focus;
        }
        self.overlay = Some(overlay);
        self.focus = first;
        self.help_scroll = 0.;
    }

    fn close(&mut self) {
        if self.overlay.take().is_some() {
            self.focus = self.prior_focus.take();
        }
    }

    fn back(&mut self) {
        if matches!(self.overlay, Some(Overlay::Calendar(_) | Overlay::Zones)) {
            self.return_to_range();
        } else if self.overlay.is_some() {
            self.close();
        } else if let Some(plot) = self.expanded.take() {
            self.focus = Some(Action::Expand(plot));
            self.follow_focus = true;
        } else {
            match self.route {
                Route::Login => self.quit = true,
                Route::Create => self.go(Route::Products),
                Route::Edit => self.go(Route::Detail),
                Route::Detail => {
                    self.go(self.detail_from);
                    self.focus = match self.detail_from {
                        Route::Overview
                            if self.products[self.product].stock
                                <= self.products[self.product].reorder =>
                        {
                            Some(Action::Warning(self.product))
                        }
                        Route::Overview => Some(Action::AllProducts),
                        _ => Some(Action::Product(self.product)),
                    };
                }
                Route::Report => self.go(Route::Reports),
                Route::Products if !self.query.value().is_empty() => self.clear_search(),
                _ => {}
            }
        }
    }

    fn reset_dates(&mut self) {
        self.range_fields = self.range().draft(&self.dates[0]);
    }

    fn return_to_range(&mut self) {
        let action = match self.overlay {
            Some(Overlay::Calendar(field)) => Action::RangeCalendar(field),
            _ => Action::Zones,
        };
        self.show(Overlay::Range, Some(action));
        self.follow_focus = true;
    }

    fn clear_search(&mut self) {
        self.query = self.query.clone().filled("");
        self.focus = self.rows().first().copied().map(Action::Product);
        self.scroll = 0.;
    }

    pub(super) fn apply(&mut self, action: Action, narrow: bool) {
        match action {
            Action::Go(route) => self.go(route),
            Action::Home => {
                if self.rail && !narrow {
                    self.rail = false;
                } else if narrow && self.overlay == Some(Overlay::Drawer) {
                    self.close();
                }
            }
            Action::Sidebar if self.overlay == Some(Overlay::Drawer) => self.close(),
            Action::Sidebar if narrow => {
                self.show(Overlay::Drawer, Some(Action::Go(self.route.nav())))
            }
            Action::Sidebar => self.rail = !self.rail,
            Action::Account => self.show(Overlay::Account, Some(Action::Theme)),
            Action::Theme => self.show(Overlay::Theme, Some(self.theme_choice())),
            Action::Light(light) => {
                self.change_theme(light);
                self.close();
            }
            Action::SystemTheme => {
                self.change_theme(self.system_light);
                self.theme_system = true;
                self.close();
            }
            Action::SignOut => self.go(Route::Login),
            Action::Help => self.show(Overlay::Help, Some(Action::Close)),
            Action::Close => self.close(),
            Action::Mode => {}
            #[cfg(feature = "graphics")]
            Action::GraphicsLost => {
                self.notice =
                    "The terminal could not display the image. Text mode is active.".into()
            }
            Action::GraphicsUnavailable => {
                self.notice =
                    "Text mode. The terminal did not advertise a supported graphics protocol."
                        .into()
            }
            Action::PaneDrag(panel) => self.focus = Some(Action::Panel(panel)),
            Action::Range => {
                self.reset_dates();
                self.show(
                    Overlay::Range,
                    Some(Action::Preset(self.range().preset().unwrap_or(1))),
                );
            }
            Action::Preset(preset) => {
                let selection = self.range_mut();
                selection.days = PERIODS[preset].1;
                selection.fixed = None;
                self.date[..2].fill(None);
                self.close();
            }
            Action::RangeField(_) | Action::ZoneQuery => self.focus = Some(action),
            Action::RangeReset => self.reset_dates(),
            Action::RangeApply => match self.range().checked(&self.range_fields, &self.dates[0]) {
                Ok(range) => {
                    *self.range_mut() = range;
                    self.date[..2].fill(None);
                    self.close();
                }
                Err((index, message)) => {
                    self.range_fields[index].error = Some(message.to_owned());
                    self.focus = Some(Action::RangeField(index));
                    self.follow_focus = true;
                }
            },
            Action::RangeCalendar(index) => {
                let selected = self
                    .range()
                    .candidate(self.range_fields[index].value(), &self.dates[0], index == 1)
                    .map_or(90, |date| {
                        self.dates[0]
                            .partition_point(|sample| sample.date < date.date_naive())
                            .min(90)
                    });
                self.show(Overlay::Calendar(index), Some(Action::PickDay(selected)));
                self.follow_focus = true;
            }
            Action::PickDay(day) => {
                if let Some(Overlay::Calendar(field)) = self.overlay {
                    let local = self.range().day(&self.dates[0][day], "%F");
                    self.range_fields[field] = self.range_fields[field].clone().filled(&local);
                    self.show(Overlay::Range, Some(Action::RangeField(field)));
                    self.follow_focus = true;
                }
            }
            Action::Zones => {
                self.zone_query = self.zone_query.clone().filled("");
                self.show(Overlay::Zones, Some(Action::ZoneQuery));
            }
            Action::Zone(index) => {
                self.range_mut().zone = TZ_VARIANTS[index];
                self.reset_dates();
                self.show(Overlay::Range, Some(Action::Zones));
                self.follow_focus = true;
            }
            Action::BackToRange => self.return_to_range(),
            Action::Pause => {
                let range = self.range_mut();
                range.fixed = range.fixed.is_none().then(|| range.bounds());
                self.date[..2].fill(None);
                if self.overlay == Some(Overlay::Range) {
                    self.reset_dates();
                }
            }
            Action::Refresh => {
                let today = sample_date(self.as_of);
                let last = self.dates[0][90].date;
                let shift = (today - last).num_days();
                for range in &mut self.range {
                    if let Some((first, last)) = range.fixed {
                        let first = (first as i64 - shift).clamp(0, 90) as usize;
                        let last = (last as i64 - shift).clamp(0, 90) as usize;
                        range.fixed = Some((first, last));
                    }
                }
                self.dates = [
                    data::shop_samples(today, false),
                    data::shop_samples(today, true),
                ];
                self.date[..2].fill(None);
                self.notice = "Shop activity refreshed.".into();
            }
            Action::PickDate(plot) => {
                self.focus = Some(action);
                if self.date[plot.slot()].is_none() {
                    self.inspect(plot, 0);
                }
            }
            Action::Expand(plot) => {
                self.expanded = (self.expanded != Some(plot)).then_some(plot);
                self.focus = Some(action);
                self.follow_focus = true;
            }
            Action::Exact(plot) => {
                self.exact[plot.slot()] ^= true;
                self.focus = Some(action);
                self.follow_focus = true;
            }
            Action::Search => self.focus = Some(Action::Search),
            Action::Clear => self.clear_search(),
            Action::AllProducts => {
                self.query = self.query.clone().filled("");
                self.previous_scroll[1] = 0.;
                self.go(Route::Products);
            }
            Action::Warning(index) | Action::Product(index) => {
                self.remember_scroll();
                self.detail_from = self.route;
                self.product = index;
                self.tab = 0;
                self.open(Route::Detail);
                self.focus = Some(Action::Tab(0));
            }
            Action::Tab(tab) => {
                self.tab = tab;
                self.focus = Some(action);
            }
            Action::ProductField(_) | Action::LoginField(_) => {
                if action != Action::ProductField(1) || self.route != Route::Edit {
                    self.focus = Some(action);
                }
            }
            Action::Save => self.save(),
            Action::Discard if self.route == Route::Create => self.go(Route::Products),
            Action::Discard => {
                self.draft = Draft::new(self.products.get(self.product));
                self.focus = Some(Action::ProductField(0));
            }
            Action::Leave => {
                if let Some(Overlay::Leave(route)) = self.overlay {
                    self.open(route);
                }
            }
            Action::Month(index) => {
                self.month = index;
                self.date[2] = None;
                self.sales = true;
                self.method = false;
                self.remember_scroll();
                self.open(Route::Report);
            }
            Action::Sales => self.sales ^= true,
            Action::Method => self.method ^= true,
            Action::Export => {
                self.notice = match report::export(&MONTHS[self.month], &self.products) {
                    Ok(path) => format!("Report saved to {}", path.display()),
                    Err(error) => format!("Could not export the report: {error}"),
                };
            }
            Action::Panel(panel) => {
                self.grid_mut().toggle_row(panel);
                self.focus = Some(action);
                self.follow_focus = true;
            }
            Action::ResizePanel(_) => self.focus = Some(action),
            Action::SignIn => {
                if self.login.iter().all(|f| !f.value().trim().is_empty()) {
                    self.login_failure = None;
                    self.open(Route::Overview);
                } else {
                    self.login_failure = Some(Failure::Refused);
                    self.focus = Some(Action::LoginField(usize::from(
                        !self.login[0].value().trim().is_empty(),
                    )));
                }
            }
            Action::TogglePassword => {
                self.login[1].key(KeyEvent::new(KeyCode::Char('r'), KeyModifiers::CONTROL));
                self.focus = Some(action);
            }
            Action::LoginHelp => self.login_help ^= true,
            Action::ResetPassword => self.show(Overlay::Reset, Some(Action::Close)),
        }
    }

    fn save(&mut self) {
        if self.route == Route::Edit && !self.draft.dirty() {
            return;
        }
        let current = (self.route == Route::Edit).then_some(self.product);
        if let Some(field) = self.draft.errors(&self.products, current) {
            self.focus = Some(Action::ProductField(field));
            self.follow_focus = true;
            return;
        }
        let product = self
            .draft
            .record(current.and_then(|i| self.products.get(i)));
        self.draft = Draft::new(Some(&product));
        if let Some(index) = current {
            self.products[index] = product;
            if !matches!(self.focus, Some(Action::ProductField(_))) {
                self.focus = Some(Action::ProductField(0));
            }
        } else {
            self.products.insert(0, product);
            self.product = 0;
            self.tab = 0;
            self.detail_from = Route::Products;
            self.open(Route::Detail);
            self.focus = Some(Action::Tab(0));
        }
    }

    pub(super) fn typing(&self) -> bool {
        matches!(
            self.focus,
            Some(
                Action::Search
                    | Action::ProductField(_)
                    | Action::LoginField(_)
                    | Action::RangeField(_)
                    | Action::ZoneQuery
            )
        )
    }

    pub(super) fn paste(&mut self, text: &str) {
        for ch in text.chars().filter(|ch| !ch.is_control()) {
            self.input(KeyEvent::new(KeyCode::Char(ch), KeyModifiers::NONE));
        }
    }

    fn input(&mut self, key: KeyEvent) -> bool {
        let field = match self.focus {
            Some(Action::Search) => {
                self.scroll = 0.;
                &mut self.query
            }
            Some(Action::ProductField(i)) => {
                self.draft.edit(i, key);
                return true;
            }
            Some(Action::LoginField(i)) => &mut self.login[i],
            Some(Action::RangeField(i)) => &mut self.range_fields[i],
            Some(Action::ZoneQuery) => &mut self.zone_query,
            _ => return false,
        };
        field.key(key);
        true
    }

    pub(super) fn reveal(&mut self, layout: &Layout) -> bool {
        if !std::mem::take(&mut self.follow_focus) {
            return false;
        }
        let Some(area) = self.focus.and_then(|action| layout.focus_area(action)) else {
            return false;
        };
        let (offset, maximum, top, bottom) = if let Some(clip) = layout.overlay_bounds() {
            (
                &mut self.help_scroll,
                layout.overlay_limit(),
                clip.y,
                clip.bottom(),
            )
        } else if self.overlay.is_some() {
            return false;
        } else {
            (
                &mut self.scroll,
                layout.scroll_limit(),
                layout.top,
                layout.bottom,
            )
        };
        let before = *offset;
        if area.y < top {
            *offset -= top - area.y;
        } else if area.bottom() > bottom {
            *offset += area.bottom().min(area.y + bottom - top) - bottom;
        }
        *offset = offset.clamp(0., maximum);
        (before - *offset).abs() >= 1.
    }

    pub(super) fn scroll(&mut self, delta: f32, layout: &Layout) {
        if self.overlay.is_some() {
            self.help_scroll = (self.help_scroll + delta).clamp(0., layout.overlay_limit());
        } else {
            self.scroll = (self.scroll + delta).clamp(0., layout.scroll_limit());
        }
    }

    fn cycle(&mut self, layout: &Layout, reverse: bool) {
        self.focus = layout.adjacent(self.focus, reverse);
        self.follow_focus = true;
    }

    fn move_selection(&mut self, delta: isize, layout: &Layout) {
        let rows: Vec<_> = match self.route {
            Route::Overview if matches!(self.focus, Some(Action::Warning(_))) => {
                self.warnings().map(Action::Warning).collect()
            }
            Route::Products => self.rows().into_iter().map(Action::Product).collect(),
            Route::Reports => (0..MONTHS.len()).map(Action::Month).collect(),
            _ => {
                self.scroll(delta as f32 * layout.scroll_step, layout);
                return;
            }
        };
        let index = rows
            .iter()
            .position(|a| Some(*a) == self.focus)
            .map_or(0, |i| {
                i.saturating_add_signed(delta)
                    .min(rows.len().saturating_sub(1))
            });
        self.focus = rows.get(index).copied();
        if let Some(Action::Month(month)) = self.focus {
            self.month = month;
        }
        self.follow_focus = true;
    }

    fn pane_key(&mut self, code: KeyCode, layout: &Layout) -> bool {
        match (self.focus, code) {
            (Some(Action::Panel(panel)), KeyCode::Left) => self.grid_mut().step(panel, -1),
            (Some(Action::Panel(panel)), KeyCode::Right) => self.grid_mut().step(panel, 1),
            (Some(Action::Panel(panel)), KeyCode::Up) if layout.narrow => {
                self.grid_mut().step(panel, -1)
            }
            (Some(Action::Panel(panel)), KeyCode::Down) if layout.narrow => {
                self.grid_mut().step(panel, 1)
            }
            (Some(Action::Panel(panel)), KeyCode::Char(' ')) => self.grid_mut().toggle_row(panel),
            (Some(Action::ResizePanel(panel)), KeyCode::Left) => self.grid_mut().resize(panel, -1),
            (Some(Action::ResizePanel(panel)), KeyCode::Right) => self.grid_mut().resize(panel, 1),
            (Some(Action::ResizePanel(panel)), KeyCode::Home) => self.grid_mut().resize(panel, -12),
            (Some(Action::ResizePanel(panel)), KeyCode::End) => self.grid_mut().resize(panel, 12),
            _ => return false,
        }
        self.follow_focus = true;
        true
    }

    pub(super) fn key(&mut self, key: KeyEvent, layout: &Layout) {
        let ctrl = key.modifiers.contains(KeyModifiers::CONTROL);
        let action = match key.code {
            KeyCode::Char('c') if ctrl => {
                self.quit = true;
                return;
            }
            KeyCode::Char('s')
                if ctrl
                    && matches!(self.route, Route::Edit | Route::Create)
                    && self.overlay.is_none() =>
            {
                Some(Action::Save)
            }
            KeyCode::Esc if self.focus == Some(Action::Search) => {
                self.focus = self.rows().first().copied().map(Action::Product);
                return;
            }
            KeyCode::Esc => {
                self.back();
                return;
            }
            KeyCode::Tab | KeyCode::BackTab => {
                self.cycle(
                    layout,
                    key.code == KeyCode::BackTab || key.modifiers.contains(KeyModifiers::SHIFT),
                );
                return;
            }
            KeyCode::Enter if self.focus == Some(Action::ZoneQuery) => {
                let choices = range::zones(self.zone_query.value(), self.range().zone);
                self.focus = choices.first().map(|&(index, _)| Action::Zone(index));
                self.follow_focus = true;
                return;
            }
            KeyCode::Enter if matches!(self.focus, Some(Action::RangeField(_))) => {
                Some(Action::RangeApply)
            }
            KeyCode::Enter if self.focus == Some(Action::Search) => {
                self.focus = self.rows().first().copied().map(Action::Product);
                self.follow_focus = true;
                return;
            }
            KeyCode::Enter if self.focus == Some(Action::LoginField(1)) => Some(Action::SignIn),
            KeyCode::Enter if self.focus == Some(Action::ProductField(4)) => Some(Action::Save),
            KeyCode::Enter
                if matches!(
                    self.focus,
                    Some(Action::ProductField(_) | Action::LoginField(_))
                ) =>
            {
                self.cycle(layout, false);
                return;
            }
            KeyCode::Enter => self.focus,
            KeyCode::PageUp => {
                self.scroll(-0.85 * (layout.bottom - layout.top), layout);
                return;
            }
            KeyCode::PageDown => {
                self.scroll(0.85 * (layout.bottom - layout.top), layout);
                return;
            }
            _ if self.typing() && !matches!(key.code, KeyCode::Up | KeyCode::Down) => {
                self.input(key);
                return;
            }
            KeyCode::Up | KeyCode::Down if self.overlay == Some(Overlay::Help) => {
                self.scroll(
                    if key.code == KeyCode::Up {
                        -layout.scroll_step
                    } else {
                        layout.scroll_step
                    },
                    layout,
                );
                return;
            }
            KeyCode::Up | KeyCode::Down if self.overlay.is_some() || self.typing() => {
                self.cycle(layout, key.code == KeyCode::Up);
                return;
            }
            _ if self.overlay.is_some() => None,
            code if self.pane_key(code, layout) => return,
            KeyCode::Up | KeyCode::Char('k') => {
                self.move_selection(-1, layout);
                return;
            }
            KeyCode::Down | KeyCode::Char('j') => {
                self.move_selection(1, layout);
                return;
            }
            KeyCode::Home => {
                self.scroll = 0.;
                return;
            }
            KeyCode::End => {
                self.scroll = layout.scroll_limit();
                return;
            }
            KeyCode::Left | KeyCode::Right if self.route == Route::Detail => {
                let delta = if key.code == KeyCode::Left { 2 } else { 1 };
                Some(Action::Tab((self.tab + delta) % 3))
            }
            KeyCode::Left | KeyCode::Right
                if matches!(self.route, Route::Overview | Route::Charts | Route::Report) =>
            {
                let plot = match (self.route, self.focus, self.expanded) {
                    (Route::Report, _, _) => Plot::Monthly,
                    (_, _, Some(plot)) | (_, Some(Action::PickDate(plot)), _) => plot,
                    _ => Plot::Orders,
                };
                let delta = if key.code == KeyCode::Left { -1 } else { 1 };
                let date = self.date[plot.slot()].map_or(0, |i| i.saturating_add_signed(delta));
                self.inspect(plot, date);
                return;
            }
            KeyCode::Char('o') => Some(Action::Go(Route::Overview)),
            KeyCode::Char('p') => Some(Action::Go(Route::Products)),
            KeyCode::Char('c') => Some(Action::Go(Route::Charts)),
            KeyCode::Char('r') => Some(Action::Go(Route::Reports)),
            KeyCode::Char('q') => {
                self.quit = true;
                return;
            }
            KeyCode::Char('b') => Some(Action::Sidebar),
            KeyCode::Char('u') => Some(Action::Account),
            KeyCode::Char('d') => Some(Action::Light(!self.light)),
            KeyCode::Char('?') | KeyCode::F(1) => Some(Action::Help),
            KeyCode::Char('n') if self.route == Route::Products => Some(Action::Go(Route::Create)),
            KeyCode::Char('/') if self.route == Route::Products => Some(Action::Search),
            KeyCode::Char('e') if self.route == Route::Detail => Some(Action::Go(Route::Edit)),
            KeyCode::Char('e')
                if matches!(self.route, Route::Overview | Route::Charts | Route::Report) =>
            {
                Some(Action::Exact(if self.route == Route::Report {
                    Plot::Monthly
                } else {
                    self.expanded.unwrap_or(Plot::Orders)
                }))
            }
            KeyCode::Char('v') if matches!(self.route, Route::Overview | Route::Charts) => {
                let plot = self.expanded.unwrap_or(match self.focus {
                    Some(
                        Action::Panel(Panel::Stock)
                        | Action::PickDate(Plot::Stock)
                        | Action::Expand(Plot::Stock),
                    ) => Plot::Stock,
                    _ => Plot::Orders,
                });
                Some(Action::Expand(plot))
            }
            KeyCode::Char('s') if self.route == Route::Charts => Some(Action::Expand(Plot::Stock)),
            KeyCode::Char('t') if matches!(self.route, Route::Overview | Route::Charts) => {
                Some(Action::Range)
            }
            KeyCode::Char(' ') if matches!(self.route, Route::Overview | Route::Charts) => {
                Some(Action::Pause)
            }
            KeyCode::Char('f') if self.route == Route::Overview => Some(Action::Refresh),
            KeyCode::Char('y') if self.route == Route::Charts => {
                self.focus = Some(Action::Panel(Panel::Systems));
                self.follow_focus = true;
                return;
            }
            KeyCode::Char('w') if self.route == Route::Report => Some(Action::Export),
            KeyCode::Char(ch @ '1'..='9') => {
                let i = ch as usize - '1' as usize;
                match self.route {
                    Route::Products => self.rows().get(i).copied().map(Action::Product),
                    Route::Overview => self.warnings().nth(i).map(Action::Warning),
                    Route::Reports => (i < MONTHS.len()).then_some(Action::Month(i)),
                    _ => None,
                }
            }
            _ => None,
        };
        if let Some(action) = action {
            self.apply(action, layout.narrow);
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn unpinned_refresh_uses_current_utc_day() {
        let mut store = Store::new(Screen::Dashboard, shop_accent(), true, None, None);
        let stale = store.timeline().last().unwrap().date.pred_opt().unwrap();
        store.dates = [
            data::shop_samples(stale, false),
            data::shop_samples(stale, true),
        ];
        let before = Utc::now().date_naive();
        store.apply(Action::Refresh, false);
        let after = Utc::now().date_naive();
        for series in &store.dates {
            assert!((before..=after).contains(&series.last().unwrap().date));
        }
    }
}
