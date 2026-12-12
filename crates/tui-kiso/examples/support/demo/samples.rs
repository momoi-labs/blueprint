use super::*;
use ratatui::widgets::{StatefulWidget, TableState};
use tui_kiso::{
    Alert, Breadcrumb, CodeBlock, Disclosure, DisclosureState, EmptyState, FilterInput, FormField,
    Header, Lifecycle, Link, LinkState, LogView, PageHeader, Pagination, Popover, Split, StepBar,
    StepList, Steps, KV,
};

fn block(area: Rect, dy: u16, height: u16) -> Rect {
    Rect::new(area.x, area.y.saturating_add(dy), area.width, height).intersection(area)
}

fn button_state(on: bool) -> ButtonState {
    if on {
        ButtonState::Focus
    } else {
        ButtonState::Rest
    }
}

impl Demo {
    pub(crate) fn draw(
        &self,
        t: &Theme,
        buf: &mut ComponentFrame,
        area: Rect,
        hits: &mut Hits,
        focus: bool,
    ) {
        let row = |dy| block(area, dy, 1);
        let text = |buf: &mut ComponentFrame, dy, content: &str| {
            put(buf, area, dy, Line::styled(content, t.text()))
        };
        let i = self.selected;
        let active = self.expanded;
        if self.searchable() || matches!(self.name, "Page" | "Table") {
            self.list(t, buf, area, hits, focus);
            return;
        }
        if let Some(field) = &self.field {
            let at = Rect::new(
                area.x + 1,
                area.y + 2,
                area.width.saturating_sub(2).min(52),
                area.height.saturating_sub(3),
            );
            let field_view = FormField::new(t, field).focused(focus).label_width(15);
            let control = field_view.control_area(at);
            let region = block(at, 0, field_view.height(at.width));
            buf.draw(field_view, region);
            hits.add(region, Action::Edit);
            if let Control::Radio(options, ..) = &field.input {
                hits.labels(
                    buf,
                    control,
                    options.iter().map(String::as_str),
                    Action::Radio,
                );
            }
            if let Some(list) = field.options(t, control) {
                hits.options(list.area(area), field.list.unwrap_or(0));
                list.render(area, buf);
            }
            let below = block(at, region.height + 1, 3);
            if self.name == "FormPage" || self.name == "CodeEditor" {
                PageHeader::new(
                    t,
                    if self.name == "CodeEditor" {
                        "Edit configuration"
                    } else {
                        "Edit machine"
                    },
                )
                .render(block(area, 0, 2), buf);
                let actions = tui_kiso::FormActions::new(
                    t,
                    [
                        Button::new(t, "Cancel"),
                        Button::new(t, "Save").variant(ButtonVariant::Primary),
                    ],
                );
                actions.render(below, buf);
                hits.labels(buf, below, ["Cancel", "Save"], Action::Save);
            }
            if self.name == "Switch" || self.name == "Checkbox" {
                text(
                    buf,
                    0,
                    if field.checked() {
                        "Enabled"
                    } else {
                        "Disabled"
                    },
                );
            }
            return;
        }
        match self.name {
            "Split" | "PaneGrid" => {
                let region = block(area, 2, 8);
                let split = Split::horizontal([self.split, 100 - self.split]).active(i.min(1));
                let panes = split.areas(region);
                let labels = ["Files", "Preview", "History"];
                if active {
                    let pane = if self.name == "PaneGrid" {
                        self.order[i]
                    } else {
                        i
                    };
                    let card = Card::new(t).variant(CardVariant::Elevated);
                    card.render(region, buf);
                    card.title(buf, region, labels[pane], "Esc to return");
                    let entries = match pane {
                        0 => ["compose.yaml", "postgres.conf", "backup.sh"],
                        1 => ["services:", "  db:", "    image: postgres:18"],
                        _ => [
                            "12:45  Updated backup.sh",
                            "11:30  Saved configuration",
                            "10:00  Created service",
                        ],
                    };
                    for (n, line) in entries.into_iter().enumerate() {
                        put(
                            buf,
                            card.inner(region),
                            2 + n as u16,
                            Line::styled(line, t.text()),
                        );
                    }
                    hits.add(region, Action::Activate);
                    return;
                }
                if self.name == "PaneGrid" {
                    let mut grid = Grid::new(area);
                    let tracks = grid.tracks();
                    let first = ((u32::from(tracks) * u32::from(self.split) + 50) / 100)
                        .clamp(1, u32::from(tracks) - 1) as u16;
                    for (n, span) in [first, tracks - first, tracks].into_iter().enumerate() {
                        let cell = grid.cell(span, 6);
                        let card = Card::new(t).hover(i == n);
                        card.render(cell, buf);
                        card.title(
                            buf,
                            cell,
                            labels[self.order[n]],
                            if i == n { "Selected" } else { "" },
                        );
                        put(
                            buf,
                            card.inner(cell),
                            2,
                            Line::styled(format!("{span} tracks"), t.muted()),
                        );
                        hits.add(cell, Action::Choose(n));
                        if n == 0 {
                            hits.divider(area, cell.right(), cell.y, cell.height);
                        }
                    }
                } else {
                    wave_09::panes(t, buf, &split, region, &labels[..2]);
                    for (index, rect) in panes.iter().copied().enumerate() {
                        hits.add(rect, Action::Press(index));
                    }
                    hits.divider(region, panes[0].right(), region.y, region.height);
                }
            }
            "Detail" | "DetailPage" | "Tabs" | "Sidebar" | "BottomNav" | "ConsoleShell" => {
                Header::new(t, "pg-probe", "0.4.0")
                    .scope("pg-main")
                    .title("Machines")
                    .render(row(0), buf);
                let nav = if self.name == "BottomNav" {
                    area.height - 3
                } else {
                    2
                };
                let side = matches!(self.name, "ConsoleShell" | "Sidebar");
                let mut body = block(area, 5, area.height - 9);
                if side {
                    let bar = Sidebar::new(t)
                        .group("Machine", VIEWS.map(SideItem::new))
                        .current(Some(i))
                        .focused(focus);
                    let menu = Rect {
                        width: bar.width(),
                        ..block(area, 2, 12)
                    };
                    bar.render(menu, buf);
                    hits.labels(buf, menu, VIEWS, Action::Choose);
                    body = Rect::new(
                        menu.right() + 2,
                        area.y + 3,
                        area.width - menu.width - 2,
                        area.height - 5,
                    );
                } else {
                    Tabs::new(t, VIEWS, i)
                        .numbered(false)
                        .render(block(area, nav, 2), buf);
                    hits.labels(buf, row(nav), VIEWS, Action::Choose);
                }
                match i {
                    0 => KV::new(
                        t,
                        [
                            ("Machine", "pg-main-2"),
                            ("Region", "eu-west"),
                            ("State", "Failed"),
                        ],
                    )
                    .render(body, buf),
                    1 => Widget::render(LogView::new(t, &wave_05::log()), body, buf),
                    _ => {
                        KV::new(t, [("Backups", "Daily"), ("Plan", "shared-2x")]).render(body, buf)
                    }
                }
            }
            "LogView" => StatefulWidget::render(
                LogView::new(t, &wave_05::log()),
                block(area, 1, 8),
                buf,
                &mut self.log.borrow_mut(),
            ),
            "Pagination" => {
                Pagination::new(t, i, 9)
                    .summary(i * 10 + 1, (i * 10 + 10).min(87), 87)
                    .render(row(1), buf);
                let pages = Rect {
                    x: area.x + area.width / 2,
                    width: area.width - area.width / 2,
                    ..row(1)
                };
                hits.labels(
                    buf,
                    pages,
                    ["1", "2", "3", "4", "5", "6", "7", "8", "9"],
                    Action::Choose,
                );
                hits.labels(buf, pages, ["‹", "›"], |n| {
                    Action::Key(if n == 0 {
                        KeyCode::Left
                    } else {
                        KeyCode::Right
                    })
                });
                text(buf, 4, &format!("Page {} of 9", i + 1));
            }
            "Diagram" => {
                let diagram = wave_06::topology(t).selected(NODES[i]);
                diagram.render(block(area, 1, 10), buf);
                hits.labels(
                    buf,
                    area,
                    ["Client", "Pooler", "Primary", "Replica", "Archive"],
                    Action::Choose,
                );
                text(buf, 13, &format!("Selected node: {}", NODES[i]));
            }
            "Chart" => {
                let height = if active { area.height - 3 } else { 13 };
                let samples = wave(60, 55., 20., 0.);
                let value = samples[i];
                let plot = block(area, 0, height);
                let plot = Chart::new(t, "CPU by machine (%)")
                    .series([Series::new("pg-main-1", samples)])
                    .range(0., 100.)
                    .times(["18:00", "18:59"])
                    .inspect(i)
                    .draw_in(plot, buf);
                text(
                    buf,
                    height + 1,
                    &format!("18:{i:02}    pg-main-1    {value:.2}%"),
                );
                hits.add(plot, Action::Inspect);
            }
            "Steps" | "StepList" | "StepBar" => {
                let labels = ["Source", "Options", "Review", "Done"];
                let states = std::array::from_fn::<_, 4, _>(|n| {
                    if n < i {
                        StepState::Done
                    } else {
                        StepState::Pending
                    }
                });
                let mut steps = Steps::new(t).current(i);
                let mut list = StepList::new(t);
                for (n, label) in labels.iter().enumerate() {
                    steps = steps.step(label, states[n]);
                    list = list.step(label, if n == i { "Current step" } else { "" }, states[n]);
                }
                steps.render(block(area, 1, 3), buf);
                StepBar::new(t, states).render(row(5), buf);
                list.render(block(area, 7, 5), buf);
                hits.labels(buf, area, labels, Action::Choose);
            }
            "Button" | "IconButton" | "FormActions" => {
                let mut x = area.x + 1;
                for (n, label) in ["Discard", "Save"].into_iter().enumerate() {
                    let btn = if self.name == "IconButton" {
                        Button::icon(t, ["✕", "✓"][n], label)
                    } else {
                        Button::new(t, label)
                    };
                    let btn = btn.state(button_state(i == n && focus)).variant(if n == 1 {
                        ButtonVariant::Primary
                    } else {
                        ButtonVariant::Default
                    });
                    let at = Rect::new(x, area.y + 1, btn.width(), 3);
                    buf.draw(btn, at);
                    hits.add(at, Action::Press(n));
                    x = at.right() + 2;
                }
                buf.draw(
                    Button::new(t, "Unavailable").state(ButtonState::Disabled),
                    Rect::new(x, area.y + 1, 15, 3),
                );
            }
            "Disclosure" => {
                let disclosure = Disclosure::new(t, "Replication")
                    .state(DisclosureState::Focus)
                    .open(active);
                disclosure.render(area, buf);
                hits.add(row(0), Action::Activate);
                if active {
                    text(buf, 1, "  Replicas follow the primary.");
                }
            }
            "Alert" | "EmptyState" if active => {
                machine_page(t, area.width.into())
                    .view(t, &Scroll::default())
                    .render(area, buf);
            }
            "Alert" => {
                Alert::new(t, Tone::Danger, "Could not load machines")
                    .text("Check the connection and try again.")
                    .action(Button::new(t, "Retry").state(ButtonState::Focus))
                    .render(block(area, 0, 6), buf);
                hits.add(block(area, 0, 6), Action::Activate);
            }
            "EmptyState" => {
                EmptyState::new(t, "No matching machines")
                    .action(Button::new(t, "Clear filters").state(ButtonState::Focus))
                    .render(block(area, 0, 9), buf);
                hits.add(block(area, 0, 9), Action::Activate);
            }
            "Lifecycle" => {
                Lifecycle::new(t)
                    .status(if active {
                        StatusBadge::neutral(t, "Stopped")
                    } else {
                        StatusBadge::success(t, "Running")
                    })
                    .action(
                        Button::new(t, if active { "Start" } else { "Stop" })
                            .state(ButtonState::Focus),
                    )
                    .render(row(1), buf);
                hits.add(row(1), Action::Activate);
            }
            "Toast" => {
                if active {
                    text(buf, 1, "Notification dismissed.");
                } else {
                    Toast::new(t, "Backup saved.").render(row(1), buf);
                }
                hits.add(row(1), Action::Activate);
            }
            "Tooltip" => {
                let at = Rect::new(area.x + 1, area.y + 1, 11, 3);
                buf.draw(Button::new(t, "Restart").state(button_state(focus)), at);
                hits.add(at, Action::Activate);
                if active {
                    Popover::new(t, at)
                        .body("Restart the selected machine.")
                        .render(area, buf);
                }
            }
            "MediaPreview" => {
                let svg = include_str!("../../store/assets/shop-mark.svg");
                KV::new(
                    t,
                    [
                        ("File", "shop-mark.svg"),
                        ("Type", "image/svg+xml"),
                        ("Bytes", &svg.len().to_string()),
                    ],
                )
                .render(area, buf);
                Link::new(t, "Show local path")
                    .state(LinkState::Focus)
                    .render(row(5), buf);
                hits.add(row(5), Action::Activate);
                if active {
                    text(
                        buf,
                        7,
                        "crates/tui-kiso/examples/store/assets/shop-mark.svg",
                    );
                }
                #[cfg(feature = "graphics")]
                buf.asset(
                    Rect::new(area.x + 36, area.y, 20, 10).intersection(area),
                    svg,
                    t.tokens().foreground,
                );
            }
            "CodeBlock" => {
                CodeBlock::new(
                    t,
                    "pg_basebackup -h pg-main-1 -D /var/lib/postgresql/18/replica",
                )
                .wrap(active)
                .title("Backup")
                .render(Rect { width: 35, ..area }, buf);
                hits.add(block(area, 0, 6), Action::Activate);
            }
            "SiteSection" | "FeatureGrid" | "FeatureList" | "Slide" | "PresenterView"
            | "PerspectiveStack" => self.document(t, buf, area, hits),
            "Header" | "PageHeader" | "Card" | "Link" | "Breadcrumb" => {
                match self.name {
                    "Header" => Header::new(t, "pg-probe", "0.4.0")
                        .scope(if i == 0 { "pg-main" } else { "pg-replica" })
                        .render(row(0), buf),
                    "PageHeader" => PageHeader::new(t, "Machines")
                        .action(Button::new(t, "Details").state(ButtonState::Focus))
                        .render(block(area, 0, 3), buf),
                    "Card" => {
                        let at = block(area, 0, 4);
                        let card = Card::new(t).hover(focus);
                        card.render(at, buf);
                        card.title(buf, at, "pg-main-2", "Details");
                    }
                    "Breadcrumb" => Breadcrumb::new(
                        t,
                        ["Projects", "Machines", "pg-main-2"]
                            .into_iter()
                            .take(i + 1),
                    )
                    .render(row(0), buf),
                    _ => Link::new(t, "Machine details")
                        .state(LinkState::Focus)
                        .render(row(0), buf),
                }
                hits.add(block(area, 0, 4), Action::Activate);
                if active {
                    KV::new(t, [("Machine", "pg-main-2"), ("Region", "eu-west")])
                        .render(block(area, 5, 5), buf);
                }
            }
            _ => unreachable!("missing interactive sample"),
        }
    }

