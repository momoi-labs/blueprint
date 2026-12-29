# kiso-tokens

## 0.11.0

### Minor Changes

- d2c1543: Add the `noren` accent: warm cedar in light, deep steel-indigo in dark. It is
  designed for warm neutrals such as `snes`, and leaves the neutrals unchanged.
  Plain links stay underlined, as under `stone` and `steel`. `AccentSelector`
  lists it in `kiso-react` and `kiso-nsh`, `kiso-tokens` gains `NOREN_LIGHT` and
  `NOREN_DARK`, and the tui-kiso theme picker shows it. In dark,
  `noren` uses a crimson rose danger that passes AA on every neutral.

## 0.10.0

### Minor Changes

- 99384b9: Add the Aresta preset, inspired by the Aresta Omarchy themes and macOS System Settings:
  
  - `@momoi-labs/kiso`: new `aresta` accent and neutral tokens (white `#ffffff` window and `#f4f5f5` sidebar in light, `#1e1e1e` and `#292929` in dark, Apple system blue) and a `data-visual-style="aresta"` chrome with a floating rounded sidebar, solid active nav pill, frameless top bar, history buttons and grouped settings cards with inset dividers.
  - `@momoi-labs/kiso-react`: `AccentSelector` lists `aresta`, and `SettingsSection` takes a `note` footnote.
  - `@momoi-labs/kiso-nsh`: `aresta` accent, neutral and appearance preset, Aresta shell and settings chrome, `AppShell` `sidebarHeader` and `NavItem` `iconElement` slots, `SettingsSection` `note`, `createOmarchyThemeOverrides` / `applyOmarchyTheme` to derive AA-safe themes (including code and chart colors) from Omarchy `colors.toml` colors, and `hasOmarchyOverrides` / `withoutOmarchyOverrides` so choosing a preset clears only the Omarchy palette and keeps consumer `overrides.theme`.
  - `@momoi-labs/kiso` and `@momoi-labs/kiso-react`: new `Slider` (WAI-ARIA slider with arrows, PageUp/PageDown, Home/End, pointer drag, value readout with unit, and a pill thumb under the `aresta` visual style), `Stepper` (WAI-ARIA spinbutton with stacked chevron buttons that disable at the bounds), `stepRangeValue` for grid-aligned steps from an off-grid `max`, and `Kbd` / `KbdGroup` keycaps, with component contracts.
  - `@momoi-labs/kiso-nsh`: matching `Slider`, `Stepper`, `stepRangeValue`, `Kbd` and `KbdGroup`, `SettingsRow` `disabled` (dimmed to 0.4 and non-interactive), and `NavItem` `badgeTone` for semantic warning, danger, success, info, accent, or neutral count badges.

## 0.9.1

### Patch Changes

- 3ae5ff7: Refine accent colors for links and button labels in both themes. Add a stripe to selected table rows and let `.muted` text inherit the selected foreground. Keep the Switch track, thumb and focus ring visible in forced colors.

## 0.9.0

### Minor Changes

- 10223e1: Add three neutrals and a solid chrome tone, and recalibrate red.
  
  - `data-neutral` now takes `snes`, `polygon` and `tinted`. `tinted` derives ink, borders and dark surfaces from the hue of the current accent, so one neutral fits any accent. A neutral now overrides the surfaces of an accent that restates them. Without `data-neutral`, `data-accent="snes"`, `"nocturne"` and `"blueprint"` keep their own surfaces.
  - `data-chrome-tone="solid"` paints the app shell sidebar, top bar and navigation drawer with the accent's 900 step in light and 950 in dark. Main keeps the page theme.
  - The `red` ramp and accent roles move to a warm vermillion. Every step keeps red above green above blue, so light and dark surfaces no longer lean pink or salmon. The light accent surfaces and selection rotate toward clay, so accent paper reads sand, not pink. On accent paper, card and control borders inside main take the accent hue at their usual lightness. In light mode the `momoi-repeat` marks on accent paper are an opaque, darker tone of the paper hue, not a translucent accent that reads peach. Red now sets its own selected foreground, ring and link.

## 0.8.0

### Minor Changes

- c2a3fab: Add the `blueprint` accent: blue ink on a warm off-white sheet in light, pale ink on saturated navy in dark. It restates the neutral and status roles.
  
  Add four appearance attributes for every look: `data-technical-text="mono"`, `data-control-style="tactile"`, `data-progress-style="segmented"` and `data-panel-labels="numbered"`.
  
  Add `data-chart-palette="mono"` for the Blueprint look only. It draws every chart series in the foreground ink and tells series apart by line dash, square markers and, in a stacked chart, a hatch per band. `Chart` sets `data-variant` on its figure and `ChartTreatment` has a `mono` flag.
  
  Sheet clearance now makes neighboring marks meet at one point: `.page` stacks its blocks at the grid gap under `data-mark-clearance="sheet"`, and panels without a border under `data-frame-scope="outer"` no longer sit 1px off. A `TimeRangeControl` in live mode joins a following button inside a `.btn-group`.

