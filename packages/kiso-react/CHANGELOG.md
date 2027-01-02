# @momoi-labs/kiso-react

## 0.46.0

### Minor Changes

- 483b1fb: Add an optional `noValidate` prop to `FormPage` so forms that show their own `ValidationMessage` can turn off the browser's validation bubbles. Forms keep native validation when the prop is omitted.
- aeb1645: Add enter/exit motion for Dialog, AlertDialog, and Drawer overlays and stacked depth transitions for nested modal dialogs.
  
  - Track active modal dialog and drawer stack depth automatically across both JSX-nested and sibling modal trees.
  - Recede parent dialogs in depth (scale, upward header peek, subtle dimming, inert pointer events) when a nested Dialog or AlertDialog opens on top, without double-darkening the backdrop.
  - Add token-driven enter (`--motion-duration-normal`) and exit (`--motion-duration-fast`) transitions for overlays, dialogs, and drawers, disabled under `prefers-reduced-motion: reduce` while keeping the static stack hierarchy.

### Patch Changes

- Updated dependencies [483b1fb]
- Updated dependencies [aeb1645]
- Updated dependencies [609a13a]
  - @momoi-labs/kiso@1.25.0

## 0.45.0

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

## 0.44.1

### Patch Changes

- 619db52: Fix Aresta collapsed sidebar, card input and segmented control surfaces, full-width brand bar stripe on default shells, and solid chrome-tone divider contrast.
- Updated dependencies [619db52]
  - @momoi-labs/kiso@1.23.1

## 0.44.0

### Minor Changes

- de69ac7: A settings screen fits inside a Dialog, and long Dialog content scrolls in the body:
  
  - `DialogBody` scrolls when the content does not fit. `DialogHeader` and `DialogFooter` keep their height, their edges show when content is hidden above or below, and a body with nothing to focus becomes a tab stop so the keyboard can scroll it. Drawer and an expanded `DashboardPanel` get the same cues and tab stop.
  - On a short screen the Dialog surface never scrolls. The body keeps a minimum height, and the header and then the footer scroll when they leave less than that.
  - New `SettingsDialogContent`: the one Dialog size for a settings screen. Its height does not follow the content, so a filter never resizes it. `SettingsFilterBar` fits its header, and section titles stay in view while their rows scroll.
  - `SettingsRow` takes `origin`, a line that says where the value comes from, with the new `SettingsOriginAction` text button for an action such as Restore.
  - A badge in `SettingsRow` with `data-active={false}` is hidden and keeps its space, so a row does not move when its state badge comes and goes.
  - `SettingsSection` takes `reserveMeta={false}` to leave out the empty `meta` line.
  - Rows directly in a `SettingsSection` with `framed={false}` are now flush with the section and divided by a hairline.

### Patch Changes

- Updated dependencies [de69ac7]
  - @momoi-labs/kiso@1.23.0

## 0.43.0

### Minor Changes

- 99384b9: Add the Aresta preset, inspired by the Aresta Omarchy themes and macOS System Settings:
  
  - `@momoi-labs/kiso`: new `aresta` accent and neutral tokens (white `#ffffff` window and `#f4f5f5` sidebar in light, `#1e1e1e` and `#292929` in dark, Apple system blue) and a `data-visual-style="aresta"` chrome with a floating rounded sidebar, solid active nav pill, frameless top bar, history buttons and grouped settings cards with inset dividers.
  - `@momoi-labs/kiso-react`: `AccentSelector` lists `aresta`, and `SettingsSection` takes a `note` footnote.
  - `@momoi-labs/kiso-nsh`: `aresta` accent, neutral and appearance preset, Aresta shell and settings chrome, `AppShell` `sidebarHeader` and `NavItem` `iconElement` slots, `SettingsSection` `note`, `createOmarchyThemeOverrides` / `applyOmarchyTheme` to derive AA-safe themes (including code and chart colors) from Omarchy `colors.toml` colors, and `hasOmarchyOverrides` / `withoutOmarchyOverrides` so choosing a preset clears only the Omarchy palette and keeps consumer `overrides.theme`.
  - `@momoi-labs/kiso` and `@momoi-labs/kiso-react`: new `Slider` (WAI-ARIA slider with arrows, PageUp/PageDown, Home/End, pointer drag, value readout with unit, and a pill thumb under the `aresta` visual style), `Stepper` (WAI-ARIA spinbutton with stacked chevron buttons that disable at the bounds), `stepRangeValue` for grid-aligned steps from an off-grid `max`, and `Kbd` / `KbdGroup` keycaps, with component contracts.
  - `@momoi-labs/kiso-nsh`: matching `Slider`, `Stepper`, `stepRangeValue`, `Kbd` and `KbdGroup`, `SettingsRow` `disabled` (dimmed to 0.4 and non-interactive), and `NavItem` `badgeTone` for semantic warning, danger, success, info, accent, or neutral count badges.

### Patch Changes

- Updated dependencies [99384b9]
- Updated dependencies [44a5192]
  - @momoi-labs/kiso@1.22.0

## 0.42.0

### Minor Changes

- a8287cb: Add MarkdownEditor: a FormField control for short Markdown with a format toolbar, `{` variable completion, a Variable menu, a line counter and a live preview that the product renders. Kiso ships no Markdown parser.
  
  The toolbar has seven features by default: bold, italic, code, code block (`Ctrl/Cmd+Shift+E`), bullet list (`Ctrl/Cmd+Shift+8`), numbered list (`Ctrl/Cmd+Shift+7`) and link. The new `codeBlock`, `bulletList` and `orderedList` labels default to "Code block", "Bullet list" and "Numbered list". Pass `features={["bold", "italic", "code", "link"]}` for inline-only text.
