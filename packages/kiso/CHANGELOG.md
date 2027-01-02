# @momoi-labs/kiso

## 1.25.0

### Minor Changes

- aeb1645: Add enter/exit motion for Dialog, AlertDialog, and Drawer overlays and stacked depth transitions for nested modal dialogs.
  
  - Track active modal dialog and drawer stack depth automatically across both JSX-nested and sibling modal trees.
  - Recede parent dialogs in depth (scale, upward header peek, subtle dimming, inert pointer events) when a nested Dialog or AlertDialog opens on top, without double-darkening the backdrop.
  - Add token-driven enter (`--motion-duration-normal`) and exit (`--motion-duration-fast`) transitions for overlays, dialogs, and drawers, disabled under `prefers-reduced-motion: reduce` while keeping the static stack hierarchy.

### Patch Changes

- 483b1fb: Add an optional `noValidate` prop to `FormPage` so forms that show their own `ValidationMessage` can turn off the browser's validation bubbles. Forms keep native validation when the prop is omitted.
- 609a13a: Every component contract now says when to use the component and when not to.

## 1.24.0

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

## 1.23.1

### Patch Changes

- 619db52: Fix Aresta collapsed sidebar, card input and segmented control surfaces, full-width brand bar stripe on default shells, and solid chrome-tone divider contrast.

## 1.23.0

### Minor Changes

- de69ac7: A settings screen fits inside a Dialog, and long Dialog content scrolls in the body:
  
  - `DialogBody` scrolls when the content does not fit. `DialogHeader` and `DialogFooter` keep their height, their edges show when content is hidden above or below, and a body with nothing to focus becomes a tab stop so the keyboard can scroll it. Drawer and an expanded `DashboardPanel` get the same cues and tab stop.
  - On a short screen the Dialog surface never scrolls. The body keeps a minimum height, and the header and then the footer scroll when they leave less than that.
  - New `SettingsDialogContent`: the one Dialog size for a settings screen. Its height does not follow the content, so a filter never resizes it. `SettingsFilterBar` fits its header, and section titles stay in view while their rows scroll.
  - `SettingsRow` takes `origin`, a line that says where the value comes from, with the new `SettingsOriginAction` text button for an action such as Restore.
  - A badge in `SettingsRow` with `data-active={false}` is hidden and keeps its space, so a row does not move when its state badge comes and goes.
  - `SettingsSection` takes `reserveMeta={false}` to leave out the empty `meta` line.
  - Rows directly in a `SettingsSection` with `framed={false}` are now flush with the section and divided by a hairline.

## 1.22.0

### Minor Changes

- 99384b9: Add the Aresta preset, inspired by the Aresta Omarchy themes and macOS System Settings:
  
  - `@momoi-labs/kiso`: new `aresta` accent and neutral tokens (white `#ffffff` window and `#f4f5f5` sidebar in light, `#1e1e1e` and `#292929` in dark, Apple system blue) and a `data-visual-style="aresta"` chrome with a floating rounded sidebar, solid active nav pill, frameless top bar, history buttons and grouped settings cards with inset dividers.
  - `@momoi-labs/kiso-react`: `AccentSelector` lists `aresta`, and `SettingsSection` takes a `note` footnote.
  - `@momoi-labs/kiso-nsh`: `aresta` accent, neutral and appearance preset, Aresta shell and settings chrome, `AppShell` `sidebarHeader` and `NavItem` `iconElement` slots, `SettingsSection` `note`, `createOmarchyThemeOverrides` / `applyOmarchyTheme` to derive AA-safe themes (including code and chart colors) from Omarchy `colors.toml` colors, and `hasOmarchyOverrides` / `withoutOmarchyOverrides` so choosing a preset clears only the Omarchy palette and keeps consumer `overrides.theme`.
  - `@momoi-labs/kiso` and `@momoi-labs/kiso-react`: new `Slider` (WAI-ARIA slider with arrows, PageUp/PageDown, Home/End, pointer drag, value readout with unit, and a pill thumb under the `aresta` visual style), `Stepper` (WAI-ARIA spinbutton with stacked chevron buttons that disable at the bounds), `stepRangeValue` for grid-aligned steps from an off-grid `max`, and `Kbd` / `KbdGroup` keycaps, with component contracts.
  - `@momoi-labs/kiso-nsh`: matching `Slider`, `Stepper`, `stepRangeValue`, `Kbd` and `KbdGroup`, `SettingsRow` `disabled` (dimmed to 0.4 and non-interactive), and `NavItem` `badgeTone` for semantic warning, danger, success, info, accent, or neutral count badges.
- 44a5192: Add official Native Shell (`nsh` 0.10.0) support to Kiso with full token and catalog parity:
  
  - `@momoi-labs/kiso`: generate `tokens/build/nsh/theme.json` and `tokens/build/nsh/themes.json` directly from `tokens/tokens.json` (74 semantic tokens, log surface tokens, syntax tokens, 15 accents, 4 neutrals including per-accent OKLCH `neutral.tinted`, `primary: "contrast"`, and `typeface: "dm-sans"`).
  - `kiso-nsh` (`nsh add kiso-nsh`, published to crates.io from `packages/kiso-nsh`): new TSX component library covering all 95 `@momoi-labs/kiso-react` component modules (`ImagePreview`, `AudioPreview`, `FileDropzone` whole-selection validation, `LogView` follow-tail, runtime theme composer `composeKisoTheme`/`applyKisoTheme`/`createThemeController`, bundled OFL `Inter` + `JetBrains Mono` / Linux Fontconfig-safe `Kiso Mono` fonts, single-SVG tinted Lucide icons, Kiso appearance axes, charts/diagrams, `CodeEditor`, `MarkdownEditor`, `OutputPanel`, `TestRunner`, `ConsoleShell`/`AppShell`, `ListPage`/`DetailPage`/`FormPage`, `PresenterView`/`Slide`, and `DockWorkspace`).
  - `@momoi-labs/kiso-check`: auto-detect NSH apps (`nsh.json`) and validate `kiso-nsh` dependencies (`nsh.lock`, `nsh.json`, or workspace `node_modules`), theme hygiene (`N2`), semantic token discipline (`N3`), local primitive duplication (`N4`), and `nsh/desktop` platform guards (`N5`).

## 1.21.0

### Minor Changes

- a8287cb: Add MarkdownEditor: a FormField control for short Markdown with a format toolbar, `{` variable completion, a Variable menu, a line counter and a live preview that the product renders. Kiso ships no Markdown parser.
  
  The toolbar has seven features by default: bold, italic, code, code block (`Ctrl/Cmd+Shift+E`), bullet list (`Ctrl/Cmd+Shift+8`), numbered list (`Ctrl/Cmd+Shift+7`) and link. The new `codeBlock`, `bulletList` and `orderedList` labels default to "Code block", "Bullet list" and "Numbered list". Pass `features={["bold", "italic", "code", "link"]}` for inline-only text.
- fa25663: Add Settings: `SettingsLayout` with split, sidebar and table variants, `SettingsSplit`, `SettingsSection`, `SettingsGroup`, `SettingsRow` with `whenInactive` disable or hide, `SettingsRowActions`, `SettingsSwitchLabel`, `SettingsFilterBar`, `SettingsTableSection` and `SettingsTableRow`. Layouts respond to container width.

## 1.20.0

### Minor Changes

- 5e6716c: Add `OutputPanel`, `OutputMessages`, `ErrorDetail`, `ResultGrid` and `TestRunner` for code-execution output and unit-test results, and add `errorLine` and `activeLine` marks to `CodeEditor`.

## 1.19.0

### Minor Changes

- c88263d: Add a screentone canvas and smooth the inner edges of Manga frames.
  Manga frames now draw focus lines around empty states, speech bubble tails
  on info alerts and diagonal dividers. Wrap a chapter badge in `.badge-burst`
  to draw a burst behind it.

### Patch Changes

- c0cf16c: In Drawing sheet mode, mark exposed corners even when rows or columns end
  early. Draw each shared gutter tick once and keep ticks the same size and
  weight at fractional display scales.
- e19f251: Replace 1px CSS grid row tracks in `PaneGrid` masonry flow with compressed-coordinate `grid-template-rows` tracks behind `data-masonry="tracks"` (keeping `1px` grid fallback compatibility) and non-inheriting `@property` custom properties (`--masonry-r`, `--masonry-e`, `--masonry-c`), honor `[hidden]` on `.pane-grid`, track `--pane-grid-width` only in horizontal scroll mode, synchronously re-measure masonry on prop-driven pane resizes, and observe border-box pane sizes, resolved CSS `column-gap` (including direct and percentage overrides), and direct child mutations accurately.
- 3ae5ff7: Refine accent colors for links and button labels in both themes. Add a stripe to selected table rows and let `.muted` text inherit the selected foreground. Keep the Switch track, thumb and focus ring visible in forced colors.

## 1.18.1

### Patch Changes

- 13fca3d: Keep Large curved brackets whole on 1x displays. With a 1px line, the bend of
  the curve faded to half tone and the mark looked broken into pieces. On 1x
  displays curved brackets now draw a 1.25px line. Denser displays keep
  the 1px line.
- 687bc16: FormActions at the end of a padded CardContent or detail tab panel now reaches
  the panel's side and bottom edges and takes its bottom corners, like
  CardFooter. Before, it floated inside the panel padding with square corners.
  It works with the Form as the panel's last child or inside one vertical
  wrapper (`stack` or a plain `div`), and a sticky bar keeps the edge while the
  panel scrolls. Actions with content after them keep the padding. In a detail
  tab panel, a short wrapped form fills the panel height, so its actions rest on
  the bottom edge.
  
  Neutral FormActions now uses the CardFooter band color, `--color-muted`, in
  place of the card color.
