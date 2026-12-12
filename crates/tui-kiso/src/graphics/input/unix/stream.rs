use std::time::{Duration, Instant};

use ratatui::crossterm::event::Event;
use termina::Parser;

use crate::graphics::probe::Probe;

const ESC: u8 = b'\x1b';
const PASTE_START: &[u8] = b"\x1b[200~";
const PASTE_END: &[u8] = b"\x1b[201~";
const STATUS: &[u8] = b"\x1b[0n";
const KITTY: &[u8] = b"\x1b_G";
const COLOR: &[u8] = b"\x1b]11;";
const PRIVATE_CSI: &[u8] = b"\x1b[?";
const CELL_SIZE: &[u8] = b"\x1b[6;";
const KEY_WAIT: Duration = Duration::from_millis(25);
const MAX_REPLY_BYTES: usize = 4096;

#[derive(Default)]
pub(super) struct Stream {
    parser: Parser,
    buffered: Vec<u8>,
    pasting: bool,
    pending_key: Option<Instant>,
    probe: Option<Probe>,
    finished: bool,
}

impl Stream {
    pub(super) fn begin_probe(&mut self) {
        self.probe = Some(Probe::default());
        self.finished = false;
    }

    pub(super) fn probe_finished(&self) -> bool {
        self.finished
    }

    pub(super) fn end_probe(&mut self) -> Option<Probe> {
        self.probe.take().filter(|_| self.finished)
    }

    pub(super) fn push(&mut self, bytes: &[u8]) {
        self.push_at(bytes, Instant::now());
    }

    fn push_at(&mut self, bytes: &[u8], now: Instant) {
        self.flush_key_at(now);
        self.buffered.extend_from_slice(bytes);
        let mut input = self.buffered.as_slice();
        while !input.is_empty() {
            if input[0] != ESC {
                let end = input
                    .iter()
                    .position(|&byte| byte == ESC)
                    .unwrap_or(input.len());
                self.parser.parse(&input[..end], true);
                input = &input[end..];
                continue;
            }

            let paste_marker = if self.pasting { PASTE_END } else { PASTE_START };
            if input.starts_with(paste_marker) {
                self.parser.parse(paste_marker, true);
                self.pasting = !self.pasting;
                input = &input[paste_marker.len()..];
                continue;
            }
            if paste_marker.starts_with(input) {
                break;
            }

            if !self.pasting {
                let escape_at_limit = input.get(MAX_REPLY_BYTES - 1) == Some(&ESC);
                let limit = MAX_REPLY_BYTES + usize::from(escape_at_limit);
                match reply(&input[..input.len().min(limit)]) {
                    Reply::Complete(size) => {
                        if let Some(probe) = self.probe.as_mut().filter(|_| !self.finished) {
                            let reply = &input[..size];
                            self.finished = reply == STATUS;
                            probe.accept(reply);
                        }
                        input = &input[size..];
                        continue;
                    }
                    Reply::Pending if input.len() >= MAX_REPLY_BYTES && !escape_at_limit => {
                        input = &input[MAX_REPLY_BYTES..];
                        continue;
                    }
                    Reply::Pending => break,
                    Reply::Other => {}
                }
                if matches!(input.get(1), Some(b']' | b'P')) {
                    let modifiers = if input[1] == b'P' { 4 } else { 3 };
                    let key = format!("\x1b[{};{modifiers}u", input[1]);
                    self.parser.parse(key.as_bytes(), true);
                    input = &input[2..];
                    continue;
                }
            }

            self.parser
                .parse(&input[..1], self.pasting || input.get(1) != Some(&ESC));
            input = &input[1..];
        }
        let used = self.buffered.len() - input.len();
        self.buffered.drain(..used);
        if self.pasting || self.buffered.is_empty() {
            self.pending_key = None;
        } else if used > 0 || self.pending_key.is_none() {
            self.pending_key = Some(now + KEY_WAIT);
        }
    }

    pub(super) fn key_wait(&self) -> Option<Duration> {
        self.pending_key
            .map(|deadline| deadline.saturating_duration_since(Instant::now()))
    }

