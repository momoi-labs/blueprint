use std::{io, time::Duration};

use ratatui::crossterm::event::{self, Event};

use super::Graphics;

pub struct TerminalInput {
    #[cfg(unix)]
    unix: Option<unix::Input>,
}

impl TerminalInput {
    pub fn new() -> io::Result<Self> {
        Ok(Self {
            #[cfg(unix)]
            unix: unix::Input::open()?,
        })
    }

    pub fn detect_graphics(&mut self) -> io::Result<Option<Graphics>> {
        #[cfg(unix)]
        let probe = match &mut self.unix {
            Some(input) => input.probe()?,
            None => None,
        };
        #[cfg(not(unix))]
        let probe = None;
        Ok(probe.and_then(Graphics::from_probe))
    }

    pub fn poll(&mut self) -> io::Result<bool> {
        #[cfg(unix)]
        if let Some(input) = &mut self.unix {
            return input.poll();
        }
        event::poll(Duration::ZERO)
    }

    pub fn read(&mut self) -> io::Result<Event> {
        #[cfg(unix)]
        if let Some(input) = &mut self.unix {
            return input.read();
        }
        event::read()
    }
}

#[cfg(unix)]
mod unix;
