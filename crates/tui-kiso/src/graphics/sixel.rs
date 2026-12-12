use ratatui::crossterm::{cursor, queue};
use ratatui::layout::{Rect, Size};
use resvg::tiny_skia::Pixmap;
use std::io;
use std::{collections::HashMap, fmt::Write};

fn percent(v: u8) -> u8 {
    ((v as u16 * 100 + 127) / 255) as u8
}

fn palette(pixels: &[u8]) -> (Vec<[u8; 3]>, Vec<u8>) {
    let mut ids = HashMap::new();
    let mut entries = Vec::new();
    let mut prev = [0; 4];
    let mut index = 0;
    let mut indices = Vec::with_capacity(pixels.len() / 4);
    for pixel in pixels.as_chunks::<4>().0 {
        if *pixel != prev || indices.is_empty() {
            prev = *pixel;
            let color = [pixel[0], pixel[1], pixel[2]].map(percent);
            index = *ids.entry(color).or_insert_with(|| {
                let id = entries.len();
                entries.push((color, 0usize, id));
                id
            });
        }
        entries[index].1 += 1;
        indices.push(index);
    }
    entries.sort_unstable_by_key(|&(_, n, i)| (std::cmp::Reverse(n), i));
    let mut map = vec![0; entries.len()];
    let colors: Vec<_> = entries.iter().take(256).map(|e| e.0).collect();
    for (id, &([r, g, b], _, i)) in entries.iter().enumerate() {
        map[i] = if id < 256 {
            id as u8
        } else {
            colors
                .iter()
                .enumerate()
                .min_by_key(|(_, c)| {
                    [r.abs_diff(c[0]), g.abs_diff(c[1]), b.abs_diff(c[2])]
                        .map(|v| u32::from(v).pow(2))
                        .iter()
                        .sum::<u32>()
                })
                .unwrap()
                .0 as u8
        };
    }
    (colors, indices.into_iter().map(|i| map[i]).collect())
}

fn run(data: &mut String, bits: u8, len: usize) {
    let ch = char::from(bits + 63);
    if len > 3 {
        write!(data, "!{len}{ch}").unwrap()
    } else {
        data.extend(std::iter::repeat_n(ch, len))
    }
}

pub(super) fn draw(
    out: &mut impl io::Write,
    area: Rect,
    cell: [u16; 2],
    image: &Pixmap,
    previous: Option<&Pixmap>,
    at_bottom: bool,
) -> io::Result<()> {
    for y in (area.y..area.bottom()).step_by(12) {
        let mut tile = Rect::new(area.x, y, area.width, (area.bottom() - y).min(12));
        if let Some(old) = previous {
            let changed = |&x: &u16| {
                let part = Rect::new(x, y, (area.right() - x).min(8), tile.height);
                !super::unchanged(old, image, super::pixel_bounds(area, part, cell))
            };
            let mut columns = (area.x..area.right()).step_by(8).filter(changed);
            let Some(first) = columns.next() else {
                continue;
            };
            let last = columns.next_back().unwrap_or(first);
            tile.x = first;
            tile.width = last.saturating_add(8).min(area.right()) - first;
            if cell[1].is_multiple_of(6) {
                let changed = |&row: &u16| {
                    let part = Rect::new(tile.x, row, tile.width, 1);
                    !super::unchanged(old, image, super::pixel_bounds(area, part, cell))
                };
                let mut rows = (y..tile.bottom()).filter(changed);
                let Some(first) = rows.next() else { continue };
                tile.y = first;
                tile.height = rows.next_back().unwrap_or(first) - first + 1;
            }
        }
        let bounds = super::pixel_bounds(area, tile, cell);
        let pixels = super::pixel_data(image, bounds);
        let width = bounds.width() as usize;
        let mut height = bounds.height() as usize;
        if at_bottom && tile.bottom() == area.bottom() {
            height -= height % 6;
        }
        let data = &pixels[..width * height * 4];
        queue!(out, cursor::MoveTo(tile.x, tile.y))?;
        out.write_all(encode(data, width, height, tile.into()).as_bytes())?;
    }
    Ok(())
}

fn encode(pixels: &[u8], width: usize, height: usize, size: Size) -> String {
    let (colors, indices) = palette(pixels);
    let bottom = size.height - 1;
    let cols = size.width;
    let erase = if bottom > 0 {
        format!("\x1b[{bottom}B\x1b[{cols}X\x1b[{bottom}A")
    } else {
        format!("\x1b[{cols}X")
    };
    let mut data = format!("\x1b7{erase}\x1b[?8452s\x1b[?8452h\x1bP0;1;0q\"1;1;{width};{height}");
    for (id, [r, g, b]) in colors.iter().enumerate() {
        write!(data, "#{id};2;{r};{g};{b}").unwrap();
    }
    let mut masks = vec![vec![0; width]; colors.len()];
    let mut ends = vec![0; colors.len()];
    for (y, band) in indices.chunks(6 * width).enumerate() {
        if y != 0 {
            data.push('-')
        }
        for (row, line) in band.chunks(width).enumerate() {
            for (x, &pixel) in line.iter().enumerate() {
                let index = pixel as usize;
                masks[index][x] |= 1 << row;
                ends[index] = ends[index].max(x + 1);
            }
        }
        for (id, end) in ends.iter_mut().enumerate() {
            if *end == 0 {
                continue;
            }
            write!(data, "#{id}").unwrap();
            let mask = &mut masks[id][..*end];
            let mut start = 0;
            for x in 1..mask.len() {
                if mask[x] != mask[start] {
                    run(&mut data, mask[start], x - start);
                    start = x;
                }
            }
            run(&mut data, mask[start], mask.len() - start);
            data.push('$');
            mask.fill(0);
            *end = 0;
        }
    }
    data.push_str("\x1b\\\x1b[?8452r\x1b8");
    data
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn partial_updates_keep_the_final_band_away_from_the_screen_bottom() {
        let area = Rect::new(2, 3, 12, 7);
        let draw = |cell, at_bottom| {
            let [width, height] = cell;
            let mut image = Pixmap::new(u32::from(width) * 12, u32::from(height) * 7).unwrap();
            let previous = image.clone();
            let last_pixel = image.data_mut().last_chunk_mut::<4>().unwrap();
            *last_pixel = [0, 255, 0, 255];
            let mut out = Vec::new();
            super::draw(&mut out, area, cell, &image, Some(&previous), at_bottom).unwrap();
            String::from_utf8(out).unwrap()
        };

        let unaligned = draw([9, 17], false);
        assert!(unaligned.starts_with("\x1b[4;11H"));
        assert!(unaligned.contains("\"1;1;36;119#"));
        assert!(unaligned.contains("-#0!35^N$#1!35?O$\x1b\\"));

        let bottom = draw([9, 17], true);
        assert!(bottom.contains("\"1;1;36;114#"));
        assert!(!bottom.contains(";0;100;0"));

        let aligned = draw([9, 18], false);
        assert!(aligned.starts_with("\x1b[10;11H"));
        assert!(aligned.contains("\"1;1;36;18#"));
    }
}