    pub(super) fn flush_key(&mut self) {
        self.flush_key_at(Instant::now());
    }

    fn flush_key_at(&mut self, now: Instant) {
        if self.pending_key.is_some_and(|deadline| deadline <= now) {
            if self.buffered == [ESC] {
                self.parser.parse(&self.buffered, false);
            }
            self.buffered.clear();
            self.pending_key = None;
        }
    }

    pub(super) fn events(&mut self) -> impl Iterator<Item = Event> + '_ {
        std::iter::from_fn(|| self.parser.pop()).filter_map(super::events::convert)
    }
}

enum Reply {
    Complete(usize),
    Pending,
    Other,
}

fn reply(input: &[u8]) -> Reply {
    for prefix in [KITTY, COLOR, PRIVATE_CSI, CELL_SIZE, STATUS] {
        if input.starts_with(prefix) {
            if prefix == STATUS {
                return Reply::Complete(prefix.len());
            }
            let payload = &input[prefix.len()..];
            let end = match prefix {
                KITTY | COLOR => match string_end(payload, prefix == COLOR) {
                    Some(end) => end,
                    None => return Reply::Pending,
                },
                _ => match payload
                    .iter()
                    .position(|byte| !(0x20..=0x3f).contains(byte))
                {
                    Some(end) if payload[end] == ESC && prefix == PRIVATE_CSI => end,
                    Some(end) if prefix == PRIVATE_CSI || payload[end] == b't' => end + 1,
                    Some(_) => return Reply::Other,
                    None => return Reply::Pending,
                },
            };
            return Reply::Complete(prefix.len() + end);
        }
        if prefix.starts_with(input) {
            return Reply::Pending;
        }
    }
    Reply::Other
}

fn string_end(payload: &[u8], bell: bool) -> Option<usize> {
    let end = payload
        .iter()
        .position(|&byte| matches!(byte, ESC | b'\x03') || (bell && byte == b'\x07'))?;
    match payload[end] {
        ESC => match payload.get(end + 1) {
            Some(b'\\') => Some(end + 2),
            Some(_) => Some(end),
            None => None,
        },
        b'\x03' => Some(end),
        _ => Some(end + 1),
    }
}

#[cfg(test)]
mod tests {
    use ratatui::crossterm::event::{KeyCode, KeyEvent, KeyModifiers};

    use super::*;

    #[test]
    fn late_fragmented_replies_do_not_generate_shortcuts_or_drop_input() {
        let mut stream = Stream::default();
        stream.begin_probe();
        stream.push(b"p\x1b]11;rgb:eeee/");
        assert!(stream.end_probe().is_none());
        stream.push(b"eeee/dddd\x07\x1b_");
        stream.flush_key();
        stream.push(b"Gi=31;OK\x1b\\\x1b_Gi=32;EN");
        stream.push(b"OENT:read error\x1b\\\x1b[?62;4c\x1b[6;18;9t\x1b[?0u\x1b[0n");
        stream.push("手g\x1b[6;5~".as_bytes());
        assert_eq!(
            stream.events().collect::<Vec<_>>(),
            [
                Event::Key(KeyCode::Char('p').into()),
                Event::Key(KeyCode::Char('手').into()),
                Event::Key(KeyCode::Char('g').into()),
                Event::Key(KeyEvent::new(KeyCode::PageDown, KeyModifiers::CONTROL)),
            ]
        );
    }

    #[test]
    fn an_alt_key_can_be_followed_by_regular_text() {
        let mut stream = Stream::default();
        stream.push(b"\x1b]p\x1bPq");
        assert_eq!(
            stream.events().collect::<Vec<_>>(),
            [
                Event::Key(KeyEvent::new(KeyCode::Char(']'), KeyModifiers::ALT)),
                Event::Key(KeyCode::Char('p').into()),
                Event::Key(KeyEvent::new(
                    KeyCode::Char('P'),
                    KeyModifiers::ALT | KeyModifiers::SHIFT
                )),
                Event::Key(KeyCode::Char('q').into()),
            ]
        );
    }

