use std::borrow::Cow;
use std::io::{self, Write};
use std::sync::Arc;

use base64::{engine::general_purpose::STANDARD, Engine};
use flate2::{write::ZlibEncoder, Compression};
use ratatui::crossterm::{cursor, queue, terminal, SynchronizedUpdate};
use ratatui::layout::{Rect, Size};
use resvg::{tiny_skia, usvg};

mod components;
mod input;
mod probe;
mod sixel;
mod svg;

pub use input::TerminalInput;
pub use svg::{Shape, Svg, TextStyle};

pub struct Rasterizer {
    options: usvg::Options<'static>,
}

impl Default for Rasterizer {
    fn default() -> Self {
        let mut options = usvg::Options::default();
        let fonts = options.fontdb_mut();
        for bytes in [
            include_bytes!("fonts/inter-latin-400-normal.ttf").as_slice(),
            include_bytes!("fonts/inter-latin-500-normal.ttf"),
            include_bytes!("fonts/inter-latin-600-normal.ttf"),
            include_bytes!("fonts/jetbrains-mono-latin-400-normal.ttf"),
        ] {
            fonts.load_font_data(bytes.to_vec());
        }
        fonts.set_sans_serif_family("Inter");
        fonts.set_monospace_family("JetBrains Mono");
        Self { options }
    }
}

impl Rasterizer {
    fn render(&self, svg: &str, width: u32, height: u32) -> io::Result<tiny_skia::Pixmap> {
        if u64::from(width) * u64::from(height) > 16_777_216 {
            return Err(io::Error::other("graphics frame is too large"));
        }
        let mut image = tiny_skia::Pixmap::new(width, height)
            .ok_or_else(|| io::Error::other("invalid graphics frame size"))?;
        self.paint(svg, &mut image)?;
        Ok(image)
    }

    fn paint(&self, svg: &str, image: &mut tiny_skia::Pixmap) -> io::Result<()> {
        let tree = usvg::Tree::from_str(svg, &self.options).map_err(io::Error::other)?;
        let transform = tiny_skia::Transform::from_scale(
            image.width() as f32 / tree.size().width(),
            image.height() as f32 / tree.size().height(),
        );
        resvg::render(&tree, transform, &mut image.as_mut());
        Ok(())
    }

    pub fn png(&self, svg: &str, width: u32, height: u32) -> io::Result<Vec<u8>> {
        self.render(svg, width, height)?
            .encode_png()
            .map_err(io::Error::other)
    }
}

#[derive(Clone, Copy, Debug, Eq, PartialEq)]
enum Protocol {
    Kitty { compressed: bool },
    Sixel,
}

#[derive(Clone, Debug, PartialEq)]
pub struct Region {
    pub area: Rect,
    pub svg: String,
    pub overlay: Option<String>,
}

pub struct Graphics {
    protocol: Protocol,
    cell: [u16; 2],
    light_background: Option<bool>,
    enhanced_keys: bool,
    rasterizer: Rasterizer,
    frames: Vec<Frame>,
    pending_area: Option<Rect>,
    rendered_cell: [u16; 2],
}

fn cell_size(window: terminal::WindowSize) -> Option<[u16; 2]> {
    let width = window.width.checked_div(window.columns)?;
    let height = window.height.checked_div(window.rows)?;
    (width > 0 && height >= 6).then_some([width, height])
}

impl Graphics {
    fn from_probe(probe: probe::Probe) -> Option<Self> {
        let protocol = probe.protocol()?;
        let cell = probe
            .cell()
            .or_else(|| terminal::window_size().ok().and_then(cell_size))?;
        Some(Self {
            protocol,
            cell,
            light_background: probe.light(),
            enhanced_keys: probe.enhanced_keys(),
            rasterizer: Rasterizer::default(),
            frames: Vec::new(),
            pending_area: None,
            rendered_cell: cell,
        })
    }

    pub fn light_background(&self) -> Option<bool> {
        self.light_background
    }

