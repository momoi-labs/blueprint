"use client"

import * as React from "react"
import { clsx as cn } from "clsx"
import { createPortal } from "react-dom"
import { Area, CartesianGrid, ComposedChart, Line, ResponsiveContainer, Tooltip, XAxis, YAxis,
  usePlotArea, useXAxisInverseDataSnapScale, useXAxisScale, useYAxisScale } from "recharts"
import { ChartLegend, ChartSeriesLabel, type ChartLegendProps } from "./chart-legend.js"
import { ChartDot, ChartPattern, pixelCurve, useChartAppearance, type ChartLayout, type ChartLine, type ChartLegendPlacement, type ChartTreatmentProps } from "./chart-style.js"
import { ChartFillContext, useChartFill } from "./chart-fill.js"
import { chartPinned, clearChartPin, setChartHover, toggleChartPin, useChartPinned, useChartSync } from "./chart-sync.js"
import { chartColor, chartSlot, formatChartTime, formatChartValue, measured,
  validateChart, type ChartSample, type ChartSeries, type ChartSummaryStat } from "./chart-data.js"
import type { TimeRange } from "./time-range-control.js"
import { dateFormat, validTimeZone } from "./time-zone.js"

export type { ChartSample, ChartSeries } from "./chart-data.js"

const defaultLabels = {
  notCollected: "Not collected", empty: "No collected samples in this window.",
  timestamp: "Timestamp", values: "View exact values",
  help: "Focus the chart and use Left and Right to inspect samples. Press Enter to mark the inspected sample in every synchronized chart, and Escape to clear it. Select a series in the legend to highlight it. Exact values are available below.",
  summary: (label: string) => `${label}: summary`,
  samples: (label: string, timeZone: string) => `${label}: collected samples, timestamps in ${timeZone}`,
}

export type ChartProps = Omit<React.ComponentProps<"figure">, "children"> & {
  data: readonly ChartSample[]
  series: readonly ChartSeries[]
  label: string
  variant?: "line" | "stacked-area"
  /** Overrides the inherited data-chart-layout, otherwise standard. `spark`
      draws the plot alone: no value axis, grid or legend, and a time axis
      with the first, the pinned and the last time. */
  layout?: ChartLayout | "spark"
  /** A reading under the title, such as the value at the pinned time. */
  headline?: React.ReactNode
  /** A timestamp to pin when the group has no pin yet. */
  defaultPinned?: number
  /** Overrides the inherited data-chart-legend, otherwise table. */
  legend?: ChartLegendPlacement
  /** Columns of the table legend, in order. Default min, max, avg and current. */
  summary?: readonly ChartSummaryStat[]
  /** A controlled highlight. Pass null to clear it, or omit for local selection. */
  highlightSeries?: string | null
  onHighlightSeriesChange?: (key: string | null) => void
  height?: number
  /** Panels in a group inspect the same timestamp, not the same array index. */
  syncId?: string
  formatTime?: (timestamp: number) => string
  /** IANA time zone for times. With timeZone and locale both omitted, times
      stay UTC ISO strings. */
  timeZone?: string
  locale?: string
  formatValue?: (value: number) => string
  min?: number
  max?: number
  /** Drag across the plot with a mouse or pen to select samples from one
      timestamp to another. TimeRangeControl stays the keyboard and touch path. */
  onRangeSelect?: (range: TimeRange) => void
  /** Localizes the fixed text. Chart passes the legend's keys on to ChartLegend. */
  labels?: Partial<typeof defaultLabels> & NonNullable<ChartLegendProps["labels"]>
} & ChartTreatmentProps

