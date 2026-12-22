# Stepper

## Purpose

Stepper changes a small bounded integer, one step at a time, with a readout
and stacked up and down buttons. Use it for exact values such as border
widths, counts, or retries.

## Anatomy

1. **Readout** — right-aligned, tabular numbers with the unit (`2px`). Owns
   focus and the `spinbutton` role.
2. **Divider** — hairline `border`.
3. **Buttons** — stacked chevrons on `muted`. The button at a bound is
   disabled. On a coarse pointer the buttons sit on each side of the readout
   (`- | value | +`), each at least 44 by 44px.

## Props

| Prop | Default | Meaning |
| --- | --- | --- |
| `value` | required | Current number, clamped to `[min, max]`. |
| `min` | required | Lowest value. |
| `max` | required | Highest value. |
| `step` | `1` | Increment. |
| `unit` | none | Suffix for the readout and `aria-valuetext`. |
| `disabled` | `false` | Dims to 0.4 and disables both buttons. |
| `accessibilityLabel` | none | Name of the spinbutton. |
| `incrementLabel` / `decrementLabel` | `Increase` / `Decrease` | Button names. |
| `onValueChange` / `onChange` | none | React / `kiso-nsh` change callback. |

## States

| State | Behavior |
| --- | --- |
| default | Readout on `surface` inside a `border` frame. |
| hover | The hovered button takes `secondary`. |
| focus-visible | Inset 2px `ring` on the readout. |
| at bound | The button that would leave the range is disabled. |
| disabled | 0.4 opacity, no input. |

## Accessibility

Follows the WAI-ARIA APG Spinbutton pattern.

- `role="spinbutton"` with `aria-valuemin`, `aria-valuemax`,
  `aria-valuenow`, and `aria-valuetext`.
- Keyboard: `ArrowUp` adds `step`, `ArrowDown` subtracts it,
  `PageUp`/`PageDown` move a tenth of the range, `Home`/`End` jump to the
  bounds. Keys and buttons stay on the `min + n * step` grid: from an
  off-grid `max` the first step down lands on the highest grid value below
  it.
- The buttons stay out of the tab order; the readout carries focus. A press
  on a button keeps focus on the readout, so arrow keys keep working.

## When to use

- For exact small integers with known bounds.

## When NOT to use

- For a wide range where position matters; use Slider.
- For free numeric entry; use Input.

## Tokens

Use `--color-surface`, `--color-muted`, `--color-secondary`,
`--color-border`, `--color-foreground`, `--color-muted-foreground`,
`--color-ring`, `--radius-sm`, `--spacing-sm`, `--type-size-body`, and
`--size-touch-min`.