    fn list(&self, t: &Theme, buf: &mut ComponentFrame, area: Rect, hits: &mut Hits, focus: bool) {
        let rows = self.records();
        let current = rows.get(self.selected);
        if let Some(m) = current.filter(|_| self.expanded) {
            PageHeader::new(t, m.name)
                .breadcrumb(["Machines", m.name])
                .render(block(area, 0, 3), buf);
            KV::new(
                t,
                [("Region", m.region), ("CPU %", m.cpu), ("Memory", m.memory)],
            )
            .render(block(area, 3, 5), buf);
            Link::new(t, "Back to machines")
                .state(LinkState::Focus)
                .render(block(area, 9, 1), buf);
            hits.add(block(area, 9, 1), Action::Activate);
            return;
        }
        let search = Search {
            query: self.field.as_ref().map_or("", Field::value).into(),
            typing: focus,
        };
        if self.searchable() {
            buf.draw(
                FilterInput::new(t, &search).count(rows.len(), MACHINES.len()),
                Rect::new(area.x + 1, area.y, 43, 3),
            );
        }
        let values = rows.iter().map(|m| {
            [
                search.mark(t, Line::raw(m.name)),
                (m.state)(t).into(),
                search.mark(t, Line::raw(m.region)),
            ]
        });
        let table = Table::new(t, values, [15, 20, 12].map(Constraint::Length))
            .header(["Name", "State", "Region"])
            .empty(EmptyState::new(t, "No machines").text("Clear the filter to see all machines."));
        let at = block(area, 4, 10);
        StatefulWidget::render(
            table,
            at,
            buf,
            &mut TableState::new().with_selected(current.map(|_| self.selected)),
        );
        for n in 0..rows.len() {
            hits.add(block(at, n as u16 + 1, 1), Action::Press(n));
        }
    }
}