- c62c28c: Fix corner mark shapes under Drawing sheet clearance. Ticks join their two
  arms where the frame's edge lines cross, so they read as a corner instead of
  two loose lines. Curved brackets keep their shape and move out to the grid
  gap center like brackets do. Diagonal ticks start where the gap center lines
  cross and point at their own panel, so four panels form one X and no mark
  reaches into a neighbour. Mark sizes share one scale: every style draws a
  2px, 4px, or 8px arm, and the gap to the corner stays 2px at every size, so
  a larger mark grows in length without moving away from the corner. Every
  style draws the same 1px line at every size. Small diagonal ticks no longer
  look thin, and Large or rounded curved brackets no longer look thick. Legacy
  dots keep their earlier size and place.
- 9cb0b3d: Original ticks under Drawing sheet now mark only the outer edge of a panel
  group. Each group corner gets one corner tick, and each gutter gets one short
  tick where it meets the outer edge. Crossings inside the group stay clear, so
  the grid no longer shows T and + marks between panels. `AppShellMain` measures
  the groups and treats a `data-frame="none"` block as one panel, so an
  unframed table under a heading gets one tick above the heading and none at the
  table top. A heading between two grids starts a new group, so each grid keeps
  its own corners. Other mark styles do not change, and panels outside `AppShellMain`
  keep their four corner ticks.
- 70815db: Clarify how to fit segmented radio groups on narrow phones.

## 1.18.0

### Minor Changes

- 9a31ffc: Keep Kiso motion on the compositor. The Tabs underline, Segmented and
  ThemeSelector chip, Sidebar rail, and navigation row marker now move at once
  instead of animating `inset`, which forced a layout on every frame. The
  running StepList pulse animates `scale` and `opacity` on a pseudo-element
  instead of `box-shadow`. A slide body enters on `--motion-duration-fast`, and
  the heading no longer animates, so a slide change starts one animation. Button
  color transitions run only on hover, so a theme change or a dialog does not
  start one per button. The patterned app-shell canvas contains its layout and
  paint.

## 1.17.0

### Minor Changes

- f127529: Add `data-brand-stripe="accent|none"` to turn off the primary stripe under the sidebar brand header. With `none`, a full-row brand bar in an inset frame shares one 1px border line with the topbar, so both bottoms still line up.
- 10223e1: Add three neutrals and a solid chrome tone, and recalibrate red.
  
  - `data-neutral` now takes `snes`, `polygon` and `tinted`. `tinted` derives ink, borders and dark surfaces from the hue of the current accent, so one neutral fits any accent. A neutral now overrides the surfaces of an accent that restates them. Without `data-neutral`, `data-accent="snes"`, `"nocturne"` and `"blueprint"` keep their own surfaces.
  - `data-chrome-tone="solid"` paints the app shell sidebar, top bar and navigation drawer with the accent's 900 step in light and 950 in dark. Main keeps the page theme.
  - The `red` ramp and accent roles move to a warm vermillion. Every step keeps red above green above blue, so light and dark surfaces no longer lean pink or salmon. The light accent surfaces and selection rotate toward clay, so accent paper reads sand, not pink. On accent paper, card and control borders inside main take the accent hue at their usual lightness. In light mode the `momoi-repeat` marks on accent paper are an opaque, darker tone of the paper hue, not a translucent accent that reads peach. Red now sets its own selected foreground, ring and link.
- 32b712d: Add slide and presenter primitives for decks, ready for projectors and print.
  
  - `.slide` draws a 1920 by 1080 canvas that scales as one picture across fifteen `data-layout` values: `title`, `section`, `statement`, `bullets`, `code`, `terminal`, `split`, `cards`, `steps`, `stats`, `lab`, `recap`, `image`, `media` and `gallery` (with `data-image-fit="contain"`, `data-side="right"` and `data-caption="off"`).
  - Items with `data-step` reveal in CSS as `data-step-current` rises, and `.code-block-line[data-highlight]` marks active lines with a link band, bar and line number while muting inactive lines at 4.5:1 or higher. `data-step-current="all"` and print show every step, and each slide prints on its own 16:9 landscape page with colors preserved.
  - New `--slide-*` tokens (`--slide-display-size` through `--slide-padding-inline`, `--slide-surface`, `--slide-panel`, `--slide-recessed`) size and paint the canvas with a 28px body floor, and `--syntax-*` tokens provide paired light and dark palettes for syntect scopes, gated at 4.5:1 across all accents and neutrals (with light `string`, `number` and `function` 10% darker than `pine-700`, `tangerine-700` and `cobalt-700`).
  - `.presenter-view` lays out the speaker's screen and stacks cleanly below 640px. `@momoi-labs/kiso-react` exports `Slide` and `PresenterView`.
- 28099bc: Add `thumb="flush"` to `RadioGroup variant="segmented"` (`data-thumb="flush"`
  in HTML). The track drops its padding, and the checked segment fills to the
  track border with the track's outer corners. Hover on an unchecked segment
  shows `--color-accent-surface-hover`. The inset thumb stays the default.
- 2709e40: Draw `RadioGroup variant="segmented"` as a multi-state toggle: one track with
  the control corners, a filled primary thumb under the checked option that
  slides on change, plain labels for the other options, and no radio dots. The
  thumb corners follow the track's curve, inset by the track padding. Manga and
  Brush keep their contour.

### Patch Changes

- e6c9941: Keep `.splitter` at 1px of layout width on every pointer with a 12px invisible grab area (44px on coarse pointers), highlight on drag and only where hover is supported, and pad adjacent `.pane` divider edges to `--pane-clearance` (22px) on touch so controls never sit under the grab area.

## 1.16.0

### Minor Changes

- dca4afc: An overlay Alert takes a `side`: `top` (the default, as before), `middle` or `bottom`. A middle overlay is a bar centered over the content with no scrim, and a bottom overlay keeps the same inset as the top one. A loud overlay stays a full-width band at each side.

### Patch Changes

- f15d3d5: Restore `data-brand-bar="full"` on inset shells so the full-row brand fill covers from the top of the sidebar header (`inset-block: 0`) across the entire top edge, while keeping the `data-border-style="none"` 1px frame-top offset fix.
- 3f4f530: Keep `.app-shell::before` pinned to the viewport height with sticky positioning so canvas backgrounds (`glow`, `enso`, `momoi`, and repeating patterns) remain visible at narrow widths (`< 1024px`) and on tall scrolling pages across default and inset shells without inflating or leaking out of nested `.app-shell[data-background-canvas]` previews.
- f0cb8b6: Keep the sidebar header's block size on collapse when the brand has a fluid width, such as `<img style="width: 100%">`. The hidden `.sidebar-expanded-content` in the header now keeps its expanded inline size instead of `inline-size: 0`, so a brand sized by its container keeps its height and navigation icons stay in place.
- 1d61827: Keep sidebar navigation icons and brand marks in the same position when collapsing and expanding the sidebar across default and inset shells, solid and patterned backgrounds, and separate and full brand bars. Group headings and expanded header/action slots above navigation now preserve their vertical space when collapsed instead of shifting icons upward, focus recovery handles visibility-hidden expanded controls, and inset sidebars keep a fixed start edge in both states.

## 1.15.0

### Minor Changes

- c2a3fab: Add the `blueprint` accent: blue ink on a warm off-white sheet in light, pale ink on saturated navy in dark. It restates the neutral and status roles.
  
  Add four appearance attributes for every look: `data-technical-text="mono"`, `data-control-style="tactile"`, `data-progress-style="segmented"` and `data-panel-labels="numbered"`.
  
  Add `data-chart-palette="mono"` for the Blueprint look only. It draws every chart series in the foreground ink and tells series apart by line dash, square markers and, in a stacked chart, a hatch per band. `Chart` sets `data-variant` on its figure and `ChartTreatment` has a `mono` flag.
  
  Sheet clearance now makes neighboring marks meet at one point: `.page` stacks its blocks at the grid gap under `data-mark-clearance="sheet"`, and panels without a border under `data-frame-scope="outer"` no longer sit 1px off. A `TimeRangeControl` in live mode joins a following button inside a `.btn-group`.
- 9198d29: A diagram no longer repeats a page background that belongs to one shell. Under `momoi`, `momoi-repeat`, `enso` and `rings` it paints the dot grid. `data-diagram-background-style` and `data-diagram-background-strength` on `<html>` set the background of every diagram on the page.
- 7274f68: `GridPane` and `DashboardPanel` take `frame="none"`. The pane draws no Card, so a pane that holds one `TableFrame` shows one frame under its title and actions. The reader moves and resizes it like any other pane. CSS consumers set `data-frame="none"` on `.grid-pane`.
- 4635dd5: Add `data-shell-right="fill"`, which takes the inset frame to the right edge of the page, and `data-shadow-scope` (`outer`, `first`, `all`), which sets how deep panels cast a shadow.

### Patch Changes

- 3237c33: `AccentSelector` marks only the selected pill. `data-accent` moved from the pill to its dot, so a pill no longer takes the surface of its own accent, which made Nocturne and SNES look selected. The `snes` pill reads "SNES".
- d77a3c1: With `data-brand-bar="full"` on an inset shell, the brand fill now starts at
  the top edge of the main panel, so the brand cell and the top bar line up.
  Before, on a patterned canvas, the fill began at the top of the sidebar and
  showed as a strip above the top bar. With `data-border-style="none"`, the
  shell also kept a 1px offset for a border that the main panel no longer draws.
- 58176ca: A floating header with a large Manga frame on the outer shell only no longer widens the page by 2 px.
- ce00e04: A `PageHeader` with actions keeps its full height in a `.page` that scrolls. The 32px floor sat on the header row, which replaced its content minimum, so a page taller than its shell shrank the row to 32px and the title and description ran under the next block. The floor now sits on the title block.
- ff775de: Corner marks and the hard shadow of the outer application frame stay inside the outer gutter. With a compact gutter, large marks or sheet clearance they reached past the page edge and made the page scroll sideways.
- 3e10846: Sheet clearance (`data-mark-clearance="sheet"`) draws corner marks that match on every side. Ticks are now crop marks: each arm runs along a side of its panel, one gap from the crossing, instead of pointing away from it. Ticks and brackets are drawn on whole device pixels, so their stroke no longer changes from mark to mark at a fractional display scale such as 1.6. Arcs and diagonals no longer move to the center of the grid gap, where they met as chevrons; they stay at their own panel as in `normal`.

