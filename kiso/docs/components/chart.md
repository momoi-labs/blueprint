# Chart

## Purpose

Read several metric series across a collection window. pg-probe needs to
correlate CPU, memory, disk, and database activity at the same instant.
[Issue #93](https://github.com/momoi-labs/blueprint/issues/93) records that need.
Use [Sparkline](sparkline.md) for a small, single-series trend.

## Anatomy and forms

A named figure contains axes, horizontal grid lines, a plot, an inspection
readout, [ChartLegend](chart-legend.md), and a disclosure of exact samples.
`line` is the default. `stacked-area` shows nonnegative contributions to a
total. No gradients, curves that overshoot observations, or animation.

Any number of series share a unit and timestamp axis. Put the unit in the
figure label, such as "CPU by state (%)". Give each series a unique key and
label. An optional slot, a positive integer, fixes its color and numbered
label across panels. Slots must be unique within a chart. Slots 1 to 5 use
the validated palette. Slot 6 and later get a generated color: the first four
fill the hues between the palette's own, then the hue turns by the golden
angle. Generated colors are not checked for color-vision deficiency, so the
numbered label and exact values carry identity. Prefer five series or fewer
when the reader must tell lines apart at a glance. Keep ascending slot order in stacks. Never encode health with a slot.

In standard layout, `height` defaults to 200 pixels. Width follows the parent. Axes and their labels
remain visible. `min` and `max` establish comparable scales across panels;
otherwise lines use their extent and stacks start at zero. Stacks reject
negative values. Use lines for signed data.

## Data and gaps

`data` contains `{ timestamp, values }`, where timestamps are epoch
milliseconds in strictly increasing order. Supply every expected collection
timestamp, including slots the collector missed. Values are keyed by series.
A null, absent, or nonfinite measurement is unavailable, never zero. The
component does not infer a sampling interval or interpolate missing samples.

Lines break at gaps. A stack breaks across all series when any contribution
is missing, because its total is unknown. The readout and tables retain known
contributions at that timestamp. An isolated sample draws a point.

The summary ignores missing samples for min, max, and arithmetic mean. Current
means the final timestamp, including an unavailable value. It never silently
substitutes an older sample. Statistics describe the supplied window only.

## Interaction and accessibility

The figure has a visible caption and an accessible name. Tab focuses the plot;
Left and Right inspect adjacent samples through Recharts' accessibility layer.
Pointer hover and touch inspect the same readout. The floating readout or sidebar names the
selected timestamp and every series, including "Not collected" values.

Pass `onRangeSelect` to zoom by dragging. Press on the plot with a mouse or
pen and drag to another sample; a tinted band marks the selection. Release
calls `onRangeSelect` with `{ from, to }`, the ordered timestamps of the
samples at both ends. Escape before release cancels the drag. A click
without a drag selects no range; it pins the timestamp, as described below. The product applies the range, usually as the value of its
[TimeRangeControl](time-range-control.md), which stays the keyboard and touch
path and the way back to the entire run or to live.

Pass the same `syncId` to related charts to synchronize by timestamp. Products
must supply the same expected timestamp grid and window to that group. Array
positions alone do not establish correspondence. Panels retain their own
series and scales.

Only the inspected chart shows the floating readout and the crosshair. The
other charts in the group draw a dashed line and a dot on each series at the
same timestamp. A chart without a sample at that timestamp draws nothing.
Kiso shares the timestamp itself instead of Recharts' `syncId`, so a page with
many synchronized panels stays responsive on every pointer move.

A click or tap on a plot without a drag pins that timestamp across the group.
Each chart draws a solid line and a readout with the values at that time; a
sidebar legend shows them instead. Inspecting another sample keeps the pin.
Click or tap any plot in the group again to clear it. On the keyboard, Enter
or Space on a focused plot pins the sample Left and Right inspect, and Escape
clears the pin. A chart without `syncId` pins on its own.

Series use continuous strokes. Numbered labels, per-series highlighting,
and the exact table provide identification beyond color. Select a legend
label with pointer, touch, Enter, or Space to highlight that series; select
it again to clear. The active label is underlined and exposes `aria-pressed`.
Other series stay in the plot and in every readout. The
"View exact values" disclosure exposes every sample as a native table, with
full timestamps and unrounded source numbers. Include units in the chart
label; formatters change display text, never the exact table. Scrolling stays
inside the table at narrow widths.

Tab reaches the exact-values summary. Enter or Space opens it. No essential
information requires hover, color discrimination, animation, or a live
announcement on every background refresh. Keep series labels descriptive.

## States

- Empty or wholly unavailable data: retain the caption, summary, exact table,
  and plot height; show "No collected samples in this window."
- Partial collection: draw gaps and preserve the available numbers.
- One sample: show a point and the tables.
- Loading: compose a [Skeleton](skeleton.md) at the expected plot height.
- Error: compose an [Alert](alert.md) with the cause and retry action. Label
  retained data as stale. An empty chart is not an error message.

## Time zone and locale

`timeZone` (an IANA name) and `locale` are optional. With both omitted, the
axis, readout, and exact table show UTC ISO timestamps, and the table caption
names UTC. When a consumer passes either one, Kiso formats with
`Intl.DateTimeFormat` in `timeZone`, UTC when only `locale` is given. The
axis and readout show the time to the second; `formatTime` still wins for
both. The exact table always shows the full date, the time to the second,
milliseconds when a sample has them, and the UTC offset, in `timeZone`. Its
caption names the zone. Pass the same zone as the page's
[TimeRangeControl](time-range-control.md).

## Labels

`labels` localizes the fixed text: `notCollected`, `empty`, `timestamp`,
`values` (the exact values disclosure) and `help` (the plot's keyboard
instructions). `summary(label)` and `samples(label, timeZone)` build the
captions of the legend and the exact table from the chart label; the exact
table's caption also gets the zone name. Chart passes `labels` on to
[ChartLegend](chart-legend.md#labels), so one object also sets the legend's
keys. Defaults are the English text above. Errors for invalid props stay in
English.

```tsx
<Chart label="CPU (%)" data={samples} series={series} labels={{
  notCollected: "Não coletado", empty: "Nenhuma amostra coletada nesta janela.",
  summary: label => `${label}: resumo`, current: "Atual",
}} />
```

## When to use

- For one or more metric series read across a collection window.
- When people compare values at the same instant or read them against an axis.
- When a gap in collection must stay visible as a gap.
- `stacked-area` when nonnegative parts add up to a meaningful total.

## When NOT to use

- Do not use for a small, single-series trend; use
  [Sparkline](sparkline.md).
- Do not use for one current value; use [Stat](stat.md), or
  [Meter](meter.md) when it has a known limit.
- Do not use to compare current values between items; use
  [BarGauge](bar-gauge.md).
- Do not combine series with different units; give each unit its own Chart.

## Print

A Chart measures its width when it draws and does not redraw for print.
Draw it as wide as it prints: inside a [Report](../patterns/report.md), whose
page is as wide as the sheet. On paper the exact values Disclosure, the
synchronized marker and the pinned readout do not print; the legend table
does. The summary table does not scroll and its cells wrap.

## Tokens and implementation

Series use `--color-chart-1`, `--color-chart-2`, `--color-chart-3`,
`--color-chart-4`, and `--color-chart-5`; later slots use a generated
`light-dark(oklch(…))` color in the same lightness band. Axes use
`--color-muted-foreground`; grid lines use `--color-border`; the crosshair
uses `--color-border-strong`. Focus uses `--color-focus`. The readout uses
`--color-elevated-surface`, `--color-foreground`, and `--shadow-md`.

## Presentation options

| Prop | Values | Default |
| --- | --- | --- |
| `variant` | `line`, `stacked-area` | `line` |
| `layout` | `standard`, `compact`, `split`, `spark` | Inherited `data-chart-layout`, otherwise `standard`. `spark` is set per chart only |
| `headline` | A reading, such as `<>2.6 <small>tps</small></>` | None |
| `defaultPinned` | A timestamp in the data | None |
| `legend` | `table`, `inline`, `sidebar` | Inherited `data-chart-legend`, otherwise `table` |
| `summary` | Ordered columns from `min`, `max`, `avg`, `current`, `p50`, `p75`, `p90`, `p95`, `p99` | `min`, `max`, `avg`, `current`. See [ChartLegend](chart-legend.md#summary-columns) |
| `chartStyle` | `solid`, `pixel`, `halftone`, `rounded` | Inherited `data-chart-style`, otherwise `solid` |
| `chartLine` | `straight`, `stepped`, `curved` | `chartStyle`'s line, or the inherited `data-chart-line` |
| `chartFill` | `none`, `dots`, `tint`, `squares`, `scanlines` | `chartStyle`'s fill, or the inherited `data-chart-fill` |
| `highlightSeries` | A series key or null | Local selection |

Standard uses a 200-pixel plot; compact uses 165 pixels and tighter spacing.
In an expanded [DashboardPanel](dashboard-grid.md#expand), the plot takes the
height the dialog leaves after the legend and the exact-values summary, and
never less than its layout's height. Opening the exact values scrolls the
dialog instead of shrinking the plot. An expanded Chart ignores `syncId`, so
inspecting it does not move the Charts left on the grid.
Split gives each series a labelled 90-pixel lane on one shared numeric scale,
with synchronized timestamps. Explicit `height` overrides the plot or lane
height. Split accepts only line charts; passing it with stacked-area throws
an error because a stack must retain one common plot. An inherited split
leaves a stacked chart on one standard plot.

Spark draws the plot alone, 80 pixels high: no value axis, no grid and no
legend. The time axis shows the first time, the pinned time in `--color-link`,
and the last time, in `--font-mono`. The title takes `--type-size-label` in
`--color-muted-foreground`, and `headline` shows the reading under it at
`--type-size-display`; a `small` inside it is the unit or context. A pin draws
its line and dots without the floating readout, because the headline carries
the reading. The exact values stay in the document for assistive technology,
without a visible disclosure. Use spark for a reading at a glance, such as a
product page or a summary card; use standard for a reading the person works
with.

`defaultPinned` pins a timestamp when the Chart mounts, if its `syncId` group
has no pin yet. Every Chart in the group shows it. A click, Enter, Space or
Escape changes it as usual.

`data-chart-layout` and `data-chart-legend` on `html` or a containing element
set the layout and legend for every Chart inside. The `layout` and `legend`
props override them for one chart.

Table keeps min, max, average, and current visible. Inline shows current values
in a wrapping legend. Sidebar shows current values at rest and the inspected
instant on hover, keyboard navigation, or touch, without a floating readout.
At narrow widths it moves below the plot. All forms keep the exact table.

`highlightSeries` makes highlighting controlled; pass null to clear it. Pair
it with `onHighlightSeriesChange` to update selection from the legend. Omitting
it enables local selection. Unknown keys produce no highlight, including when
a series disappears after a data change. Highlighting changes emphasis only;
it never removes contributions or changes the stack's total or scale.

Keyboard instructions remain available through the plot's accessible
description instead of taking permanent space above every plot.

## Chart appearance

Appearance has two axes, set by `data-chart-line` and `data-chart-fill` or
by the `data-chart-style` preset.

The line: straight keeps thin, straight segments. Stepped draws small
horizontal and vertical stairs between the same sample positions, with square
inspection and isolated sample markers. Curved uses monotone curves between
neighboring samples and round line ends and markers. Stacked boundaries stay
linear with a curved line, so their contributions retain the same geometry.

The fill sits under each line in the series' own color: none, a dot screen,
a light tint, a screen of small squares, or horizontal scanlines. A stacked
area always has an area, so with no fill it uses the tint.

Every treatment preserves gaps, the palette, highlight behavior, scales,
and exact values. Chart treatment is independent of panel borders. Floating
readouts follow the existing control corner and frame settings.

The React component composes Recharts `ComposedChart`, `Line`, `Area`, axes,
and Tooltip, with animation disabled and `connectNulls={false}`. Synchronization
uses `syncMethod="value"`. See the [Recharts API](https://recharts.github.io/en-US/api/AreaChart/).
The existing `.chart` SVG helpers remain compatible; the component frame uses
`.framed-chart` to avoid changing older SVG consumers.

## Terminal

In a terminal, Chart is `tui-kiso` `Chart`, a line chart drawn in braille.
From the top: the caption as a section (the label in `muted-foreground`,
then the look's rule, with optional text at its end, such as "last
hour"), the plot, the times under it, a blank row and the
[ChartLegend](chart-legend.md#terminal). Rows start two columns in, as on
a page. `.indent(0)` sets them flush, for a chart inside a
[Card](card.md#terminal), which already pads its content.

| Part | Terminal form |
| --- | --- |
| Series | Braille lines in `chart-1` to `chart-5` by slot. A slot after 5 starts again at `chart-1`; its number still names it |
| Scale | The highest and lowest value, and the middle one from five rows of plot, in `subtle-foreground`, aligned right |
| Grid | A faint dotted `┈` in `border` on each row of the scale |
| Times | The labels the product passes, in `subtle-foreground`, spread from the first sample to the last. A label that would touch the one before it drops |

- Lines break at a missing sample, and a lone sample is a dot. The
  component does not interpolate.
- `range` gives a fixed scale, so charts side by side compare. Without
  it the scale runs from the lowest sample to the highest, and a flat
  series draws across the middle.
- Where two series cross in one cell, the later one shows. Keep to five
  series or fewer.
- An empty or wholly missing window keeps the plot's rows and reads "No
  collected samples in this window." in the middle.
- In a short area the plot keeps its rows. The table legend needs five
  rows of plot and the inline one four; below that the legend drops.
  Below three rows the times go, then the caption. Any size draws without
  a panic.
- To change the window, pair the chart with a
  [TimeRangeControl](time-range-control.md#terminal) and pass the new
  samples and times.
- The terminal chart has no keys: no inspection, pinning, range selection
  or highlight, and no exact values table. Show the exact values on
  another page or in the legend.
- Stacked areas, split lanes and the chart appearance options do not
  apply.

See [terminal interfaces](../terminal-interfaces.md).
