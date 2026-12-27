# AccentSelector

## Purpose

AccentSelector chooses which accent the interface uses: violet, terracotta,
teal, cobalt, nocturne, tangerine, red, gold, lime, plum, stone, steel,
snes, pine, blueprint, aresta, or noren. It is the only
sanctioned control for that choice. The theme (light, dark, system) has its
own control, [ThemeSelector](theme-selector.md); the two compose.

## The seventeen values

| Value | Meaning | `data-accent` on `<html>` |
| --- | --- | --- |
| `violet` (default) | The violet ink and fill on the warm neutrals. | Either no attribute or `data-accent="violet"`. |
| `terracotta` | Same roles, hue turned to terracotta. Neutrals unchanged. | `data-accent="terracotta"` |
| `teal` | Same roles, hue turned to teal. Neutrals unchanged. | `data-accent="teal"` |
| `cobalt` | Same roles, hue turned to cobalt. Neutrals unchanged. | `data-accent="cobalt"` |
| `gold` | Golden yellow fill and dark text, with separate ink. | `data-accent="gold"` |
| `lime` | Neon lime fill and dark text, with separate ink. | `data-accent="lime"` |
| `red` | Red ink and fill, close to the danger color. | `data-accent="red"` |
| `tangerine` | Bright orange fill and dark text, with separate ink. | `data-accent="tangerine"` |
| `nocturne` | The marketing site's palette: cool slate neutrals under a muted indigo ink. | `data-accent="nocturne"` |
| `plum` | Same roles, hue turned to plum. Neutrals unchanged. | `data-accent="plum"` |
| `stone` | Warm gray ink and fill in the paper's hue. The dark fill is light, with dark text. | `data-accent="stone"` |
| `steel` | Blue-gray ink and fill. Neutrals unchanged. | `data-accent="steel"` |
| `snes` | The Super Nintendo theme: purple ink over warm beige in light, plum in dark. | `data-accent="snes"` |
| `pine` | Deep green ink and fill with a sage step. Warmer and greener than teal. Neutrals unchanged. | `data-accent="pine"` |
| `blueprint` | A technical drawing sheet: blue ink on warm off-white in light, pale ink on navy in dark. Restates neutrals and status. | `data-accent="blueprint"` |
| `aresta` | Apple system blue from the Aresta Omarchy themes, with white labels on the fill. Neutrals unchanged. | `data-accent="aresta"` |
| `noren` | Cedar ink and fill in light, deep steel-indigo in dark. Designed for warm neutrals such as `snes`. Neutrals unchanged. | `data-accent="noren"` |