## 1.14.0

### Minor Changes

- 3efed35: Add `data-shell-bottom` and `data-shell-bottom-style` to the inset app shell. `fill` runs the main panel to the bottom of its shell, nested shells included, with no mark or a fade at that edge.

### Patch Changes

- 474e702: A trailing item in a collapsible sidebar link, such as a `Dot`, now shows. The trailing slot lays out its content as the icon slot does, so an element with no display of its own keeps its size.

## 1.13.0

### Minor Changes

- ccc56dc: Alert has diagnostic slots for an incident. `AlertCode` shows a code with a copy button. `AlertHelp` says the fix and takes an optional action button that stays visible. `AlertEvidence` with `AlertLine` lists timed events with a label each, and marks the main line in bold with "◂". `AlertNote` gives the consequence. A new `labels` prop renames the Details button and Dismiss, for example "Show evidence". The `.alert-head` and `.alert-facts` classes lay out the label row and short facts.
- c39aee6: Alert gets `appearance="loud"`: a solid status fill with hazard tape and a filled icon, for blocking incidents. Alert also gets `tape`, `animated`, `pulse`, `placement="overlay"` (rendered in a portal on `document.body`, one at a time, "+N" for the rest), `onDismiss` with a rendered Dismiss button, `AlertDetails`, a disclosure, and `AlertLabel`, `AlertMessage` and `AlertMeta` for a caps label, a mono message and a caps mono meta line. An overlay Alert is opaque in every appearance. Inline code in a loud Alert or Toast keeps the loud foreground, with a faint border instead of the muted chip. Toast gets `appearance="loud"`, and `notify` takes `{ appearance, pulse }` as a fourth argument; a loud error Toast stays until dismissed. New tokens: `danger-solid`, `warning-solid`, `info-solid`, `success-solid` with their `-foreground` pairs, and `tape`.

### Patch Changes

- 21f540c: An Alert description and an Alert message stop at about 70 characters per line. In a wide Alert, long text keeps a readable line length instead of running across the whole box. The box itself keeps its width.
- c514d98: A Dialog or AlertDialog opened from inside another Dialog now paints its scrim over the outer Dialog, so the outer one is dimmed and no part of it shows above the inner one. Dialog, Drawer and CommandPalette content now share the overlay's z-index, and the later portal paints on top. The Modal/Dialog docs describe how to nest.

## 1.12.1

### Patch Changes

- 3c1d6b1: With `phoneNavigation="bottom"`, a destination's `trailing` content that is not a string or number, such as a Dot, shows in the BottomNav where a badge would. Before, the bar dropped it.
- 6ab96b9: In the collapsed inset rail of ApplicationShell and ConsoleShell, navigation icons keep the place they have in the open sidebar. They were centred in the rail instead, so they moved by half a pixel, or more with icons smaller than `--size-icon-md`.
- 5245735: On a patterned background, the collapsed inset rail keeps its full width again, with the rail mark centred in its fill. With `data-brand-bar="full"`, the inset sidebar also meets the main panel, open or collapsed, without a strip of the pattern between them. The separate brand bar keeps the gap. In the collapsed inset rail, the current-item marker and the line between navigation groups keep the place they have in the open sidebar. The inset brand tab corner follows the outer corner style and size, so it matches the main panel's corner.
- 88f9f26: A `display` SiteHeading title scales with the nearest `inline-size` container instead of the viewport, and goes below the editorial size in containers under about 280px. In a card or a narrow column, a long word in the title no longer runs past the edge. On a page without a container, the size is the same as before.

## 1.12.0

### Minor Changes

- d2cee73: ConsoleShell takes an optional `status` node and shows it in the header, directly left of the account menu. Kiso adds `.app-shell-status` for that slot: it keeps the status and the account trigger at full size, and on phones the breadcrumb clips instead of running under the status.
  
  The collapsed sidebar rail in the inset app shell is now narrower by the outer gap, so the rail and the gap together match the non-inset rail. Its icons, rail mark and toggle sit centred between the screen edge and the main panel, instead of leaving a wider margin on the panel side.

## 1.11.0

### Minor Changes

- e8ce953: Add `data-brand-bar` for the console brand bar in an inset frame. `separate`,
  the default, keeps the bar in the sidebar column. `full` runs the accent fill
  and the primary stripe across the whole row, and the main panel's top bar sits
  on top of them with a soft shadow.
- 86b6e98: Give console screens one geometry from the packages. Inside `.page` the
  PageHeader is at least `--size-control-sm` tall, so the title and the first
  block do not move between pages with and without an action. A Form in a Card
  takes the Card's radius, and an EmptyState alone in CardContent fills the Card
  edge to edge. `data-width` (`left`, `center`, `right`, `full`) on a direct
  child of `.page` places it: at most 720px for `.form-page`, 880px for any
  other block, and the page width for `full`. The PageHeader joins the same box.
  The shell layout's sidebar header gets an accent fill and a 2px primary
  stripe, the brand inset now centres a 32px mark, navigation icons keep their
  place on collapse, a rule separates navigation groups, and the phone Header
  shows `brandMark` alone. kiso-react adds `ListPage` and `FormPage`. Both take
  `width`: `full` by default for a list, `left` for a form.
  
  kiso-react adds `ConsoleShell`: the shell layout with a collapsible sidebar,
  the toggle in the Header, a breadcrumb that keeps its last item below 700px,
  and an account Popover with the identity, an optional Account link, the
  ThemeSelector, an optional language control and Sign out. It renders the one
  `.page`. kiso-react also adds `DetailPage`: a PageHeader with one optional
  action and a `.detail-tabs` card whose tabs take content or an empty state.
  It takes the same `width` as `ListPage`. In `ui.css`, a detail tab whose only
  child is an EmptyState or a table frame reaches the card's edges.

## 1.10.0

### Minor Changes

- 50e1a2c: Make the shell layout's brand placement available in the packages.
  ApplicationShell takes `brandMark`, which keeps the brand's mark in the
  collapsed rail as the expand control, and `shellLayout`, which gives the Header
  and the sidebar header one bar height, starts the brand at the brand inset,
  moves the primary action below the bar, and puts the brand in a floating
  Header. The CSS adds `.sidebar-rail-mark`, `.sidebar-rail-open`,
  `.sidebar-actions`, `--app-shell-brand-inset` and `--app-shell-bar-height`.

## 1.9.1

### Patch Changes

- 246d7ad: Add the shell layout pattern. It sets where the brand, the header and the
  sidebar sit on home and section pages for each header variant, how a
  floating header and an inset home bar place their content, and how the
  shell keeps the header in one row with the settings panel docked.

## 1.9.0

### Minor Changes

- 60c29b7: Add the `pine` accent: a deep green ink and fill with a sage step, warmer and
  greener than `teal`. Neutrals stay unchanged. The `kiso-tokens` crate gains
  `PINE_LIGHT` and `PINE_DARK`, and the tui-kiso theme picker lists the accent.

## 1.8.1

### Patch Changes

- 8be9c81: Remove the thin lines across Pixel panels, the floating Header and controls at fractional browser zoom, such as 80%, 110% or a 1.75 device pixel ratio. Panels and the floating Header now paint their Pixel fill as one shape in the `.panel-shadow` layer, which gains a second empty span. Native markup without that span keeps the older fill. Controls and navigation items paint their fill from overlapping layers, so no edge falls between two of them.
- 6047529: Document how a terminal dialog fits in 24 lines: it keeps a row of the page above and below while its content fits, then takes the whole height and, if the body is still cut, drops its half rows and the empty row above its footer.
- fcfaa79: Document three terminal rules: `AppShell` takes a side margin of one column for a dense product, a `Card` and a `Page` take the backdrop pattern out of the cells they use (`Backdrop::clear` does it for a region with no card), and a card or a pane has a bold title with a muted meta in place of a section title.
- 5476f23: Document page width and alignment in a terminal: `tui-kiso` `AppShell` takes `PageWidth` and `PageAlign`, and `Grid` gives a full page every track that fits.
- 6fefce0: Document the terminal form of Label, Input, PasswordInput, Textarea, HelperText, ValidationMessage and FormField.
- 67ef0e9: Document the terminal form of Checkbox, RadioGroup, Select, Combobox, ChipInput, Form, FormActions and IconButton.
- e894a4a: Document the terminal form of Alert, Toast, Spinner, Skeleton, EmptyState, Tooltip, Link and Separator.
- 6e822e5: Document the terminal form of Table, KV, Pagination, FilterInput, Search, LogView and CodeBlock.
- a447950: Document the terminal form of the data visualization components, and add Diagram and TimeRangeControl to the terminal docs.
- 41ab37d: Document the terminal form of AppShell, Header, Sidebar, Navigation, PageHeader, Breadcrumb, Tabs and BottomNav.
- 595570c: Document the terminal form of Modal, Drawer, Popover, DropdownMenu, CommandPalette, ScopeSwitcher, DetailSelect and DetailOption.
- 1277161: Document the terminal form of DashboardGrid, PaneGrid, Split, Disclosure, Steps, StepBar, StepList and Lifecycle.
- 62601f2: Document the terminal form of ThemeSelector, AccentSelector, BrandMark, CodeEditor, FileDropzone and MediaPreview.
- fce512d: Rewrite the terminal interfaces contract and add a table of all 74 components with their `tui-kiso` types.
- a84a8d6: Document the terminal form of Card, Stat, Badge, StatusBadge, Dot, Button and Switch.

## 1.8.0

### Minor Changes