## 0.7.0

### Minor Changes

- c39aee6: Alert gets `appearance="loud"`: a solid status fill with hazard tape and a filled icon, for blocking incidents. Alert also gets `tape`, `animated`, `pulse`, `placement="overlay"` (rendered in a portal on `document.body`, one at a time, "+N" for the rest), `onDismiss` with a rendered Dismiss button, `AlertDetails`, a disclosure, and `AlertLabel`, `AlertMessage` and `AlertMeta` for a caps label, a mono message and a caps mono meta line. An overlay Alert is opaque in every appearance. Inline code in a loud Alert or Toast keeps the loud foreground, with a faint border instead of the muted chip. Toast gets `appearance="loud"`, and `notify` takes `{ appearance, pulse }` as a fourth argument; a loud error Toast stays until dismissed. New tokens: `danger-solid`, `warning-solid`, `info-solid`, `success-solid` with their `-foreground` pairs, and `tape`.

## 0.6.0

### Minor Changes

- 60c29b7: Add the `pine` accent: a deep green ink and fill with a sage step, warmer and
  greener than `teal`. Neutrals stay unchanged. The `kiso-tokens` crate gains
  `PINE_LIGHT` and `PINE_DARK`, and the tui-kiso theme picker lists the accent.

## 0.5.0

### Minor Changes

- 1ea6579: Add the `snes` accent, four new background decks, a glass panel fill, and a floating header variant.
  
  The `snes` accent is the Super Nintendo theme: a purple ramp over warm beige neutrals in light mode and warm graphite neutrals in dark mode. Like `nocturne` it restates the neutral roles. The `kiso-tokens` crate gains the accent.
  
  Four background decks join the shell canvas and work under every accent: `checker`, `stripes`, and `rings` ink from border tones, and `glow` washes in the active accent ramp. A new `data-panel-fill="glass"` value fills panels at a lower translucency with a backdrop blur; logs keep their solid dark terminal.
  
  `Header` and `ApplicationShell` gain a `floating` variant: the bar detaches from the page edges with a margin, rounded corners, and a contact shadow, and stays pinned below the viewport top while content scrolls behind it.
  
  The `bevel` border style now paints light from above and a soft cast below instead of dark on both edges.
  
  Header gains Compact, Default, and Editorial sizes independent of its variant. The gallery exposes header size in the component example and Appearance settings.

## 0.4.0

### Minor Changes

- 580c85f: Add three accents: `plum`, `stone` (a warm gray in the paper's hue) and
  `steel` (a blue-gray). Under the gray accents, plain links are underlined at
  rest, because a gray link has about the color of muted text. The
  `kiso-tokens` crate gains the three accents, and the tui-kiso theme picker
  lists them.

### Patch Changes

- 7f1c5e2: Tune the existing accents. The tangerine ramp moves toward orange, so its
  tints no longer match terracotta. Nocturne gets its own muted indigo ramp,
  apart from violet. The dark `primary-hover` of violet, teal, cobalt and
  nocturne now keeps its text at 4.5:1.

## 0.3.0

### Minor Changes

- c15c54b: Add CodeBlock for read-only code, and syntax roles for highlighted code.
  
  - CodeBlock shows commands, values, configuration and line diffs in a panel, with an optional title, terminal mark and labelled Copy. Copy confirms with a Toast and falls back to a selection copy on plain HTTP.
  - `lineNumbers`, `added`, `removed`, `diff` and `collapse` add numbers, `+` and `−` markers with "Added line" and "Removed line" labels, and folded ranges.
  - `highlight` has CodeEditor's signature, so one highlighter paints examples and editors. Tokens may span lines.
  - Five syntax roles, `--color-code-comment`, `--color-code-keyword`, `--color-code-string`, `--color-code-constant` and `--color-code-name`, alias gated text roles. The AA gate checks them, and `.code-*` classes apply them. Data interfaces now allow highlighting with these roles only.

## 0.2.0

### Minor Changes

- 4bc8010: Add `success-on-dark`, so a terminal or log view can show success in the same
  dark-surface family as warning, danger and info. The terminal contract now
  picks the 256-color selected row by the accent's hue first, because the
  nearest color by distance turns gold into dark red.

## 0.1.1

### Patch Changes

- f38f222: Link the crate to kiso.momoi-labs.dev and the terminal interfaces contract.
