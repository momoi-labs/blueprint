use super::action::{Action, Panel, Plot};
use ratatui::layout::Rect;

pub const CELL: [f32; 2] = [8., 16.];

#[derive(Clone, Copy, Debug, Default)]
pub struct Area {
    pub x: f32,
    pub y: f32,
    pub w: f32,
    pub h: f32,
}

pub fn area(x: f32, y: f32, w: f32, h: f32) -> Area {
    Area { x, y, w, h }
}

impl Area {
    pub fn right(self) -> f32 {
        self.x + self.w
    }

    pub fn bottom(self) -> f32 {
        self.y + self.h
    }

    pub fn inset(self, gap: f32) -> Self {
        area(
            self.x + gap,
            self.y + gap,
            self.w - 2. * gap,
            self.h - 2. * gap,
        )
    }

    pub fn contains(self, [x, y]: [f32; 2]) -> bool {
        x >= self.x && x < self.right() && y >= self.y && y < self.bottom()
    }

    pub fn intersect(self, other: Self) -> Option<Self> {
        let x = self.x.max(other.x);
        let y = self.y.max(other.y);
        let w = self.right().min(other.right()) - x;
        let h = self.bottom().min(other.bottom()) - y;
        (w > 0. && h > 0.).then(|| area(x, y, w, h))
    }

    pub(super) fn cells(self) -> Rect {
        let [x, y, right, bottom] = [
            self.x / CELL[0],
            self.y / CELL[1],
            self.right() / CELL[0],
            self.bottom() / CELL[1],
        ]
        .map(|n| n.round() as u16);
        Rect::new(x, y, right.saturating_sub(x), bottom.saturating_sub(y))
    }

    #[cfg(feature = "graphics")]
    pub(super) fn units(self) -> [f32; 4] {
        [self.x, self.y, self.w, self.h]
    }
}

#[derive(Clone, Copy, Debug)]
pub struct Hit {
    pub area: Area,
    pub action: Action,
    pub scrolls: bool,
}

#[derive(Default)]
pub struct Layout {
    focusable: Vec<Hit>,
    targets: Vec<Hit>,
    plots: Vec<(Plot, Area, Area, usize)>,
    panes: Vec<(Panel, Area, Area)>,
    column_width: f32,
    pub top: f32,
    pub bottom: f32,
    max_scroll: f32,
    pub scroll_step: f32,
    pub narrow: bool,
    help_scroll: f32,
    overlay_clip: Option<Area>,
}

impl Layout {
    pub fn new(narrow: bool, scroll_step: f32, top: f32, bottom: f32) -> Self {
        Self {
            narrow,
            scroll_step,
            top,
            bottom,
            ..Self::default()
        }
    }

    pub fn measure_content(&mut self, end: f32, margin: f32, scroll: f32) {
        self.max_scroll = (end + margin + scroll - self.bottom).max(0.);
    }

    pub fn measure_overlay(&mut self, clip: Area, end: f32, scroll: f32) {
        self.overlay_clip = Some(clip);
        self.help_scroll = (end + scroll - clip.bottom()).max(0.);
    }

    pub fn scroll_limit(&self) -> f32 {
        self.max_scroll
    }

    pub fn overlay_limit(&self) -> f32 {
        self.help_scroll
    }

    pub fn overlay_bounds(&self) -> Option<Area> {
        self.overlay_clip
    }

    pub fn pane_track(&mut self, width: f32, gap: f32) -> f32 {
        self.column_width = (width + gap) / 12.;
        self.column_width
    }

    pub fn columns_dragged(&self, delta: f32) -> i8 {
        (delta / self.column_width.max(1.)).round() as i8
    }

    pub fn add_pane(&mut self, panel: Panel, bounds: Area, clip: Area) {
        if let Some(visible) = bounds.intersect(clip) {
            self.panes.push((panel, bounds, visible));
        }
    }

    pub fn pane_drop(&self, xy: [f32; 2]) -> Option<(Panel, bool, bool)> {
        let &(id, rect, _) = self
            .panes
            .iter()
            .find(|(_, _, visible)| visible.contains(xy))?;
        let own_row = xy[1] < rect.y + 10. || xy[1] > rect.bottom() - 10.;
        let after = if own_row {
            xy[1] > rect.y + rect.h / 2.
        } else {
            xy[0] > rect.x + rect.w / 2.
        };
        Some((id, after, own_row))
    }

    pub fn add_plot(&mut self, plot: Plot, graph: Area, hit: Area, clip: Area, samples: usize) {
        if let Some(visible) = hit.intersect(clip) {
            self.plots.push((plot, graph, visible, samples));
        }
    }

    pub fn focus_area(&self, action: Action) -> Option<Area> {
        self.focusable
            .iter()
            .find(|hit| hit.scrolls && hit.action == action)
            .map(|hit| hit.area)
    }

    pub fn scroll_anchor(&self) -> Option<(Action, f32)> {
        self.focusable
            .iter()
            .filter(|hit| hit.scrolls && hit.area.y >= self.top && hit.area.bottom() <= self.bottom)
            .min_by(|a, b| a.area.y.total_cmp(&b.area.y))
            .map(|hit| (hit.action, hit.area.y - self.top))
    }

    pub fn adjacent(&self, current: Option<Action>, reverse: bool) -> Option<Action> {
        let mut actions = Vec::new();
        for hit in &self.focusable {
            if !actions.contains(&hit.action) {
                actions.push(hit.action);
            }
        }
        if actions.is_empty() {
            return None;
        }
        let index = match (actions.iter().position(|a| Some(*a) == current), reverse) {
            (Some(i), false) => (i + 1) % actions.len(),
            (Some(i), true) => (i + actions.len() - 1) % actions.len(),
            (None, false) => 0,
            (None, true) => actions.len() - 1,
        };
        Some(actions[index])
    }

    pub fn reset_targets(&mut self) {
        self.focusable.clear();
        self.targets.clear();
        self.plots.clear();
        self.panes.clear();
    }

    pub fn add_hit(&mut self, hit: Hit, clip: Area, focusable: bool) {
        if focusable {
            self.focusable.push(hit);
        }
        if let Some(area) = hit.area.intersect(clip) {
            self.targets.push(Hit { area, ..hit });
        }
    }

    pub fn hit(&self, xy: [f32; 2]) -> Option<Action> {
        self.targets
            .iter()
            .rev()
            .find(|hit| hit.area.contains(xy))
            .map(|hit| hit.action)
    }

    pub fn plot(&self, xy: [f32; 2]) -> Option<(Plot, usize)> {
        self.plots
            .iter()
            .find_map(|&(plot, rect, visible, points)| {
                let index = (((xy[0] - rect.x) / rect.w).clamp(0., 1.)
                    * points.saturating_sub(1) as f32)
                    .round() as usize;
                visible.contains(xy).then_some((plot, index))
            })
    }
}