- 232e06c: A floating Header now follows `data-shadow-style` like a panel. Hard and Soft cast the panel shadow with Square, Rounded, Asymmetric, Pixel, Manga and Brush geometry, and None removes it. Before, Pixel corners clipped the shadow away and the other contours kept a fixed contact shadow. With Manga and Brush borders a floating Header now draws its whole ink contour.
  
  The React `Header` renders the `.panel-shadow` paint layer as its first child. A native floating header needs the same child for a shaped shadow; see `kiso/docs/tokens.md`. If your CSS targets the first child of a Header, select past `.panel-shadow`.
  
  `GridPane` renders the same paint layer, so a pane in a `PaneGrid` casts Hard and Soft shadows under Pixel, Manga and Brush. Before, those panes had no shadow with shaped corners.
  
  Under Pixel corners, the hover fill of a navigation item steps its corners like the panel around it.

## 1.7.0

### Minor Changes

- 28a8c55: Add a centered Kiso enso canvas background that follows the selected accent.
- 386a302: Add the Site page pattern and its components: SiteSection (with SiteSectionHead, SiteSectionBody and SiteSectionFoot), SiteHeader, SiteHeading, SiteFooter, FeatureGrid, FeatureList, WindowFrame and PerspectiveStack. Sections take a default, inverse or accent tone, a glow, and a stack, center, split, row or grid layout; SiteHeader sticks, follows the band under it and folds into a menu or hides its links below 760px. WindowFrame gains terminal marks.
  
  Add three token axes beside the accent: `data-neutral="zinc"` for a cool, near-black canvas, `data-primary="contrast"` for a main action in the text color, and `data-typeface="dm-sans"` with the new `--type-weight-heading`. The AA gate checks every combination.
  
  CodeBlock gains `prompt`, a marker Copy leaves out, and `wrap`, with Copy as an icon beside the code. Chart gains `layout="spark"`, `headline` and `defaultPinned`. Tabs gains `variant="pills"` and a `keyHint` on each trigger.

### Patch Changes

- a16b925: Fix the floating Header with Pixel and Asymmetric corners. Pixel now draws the stepped border and fill without trimming the border on its outer edge, and Asymmetric uses the same corner pair as panels. Header side padding now matches the gap above and below one line of text in every size, so content no longer sits closer to the sides than to the top and bottom.

## 1.6.0

### Minor Changes

- 1ea6579: Add the `snes` accent, four new background decks, a glass panel fill, and a floating header variant.
  
  The `snes` accent is the Super Nintendo theme: a purple ramp over warm beige neutrals in light mode and warm graphite neutrals in dark mode. Like `nocturne` it restates the neutral roles. The `kiso-tokens` crate gains the accent.
  
  Four background decks join the shell canvas and work under every accent: `checker`, `stripes`, and `rings` ink from border tones, and `glow` washes in the active accent ramp. A new `data-panel-fill="glass"` value fills panels at a lower translucency with a backdrop blur; logs keep their solid dark terminal.
  
  `Header` and `ApplicationShell` gain a `floating` variant: the bar detaches from the page edges with a margin, rounded corners, and a contact shadow, and stays pinned below the viewport top while content scrolls behind it.
  
  The `bevel` border style now paints light from above and a soft cast below instead of dark on both edges.
  
  Header gains Compact, Default, and Editorial sizes independent of its variant. The gallery exposes header size in the component example and Appearance settings.

### Patch Changes

- 57ef7a4: Draw neutral canvas patterns in border ink so they recede behind text. Keep translucent panels at the existing 65% fill with their full-contrast text.
  
  Exclude the inset shell shadow from the desktop content scroller and clip the content scrollbar to the Pixel corners. This prevents white scrollbar paint from leaking into the corners when zoom changes the layout.
  
  Paint the outer Pixel border above the sticky header so it remains visible at fractional zoom.
- b16f6c3: Pixel corners now clip a panel's shadow to the stepped contour. A rectangle
  shadow used to leak past the notched corners when the frame sat inside an
  inset app shell.
- ce59b85: Remove duplicate outer spacing from patterned inset shells and keep floating panel controls aligned with their edges.
  
  Center construction backgrounds on both axes. Center fine grids horizontally and start them with half a cell at the top. Keep cell sizes fixed.

## 1.5.1

### Patch Changes

- d110113: Diagram edges now use four anchors per node, one in the middle of each side. Each edge takes the anchor pair with the shortest clear orthogonal path, and detours through a gutter or around a frame instead of crossing a card, a group title or a group that holds neither end. Edges of one kind on one anchor share a trunk and part at a dot. Labels keep off cards, titles, footers, borders, other labels and other edges. `DiagramEdge` gets `fromSide` and `toSide` to force a side.

## 1.5.0

### Minor Changes

- 1e12fa4: Pages now fill the full width by default. Set `data-page-width="contained"`
  to keep the 1280px cap, and `data-page-align="start|center|end"` to place the
  capped page.
  
  The new Page layout pattern explains how the shell, the page and its content
  share the width.
- 8fc2a42: Chart, ChartLegend, Sparkline, Meter and BarGauge gain a Terminal section.
  It says how `tui-kiso` draws them: braille lines in the chart tokens with a
  muted scale and a dotted grid, a legend as a table or one row, one block per
  sample in a sparkline, and meter rows with a heavy track and the value at the
  right edge. Missing samples break lines, blank cells or show a hatch, and
  short areas keep the plot first.

### Patch Changes

- 12989eb: Allow a screen preview, such as a template in the Kiso gallery, to use the
  large Dialog size of an expanded DashboardPanel.

## 1.4.0

### Minor Changes

- 0abf8bb: Diagram draws an edge to a node above its source, such as a replica that
  restores WAL from the storage under its cluster. The edge takes the route the
  edge down from that node would take, drawn backward: out the top or a side,
  into the bottom of the target. Left to right, an edge to a column on the left
  comes into the target's right side. Before, such an edge was not drawn.
- 40b4420: Diagram has a neutral series: `series="neutral"` on `DiagramEdge` and
  `DiagramEdgeKey` draws a link in the muted text grey with a dash no chart
  slot uses. It is for a link that must be told apart but should not draw the
  eye, such as WAL next to replication. A chart slot's colour can read as a
  status next to a warning badge.
  
  `StatusBadge` takes `series` in place of `tone` for a state that belongs to
  a Diagram edge, such as "Streaming" on the node a replication edge feeds.
  The fill, the border and the mark take the series colour. An optional
  `icon` replaces the dot and pulses like it. The StatusBadge contract says
  when a series colour is allowed.
  
  `DiagramFact` rows placed directly in a `DiagramFold` now sit at the node's
  padding, as they do in the node body.
- 3097e08: Add independent None, Hard and Soft panel shadows. Direction follows each
  panel's local border, while borders, marks and status colors stay independent.
  Pixel, Manga and Brush casts follow their silhouettes without filtering
  content or darkening translucent interiors. React panels include the paint
  layer; native frames can use the exported PanelShadow component.
  
  Add Diagram shadowStyle overrides on lanes, nodes and node groups. Omitted
  or auto settings retain legacy elevation. Keep surface-owned legacy casts
  in contact with antialiased borders in both themes.

### Patch Changes

- 89ee5be: Diagram edge heads now draw above a node's offset or cast shadow. Before,
  a head arriving from below or the right hid under it. Group titles still
  draw above edges.
- a7d668c: Radio tiles keep their corner marks apart. With sheet clearance, the marks
  of neighbouring tiles meet at the centre of the tile gap, as panels do in a
  page grid. Without it, the tile gap grows just enough to keep neighbours'
  marks from overlapping.

## 1.3.0

### Minor Changes

- 619fc01: Combobox chooses one value from a long list by typing part of its name or
  description. Options can carry a note, a description, and a group. The value
  and the query can be controlled, the match rule can be replaced, and the
  product owns loading. Text that names no option is never a value. Select now
  points to Combobox for long or remote lists.
- 1d589a7: Diagram edges take a shape and a head. `edges` on Diagram, or `shape` on a
  DiagramEdge, draws them `orthogonal` (default), as a `curve`, `straight`, or
  as a hand-drawn `sketch` that pairs with the Manga and Brush frames. `arrow`
  picks the head: `triangle` (default), `chevron`, `stealth`, `dot`, `sketch`
  or `none`. Routes, trunks and dots do not change, and the default drawing is
  the same as before.
- a41b53a: Diagram reads top to bottom: `direction="down"` with `DiagramRow` stages, and
  edges between two nodes of the same stage. `DiagramGroup` frames several
  nodes with its name on the border. Series edges tell kinds of link apart by
  chart colour and dash, can flow toward the target, and `DiagramEdgeKey` draws
  their key.
  
  `direction="grid"` lays bands of columns that line up across
  groups, such as sites, and each edge picks a side, down or drop route
  that keeps crossings to a minimum. Edges with one source and one series share
  a trunk that splits at a dot. `crossings` marks where edges cross frames or
  other edges with a hop or a gap, and `labels` turns labels on vertical runs.
  Groups nest and take a line (dashed, solid, dotted) and a tone.
  
  Nodes side by side sit 64px apart, a group keeps room on the sides where
  edges come in, a label between two groups sits in the gap between them,
  side edges run level when they can, and `footer` places the key inside the
  card.
  
  A collapsible `DiagramGroup` folds to one line of its nodes, icon and
  title, keeps its size across the flow, and edges to those nodes reach the
  frame instead.
  
  Left to right, top to bottom and grid route edges the same way, and groups
  work in all three: a group can hold columns or rows of its own. Edges keep
  their channels out of nodes and of groups they do not enter, and an edge
  that would cross a node runs straight past it.

## 1.2.0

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
- a505ff7: Fix accents set on a container: `link`, `focus`, `ring`, `accent` and the
  other roles that read the accent now follow it, as they do on `<html>`.
- 76ccc3b: Keep the Momoi background glyphs in the accent hue in light mode. The pale accent mixed with the warm paper and read as gray, most visibly with cobalt, teal and violet. Light mode now paints the glyphs with the deeper accent at about half the strength. Dark mode is unchanged.

