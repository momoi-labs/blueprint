# @momoi-labs/kiso-nsh

## 0.3.0

### Minor Changes

- d2c1543: Add the `noren` accent: warm cedar in light, deep steel-indigo in dark. It is
  designed for warm neutrals such as `snes`, and leaves the neutrals unchanged.
  Plain links stay underlined, as under `stone` and `steel`. `AccentSelector`
  lists it in `kiso-react` and `kiso-nsh`, `kiso-tokens` gains `NOREN_LIGHT` and
  `NOREN_DARK`, and the tui-kiso theme picker shows it. In dark,
  `noren` uses a crimson rose danger that passes AA on every neutral.
- 938c7bb: Add five canvas backgrounds: `hatch` (fine diagonal hairlines), `masu`
  (interlocking timber fretwork), `koshi` (staggered lattice), `ajiro` (diagonal
  herringbone) and `weave` (basketweave). Set them with `data-background-style`,
  `data-diagram-background-style` or the `background` prop on `Diagram`. They use
  the border ink and follow Background strength.

### Patch Changes

- Updated dependencies [d2c1543]
- Updated dependencies [938c7bb]
  - @momoi-labs/kiso@1.24.0

## 0.2.1

### Patch Changes

- 619db52: Fix Aresta collapsed sidebar, card input and segmented control surfaces, full-width brand bar stripe on default shells, and solid chrome-tone divider contrast.
- Updated dependencies [619db52]
  - @momoi-labs/kiso@1.23.1

## 0.2.0

### Minor Changes

- 99384b9: Add the Aresta preset, inspired by the Aresta Omarchy themes and macOS System Settings:
  
  - `@momoi-labs/kiso`: new `aresta` accent and neutral tokens (white `#ffffff` window and `#f4f5f5` sidebar in light, `#1e1e1e` and `#292929` in dark, Apple system blue) and a `data-visual-style="aresta"` chrome with a floating rounded sidebar, solid active nav pill, frameless top bar, history buttons and grouped settings cards with inset dividers.
  - `@momoi-labs/kiso-react`: `AccentSelector` lists `aresta`, and `SettingsSection` takes a `note` footnote.
  - `@momoi-labs/kiso-nsh`: `aresta` accent, neutral and appearance preset, Aresta shell and settings chrome, `AppShell` `sidebarHeader` and `NavItem` `iconElement` slots, `SettingsSection` `note`, `createOmarchyThemeOverrides` / `applyOmarchyTheme` to derive AA-safe themes (including code and chart colors) from Omarchy `colors.toml` colors, and `hasOmarchyOverrides` / `withoutOmarchyOverrides` so choosing a preset clears only the Omarchy palette and keeps consumer `overrides.theme`.
  - `@momoi-labs/kiso` and `@momoi-labs/kiso-react`: new `Slider` (WAI-ARIA slider with arrows, PageUp/PageDown, Home/End, pointer drag, value readout with unit, and a pill thumb under the `aresta` visual style), `Stepper` (WAI-ARIA spinbutton with stacked chevron buttons that disable at the bounds), `stepRangeValue` for grid-aligned steps from an off-grid `max`, and `Kbd` / `KbdGroup` keycaps, with component contracts.
  - `@momoi-labs/kiso-nsh`: matching `Slider`, `Stepper`, `stepRangeValue`, `Kbd` and `KbdGroup`, `SettingsRow` `disabled` (dimmed to 0.4 and non-interactive), and `NavItem` `badgeTone` for semantic warning, danger, success, info, accent, or neutral count badges.

### Patch Changes

- dcb0c02: Commit `packages/kiso-nsh/LICENSE` and `packages/kiso-nsh/tokens/{theme,themes}.json` so `cargo publish` succeeds without `--allow-dirty` locally and in automated releases.
- Updated dependencies [99384b9]
- Updated dependencies [44a5192]
  - @momoi-labs/kiso@1.22.0