    pub fn supports_keyboard_enhancement(&self) -> bool {
        self.enhanced_keys
    }

    pub fn cell_pixels(&self) -> [u16; 2] {
        terminal::window_size()
            .ok()
            .and_then(cell_size)
            .unwrap_or(self.cell)
    }

    pub fn present(&mut self, svg: &str, cells: Size, cell: [u16; 2]) -> io::Result<()> {
        self.present_regions(
            vec![Region {
                area: cells.into(),
                svg: svg.to_owned(),
                overlay: None,
            }],
            cell,
            || Ok(()),
        )
    }

    pub fn present_regions(
        &mut self,
        regions: Vec<Region>,
        cell: [u16; 2],
        draw_cells: impl FnOnce() -> io::Result<()>,
    ) -> io::Result<()> {
        self.present_to(&mut io::stdout().lock(), regions, cell, draw_cells)
    }

    fn present_to(
        &mut self,
        out: &mut impl Write,
        regions: Vec<Region>,
        cell: [u16; 2],
        draw_cells: impl FnOnce() -> io::Result<()>,
    ) -> io::Result<()> {
        for (index, region) in regions.iter().enumerate() {
            if regions[..index]
                .iter()
                .any(|other| other.area.intersects(region.area))
            {
                return Err(io::Error::new(
                    io::ErrorKind::InvalidInput,
                    "graphics regions overlap",
                ));
            }
        }
        let result = out
            .sync_update(|out| self.update(out, regions, cell, draw_cells))
            .and_then(|result| result);
        if result.is_err() {
            let _ = out.write_all(b"\x1b\\\x1b[?2026l");
            let _ = self.clear_to(out);
            let _ = out.flush();
        }
        result
    }

    fn update(
        &mut self,
        out: &mut impl Write,
        regions: Vec<Region>,
        cell: [u16; 2],
        draw_cells: impl FnOnce() -> io::Result<()>,
    ) -> io::Result<()> {
        let resized = self.rendered_cell != cell;
        let retired = |frame: &Frame| {
            resized
                || !regions
                    .iter()
                    .any(|region| region.area == frame.region.area)
        };
        for frame in self.frames.iter().filter(|frame| retired(frame)) {
            self.protocol.remove(out, frame.region.area)?;
        }
        self.frames.retain(|frame| !retired(frame));
        self.rendered_cell = cell;
        for region in &regions {
            if !self
                .frames
                .iter()
                .any(|frame| frame.region.area == region.area)
            {
                erase(out, region.area)?;
            }
        }
        draw_cells()?;
        let screen_rows = if self.protocol == Protocol::Sixel {
            terminal::size().ok().map(|(_, rows)| rows)
        } else {
            None
        };
        for region in regions {
            let area = region.area;
            let previous = self
                .frames
                .iter_mut()
                .find(|frame| frame.region.area == area);
            if previous
                .as_ref()
                .is_some_and(|frame| frame.region == region)
            {
                continue;
            }
            let width = u32::from(cell[0]) * u32::from(area.width);
            let height = u32::from(cell[1]) * u32::from(area.height);
            let base = match previous.as_ref() {
                Some(frame) if region.svg == frame.region.svg => frame.base.clone(),
                _ => Arc::new(self.rasterizer.render(&region.svg, width, height)?),
            };
            let mut image = base.clone();
            if let Some(overlay) = &region.overlay {
                self.rasterizer.paint(overlay, Arc::make_mut(&mut image))?;
            }
            let old = previous.as_ref().map(|f| f.image.as_ref());
            self.pending_area = previous.is_none().then_some(area);
            match self.protocol {
                Protocol::Kitty { compressed } => {
                    for tile in tiles(area) {
                        let bounds = pixel_bounds(area, tile, cell);
                        if old.is_some_and(|previous| unchanged(previous, &image, bounds)) {
                            continue;
                        }
                        let pixels = pixel_data(&image, bounds);
                        queue!(out, cursor::MoveTo(tile.x, tile.y))?;
                        kitty(out, &pixels, bounds, tile, compressed)?;
                    }
                }
                Protocol::Sixel => {
                    let at_bottom = screen_rows.is_some_and(|rows| area.bottom() >= rows);
                    sixel::draw(out, area, cell, &image, old, at_bottom)?;
                }
            }
            let frame = Frame {
                region,
                image,
                base,
            };
            if let Some(old) = previous {
                *old = frame;
            } else {
                self.frames.push(frame);
            }
            self.pending_area = None;
        }
        Ok(())
    }