## 1.1.0

### Minor Changes

- c15c54b: Add CodeBlock for read-only code, and syntax roles for highlighted code.
  
  - CodeBlock shows commands, values, configuration and line diffs in a panel, with an optional title, terminal mark and labelled Copy. Copy confirms with a Toast and falls back to a selection copy on plain HTTP.
  - `lineNumbers`, `added`, `removed`, `diff` and `collapse` add numbers, `+` and `−` markers with "Added line" and "Removed line" labels, and folded ranges.
  - `highlight` has CodeEditor's signature, so one highlighter paints examples and editors. Tokens may span lines.
  - Five syntax roles, `--color-code-comment`, `--color-code-keyword`, `--color-code-string`, `--color-code-constant` and `--color-code-name`, alias gated text roles. The AA gate checks them, and `.code-*` classes apply them. Data interfaces now allow highlighting with these roles only.
- dee3573: Add ScopeSwitcher, ScopeSegment and ScopeDestination: org, project and resource switchers for Header with an "All" choice, destinations, an optional filter, loading, error and empty states, and a compact popup below 700px.
- cb076d2: Add the ScopeSwitcher contract, a scope region in Header for org, project and resource switchers that keep the current page, and update the Application shell, Header and Dashboard contracts to match.
- 465e787: The settings pattern now covers short immediate choices with a segmented
  RadioGroup, and how to show a value that follows a parent.
- dc8be29: TimeRangeControl gets a live mode for monitoring consoles. A live value is a relative duration that follows the wall clock, or a paused absolute range. A pause button sits next to the range button. The popover shows the range on a draggable timeline over the retention, From and To fields that accept `now-15m`, times, and dates, a calendar when retention spans days, and the presets beside them. A polling `now` keeps edits. Both modes take `timeZone`, `locale`, and `labels` for every fixed string. Artifact mode, the default, is unchanged.
  
  Chart takes optional `timeZone` and `locale` for the axis, readout, and exact table. Without them it formats exactly as before.

## 1.0.2

### Patch Changes

- 1efc3f8: Sheet mark clearance puts every corner mark style on the center of the grid
  gap, so the marks of neighbouring panels join into one shape: a cross or a tee
  for brackets, a crop cross for ticks, one dot for dots. Before, they crossed
  each other and drew a "#" in the gap. Brackets are now drawn as solid 1px
  lines, so a shared line has the same width as a single one. A pane row that
  scrolls now leaves room for sheet marks instead of clipping them.

## 1.0.1

### Patch Changes

- 237da38: Fix the neutral Badge. `<Badge>` and `<Badge variant="neutral">` rendered only `class="badge"`, so the badge had no fill and took its parent's text color. They now apply `badge-neutral`, and `.badge-neutral` follows the Badge contract: text `--color-foreground`, background `--color-surface`, border `--color-border`.
  
  Visible changes:
  
  - `.badge-neutral` in plain HTML, such as `badge badge-neutral` or `badge badge-neutral badge-pill`, loses the `--color-secondary` fill and shows the surface fill and border.
  - `StatusBadge tone="neutral"` now renders `class="badge badge-neutral"` and shows the standard border.
  - Neutral count badges (`badge-neutral badge-count`) keep the `--color-secondary` fill. The DiagramFold and DiagramSection counts now get that fill too, where they showed bare text before.
  - `.badge-outline` now sets a transparent background, so `<Badge className="badge-outline">` keeps its outline look.

## 1.0.0

### Major Changes

- bae614e: The terminal contract now follows the Crush-style look of `tui-kiso`, and
  products built on the old rules no longer match it. Breaking: the screen
  stays unpainted, with the terminal's colors set by OSC 11 and OSC 10;
  sections are a title and a rule, not a filled bar; the selected row gets a
  `▌`; dialogs have a rounded `primary` frame on `background`, not an
  elevated fill; key hints show the key in `foreground`; and `Ctrl+P` opens
  the command palette, with `:` as an alias and `Ctrl+K` no longer used.
  
  The contract adds the sidebar, scrolling, forms, the `/` search, faceted
  filters on `f`, record details as a page, tabs on a detail page, row actions
  on `a`, the order in which keys reach each layer, and how work in progress
  shows. A light theme is allowed when the person picks it. Button, Form,
  Command palette, Sidebar, Toast, Spinner, Tabs, Page header, Search, Theme
  selector, Step list, Dropdown menu and Drawer gain or update a Terminal
  section, and the filtering pattern gains one.

### Minor Changes

- 53a47fa: Chart, ChartLegend, BarGauge, Meter and Progress take a `labels` prop that
  localizes their fixed text, such as "Not collected", the summary column
  headers and the exact values disclosure. Chart passes its labels on to
  ChartLegend. The defaults keep the current English text.
- 6906cd7: The terminal contract now points Rust products at the `tui-kiso` crate and
  settles its open questions: a selected row changes only its background and
  falls back to `foreground` where a role misses contrast on `selected`, help
  is a popup, `Ctrl+C` asks before it stops a running job, `:` opens the
  command palette, and the footer drops hints from the right. Header, Table,
  StatusBadge, Modal and the keyboard shortcuts pattern gain a Terminal
  section.

## 0.26.0

### Minor Changes

- 0669d27: Kiso pages print. On paper they use the light scheme, hide the shell,
  navigation, actions and interactive chart parts, lay grids out as blocks so
  Chrome paginates them, stop tables and pane bodies from scrolling, open closed
  Disclosures and drop pane frames.
  
  A new Report pattern sets a sheet-wide `.report` page with A4 margins, a page
  number footer, one page per section, document section headings and a
  `.report-kicker` for the cover. PaneGrid and DashboardGrid take `static` for
  one column with nothing to move or resize. In a report, a Chart's caption
  hides in a pane wherever the chart sits.
  
  On paper a table grows to hold all its rows, with its footer after them, even
  when the product bounds its height. Headings, numbers and tight columns wrap
  so a wide table fits the sheet.

## 0.25.0

### Minor Changes

- 7448630: Synchronized charts no longer stall on pointer moves. Only the inspected
  chart shows the floating readout and crosshair; the other charts with the
  same `syncId` draw a dashed line and dots at the same timestamp. A click or
  tap without a drag pins the timestamp across the group with its values, and
  a second click or Escape clears it. Enter or Space on a focused plot pins the
  sample inspected with the keyboard.
- 4bc8010: Add `success-on-dark`, so a terminal or log view can show success in the same
  dark-surface family as warning, danger and info. The terminal contract now
  picks the 256-color selected row by the accent's hue first, because the
  nearest color by distance turns gold into dark red.

## 0.24.0

### Minor Changes

- ffa0947: Add the terminal-interfaces contract, which says how Kiso's rules carry over
  to terminal UIs: colors, surfaces, layout, keys, saved state and checks. The
  token build also generates the `kiso-tokens` Rust crate, with every accent and
  mode as sRGB, so a terminal UI no longer copies hex values by hand.

## 0.23.0

### Minor Changes

- 543ea7e: The table legend takes a `summary` prop on `Chart` and `ChartLegend` that
  lists its columns in order. Besides `min`, `max`, `avg` and `current`, it
  offers `p50`, `p75`, `p90`, `p95` and `p99`, so spiky measures such as
  latency can show percentiles instead of a max set by one outlier. The
  default columns do not change.
- d5d0243: Chart takes `onRangeSelect`. A reader drags across the plot with a mouse or
  pen, and a tinted band marks the samples between both ends. Release calls
  `onRangeSelect` with the ordered `{ from, to }` timestamps. A click or Escape
  selects nothing. The product applies the range, usually through
  TimeRangeControl, which stays the keyboard and touch path. The plot shows a
  crosshair cursor while a range can be selected.
- 93ac35a: DashboardPanel takes `expandable`. The panel gets an Expand control with a
  maximize icon, and `V` opens the focused panel, or the one under the pointer,
  in a dialog that fills the viewport. `Escape`, `V` or Close returns focus to
  where it was. A Chart in the expanded panel takes the height the dialog leaves
  and stops synchronizing with the Charts on the grid. Expanding never writes to
  the layout.

## 0.22.0

### Minor Changes

- 99b05a4: Chart treatment splits into a line and a fill, so a curved line can keep the
  dot screen. `data-chart-line` takes `straight`, `stepped` or `curved`.
  `data-chart-fill` takes `none`, `dots`, `tint`, `squares` or `scanlines`.
  `data-chart-style` stays as a preset of both, and the new attributes override
  one axis. Chart and Sparkline add `chartLine` and `chartFill` props. Chart and
  Sparkline now mark their treatment with `data-line` and `data-fill` instead of
  `data-chart-treatment`. A gauge keeps a solid value with any fill, and its
  track is plain with none or tint.
  
  Chart layout and legend placement are inheritable too. `data-chart-layout`
  takes `standard`, `compact` or `split`, and `data-chart-legend` takes `table`,
  `inline` or `sidebar`. The `layout` and `legend` props override them. An
  inherited split leaves a stacked chart on one plot.
- f9291d2: DashboardGrid is now a PaneGrid, so readers can move and resize dashboard
  panels. DashboardPanel is a GridPane and needs an `id` and a `title`. Its
  `size` replaces `span`, and the panel is the Card, so put the widget in it
  directly. DashboardGrid takes PaneGrid's `layout`, `defaultLayout` and
  `onLayoutChange`, so the product can save the layout. The `.dashboard-grid`
  and `.dashboard-panel` CSS no longer sets columns. A Chart inside a pane
  hides its caption visually, since the pane title names it.

### Patch Changes

- c52ea50: Chart and ChartLegend accept any number of series. Slots 1 to 5 keep the
  validated palette. Slot 6 and later get a generated color in the same
  lightness band for each theme, starting with the hues between the palette's
  own. Generated colors are not checked for color-vision deficiency, so the
  numbered label and exact values carry identity.
