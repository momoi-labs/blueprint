# Kiso design tokens

Kiso tokens are a two-layer interface. `tokens/tokens.json` is the single DTCG
2025.10 source: `color.*` contains raw palette primitives, while `semantic.*`
names the roles a product needs. Components consume semantic colors only; they
must not use a primitive, a generated primitive variable, or a raw hex value.
If no semantic role fits, propose a role instead of bypassing this interface.

Install dependencies and build with Style Dictionary v5:

```sh
npm ci
npm run build
```

The build emits `tokens/build/tokens.css`, `tokens.json`, `tokens.d.ts`, and
`tokens.scss`. It also emits `crates/kiso-tokens/src/tokens.rs` for the
`kiso-tokens` Rust crate. That file holds every accent and mode resolved to
sRGB, for terminal and native UIs that cannot load CSS. See
[terminal interfaces](terminal-interfaces.md) for how a terminal uses it.

Each custom property is declared **once**, in `:root`. A role whose two themes
differ is emitted as CSS `light-dark()`, and the theme is chosen by
`color-scheme`:

```css
:root                { color-scheme: light dark; }
[data-theme="light"] { color-scheme: light; }
[data-theme="dark"]  { color-scheme: dark; }
```

So the default — no `data-theme` attribute on `<html>` — follows the operating
system, with no media query and no JavaScript. An explicit choice flips one
property. See [Theme](patterns/settings.md#theme) for the full contract.

Import `tokens.css`; application CSS should need no raw color values.

```css
@import "../../tokens/build/tokens.css";

.panel {
  color: var(--color-foreground);
  background: var(--color-surface);
  border: 1px solid var(--color-border);
}
```

## Semantic colors

The dark theme draws its surfaces from a dedicated warm dark ramp
(`color.dark.*`), not from the tail of the light ramp: one hue family for both
themes, with layer spacing that lets the sidebar sink below the canvas and the
card lift above it. The accent is split into two roles. The **ink**
(`accent.base`, flowing into `link` and `focus`) is the text-eligible lilac for
links, focus rings, and active indicators. The **fill** (`primary` and its
hover and surface tints) is the deep violet behind `primary-foreground`,
never text on dark.

| Role | Meaning and use | Dark primitive | Light primitive |
| --- | --- | --- | --- |
| `background` | Application canvas; never text. | `dark.900` | `neutral.200` |
| `surface` | Cards, panels, and table rows. | `dark.800` | `neutral.100` |
| `elevated-surface` | Menus, popovers, and dialogs. | `dark.700` | `white` |
| `foreground` | Primary text and content that must carry the strongest hierarchy. | `dark.100` | `neutral.900` |
| `muted-foreground` | Secondary text and labels. It remains normal-text eligible. | `dark.400` | `neutral.600` |
| `subtle-foreground` | Large supporting text and non-text graphics where the surface provides 3:1 contrast; never small text. | `dark.450` | `neutral.500` |
| `border` | Dividers and control outlines; never text. | `dark.600` | `neutral.300` |
| `primary` | The primary fill: primary buttons, solid badges, checked controls, the brand mark. Not text-eligible on dark. | `#684bb5` | `#5b3fc4` |
| `accent` | Secondary emphasis and highlights, not the page's main action. | `accent.300` | `accent.800` |
| `success` | Positive or completed state. | `status.success` | `status.success` |
| `warning` | Caution or a condition needing attention. | `status.warning` | `status.warning` |
| `danger` | Error or destructive action. | `status.danger` | `status.danger` |
| `info` | Neutral informational state. | `status.info` | `status.info` |
| `focus` | Keyboard focus ring; never text. The light ink. | `accent.base` | `accent.base` |
| `disabled` | Disabled text and controls only. | `dark.600` | `neutral.400` |

### Fills and their foregrounds

A filled control needs a text colour of its own. Without one it inherits the
page foreground, the fill loses its contrast, and the control degrades into an
outline — which is how a violet design system ends up rendering grey.

| Role | Meaning and use | Dark primitive | Light primitive |
| --- | --- | --- | --- |
| `primary-foreground` | Text and icons on a `primary` fill. | near-white `#f7f5fe` | `white` |
| `primary-hover` | `primary` fill on hover. | `#7458c3` | `accent.800` |
| `danger-foreground` | Text and icons on a `danger` fill. | `dark.950` | `white` |
| `secondary` | Neutral button fill, range track, count badge; never text. | `dark.700` | `neutral.300` |
| `secondary-foreground` | Text on a `secondary` fill. | `foreground` | `foreground` |
| `secondary-hover` | `secondary` fill on hover; never text. | `dark.600` | `neutral.400` |
| `selected` | Selected row, active nav item, highlighted result; never text. One step past `accent-surface-hover`, so selection and hover stay apart. | `#49406d` | `accent.300` |
| `selected-foreground` | Text on a `selected` fill. | `foreground` | `foreground` |

`primary-foreground` is near-white (`#f7f5fe`) on the deep violet fill in both
themes; the fill no longer flips to a light lilac on dark, so the foreground
no longer inverts. `danger-foreground` still inverts with its fill: white on
the light-theme red, near-black on the dark-theme salmon. Both are gated at
4.5:1 **against their own fill**, not against a surface.

### Component surfaces

| Role | Meaning and use | Dark primitive | Light primitive |
| --- | --- | --- | --- |
| `card` | Panel and card fill. Alias of `surface`. | `dark.800` | `neutral.100` |
| `card-foreground` | Text on `card`. Alias of `foreground`. | `foreground` | `foreground` |
| `popover` | Menus, dialogs, palette. Alias of `elevated-surface`. | `dark.700` | `white` |
| `popover-foreground` | Text on `popover`. Alias of `foreground`. | `foreground` | `foreground` |
| `muted` | Recessed fill one step off `card`: table headers, card footers, segmented tracks. | `dark.700` | `neutral.200` |
| `sidebar` | Application shell navigation column. | `dark.950` | `neutral.100` |
| `sidebar-border` | Divider between sidebar and content. Alias of `border`. | `border` | `border` |
| `disabled-surface` | Fill of a disabled control. | `dark.800` | `neutral.200` |
| `skeleton` | Loading placeholder fill. | `dark.700` | `neutral.300` |
| `overlay` | Scrim behind a modal layer. | `black` at 60% | `black` at 40% |

### Lines, tints, and state

| Role | Meaning and use | Dark primitive | Light primitive |
| --- | --- | --- | --- |
| `border-strong` | Hover outlines, switch tracks, gridlines, corner marks; never text. | `dark.450` | `neutral.500` |
| `input` | Form control outline at rest. Alias of `border`. | `border` | `border` |
| `corner-mark` | Corner registration marks. Alias of `border-strong`. | `border-strong` | `border-strong` |
| `hatch` | Hatch stripe over a region that is not data. | `dark.700` | `neutral.300` |
| `accent-surface` | Faintest accent tint: row hover, ghost hover; never text. | `#2d2843` | `accent.50` |
| `accent-surface-hover` | Accent tint one step stronger; never text. | `#3a3356` | `accent.200` |
| `ring` | Focus ring, active drag handle. Alias of `focus`. | `focus` | `focus` |
| `link` | Inline and standalone links. The light ink: alias of `accent.base`, text-eligible where the `primary` fill is not. | `accent.base` | `accent.base` |
| `shadow-hairline` | Shadow colour for a resting control's contact line. | `black` at 30% | `black` at 5% |
| `shadow-contact` | Shadow colour for separated and floating layers. | `black` at 40% | `black` at 8% |

`border-strong` and `corner-mark` are non-text roles but are gated at 3:1
against every surface: a registration mark that cannot be seen is not a mark.

### Syntax roles

Five text roles color highlighted code in
[CodeBlock](components/code-block.md) and
[CodeEditor](components/code-editor.md). Each aliases a gated text role, so
it follows the theme and, for `code-name`, the accent. Unmarked code keeps
`foreground`.

| Role | Meaning and use | Alias |
| --- | --- | --- |
| `code-comment` | Comments and diff headers. | `muted-foreground` |
| `code-keyword` | Keywords and control flow. | `info` |
| `code-string` | Strings. | `success` |
| `code-constant` | Numbers, booleans, constants and command options. | `warning` |
| `code-name` | Variables and keys. | `accent` |

### Highlighter colours

The `--syntax-*` tokens color a highlighter's scope classes inside a
CodeBlock; see [CodeBlock](components/code-block.md#highlighter-classes).
They are one fixed palette per theme and do not follow the accent.
`scripts/check-contrast.mjs` gates each at 4.5:1 on background, surface,
elevated surface and sidebar, in both themes and every accent and neutral.

| Token | Meaning and use | Dark | Light |
| --- | --- | --- | --- |
| `--syntax-keyword` | Keywords, control flow and storage words. | `violet-400` | `violet-700` |
| `--syntax-string` | String literals. | `pine-400` | `#1c684f`, `pine-700` 10% darker |
| `--syntax-comment` | Comments. | `muted-foreground` | `muted-foreground` |
| `--syntax-number` | Numbers and language constants. | `tangerine-400` | `#854c01`, `tangerine-700` 10% darker |
| `--syntax-function` | Function and macro names. | `cobalt-400` | `#2059aa`, `cobalt-700` 10% darker |
| `--syntax-type` | Type and class names. | `plum-400` | `plum-700` |
| `--syntax-operator` | Operators. | `foreground` | `foreground` |
| `--syntax-punctuation` | Brackets, separators and terminators. | `muted-foreground` | `muted-foreground` |

### Status fills

Each status role gains a tinted fill and an outline, both the status hue at low
alpha. No status introduces a second hue.

| Role | Dark | Light |
| --- | --- | --- |
| `success-surface`, `warning-surface`, `danger-surface`, `info-surface` | status hue at 12% | status hue at 10% |
| `success-border`, `warning-border`, `danger-border`, `info-border` | status hue at 35% | status hue at 30% |

`success-on-dark`, `warning-on-dark`, `danger-on-dark`, and `info-on-dark` are
theme-invariant on purpose. They are for surfaces that stay dark in both
themes — log views and terminals — which cannot follow `color-scheme`, so their
text cannot either.

Use `foreground` for default reading, `muted-foreground` when content is
secondary but still needs normal-text contrast, and `subtle-foreground` only
for large supporting copy or non-text graphics on surfaces that provide at
least 3:1 contrast. Use `primary` for the fill of the action that drives the
current task; use `link` for anything that reads as a
link or an active indicator, because the fill is not text-eligible on dark.
Use `accent` to draw secondary attention without creating another primary
action.

The semantic aliases deliberately point at different primitives by theme.
Status primitives and `accent.base` are themselves mode-aware, so the same
semantic role preserves its meaning and contrast rather than preserving a
literal color. `border-strong` and `subtle-foreground` sit on `dark.450` on
dark because `dark.500` misses the 3:1 non-text and large-text gates on
`dark.800` and `dark.700`; they share a step on dark exactly as they share
`neutral.500` on light.

## Accents

The accent is a second axis over the same custom properties, orthogonal to the
theme. Seventeen accents ship: `violet` (the default), `terracotta`, `teal`,
`cobalt`, `nocturne`, `tangerine`, `red`, `gold`, `lime`, `plum`, `stone`,
`steel`, `snes`, `pine`, `blueprint`, `aresta`, and `noren`. Each accent sets its own ink, button
fills, hover colors and selection tint. In dark mode, teal and plum use
dark labels on bright fills. Terracotta and cobalt keep pale labels on
deep fills.
`color.accent.*` is the *active* ramp: an alias layer that points at violet by
default.

`nocturne` is different in kind. It is the marketing site's palette: the
muted indigo ramp and ink (`color.nocturne.*`, at about 60% of violet's
chroma) over cool slate neutrals (hue 278) instead of the warm
ones. It is the one accent that restates the neutral roles, surfaces, text,
borders, and neutral fills alike, because the slate is the palette, not a
tint on it. A hue accent nested inside a nocturne container keeps the slate
and changes only the accent. Its surface, text, and accent values are the
site's own, gated like every other accent; the roles the site never named are
Kiso's lightness in the slate hue.

`snes` is the Super Nintendo theme: a purple ramp (`color.snes.*`) over warm
beige neutrals in light mode and warm graphite neutrals in dark mode. Like
`nocturne` it restates the neutral roles. The `checker`, `glow`, `stripes`
and `rings` background decks work under every accent; `glow` tints to the
active accent ramp. `glow`, `stripes`, and `rings` honour Background strength, so a sparse page can
keep it as a soft wash instead of a strong wash against empty paper.

An accent is chosen with `data-accent` on `<html>`, or on any container:

```html
<html data-accent="teal">
```

No attribute means violet. The build emits one `[data-accent="<name>"]` block
per accent from the `accent.<name>` group in `tokens/tokens.json`. That block
restates only the roles that follow the hue:

- the active ramp, `--color-accent-50` to `--color-accent-950` and
  `--color-accent-base`, remapped to the named ramp;
- the raw-hex dark fills: `primary`, `primary-hover`, `primary-foreground`,
  `accent-surface`, `accent-surface-hover`, and `selected`;
- every role that reads a remapped property, such as `link`, `focus`, `ring`
  and `accent`. A `var()` in a custom property resolves where the property is
  declared, so without this a container would keep the `:root` ink. The build
  adds these from the `:root` declarations; they are not in `tokens.json`.

The neutral roles are not restated. The warm grey carries the interface under
every hue accent, and only the accent changes: a teal product and a violet
product share the same canvas, text, and borders. Tinting the neutrals toward
the hue was tried and rejected; at any visible strength it reads as a filter
over the screen rather than as a colour choice.

Values inside the block still use `light-dark()`, so accent and theme compose
without a cross product. Seventeen accents and two themes need seventeen blocks.
Nesting resets cleanly: a `data-accent="violet"` container inside a teal page
is violet again.

Chart series do not follow the accent. `chart-1` is pinned to the violet ink
because a terracotta, teal, or cobalt series collapses into the warning, success,
or info series; see [Categorical chart colors](#categorical-chart-colors).
Status roles do not follow it either. The `red` accent keeps the palette used
by Ficou Combinado. Its primary fill is close to danger in both themes. Use
explicit action labels to distinguish primary and destructive actions; color
alone cannot convey their intent.

`gold` uses a golden yellow primary fill (`#f2c438`); `lime` uses a neon lime
fill (`#b8f536`). Both keep dark button text in both themes. Links, focus rings,
charts and thin selection marks use separate accent ink to remain readable.
Their hues sit near Warning and Success. Keep status labels and icons so
color alone does not carry meaning.

`stone` and `steel` are the gray accents. `stone` is a warm gray in the
paper's hue: a dark ink fill in light, and a light stone fill with dark text in
dark. `steel` is a blue-gray with enough chroma to read apart from stone. A gray
link has about the colour of `muted-foreground`, so under either accent plain
links (`a` without a class, and `.link`) carry an underline at rest.

`pine` is the sewa brand green: a deep green ink and fill, with a sage step. In dark the
fill is sage (`#a7c97a`) with dark text, and the ink is a lighter sage (`#c2dca0`). Its hue is warmer and greener than `teal`, so the two read as
different accents side by side. Neutrals stay unchanged.

`blueprint` is a technical drawing sheet. Light is blue ink (`#243b53`) on a
warm off-white sheet (`#e9e9e1`). Dark is pale ink (`#d8e4f0`) on saturated navy
(`#192a41`). Like `nocturne` and `snes` it restates the neutral roles, and it is
the one accent that restates every status role, so that success, warning and
danger sit in the same ink family. Borders and the grid role (`hatch`) are blue,
never neutral grey. The accent ramp points at cobalt; `accent.base` is its own
ink. `shadow-hairline` is transparent, so a resting control has no blurred
shadow.

`aresta` follows the Aresta Omarchy themes and macOS System Settings. The
fill is Apple system blue (`#0066d6` light, `#0a6fd9` dark) with white labels.
Pair it with `data-neutral="aresta"` for the white window (`#ffffff`) and
`#f4f5f5` sidebar in light, or `#1e1e1e` and `#292929` in dark, and with
`data-visual-style="aresta"` for the floating sidebar, solid active pill and
grouped settings cards.

`noren` pairs cedar by day with steel-indigo by night. In light, the fill is
deep cedar (`#514436`) with white labels, the ink is `#584a3c` and the accent
surface is linen (`#e6e0d5`). In dark, the fill is steel-indigo (`#375a78`)
with pale labels, the ink is `#a4c9e7` and the accent surface is `#27374a`. Its
ramp changes with the theme too: `color.noren.*` points at stone in light and
steel in dark, so solid chrome and text selection follow the same split. It is
designed for warm neutrals such as `data-neutral="snes"`; the accent alone
leaves the neutrals unchanged. As under `stone` and `steel`, plain links carry
an underline at rest. On the default neutrals, accent paper in light darkens
`subtle-foreground` one step to keep 3:1 on the linen.

`noren` also restates danger. Light keeps the default red (`#ad2f29`). In dark,
the default salmon turns muddy on warm charcoal, so danger is a crimson rose
(`#f57a93`) on an opaque plum surface (`#3a222a`), with its border at 30%.

Applications own the choice and its persistence, exactly as with the theme.
Use [AccentSelector](components/accent-selector.md) for the control.

## Neutrals, primary action and typeface

Three more axes work like the accent: one attribute on `<html>` or a
container, one emitted block each, and any combination with any accent and
theme. Their blocks come after the accents, so on the same element a neutral
replaces an accent's own canvas and a primary style replaces its fill.

```html
<html data-theme="dark" data-accent="gold" data-neutral="zinc" data-primary="contrast" data-typeface="dm-sans">
```

| Attribute | Values | What changes |
| --- | --- | --- |
| `data-neutral` | none (warm), `zinc`, `snes`, `polygon`, `tinted`, `aresta` | Canvas, surfaces, text, borders and the other neutral roles. `zinc` is cool and deeper: `#09090b` canvas and `#a1a1aa` muted text in dark, `#f4f4f5` canvas in light. `snes` takes the warm gray surfaces of the `snes` accent. `polygon` is a cool blue-gray. `tinted` derives ink, borders and dark surfaces from the hue of the current accent, so one neutral fits any accent. It never changes `primary`, `link`, `selected` or the accent ramp. |
| `data-primary` | none (accent), `contrast` | The main action. `contrast` paints `--color-primary` in the text color with the canvas color on it: a white button on a dark page. Links and focus keep the accent. |
| `data-typeface` | none (Inter), `dm-sans` | `--font-heading`, `--font-body` and `--type-weight-heading`. `dm-sans` uses DM Sans with medium headings. Mono stays JetBrains Mono. |

`--type-weight-heading` is semibold by default. Heading classes and site
headings read it, so a typeface can lighten every heading at once.

The product loads the font files. `@momoi-labs/kiso-react/styles.css` loads
Inter, DM Sans and JetBrains Mono.

A neutral wins over the neutral roles of an accent that restates them, so
`data-accent="snes" data-neutral="polygon"` uses polygon surfaces. Without
`data-neutral`, `snes`, `nocturne` and `blueprint` keep their own surfaces.

`tinted` computes its colors with CSS relative color syntax in OKLCH, inside
`@supports (color: oklch(from red l c h))`. Each role keeps a fixed lightness
and caps its chroma, then takes the hue of `--color-accent-500`. A browser
without relative color gets the cobalt result.

The [AA gate](#aa-gate) checks every accent with every neutral and primary
style, in both themes.

## AA gate

`scripts/check-contrast.mjs` is the build-time AA gate. In both dark and light
themes, for the default and for every accent, neutral and primary style
combination, it resolves the semantic aliases
and checks:

- `foreground`, `muted-foreground`, `link`, `accent`, `success`, `warning`,
  `danger`, `info`, and the five `code-*` syntax roles at **4.5:1** or better against `background`, `surface`,
  `elevated-surface` and `sidebar`. `link` is gated, not `primary`: since the ink/fill
  split, `primary` is the deep fill and is not text-eligible on dark, while
  the ink that links and indicators actually draw with is `link`;
- `subtle-foreground` at **3:1** or better against those surfaces, restricting
  it to large text and non-essential metadata;
- `border-strong` and `corner-mark` at **3:1** or better against those
  surfaces, per WCAG 1.4.11 for non-text boundaries;
- `focus` at **3:1** or better against `background` for visible focus rings;
- `primary-foreground` on `primary` and `primary-hover`,
  `danger-foreground` on `danger`, `secondary-foreground` on `secondary`,
  `selected-foreground` on `selected`, `card-foreground` on `card`, and
  `popover-foreground` on `popover`, all at **4.5:1** or better.
- the solid chrome ink for every accent: `accent-50` and `accent-200` on
  `accent-900` and `accent-950` at **4.5:1**, `accent-300` on those fills at
  **3:1**, and `accent-50` on `accent-700` at **4.5:1**.

The surfaces include `sidebar`. For `tinted`, the gate computes each role from
the accent the same way the CSS does.

`disabled` and `disabled-surface` are intentionally outside the gate because
inactive controls are exempt from WCAG 1.4.3. `background`, `surface`,
`elevated-surface`, `border`, and the tinted `*-surface` roles are not text
roles. Run the gate with:

```sh
node scripts/check-contrast.mjs tokens/tokens.json
```

## Control size is not touch target

`size.control.*` is the height of a single-line control. `size.touch.min` is
the WCAG 2.2 target-size minimum. They are separate tokens because they answer
different questions, and collapsing them is what makes a dense console look
like a toy.

| Token | Value | Use |
| --- | --- | --- |
| `--size-control-xs` | 24px | Inline table-row actions, dense toolbars. |
| `--size-control-sm` | 32px | Toolbars, segmented controls, compact forms. |
| `--size-control-md` | 36px | **The default.** Buttons, inputs, selects. |
| `--size-control-lg` | 40px | Primary calls to action, table row height. |
| `--size-touch-min` | 44px | Accessibility minimum — see below. |

`--size-touch-min` is applied **only** inside `@media (pointer: coarse)`, as a
`min-height` on top of a control size. Never as the control size itself.

```css
.btn { height: var(--size-control-md); }

@media (pointer: coarse) {
  .btn { min-height: var(--size-touch-min); }
}
```

Layout sizes: `--size-sidebar` (248px) is the shell navigation column;
`--size-content-max` (1280px) is the page width under `data-page-width="contained"`. Icon boxes are
`--size-icon-sm` (14px), `--size-icon-md` (16px, the default), and
`--size-icon-lg` (20px).

## Corners and appearance

Panels are square by default. `--radius-surface` is `0px`, and a panel's corner treatment
is a **corner mark** instead: two 1px ticks per corner, each lying along the
frame line it extends and stopping `--corner-mark-gap` short of it, so the mark
points at the corner without touching it.

| Token | Value | Meaning |
| --- | --- | --- |
| `--corner-mark` | `1` | Marks on (`1`) or off (`0`). Off marks also drop their inset, so they add no overflow to a scroll container around the panel. |
| `--corner-mark-tick` | 4px | Length of one tick. |
| `--corner-mark-gap` | 2px | Distance from tick end to the frame. |

Two ticks per corner, not four. A full cross puts its other two arms directly
on top of the 1px panel border, where they are invisible; dropping them halves
the paint and makes the hollow centre explicit rather than accidental.

The gap **is** the mark. Close it and this is just a thicker border.

Marks appear on panels by default. Applications can select another treatment
with the appearance attributes below.

The remaining radii only take the bite off controls:

| Token | Value | Use |
| --- | --- | --- |
| `--radius-xs` | 2px | Checkboxes, chart bars, the smallest controls. |
| `--radius-sm` | 3px | Extra-small buttons, focus-ring rounding. |
| `--radius-md` | 4px | **Buttons, inputs, menu items** — the control default. |
| `--radius-lg` | 5px | Segmented tracks and other control groups. |
| `--radius-full` | 9999px | Pills, dots, switches, avatars. |
| `--radius-surface` | 0px | **Panels, cards, tables, dialogs** by default. |

### Appearance attributes

Set these attributes on `<html>` so they also reach portalled dialogs and menus.
They ship in `@momoi-labs/kiso/ui.css`, which React's stylesheet imports.
No gallery CSS or JavaScript is required.

| Attribute | Values | Default when omitted |
| --- | --- | --- |
| `data-border-style` | `solid`, `none`, `rail`, `dash`, `bevel`, `double`, `base`, `offset`, `manga`, `brush` | Solid outline |
| `data-shadow-style` | `auto`, `none`, `hard`, `soft` | `auto`, the existing resting elevation and border cast |
| `data-chart-style` | `solid`, `pixel`, `halftone`, `rounded` | Solid chart treatment |
| `data-chart-line` | `straight`, `stepped`, `curved` | The chart style's line, otherwise `straight` |
| `data-chart-fill` | `none`, `dots`, `tint`, `squares`, `scanlines` | The chart style's fill, otherwise `none` |
| `data-chart-layout` | `standard`, `compact`, `split` | `standard` |
| `data-chart-legend` | `table`, `inline`, `sidebar` | `table` |
| `data-chart-palette` | `series`, `mono` | `series`, the five categorical colors. `mono` is the Blueprint exception; see [Categorical chart colors](#categorical-chart-colors) |
| `data-technical-text` | `sans`, `mono` | `sans`. `mono` sets caps labels, metadata, numbers, badges, table heads and chart text in the mono typeface |
| `data-control-style` | `flat`, `tactile` | `flat`. `tactile` gives buttons a 1px ink border, an inverse pressed state, a hard focus outline and a dashed disabled border |
| `data-progress-style` | `continuous`, `segmented` | `continuous`. `segmented` draws Progress and meter tracks as whole 6px blocks with 2px gaps; the fill rounds down to a whole block |
| `data-panel-labels` | `none`, `numbered` | `none`. `numbered` puts a running number before each card, pane and stat title, and a letter before each sidebar group |
| `data-corner-style` | `square`, `rounded`, `asym`, `pixel` | Square panels and existing control radii, or the legacy border style's radii |
| `data-corner-size` | `off`, `small`, `medium`, `large` | `medium` |
| `data-corner-marks` | `none`, `ticks`, `brackets`, `arcs`, `diagonal`, `dots` | `ticks` |
| `data-mark-size` | `small`, `medium`, `large` | `medium` |
| `data-visual-style` | `default`, `editorial` | `default` |
| `data-app-shell` | `default`, `inset` | `default` |
| `data-page-width` | `full`, `contained` | `full` |
| `data-page-align` | `start`, `center`, `end` | `start` |

Border, corner and panel shadow choices are independent. Border `none`
removes panel outlines, decorative edges and corner marks. An explicit `hard`
or `soft` shadow still draws without a border. Internal separators, control
borders, status rails and focus indicators stay intact.

`data-shadow-style` applies to cards, tables, dialogs, drawers, palettes, log
viewers, code blocks, inset shell content and a floating Header. It does not
change the default and plain Header variants, inputs,
buttons, badges, tiles, menus or tooltips. `none` removes panel elevation,
including interactive hover elevation. `hard` and `soft` replace resting
panel elevation with one neutral cast in `--color-shadow-contact`. They do
not recolor borders, including accent and status borders.

Direction follows the effective local border, including a node override:

| Border style | Light comes from | Shadow falls |
| --- | --- | --- |
| Side rail | the right | to the left |
| Weighted base | above | below |
| All others, including None | the top left | to the bottom right |

Hard uses a 3px offset and no blur. Soft uses the same offset with 8px
box-shadow blur, or an equivalent 4px Gaussian blur for a shaped contour.
Both follow Square, Rounded, Asymmetric, Pixel, Manga and Brush geometry.
Neither filters panel content or changes translucent interior fills. Marks
remain independent. Forced colors suppress projected shadows.

React panel components, including `GridPane`, include the empty paint layer
required for Pixel, Manga and Brush. Native HTML panels need the same child markup. A native
panel without this child still renders standard-corner shadows, but cannot
paint a shaped shadow. Under Pixel corners the last empty span paints the
panel fill as one shape, so fractional browser zoom shows no seams. A layer
without that span keeps the older banded fill:

```html
<div class="card" data-shadow-style="soft">
  <span class="panel-shadow" aria-hidden="true"><span><span></span></span><span></span></span>
  <!-- Panel content -->
</div>
```

For a native frame in React, use `<PanelShadow />` from
`@momoi-labs/kiso-react` as its first child. It has no focus target or pointer
handling. Keep overflow on the panel's inner scrolling region.

A floating Header is a panel for this setting. `auto` keeps its contact
shadow, except on Pixel, Manga and Brush contours, which have none. `hard`
and `soft` cast the panel shadow, and `none` removes it. The React Header
includes the paint layer. A native floating header needs the same child, in
the shell or outside it:

```html
<header class="topbar" data-variant="floating">
  <span class="panel-shadow" aria-hidden="true"><span><span></span></span><span></span></span>
  <!-- Header content -->
</header>
```

The layer stays hidden in the default and plain variants. The header stays
sticky, and its shadow paints inside the shell's main column. With
`data-frame-scope="outer"` the header keeps its plain box and a box shadow.

Omitting the attribute, or setting `auto`, preserves existing elevation.
Side rail, Weighted base and Offset keep their legacy border-colored cast.
Border and cast share `--color-border-strong`, or the explicit accent/status
ink, to avoid a light strip at their joint. Rounded and Asymmetric casts
follow the frame contour. Square Side rail and Weighted base retain their
3px inset bands, including with explicit shadows. The inset bands are border
decoration, not projected elevation.

Chart treatment is independent of border and corner choices, and has two
axes. The line changes Chart and Sparkline paths, ChartLegend line ends, and
gauge ends: straight segments, stepped stairs with square ends, or curved
lines with round ends. The fill changes the area under a line and the empty
part of Meter, Progress, BarGauge, and StepBar tracks: none, dots, a tint,
squares, or scanlines. A gauge value stays solid; tint leaves the track plain.

`data-chart-style` is a preset of both: Solid is straight and none, Pixel is
stepped and none, Halftone is straight and dots, and Rounded is curved and
none. `data-chart-line` and `data-chart-fill` override one axis, on the same
element or a containing one. Colors, gaps, sample positions, and measured
lengths stay the same. Set the attributes on `html` or a containing element;
React charts follow live changes. A Chart or Sparkline's `chartStyle`,
`chartLine` and `chartFill` props override the inherited treatment for that
component.

| Corner shape | Panel radius | Control radius |
| --- | --- | --- |
| `square` | 0px | 4px, or 0px with frame scope `all` |
| `rounded` | 16px | 8px |
| `asym` | 12px / 3px | 6px / 2px |

`data-corner-size` scales the radii selected by `data-corner-style`: `off`
sets them to zero; `small`, `medium`, and `large` use 0.5, 1, and 1.5 times
that style's radii. Square panels stay square at every size. With frame scope
`all`, Square controls are square too, switches included; otherwise they keep
4px unless the size is `off`. Size does not hide marks; use
`data-corner-marks="none"` for that. Border style `none` also suppresses marks
without changing the saved mark choice.

Rounded has one type with three sizes: small uses 8px panel and 4px control
corners, medium uses 16px and 8px, and large uses 24px and 12px.

Legacy `data-border-style="square"`, `"soft"`, `"round"` and `"asym"`
remain supported with their original radii. Set `data-corner-style` to override
those radii. An explicit corner choice is inherited through nested border
scopes. A nested border scope can restore an outline inside a frameless region.
The earlier corner values `soft` and `round` also retain their original radii.
The gallery uses a single Rounded choice with a separate size control.

Mark sizes set `--corner-mark-tick` to 2px, 4px, or 8px. `--corner-mark-gap`
stays 2px at every size, so a mark grows in length without moving away from
the corner. Every style draws a 1px line at every size, so curved brackets
and diagonals do not thicken as they grow. On a 1x display, curved brackets
draw a 1.25px line, because a 1px curve there fades to half tone where it
bends. Legacy `dots` keep their earlier
place on the corner. Border styles override the existing radius tokens.
The generated token defaults remain unchanged.

```html
<html lang="en" data-accent="terracotta" data-border-style="solid" data-corner-style="rounded"
  data-corner-size="small" data-corner-marks="arcs" data-mark-size="medium">
```

Keep scrolling on `.log-scroll`, `.table-scroll`, dialog bodies, and
`pre > code`. The outer frame owns the marks, which extend outside it.

### Frames, scopes, and backgrounds

Pixel classic (`data-corner-style="pixel"`) paints two steps at each corner.
Manga (`data-border-style="manga"`) and Brush (`"brush"`) own their contour
and ink stroke. They retain the saved corner choice but do not combine it with
another shape. Pixel uses a crisp outline; choose a standard corner to use
Dashed, Double, Side rail, Weighted base, or Offset.

| Attribute | Values | Default when omitted |
| --- | --- | --- |
| `data-frame-scope` | `outer`, `panels`, `all` | Existing panel and control styling |
| `data-mark-scope` | `outer`, `panels`, `all` | `panels` |
| `data-shadow-scope` | `outer`, `first`, `all` | `all` |
| `data-outer-border-style` | `inherit` or a border value | `inherit` |
| `data-outer-shadow-style` | `inherit`, `auto`, `none`, `hard`, `soft` | `inherit` |
| `data-outer-corner-style` | `inherit` or a corner value | `inherit` |
| `data-outer-corner-marks` | `inherit` or a mark value | `inherit` |
| `data-mark-clearance` | `normal`, `sheet` | `normal` |
| `data-background-style` | `solid`, `dots`, `grid`, `crosses`, `construction`, `guides`, `fibers`, `hatch`, `masu`, `koshi`, `ajiro`, `weave`, `momoi`, `momoi-repeat`, `enso`, `checker`, `glow`, `stripes`, `rings`, `screentone` | `solid` |
| `data-background-strength` | `quiet`, `visible` | `quiet` |
| `data-background-placement` | `inside`, `outside`, `both` | `both` |
| `data-diagram-background-style` | `inherit`, `solid`, `dots`, `grid`, `crosses`, `construction`, `guides`, `fibers`, `hatch`, `masu`, `koshi`, `ajiro`, `weave` | `inherit`: the page's background, or `dots` under `momoi`, `momoi-repeat`, `enso`, `rings` and `screentone` |
| `data-diagram-background-strength` | `inherit`, `quiet`, `visible` | `inherit` |
| `data-paper-tone` | `theme`, `accent` | `theme` |
| `data-frame-detail` | `small`, `medium`, `large` | `medium` |
| `data-panel-fill` | `solid`, `translucent`, `glass` | `solid` |
| `data-app-shell-outer` | `auto`, `full`, `compact`, `none` | `auto`: `full` from 700px, `none` below |
| `data-shell-bottom` | `default`, `fill` | `default` |
| `data-shell-bottom-style` | `none`, `fade` | `none` |
| `data-shell-right` | `default`, `fill` | `default` |
| `data-brand-stripe` | `accent`, `none` | `accent` |

Set these on `html`, alongside theme and accent. The outer choices apply to
inset AppShell main frames. Their children and portals retain the inner
choices from `data-border-style`, `data-corner-style`, `data-corner-marks`
and `data-shadow-style`.
A nested attribute can override its inherited inner choice.

With `data-corner-marks="ticks"` and `data-mark-clearance="sheet"`,
`AppShellMain` from `@momoi-labs/kiso-react` follows the outline of each panel
group. It draws an L at each exposed corner, including the ends of shorter
rows and columns. A gutter gets one short tick where it meets a straight
outer edge. Inside corners and internal gutters stay clear. A group is a
run of panels one grid gap apart, so a heading between two grids
starts a new group. A `data-frame="none"` block counts as one panel. Without
`AppShellMain`, every panel keeps its four corner ticks.

Frame scope `outer` removes inner panel decoration and uses standard control
corners. `panels` styles the outer frame and inner panels, with standard
controls. `all` also styles controls: fields, including ChipInput and
FilterInput boxes, and framed buttons. Native controls retain their rectangular
hit area. Pixel controls use smaller steps and drop their shadow, and
checkboxes and switches follow the steps too. A focused Pixel field thickens
its own stepped edge instead of drawing a separate ring. A navigation item
steps the corners of its hover fill. Manga and Brush draw
fields, framed buttons, Steps markers and switches with the panels' irregular
contour at control scale. The control's border is the ink, so state colors
still apply. A focused field turns its ink to the focus color; a focused
button or switch drops the contour and shows the standard ring. RadioGroup tiles and
FileDropzone use the full panel contour and panel marks, with their own
selection and error colors.

Shadow scope sets which panels cast the `data-shadow-style` shadow. `all`
casts it on every panel. `first` removes it from a card, table, log viewer,
marked block or code block that sits inside another panel. Dialogs, drawers
and palettes stay first-level panels. `outer` removes it from every panel and
keeps it on the inset shell frame and a floating Header. An explicit
`data-shadow-style` on a panel still applies in every scope.

Control-sized surfaces take the control contour too: BrandMark, Badge, Alert,
Lifecycle clusters, ChipInput chips, FilterInput groups, Skeleton, segmented
tracks, menus, popovers, tooltips, toasts, and the ThemeSelector and
AccentSelector frames. Each keeps its own radius token and colors. Asymmetric
shortens their opposite corners. Pixel cuts their corners and draws the steps
in the surface's own border color; Badge, extra-small buttons and Skeleton
text cap the steps at the medium size, as switch tracks do. Manga and Brush
draw them with the irregular control contour. Under Pixel, Manga and Brush,
menus, popovers, tooltips and toasts drop their shadow. Dialogs also drop
legacy elevation in these contours, but explicit panel Hard and Soft still
draw. A focused surface drops the contour and shows the standard ring.

Mark scope is independent. `outer` limits marks to inset shell frames;
`panels` includes inner panel frames; `all` adds compact internal guides to
fields, framed buttons and, with frame scope `all`, Steps markers. These internal guides avoid projecting into adjacent fields.
`none` hides marks, and Border None suppresses them without discarding the saved
selection. Incompatible curved marks on Pixel, Manga or Brush, and brackets on Brush,
stay saved but are hidden until the frame supports them.
`sheet` moves each mark out to the center of the grid gap
(`--presentation-grid-gap`), so the marks of neighbouring panels share one
line. Brackets form a cross where four panels meet and a tee on an edge.
Ticks join their two arms where the lines they extend cross, so the top-left
tick reads ┘ and the others mirror it. Arcs keep their `normal` shape and
move out by the same clearance. Diagonals start where the gap center lines
cross and point at their own panel, so four panels form one X. Dots merge into one dot.
Brackets are drawn on whole device pixels, so every bracket has the same
stroke at a fractional display scale. Panels laid out with another gap do not
join, so
`.page` stacks its blocks at the grid gap in `sheet`. Offset
and expressive borders reserve space for their stroke in `normal` only; in
`sheet`, a Manga stroke can touch the marks. Curved brackets follow the selected radius, including
Asymmetric's smaller corners.

The gallery keeps Inset edge (`bevel`) and Corner dots (`dots`) readable as
legacy selections. CSS consumers can continue using them. Replacing a legacy
selection removes it from the gallery's normal picker.

Backgrounds belong to the outermost AppShell content canvas, excluding its
navigation and settings rails. Add `data-background-canvas` to an embedded
shell only when it should own a separate background. Cards and portals never
receive their own watermark. All patterns work with the current theme and
accent; they do not select a theme.

Construction lines (`construction`) is a repeating major/minor grid. Drawing
guides (`guides`) restores the study's margin lines and central drafting axes.

Five repeating patterns come from hatching, joinery and weaving. They draw 1px
lines in `--color-border-strong`, at 14% for Quiet and 22% for Visible:

| Value | Pattern | Tile |
| --- | --- | --- |
| `hatch` | Diagonal hairlines, one every 8px. Much finer than `stripes` | none |
| `masu` | Masu-tsunagi, interlocking square timber fretwork | 40 by 40px |
| `koshi` | Chigai-goshi, a lattice with staggered crossbars | 32 by 48px |
| `ajiro` | Ajiro, a diagonal herringbone of split cedar | 20 by 40px |
| `weave` | Basketweave matting, three strands each way | 32 by 32px |

`inside` aligns the pattern to the inset frame. `outside` places it around an
opaque main surface. `both` continues the pattern behind the content and its
margin. The Momoi signature remains one symbol; translucent fill can reveal
the part that extends behind the frame.

Accent paper uses the existing accent surface color on the canvas and cards.
In an inset application frame, a patterned background paints the area around
the frame, the sidebar and the side panel with the same paper, so the canvas is
one continuous surface. A solid background keeps the sidebar color around the
frame.
Navigation and settings share that paper; portals keep their regular surfaces. Cobalt, dark
theme, accent paper, drawing guides inside, square panels, an outer Double
outline and Original ticks reproduce the Blueprint study. The gallery's
preset buttons apply ordinary settings and remain editable.

New gallery visits and Reset appearance use Pixel everywhere: small Pixel
corners, Original ticks on panels, paper fibers, solid fill, Editorial style and
an inset shell.
The Default preset preserves the previous square, solid-background appearance.
Both presets follow the system theme. Saved preferences still take priority.
These gallery defaults do not change the CSS defaults for package consumers.
Random chooses compatible appearance settings while keeping the selected theme.

Frame detail scales Manga's stroke and slant, and Brush's stroke width.
Manga softens the inner edge of each ink stroke. The `--manga-aa` value
sets the distance on each side of the edge, 0.75px by default and 0.5px
at 2dppx or higher.

Corner size controls Rounded, Asymmetric and Pixel. The gallery groups these
controls under Main style. Outer frame overrides live in a collapsed
Customize outer frame disclosure and share the size settings.

Momoi uses the symbol without its badge, at a preferred width of 160px and
8px in from the right and bottom edges of the frame, not of the margin around
it. It scales down when the canvas
cannot fit it. Below 700px wide its preferred width is 64px. It uses the same frame margin as other patterns, so changing to
the watermark does not shrink the frame. Quiet and Visible use 14% and 22%
opacity on the background layer only.
`momoi-repeat` is a separate tiled option. Both use the SVG as an alpha mask
painted with `--color-accent-400`, so the motif follows the selected accent.

`screentone` repeats two staggered dots every 8px. The pattern fades from
the top right and leaves the center clear. Quiet and Visible use 14% and
22% opacity. Manga board switches to `dots` below 700px.

`enso` shows the Kiso symbol once at the center of the canvas, sized to 70%
of the smaller viewport dimension. It uses the selected accent ink and the
existing Quiet and Visible background strengths.

Patterned canvases use foreground color for secondary text on the bare canvas,
so labels remain legible over the pattern. A surface with an opaque fill (card,
header, table, dialog) keeps `muted-foreground` and `subtle-foreground`, so
inactive tabs and breadcrumb ancestors still read as secondary there. Solid
keeps the existing theme typography.

Translucent paints cards at 65% opacity for every background. It clears the
outer fill for inside/both placement and for the Momoi signature.
Text stays opaque and secondary text uses the foreground color, including on
translucent cards and the header. Fields, code,
tables, and overlays retain solid backing. Forced colors suppress decorative
backgrounds and retain native outlines.

```html
<html lang="en" data-theme="dark" data-accent="violet"
  data-app-shell="inset" data-border-style="solid"
  data-corner-style="square" data-corner-marks="none"
  data-outer-border-style="brush" data-outer-corner-marks="none"
  data-frame-scope="panels" data-mark-scope="outer"
  data-background-style="momoi" data-background-strength="quiet"
  data-panel-fill="translucent">
```

### Visual styles

Set `data-visual-style="editorial"` on `html` to apply one hierarchy across
page titles, section headings, cards, metrics, and page layouts. Color, border
style, corner marks, and the application frame remain separate choices.

| Presentation token | Default | Editorial |
| --- | --- | --- |
| `--presentation-page-title-size` | 22px | 30px to 48px, responsive |
| `--presentation-section-title-size` | 18px | 22px |
| `--presentation-card-title-size` | 16px | 18px |
| `--presentation-metric-size` | 30px | 30px to 48px, responsive |
| `--presentation-page-padding` | 24px | 24px to 32px, responsive |
| `--presentation-section-gap` | 24px | 32px |
| `--presentation-grid-gap` | 16px | 24px |
| `--presentation-panel-padding` | 16px | 16px to 24px, responsive |
| `--presentation-panel-gap` | 12px | 16px |
| `--presentation-heading-gap` | 2px | 8px |

These aliases reuse the existing type and spacing scales. The stylesheet
remaps them without changing base tokens. Buttons, fields, navigation, badges,
table cells, chart labels, and code keep their existing dimensions and text
sizes. PageHeader also adds its editorial description and vertical spacing.

Page, Card, Stat, and DashboardGrid consume these tokens directly. Custom
page compositions should use the page padding, section gap, and grid gap
tokens for their corresponding regions. Typography classes `t-h1`, `t-h2`,
`t-h3`, and `t-display` follow the same hierarchy.

```html
<html lang="en" data-visual-style="editorial" data-app-shell="inset">
```

Set `data-visual-style="default"` on a region to keep that region compact.
Its descendants inherit the local choice. PageHeader's explicit `variant`
still overrides its heading treatment. The earlier `data-page-header`
attribute remains supported for heading-only compositions.

### Slide tokens

The `--slide-*` tokens size text and space on a [Slide](components/slide.md)
canvas, in canvas pixels of a 1920 by 1080 slide. The canvas scales as one
picture, so they stay fixed at every viewport. They are separate from the
presentation tokens, which size application screens.

| Token | Value |
| --- | --- |
| `--slide-display-size` | 112px |
| `--slide-title-size` | 72px |
| `--slide-body-size` | 32px |
| `--slide-code-size` | 24px |
| `--slide-meta-size` | 22px |
| `--slide-small-size` | 28px |
| `--slide-padding` | 96px |
| `--slide-padding-inline` | 120px |
| `--slide-gap` | 48px |
| `--slide-surface` | `elevated-surface` in light, `surface` in dark |
| `--slide-panel` | `surface` in light, `elevated-surface` in dark |
| `--slide-recessed` | `background` |

### Page width

`data-page-width` and `data-page-align` choose how wide a `.page` is and
where it sits. See [Page layout](patterns/page-layout.md).

## Hatch

A diagonal hatch marks a region that is **not data**. It is the companion to
the corner marks, and it has exactly three sanctioned uses:

- an empty state — nothing here yet;
- a chrome band — this strip is title and controls, not content;
- an unavailable pane — the data does not exist right now.

```css
.hatch {
  background-image: repeating-linear-gradient(
    var(--hatch-angle),
    var(--color-hatch) 0,
    var(--color-hatch) var(--hatch-line),
    transparent var(--hatch-line),
    transparent var(--hatch-period)
  );
}
```

`--hatch-line` is 5px, `--hatch-period` 10px, `--hatch-angle` 45deg. The stripe
colour is one step off the surface it sits on. Do not raise the contrast to
make it "read better": if it is loud enough to notice while reading, it is in
the wrong place.

## Shadow is a colour

`--shadow-xs`, `-sm`, `-md`, and `-lg` carry the geometry. The colour is a
token — `--color-shadow-hairline` or `--color-shadow-contact` — so a shadow
deepens with the theme instead of staying a fixed black at a fixed alpha.

| Token | Use |
| --- | --- |
| `--shadow-xs` | Resting controls: buttons, inputs, selected segments. A contact line, not a shadow. |
| `--shadow-sm` | Cards and panels on the canvas. |
| `--shadow-md` | Popovers and dropdowns. |
| `--shadow-lg` | Dialogs, drawers, and the command palette — the only layers that float free. |

## Type scale

11, 12, 14, 16, 18, 22, 30 — `metadata`, `label`, `body`, `h3`, `h2`, `h1`,
`display`. Tighter than a modular ramp on purpose: these are the steps a
console actually uses, each distinguishable from its neighbour at a 14px body.
Body is 14px, not 16px, because a console is read at desk distance, in density.

`--type-size-editorial` adds a 48px ceiling for the optional editorial
PageHeader. Its title scales down to the existing 30px display step on narrow
screens. Default page headings and stat values keep their existing sizes.

## Generated files

All four files in `tokens/build/` are committed. This makes the published
artifacts directly consumable without requiring downstream projects to install
Style Dictionary. Do not edit them: change `tokens/tokens.json` or the build
configuration and regenerate. CI rebuilds the artifacts and fails if the
committed output has drifted, so `tokens/build/` is intentionally not ignored.
The same rule applies to `crates/kiso-tokens/src/tokens.rs`.

Published releases expose the artifacts as `@momoi-labs/kiso/tokens.css`,
`@momoi-labs/kiso/tokens.json`, `@momoi-labs/kiso/tokens.scss`, and
`@momoi-labs/kiso/tokens.d.ts`. Kiso's Markdown contracts are available below
`@momoi-labs/kiso/contracts/` so consumers can pin the contracts and generated
tokens to the same version.

## Categorical chart colors

Issue #93 adds `--color-chart-1` through `--color-chart-5` for series identity.
The roles derive from violet.base, status.success, status.warning, status.info,
and status.danger, in that order. `chart-1` is the violet ink under every
accent, not the active accent: a series must stay distinguishable from the
status series whatever the product's accent is. Their meaning inside a chart is categorical,
never health or severity. Existing status roles keep their meaning elsewhere.

Each slot meets 3:1 on background, surface, and elevated-surface in both
themes, enforced by the contrast gate. Lines use full-opacity strokes; area
fills are secondary at 0.2 opacity. Every series also has a numbered label,
an interactive highlight, a legend value, and exact sample values. Do not
use filled bands or hue alone to identify data. Five slots cover pg-probe;
the epic's proposed eight-slot headroom is deferred until needed.

The palette gate also checks Oklab lightness bands (0.40 to 0.65 in light mode,
0.70 to 0.90 in dark mode), chroma of at least 0.08, all-pair normal-vision
distance of at least 0.10, and adjacent-pair distance of at least 0.05 under
full protanopia and deuteranopia simulation. These are product regression
floors, not accessibility standards or a guarantee of hue discrimination.
Keep the canonical slot order in stacks; changing adjacency needs review.

The calculation uses [Oklab](https://bottosson.github.io/posts/oklab/) and
[Machado's simulation model](https://pubmed.ncbi.nlm.nih.gov/19834201/).
Run `node scripts/check-chart-palette.mjs` for both themes and every accent. Numbered labels,
highlighting, and tables remain required even when these checks pass.

There is one exception, and only one: the Blueprint look. It sets
`data-chart-palette="mono"`, which maps all five slots to `foreground`, so a
chart reads as ink on the sheet. Identity then comes from pattern, not hue:
each slot has its own line dash and square marker, and each band of a stacked
chart has its own hatch, repeated in the legend swatch. The numbered labels,
highlighting, and tables stay. The palette gate checks that `kiso/ui.css` remaps
the chart slots in that one rule only, and that Blueprint is the only gallery
preset that sets it. No other look, accent, or product may use the mono palette.

## Guided input additions

`--size-control-xl` is 56px. Button, Input, Select and grouped fields opt in
per component. It is distinct from the coarse-pointer minimum, which never
shrinks XL controls. `--type-size-body-large` and the `body-large` typography
role provide 18px reading text through `.t-body-large`. Default body is 14px.

Tangerine adds an OKLCH hue-55 ramp with violet's lightness at each step and
chroma reduced to fit sRGB. The bright primary fill is independent of ink.
Primary foreground is dark in both themes. This explicitly accepted accent
addition is adjacent to the warning hue: retain status labels/icons and review
actions beside Warning. Status colors and neutral palettes do not change.

Products may override `--font-heading` and `--font-body` at their root. They
own loading and fallbacks. Verify clipping, wrapping and focus with that font;
do not change Kiso's defaults or use heading sizes as body roles.