    #[test]
    fn unterminated_replies_expire_and_release_input() {
        for prefix in [KITTY, COLOR] {
            let mut stream = Stream::default();
            let now = Instant::now();
            let deadline = now + KEY_WAIT;
            stream.push_at(prefix, now);
            assert_eq!(stream.pending_key, Some(deadline));
            stream.push_at(b"partial", deadline - Duration::from_millis(1));
            assert_eq!(stream.pending_key, Some(deadline));
            stream.flush_key_at(deadline);
            assert!(stream.buffered.is_empty());
            assert_eq!(stream.key_wait(), None);
            stream.push(b"g");
            assert_eq!(
                stream.events().next(),
                Some(Event::Key(KeyCode::Char('g').into()))
            );
        }
    }

    #[test]
    fn an_escape_at_the_reply_limit_starts_a_key_or_ends_the_reply() {
        for prefix in [KITTY, COLOR] {
            for (tail, key) in [
                (b"[A".as_slice(), KeyCode::Up),
                (b"\\g", KeyCode::Char('g')),
            ] {
                for split in [false, true] {
                    let mut stream = Stream::default();
                    let now = Instant::now();
                    let mut bytes = prefix.to_vec();
                    bytes.resize(MAX_REPLY_BYTES - 1, b'x');
                    bytes.push(ESC);
                    if split {
                        stream.push_at(&bytes, now);
                        assert!(stream.buffered.len() <= MAX_REPLY_BYTES);
                        stream.push_at(tail, now);
                    } else {
                        bytes.extend_from_slice(tail);
                        stream.push_at(&bytes, now);
                    }
                    assert!(stream.buffered.is_empty());
                    assert_eq!(
                        stream.events().collect::<Vec<_>>(),
                        [Event::Key(key.into())]
                    );
                }
            }
        }
    }

    #[test]
    fn unterminated_replies_stop_at_the_size_limit_or_ctrl_c() {
        let ctrl_c = Event::Key(KeyEvent::new(KeyCode::Char('c'), KeyModifiers::CONTROL));
        for prefix in [KITTY, COLOR] {
            let mut stream = Stream::default();
            stream.push(prefix);
            let mut bytes = vec![b'x'; MAX_REPLY_BYTES - prefix.len()];
            bytes.extend_from_slice(b"g\x03");
            stream.push(&bytes);
            assert!(stream.buffered.is_empty());
            assert_eq!(
                stream.events().collect::<Vec<_>>(),
                [Event::Key(KeyCode::Char('g').into()), ctrl_c.clone()]
            );
            stream.push(prefix);
            stream.push(b"partial\x03");
            assert_eq!(stream.key_wait(), None);
            let mut events = stream.events();
            assert_eq!(events.next().as_ref(), Some(&ctrl_c));
            assert_eq!(events.next(), None);
        }
    }

    #[test]
    fn successful_probe_keeps_keys_before_and_after_status_and_preserves_paste() {
        let mut stream = Stream::default();
        stream.begin_probe();
        stream.push(b"p\x1b_Gi=31;OK\x1b\\\x1b[6;18;9t\x1b]11;rgb:eeee/eeee/dddd\x1b\\\x1b[0nq");
        let probe = stream.end_probe().unwrap();
        assert_eq!(
            probe.protocol(),
            Some(crate::graphics::Protocol::Kitty { compressed: false })
        );
        assert_eq!(probe.cell(), Some([9, 18]));
        assert_eq!(probe.light(), Some(true));
        stream.push(b"\x1b[200~g\x1b_Gi=31;OK\x1b\\\x1b[20");
        stream.push(b"1~");
        assert_eq!(
            stream.events().collect::<Vec<_>>(),
            [
                Event::Key(KeyCode::Char('p').into()),
                Event::Key(KeyCode::Char('q').into()),
                Event::Paste("g\x1b_Gi=31;OK\x1b\\".into()),
            ]
        );
    }
}
