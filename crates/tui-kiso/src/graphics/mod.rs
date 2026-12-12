use std::io::{self, Write};

use base64::{engine::general_purpose::STANDARD, Engine};
use flate2::{write::ZlibEncoder, Compression};
use ratatui::crossterm::{cursor, queue, terminal, SynchronizedUpdate};
use ratatui::layout::Size;
use resvg::{tiny_skia, usvg};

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
        let tree = usvg::Tree::from_str(svg, &self.options).map_err(io::Error::other)?;
        let mut image = tiny_skia::Pixmap::new(width, height)
            .ok_or_else(|| io::Error::other("invalid graphics frame size"))?;
        let transform = tiny_skia::Transform::from_scale(
            width as f32 / tree.size().width(),
            height as f32 / tree.size().height(),
        );
        resvg::render(&tree, transform, &mut image.as_mut());
        Ok(image)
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

pub struct Graphics {
    protocol: Protocol,
    cell: [u16; 2],
    light_background: Option<bool>,
    enhanced_keys: bool,
    rasterizer: Rasterizer,
    visible: bool,
    sixel_tiles: Vec<(u16, Vec<u8>)>,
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
            visible: false,
            sixel_tiles: Vec::new(),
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
        let width = u32::from(cell[0]) * u32::from(cells.width);
        let height = u32::from(cell[1]) * u32::from(cells.height);
        let frame = self.rasterizer.render(svg, width, height)?;
        let mut out = io::stdout().lock();
        self.visible = true;
        out.sync_update(|out| match self.protocol {
            Protocol::Kitty { compressed } => kitty(out, &frame, cells, compressed),
            Protocol::Sixel => self.sixel(out, &frame, cells, u32::from(cell[1])),
        })??;
        out.flush()
    }

    fn sixel(
        &mut self,
        out: &mut impl Write,
        frame: &tiny_skia::Pixmap,
        cells: Size,
        cell_height: u32,
    ) -> io::Result<()> {
        if self.sixel_tiles.len() != usize::from(cells.height).div_ceil(12) {
            self.sixel_tiles.clear();
            queue!(out, terminal::Clear(terminal::ClearType::All))?;
        }
        for (index, row) in (0..cells.height).step_by(12).enumerate() {
            let top = u32::from(row) * cell_height;
            let rows = (cells.height - row).min(12);
            let mut height = u32::from(rows) * cell_height;
            if row + rows == cells.height {
                height -= height % 6;
            }
            let start = (top * frame.width() * 4) as usize;
            let end = start + (height * frame.width() * 4) as usize;
            let pixels = &frame.data()[start..end];
            if self
                .sixel_tiles
                .get(index)
                .is_some_and(|(columns, previous)| *columns == cells.width && previous == pixels)
            {
                continue;
            }
            queue!(out, cursor::MoveTo(0, row))?;
            out.write_all(
                sixel::encode(
                    pixels,
                    frame.width() as usize,
                    height as usize,
                    Size::new(cells.width, rows),
                )
                .as_bytes(),
            )?;
            let tile = (cells.width, pixels.to_vec());
            if let Some(previous) = self.sixel_tiles.get_mut(index) {
                *previous = tile;
            } else {
                self.sixel_tiles.push(tile);
            }
        }
        Ok(())
    }

    pub fn clear(&mut self) -> io::Result<()> {
        if self.visible {
            let mut out = io::stdout().lock();
            match self.protocol {
                Protocol::Kitty { .. } => {
                    write!(out, "\x1b_Ga=d,d=I,i={},q=2\x1b\\", std::process::id())?
                }
                Protocol::Sixel => queue!(out, terminal::Clear(terminal::ClearType::All))?,
            }
            self.visible = false;
            self.sixel_tiles.clear();
            out.flush()?;
        }
        Ok(())
    }
}

impl Drop for Graphics {
    fn drop(&mut self) {
        let _ = self.clear();
    }
}

fn kitty(
    out: &mut impl Write,
    frame: &tiny_skia::Pixmap,
    cells: Size,
    compressed: bool,
) -> io::Result<()> {
    let encoded = if compressed {
        let mut encoder = ZlibEncoder::new(Vec::new(), Compression::fast());
        encoder.write_all(frame.data())?;
        STANDARD.encode(encoder.finish()?)
    } else {
        STANDARD.encode(frame.data())
    };
    let compression = if compressed { "o=z," } else { "" };
    write!(
        out,
        "\x1b7\x1b[H\x1b_Ga=T,f=32,{compression}s={},v={},i={},p=1,q=2,C=1,c={},r={},",
        frame.width(),
        frame.height(),
        std::process::id(),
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