export function Chart({ data, series, label, variant = "line", layout: requestedLayout, legend: legendProp, summary, headline, defaultPinned,
  highlightSeries, onHighlightSeriesChange, height: heightProp, syncId,
  formatTime: formatTimeProp, timeZone, locale, formatValue = formatChartValue, min, max, onRangeSelect, labels,
  chartStyle, chartLine, chartFill, ref, className, onKeyDown, ...props }: ChartProps) {
  const id = React.useId()
  const spark = requestedLayout === "spark"
  const layoutProp = spark ? "standard" : requestedLayout
  const text = { ...defaultLabels, ...labels }
  const zoned = timeZone !== undefined || locale !== undefined
  const zone = timeZone ?? "UTC"
  if (zoned && !validTimeZone(zone)) throw new RangeError("Chart time zone must be a valid IANA name.")
  const zonedTime = React.useCallback((timestamp: number) => dateFormat(locale, { timeZone: zone,
    hour: "2-digit", minute: "2-digit", second: "2-digit" }).format(timestamp), [locale, zone])
  const formatTime = formatTimeProp ?? (zoned ? zonedTime : formatChartTime)
  // The exact table always names the date, the second, and the offset.
  const fractional = data.some(sample => sample.timestamp % 1000 !== 0)
  const exactTime = zoned ? (timestamp: number) => dateFormat(locale, { timeZone: zone, year: "numeric",
    month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit",
    ...(fractional ? { fractionalSecondDigits: 3 as const } : {}), timeZoneName: "longOffset" }).format(timestamp)
    : formatChartTime
  const frame = React.useRef<HTMLElement>(null)
  const fillCtx = React.useContext(ChartFillContext)
  const appearance = useChartAppearance(frame, { chartStyle, chartLine, chartFill }, layoutProp, legendProp, Boolean(fillCtx))
  const { line, fill, mono, legend } = appearance
  // An inherited split cannot hold a stack, so a stacked chart keeps one plot.
  const layout = !layoutProp && appearance.layout === "split" && variant === "stacked-area" ? "standard" : appearance.layout
  const defaultHeight = spark ? 80 : layout === "compact" ? 165 : layout === "split" ? 90 : 200
  // In an expanded DashboardPanel the plot takes the room the dialog leaves.
  const expanded = useChartFill(frame, `${label}|${layout}|${legend}`, defaultHeight, heightProp)
  const height = heightProp ?? expanded.height ?? defaultHeight
  const bold = line === "stepped" || line === "curved"
  const [localHighlight, setLocalHighlight] = React.useState<string | null>(null)
  // Charts with the same syncId share the inspected and pinned timestamps
  // through a Kiso store, not Recharts' syncId. An expanded Chart, or one
  // without a syncId, keeps a group of its own.
  const group = (expanded.fill ? undefined : syncId) ?? id
  const pinned = useChartPinned(group)
  React.useEffect(() => {
    if (defaultPinned !== undefined && chartPinned(group) === null) toggleChartPin(group, defaultPinned)
  }, [group, defaultPinned])
  const [source] = React.useState(() => ({}))
  const inspected = React.useRef<number | null>(null)
  const pick = React.useRef<ChartPick | null>(null)
  const inspect = React.useCallback((timestamp: number | null) => {
    inspected.current = timestamp
    setChartHover(group, source, timestamp)
  }, [group, source])
  React.useEffect(() => () => setChartHover(group, source, null), [group, source])
  // A drag moves the band in the DOM. Rendering the Chart on every pointer
  // move is far too slow for a stack of many series.
  const drag = React.useRef<{ from: number; to: number; x1: number; x2: number } | null>(null)
  const stopDrag = React.useRef<(() => void) | null>(null)
  React.useEffect(() => () => stopDrag.current?.(), [])
  const paintDrag = () => frame.current?.querySelectorAll<HTMLElement>(".chart-range-band").forEach(band => {
    const range = drag.current
    band.hidden = !range || range.from === range.to
    if (!range) return
    band.style.left = `${Math.min(range.x1, range.x2)}px`
    band.style.width = `${Math.abs(range.x2 - range.x1)}px`
  })
  const requestedHighlight = highlightSeries === undefined ? localHighlight : highlightSeries
  const highlighted = series.some(item => item.key === requestedHighlight) ? requestedHighlight : null
  const highlight = (key: string | null) => {
    if (highlightSeries === undefined) setLocalHighlight(key)
    onHighlightSeriesChange?.(key)
  }
  validateChart(data, series)
  if (layout === "split" && variant === "stacked-area") {
    throw new RangeError("Split layout requires line charts. Stacked areas share one plot.")
  }
  if (variant === "stacked-area" && data.some(sample => series.some(item => measured(sample.values[item.key]) && sample.values[item.key]! < 0))) {
    throw new RangeError("Stacked areas require nonnegative values. Use lines for signed data.")
  }
  if (!Number.isFinite(height) || height <= 0 || (min !== undefined && !Number.isFinite(min))
    || (max !== undefined && !Number.isFinite(max)) || (min !== undefined && max !== undefined && min >= max)) {
    throw new RangeError("Chart height must be positive and numeric bounds must be finite and ordered.")
  }
  // A partial stack has an unknown total. Omit the entire column rather than
  // drawing the missing contribution as zero. Tables retain the known values.
  const plot = React.useMemo(() => data.map(sample => {
    const gap = variant === "stacked-area" && series.some(item => !measured(sample.values[item.key]))
    return { timestamp: sample.timestamp, values: series.map(item =>
      !gap && measured(sample.values[item.key]) ? sample.values[item.key] : null) }
  }), [data, series, variant])
  const hasData = React.useMemo(() => plot.some(sample => sample.values.some(measured)), [plot])
  const displayValue = (value: number | null | undefined) => measured(value) ? formatValue(value) : text.notCollected
  const { splitMin, splitMax } = React.useMemo(() => {
    const known = plot.flatMap(sample => sample.values).filter(measured)
    let lo = min ?? Math.min(0, ...known)
    let hi = max ?? Math.max(0, ...known)
    if (lo === hi) {
      if (max === undefined) hi += Math.max(1, Math.abs(hi) * 0.1)
      else lo -= Math.max(1, Math.abs(lo) * 0.1)
    }
    return { splitMin: lo, splitMax: hi }
  }, [plot, min, max])
  const sampleAt = (index: unknown) => typeof index === "number" ? plot[index]?.timestamp
    : typeof index === "string" && index !== "" ? plot[Number(index)]?.timestamp : undefined
  type Pointer = { activeTooltipIndex?: unknown; activeCoordinate?: { x: number } }
  const selectRange = onRangeSelect && plot.length > 1 ? onRangeSelect : undefined
  // A press that ends on the same sample is a click and pins that timestamp.
  // A press that moves to another sample is a drag and selects a range.
  const pointerHandlers = {
    onMouseDown: (state: Pointer, event: React.SyntheticEvent) => {
      const mouse = event as React.MouseEvent
      // A tap, or a click right after the pointer arrives, comes before
      // Recharts reads the pointer, so find the sample under it here.
      const active = sampleAt(state.activeTooltipIndex)
      const picked = active === undefined && mouse.currentTarget instanceof Element
        ? pick.current?.(mouse.clientX - mouse.currentTarget.getBoundingClientRect().left) : undefined
      const at = active ?? picked?.at, x = picked ? picked.x : state.activeCoordinate?.x
      if (at === undefined || x === undefined || mouse.button !== 0) return
      stopDrag.current?.()
      drag.current = { from: at, to: at, x1: x, x2: x }
      // The drag may end outside the plot, and Escape cancels it.
      const end = () => {
        const range = drag.current
        stop()
        if (!range) return
        if (range.from === range.to) toggleChartPin(group, range.from)
        else selectRange?.({ from: Math.min(range.from, range.to), to: Math.max(range.from, range.to) })
      }
      const cancel = (key: KeyboardEvent) => { if (key.key === "Escape") { key.preventDefault(); stop() } }
      const stop = () => {
        drag.current = null
        paintDrag()
        document.removeEventListener("mouseup", end)
        document.removeEventListener("keydown", cancel)
        stopDrag.current = null
      }
      document.addEventListener("mouseup", end)
      document.addEventListener("keydown", cancel)
      stopDrag.current = stop
    },
    onMouseMove: (state: Pointer) => {
      const at = sampleAt(state.activeTooltipIndex), x = state.activeCoordinate?.x
      if (!drag.current || at === undefined || x === undefined || at === drag.current.to) return
      drag.current = { ...drag.current, to: at, x2: x }
      if (selectRange) paintDrag()
    },
  }
  const textured = fill === "dots" || fill === "squares" || fill === "scanlines"
  const needsPattern = textured || (mono && variant === "stacked-area")
  const renderPlot = (indices: number[], lane?: ChartSeries, laneSyncId?: string) => {
    const direct = !!(expanded.fill && expanded.width)
    const chartEl = <ComposedChart data={plot} width={direct ? expanded.width : undefined} height={direct ? height : undefined}
        syncId={layout === "split" ? laneSyncId : undefined} syncMethod="value" accessibilityLayer
        aria-label={lane ? `${label}: ${lane.label}` : label} aria-describedby={`${id}-help`}
        margin={spark ? { top: 4, right: 0, bottom: 0, left: 0 } : { top: 8, right: 20, bottom: 0, left: 0 }} {...pointerHandlers}>
        {needsPattern && <defs>{indices.map(index => <ChartPattern key={series[index]!.key} id={`${id}-fill-${index}`}
          color={chartColor(chartSlot(series[index]!, index))} fill={fill}
          hatch={mono && variant === "stacked-area" ? chartSlot(series[index]!, index) : undefined} />)}</defs>}
        {!spark && <CartesianGrid vertical={!!mono} stroke="var(--color-border)" strokeWidth={0.5} />}
        <XAxis dataKey="timestamp" type="number" domain={["dataMin", "dataMax"]} scale="time"
          axisLine={false} tickLine={mono && !spark ? { stroke: "var(--color-border-strong)" } : false} tickFormatter={formatTime} minTickGap={spark ? 8 : 48}
          ticks={spark && data.length ? [...new Set([data[0]!.timestamp, ...(pinned !== null ? [pinned] : []), data.at(-1)!.timestamp])] : undefined}
          interval={spark ? 0 : undefined}
          tick={spark ? (tick: { x?: number | string; y?: number | string; payload?: { value: number } }) => <text x={tick.x} y={tick.y} dy={12}
            textAnchor={tick.payload?.value === data[0]?.timestamp ? "start" : tick.payload?.value === data.at(-1)?.timestamp ? "end" : "middle"}
            className="chart-spark-tick" data-pinned={tick.payload?.value === pinned || undefined}>{formatTime(tick.payload?.value ?? 0)}</text>
            : { fill: "var(--color-muted-foreground)" }} />
        <YAxis domain={layout === "split" ? [splitMin, splitMax]
          : [min ?? (variant === "stacked-area" ? 0 : "auto"), max ?? "auto"]}
          tickCount={3} axisLine={false} tickLine={false} hide={spark}
          tickFormatter={formatValue} tick={{ fill: "var(--color-muted-foreground)" }} width={56} />
        <Tooltip filterNull={false} isAnimationActive={false}
          cursor={{ stroke: "var(--color-border-strong)", strokeDasharray: "3 3" }}
          content={({ active, label: timestamp }) => <ChartReadout active={active}
            timestamp={Number(timestamp)} data={data} series={series} formatTime={formatTime}
            displayValue={displayValue} sidebar={legend === "sidebar"}
            onInspect={!lane || indices[0] === 0 ? inspect : undefined} />} />
        {indices.map(index => {
          const item = series[index]!
          const slot = chartSlot(item, index)
          const dimmed = highlighted !== null && item.key !== highlighted
          const hasIsolated = plot.some((sample, at) =>
            measured(sample.values[index]) && !measured(plot[at - 1]?.values[index]) && !measured(plot[at + 1]?.values[index]),
          )
          const needsDots = (mono && !spark) || hasIsolated
          const common = { dataKey: `values.${index}`, name: item.label, stroke: chartColor(slot),
            strokeWidth: item.key === highlighted ? (bold ? 2.7 : 2.2) : bold ? 2 : 1.5,
            strokeOpacity: dimmed ? 0.3 : 1, strokeLinecap: line === "curved" ? "round" as const : "butt" as const,
            strokeLinejoin: line === "curved" ? "round" as const : "miter" as const,
            connectNulls: false, isAnimationActive: false,
            dot: needsDots ? (dotProps: { cx?: number; cy?: number; index?: number }) => {
              const at = dotProps.index ?? -1
              const isolated = measured(plot[at]?.values[index])
                && !measured(plot[at - 1]?.values[index]) && !measured(plot[at + 1]?.values[index])
              const every = Math.max(1, Math.ceil(plot.length / 12))
              if (mono && !spark && !isolated && measured(plot[at]?.values[index]) && (at + index * Math.floor(every / 2)) % every === 0
                && dotProps.cx !== undefined && dotProps.cy !== undefined)
                return <rect key={at} x={dotProps.cx - 2.5} y={dotProps.cy - 2.5} width={5} height={5} strokeWidth={1}
                  stroke={chartColor(slot)} fill={slot % 2 ? "var(--color-card)" : chartColor(slot)} opacity={dimmed ? 0.3 : 1} />
              return <ChartDot key={at} cx={dotProps.cx} cy={dotProps.cy} r={isolated ? 3 : 0}
                line={line} fill={chartColor(slot)} opacity={dimmed ? 0.3 : 1} />
            } : false, activeDot: (dotProps: { cx?: number; cy?: number }) => <ChartDot {...dotProps}
              line={line} fill={chartColor(slot)} opacity={dimmed ? 0.3 : 1} /> }
          const curve = line === "stepped" ? pixelCurve : line === "curved" && variant === "line" ? "monotone" : "linear"
          // A stack needs an area even without a fill; it uses the tint.
          return variant === "stacked-area" || fill !== "none"
            ? <Area key={item.key} {...common} type={curve} stackId={variant === "stacked-area" ? "total" : undefined}
                fill={needsPattern ? `url(#${id}-fill-${index})` : chartColor(slot)}
                fillOpacity={mono && variant === "stacked-area" ? (dimmed ? 0.15 : slot % 5 === 2 ? 1 : 0.7) : dimmed ? 0.06 : 0.2} />
            : <Line key={item.key} {...common} type={curve} />
        })}
        <ChartSyncMarker group={group} source={source} plot={plot} data={data} series={series} indices={indices}
          stacked={variant === "stacked-area"} line={line} highlighted={highlighted} pick={!lane || indices[0] === 0 ? pick : undefined}
          readout={!spark && legend !== "sidebar" && (!lane || indices[0] === 0)} formatTime={formatTime} displayValue={displayValue} />
      </ComposedChart>
    return <div className="chart-plot" style={{ height }} data-range-select={selectRange ? "" : undefined}>
      {expanded.ready && (direct ? chartEl : <ResponsiveContainer width="100%" height="100%">{chartEl}</ResponsiveContainer>)}
      {selectRange && <div className="chart-range-band" hidden aria-hidden="true" />}
    </div>
  }
  const legendProps = { data, series, label: text.summary(label), variant: legend, summary, formatValue, formatTime,
    highlightSeries: highlighted, onHighlightSeriesChange: highlight, labels }
  // Only a sidebar follows the inspected timestamp, so only it subscribes.
  const legendContent = legend === "sidebar"
    ? <ChartSidebarLegend group={group} {...legendProps} />
    : <ChartLegend {...legendProps} />
  const splitSyncKey = layout === "split" ? series.map(item => item.key).join("\0") : ""
  return <figure {...props} ref={element => {
    frame.current = element
    if (typeof ref === "function") return ref(element)
    if (ref) ref.current = element
  }} data-slot="chart" data-variant={variant} data-layout={spark ? "spark" : layout} data-legend={legend} data-line={line} data-fill={fill}
    className={cn("framed-chart", className)} aria-labelledby={`${id}-title`} onKeyDown={event => {
      onKeyDown?.(event)
      if (event.defaultPrevented || drag.current) return
      if (event.key === "Escape" && chartPinned(group) !== null) {
        event.preventDefault()
        clearChartPin(group)
      } else if ((event.key === "Enter" || event.key === " ") && inspected.current !== null
        && event.target instanceof Element && event.target.closest(".chart-plot")) {
        event.preventDefault()
        toggleChartPin(group, inspected.current)
      }
    }}>
    <figcaption id={`${id}-title`} className="t-h3">{label}</figcaption>
    {headline != null && <div className="chart-headline">{headline}</div>}
    <p id={`${id}-help`} className="chart-help">{text.help}</p>
    <div className="chart-body">
      <div className="chart-plots">
        {hasData ? layout === "split" ? series.map((item, index) => <div className="chart-lane" key={item.key}>
          <div className="chart-lane-heading"><ChartSeriesLabel series={item} index={index} />
            <span>{displayValue(data.at(-1)?.values[item.key])}</span></div>
          <SplitLane syncId={series.length > 1 ? id : undefined} primary={index === 0}
            active={expanded.ready} syncKey={splitSyncKey}
            render={laneSyncId => renderPlot([index], item, laneSyncId)} />
        </div>) : renderPlot(series.map((_, index) => index))
          : <div className="chart-empty hatch" style={{ minHeight: height }}>{text.empty}</div>}
      </div>
      {!spark && legend === "sidebar" && legendContent}
    </div>
    {!spark && legend !== "sidebar" && legendContent}
    {/* A spark keeps the exact values for assistive technology only. */}
    <details className={cn("disclosure chart-values", spark && "chart-help")} open={spark || undefined}>
      <summary>{text.values}</summary>
      <div className="chart-table-scroll"><table className="chart-table">
        <caption>{text.samples(label, zone)}</caption>
        <thead><tr><th scope="col">{text.timestamp}</th>{series.map(item => <th scope="col" key={item.key}>{item.label}</th>)}</tr></thead>
        <tbody>{data.map(sample => <tr key={sample.timestamp}><th scope="row">{exactTime(sample.timestamp)}</th>
          {series.map(item => <td key={item.key}>{measured(sample.values[item.key]) ? String(sample.values[item.key]) : text.notCollected}</td>)}
        </tr>)}</tbody>
      </table></div>
    </details>
  </figure>
}