- 99b05a4: Halftone meters and bar gauges draw the value as a solid fill on a dotted track. The dotted fill was hard to read and looked like a rendering fault.

## 0.21.0

### Minor Changes

- 9b24980: Add `ImagePreview`, `AudioPreview` and `DetailOption`. An option can now show
  an image thumbnail or a sound that plays from a button, and `DetailOption`
  lays out an illustrated option in a list the product owns, such as an
  autocomplete. In DetailSelect, Ctrl+Enter or Cmd+Enter plays the focused
  option's audio without choosing it; `isPlayPreviewKey` and
  `toggleAudioPreview` give other lists the same key. Previews never play by
  themselves, and one plays at a time.

## 0.20.4

### Patch Changes

- 0987735: A neutral status badge in Lifecycle keeps a visible border on phones. At 720px and below the status badges wrap as separate shapes, and a neutral badge has a transparent border and background, so it showed as a dot and bare text next to the boxed tones. It now takes the standard border color. Standalone neutral badges and the joined cluster at 721px and wider do not change.
- f4ef9f6: A nested app shell, such as a layout preview inside a page shell, no longer repeats the page's outer border style, corner marks or ink. One outer frame is drawn and inner panels keep their own edges.

## 0.20.3

### Patch Changes

- e1973ba: ApplicationShell with `phoneNavigation="bottom"` now shows `primaryAction` in the header, after the brand, below 700px. Before, the menu button was hidden and neither the bar nor the More sheet held it, so a phone could not reach it. A menu passed as `primaryAction` opens from the header. From 700px the drawer and sidebar hold it as before.
- da2fa9d: An inset application frame with a patterned background no longer shows a dark ring around the frame. The area around the frame now uses the same paper as the inside, including accent paper, so the pattern reads as one surface. A solid background and the default frame look the same.
- 6fc79f4: Lifecycle status badges keep all four borders on phones. At 720px and below the status cluster dropped its joined frame but kept the frame's clip and Pixel contour, which cut the corners of the last badge and broke its right border. The cluster now carries no clip there, and each wrapped badge takes the corner treatment and tone border of a standalone badge. At 721px and wider the joined cluster looks as before.
- 6460ce3: Sticky FormActions now stop above the BottomNav on phones. The fixed bar covered the save bar while a tall form scrolled. A shell with a bar sets `--shell-bottom-inset` to the bar's height plus the safe area below 700px, and sticky FormActions use it as their bottom offset. Pages without a bar, and sticky actions in a `form-scroll` region, keep a zero offset.

## 0.20.2

### Patch Changes

- 0087fe9: Scatter the `momoi-repeat` background. The `>_` marks now sit in a larger
  fixed tile with varied position, size, tilt and opacity, so rows and columns no
  longer line up. Strength, paper tone and placement work as before.
- eaec6d2: Side rail, Weighted base and Offset outline now cast a shadow that follows Rounded and Asymmetric corners. The shadow sits outside the panel, to the left, below, or to the bottom right, and the panel keeps its Solid border. It no longer ends in a crescent inside the panel or leaves a gap at the corner. The outer inset frame uses its own corner style for the shadow. Square corners look the same.

## 0.20.1

### Patch Changes

- 598795b: An inset application frame with a patterned canvas now keeps the paper of the default frame. The canvas showed the darker sidebar color through the clear main area, so switching frames changed the background tone. Paper tone follows the same layer.
- bafa6a5: Draw the login context panel on `--color-card` instead of `--color-muted`. In
  the light theme `--color-muted` equals `--color-background`, so the two login
  panels blended. `--color-card` differs from the background in both themes.

## 0.20.0

### Minor Changes

- 115a322: Add CodeEditor, a native textarea for short code with line numbers and a highlight the product provides.
  
  - One field frame holds the gutter and the code, so every border style, corner style and frame scope draws a single contour. Inner parts have no fill of their own, so Pixel corners stay visible.
  - `highlight` returns React nodes or HTML as `{ __html }`, as from Prism. Kiso ships no highlighter. Without one, or under forced colors, the textarea shows its own text.
  - `lineNumbers` turns the gutter on or off. The gutter and the highlight follow the textarea on both scroll axes and use the same font metrics.
  - Focus, invalid and disabled states reach the frame inside FormField.
- 9f0f91f: Fit the inset app shell to phones. Below 700px wide the inset frame now meets
  the screen edges: no outer padding, canvas margin, border, corners or corner
  marks. Wider screens are unchanged. `data-app-shell-outer` on `html` chooses
  `full`, `compact` or `none` at every width instead; `auto`, the default, keeps
  the new behavior.
  
  Add `BottomNav`, `BottomNavLink` and `BottomNavBadge` for a phone's main
  destinations in a bar fixed to the bottom edge below 700px. A sidebar
  ApplicationShell builds the bar from its navigation with
  `phoneNavigation="bottom"` and keeps the drawer between 700px and 1023px.
  With more than five destinations, the bar shows four and a More button that
  opens the rest, with the footer, in a bottom sheet. A
  top-bar ApplicationShell takes a BottomNav in its `bottomNav` slot. The shell
  reserves space so the last content scrolls clear of the bar.
  
  `.topbar` now has a minimum height instead of a fixed one, so wrapped header
  content stays inside it. Header content taller than 52px now grows the bar
  instead of spilling over its border. The Momoi watermark is at most 64px wide
  below 700px, and it now sits 8px inside the frame's corner instead of on the
  frame's border.
- e3b7a11: ApplicationShell, Tabs and Lifecycle now fit a phone.
  
  - ApplicationShell: below 1024px the sidebar leaves the page and opens as a drawer from a menu button at the start of the header. The drawer holds the brand, the primary action, the navigation and the footer, and closes when a destination is picked. Pass `drawerOpen` and `onDrawerOpenChange` to close it from somewhere the drawer cannot see, such as a menu that opens in a portal. A sidebar laid out by hand with AppShell keeps the stacked navigation.
  - Tabs: the new `sections` prop shows each panel under a header of its own below 1024px, one open at a time, instead of a strip of triggers that cannot fit. The panels are the same elements in both layouts, so crossing the breakpoint keeps an edited form or a running terminal.
  - Lifecycle: at 720px and below the status stays in the row and every action moves into a bottom sheet behind a "More actions" button. `actionsLabel` names the sheet. Status badges wrap instead of running off the screen.

### Patch Changes

- 9118a27: A pixel Textarea no longer paints over a layered editor. The pixel rules kept the field-control exclusion outside `:where()`, which raised their specificity to two classes. A later single-class `background: transparent` now clears the pixel fill.
- 47e44fd: Secondary text keeps its muted color on opaque surfaces over a patterned background. Inactive tabs and breadcrumb ancestors in a card, the header, a table or a dialog read as secondary again. Text on the bare canvas and on translucent panels stays at full contrast.
- b0dac0e: A PageHeader inside `.page` no longer adds block padding in the editorial style. The gap from the header to the next section now equals the section gap, 32px.
- 3a06bac: Fix components that broke on phone screens. Fields use 16px text on touch
  screens, so iOS no longer zooms the page when one takes focus. A long chip
  keeps its remove button in reach, chip suggestions scroll into view, and
  editing a chip value no longer hides its first letter. A toast fits a 320px
  screen. Tab labels keep their width, the strip scrolls inside itself, and a
  disabled tab looks disabled. A breadcrumb wraps and its links take touch
  height. Page actions go under the title below 560px. Table numbers keep their
  unit on one line. A side drawer keeps fields under their labels. A
  controlled command palette returns focus to the control that opened it. On
  touch, a pane header scrolls the page and a grip moves the pane. Placeholders
  stay muted over patterned backgrounds. Accent pills and DetailSelect
  illustrations fit touch screens.
- 00d6ba8: Phone polish from the component review.
  
  - Chart: the last x-axis label is no longer cut.
  - Table, Chart data table, ChartLegend, Diagram and horizontal Steps fade the edge that has more content behind it when they scroll sideways.
  - Steps: a horizontal list no longer breaks words mid-word. It scrolls instead.
  - Button `xs` is 44px wide on a coarse pointer.
  - Select: the listbox is never narrower than its trigger.
  - Bottom sheets keep their content above the safe area at the bottom of the screen.
  - AlertDialog: tapping the backdrop keeps focus inside the dialog.
  - KV: the key column takes at most 30% of the list when the list is narrow.

## 0.19.1

### Patch Changes

- de77516: A long structured chip in a ChipInput no longer shows a scrollbar. Under classic scrollbars, such as Chromium on Linux or macOS set to always show them, the bar took half the chip's height and squeezed its segments. The chip still scrolls with the wheel, touch and keyboard focus, and the segment cut at the edge shows there is more.

## 0.19.0

### Minor Changes

- 28d8ed8: Let Diagram draw structured summaries. Nodes take facts (`DiagramFact`), a
  fold with a count (`DiagramFold`), filter chips (`DiagramFilter`), sections
  with an action (`DiagramSection`) and tree lines (`DiagramLine`).
  `DiagramNodeGroup` draws several nodes as one card. `title` is optional and
  takes any node, and an icon without a caption leads the title.
  
  The canvas now fills its panel and wraps node text to fit; a drawing too
  wide even when wrapped keeps its natural width and scrolls.
  Columns sit together in the middle instead of stretching. The column gap
  shrinks when no edge has a label. Several edges into one target each get
  their own entry point, so their labels no longer overlap. The scroll region
  is `role="group"` instead of `role="img"`, so assistive technology reaches
  the controls inside nodes.

## 0.18.0

### Minor Changes