The attribute may also sit on a container, in which case only that subtree
takes the accent. A nested `data-accent="violet"` resets to the default. See
[Accents](../tokens.md#accents) for what the accent does and does not change.

An application that offers fewer accents passes the subset it supports; the
control does not have to show all seventeen.

## Persistence

- An explicit choice persists under the key `kiso-accent`, with the value
  `violet`, `terracotta`, `teal`, `cobalt`, `nocturne`, `tangerine`, `red`, `gold`,
  `lime`, `plum`, `stone`, `steel`, `snes`, `pine`, `blueprint`, `aresta`,
  or `noren`.
- Read the stored value in a blocking inline script in `<head>`, before first
  paint, and apply it as `data-accent`. Anything later flashes.
- Storage may be unavailable. Wrap reads and writes so a failure degrades to
  `violet` rather than throwing.
- An application with a fixed accent does not render the control at all; it
  sets the attribute once, in the document.

## Anatomy

1. **Row label**: the word "Accent", on the left.
2. **Pills**: one per value, on the right, as a group. Each pill is a dot in
   that accent's `primary` fill followed by the accent's name.
3. **Preview**: below the row, one panel that shows the *selected* accent
   applied: a sidebar strip with a current-item marker, a heading, a link, a
   primary and a secondary button, and a selected row.

| Value | Pill | Accessible name |
| --- | --- | --- |
| `violet` | violet dot, "Violet" | "Violet" |
| `terracotta` | terracotta dot, "Terracotta" | "Terracotta" |
| `teal` | teal dot, "Teal" | "Teal" |
| `cobalt` | cobalt dot, "Cobalt" | "Cobalt" |
| `gold` | gold dot, "Gold" | "Gold" |
| `lime` | lime dot, "Lime" | "Lime" |
| `red` | red dot, "Red" | "Red" |
| `tangerine` | tangerine dot, "Tangerine" | "Tangerine" |
| `nocturne` | nocturne dot, "Nocturne" | "Nocturne" |
| `plum` | plum dot, "Plum" | "Plum" |
| `stone` | stone dot, "Stone" | "Stone" |
| `steel` | steel dot, "Steel" | "Steel" |
| `snes` | snes dot, "SNES" | "SNES" |
| `pine` | pine dot, "Pine" | "Pine" |
| `blueprint` | blueprint dot, "Blueprint" | "Blueprint" |
| `aresta` | aresta dot, "Aresta" | "Aresta" |
| `noren` | noren dot, "Noren" | "Noren" |

The pill names the accent, so no hover is needed to tell which is which. The
preview answers the choice: it is decorative and hidden from assistive
technology, because the names already carry the meaning. Each dot and the
preview carry their own `data-accent`, so their colours resolve under that
accent with no inline values. The pill itself follows the page, so only the
selected pill looks selected.

The preview may be omitted where the row is inline chrome, such as a header
toolbar. In a settings card it is always present.

## Layout

A configuration row directly below the Theme row in the same card, with the
preview spanning the row's width beneath it. See
[Settings](../patterns/settings.md#theme).

```text
Theme                                   [ ▣ ][ ☀ ][ ☾ ]
Accent      (● Violet)(● Terracotta)(● Teal)(● Cobalt)(● Nocturne)
                     ┌──┬──────────────────────────────────┐
                     │  │ ▬▬▬▬▬▬                           │
                     │▬ │ ▬▬▬                              │
                     │  │ [primary] [secondary]            │
                     │  │ ░░░░░░░░░░░░░░░░ selected        │
                     └──┴──────────────────────────────────┘
```

Narrower than 360px (a sidebar footer), the label stacks over the pills and
the pills form a two-column grid, so no name wraps mid-word.

## Tokens

Pill: height `--size-control-xs`, radius `--radius-full`, border
`--color-border`, fill `--color-card`, text `--color-muted-foreground` at
`--type-size-label`, dot `--spacing-md` square in `--color-primary`.

The selected pill uses `--color-link` for its border, `--color-accent-surface`
for its fill and `--color-foreground` at `--type-weight-medium` for its label.
Forced colors and increased contrast also underline the selected label.

Preview: 120px tall, border `--color-border`, radius `--radius-lg`, canvas
`--color-background`, strip `--color-sidebar`, marker and link `--color-link`,
buttons `--color-primary` and `--color-card` with `--color-border-strong`,
row `--color-selected`. Transitions on `--motion-duration-fast` /
`--motion-easing-standard`.

## States

| State | Behavior |
| --- | --- |
| default | The offered options, exactly one selected; the preview shows it. |
| hover | Unselected pill takes `--color-accent-surface` and `--color-foreground`. |
| focus | Visible ring using `--color-ring`. Never remove it. |
| selected | Outlined and tinted pill as above, plus the accessible selected state. The preview repaints at once. |
| disabled | Not a state. The accent is always changeable where the control is shown. |

There is no loading state. The change is local and instant; do not wait on a
server round-trip to repaint, and do not show a Toast for it.

## Accessibility

- A group of mutually exclusive options with exactly one selected, each named
  by its visible text.
- The preview is `aria-hidden`; it repeats what the pill already says.
- Announce the selection, not the resulting colours.
- Every accent passes the same [AA gate](../tokens.md#aa-gate) as the default,
  so the control does not need to warn about contrast.

## Terminal

In a terminal, the accent selector is `tui-kiso` `AccentSelector`: one row of
swatches, each two cells of the accent's `primary`, with one free cell after
each. It takes `AccentSelector::width()` columns, 46 for the 15 accents the
crate has.

| State | Terminal form |
| --- | --- |
| idle | Swatches only. |
| current | Half a cell of `focus` on each side of the swatch, as the [Switch](switch.md) focus. |

`←` `→` (or `h` `l`) move the mark and stop at the ends; the app owns the
keys and calls `AccentSelector::key`. `.light(true)` shows the light
swatches. For the accent and dark or light in one dialog, use
[Theme selector](theme-selector.md).

See [terminal interfaces](../terminal-interfaces.md).

## When to use

- In appearance settings, when the application lets people change its accent.
- Beside [ThemeSelector](theme-selector.md), which owns light and dark.
- With a subset of the accents, when the application supports fewer.

## When NOT to use

- A free colour picker. Kiso has seventeen accents; a product colour that is not
  one of them is a token proposal, not an option.
- A way to mark status or severity. Status colors keep their own semantic
  roles. Under `red`, primary and destructive actions need explicit labels.
- Per-user branding inside a single product. One accent per product, or per
  product area, chosen by the product.

## Related

- [tokens](../tokens.md#accents): what an accent changes and how it is built.
- [ThemeSelector](theme-selector.md): the other appearance row.
- [Settings](../patterns/settings.md#theme): where the row lives.

Tangerine uses a bright orange primary fill with dark text in both themes.
