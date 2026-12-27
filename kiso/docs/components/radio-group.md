# RadioGroup

Selects one value from a small set of visible options. Selection does not
submit a form or advance a flow.

## Anatomy and API

`RadioGroup` provides the visible `label`, optional `description` and `error`,
and a Radix radio group. `RadioGroupItem` provides a `value`, visible `label`,
optional `description` and decorative `icon`.

```tsx
<RadioGroup label="Output format" name="format" value={format}
  onValueChange={setFormat} variant="tiles" controlSize="xl">
  <RadioGroupItem value="compact" label="Compact" description="A short summary." />
  <RadioGroupItem value="full" label="Full" description="Include all details." />
</RadioGroup>
```

## Variants and sizes

- `default`: standard radio indicators and labels, stacked.
- `tiles`: bordered options in a wrapping grid, with optional icons and notes.
- `segmented`: a multi-state toggle for 2 to 4 short options. One track holds
  equal segments in a single row. The checked option sits on a filled thumb
  in `--color-primary` with `--color-primary-foreground` text. Other options
  show plain labels. Radio dots are hidden. The thumb moves at once to
  the new option on change.

`thumb` sets how the segmented thumb sits in the track. It applies only to
`segmented`.

- `inset` (default): the track has inner padding and a muted fill. The
  thumb sits inside that padding with concentric corners.
- `flush`: the track has no padding and the card fill. The checked segment
  fills to the track border. Its outer corners follow the track corners and
  its inner edges are square. Hover on an unchecked segment shows
  `--color-accent-surface-hover`.

```tsx
<RadioGroup label="Billing" variant="segmented" thumb="flush" defaultValue="monthly">
  <RadioGroupItem value="monthly" label="Monthly" />
  <RadioGroupItem value="yearly" label="Yearly" />
</RadioGroup>
```

In HTML, set `data-thumb="flush"` on the `.radio-group` element.

`controlSize="md"` is the default. In `segmented`, the default track matches
`--size-control-md` (36px on fine pointers, expanding to `--size-touch-min` on
coarse pointers) so it aligns with adjacent `Input`, `Search`, `Button`, and
`.segmented` controls in toolbars and `.list-filters`. `xl` opts into 56px
minimum targets and 18px labels. Tile height grows with its content. Long labels
wrap.

## State and forms

Support `value` / `onValueChange` and `defaultValue`, group/item `disabled`,
`required`, `name` and native form participation through Radix. An `error`
sets the group's invalid state and connects its ValidationMessage.
Descriptions and errors retain supplied `aria-describedby` references.

The checked indicator, border and accessible state identify selection. Hover
is not selection. Disabled options cannot change the value. Pending saving
belongs to the surrounding form, which retains the selection.

In `segmented`, hover darkens an unchecked label. With `thumb="flush"`, it
also fills the segment. Focus shows the ring around the segment. An error
turns the track border red. A disabled checked option keeps its thumb at half
strength. A segment grows past its equal share only when a word would not
fit, so words do not break.

At narrow phone widths (around 320px), three `xl` segments with long words
can overflow, so use shorter labels, fewer options, `controlSize="md"`,
or a tile or stacked presentation.

## Accessibility

The visible label names the group. Each item has its own name and optional
description. A group is one tab stop; arrows move focus and selection among
enabled items. Space selects the focused item. Enter does not submit through
the radio. Native required validation and form reset follow Radix behavior.

Icons are decorative. Do not nest interactive content inside an option.
Use a separate Button to confirm. Immediate actions use Button's tile
presentation, which retains button semantics.

## Terminal

In a terminal, a radio group is `tui-kiso` `RadioGroup`: a mark and a
label per option, one option per row, or in a row that wraps with
`.horizontal(true)`.

| State | Terminal form |
| --- | --- |
| chosen | `◉` in `primary`. |
| other options | `○` in `muted-foreground`. |
| focus | The `selected` fill behind the chosen option, or the first one when none is chosen, with the label in bold and the mark in `foreground`. |
| invalid | Every mark turns `danger`. |
| disabled | Every mark in `disabled`, the labels in `subtle-foreground`. |

`↑` `↓`, or `←` `→` in a row, move and choose at once; the app owns the
keys. Keep one free cell before the group for the fill. In a
[Form](form.md), `Field::radio` draws the group in a row and `←` `→`
choose, so `↑` `↓` still move between fields. Use it for two to five
options that all fit; use Select for more. See
[terminal interfaces](../terminal-interfaces.md).

## Tokens

Use `--color-card`, `--color-foreground`, `--color-muted-foreground`,
`--color-border-strong`, `--color-link`, `--color-accent-surface`,
`--color-accent-surface-hover`, `--color-primary`,
`--color-primary-foreground`, `--color-focus`, `--color-danger` and
`--color-disabled`. Sizes use `--size-control-md`,
`--size-control-xl`, `--size-touch-min` and `--size-icon-md`. Spacing uses
`--spacing-xs`, `--spacing-sm`, `--spacing-md` and `--spacing-lg`.

## When to use

Use when options should remain visible. Use Select for long lists, Checkbox
for independent choices and Tabs for panels. Behavior maps to the existing
Radix RadioGroup dependency. ThemeSelector keeps its own preference API.

## When NOT to use

- Do not use for a long list of options; use [Select](select.md) or
  [Combobox](combobox.md).
- Do not use for independent choices; use [Checkbox](checkbox.md).
- Do not use for a single on/off setting; use [Switch](switch.md).
- Do not use to switch between panels; use [Tabs](tabs.md).

## Appearance

With frame scope `all`, tiles use the same full border contour, corners and
corner marks as panels, including Pixel, Manga and Brush. Mark scope `outer`
removes their marks, as it does for panels. Default options use the control
contour, irregular under Manga and Brush. The segmented track uses the control
corners, like inputs and selects. The thumb uses the same curve minus the
track padding, so both curves stay concentric. A flush thumb takes the track
corners on its outer side. While a flush segment has focus, the track drops
its Pixel, Manga or Brush contour, so the ring is not clipped. Manga and Brush with frame scope `all` draw the
irregular contour around a square thumb. Scopes `panels` and `outer` retain
standard control corners. Pixel focus thickens the edge. Selected, error and disabled
states retain their semantic colors. Decoration does not clip content or
change the hit area.