- 435a61c: Add Diagram: columns of typed nodes (route, service, repository, image,
  database, or a custom icon) joined by elbow edges with optional labels,
  dashed or dotted lines and a status tone. Nodes are Cards with a title, free
  text and an optional stopped or failed status.
  They follow the page's appearance, or take their own border style, corner
  style, corner size and corner marks on the diagram, with a per-node override
  for one node that is down. The diagram is a panel that paints the page's
  canvas background, or one of the shell's background styles of its own, and
  it keeps its width on narrow screens by scrolling instead of reflowing. Icons come from `lucide-react`, which is
  now a peer dependency of `@momoi-labs/kiso-react`.
- 974339e: Add `flow="masonry"` to PaneGrid. Panes keep their natural heights and take
  the shortest free column space in their row, so short cards no longer leave
  gaps below them. Rows stay separate groups. Masonry ignores `fill`, and
  `overflow="scroll"` keeps the rows flow.
- 8bb6a01: Add PaneGrid and GridPane. A PaneGrid lays an object's summary panes out on
  twelve columns in rows. The reader resizes a pane at its end edge, up to the
  free columns of its line, and moves it by its title, into a row or onto a
  row of its own. Sizes never change on a move. A row wider than twelve columns
  wraps onto more lines, or scrolls with `overflow="scroll"`. `fill` spends a
  line's free columns on screen and `pack` orders a row by size. The grid
  reports every change through `onLayoutChange` for the product to persist,
  scales to six columns below 1024px and stacks below 640px.
- 573ca6c: Add Solid, Pixel, Halftone and Rounded chart treatments and a DetailSelect component with illustrated rich options in a bounded overlay.
- 45862a1: Add PasswordInput, a masked secret field with an accessible Show/Hide action, and update the login pattern with a context panel, pending protection and separate credential, service and network errors.

### Patch Changes

- a4bdb91: PaneGrid picks its twelve, six or one columns from its own width instead of
  the viewport. A grid beside a sidebar or an open panel no longer squeezes
  twelve columns into a narrow space. The breakpoints and saved sizes do not
  change.
- 59f8f78: Remove the dotted grip from the GridPane head. The head is still the drag
  handle and shows the grab cursor.
- d896a20: With `data-frame-scope="all"`, control-sized surfaces now follow the selected
  corners: BrandMark, Badge, Alert, Lifecycle clusters, chips, FilterInput groups,
  Skeleton, segmented tracks, menus, popovers, tooltips, toasts, and the
  ThemeSelector and AccentSelector frames. They take Asymmetric corners, Pixel
  steps in their own border color, and the Manga and Brush contour. Extra-small
  buttons and the current Pagination page now take Pixel steps too.

## 0.17.0

### Minor Changes

- 9d84a7b: Add red, gold, and lime accents and make Momoi backgrounds follow the active accent.
- 8f92e5a: Let products virtualize LogView. `LogViewHandle` adds `getScrollElement()`,
  which returns the internal scroller to hand to a virtualizer such as TanStack
  Virtual. Follow-tail no longer pulls back a reader who leaves the end in small
  steps while a virtualized body re-renders its rows. The LogView contract
  explains how to compose a virtualized body.

## 0.16.0

### Minor Changes

- 843c554: Add generic guided-input controls, 56px sizes, plain headers, and the Tangerine accent in both themes.
  
  With `data-frame-scope="all"`, Square corners now also square controls,
  switches included, and Manga and Brush draw controls with the panels' irregular
  contour instead of a compact outline.
- b98c6b8: Slide the selection marker of Tabs, Segmented tracks, ThemeSelector buttons,
  Sidebar navigation and Navigation rows to the newly selected item where CSS
  anchor positioning is supported. The resting look is unchanged. Other
  browsers, right-to-left layouts and reduced motion keep the instant change.

## 0.15.2

### Patch Changes

- 6e7f47d: Fill table and form frames to their contours, retain Pixel panel bands and
  overlays, and respect control frame scopes.

## 0.15.1

### Patch Changes

- d7e68b5: Apply the appearance settings to ChipInput and FilterInput boxes as to other
  fields. With Pixel corners, checkboxes and switches use stepped shapes, Pixel
  controls drop the rectangular drop shadow, and disabled fields keep their
  disabled surface.
- 1dc2f02: Draw the focus ring of Input, Select, Textarea, inline FormField frames and
  ChipInput boxes on the field's own edge instead of 2px outside it. With Pixel
  corners the ring follows the stepped contour. Invalid fields keep the danger
  color while focused.

## 0.15.0

### Minor Changes

- e372c90: Add table density, header treatment and an optional frameless wrapper.
  
  Add an optional rail appearance to Alert and use the contracted body
  typography for descriptions.
  
  Allow ApplicationShell to place its sidebar toggle in the header while
  preserving expanded state, labels and focus recovery.
  Add AppShellPanel for an optional end panel. Hidden navigation and panel
  columns release their space independently. ApplicationShell accepts a panel
  slot in both layouts.
  Keep the inset main frame and its corner marks above both adjacent rails.
  AppShellPanelToggle can stay in the header or float beside the panel edge.
  Floating placement reserves space so the toggle does not cover main content
  or its scrollbar.
  
  Add inline FormField labels, decorative icons and described unit suffixes.
  Input, SelectTrigger and FormField now share optional controlSize settings.
  
  Add solid and frameless border styles with independent corner shapes.
  Use `data-corner-style="rounded"` with a separate size to choose roundness.
  Preserve legacy border values and keep control borders and focus visible in
  frameless regions.
  
  Keep long inline Select values clear of the chevron and allow selected column
  styles to override the plain table header.
- 74d3267: Add canvas backgrounds, Pixel, Manga and Brush frames, and independent outer
  and inner appearance scopes. Include accent paper, drawing guides, pattern
  placement and translucent panels for the drawing-sheet compositions.
  
  Extend expressive fills, footers and shell headers to their painted contours.
  Keep native select options readable and retain their arrows with Pixel frames
  and control marks.

## 0.14.0

### Minor Changes

- 1274be4: Add optional sidebar collapse with keyboard controls, accessible navigation,
  controlled state, and support for existing appearance settings.

  Add editorial PageHeader and inset AppShell variants. The inset frame follows
  Appearance settings, and existing layouts remain the default. Support global
  visual style and frame preferences, with component variants taking precedence.
  Editorial now shares presentation tokens across page and section titles,
  cards, metrics, and layout spacing while retaining control and table density.
  Regions can opt into the default style independently.

  Keep the desktop inset frame and its header visible while page content scrolls
  inside it, preserving the top border, gutter, and corner marks.

  Add a cards variant to ThemeSelector with labeled system, light, and dark
  previews. Preserve the compact default and the same radio keyboard controls.

## 0.13.0

### Minor Changes

- dc26213: Add FilterInput with continuous typing, editable filter segments, IN lists,
  and nested logical groups while preserving ChipInput.
- cd5356e: `.form-page` fills the viewport from 1024px the way `.detail-tabs` does: the
  card takes the height the header leaves and the form scrolls inside it under
  sticky FormActions. Both cards accept `data-fill="false"` to let the document
  scroll instead, the opt-out a list's `.table-wrap` already had.
- 06e2899: Add Lifecycle and StatusBadge, and the list, detail and create screen classes:
  `.list-filters`, `.lifecycle` with its `.cluster-status` and `.cluster-verbs`,
  `.detail-tabs` with `.detail-logs` and `.detail-pane`, and `.form-page`.
  From 1024px a detail card, and a list's `.table-wrap` that is the last child
  of `.page`, fill the viewport; set `data-fill="false"` on the `.table-wrap` to
  keep a list at its natural height.
  Products that copied them from self-host (ADR-0024) can delete their copies;
  rename `.detail-terminal` to `.detail-pane`. Evidence is in issue #112.

### Patch Changes

- b63f071: Fix overlapping checkbox targets and give switches, tabs, and time range triggers 44px touch targets without changing desktop sizing.
- df5391b: Give editable chip segments 44px touch targets while preserving compact mouse controls.
- 7cc19f1: Wrap long Meter, Progress, and BarGauge labels inside their panels while
  keeping values visible.
- 0cbb61c: Keep `.btn-group` buttons joined under every border style. The appearance
  rule that rounds each control came later with the same specificity, so the
  buttons kept their own corners and the group read as loose buttons.
- ccfecb8: Raise LogView timestamp contrast on its fixed dark surface.
- 19b8dbd: Use the normal-text foreground role for small labels, placeholders, and chip
  syntax, and clarify the subtle role's contrast limits.
- 9edbbcc: Keep structured chips within narrow forms and scroll long segments without shrinking their controls.
- 4c8ea69: Fix clipped Lifecycle actions on touch devices by letting the group grow around its 44px buttons and borders.
- 49159e3: Give pagination controls 44px touch targets and wrap narrow rows.

  Give Splitter a 44px touch target with reserved space beside adjacent controls.

  Use the selected foreground color for ChipInput suggestion descriptions so they
  meet text contrast requirements in both themes.

- e25cba8: Preserve adjacent filter conditions during autocomplete and announce repeated
  changes. Fix selected suggestion description contrast.
- 2fc2e12: Add space between dialog headers and footers when the body is omitted.

## 0.12.1

### Patch Changes

- 50a2c5c: Let `.page` and `.stack` shrink below their content width so a wide table, chart, or log line scrolls in place instead of widening the page.
- eeecd99: Keep hidden corner marks and the selected tab's underline inside their boxes.
  Marks turned off with `--corner-mark: 0` or `data-corner-marks="none"` no longer
  reach outside the frame, and the tab underline no longer ends one pixel past the
  button, so a scroll container around a panel or a sideways-scrolling tab strip
  stops showing scrollbars for pixels nobody sees.
- 66e3486: Stack the sidebar above main on narrow viewports instead of hiding it.
- 39d227f: Keep tab labels on one line in a strip that scrolls sideways.
- 87fb58c: Size a select in `.table-toolbar` to its content instead of the full row.

## 0.12.0

### Minor Changes

- 010f82c: Include the gallery's border, corner, and mark settings in the package stylesheet
  so copied appearance attributes work without gallery files. Keep default styles,
  create decorative overlays only when needed, and apply reduced motion settings
  outside the gallery.