- fa25663: Add Settings: `SettingsLayout` with split, sidebar and table variants, `SettingsSplit`, `SettingsSection`, `SettingsGroup`, `SettingsRow` with `whenInactive` disable or hide, `SettingsRowActions`, `SettingsSwitchLabel`, `SettingsFilterBar`, `SettingsTableSection` and `SettingsTableRow`. Layouts respond to container width.

### Patch Changes

- Updated dependencies [a8287cb]
- Updated dependencies [fa25663]
  - @momoi-labs/kiso@1.21.0

## 0.41.0

### Minor Changes

- 5e6716c: Add `OutputPanel`, `OutputMessages`, `ErrorDetail`, `ResultGrid` and `TestRunner` for code-execution output and unit-test results, and add `errorLine` and `activeLine` marks to `CodeEditor`.

### Patch Changes

- Updated dependencies [5e6716c]
  - @momoi-labs/kiso@1.20.0

## 0.40.2

### Patch Changes

- c0cf16c: In Drawing sheet mode, mark exposed corners even when rows or columns end
  early. Draw each shared gutter tick once and keep ticks the same size and
  weight at fractional display scales.
- b46a64d: Optimize expanded `Chart` sizing, appearance seeding, unused SVG pattern omission, and sync marker mounting, and fix initial split-lane synchronization on repeat opens.
- 6ea1a5e: Avoid background document scrollbar-lock reflow when expanding `DashboardPanel` by using a dedicated portal dialog with shared `aria-hidden` hiding, keyboard/wheel/touch scroll containment, and estimated initial chart dimensions. Kiso overlays (`Dialog`, `AlertDialog`, `Drawer`, `Popover`, and `CommandPalette`) also preserve focus when a descendant or `onKeyDown` handler calls `preventDefault()` on `Tab` instead of letting Radix `FocusScope` wrap focus. This dialog relies on `radix-ui/internal` (`DismissableLayer`, `useDismissableLayerSurface`, `FocusScope`, `FocusGuards`), `aria-hidden`, and React 19 internal `__reactFiber$` links for external Radix overlay detection (while Kiso overlays use the internal ref-based registry), so React or Radix upgrades should re-run `scripts/check-dashboard-expand-browser.mjs`.
- e19f251: Replace 1px CSS grid row tracks in `PaneGrid` masonry flow with compressed-coordinate `grid-template-rows` tracks behind `data-masonry="tracks"` (keeping `1px` grid fallback compatibility) and non-inheriting `@property` custom properties (`--masonry-r`, `--masonry-e`, `--masonry-c`), honor `[hidden]` on `.pane-grid`, track `--pane-grid-width` only in horizontal scroll mode, synchronously re-measure masonry on prop-driven pane resizes, and observe border-box pane sizes, resolved CSS `column-gap` (including direct and percentage overrides), and direct child mutations accurately.
- 3ae5ff7: Refine accent colors for links and button labels in both themes. Add a stripe to selected table rows and let `.muted` text inherit the selected foreground. Keep the Switch track, thumb and focus ring visible in forced colors.
- Updated dependencies [c88263d]
- Updated dependencies [c0cf16c]
- Updated dependencies [e19f251]
- Updated dependencies [3ae5ff7]
  - @momoi-labs/kiso@1.19.0

## 0.40.1

### Patch Changes

- a16afca: Share one document observer across Chart style/presentation reads, avoid rendering zero-radius chart dots when unused, measure expanded DashboardPanel chart bounds before mounting Recharts, and mount DashboardPanel's dialog lazily on first expansion.
- 9cb0b3d: Original ticks under Drawing sheet now mark only the outer edge of a panel
  group. Each group corner gets one corner tick, and each gutter gets one short
  tick where it meets the outer edge. Crossings inside the group stay clear, so
  the grid no longer shows T and + marks between panels. `AppShellMain` measures
  the groups and treats a `data-frame="none"` block as one panel, so an
  unframed table under a heading gets one tick above the heading and none at the
  table top. A heading between two grids starts a new group, so each grid keeps
  its own corners. Other mark styles do not change, and panels outside `AppShellMain`
  keep their four corner ticks.
- Updated dependencies [13fca3d]
- Updated dependencies [687bc16]
- Updated dependencies [c62c28c]
- Updated dependencies [9cb0b3d]
- Updated dependencies [70815db]
  - @momoi-labs/kiso@1.18.1

## 0.40.0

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
- 0179fd3: `@momoi-labs/kiso-react` styles no longer `@import` Google Fonts. Load the
  fonts with a `<link>` in the page head if you rely on Inter, DM Sans, or
  JetBrains Mono.

### Patch Changes

- Updated dependencies [9a31ffc]
  - @momoi-labs/kiso@1.18.0

## 0.39.0

### Minor Changes

