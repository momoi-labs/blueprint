use ratatui::buffer::Buffer;
use ratatui::layout::Rect;
use ratatui::widgets::Widget;
use std::ops::{Deref, DerefMut};

#[cfg(feature = "graphics")]
mod paint;
#[cfg(feature = "graphics")]
pub(crate) use paint::{Layer, Paint};

#[derive(Clone, Copy, Debug, Default, PartialEq, Eq)]
pub(crate) struct Flags {
    pub focused: bool,
    pub disabled: bool,
    pub read_only: bool,
    pub invalid: bool,
    pub selection: bool,
}

pub struct ComponentFrame {
    cells: Buffer,
    #[cfg(feature = "graphics")]
    pub(crate) layers: Vec<Layer>,
}

impl ComponentFrame {
    pub fn new(width: u16, height: u16) -> Self {
        Self {
            cells: Buffer::empty(Rect::new(0, 0, width, height)),
            #[cfg(feature = "graphics")]
            layers: Vec::new(),
        }
    }

    pub fn into_buffer(self) -> Buffer {
        self.cells
    }

    pub fn draw(&mut self, component: impl Component, area: Rect) {
        component.compose(area, self);
    }

    pub(crate) fn render_clipped(&mut self, widget: impl Widget, area: Rect, clip: Rect) {
        let mut cells = Buffer::empty(clip);
        for at in clip.positions() {
            cells[at] = self[at].clone();
        }
        widget.render(area, &mut cells);
        for at in clip.positions() {
            self[at] = cells[at].clone();
        }
    }

    #[cfg(feature = "graphics")]
    pub(crate) fn layer(&mut self, area: Rect, paint: Paint) {
        if !area.is_empty() && area.intersection(self.area) == area {
            let cells = area.positions().map(|at| self[at].clone()).collect();
            self.layers.push(Layer { area, cells, paint });
        }
    }
}

impl Deref for ComponentFrame {
    type Target = Buffer;

    fn deref(&self) -> &Buffer {
        &self.cells
    }
}

impl DerefMut for ComponentFrame {
    fn deref_mut(&mut self) -> &mut Buffer {
        &mut self.cells
    }
}

impl Widget for &ComponentFrame {
    fn render(self, area: Rect, buf: &mut Buffer) {
        for point in area.intersection(buf.area).positions() {
            let x = point.x - area.x;
            let y = point.y - area.y;
            if x < self.area.width && y < self.area.height {
                let cell = &self[(self.area.x + x, self.area.y + y)];
                buf[point] = cell.clone();
            }
        }
    }
}

pub trait Component: Widget + Sized {
    fn compose(self, area: Rect, frame: &mut ComponentFrame) {
        self.render(area, frame);
    }
}

#[cfg(feature = "graphics")]
impl ComponentFrame {
    pub(crate) fn surface(&self, theme: &crate::Theme, x: u16, y: u16) -> kiso_tokens::Rgb {
        self.cell((x, y))
            .and_then(|cell| crate::theme::drawn_rgb(cell.bg))
            .unwrap_or_else(|| crate::surface::under(theme, self, x, y))
    }

    pub(crate) fn field(&mut self, area: Rect, flags: Flags) {
        self.layer(area, Paint::Field(flags));
    }
}
