---
"@momoi-labs/kiso": minor
"kiso-tokens": minor
---

Add three neutrals and a solid chrome tone, and recalibrate red.

- `data-neutral` now takes `snes`, `polygon` and `tinted`. `tinted` derives ink, borders and dark surfaces from the hue of the current accent, so one neutral fits any accent. A neutral now overrides the surfaces of an accent that restates them. Without `data-neutral`, `data-accent="snes"`, `"nocturne"` and `"blueprint"` keep their own surfaces.
- `data-chrome-tone="solid"` paints the app shell sidebar, top bar and navigation drawer with the accent's 900 step in light and 950 in dark. Main keeps the page theme.
- The `red` ramp and accent roles move to a warm vermillion. Every step keeps red above green above blue, so light and dark surfaces no longer lean pink or salmon. The light accent surfaces and selection rotate toward clay, so accent paper reads sand, not pink. On accent paper, card and control borders inside main take the accent hue at their usual lightness. In light mode the `momoi-repeat` marks on accent paper are an opaque, darker tone of the paper hue, not a translucent accent that reads peach. Red now sets its own selected foreground, ring and link.
