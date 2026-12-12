use std::{
    collections::VecDeque,
    io::{self, IsTerminal, Read, Write},
    os::unix::net::UnixStream,
    time::{Duration, Instant},
};

use ratatui::crossterm::{event::Event, terminal};
use rustix::{
    event::{poll, PollFd, PollFlags, Timespec},
    io::{read, Errno},
};
use signal_hook::{consts::SIGWINCH, low_level, SigId};

use crate::graphics::probe::{Probe, QUERY};

mod events;
mod stream;
use stream::Stream;

pub(super) struct Input {
    stdin: io::Stdin,
    resize: UnixStream,
    resize_signal: SigId,
    stream: Stream,
    events: VecDeque<Event>,
}

impl Input {
    pub(super) fn open() -> io::Result<Option<Self>> {
        let stdin = io::stdin();
        let term = std::env::var("TERM").unwrap_or_default();
        if !stdin.is_terminal()
            || !io::stdout().is_terminal()
            || term.is_empty()
            || term == "dumb"
            || term.starts_with("screen")
            || term.starts_with("tmux")
        {
            return Ok(None);
        }
        let (resize, sender) = UnixStream::pair()?;
        resize.set_nonblocking(true)?;
        Ok(Some(Self {
            stdin,
            resize,
            resize_signal: low_level::pipe::register(SIGWINCH, sender)?,
            stream: Stream::default(),
            events: VecDeque::new(),
        }))
    }

    pub(super) fn probe(&mut self) -> io::Result<Option<Probe>> {
        self.stream.begin_probe();
        {
            let mut out = io::stdout().lock();
            out.write_all(QUERY)?;
            out.flush()?;
        }
        let deadline = Instant::now() + Duration::from_millis(400);
        while let Some(remaining) = deadline.checked_duration_since(Instant::now()) {
            self.receive(Some(remaining))?;
            if self.stream.probe_finished() {
                break;
            }
        }
        Ok(self.stream.end_probe())
    }

    pub(super) fn poll(&mut self) -> io::Result<bool> {
        if self.events.is_empty() {
            self.receive(Some(Duration::ZERO))?;
        }
        Ok(!self.events.is_empty())
    }

    pub(super) fn read(&mut self) -> io::Result<Event> {
        loop {
            if let Some(event) = self.events.pop_front() {
                return Ok(event);
            }
            self.receive(None)?;
        }
    }

    fn receive(&mut self, timeout: Option<Duration>) -> io::Result<()> {
        let timeout = match (timeout, self.stream.key_wait()) {
            (Some(timeout), Some(key_wait)) => Some(timeout.min(key_wait)),
            (timeout, key_wait) => timeout.or(key_wait),
        }
        .map(|timeout| Timespec {
            tv_sec: timeout.as_secs() as _,
            tv_nsec: timeout.subsec_nanos().into(),
        });
        let mut fds = [
            PollFd::new(&self.stdin, PollFlags::IN),
            PollFd::new(&self.resize, PollFlags::IN),
        ];
        match poll(&mut fds, timeout.as_ref()) {
            Err(Errno::INTR) => return Ok(()),
            result => result?,
        };

        if fds[0]
            .revents()
            .intersects(PollFlags::IN | PollFlags::HUP | PollFlags::ERR)
        {
            let mut buffer = [0; 1024];
            let size = match read(&self.stdin, &mut buffer) {
                Err(Errno::INTR) => return Ok(()),
                result => result?,
            };
            if size == 0 {
                return Err(io::ErrorKind::UnexpectedEof.into());
            }
            self.stream.push(&buffer[..size]);
        } else {
            self.stream.flush_key();
        }
        self.events.extend(self.stream.events());

        if fds[1].revents().contains(PollFlags::IN) {
            let _ = (&self.resize).read(&mut [0; 1024]);
            let (cols, rows) = terminal::size()?;
            self.events.push_back(Event::Resize(cols, rows));
        }
        Ok(())
    }
}

impl Drop for Input {
    fn drop(&mut self) {
        low_level::unregister(self.resize_signal);
    }
}