impl Demo {
    fn document(&self, t: &Theme, buf: &mut ComponentFrame, area: Rect, hits: &mut Hits) {
        let pages = [
            ("Connect", "Choose a server."),
            ("Inspect", "Find a slow query."),
            ("Trace", "Read the log."),
            ("Review", "Check the new latency."),
        ];
        let i = self.selected;
        if matches!(self.name, "Slide" | "PresenterView" | "PerspectiveStack") {
            let presenter = self.name == "PresenterView";
            let w = if presenter {
                area.width.min(96) * 3 / 5
            } else {
                area.width.min(56)
            };
            let h = (w * 9 / 32).min(area.height - if presenter { 3 } else { 2 });
            let slide = |buf: &mut ComponentFrame, at: Rect, index: usize| {
                let card = Card::new(t).variant(CardVariant::Elevated);
                card.render(at, buf);
                let inner = card.inner(at);
                let (title, description) = pages[index];
                put(buf, inner, 0, Line::styled("PG-PROBE", t.link()));
                put(
                    buf,
                    inner,
                    inner.height / 2 - 1,
                    Line::styled(title, t.strong()),
                );
                put(
                    buf,
                    inner,
                    inner.height / 2,
                    Line::styled(description, t.text()),
                );
                put(
                    buf,
                    inner,
                    inner.height - 1,
                    Line::styled(format!("0{} / 04", index + 1), t.muted()),
                );
            };
            let at = Rect::new(area.x, area.y, w, h);
            if self.name == "PerspectiveStack" {
                for n in (1..=2).rev() {
                    slide(
                        buf,
                        Rect::new(at.x + 4 * n, at.y + n, w, h).intersection(area),
                        (i + n as usize) % pages.len(),
                    );
                }
            }
            slide(buf, at, i);
            if presenter {
                let next = Rect::new(at.right() + 2, at.y, area.width - w - 2, h);
                if i + 1 < pages.len() {
                    slide(buf, next, i + 1);
                    hits.add(next, Action::Activate);
                } else {
                    put(buf, next, 1, Line::styled("End of deck", t.muted()));
                }
                put(buf, area, h + 1, Line::styled("Speaker notes", t.strong()));
                put(
                    buf,
                    area,
                    h + 2,
                    Line::styled(
                        [
                            "Explain connection options.",
                            "Compare the two query plans.",
                            "Highlight the timeout.",
                            "Repeat the query.",
                        ][i],
                        t.text(),
                    ),
                );
            }
            hits.add(at, Action::Activate);
            return;
        }
        Header::new(t, "pg-probe", "0.4.0")
            .title("Documentation")
            .render(block(area, 0, 1), buf);
        PageHeader::new(t, "Inspect a database")
            .description("Follow a query from the server to its log.")
            .render(block(area, 2, 3), buf);
        if self.name == "FeatureGrid" {
            for (n, (label, detail)) in pages[..3].iter().enumerate() {
                let width = area.width / 3;
                let at = Rect::new(area.x + n as u16 * width, area.y + 6, width, 5);
                let card = Card::new(t).size(Size::Sm);
                card.render(at, buf);
                card.title(buf, at, label, "");
                put(buf, card.inner(at), 1, Line::styled(*detail, t.muted()));
            }
        } else if self.name == "FeatureList" {
            for (n, (label, detail)) in pages.iter().enumerate() {
                put(
                    buf,
                    area,
                    6 + n as u16 * 2,
                    Line::from(vec![
                        Span::styled("━━ ", t.link()),
                        Span::styled(*label, t.strong()),
                        Span::styled(format!("  {detail}"), t.muted()),
                    ]),
                );
            }
        } else {
            CodeBlock::new(t, "$ pg-probe\nConnected to pg-main-1\n3 active queries")
                .title("Terminal")
                .render(block(area, 5, 7), buf);
        }
        let footer = area.height - 3;
        put(buf, area, footer, Line::styled("Momoi Labs", t.muted()));
        let link = Rect::new(area.right() - 18, area.y + footer, 18, 1);
        Link::new(t, "License")
            .state(LinkState::Focus)
            .render(link, buf);
        hits.add(link, Action::Activate);
        if self.expanded {
            put(buf, area, footer + 1, Line::styled("MIT license", t.text()));
        }
    }
}