// Enable lane 0's syncId two passive effects after mount or sibling-series
// changes so sibling split lanes finish registering Recharts tooltipTicks and
// sync listeners before lane 0 emits TOOLTIP_SYNC_EVENT, without crossing a
// frame. Wrapping every lane uniformly keeps focus mounted across 2 -> 1 -> 2
// series updates, and transitioning from rendered state stays idempotent under
// React.StrictMode's double-effect mount.
function SplitLane({ syncId, primary, active, syncKey, render }: {
  syncId: string | undefined
  primary: boolean
  active: boolean
  syncKey: string
  render: (laneSyncId: string | undefined) => React.ReactNode
}) {
  const [state, setState] = React.useState<{ key: string | null; step: number }>({ key: null, step: 0 })
  const gated = primary && active && syncId !== undefined
  React.useEffect(() => {
    if (!gated) {
      if (state.step !== 0) setState({ key: null, step: 0 })
      return
    }
    if (state.key !== syncKey) setState({ key: syncKey, step: 1 })
    else if (state.step < 2) setState({ key: syncKey, step: 2 })
  }, [gated, syncKey, state.key, state.step])
  return <>{render(gated ? (state.key === syncKey && state.step >= 2 ? syncId : undefined) : syncId)}</>
}

// Observe Recharts' synchronized tooltip state after render. This keeps the
// sidebar on the same timestamp for mouse, keyboard, touch, and sibling panels.
function ChartReadout({ active, timestamp, data, series, formatTime, displayValue, sidebar, onInspect }: {
  active: boolean
  timestamp: number
  data: readonly ChartSample[]
  series: readonly ChartSeries[]
  formatTime: (timestamp: number) => string
  displayValue: (value: number | null | undefined) => string
  sidebar: boolean
  onInspect?: (timestamp: number | null) => void
}) {
  const sample = active ? data.find(item => item.timestamp === timestamp) : undefined
  const inspectedTimestamp = sample?.timestamp ?? null
  React.useEffect(() => { onInspect?.(inspectedTimestamp) }, [onInspect, inspectedTimestamp])
  if (!sample || sidebar) return null
  return <ChartInspection role="status" sample={sample} series={series} formatTime={formatTime} displayValue={displayValue} />
}