- 32b712d: Add slide and presenter primitives for decks, ready for projectors and print.
  
  - `.slide` draws a 1920 by 1080 canvas that scales as one picture across fifteen `data-layout` values: `title`, `section`, `statement`, `bullets`, `code`, `terminal`, `split`, `cards`, `steps`, `stats`, `lab`, `recap`, `image`, `media` and `gallery` (with `data-image-fit="contain"`, `data-side="right"` and `data-caption="off"`).
  - Items with `data-step` reveal in CSS as `data-step-current` rises, and `.code-block-line[data-highlight]` marks active lines with a link band, bar and line number while muting inactive lines at 4.5:1 or higher. `data-step-current="all"` and print show every step, and each slide prints on its own 16:9 landscape page with colors preserved.
  - New `--slide-*` tokens (`--slide-display-size` through `--slide-padding-inline`, `--slide-surface`, `--slide-panel`, `--slide-recessed`) size and paint the canvas with a 28px body floor, and `--syntax-*` tokens provide paired light and dark palettes for syntect scopes, gated at 4.5:1 across all accents and neutrals (with light `string`, `number` and `function` 10% darker than `pine-700`, `tangerine-700` and `cobalt-700`).
  - `.presenter-view` lays out the speaker's screen and stacks cleanly below 640px. `@momoi-labs/kiso-react` exports `Slide` and `PresenterView`.
- 28099bc: Add `thumb="flush"` to `RadioGroup variant="segmented"` (`data-thumb="flush"`
  in HTML). The track drops its padding, and the checked segment fills to the
  track border with the track's outer corners. Hover on an unchecked segment
  shows `--color-accent-surface-hover`. The inset thumb stays the default.

### Patch Changes

- Updated dependencies [f127529]
- Updated dependencies [10223e1]
- Updated dependencies [32b712d]
- Updated dependencies [28099bc]
- Updated dependencies [2709e40]
- Updated dependencies [e6c9941]
  - @momoi-labs/kiso@1.17.0

## 0.38.0

### Minor Changes

- dca4afc: An overlay Alert takes a `side`: `top` (the default, as before), `middle` or `bottom`. A middle overlay is a bar centered over the content with no scrim, and a bottom overlay keeps the same inset as the top one. A loud overlay stays a full-width band at each side.

### Patch Changes

- 1d61827: Keep sidebar navigation icons and brand marks in the same position when collapsing and expanding the sidebar across default and inset shells, solid and patterned backgrounds, and separate and full brand bars. Group headings and expanded header/action slots above navigation now preserve their vertical space when collapsed instead of shifting icons upward, focus recovery handles visibility-hidden expanded controls, and inset sidebars keep a fixed start edge in both states.
- Updated dependencies [dca4afc]
- Updated dependencies [f15d3d5]
- Updated dependencies [3f4f530]
- Updated dependencies [f0cb8b6]
- Updated dependencies [1d61827]
  - @momoi-labs/kiso@1.16.0

## 0.37.0

### Minor Changes

- c2a3fab: Add the `blueprint` accent: blue ink on a warm off-white sheet in light, pale ink on saturated navy in dark. It restates the neutral and status roles.
  
  Add four appearance attributes for every look: `data-technical-text="mono"`, `data-control-style="tactile"`, `data-progress-style="segmented"` and `data-panel-labels="numbered"`.
  
  Add `data-chart-palette="mono"` for the Blueprint look only. It draws every chart series in the foreground ink and tells series apart by line dash, square markers and, in a stacked chart, a hatch per band. `Chart` sets `data-variant` on its figure and `ChartTreatment` has a `mono` flag.
  
  Sheet clearance now makes neighboring marks meet at one point: `.page` stacks its blocks at the grid gap under `data-mark-clearance="sheet"`, and panels without a border under `data-frame-scope="outer"` no longer sit 1px off. A `TimeRangeControl` in live mode joins a following button inside a `.btn-group`.
- 7274f68: `GridPane` and `DashboardPanel` take `frame="none"`. The pane draws no Card, so a pane that holds one `TableFrame` shows one frame under its title and actions. The reader moves and resizes it like any other pane. CSS consumers set `data-frame="none"` on `.grid-pane`.

### Patch Changes

- 3237c33: `AccentSelector` marks only the selected pill. `data-accent` moved from the pill to its dot, so a pill no longer takes the surface of its own accent, which made Nocturne and SNES look selected. The `snes` pill reads "SNES".
- Updated dependencies [3237c33]
- Updated dependencies [c2a3fab]
- Updated dependencies [d77a3c1]
- Updated dependencies [9198d29]
- Updated dependencies [58176ca]
- Updated dependencies [ce00e04]
- Updated dependencies [7274f68]
- Updated dependencies [ff775de]
- Updated dependencies [3e10846]
- Updated dependencies [4635dd5]
  - @momoi-labs/kiso@1.15.0

## 0.36.0

### Minor Changes

- ccc56dc: Alert has diagnostic slots for an incident. `AlertCode` shows a code with a copy button. `AlertHelp` says the fix and takes an optional action button that stays visible. `AlertEvidence` with `AlertLine` lists timed events with a label each, and marks the main line in bold with "◂". `AlertNote` gives the consequence. A new `labels` prop renames the Details button and Dismiss, for example "Show evidence". The `.alert-head` and `.alert-facts` classes lay out the label row and short facts.
- c39aee6: Alert gets `appearance="loud"`: a solid status fill with hazard tape and a filled icon, for blocking incidents. Alert also gets `tape`, `animated`, `pulse`, `placement="overlay"` (rendered in a portal on `document.body`, one at a time, "+N" for the rest), `onDismiss` with a rendered Dismiss button, `AlertDetails`, a disclosure, and `AlertLabel`, `AlertMessage` and `AlertMeta` for a caps label, a mono message and a caps mono meta line. An overlay Alert is opaque in every appearance. Inline code in a loud Alert or Toast keeps the loud foreground, with a faint border instead of the muted chip. Toast gets `appearance="loud"`, and `notify` takes `{ appearance, pulse }` as a fourth argument; a loud error Toast stays until dismissed. New tokens: `danger-solid`, `warning-solid`, `info-solid`, `success-solid` with their `-foreground` pairs, and `tape`.

