use super::Protocol;

#[derive(Debug, Default, PartialEq, Eq)]
pub(super) struct Probe {
    kitty: bool,
    compression: bool,
    sixel: bool,
    cell: Option<[u16; 2]>,
    light: Option<bool>,
    enhanced_keys: bool,
}

impl Probe {
    pub(super) fn protocol(&self) -> Option<Protocol> {
        if self.kitty {
            Some(Protocol::Kitty {
                compressed: self.compression,
            })
        } else {
            self.sixel.then_some(Protocol::Sixel)
        }
    }

    pub(super) fn cell(&self) -> Option<[u16; 2]> {
        self.cell
    }

    pub(super) fn light(&self) -> Option<bool> {
        self.light
    }

    pub(super) fn enhanced_keys(&self) -> bool {
        self.enhanced_keys
    }
}

#[cfg(unix)]
pub(super) const QUERY: &[u8] = concat!(
    "\x1b_Gi=31,s=1,v=1,a=q,t=d,f=24;AAAA\x1b\\",
    "\x1b_Gi=32,s=1,v=1,a=q,t=d,f=24,o=z;eJxjYGAAAAADAAE=\x1b\\",
    "\x1b[c\x1b[16t\x1b]11;?\x07\x1b[?u\x1b[5n",
)
.as_bytes();

#[cfg(any(unix, test))]
impl Probe {
    pub(super) fn accept(&mut self, reply: &[u8]) {
        let Ok(part) = std::str::from_utf8(reply) else {
            return;
        };
        let part = part.trim_start_matches('\x1b');
        let part = part.strip_suffix("\x1b\\").unwrap_or(part);
        if part == "_Gi=31;OK" {
            self.kitty = true;
        } else if part == "_Gi=32;OK" {
            self.compression = true;
        } else if let Some(attributes) = part
            .strip_prefix("[?")
            .and_then(|value| value.strip_suffix('c'))
        {
            self.sixel |= attributes.split(';').skip(1).any(|value| value == "4");
        } else if let Some(size) = part
            .strip_prefix("[6;")
            .and_then(|value| value.strip_suffix('t'))
        {
            if let Some(cell) = parse_cell(size) {
                self.cell = Some(cell);
            }
        } else if let Some(rgb) = part.strip_prefix("]11;rgb:") {
            self.light = light_background(rgb.trim_end_matches('\x07'));
        } else if let Some(flags) = part
            .strip_prefix("[?")
            .and_then(|value| value.strip_suffix('u'))
        {
            self.enhanced_keys |= flags.parse::<u8>().is_ok();
        }
    }
}

#[cfg(any(unix, test))]
fn parse_cell(size: &str) -> Option<[u16; 2]> {
    let (height, width) = size.split_once(';')?;
    let width = width.parse().ok()?;
    let height = height.parse().ok()?;
    (width > 0 && height >= 6).then_some([width, height])
}

#[cfg(any(unix, test))]
fn light_background(rgb: &str) -> Option<bool> {
    let mut channels = rgb.split('/').map(|text| {
        if !(1..=4).contains(&text.len()) {
            return None;
        }
        let value = u32::from_str_radix(text, 16).ok()?;
        let max = (1 << (4 * text.len())) - 1;
        Some(value * 255 / max)
    });
    let r = channels.next()??;
    let g = channels.next()??;
    let b = channels.next()??;
    Some(r * 299 + g * 587 + b * 114 >= 147_000)
}

#[cfg(test)]
mod tests {
    use super::*;

    fn parse(reply: &str) -> Probe {
        let mut probe = Probe::default();
        for part in reply.split('\x1b').skip(1) {
            probe.accept(part.as_bytes());
        }
        probe
    }

    #[test]
    fn verified_kitty_precedes_sixel_and_compression_requires_its_own_reply() {
        let response = parse("\x1b_Gi=31;OK\x1b\\\x1b_Gi=32;EINVAL\x1b\\\x1b[?64;4c\x1b[6;18;9t\x1b]11;rgb:eeee/eeee/dddd\x07\x1b[?0u\x1b[0n");
        assert_eq!(
            response.protocol(),
            Some(Protocol::Kitty { compressed: false })
        );
        assert_eq!(response.cell(), Some([9, 18]));
        assert_eq!(response.light(), Some(true));
        assert!(response.enhanced_keys());
    }

    #[test]
    fn a_plain_status_reply_never_enables_graphics() {
        assert_eq!(parse("\x1b[?62;44c\x1b[0n").protocol(), None);
        assert!(!parse("\x1b[?62;44c\x1b[0n").enhanced_keys());
        assert_eq!(
            parse("\x1b[?62;4;22c\x1b[0n").protocol(),
            Some(Protocol::Sixel)
        );
    }
}