## 0.11.0

### Minor Changes

- 8709e57: Add accent themes. `tokens/tokens.json` gains the `terracotta`, `teal`, and
  `cobalt` primitive ramps beside the renamed `violet` ramp, and an `accent.*`
  group that the build emits as one `[data-accent="<name>"]` block each. A block
  remaps the active `--color-accent-*` ramp and restates the dark fills; the
  neutrals stay the same under every hue accent. `nocturne` is the marketing
  site's cool slate palette under the violet ink and is the one accent that
  restates the neutral roles; theme and accent compose
  through `light-dark()`. `chart-1` is pinned to the violet ink so chart series
  stay apart from the status series under every accent. The contrast and chart
  palette gates now run once per accent. New contract:
  `docs/components/accent-selector.md`.
- adee404: Add StepList and StepBar for a run a machine walks and a person reads. StepList
  is one row per step with a state, a label, and a timing on a rail that fills as
  the run advances; put it in a Split with the selected step's LogView beside
  it. StepBar is the same run as one segment per step, for a summary tab, a
  table cell, or a toast. Evidence and decisions are in issue #98.
- 0f3f06c: Add Form and FormActions with optional status messages and sticky actions
  for page and panel scrolling.

### Patch Changes

- 34005f7: Make DashboardPanel content fill the row. Panels in one grid row already
  shared a height, but the Card inside kept its content height, so a short
  Stat or Meter ended above its neighbour with bare background below. The panel
  is now a grid, so its child stretches to the row.
- 65bb111: Fix StatDelta variants rendering as neutral. `.badge-outline` came later in
  the cascade than the bare `.success`/`.warning`/`.danger`/`.info` colour
  classes, so every delta showed muted text. The variant now colours the text and
  frame while keeping the outline treatment the spec describes.

## 0.10.0

### Minor Changes

- 569f8ea: Add metrics dashboard components for collected time series: framed charts,
  summary legends, meters, progress tracks, bar gauges, disclosure, time range
  controls, and a responsive panel grid. Publish five categorical chart roles
  with contrast checks and support missing samples in Sparkline.

  Add standard, compact, and split chart layouts; inline, table, and sidebar
  legends; and controlled or local series highlighting. Use continuous strokes,
  keep split scales shared, and synchronize sidebar inspection by timestamp.

  Use a compact time-range preset menu with a separate custom form and thin
  meter and progress tracks with labels above.

## 0.9.0

### Minor Changes

- 8da2ca0: ApplicationShell `layout="topbar"` for single-surface chrome without a sidebar

  Single-page products need the shared shell API with brand and primary action in
  the top bar, not a permanent rail. Topbar mode omits Sidebar, rejects
  navigation/footer at the type level, and uses `.app-shell[data-layout="topbar"]`
  for one main column at every width. Default remains sidebar.

## 0.8.0

### Minor Changes

- 7421123: add ChipInput for multi-value fields with per-value options

  A field that collects several structured values, each rendered as a chip that
  reads like a call: scope, name, value, then one segment per option as
  `name=value` or `name=[a, b]`. The value and the options edit in place.

- b0e9f03: add Sparkline for single-series metric trends

  The self-host console needed the shape of one metric at cell size three
  times over, which is the evidence the v1 chart deferral asked for. The
  component draws one series with Recharts using tokens only: neutral by
  default, tone="primary" for the series a tile is about, nothing drawn below
  two samples. The ui.css chart area becomes a flat token fill, removing the
  document-level gradient id no component defined.

- 87775cb: dedicated warm dark ramp ("Sumi") and accent ink/fill split

  The dark theme no longer borrows the cold, purple-leaning tail of the light
  neutral ramp. It draws surfaces from a dedicated `color.dark.50-950` ramp in
  the light ramp's warm hue, with enough layer spacing for the sidebar to sink
  below the canvas and cards to lift above it.

  The accent splits into two roles: a text-eligible light ink
  (`--color-accent-base`, consumed by `--color-link` and `--color-focus`) and a
  deep violet fill (`--color-primary` and its hover and surface tints) that
  keeps near-white text. Status dark steps and their tint/border alphas are
  recalibrated, and `--color-primary` is no longer text-eligible on dark, so
  ink-level affordances (links, focus rings, the nav rail) draw with the ink
  instead.

  No custom property is removed or renamed, so existing consumers keep working;
  the new `--color-dark-*` steps are additive.

## 0.7.1

### Patch Changes

- fb71070: Stop Google Fonts from breaking CSS compilation when styles are flattened.

  `ui.css` no longer `@import`s fonts. Nested after `tokens.css`, that import
  landed mid-sheet in Next.js and failed the `@import` must precede all rules
  rule. `@momoi-labs/kiso-react/styles.css` now leads with the fonts `@import`.
  Consumers of `ui.css` alone load Inter and JetBrains Mono themselves.

## 0.7.0

### Minor Changes

- fc586b2: Add the React compositions that the self-host console had to own locally.
  FormField now accepts any control and wires its help and validation. Toasts and
  useToast manage notifications raised below the provider. ApplicationShell
  builds the shared frame from product-owned destinations and slots.

## 0.6.0

### Minor Changes

- d716077: Mark the current navigation destination beside the item instead of on it.

  `--color-selected` and `--color-accent-surface-hover` are the same value, so a
  filled current item and a hovered sibling painted the same surface and the 2px
  rail was left carrying the whole distinction. The fill now belongs to hover
  alone, and the marker moves into the sidebar's gutter, where it finally has the
  shared edge a rail needs.

  `.nav-row` lays navigation out in a row and moves that marker to the bottom
  edge, so a horizontal nav stops wearing a sidebar's left rail.

  The React layer stopped forcing a column on every navigation list, so the row
  treatment is not overridden from the package that consumes it.

- 4b6b6bc: Give `--color-selected` a value of its own, one ramp step past
  `--color-accent-surface-hover` (`accent.300` light, `accent.800` dark).

  The two tokens held the same value in both themes, so anything that can be
  hovered and selected at once painted one surface for both. In the command
  palette that is a defect: arrow down to the third command with the pointer over
  the first and both look highlighted, while only the keyboard one will run.

  Selection now reads as more committed than a hover, which is what a consumer
  reaching for the token expects. `selected-foreground` still clears 4.5:1 on the
  new fill in both themes.

### Patch Changes

- 266747b: Document the seven existing console layout components and add them to the
  component catalog, including pane resizing and log follow-tail behavior.

## 0.5.0

### Minor Changes

- 8670908: Add BrandMark for decorative letters and SVG icons beside product names, with
  the momoi-labs TerminalIcon glyph. Document the component contract and preserve
  the existing CSS output.

## 0.4.1

### Patch Changes

- b52ff7f: Correct the shadcn variant mapping for filled Buttons

  The v1.1 tokens made `primary` and `destructive` solid fills and added the
  `--color-primary-foreground` / `--color-danger-foreground` label roles, but the
  shadcn mapping table in `button.md` still told implementers to restyle
  shadcn's `outline` into accent text on a surface — the exact treatment the
  variants table two sections above forbids. `icon-button.md` deferred to the
  same stale sentence.

  Reported downstream (#57) as a Button whose contract disagreed with itself.

## 0.4.0

### Minor Changes

- 2e67f9e: Stop `.logview` and `pre` from scrolling for their own corner marks

  The corner marks are absolutely positioned outside the frame they decorate, so
  any element that draws them and also sets `overflow` scrolls a few pixels of
  its own decoration — `.logview` showed both scrollbars while empty, and `pre`
  showed a spurious horizontal one. `.table-wrap` already answered this by
  putting the frame on one element and the scrolling on `.table-scroll` inside
  it; `.logview` and `pre` now do the same.

  **Breaking for consumers of `ui.css`:** log lines go inside a
  `<div class="log-scroll">` within `.logview`, and code goes inside `<code>`
  within `<pre>`. Height still goes on `.logview`; the scroller takes what is
  left of it.

## 0.3.0

### Minor Changes

- 8e62b50: Publish the component layer as `@momoi-labs/kiso/ui.css`

  `ui.css` moves from `kiso/blocks/` to `kiso/`, so it ships with the package
  instead of being copied out of the repository with `curl`. `kiso/blocks/`
  stays unpublished and now links `../ui.css`, keeping the blocks illustrations
  of a layer rather than the source of it. Consumers can pin contracts, tokens,
  and the component layer to one version.

## 0.2.0

### Minor Changes

- e88497a: Kiso v1.1: control-height tokens, a filled primary, and ramp extremes.

  Brand colours are unchanged — every hex is identical to v1. The violet's
  _role_ changes: it is now the solid fill of the primary action, with the new
  `--color-primary-foreground` on top.

  **Breaking for consumers of the generated CSS:**

  - `tokens.css` no longer puts values under `[data-theme="light"]`. Every
    custom property is declared once in `:root` using `light-dark()`, and the
    theme is selected by `color-scheme`. Omitting `data-theme` now means "follow
    the OS" rather than "dark".
  - The type scale moves to 11/12/14/16/18/22/30; body is 14px, not 16px.
  - Radii shrink: `--radius-sm` 4→3, `--radius-md` 8→4, `--radius-lg` 12→5.
    New `--radius-xs` (2px) and `--radius-surface` (0px). Panels are square and
    carry corner marks instead of a radius.

  **Added:** `size.control.*` (24/32/36/40) separate from `size.touch.min` (44,
  for coarse pointers only); `size.icon.*`, `size.sidebar`, `size.content.max`;
  `corner.*` and `hatch.*`; `--shadow-xs` and `--shadow-lg`, with shadow colour
  as a token; `neutral.50/950` and `accent.50/500/950`; `spacing.2xs`;
  `type.line-height.snug`; `type.letter-spacing.display` and `.caps`; and the
  semantic roles the component layer needs — fills and their foregrounds,
  component surfaces, lines, tints, and status fills.