### Patch Changes

- c514d98: A Dialog or AlertDialog opened from inside another Dialog now paints its scrim over the outer Dialog, so the outer one is dimmed and no part of it shows above the inner one. Dialog, Drawer and CommandPalette content now share the overlay's z-index, and the later portal paints on top. The Modal/Dialog docs describe how to nest.
- Updated dependencies [ccc56dc]
- Updated dependencies [21f540c]
- Updated dependencies [c39aee6]
- Updated dependencies [c514d98]
  - @momoi-labs/kiso@1.13.0

## 0.35.0

### Minor Changes

- 4397ce5: ConsoleShell uses `phoneNavigation="bottom"`. Below 700px its destinations move to a BottomNav and the header loses the menu button; from 700px to 1023px the navigation still opens in a Drawer.

### Patch Changes

- 3c1d6b1: With `phoneNavigation="bottom"`, a destination's `trailing` content that is not a string or number, such as a Dot, shows in the BottomNav where a badge would. Before, the bar dropped it.
- Updated dependencies [3c1d6b1]
- Updated dependencies [6ab96b9]
- Updated dependencies [5245735]
- Updated dependencies [88f9f26]
  - @momoi-labs/kiso@1.12.1

## 0.34.0

### Minor Changes

- d2cee73: ConsoleShell takes an optional `status` node and shows it in the header, directly left of the account menu. Kiso adds `.app-shell-status` for that slot: it keeps the status and the account trigger at full size, and on phones the breadcrumb clips instead of running under the status.
  
  The collapsed sidebar rail in the inset app shell is now narrower by the outer gap, so the rail and the gap together match the non-inset rail. Its icons, rail mark and toggle sit centred between the screen edge and the main panel, instead of leaving a wider margin on the panel side.

### Patch Changes

- Updated dependencies [d2cee73]
  - @momoi-labs/kiso@1.12.0

## 0.33.0

### Minor Changes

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

### Patch Changes

- Updated dependencies [e8ce953]
- Updated dependencies [86b6e98]
  - @momoi-labs/kiso@1.11.0

## 0.32.0

### Minor Changes

- 50e1a2c: Make the shell layout's brand placement available in the packages.
  ApplicationShell takes `brandMark`, which keeps the brand's mark in the
  collapsed rail as the expand control, and `shellLayout`, which gives the Header
  and the sidebar header one bar height, starts the brand at the brand inset,
  moves the primary action below the bar, and puts the brand in a floating
  Header. The CSS adds `.sidebar-rail-mark`, `.sidebar-rail-open`,
  `.sidebar-actions`, `--app-shell-brand-inset` and `--app-shell-bar-height`.

### Patch Changes

- Updated dependencies [50e1a2c]
  - @momoi-labs/kiso@1.10.0

## 0.31.1

### Patch Changes

- 8392fc8: ThemeSelector and AccentSelector rows no longer add their own 8px padding.
  In a header the row made the bar taller than `--header-min-height`. The host
  now sets the inset; a sidebar footer keeps the inline inset of its nav items.
- Updated dependencies [246d7ad]
  - @momoi-labs/kiso@1.9.1

## 0.31.0

### Minor Changes

- 60c29b7: Add the `pine` accent: a deep green ink and fill with a sage step, warmer and
  greener than `teal`. Neutrals stay unchanged. The `kiso-tokens` crate gains
  `PINE_LIGHT` and `PINE_DARK`, and the tui-kiso theme picker lists the accent.

### Patch Changes

- Updated dependencies [60c29b7]
  - @momoi-labs/kiso@1.9.0

## 0.30.1

### Patch Changes

- 8be9c81: Remove the thin lines across Pixel panels, the floating Header and controls at fractional browser zoom, such as 80%, 110% or a 1.75 device pixel ratio. Panels and the floating Header now paint their Pixel fill as one shape in the `.panel-shadow` layer, which gains a second empty span. Native markup without that span keeps the older fill. Controls and navigation items paint their fill from overlapping layers, so no edge falls between two of them.
- Updated dependencies [8be9c81]
- Updated dependencies [6047529]
- Updated dependencies [fcfaa79]
- Updated dependencies [5476f23]
- Updated dependencies [6fefce0]
- Updated dependencies [67ef0e9]
- Updated dependencies [e894a4a]
- Updated dependencies [6e822e5]
- Updated dependencies [a447950]
- Updated dependencies [41ab37d]
- Updated dependencies [595570c]
- Updated dependencies [1277161]
- Updated dependencies [62601f2]
- Updated dependencies [fce512d]
- Updated dependencies [a84a8d6]
  - @momoi-labs/kiso@1.8.1

## 0.30.0

### Minor Changes

- 232e06c: A floating Header now follows `data-shadow-style` like a panel. Hard and Soft cast the panel shadow with Square, Rounded, Asymmetric, Pixel, Manga and Brush geometry, and None removes it. Before, Pixel corners clipped the shadow away and the other contours kept a fixed contact shadow. With Manga and Brush borders a floating Header now draws its whole ink contour.
  
  The React `Header` renders the `.panel-shadow` paint layer as its first child. A native floating header needs the same child for a shaped shadow; see `kiso/docs/tokens.md`. If your CSS targets the first child of a Header, select past `.panel-shadow`.
  
  `GridPane` renders the same paint layer, so a pane in a `PaneGrid` casts Hard and Soft shadows under Pixel, Manga and Brush. Before, those panes had no shadow with shaped corners.
  
  Under Pixel corners, the hover fill of a navigation item steps its corners like the panel around it.

### Patch Changes