function ChartInspection({ sample, series, formatTime, displayValue, className, ...props }: React.ComponentProps<"div"> & {
  sample: ChartSample
  series: readonly ChartSeries[]
  formatTime: (timestamp: number) => string
  displayValue: (value: number | null | undefined) => string
}) {
  return <div {...props} className={cn("chart-inspection", className)}>
    <strong>{formatTime(sample.timestamp)}</strong>
    <dl>{series.map((item, index) => <React.Fragment key={item.key}>
      <dt><ChartSeriesLabel series={item} index={index} /></dt><dd>{displayValue(sample.values[item.key])}</dd>
    </React.Fragment>)}</dl>
  </div>
}

type PlotSample = { timestamp: number; values: (number | null | undefined)[] }
type ChartPick = (x: number) => { at: number; x: number } | undefined

// The other Charts of a group mark the inspected timestamp with a line and
// dots, and a pinned timestamp with a solid line and its values. This
// subtree alone renders on hover; the plot, legend, and tables do not.
function ChartSyncMarker({ group, source, plot, data, series, indices, stacked, line, highlighted, pick, readout, formatTime, displayValue }: {
  group: string
  source: object
  plot: readonly PlotSample[]
  data: readonly ChartSample[]
  series: readonly ChartSeries[]
  indices: readonly number[]
  stacked: boolean
  line: ChartLine
  highlighted: string | null
  pick?: React.RefObject<ChartPick | null>
  readout: boolean
  formatTime: (timestamp: number) => string
  displayValue: (value: number | null | undefined) => string
}) {
  const { hover, source: hovering, pinned } = useChartSync(group)
  const xScale = useXAxisScale(), yScale = useYAxisScale(), area = usePlotArea(), snap = useXAxisInverseDataSnapScale()
  React.useLayoutEffect(() => {
    if (!pick) return
    pick.current = x => {
      const at = area && x >= area.x && x <= area.x + area.width ? snap?.(x) : undefined
      const snapped = typeof at === "number" ? xScale?.(at) : undefined
      return typeof at === "number" && snapped !== undefined ? { at, x: snapped } : undefined
    }
  }, [pick, area, snap, xScale])
  const mark = React.useRef<SVGGElement>(null)
  const [layer, setLayer] = React.useState<HTMLElement | null>(null)
  React.useLayoutEffect(() => {
    if (pinned !== null && !layer) setLayer(mark.current?.closest<HTMLElement>(".chart-plot") ?? null)
  }, [pinned, layer])
  const place = (timestamp: number | null) => {
    if (timestamp === null || !xScale || !area) return undefined
    const sample = plot.find(item => item.timestamp === timestamp)
    const x = sample && xScale(timestamp)
    return sample && x !== undefined && Number.isFinite(x) ? { sample, x } : undefined
  }
  const drawn = place(hovering === source ? null : hover), held = place(pinned)
  const marker = (at: { sample: PlotSample; x: number }, dash?: string) => <g>
    <line x1={at.x} x2={at.x} y1={area!.y} y2={area!.y + area!.height} stroke="var(--color-border-strong)"
      strokeWidth={dash ? 1 : 1.5} strokeDasharray={dash} />
    {yScale && indices.map(index => {
      const value = at.sample.values[index]
      if (!measured(value)) return null
      const total = stacked ? at.sample.values.slice(0, index + 1).reduce<number>((sum, item) => sum + (item ?? 0), 0) : value
      const y = yScale(total)
      const item = series[index]!
      return y === undefined ? null : <ChartDot key={item.key} cx={at.x} cy={y} line={line} fill={chartColor(chartSlot(item, index))}
        opacity={highlighted !== null && item.key !== highlighted ? 0.3 : 1} />
    })}
  </g>
  // The hovered Chart shows its own readout, so its pinned one steps aside.
  const pinnedSample = readout && held && !(hovering === source && hover !== null)
    ? data.find(item => item.timestamp === held.sample.timestamp) : undefined
  const flip = held && area ? held.x > area.x + area.width / 2 : false
  return <g ref={mark} className="chart-sync-marker" pointerEvents="none">
    {held && marker(held)}
    {drawn && marker(drawn, "3 3")}
    {layer && pinnedSample && held && area && createPortal(<ChartInspection className="chart-pin-readout" sample={pinnedSample}
      series={series} formatTime={formatTime} displayValue={displayValue}
      style={{ top: area.y, left: flip ? held.x - 12 : held.x + 12, translate: flip ? "-100%" : undefined }} />, layer)}
  </g>
}

function ChartSidebarLegend({ group, data, ...props }: React.ComponentProps<typeof ChartLegend> & { group: string }) {
  const { hover, pinned } = useChartSync(group)
  const activeTimestamp = [hover, pinned].find(timestamp => timestamp !== null
    && data.some(sample => sample.timestamp === timestamp)) ?? null
  return <ChartLegend {...props} data={data} activeTimestamp={activeTimestamp} />
}
