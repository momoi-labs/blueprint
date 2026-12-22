# Slider

## Purpose

Slider picks one number from a continuous or stepped range by dragging a
thumb along a track. Use it for settings where the relative position matters
more than the exact number, such as opacity, gaps, or delays.

## Anatomy

1. **Label (optional)** — names the setting. Without it, pass
   `accessibilityLabel`.
2. **Value readout (optional)** — right-aligned, tabular numbers, with the
   unit (`90%`, `12px`, `200ms`).
3. **Track** — thin `secondary` rail.
4. **Fill** — `primary` from the minimum to the thumb.
5. **Thumb** — `elevated-surface` with a `border-strong` edge. Under the
   `aresta` visual style the thumb is a wider pill.

## Props

| Prop | Default | Meaning |
| --- | --- | --- |
| `value` | required | Current number, clamped and snapped to `step`. |
| `min` | `0` | Lowest value. |
| `max` | `100` | Highest value. |
| `step` | `1` | Increment for keys and pointer snapping. |
| `unit` | none | Suffix for the readout and `aria-valuetext`. |
| `showValue` | `false` | Shows the readout. |
| `disabled` | `false` | Dims to 0.4, leaves the tab order, ignores input. |
| `label` | none | Visible name. |
| `accessibilityLabel` | none | Name when no visible label exists. |
| `onValueChange` / `onChange` | none | React / `kiso-nsh` change callback. |

## States

| State | Behavior |
| --- | --- |
| default | Fill and thumb at the value. |
| hover | Pointer cursor over the track. |
| focus-visible | 2px `ring` around the control. |
| dragging | Value follows the pointer, snapped to `step`. |
| disabled | 0.4 opacity, `muted-foreground` fill, no pointer or key input. |

## Accessibility

Follows the WAI-ARIA APG Slider pattern.

- `role="slider"` with `aria-valuemin`, `aria-valuemax`, `aria-valuenow`, and
  `aria-valuetext` (value plus unit).
- Keyboard: `ArrowRight`/`ArrowUp` add `step`; `ArrowLeft`/`ArrowDown`
  subtract it; `PageUp`/`PageDown` move a tenth of the range; `Home`/`End`
  jump to `min`/`max`.
- A press on the track moves the thumb there and focuses the control.
- Disabled sets `aria-disabled="true"` and `tabindex="-1"`.

## When to use

- For a bounded number where approximate position is enough.
- In settings rows, beside a visible readout when the exact value matters.

## When NOT to use

- For exact small integers such as border widths; use Stepper.
- For unbounded numbers; use Input with `type="number"`.
- For two-ended ranges or time windows; use TimeRangeControl.

## Tokens

Use `--color-secondary`, `--color-primary`, `--color-muted-foreground`,
`--color-elevated-surface`, `--color-border-strong`, `--color-ring`,
`--color-foreground`, `--radius-sm`, `--shadow-sm`, `--spacing-xs`, and
`--type-size-body`.