- Updated dependencies [232e06c]
  - @momoi-labs/kiso@1.8.0

## 0.29.0

### Minor Changes

- 386a302: Add the Site page pattern and its components: SiteSection (with SiteSectionHead, SiteSectionBody and SiteSectionFoot), SiteHeader, SiteHeading, SiteFooter, FeatureGrid, FeatureList, WindowFrame and PerspectiveStack. Sections take a default, inverse or accent tone, a glow, and a stack, center, split, row or grid layout; SiteHeader sticks, follows the band under it and folds into a menu or hides its links below 760px. WindowFrame gains terminal marks.
  
  Add three token axes beside the accent: `data-neutral="zinc"` for a cool, near-black canvas, `data-primary="contrast"` for a main action in the text color, and `data-typeface="dm-sans"` with the new `--type-weight-heading`. The AA gate checks every combination.
  
  CodeBlock gains `prompt`, a marker Copy leaves out, and `wrap`, with Copy as an icon beside the code. Chart gains `layout="spark"`, `headline` and `defaultPinned`. Tabs gains `variant="pills"` and a `keyHint` on each trigger.

### Patch Changes

- Updated dependencies [a16b925]
- Updated dependencies [28a8c55]
- Updated dependencies [386a302]
  - @momoi-labs/kiso@1.7.0

## 0.28.0

### Minor Changes

- 1ea6579: Add the `snes` accent, four new background decks, a glass panel fill, and a floating header variant.
  
  The `snes` accent is the Super Nintendo theme: a purple ramp over warm beige neutrals in light mode and warm graphite neutrals in dark mode. Like `nocturne` it restates the neutral roles. The `kiso-tokens` crate gains the accent.
  
  Four background decks join the shell canvas and work under every accent: `checker`, `stripes`, and `rings` ink from border tones, and `glow` washes in the active accent ramp. A new `data-panel-fill="glass"` value fills panels at a lower translucency with a backdrop blur; logs keep their solid dark terminal.
  
  `Header` and `ApplicationShell` gain a `floating` variant: the bar detaches from the page edges with a margin, rounded corners, and a contact shadow, and stays pinned below the viewport top while content scrolls behind it.
  
  The `bevel` border style now paints light from above and a soft cast below instead of dark on both edges.
  
  Header gains Compact, Default, and Editorial sizes independent of its variant. The gallery exposes header size in the component example and Appearance settings.

### Patch Changes

- Updated dependencies [57ef7a4]
- Updated dependencies [b16f6c3]
- Updated dependencies [ce59b85]
- Updated dependencies [1ea6579]
  - @momoi-labs/kiso@1.6.0

## 0.27.0

### Minor Changes

- d110113: Diagram edges now use four anchors per node, one in the middle of each side. Each edge takes the anchor pair with the shortest clear orthogonal path, and detours through a gutter or around a frame instead of crossing a card, a group title or a group that holds neither end. Edges of one kind on one anchor share a trunk and part at a dot. Labels keep off cards, titles, footers, borders, other labels and other edges. `DiagramEdge` gets `fromSide` and `toSide` to force a side.

### Patch Changes

- Updated dependencies [d110113]
  - @momoi-labs/kiso@1.5.1

## 0.26.0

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
- Updated dependencies [0abf8bb]
- Updated dependencies [89ee5be]
- Updated dependencies [40b4420]
- Updated dependencies [3097e08]
- Updated dependencies [a7d668c]
  - @momoi-labs/kiso@1.4.0

## 0.25.0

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

### Patch Changes

- Updated dependencies [619fc01]
- Updated dependencies [1d589a7]
- Updated dependencies [a41b53a]
  - @momoi-labs/kiso@1.3.0

## 0.24.0

### Minor Changes

