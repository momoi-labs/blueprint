use super::Flags;
use kiso_tokens::Rgb;
use ratatui::{buffer::Cell, layout::Rect, style::Color};

pub(crate) struct Layer {
    pub area: Rect,
    pub cells: Vec<Cell>,
    pub paint: Paint,
}

pub(crate) enum Paint {
    Button {
        label: String,
        fill: Option<Rgb>,
        ink: Rgb,
        surface: Rgb,
        focused: bool,
        loading: Option<u32>,
    },
    Check {
        checked: bool,
        mixed: bool,
        flags: Flags,
        surface: Rgb,
    },
    Switch {
        on: bool,
        track: Rgb,
        thumb: Rgb,
        surface: Rgb,
        focus: bool,
    },
    Field(Flags),
    Value(String),
    Asset(&'static str, Rgb),
    Plot {
        series: Vec<(Color, Vec<Option<f64>>)>,
        scale: (f64, f64),
        grid: bool,
        cursor: Option<f32>,
    },
    Meter {
        fraction: f64,
        ink: Rgb,
        surface: Rgb,
    },
}