    pub fn clear(&mut self) -> io::Result<()> {
        self.clear_to(&mut io::stdout().lock())
    }

    fn clear_to(&mut self, out: &mut impl Write) -> io::Result<()> {
        if let Some(area) = self.pending_area {
            self.protocol.remove(out, area)?;
        }
        for frame in &self.frames {
            self.protocol.remove(out, frame.region.area)?;
        }
        if self.pending_area.is_some() || !self.frames.is_empty() {
            out.flush()?;
            self.pending_area = None;
            self.frames.clear();
        }
        Ok(())
    }
}

impl Protocol {
    fn remove(self, out: &mut impl Write, area: Rect) -> io::Result<()> {
        match self {
            Self::Kitty { .. } => {
                for tile in tiles(area) {
                    write!(out, "\x1b_Ga=d,d=I,i={},q=2\x1b\\", image_id(tile))?;
                }
                Ok(())
            }
            Self::Sixel => erase(out, area),
        }
    }
}

struct Frame {
    region: Region,
    base: Arc<tiny_skia::Pixmap>,
    image: Arc<tiny_skia::Pixmap>,
}

fn erase(out: &mut impl Write, area: Rect) -> io::Result<()> {
    for y in area.top()..area.bottom() {
        queue!(out, cursor::MoveTo(area.x, y))?;
        write!(out, "\x1b[{}X", area.width)?;
    }
    Ok(())
}

fn tiles(area: Rect) -> impl Iterator<Item = Rect> {
    (area.y..area.bottom()).step_by(6).flat_map(move |y| {
        (area.x..area.right())
            .step_by(24)
            .map(move |x| Rect::new(x, y, (area.right() - x).min(24), (area.bottom() - y).min(6)))
    })
}

fn image_id(tile: Rect) -> u32 {
    let origin = (u32::from(tile.y) << 16) | u32::from(tile.x);
    std::process::id().wrapping_add(origin).max(1)
}

fn pixel_bounds(area: Rect, tile: Rect, [w, h]: [u16; 2]) -> tiny_skia::IntRect {
    tiny_skia::IntRect::from_xywh(
        i32::from(tile.x - area.x) * i32::from(w),
        i32::from(tile.y - area.y) * i32::from(h),
        u32::from(tile.width) * u32::from(w),
        u32::from(tile.height) * u32::from(h),
    )
    .unwrap()
}

fn pixel_rows(
    image: &tiny_skia::Pixmap,
    bounds: tiny_skia::IntRect,
) -> impl Iterator<Item = &[u8]> {
    let stride = image.width() as usize * 4;
    let left = bounds.x() as usize * 4;
    (bounds.y()..bounds.bottom()).map(move |y| {
        let start = y as usize * stride + left;
        &image.data()[start..start + bounds.width() as usize * 4]
    })
}

fn unchanged(
    previous: &tiny_skia::Pixmap,
    next: &tiny_skia::Pixmap,
    bounds: tiny_skia::IntRect,
) -> bool {
    pixel_rows(previous, bounds).eq(pixel_rows(next, bounds))
}

fn pixel_data(image: &tiny_skia::Pixmap, bounds: tiny_skia::IntRect) -> Cow<'_, [u8]> {
    let stride = bounds.width() as usize * 4;
    let len = bounds.height() as usize * stride;
    if bounds.width() == image.width() {
        let start = bounds.y() as usize * stride;
        return Cow::Borrowed(&image.data()[start..start + len]);
    }
    let mut data = Vec::with_capacity(len);
    for row in pixel_rows(image, bounds) {
        data.extend_from_slice(row);
    }
    Cow::Owned(data)
}