- 580c85f: Add three accents: `plum`, `stone` (a warm gray in the paper's hue) and
  `steel` (a blue-gray). Under the gray accents, plain links are underlined at
  rest, because a gray link has about the color of muted text. The
  `kiso-tokens` crate gains the three accents, and the tui-kiso theme picker
  lists them.

### Patch Changes

- Updated dependencies [7f1c5e2]
- Updated dependencies [580c85f]
- Updated dependencies [a505ff7]
- Updated dependencies [76ccc3b]
  - @momoi-labs/kiso@1.2.0

## 0.23.0

### Minor Changes

- c15c54b: Add CodeBlock for read-only code, and syntax roles for highlighted code.
  
  - CodeBlock shows commands, values, configuration and line diffs in a panel, with an optional title, terminal mark and labelled Copy. Copy confirms with a Toast and falls back to a selection copy on plain HTTP.
  - `lineNumbers`, `added`, `removed`, `diff` and `collapse` add numbers, `+` and `−` markers with "Added line" and "Removed line" labels, and folded ranges.
  - `highlight` has CodeEditor's signature, so one highlighter paints examples and editors. Tokens may span lines.
  - Five syntax roles, `--color-code-comment`, `--color-code-keyword`, `--color-code-string`, `--color-code-constant` and `--color-code-name`, alias gated text roles. The AA gate checks them, and `.code-*` classes apply them. Data interfaces now allow highlighting with these roles only.
- dee3573: Add ScopeSwitcher, ScopeSegment and ScopeDestination: org, project and resource switchers for Header with an "All" choice, destinations, an optional filter, loading, error and empty states, and a compact popup below 700px.
- dc8be29: TimeRangeControl gets a live mode for monitoring consoles. A live value is a relative duration that follows the wall clock, or a paused absolute range. A pause button sits next to the range button. The popover shows the range on a draggable timeline over the retention, From and To fields that accept `now-15m`, times, and dates, a calendar when retention spans days, and the presets beside them. A polling `now` keeps edits. Both modes take `timeZone`, `locale`, and `labels` for every fixed string. Artifact mode, the default, is unchanged.
  
  Chart takes optional `timeZone` and `locale` for the axis, readout, and exact table. Without them it formats exactly as before.

### Patch Changes

- Updated dependencies [c15c54b]
- Updated dependencies [dee3573]
- Updated dependencies [cb076d2]
- Updated dependencies [465e787]
- Updated dependencies [dc8be29]
  - @momoi-labs/kiso@1.1.0

## 0.22.1

### Patch Changes

- 237da38: Fix the neutral Badge. `<Badge>` and `<Badge variant="neutral">` rendered only `class="badge"`, so the badge had no fill and took its parent's text color. They now apply `badge-neutral`, and `.badge-neutral` follows the Badge contract: text `--color-foreground`, background `--color-surface`, border `--color-border`.
  
  Visible changes:
  
  - `.badge-neutral` in plain HTML, such as `badge badge-neutral` or `badge badge-neutral badge-pill`, loses the `--color-secondary` fill and shows the surface fill and border.
  - `StatusBadge tone="neutral"` now renders `class="badge badge-neutral"` and shows the standard border.
  - Neutral count badges (`badge-neutral badge-count`) keep the `--color-secondary` fill. The DiagramFold and DiagramSection counts now get that fill too, where they showed bare text before.
  - `.badge-outline` now sets a transparent background, so `<Badge className="badge-outline">` keeps its outline look.
- Updated dependencies [237da38]
  - @momoi-labs/kiso@1.0.1

## 0.22.0

### Minor Changes

- 53a47fa: Chart, ChartLegend, BarGauge, Meter and Progress take a `labels` prop that
  localizes their fixed text, such as "Not collected", the summary column
  headers and the exact values disclosure. Chart passes its labels on to
  ChartLegend. The defaults keep the current English text.

### Patch Changes

- ae0a341: StatusBadge props now come from the shared spec in `crates/kiso-core`. The
  public types are unchanged.
- Updated dependencies [53a47fa]
- Updated dependencies [bae614e]
- Updated dependencies [6906cd7]
  - @momoi-labs/kiso@1.0.0

## 0.21.0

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

### Patch Changes

- Updated dependencies [0669d27]
  - @momoi-labs/kiso@0.26.0

## 0.20.0

### Minor Changes

- 7448630: Synchronized charts no longer stall on pointer moves. Only the inspected
  chart shows the floating readout and crosshair; the other charts with the
  same `syncId` draw a dashed line and dots at the same timestamp. A click or
  tap without a drag pins the timestamp across the group with its values, and
  a second click or Escape clears it. Enter or Space on a focused plot pins the
  sample inspected with the keyboard.

### Patch Changes

- Updated dependencies [7448630]
- Updated dependencies [4bc8010]
  - @momoi-labs/kiso@0.25.0

## 0.19.1

### Patch Changes

- Updated dependencies [ffa0947]
  - @momoi-labs/kiso@0.24.0

## 0.19.0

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

### Patch Changes

- Updated dependencies [543ea7e]
- Updated dependencies [d5d0243]
- Updated dependencies [93ac35a]
  - @momoi-labs/kiso@0.23.0

## 0.18.0

### Minor Changes

- c52ea50: Chart and ChartLegend accept any number of series. Slots 1 to 5 keep the
  validated palette. Slot 6 and later get a generated color in the same
  lightness band for each theme, starting with the hues between the palette's
  own. Generated colors are not checked for color-vision deficiency, so the
  numbered label and exact values carry identity.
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

- Updated dependencies [c52ea50]
- Updated dependencies [99b05a4]
- Updated dependencies [f9291d2]
- Updated dependencies [99b05a4]
  - @momoi-labs/kiso@0.22.0

## 0.17.0

### Minor Changes

- 9b24980: Add `ImagePreview`, `AudioPreview` and `DetailOption`. An option can now show
  an image thumbnail or a sound that plays from a button, and `DetailOption`
  lays out an illustrated option in a list the product owns, such as an
  autocomplete. In DetailSelect, Ctrl+Enter or Cmd+Enter plays the focused
  option's audio without choosing it; `isPlayPreviewKey` and
  `toggleAudioPreview` give other lists the same key. Previews never play by
  themselves, and one plays at a time.

### Patch Changes

- Updated dependencies [9b24980]
  - @momoi-labs/kiso@0.21.0

## 0.16.2

### Patch Changes

- 941ec52: Draw a diagram edge's trunk in the edge's line and tone when every edge that leaves the source agrees, so a single dotted edge is dotted end to end.

## 0.16.1

### Patch Changes

- e1973ba: ApplicationShell with `phoneNavigation="bottom"` now shows `primaryAction` in the header, after the brand, below 700px. Before, the menu button was hidden and neither the bar nor the More sheet held it, so a phone could not reach it. A menu passed as `primaryAction` opens from the header. From 700px the drawer and sidebar hold it as before.
- Updated dependencies [e1973ba]
- Updated dependencies [da2fa9d]
- Updated dependencies [6fc79f4]
- Updated dependencies [6460ce3]
  - @momoi-labs/kiso@0.20.3

## 0.16.0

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
- Updated dependencies [115a322]
- Updated dependencies [9118a27]
- Updated dependencies [47e44fd]
- Updated dependencies [b0dac0e]
- Updated dependencies [9f0f91f]
- Updated dependencies [3a06bac]
- Updated dependencies [e3b7a11]
- Updated dependencies [00d6ba8]
  - @momoi-labs/kiso@0.20.0

## 0.15.0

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

### Patch Changes

- Updated dependencies [28d8ed8]
  - @momoi-labs/kiso@0.19.0

## 0.14.0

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

- bf89a8c: Draw generic component icons with Lucide. Search, CommandPalette, Select,
  DetailSelect, ChipInput, Steps, ApplicationShell, AppShellPanelToggle,
  ThemeSelector, and TimeRangeControl now render Lucide icons in
  place of hand-drawn SVGs and text glyphs. `lucide-react` is already a peer
  dependency.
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
- Updated dependencies [435a61c]
- Updated dependencies [a4bdb91]
- Updated dependencies [974339e]
- Updated dependencies [59f8f78]
- Updated dependencies [8bb6a01]
- Updated dependencies [573ca6c]
- Updated dependencies [d896a20]
- Updated dependencies [45862a1]
  - @momoi-labs/kiso@0.18.0

## 0.13.0

### Minor Changes

- 9d84a7b: Add red, gold, and lime accents and make Momoi backgrounds follow the active accent.
- 8f92e5a: Let products virtualize LogView. `LogViewHandle` adds `getScrollElement()`,
  which returns the internal scroller to hand to a virtualizer such as TanStack
  Virtual. Follow-tail no longer pulls back a reader who leaves the end in small
  steps while a virtualized body re-renders its rows. The LogView contract
  explains how to compose a virtualized body.

### Patch Changes

- Updated dependencies [9d84a7b]
- Updated dependencies [8f92e5a]
  - @momoi-labs/kiso@0.17.0

## 0.12.0

### Minor Changes

- 843c554: Add generic guided-input controls, 56px sizes, plain headers, and the Tangerine accent in both themes.
  
  With `data-frame-scope="all"`, Square corners now also square controls,
  switches included, and Manga and Brush draw controls with the panels' irregular
  contour instead of a compact outline.
- b98c6b8: Slide the selection marker of Tabs, Segmented tracks, ThemeSelector buttons,
  Sidebar navigation and Navigation rows to the newly selected item where CSS
  anchor positioning is supported. The resting look is unchanged. Other
  browsers, right-to-left layouts and reduced motion keep the instant change.

### Patch Changes

- Updated dependencies [843c554]
- Updated dependencies [b98c6b8]
  - @momoi-labs/kiso@0.16.0

## 0.11.1

### Patch Changes

- 6e7f47d: Fill table and form frames to their contours, retain Pixel panel bands and
  overlays, and respect control frame scopes.
- Updated dependencies [6e7f47d]
  - @momoi-labs/kiso@0.15.2

## 0.11.0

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

### Patch Changes

- 74d3267: Add canvas backgrounds, Pixel, Manga and Brush frames, and independent outer
  and inner appearance scopes. Include accent paper, drawing guides, pattern
  placement and translucent panels for the drawing-sheet compositions.
  
  Extend expressive fills, footers and shell headers to their painted contours.
  Keep native select options readable and retain their arrows with Pixel frames
  and control marks.
- Updated dependencies [e372c90]
- Updated dependencies [74d3267]
  - @momoi-labs/kiso@0.15.0

## 0.10.0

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

### Patch Changes

- Updated dependencies [1274be4]
  - @momoi-labs/kiso@0.14.0

## 0.9.0

### Minor Changes

- dc26213: Add FilterInput with continuous typing, editable filter segments, IN lists,
  and nested logical groups while preserving ChipInput.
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
- b86a06d: Stop FilterInput autocomplete from deleting malformed input. Suggestions no
  longer drop text after an unexpected character or repair malformed IN lists.
- 48f0c27: Make ThemeSelector a radio group with arrow-key selection and one tab stop.
- 19b8dbd: Use the normal-text foreground role for small labels, placeholders, and chip
  syntax, and clarify the subtle role's contrast limits.
- af116bd: EmptyState renders with the hatch, as the `.empty.hatch` block in `ui.css`
  always intended. The React component never applied the class, so empty
  regions looked like plain cards.
- e25cba8: Preserve adjacent filter conditions during autocomplete and announce repeated
  changes. Fix selected suggestion description contrast.
- 3886a67: Keep Shift+Tab navigation from accepting ChipInput suggestions.

  Ignore ChipInput and CommandPalette shortcuts during IME composition, including
  legacy composition key events and Escape dismissal.

  Restore focus after chip edits, option additions, and removals, including when a
  controlled parent replaces the edited segment.

  Constrain Select menus to the available viewport height so long option lists can
  scroll on touch screens.

  Keep Splitter drags relative to the initial pointer position so grabbing an edge
  of its touch target does not jump the pane size.

- ab919ac: Keep empty ChipInput Enter from submitting forms and let Escape dismiss suggestions without losing the query.
- Updated dependencies [b63f071]
- Updated dependencies [df5391b]
- Updated dependencies [7cc19f1]
- Updated dependencies [0cbb61c]
- Updated dependencies [ccfecb8]
- Updated dependencies [19b8dbd]
- Updated dependencies [9edbbcc]
- Updated dependencies [4c8ea69]
- Updated dependencies [dc26213]
- Updated dependencies [49159e3]
- Updated dependencies [cd5356e]
- Updated dependencies [06e2899]
- Updated dependencies [e25cba8]
- Updated dependencies [2fc2e12]
  - @momoi-labs/kiso@0.13.0

## 0.8.1

### Patch Changes

- 010f82c: Include the gallery's border, corner, and mark settings in the package stylesheet
  so copied appearance attributes work without gallery files. Keep default styles,
  create decorative overlays only when needed, and apply reduced motion settings
  outside the gallery.
- Updated dependencies [010f82c]
  - @momoi-labs/kiso@0.12.0

## 0.8.0

### Minor Changes

- 8409c6e: Add `AccentSelector`, a controlled selector for the accent, plus the `accents`
  list and `Accent` type. Named pills choose; a live preview below them shows the
  selected accent applied. The application applies `data-accent` to the document
  root the way it applies `data-theme`.
- adee404: Add StepList and StepBar for a run a machine walks and a person reads. StepList
  is one row per step with a state, a label, and a timing on a rail that fills as
  the run advances; put it in a Split with the selected step's LogView beside
  it. StepBar is the same run as one segment per step, for a summary tab, a
  table cell, or a toast. Evidence and decisions are in issue #98.
- 0f3f06c: Add Form and FormActions with optional status messages and sticky actions
  for page and panel scrolling.

### Patch Changes

- Updated dependencies [8709e57]
- Updated dependencies [34005f7]
- Updated dependencies [65bb111]
- Updated dependencies [adee404]
- Updated dependencies [0f3f06c]
  - @momoi-labs/kiso@0.11.0

## 0.7.0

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

### Patch Changes

- Updated dependencies [569f8ea]
  - @momoi-labs/kiso@0.10.0

## 0.6.1

### Patch Changes

- 4468ce8: republish ApplicationShell topbar after npm staged 0.6.0

  Trusted publishing staged @momoi-labs/kiso-react@0.6.0 with provenance but
  the registry never finalized that version (E409 on retry). Ship 0.6.1 with the
  same topbar layout so consumers can install from npm.

## 0.6.0

### Minor Changes

- 8da2ca0: ApplicationShell `layout="topbar"` for single-surface chrome without a sidebar

  Single-page products need the shared shell API with brand and primary action in
  the top bar, not a permanent rail. Topbar mode omits Sidebar, rejects
  navigation/footer at the type level, and uses `.app-shell[data-layout="topbar"]`
  for one main column at every width. Default remains sidebar.

### Patch Changes

- Updated dependencies [8da2ca0]
  - @momoi-labs/kiso@0.9.0

## 0.5.0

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

### Patch Changes

- Updated dependencies [7421123]
- Updated dependencies [b0e9f03]
- Updated dependencies [87775cb]
  - @momoi-labs/kiso@0.8.0

## 0.4.1

### Patch Changes

- fb71070: Stop Google Fonts from breaking CSS compilation when styles are flattened.

  `ui.css` no longer `@import`s fonts. Nested after `tokens.css`, that import
  landed mid-sheet in Next.js and failed the `@import` must precede all rules
  rule. `@momoi-labs/kiso-react/styles.css` now leads with the fonts `@import`.
  Consumers of `ui.css` alone load Inter and JetBrains Mono themselves.

- Updated dependencies [fb71070]
  - @momoi-labs/kiso@0.7.1

## 0.4.0

### Minor Changes

- fc586b2: Add the React compositions that the self-host console had to own locally.
  FormField now accepts any control and wires its help and validation. Toasts and
  useToast manage notifications raised below the provider. ApplicationShell
  builds the shared frame from product-owned destinations and slots.

### Patch Changes

- Updated dependencies [fc586b2]
  - @momoi-labs/kiso@0.7.0

## 0.3.0

### Minor Changes

- 0074e57: Add the console layout patterns that existed only in `ui.css`: AppShell,
  Split / Pane / Splitter, LogView, Stat, KV, Dot and Separator.

  Splitter owns the pane size and is a real `separator`, so the divider can be
  moved with the arrow keys and not only dragged. LogView owns its scroller and
  follows the tail, so consumers do not each rebuild that. Dot spells status as a
  `variant` prop, the way Badge already does, rather than as utility classes.

- 8f2ebff: Export the components the gallery demonstrated but the package never shipped:
  Textarea, Search, Select, Switch, ValidationMessage, EmptyState, Header,
  PageHeader, Sidebar, Navigation, Breadcrumb, Link, Pagination, Tabs, Alert,
  Spinner, Skeleton, Toast, Drawer, Popover, DropdownMenu, Tooltip, and
  CommandPalette. Dialog comes with them, because Drawer is a Dialog moved to an
  edge and the task dialog had no export either.

  Navigation, Sidebar, and Link stay out of routing: the product marks the
  current destination with `active` and passes `asChild` for its own link
  component. CommandPalette is controlled and owns the overlay, focus, and its
  Arrow, Enter, and Escape keys; the product owns the shortcut that opens it and
  the filtering behind it.

### Patch Changes

- 04f6d81: Stop the dialog surface from showing two scrollbars on content that fits. The
  corner marks are drawn outside the surface, so `overflow-y: auto` on the same
  element had something to scroll to at every size. The surface is now a flex
  column and the content region scrolls.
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

- Updated dependencies [266747b]
- Updated dependencies [d716077]
- Updated dependencies [4b6b6bc]
  - @momoi-labs/kiso@0.6.0

## 0.2.0

### Minor Changes

- 8670908: Add BrandMark for decorative letters and SVG icons beside product names, with
  the momoi-labs TerminalIcon glyph. Document the component contract and preserve
  the existing CSS output.

### Patch Changes

- Updated dependencies [8670908]
  - @momoi-labs/kiso@0.5.0

## 0.1.0

### Minor Changes

- 7cd3e6c: Add React components backed by Kiso styles and Radix behavior, with typed exports
  and a stylesheet that loads the Kiso dependency.
