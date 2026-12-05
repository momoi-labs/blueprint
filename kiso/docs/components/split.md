# Split / Pane / Splitter

## Purpose

Split places related content side by side and lets the reader allocate width
between panes. Use it for a list and its detail, or configuration beside logs.
Two [Cards](card.md) group separate content; Split expresses a shared workspace
whose divider changes the space available to each side.

## Anatomy

```
Split
├── Pane (sized by Splitter)
├── Splitter
└── Pane (fills remaining space)
```

Keep the parts as direct siblings. Splitter owns the size and writes a
percentage `flex-basis` onto the preceding Pane. The second Pane must fill
the remaining width, using the `grow` class in the React composition. Pane has
a zero minimum width and owns overflow scrolling. The product sets the layout
height and pane padding.

## Variants

One horizontal arrangement of panes with a vertical divider. There is no
orientation prop or stacked resize mode. Omitting Splitter produces a static
split whose sizes belong to the product.

## Sizes

| Splitter prop | Default | Contract |
| --- | --- | --- |
| `defaultSize` | `50` | Initial preceding-pane basis, as a percentage of Split width. |
| `min` | `25` | Lower bound for resize operations, in percent. |
| `max` | `75` | Upper bound for resize operations, in percent. |
| `step` | `2` | Percentage points moved by each arrow key press. |

Supply bounds within 0 to 100, `min <= defaultSize <= max`, and a positive
`step`. The initial value is used as supplied; resize operations clamp to the
bounds. `defaultSize` initializes internal state and is not a controlled size
prop. `onSizeChange(size)` reports changed percentages for optional product
persistence; the product can restore a saved value as `defaultSize` on mount.

The divider is a 1px `--color-border` line that takes 1px of layout width on
every pointer. An invisible grab area is centered on it: 12px on a fine
pointer and 44px (`--size-touch-min`) on a coarse pointer. While dragging, and
on hover where the device can hover, the line turns `--color-ring` with a 1px
ring around it. On a device without hover, a touch shows no highlight before
the drag.

On a coarse pointer, the 44px grab area reaches 22px into each pane. Each
Pane next to a divider therefore sets its inline padding on the divider side
to `--pane-clearance`, half of `--size-touch-min`, so a control at the pane
edge is never under the grab area. This padding replaces the pane's own
padding on that side. To keep a larger gutter, set `--pane-clearance` on the
Pane to that value. Do not set it lower than 22px.

## States

| State | Behavior |
| --- | --- |
| default | The preceding Pane uses the current percentage. |
| hover | On a device that can hover, the divider turns `--color-ring` and shows the column-resize cursor. |
| dragging | Pointer capture keeps resizing active outside the divider until release or cancellation. |
| focus | The divider remains keyboard operable and must have a visible focus indicator. |
| at a bound | Further movement toward that bound leaves the size unchanged. |

No disabled, loading, or error state. Content inside each Pane owns those states.

## Accessibility

Splitter is a focusable `role="separator"` with `aria-orientation="vertical"`.
It exposes `aria-valuemin`, `aria-valuemax`, and a rounded `aria-valuenow`.
Its default accessible name is "Resize panes"; use a more specific `aria-label`
when the page has several splits. Keep the separator exposed to assistive
technology. A resizable divider is not decorative.

### Keyboard

| Key | Result |
| --- | --- |
| Tab | Focus or leave the divider in normal tab order. |
| ArrowLeft / ArrowRight | Decrease / increase the preceding Pane by `step`. |
| Home / End | Set the preceding Pane to `min` / `max`. |

## Terminal

In a terminal, Split is `tui-kiso` `Split`: it computes the areas of two or
more panes from ratios, side by side or one above the other, and draws the
dividers. The app draws the panes and owns the keys.

| State | Terminal form |
| --- | --- |
| pane | A `Rect` from `Split::areas`. The app draws into it. |
| divider | One column of `│` (one row of `─`) in `border`. It is a divider, not a frame around a pane. |
| active pane | The dividers next to it are `┃` (or `━`) in `focus`. Its title, from `Split::title`, is bold in `link`. The other titles are `muted-foreground`. |
| resize | `grow` and `shrink` move one step: 15 columns across (a track and its gap), one row down. `step` changes it. |
| minimum | A pane never gets smaller than `min`: 13 columns across, 3 rows down. `min` changes it. |
| static | Never call `grow` or `shrink`. The ratios stay. |
| hover, drag | Not in a terminal. Resize with keys. |

`Split::horizontal([1, 2])` makes two panes, the second twice as wide.
`Split::vertical` stacks them, which the web `Split` does not do. A resize
turns the ratios into the sizes on screen, so the panes stay where the
reader put them when the terminal changes size. When the area cannot give
each pane its minimum, the panes share it evenly.

The app owns the keys. Suggested: `Tab` or `ctrl+w` moves the active pane
(`focus_next`, `focus_prev`), and `<` and `>` shrink and grow it. Show the
keys in `KeyHints`. Use [Card](card.md) cells in a `Grid` when the panes do
not resize. See [terminal interfaces](../terminal-interfaces.md).
## When to use

- A list-detail workspace where the reader needs more room on either side.
- Configuration and output that remain visible together.

## When NOT to use

- Independent summary tiles. Use Cards in a grid.
- A static dividing rule. Use [Separator](separator.md).
- A narrow viewport that cannot fit both panes. The product must choose an
  appropriate single-pane flow; Split does not collapse automatically.

## Radix/shadcn mapping

No Radix resize primitive. shadcn Resizable is a behavioral reference, but
Kiso's Splitter owns its percentage directly. It does not expose panel-group
state, vertical layouts, or collapsible panels.
