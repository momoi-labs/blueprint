use ratatui::layout::Size;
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

pub(super) fn encode(pixels: &[u8], width: usize, height: usize, size: Size) -> String {
    let (colors, indices) = palette(pixels);
    let bottom = size.height - 1;
    let cols = size.width;
    let erase = if bottom > 0 {
        format!("\x1b[{bottom}B\x1b[{cols}X\x1b[{bottom}A")
    } else {
        format!("\x1b[{cols}X")
    };
    let mut data = format!("\x1b7{erase}\x1b[?8452s\x1b[?8452h\x1bP0;0;0q\"1;1;{width};{height}");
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