impl Drop for Graphics {
    fn drop(&mut self) {
        let _ = self.clear();
    }
}

fn kitty(
    out: &mut impl Write,
    pixels: &[u8],
    bounds: tiny_skia::IntRect,
    cells: Rect,
    compressed: bool,
) -> io::Result<()> {
    let encoded = if compressed {
        let mut encoder = ZlibEncoder::new(Vec::new(), Compression::fast());
        encoder.write_all(pixels)?;
        STANDARD.encode(encoder.finish()?)
    } else {
        STANDARD.encode(pixels)
    };
    let compression = if compressed { "o=z," } else { "" };
    write!(
        out,
        "\x1b7\x1b_Ga=T,f=32,{compression}s={},v={},i={},p=1,q=2,C=1,c={},r={},",
        bounds.width(),
        bounds.height(),
        image_id(cells),
        cells.width,
        cells.height,
    )?;
    let mut chunks = encoded.as_bytes().chunks(4096).peekable();
    while let Some(chunk) = chunks.next() {
        let more = chunks.peek().is_some();
        out.write_all(if more { b"m=1;" } else { b"m=0;" })?;
        out.write_all(chunk)?;
        out.write_all(if more {
            b"\x1b\\\x1b_G"
        } else {
            b"\x1b\\\x1b8"
        })?;
    }
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    struct PartialWrite {
        bytes: Vec<u8>,
        cutoff: Option<usize>,
        flushed: usize,
    }

    impl Write for PartialWrite {
        fn write(&mut self, bytes: &[u8]) -> io::Result<usize> {
            let len = match self.cutoff {
                Some(cutoff) if self.bytes.len() >= cutoff => {
                    self.cutoff = None;
                    return Err(io::Error::other("interrupted frame"));
                }
                Some(cutoff) => bytes.len().min(cutoff - self.bytes.len()),
                None => bytes.len(),
            };
            self.bytes.extend_from_slice(&bytes[..len]);
            Ok(len)
        }

        fn flush(&mut self) -> io::Result<()> {
            self.flushed = self.bytes.len();
            Ok(())
        }
    }

    #[test]
    fn a_partial_first_frame_is_cleared_on_error() {
        let cell = [9, 18];
        let area = Rect::new(5, 2, 25, 2);
        let region = || {
            let mut svg = Svg::new(25., 2.);
            svg.draw(Shape::Rect([0., 0., 25., 2.], [255; 3]));
            Region {
                area,
                svg: svg.finish(),
                overlay: None,
            }
        };
        for (reply, start) in [
            (&b"\x1b_Gi=31;OK"[..], "\x1b_Ga=T,"),
            (&b"\x1b[?62;4c"[..], "\x1bP0;1;0q"),
        ] {
            let mut probe = probe::Probe::default();
            probe.accept(reply);
            probe.accept(b"\x1b[6;18;9t");
            let mut graphics = Graphics::from_probe(probe).unwrap();
            let mut complete = Vec::new();
            graphics
                .present_to(&mut complete, vec![region()], cell, || Ok(()))
                .unwrap();
            graphics.clear_to(&mut complete).unwrap();
            let complete = std::str::from_utf8(&complete).unwrap();
            let (head, frame) = complete.rsplit_once(start).unwrap();
            let cutoff = head.len() + start.len() + frame.find("\x1b\\").unwrap() / 2;
            let mut out = PartialWrite {
                bytes: Vec::new(),
                cutoff: Some(cutoff),
                flushed: 0,
            };
            let error = graphics
                .present_to(&mut out, vec![region()], cell, || Ok(()))
                .unwrap_err();
            assert_eq!(error.to_string(), "interrupted frame");
            let mut cleanup = Vec::new();
            graphics.protocol.remove(&mut cleanup, area).unwrap();
            assert!(out.bytes[cutoff..].ends_with(&cleanup));
            assert!(graphics.frames.is_empty());
            assert!(graphics.pending_area.is_none());
        }
    }

    #[test]
    fn presentation_error_flushes_cleanup_with_no_frames() {
        let mut probe = probe::Probe::default();
        probe.accept(b"\x1b_Gi=31;OK");
        probe.accept(b"\x1b[6;18;9t");
        let mut graphics = Graphics::from_probe(probe).unwrap();
        let mut out = PartialWrite {
            bytes: Vec::new(),
            cutoff: None,
            flushed: 0,
        };
        let error = graphics
            .present_to(&mut out, vec![], [9, 18], || {
                Err(io::Error::other("draw failed"))
            })
            .unwrap_err();
        assert_eq!(error.to_string(), "draw failed");
        assert!(out.bytes.ends_with(b"\x1b\\\x1b[?2026l"));
        assert_eq!(out.flushed, out.bytes.len());
    }

    #[test]
    fn overlapping_kitty_regions_are_rejected_before_changing_placements() {
        let mut probe = probe::Probe::default();
        probe.accept(b"\x1b_Gi=31;OK");
        probe.accept(b"\x1b[6;18;9t");
        let mut graphics = Graphics::from_probe(probe).unwrap();
        let region = |width| Region {
            area: Rect::new(5, 2, width, 4),
            svg: Svg::new(20., 4.).finish(),
            overlay: None,
        };
        let cell = [9, 18];
        let mut out = Vec::new();
        graphics
            .present_to(&mut out, vec![region(20)], cell, || Ok(()))
            .unwrap();
        out.clear();
        let error = graphics
            .present_to(&mut out, vec![region(10), region(20)], cell, || panic!())
            .unwrap_err();
        assert_eq!(error.kind(), io::ErrorKind::InvalidInput);
        assert!(out.is_empty());
        assert_eq!(graphics.frames[0].region, region(20));
        graphics
            .present_to(&mut out, vec![region(20)], cell, || Ok(()))
            .unwrap();
        let output = std::str::from_utf8(&out).unwrap();
        assert!(!output.contains("\x1b_G"));
        graphics.clear_to(&mut out).unwrap();
    }

    #[test]
    fn updates_replace_only_changed_tiles_and_retire_old_placements() {
        let mut probe = probe::Probe::default();
        probe.accept(b"\x1b_Gi=31;OK");
        probe.accept(b"\x1b[6;18;9t");
        let mut graphics = Graphics::from_probe(probe).unwrap();
        let mut draw = |regions, cell| {
            let mut out = Vec::new();
            graphics.update(&mut out, regions, cell, || Ok(())).unwrap();
            String::from_utf8(out).unwrap()
        };
        let area = Rect::new(5, 2, 48, 6);
        let region = |area, mark: bool| {
            let mut svg = Svg::new(48., 6.);
            svg.draw(Shape::Rect([0., 0., 48., 6.], [255; 3]));
            let overlay = mark.then(|| {
                let mut layer = Svg::new(48., 6.);
                layer.draw(Shape::Rect([30., 2., 2., 2.], [0; 3]));
                layer.finish()
            });
            Region {
                area,
                svg: svg.finish(),
                overlay,
            }
        };
        let cell = [9, 18];
        let other = Rect::new(5, 10, 12, 2);
        let initial = draw(vec![region(area, false), region(other, false)], cell);
        assert_eq!(initial.matches("_Ga=T").count(), 3);
        let update = draw(vec![region(area, true)], cell);
        assert_eq!(update.matches("_Ga=T").count(), 1);
        assert!(update.contains(&format!("d=I,i={},", image_id(other))));
        assert!(update.contains("\x1b[3;30H"));
        assert!(draw(vec![region(area, true)], cell).is_empty());
        let resized = draw(vec![region(area, true)], [8, 16]);
        assert_eq!(resized.matches("d=I").count(), 2);
        assert_eq!(resized.matches("_Ga=T").count(), 2);
        assert_eq!(draw(vec![], cell).matches("d=I").count(), 2);
    }
}
