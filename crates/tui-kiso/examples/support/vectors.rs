use super::*;
use flate2::{write::GzEncoder, Compression};
use std::io::{self, Write};

pub(super) struct Export(Vec<(String, GzEncoder<Vec<u8>>)>);

impl Export {
    pub fn new(themes: &[(usize, bool)]) -> Self {
        Self(
            themes
                .iter()
                .map(|&(a, light)| {
                    let mode = if light { "light" } else { "dark" };
                    let name = format!("{}-{mode}", ACCENTS[a].name);
                    (name, GzEncoder::new(Vec::new(), Compression::default()))
                })
                .collect(),
        )
    }

    pub fn add(
        &mut self,
        themes: &[(usize, bool)],
        id: &str,
        events: &[KeyEvent],
        size: (u16, u16),
        scroll: usize,
    ) {
        for ((_, encoder), &(a, light)) in self.0.iter_mut().zip(themes) {
            let mut keys = events.to_vec();
            let mut images = Vec::new();
            for _ in 0..=scroll {
                let theme = Theme::truecolor(ACCENTS[a].tokens(light));
                let (frame, theme) = compose_state(theme, a, light, &keys, size);
                images.push(json::string(&frame.svg(&theme, [9., 18.])));
                keys.push(KeyCode::Char('j').into());
            }
            writeln!(encoder, "[{},[{}]]", json::string(id), images.join(",")).unwrap();
        }
    }

    pub fn write(self, file: &Path) -> io::Result<()> {
        let dir = file.with_extension("vectors");
        std::fs::create_dir_all(&dir)?;
        for (name, encoder) in self.0 {
            std::fs::write(dir.join(format!("{name}.gz")), encoder.finish()?)?;
        }
        Ok(())
    }
}
