# Meter and Progress

## Purpose

Meter shows a measurement against a known limit, such as 64 connections out
of 100. Progress shows completion of work. A task's completion is not a meter.

## Anatomy and states

Both have a visible label, a value above a thin horizontal track. Meter takes
`value`, `min` (default 0), and `max` (default 100). Progress takes an optional
`value` and positive `max` (default 100). `valueText` supplies units or context.

Bounds must be finite and ordered. Clip the filled width and ARIA value to the
bounds, while retaining the original measurement in the visible value and
accessible value text. Do not hide an over-limit measurement by changing it
to the maximum. Compose a labelled Badge if that measurement is a warning.

A null or nonfinite Meter value reads "Not collected" with an unfilled hatch
track. It has no fabricated numeric ARIA state. An omitted, null, or nonfinite
Progress value means indeterminate work, reads "In progress", and has a static
hatch track. Zero is a known empty track; the maximum is a full track.

`labels` localizes the fixed text: Meter takes `notCollected` and Progress
takes `inProgress`. `valueText` still wins over both.

## Accessibility

Known measurements use `role="meter"` with name, minimum, maximum, current
value, and value text. Progress uses `role="progressbar"`; omit its current
value while indeterminate. Neither adds a tab stop or announces every update.
Keep the label and value visible for touch and assistive technology.
No information depends on animation or color.

## When to use

- Meter for one current measurement against a known limit, such as 64
  connections out of 100.
- Progress for work that is running, with or without a known completion.

## When NOT to use

- Do not use Meter for the completion of a task; use Progress.
- Do not use for a measurement without a known limit; use [Stat](stat.md).
- Do not use for several measurements that share a limit; use
  [BarGauge](bar-gauge.md).
- Do not use for a measurement over time; use [Chart](chart.md) or
  [Sparkline](sparkline.md).

## Tokens and implementation

The 6px track combines `--spacing-xs` and `--spacing-2xs`, with `--radius-xs`, and `--color-secondary`.
Meter fill uses `--color-secondary-foreground`; Progress uses `--color-chart-1`. Labels use `--type-size-label` and
`--color-foreground`. Unknown tracks use the existing hatch tokens. This
contract adds `.meter-track`; legacy `.progress` rules remain compatible.

The chart line and fill control track appearance independently of borders.
A straight line keeps slightly rounded ends, stepped has square ends, and
curved has round ends. Dots, squares and scanlines texture the empty part of
the track and make it 8 pixels tall; the measured value stays solid. None and
tint keep the plain, thin track. Filled widths, labels, ARIA values, and unknown
hatches keep their existing meaning.

## Terminal

In a terminal, Meter is `tui-kiso` `Meter`, one row two columns in: the
label in `foreground`, the track, and the value at the right edge.
Progress shares this form.

| Part | Terminal form |
| --- | --- |
| Track | `secondary` fill, one row tall |
| Fill | `link` for a neutral meter, to the half cell with `▌`. `.tone()` sets `success`, `warning` or `danger` |
| Value | The number, or the product's `value_text`, in `foreground` |
| Missing | "Not collected" in `muted-foreground` over a `╱` hatch in `hatch` |

- `.thresholds(warn, danger)` changes the tone of the fill by value: from
  `warn` it is `warning`, from `danger` it is `danger`. The limits are
  absolute values on the meter's own scale. Color alone is a weak signal,
  so keep the number visible. In some light themes `warning` and the
  neutral fill look alike.
- Over the limit, the track stops full and the text keeps the real number.
- `label_width` lines up the tracks of meters one under another. The label
  takes a third of the row at most and is cut with `…`. Below four cells,
  the track drops and the label and value stay.
- `.indent(0)` removes the two columns of margin, for a meter inside a
  [Card](card.md#terminal).
- The meter has no keys. The chart line and fill options are not in the
  terminal.

See [terminal interfaces](../terminal-interfaces.md).
