# BarGauge

## Purpose and anatomy

Compare labelled measurements on horizontal bars with a value column.
Each row composes [Meter](meter.md). All rows share a positive finite `max`
and start at zero. Give the group a descriptive `label`, including its unit.
Use [Chart](chart.md) when the task requires history.

## Data, states, and behavior

Rows have a stable key, label, and numeric or null value. `formatValue` applies
the same unit and precision to every known value. Preserve row order across
refreshes so a reader can compare changes. Bars clip at their bounds while
text retains the actual number. A missing row value reads "Not collected";
zero draws an empty track. An empty group reads "No measurements."
`labels` localizes both with `notCollected` and `empty`.

## Accessibility

The group has an accessible name; each measured row has Meter semantics and
its own name and value text. Labels and numbers remain visible. There is no
hover requirement, animation, or keyboard interaction. Wrap long labels and
keep values aligned. Color does not encode the identity of a row.

## When to use

- To compare current measurements that share one unit and one maximum.
- When the reader needs both the exact value and its size against the others.

## When NOT to use

- Do not use when the task requires history; use [Chart](chart.md).
- Do not use for one measurement; use [Meter](meter.md).
- Do not use for values in different units or with different limits; use a
  [Meter](meter.md) for each.
- Do not use for records with several fields; use [Table](table.md).

## Tokens and implementation

Use Meter's track and fill tokens, `--spacing-md` between rows, and
`--spacing-sm` within each row. No separate charting or Radix primitive is
required. The old `.bars` vertical mini-bars are unrelated and stay compatible.

Rows inherit the chart line and fill from Meter. They change the track and
ends, while measured widths and values stay the same.

## Terminal

In a terminal, BarGauge is `tui-kiso` `BarGauge`: the group label as a
section (the label in `muted-foreground` and the look's rule), then one
[Meter](meter.md#terminal) row per measurement. Labels share one column,
up to a third of the row, and values align right at the edge. `format`
gives every known value the same unit and precision.

- `.thresholds(warn, danger)` tones each row by its own value: `warning`
  from `warn`, `danger` from `danger`. A group of rows then shows which
  one is near its limit without a legend.
- A missing value reads "Not collected" over the hatch, and an empty group
  reads "No measurements." under the label.
- `.indent(0)` sets the rows flush, for a gauge inside a
  [Card](card.md#terminal).
- The gauge has no keys.

See [terminal interfaces](../terminal-interfaces.md).
