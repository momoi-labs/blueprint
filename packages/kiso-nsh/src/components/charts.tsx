import {
  Canvas,
  cleanup,
  keymap,
  Scroll,
  signal,
  Storage,
  Text,
  token,
  View,
  windowSize,
  type GestureResponderEvent,
  type JSX,
  type Signal,
} from "nsh";
import { Button as BaseButton } from "nsh/base";
import { Icon } from "../icons";
import { Button, IconButton } from "./button";
import { Card, CardContent, CardHeader, CardTitle } from "./card";
import { Dialog, Popover } from "./overlay";
import { RadioGroup } from "./radio-group";

export {
  Diagram,
  type DiagramBackground,
  type DiagramDirection,
  type DiagramEdge,
  type DiagramEdgeLine,
  type DiagramEdgeTone,
  type DiagramKind,
  type DiagramNode,
  type DiagramProps,
  type DiagramStatus,
} from "./diagram";

export interface ChartSeries {
  id: string;
  label: string;
  data: readonly number[];
  /** Chart color token index `1..5` (defaults to series index + 1). */
  colorIndex?: 1 | 2 | 3 | 4 | 5;
  unit?: string;
}

export interface ChartRangeSelection {
  fromIndex: number;
  toIndex: number;
  fromLabel: string;
  toLabel: string;
}

const CHART_TOKEN_KEYS = ["chart-1", "chart-2", "chart-3", "chart-4", "chart-5"] as const;

function seriesColor(index: number, colorIndex?: 1 | 2 | 3 | 4 | 5): string {
  const slot = (colorIndex ?? ((index % 5) + 1)) - 1;
  return token(CHART_TOKEN_KEYS[Math.max(0, Math.min(4, slot))]);
}

// ---------------------------------------------------------------------------
// Cross-chart hover & pin sync store (matching `@momoi-labs/kiso-react/src/chart-sync.ts`)
// ---------------------------------------------------------------------------
interface ChartSyncState {
  hoverIndex: number | null;
  hoverSource: object | null;
  pinnedIndex: number | null;
}

const syncGroups = new Map<string, Signal<ChartSyncState>>();

function getSyncSignal(syncId: string): Signal<ChartSyncState> {
  let sig = syncGroups.get(syncId);
  if (!sig) {
    sig = signal<ChartSyncState>({ hoverIndex: null, hoverSource: null, pinnedIndex: null });
    syncGroups.set(syncId, sig);
  }
  return sig;
}

export type ChartSummaryColumn = "min" | "max" | "avg" | "current";

export interface ChartLegendProps {
  series: readonly ChartSeries[];
  /** Optional title rendered above the summary table (e.g. `"Orders per day: summary"`). */
  caption?: string;
  /** Optional active point index being hovered/pinned. */
  activeIndex?: number | null;
  /** Set of series IDs currently hidden by the user. */
  hiddenIds?: readonly string[];
  /** Summary columns to display (defaults to `["min", "max", "avg", "current"]`). */
  summary?: readonly ChartSummaryColumn[];
  /** Callback when the user clicks a legend row to toggle series visibility. */
  onToggleSeries?: (id: string) => void;
  class?: string;
}

const DEFAULT_SUMMARY: readonly ChartSummaryColumn[] = ["min", "max", "avg", "current"];

/** Tabular chart series summary displaying numbered swatch, name, and selected summary stats without right-edge clipping. */
export function ChartLegend(props: ChartLegendProps) {
  const cols = props.summary ?? DEFAULT_SUMMARY;
  const showMin = cols.includes("min");
  const showMax = cols.includes("max");
  const showAvg = cols.includes("avg");
  const showCurrent = cols.includes("current");
  return (
    <View class={`gap-1 w-full min-w-0 ${props.class ?? ""}`.trim()}>
      {props.caption ? (
        <Text class="text-xs font-medium text-muted-foreground pb-0.5">{props.caption}</Text>
      ) : null}
      <View class="flex-row items-center justify-between gap-2 pb-1 border-b border-border w-full">
        <Text class="text-xs font-medium text-muted-foreground flex-1 min-w-0">Series</Text>
        <View class="flex-row items-center gap-2 shrink-0">
          {showMin ? <Text class="w-9 text-right text-xs font-medium text-muted-foreground">Min</Text> : null}
          {showMax ? <Text class="w-9 text-right text-xs font-medium text-muted-foreground">Max</Text> : null}
          {showAvg ? <Text class="w-9 text-right text-xs font-medium text-muted-foreground">Avg</Text> : null}
          {showCurrent ? <Text class="w-12 text-right text-xs font-medium text-muted-foreground">Current</Text> : null}
        </View>
      </View>
      {props.series.map((s, idx) => {
        const isHidden = () => (props.hiddenIds ?? []).includes(s.id);
        const pointVal = () => {
          const i = props.activeIndex;
          if (i !== null && i !== undefined && i >= 0 && i < s.data.length) return s.data[i];
          return s.data[s.data.length - 1];
        };
        const min = s.data.length ? Math.min(...s.data) : 0;
        const max = s.data.length ? Math.max(...s.data) : 0;
        const avg = s.data.length ? Math.round(s.data.reduce((a, b) => a + b, 0) / s.data.length) : 0;
        const unit = s.unit ?? "";
        const rowContent = (
          <View
            class={`flex-row items-center justify-between gap-2 py-1 border-b border-border last:border-b-0 w-full ${
              isHidden() ? "opacity-40" : ""
            }`.trim()}
          >
            <View class="flex-row items-center gap-2 flex-1 min-w-0">
              <View class="w-3.5 h-0.5 rounded-full shrink-0" style={{ backgroundColor: seriesColor(idx, s.colorIndex) }} />
              <Text class="text-xs font-medium text-foreground truncate">{`${idx + 1}. ${s.label}`}</Text>
            </View>
            <View class="flex-row items-center gap-2 shrink-0">
              {showMin ? (
                <Text class="w-9 text-right text-xs font-mono text-muted-foreground tabular-nums">{`${min}${unit}`}</Text>
              ) : null}
              {showMax ? (
                <Text class="w-9 text-right text-xs font-mono text-muted-foreground tabular-nums">{`${max}${unit}`}</Text>
              ) : null}
              {showAvg ? (
                <Text class="w-9 text-right text-xs font-mono text-muted-foreground tabular-nums">{`${avg}${unit}`}</Text>
              ) : null}
              {showCurrent ? (
                <Text class="w-12 text-right text-xs font-mono font-semibold text-foreground tabular-nums">
                  {() => `${pointVal() ?? "—"}${unit}`}
                </Text>
              ) : null}
            </View>
          </View>
        );
        if (props.onToggleSeries) {
          return (
            <BaseButton
              accessibilityLabel={`Toggle ${s.label} series`}
              onPress={() => props.onToggleSeries?.(s.id)}
              class="w-full rounded-xs hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring"
            >
              {rowContent}
            </BaseButton>
          );
        }
        return rowContent;
      })}
    </View>
  );
}

export interface ChartProps {
  title?: string;
  /** Accessible / summary label (matching Kiso React `Chart` `label`). */
  label?: string;
  series: readonly ChartSeries[];
  labels?: readonly string[];
  kind?: "line" | "area" | "stacked-area" | "bar";
  height?: number;
  showLegend?: boolean;
  /** Summary columns to display in the legend table (defaults to all four). */
  summary?: readonly ChartSummaryColumn[];
  /** Show the collapsible `"View exact values"` data table below the legend (default `true` when `labels` are present). */
  showExactValues?: boolean;
  /** Synchronizes crosshair inspection & pin across charts sharing the same `syncId`. */
  syncId?: string;
  /** Called when the user drags horizontally across the plot to select a sub-range. */
  onRangeSelect?: (range: ChartRangeSelection) => void;
  /** Wrap chart in a `<Card>` frame (default `true`; pass `false` when inside a `DashboardGrid` panel). */
  framed?: boolean;
  /** Enables interactive hover crosshair, floating tooltip, drag-zoom, & series toggles (default `true`). */
  interactive?: boolean;
  accessibilityLabel?: string;
  class?: string;
}

// Active expanded-panel height override (matching React `ChartFillContext`)
let activeExpandedChartHeight: number | null = null;

/**
 * Framed or embedded Kiso line / area / true stacked-area / bar chart painted natively
 * via `<Canvas>` with floating tooltip, drag-to-zoom range selection, `syncId` crosshair
 * synchronization, and `"View exact values"` disclosure.
 */
export function Chart(props: ChartProps) {
  const height = activeExpandedChartHeight ?? props.height ?? 190;
  const kind = props.kind ?? "line";
  const interactive = props.interactive !== false;
  const localHover = signal<number | null>(null);
  const localPin = signal<number | null>(null);
  const hiddenIds = signal<string[]>([]);
  const exactOpen = signal(false);
  const dragBand = signal<{ from: number; to: number } | null>(null);

  // Plain JS layout state (never a signal -> zero onLayout thrashing!)
  let canvasWidth = 0;
  let dragStartIdx: number | null = null;
  const sourceToken = {};
  const syncSig = props.syncId ? getSyncSignal(props.syncId) : null;

  cleanup(() => {
    if (syncSig && syncSig().hoverSource === sourceToken) {
      syncSig.set({ ...syncSig(), hoverIndex: null, hoverSource: null });
    }
  });

  const activeHover = () => (syncSig ? syncSig().hoverIndex : localHover());
  const isLocalHover = () => (syncSig ? syncSig().hoverSource === sourceToken && syncSig().hoverIndex !== null : localHover() !== null);
  const activePin = () => (syncSig ? syncSig().pinnedIndex : localPin());
  const inspectedIndex = () => activeHover() ?? activePin();

  const setHover = (idx: number | null) => {
    if (syncSig) {
      const cur = syncSig();
      if (idx === null) {
        if (cur.hoverSource === sourceToken && cur.hoverIndex !== null) {
          syncSig.set({ ...cur, hoverIndex: null, hoverSource: null });
        }
        return;
      }
      if (cur.hoverIndex === idx && cur.hoverSource === sourceToken) return;
      syncSig.set({ ...cur, hoverIndex: idx, hoverSource: sourceToken });
      return;
    }
    if (localHover() !== idx) localHover.set(idx);
  };

  const togglePin = (idx: number) => {
    if (syncSig) {
      const cur = syncSig();
      syncSig.set({ ...cur, pinnedIndex: cur.pinnedIndex === idx ? null : idx });
      return;
    }
    localPin.set(localPin() === idx ? null : idx);
  };

  const toggleSeries = (id: string) => {
    const cur = hiddenIds();
    if (cur.includes(id)) {
      hiddenIds.set(cur.filter((x) => x !== id));
    } else if (cur.length + 1 < props.series.length) {
      hiddenIds.set([...cur, id]);
    }
  };

  const maxPoints = () => Math.max(0, ...props.series.map((s) => s.data.length));

  const padL = 38;
  const padR = 12;

  const indexFromX = (x: number): number | null => {
    const w = canvasWidth;
    const n = maxPoints();
    if (w <= padL + padR + 4 || n <= 0) return null;
    const plotW = Math.max(1, w - padL - padR);
    const ratio = Math.max(0, Math.min(1, (x - padL) / plotW));
    return kind === "bar" ? Math.min(n - 1, Math.floor(ratio * n)) : Math.round(ratio * Math.max(1, n - 1));
  };

  const xForIndex = (idx: number): number => {
    const n = maxPoints();
    const plotW = Math.max(1, canvasWidth - padL - padR);
    return padL + (n <= 1 ? plotW / 2 : (idx / (n - 1)) * plotW);
  };

  const chartLabel = props.label ?? props.title ?? props.accessibilityLabel ?? "Chart";

  const body = (
    <View class="gap-3 w-full min-w-0">
      <View
        class="relative w-full"
        style={{ height }}
        onStartShouldSetResponder={() => interactive}
        onResponderTerminationRequest={() => false}
        onResponderGrant={(e: GestureResponderEvent) => {
          if (!interactive) return;
          const idx = indexFromX(e.nativeEvent.locationX);
          if (idx === null) return;
          dragStartIdx = idx;
          setHover(idx);
        }}
        onResponderMove={(e: GestureResponderEvent) => {
          if (!interactive) return;
          const idx = indexFromX(e.nativeEvent.locationX);
          if (idx === null) return;
          setHover(idx);
          if (dragStartIdx !== null && props.onRangeSelect) {
            const from = Math.min(dragStartIdx, idx);
            const to = Math.max(dragStartIdx, idx);
            const cur = dragBand();
            if (!cur || cur.from !== from || cur.to !== to) {
              dragBand.set(from === to ? null : { from, to });
            }
          }
        }}
        onResponderRelease={(e: GestureResponderEvent) => {
          if (!interactive || dragStartIdx === null) return;
          const endIdx = indexFromX(e.nativeEvent.locationX) ?? dragStartIdx;
          const start = dragStartIdx;
          dragStartIdx = null;
          dragBand.set(null);
          if (start === endIdx) {
            togglePin(start);
          } else if (props.onRangeSelect) {
            const fromIndex = Math.min(start, endIdx);
            const toIndex = Math.max(start, endIdx);
            props.onRangeSelect({
              fromIndex,
              toIndex,
              fromLabel: props.labels?.[fromIndex] ?? String(fromIndex),
              toLabel: props.labels?.[toIndex] ?? String(toIndex),
            });
          }
        }}
        onResponderTerminate={() => {
          dragStartIdx = null;
          if (dragBand() !== null) dragBand.set(null);
        }}
      >
        <Canvas
          style={{ width: "100%", height }}
          onLayout={(e) => {
            canvasWidth = e.bounds.size.width;
          }}
          onMouseMove={(e) => {
            if (!interactive) return;
            const idx = indexFromX(e.position.x);
            if (idx !== null) setHover(idx);
          }}
          onMouseLeave={() => {
            if (dragStartIdx === null) setHover(null);
          }}
          draw={(cx, { width, height: h }) => {
            canvasWidth = width;
            const padT = 12;
            const padB = 14;
            const plotW = Math.max(1, width - padL - padR);
            const plotH = Math.max(1, h - padT - padB);
            const hidden = hiddenIds();
            const visibleSeries = props.series
              .map((s, origIdx) => ({ s, origIdx }))
              .filter(({ s }) => !hidden.includes(s.id));
            const n = maxPoints();
            const isStacked = kind === "stacked-area";

            // Compute cumulative stacks when kind === "stacked-area"
            const cumulative: number[][] = [];
            if (isStacked && n > 0) {
              let running = new Array<number>(n).fill(0);
              for (const { s } of visibleSeries) {
                const next = running.map((base, i) => base + Math.max(0, s.data[i] ?? 0));
                cumulative.push(next);
                running = next;
              }
            }

            const allVals = isStacked
              ? (cumulative[cumulative.length - 1] ?? [0])
              : visibleSeries.flatMap(({ s }) => s.data);
            const minV = isStacked ? 0 : allVals.length ? Math.min(0, ...allVals) : 0;
            const rawMax = allVals.length ? Math.max(1, ...allVals) : 1;
            // Nice rounded ceiling for clean Y ticks
            const niceStep = rawMax <= 20 ? 2 : rawMax <= 100 ? 10 : rawMax <= 500 ? 50 : 100;
            const maxV = Math.ceil(rawMax / niceStep) * niceStep;
            const span = Math.max(1e-6, maxV - minV);
            const activeIdx = inspectedIndex();
            const pinnedIdx = activePin();
            const band = dragBand();

            // 1. Grid lines + Y-axis labels
            cx.strokeStyle = token("border");
            cx.fillStyle = token("muted-foreground");
            cx.font = "11px sans-serif";
            cx.textAlign = "right";
            cx.textBaseline = "middle";
            cx.lineWidth = 1;
            for (let g = 0; g <= 2; g += 1) {
              const y = padT + (plotH * g) / 2;
              cx.beginPath();
              cx.moveTo(padL, y);
              cx.lineTo(padL + plotW, y);
              cx.stroke();
              const tickVal = Math.round(maxV - (span * g) / 2);
              cx.fillText(String(tickVal), padL - 8, y);
            }

            // 2. Drag-to-zoom range selection band
            if (band && n > 1) {
              const x1 = padL + (band.from / (n - 1)) * plotW;
              const x2 = padL + (band.to / (n - 1)) * plotW;
              cx.save();
              cx.fillStyle = token("primary");
              cx.globalAlpha = 0.14;
              cx.fillRect(x1, padT, Math.max(2, x2 - x1), plotH);
              cx.globalAlpha = 0.7;
              cx.strokeStyle = token("primary");
              cx.lineWidth = 1;
              cx.beginPath();
              cx.moveTo(x1, padT);
              cx.lineTo(x1, padT + plotH);
              cx.moveTo(x2, padT);
              cx.lineTo(x2, padT + plotH);
              cx.stroke();
              cx.restore();
            }

            // 3. Draw series
            if (isStacked && n > 0) {
              // Paint from top stack down or bottom-up with exact lower boundary
              for (let sIdx = 0; sIdx < visibleSeries.length; sIdx += 1) {
                const { s, origIdx } = visibleSeries[sIdx];
                const topVals = cumulative[sIdx];
                const botVals = sIdx > 0 ? cumulative[sIdx - 1] : null;
                const color = seriesColor(origIdx, s.colorIndex);

                // Filled band between botVals and topVals
                cx.save();
                cx.beginPath();
                for (let i = 0; i < n; i += 1) {
                  const x = padL + (n === 1 ? plotW / 2 : (i / (n - 1)) * plotW);
                  const y = padT + plotH - ((topVals[i] - minV) / span) * plotH;
                  if (i === 0) cx.moveTo(x, y);
                  else cx.lineTo(x, y);
                }
                for (let i = n - 1; i >= 0; i -= 1) {
                  const x = padL + (n === 1 ? plotW / 2 : (i / (n - 1)) * plotW);
                  const bVal = botVals ? botVals[i] : minV;
                  const y = padT + plotH - ((bVal - minV) / span) * plotH;
                  cx.lineTo(x, y);
                }
                cx.closePath();
                cx.globalAlpha = 0.24;
                cx.fillStyle = color;
                cx.fill();
                cx.restore();

                // Top stroke line
                cx.beginPath();
                for (let i = 0; i < n; i += 1) {
                  const x = padL + (n === 1 ? plotW / 2 : (i / (n - 1)) * plotW);
                  const y = padT + plotH - ((topVals[i] - minV) / span) * plotH;
                  if (i === 0) cx.moveTo(x, y);
                  else cx.lineTo(x, y);
                }
                cx.strokeStyle = color;
                cx.lineWidth = 1.75;
                cx.stroke();
              }
            } else {
              visibleSeries.forEach(({ s, origIdx }, vIdx) => {
                if (!s.data.length) return;
                const color = seriesColor(origIdx, s.colorIndex);
                const sn = s.data.length;

                if (kind === "bar") {
                  const groupW = plotW / sn;
                  const barW = Math.max(3, (groupW - 6) / Math.max(1, visibleSeries.length));
                  cx.fillStyle = color;
                  s.data.forEach((v, i) => {
                    const bh = ((v - minV) / span) * plotH;
                    const x = padL + i * groupW + 3 + vIdx * barW;
                    cx.globalAlpha = activeIdx !== null && activeIdx !== i ? 0.45 : 1;
                    cx.fillRect(x, padT + plotH - bh, barW - 1, bh);
                  });
                  cx.globalAlpha = 1;
                  return;
                }

                cx.beginPath();
                s.data.forEach((v, i) => {
                  const x = padL + (sn === 1 ? plotW / 2 : (i / (sn - 1)) * plotW);
                  const y = padT + plotH - ((v - minV) / span) * plotH;
                  if (i === 0) cx.moveTo(x, y);
                  else cx.lineTo(x, y);
                });

                if (kind === "area") {
                  cx.save();
                  cx.lineTo(padL + plotW, padT + plotH);
                  cx.lineTo(padL, padT + plotH);
                  cx.closePath();
                  cx.globalAlpha = 0.16;
                  cx.fillStyle = color;
                  cx.fill();
                  cx.restore();
                  cx.beginPath();
                  s.data.forEach((v, i) => {
                    const x = padL + (sn === 1 ? plotW / 2 : (i / (sn - 1)) * plotW);
                    const y = padT + plotH - ((v - minV) / span) * plotH;
                    if (i === 0) cx.moveTo(x, y);
                    else cx.lineTo(x, y);
                  });
                }

                cx.strokeStyle = color;
                cx.lineWidth = 2;
                cx.stroke();
              });
            }

            // 4. Synchronized hover / pinned vertical crosshair & data dots
            if (activeIdx !== null && n > 0 && kind !== "bar") {
              const x = padL + (n === 1 ? plotW / 2 : (activeIdx / (n - 1)) * plotW);
              cx.save();
              cx.strokeStyle = pinnedIdx === activeIdx ? token("primary") : token("border-strong");
              cx.lineWidth = 1;
              if (pinnedIdx !== activeIdx) cx.setLineDash([3, 3]);
              cx.beginPath();
              cx.moveTo(x, padT);
              cx.lineTo(x, padT + plotH);
              cx.stroke();
              cx.restore();

              visibleSeries.forEach(({ s, origIdx }, sIdx) => {
                if (activeIdx >= s.data.length) return;
                const val = isStacked ? cumulative[sIdx][activeIdx] : s.data[activeIdx];
                const y = padT + plotH - ((val - minV) / span) * plotH;
                cx.beginPath();
                cx.arc(x, y, 3.5, 0, Math.PI * 2);
                cx.fillStyle = seriesColor(origIdx, s.colorIndex);
                cx.fill();
                cx.strokeStyle = token("card");
                cx.lineWidth = 1.5;
                cx.stroke();
              });
            }
          }}
        />

        {/* Floating hover readout tooltip (positioned over plot, auto-flipping near right edge) */}
        {() => {
          const idx = activeHover();
          if (!interactive || idx === null || !isLocalHover() || dragBand() !== null) return null;
          const x = xForIndex(idx);
          const flipLeft = canvasWidth > 0 && x > canvasWidth * 0.62;
          const leftPos = flipLeft ? Math.max(padL + 6, x - 156) : Math.min(Math.max(padL + 6, x + 12), Math.max(padL + 6, canvasWidth - 156));
          const lbl = props.labels?.[idx] ?? `#${idx + 1}`;
          const hidden = hiddenIds();
          return (
            <View
              class="pointer-events-none absolute top-2 w-[144px] rounded-(--radius) border border-border bg-popover p-2 shadow-md gap-1"
              style={{ left: leftPos }}
            >
              <Text class="text-[11px] font-mono font-semibold text-muted-foreground">{lbl}</Text>
              {props.series
                .map((s, origIdx) => ({ s, origIdx }))
                .filter(({ s }) => !hidden.includes(s.id))
                .map(({ s, origIdx }) => (
                  <View class="flex-row items-center justify-between gap-2">
                    <View class="flex-row items-center gap-1.5 flex-1 min-w-0">
                      <View class="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: seriesColor(origIdx, s.colorIndex) }} />
                      <Text class="text-[11px] text-popover-foreground truncate">{s.label}</Text>
                    </View>
                    <Text class="text-[11px] font-mono font-semibold text-popover-foreground tabular-nums">
                      {`${s.data[idx] ?? "—"}${s.unit ?? ""}`}
                    </Text>
                  </View>
                ))}
            </View>
          );
        }}
      </View>

      {/* X-axis tick labels (5 balanced stops matching React Chart) */}
      {props.labels?.length ? (
        <View class="flex-row items-center justify-between pl-10 pr-3">
          {(() => {
            const labels = props.labels!;
            const stops =
              labels.length >= 10
                ? [
                    labels[Math.floor(labels.length * 0.1)],
                    labels[Math.floor(labels.length * 0.35)],
                    labels[Math.floor(labels.length * 0.6)],
                    labels[Math.floor(labels.length * 0.85)],
                    labels[labels.length - 1],
                  ]
                : labels.length > 4
                  ? [labels[0], labels[Math.floor(labels.length / 2)], labels[labels.length - 1]]
                  : [labels[0], labels[labels.length - 1]];
            return stops.map((lbl) => <Text class="text-[11px] font-mono text-subtle-foreground">{lbl}</Text>);
          })()}
        </View>
      ) : null}

      {props.showLegend !== false ? (
        <ChartLegend
          caption={props.label ? `${props.label}: summary` : undefined}
          series={props.series}
          summary={props.summary}
          activeIndex={inspectedIndex()}
          hiddenIds={hiddenIds()}
          onToggleSeries={interactive ? toggleSeries : undefined}
        />
      ) : null}

      {/* Collapsible "View exact values" table (matching React Chart) */}
      {props.showExactValues !== false && props.labels?.length ? (
        <View class="gap-1.5">
          <BaseButton
            expanded={exactOpen()}
            accessibilityLabel={`View exact values for ${chartLabel}`}
            onPress={() => exactOpen.set(!exactOpen())}
            class="self-start flex-row items-center gap-1.5 py-1 px-1 -mx-1 rounded-xs hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring"
          >
            {() => <Icon name={exactOpen() ? "chevron-down" : "chevron-right"} size={13} tone="muted" />}
            <Text class="text-xs font-medium text-foreground">View exact values</Text>
          </BaseButton>
          {() => {
            if (!exactOpen()) return null;
            const labels = props.labels!;
            return (
              <Scroll horizontal class="w-full max-h-[200px] border border-border rounded-(--radius) bg-surface" contentClass="min-w-full">
                <View class="w-full p-2 gap-1">
                  <View class="flex-row items-center gap-3 pb-1 border-b border-border">
                    <Text class="w-16 text-[11px] font-medium text-muted-foreground">Date</Text>
                    {props.series.map((s) => (
                      <Text class="flex-1 min-w-[56px] text-right text-[11px] font-medium text-muted-foreground truncate">
                        {s.label}
                      </Text>
                    ))}
                  </View>
                  {labels.map((lbl, idx) => (
                    <View class="flex-row items-center gap-3 py-0.5 border-b border-border last:border-b-0">
                      <Text class="w-16 text-[11px] font-mono text-muted-foreground">{lbl}</Text>
                      {props.series.map((s) => (
                        <Text class="flex-1 min-w-[56px] text-right text-[11px] font-mono text-foreground tabular-nums">
                          {`${s.data[idx] ?? "—"}${s.unit ?? ""}`}
                        </Text>
                      ))}
                    </View>
                  ))}
                </View>
              </Scroll>
            );
          }}
        </View>
      ) : null}
    </View>
  );

  if (props.framed === false) {
    return (
      <View accessibilityLabel={chartLabel} class={`w-full min-w-0 ${props.class ?? ""}`.trim()}>
        {body}
      </View>
    );
  }

  return (
    <Card accessibilityLabel={chartLabel} class={props.class}>
      {props.title ? (
        <CardHeader>
          <View class="flex-row items-center justify-between gap-2">
            <CardTitle>{props.title}</CardTitle>
            {() => {
              const idx = inspectedIndex();
              if (idx === null) return null;
              const lbl = props.labels?.[idx] ?? `#${idx + 1}`;
              return <Text class="text-xs font-mono text-primary tabular-nums">{lbl}</Text>;
            }}
          </View>
        </CardHeader>
      ) : null}
      <CardContent>{body}</CardContent>
    </Card>
  );
}

export interface SparklineProps {
  data: readonly number[];
  width?: number | `${number}%`;
  height?: number;
  /** Optional subtle area fill beneath the sparkline (matching React `Sparkline` `fill`). */
  fill?: boolean;
  colorIndex?: 1 | 2 | 3 | 4 | 5;
  accessibilityLabel?: string;
  class?: string;
}

/** Inline metric trendline painted with Kiso chart tokens and optional subtle area fill. */
export function Sparkline(props: SparklineProps) {
  const width = props.width ?? 84;
  const height = props.height ?? 24;
  return (
    <Canvas
      accessibilityLabel={props.accessibilityLabel ?? "Sparkline"}
      class={props.class}
      style={{ width, height }}
      draw={(cx, { width: w, height: h }) => {
        if (!props.data.length) return;
        const min = Math.min(0, ...props.data);
        const max = Math.max(1, ...props.data);
        const span = Math.max(1e-6, max - min);
        const color = seriesColor(0, props.colorIndex ?? 1);
        const n = props.data.length;

        cx.beginPath();
        props.data.forEach((v, i) => {
          const x = n === 1 ? w / 2 : (i / (n - 1)) * (w - 2) + 1;
          const y = h - 2 - ((v - min) / span) * (h - 4);
          if (i === 0) cx.moveTo(x, y);
          else cx.lineTo(x, y);
        });

        if (props.fill) {
          cx.save();
          cx.lineTo(w - 1, h - 1);
          cx.lineTo(1, h - 1);
          cx.closePath();
          cx.globalAlpha = 0.16;
          cx.fillStyle = color;
          cx.fill();
          cx.restore();

          cx.beginPath();
          props.data.forEach((v, i) => {
            const x = n === 1 ? w / 2 : (i / (n - 1)) * (w - 2) + 1;
            const y = h - 2 - ((v - min) / span) * (h - 4);
            if (i === 0) cx.moveTo(x, y);
            else cx.lineTo(x, y);
          });
        }

        cx.strokeStyle = color;
        cx.lineWidth = 1.5;
        cx.stroke();
      }}
    />
  );
}

export {
  TimeRangeControl,
  defaultTimeRangeLabels,
  type LiveTimeRange,
  type TimeRange,
  type TimeRangeControlLabels,
  type TimeRangeControlProps,
  type TimeRangeOption,
  type TimeRangePreset,
  type TimeRangePresetSpec,
  type TimeRangeState,
  type TimeRangeUnit,
} from "./time-range";

// ---------------------------------------------------------------------------
// Interactive 12-column PaneGrid & DashboardGrid (move, resize, persist, V key)
// ---------------------------------------------------------------------------
export interface DashboardLayout {
  rows: string[][];
  sizes: Record<string, number>;
}

export interface GridPaneItem {
  id: string;
  title: string;
  /** Column span out of 12 (`3..12`, default `6`). */
  span?: number;
  /** Minimum column span when resizing (default `3`). */
  min?: number;
  /** Force this pane to start a new row (matching Kiso `DashboardPanel` `newRow`). */
  newRow?: boolean;
  /** Render a maximize trigger + `V` shortcut that opens this pane in a full-size modal dialog. */
  expandable?: boolean;
  /** Allow drag-to-resize on the trailing edge (default `true` for framed panes with `span < 12`). */
  resizable?: boolean;
  /** Visual container style: `"card"` (default) or `"none"` for frameless sections like tables. */
  frame?: "card" | "none";
  /** Optional action element rendered on the trailing edge of the pane header. */
  actions?: JSX.Element;
  render: () => JSX.Element;
}

const clampSpan = (v: number, min: number) => Math.max(min, Math.min(12, Math.round(v)));

function normalizeLayout(
  panes: readonly GridPaneItem[],
  incoming?: DashboardLayout | null,
): DashboardLayout {
  const byId = new Map(panes.map((p) => [p.id, p]));
  const seen = new Set<string>();
  const rows: string[][] = [];

  for (const row of incoming?.rows ?? []) {
    const clean = row.filter((id) => byId.has(id) && !seen.has(id) && (seen.add(id), true));
    if (clean.length) rows.push(clean);
  }

  // Place any unseeded panes respecting span & newRow
  let curRow: string[] = [];
  let used = 0;
  for (const pane of panes) {
    if (seen.has(pane.id)) continue;
    const span = clampSpan(pane.span ?? 6, pane.min ?? 3);
    if (curRow.length > 0 && (pane.newRow || used + span > 12)) {
      rows.push(curRow);
      curRow = [];
      used = 0;
    }
    curRow.push(pane.id);
    used += span;
  }
  if (curRow.length > 0) rows.push(curRow);

  const sizes: Record<string, number> = {};
  for (const pane of panes) {
    const min = pane.min ?? 3;
    sizes[pane.id] = clampSpan(incoming?.sizes?.[pane.id] ?? pane.span ?? 6, min);
  }
  return { rows, sizes };
}

function splitRowIntoLines(
  ids: readonly string[],
  sizes: Record<string, number>,
): string[][] {
  const lines: string[][] = [];
  let line: string[] = [];
  let used = 0;
  for (const id of ids) {
    const span = sizes[id] ?? 6;
    if (line.length > 0 && used + span > 12) {
      lines.push(line);
      line = [];
      used = 0;
    }
    line.push(id);
    used += span;
  }
  if (line.length > 0) lines.push(line);
  return lines;
}

export interface PaneGridProps {
  panes: readonly GridPaneItem[];
  class?: string;
}

/** 12-column responsive summary pane grid with equal-height rows and zero resize-pixel remounts. */
export function PaneGrid(props: PaneGridProps) {
  // Only flips when crossing 640px -> ZERO subtree teardown during resize!
  const stacked = signal(windowSize().width < 640);
  const layout = normalizeLayout(props.panes);
  const byId = new Map(props.panes.map((p) => [p.id, p]));

  return (
    <View
      onLayout={(e) => {
        const next = e.bounds.size.width > 0 && e.bounds.size.width < 640;
        if (next !== stacked()) stacked.set(next);
      }}
      class={`gap-4 w-full ${props.class ?? ""}`.trim()}
    >
      {() => {
        if (stacked()) {
          return props.panes.map((pane) => (
            <View class="w-full min-w-0">
              <Card class="flex-1 min-w-0">
                <CardHeader>
                  <CardTitle>{pane.title}</CardTitle>
                </CardHeader>
                <CardContent>{pane.render()}</CardContent>
              </Card>
            </View>
          ));
        }
        return layout.rows.flatMap((row) =>
          splitRowIntoLines(row, layout.sizes).map((line) => (
            <View class="flex-row items-stretch gap-4 w-full">
              {line.map((id) => {
                const pane = byId.get(id)!;
                const span = layout.sizes[id] ?? 6;
                return (
                  <View class="min-w-0" style={{ flexGrow: span, flexBasis: 0 }}>
                    <Card class="flex-1 min-w-0">
                      <CardHeader>
                        <CardTitle>{pane.title}</CardTitle>
                      </CardHeader>
                      <CardContent class="flex-1">{pane.render()}</CardContent>
                    </Card>
                  </View>
                );
              })}
            </View>
          )),
        );
      }}
    </View>
  );
}

export interface DashboardGridProps {
  panes: readonly GridPaneItem[];
  /** Controlled 12-column layout state. */
  layout?: DashboardLayout;
  /** Initial layout seed. */
  defaultLayout?: DashboardLayout;
  /** Persists user reorder / resize changes in `Storage` under this key. */
  storageKey?: string;
  /** Called whenever the user moves or resizes a pane. */
  onLayoutChange?: (next: DashboardLayout) => void;
  /** Disable drag-move and edge-resize (static read-only dashboard). */
  static?: boolean;
  class?: string;
}

/**
 * Interactive 12-column Kiso `DashboardGrid` with:
 * - Zero destructive remounts during resize/sidebar transitions (`stacked` threshold signal only)
 * - Equal-height rows (`flex-row items-stretch`)
 * - Drag-to-reorder panels + drag edge to resize across 12 columns + optional `Storage` persistence
 * - Keyboard shortcut `V` to expand the hovered pane into a centered modal `Dialog`
 * - Frameless (`frame="none"`) panel support for tables & sections
 */
export function DashboardGrid(props: DashboardGridProps) {
  const expandedId = signal<string | null>(null);
  const stacked = signal(windowSize().width < 640);
  const draggingId = signal<string | null>(null);
  const dropTargetId = signal<string | null>(null);
  const resizingInfo = signal<{ id: string; span: number } | null>(null);

  // Plain mutable geometry refs (zero reactive thrashing!)
  let gridWidth = windowSize().width;
  let hoveredPaneId: string | null = null;
  let resizeStartX = 0;
  let resizeStartSpan = 6;
  let resizeActiveId: string | null = null;

  const internalLayout = signal<DashboardLayout>(normalizeLayout(props.panes, props.defaultLayout));

  // Hydrate persisted layout once if storageKey is provided
  if (props.storageKey && !props.layout) {
    void Storage.getItem(props.storageKey).then((raw) => {
      if (!raw) return;
      try {
        const parsed = JSON.parse(raw) as DashboardLayout;
        internalLayout.set(normalizeLayout(props.panes, parsed));
      } catch {
        // Ignore malformed persisted layout
      }
    });
  }

  const currentLayout = () => normalizeLayout(props.panes, props.layout ?? internalLayout());

  const commitLayout = (next: DashboardLayout) => {
    if (!props.layout) internalLayout.set(next);
    props.onLayoutChange?.(next);
    if (props.storageKey) {
      void Storage.setItem(props.storageKey, JSON.stringify(next));
    }
  };

  // Keyboard shortcut `V` expands hovered expandable pane (matching React DashboardGrid)
  const unbindKey = keymap.bind({
    v: () => {
      if (expandedId() !== null || !hoveredPaneId) return;
      const hit = props.panes.find((p) => p.id === hoveredPaneId && p.expandable);
      if (hit) expandedId.set(hit.id);
    },
  });
  cleanup(unbindKey);

  const swapPanes = (fromId: string, toId: string) => {
    if (fromId === toId) return;
    const cur = currentLayout();
    const rows = cur.rows.map((r) => [...r]);
    let ar = -1;
    let ac = -1;
    let br = -1;
    let bc = -1;
    rows.forEach((r, ri) =>
      r.forEach((id, ci) => {
        if (id === fromId) {
          ar = ri;
          ac = ci;
        }
        if (id === toId) {
          br = ri;
          bc = ci;
        }
      }),
    );
    if (ar < 0 || br < 0) return;
    const tmp = rows[ar][ac];
    rows[ar][ac] = rows[br][bc];
    rows[br][bc] = tmp;
    commitLayout({ rows, sizes: cur.sizes });
  };

  const resizePane = (id: string, nextSpan: number) => {
    const pane = props.panes.find((p) => p.id === id);
    if (!pane) return;
    const cur = currentLayout();
    const clamped = clampSpan(nextSpan, pane.min ?? 3);
    if (cur.sizes[id] === clamped) return;
    const nextSizes = { ...cur.sizes, [id]: clamped };

    // If resizing a 2-pane row, keep companion pane complementary when both fit in 12 cols
    const row = cur.rows.find((r) => r.includes(id));
    if (row && row.length === 2) {
      const siblingId = row.find((x) => x !== id)!;
      const sibling = props.panes.find((p) => p.id === siblingId);
      const siblingMin = sibling?.min ?? 3;
      const remainder = 12 - clamped;
      if (remainder >= siblingMin) {
        nextSizes[siblingId] = remainder;
      }
    }
    commitLayout({ rows: cur.rows, sizes: nextSizes });
  };

  const renderPane = (pane: GridPaneItem, span: number, canArrange: boolean): JSX.Element => {
    const isDropTarget = () => dropTargetId() === pane.id && draggingId() !== null && draggingId() !== pane.id;
    const isResizing = () => resizingInfo()?.id === pane.id;
    const allowResize = canArrange && pane.frame !== "none" && pane.resizable !== false && span < 12;

    if (pane.frame === "none") {
      return (
        <View
          onMouseEnter={() => {
            hoveredPaneId = pane.id;
          }}
          onMouseLeave={() => {
            if (hoveredPaneId === pane.id) hoveredPaneId = null;
          }}
          class="gap-3 flex-1 min-w-0"
        >
          <View class="flex-row flex-wrap items-center justify-between gap-2">
            <Text class="text-base font-semibold text-foreground">{pane.title}</Text>
            <View class="flex-row items-center gap-2">
              {pane.actions}
              {pane.expandable ? (
                <IconButton
                  accessibilityLabel={`Expand ${pane.title}`}
                  icon="maximize-2"
                  size="xs"
                  variant="ghost"
                  onPress={() => expandedId.set(pane.id)}
                />
              ) : null}
            </View>
          </View>
          {pane.render()}
        </View>
      );
    }

    return (
      <View
        onMouseEnter={() => {
          hoveredPaneId = pane.id;
          if (draggingId() && draggingId() !== pane.id) {
            dropTargetId.set(pane.id);
          }
        }}
        onMouseLeave={() => {
          if (hoveredPaneId === pane.id) hoveredPaneId = null;
          if (dropTargetId() === pane.id) dropTargetId.set(null);
        }}
        onMouseUp={() => {
          const src = draggingId();
          if (src && src !== pane.id) {
            swapPanes(src, pane.id);
          }
          if (src) {
            draggingId.set(null);
            dropTargetId.set(null);
          }
        }}
        class="relative flex-1 min-w-0"
      >
        <Card class={`flex-1 min-w-0 ${isDropTarget() ? "border-primary ring-2 ring-ring" : ""}`.trim()}>
          <View
            onStartShouldSetResponder={() => canArrange}
            onResponderGrant={() => {
              if (canArrange) draggingId.set(pane.id);
            }}
            onResponderRelease={() => {
              const target = dropTargetId();
              if (target && target !== pane.id) swapPanes(pane.id, target);
              draggingId.set(null);
              dropTargetId.set(null);
            }}
            onResponderTerminate={() => {
              draggingId.set(null);
              dropTargetId.set(null);
            }}
            class="px-4 py-2.5 border-b border-border flex-row items-center justify-between gap-2"
          >
            <View class="flex-row items-center gap-1.5 flex-1 min-w-0">
              {() => (canArrange && draggingId() === pane.id ? <Icon name="grip-vertical" size={14} tone="subtle" /> : null)}
              <Text class="text-base font-semibold text-card-foreground flex-1 min-w-0 truncate">{pane.title}</Text>
            </View>
            <View class="flex-row items-center gap-1 shrink-0">
              {() =>
                isResizing() ? (
                  <Text class="text-[11px] font-mono text-primary px-1.5 py-0.5 rounded-xs bg-accent-surface">
                    {`${resizingInfo()!.span}/12`}
                  </Text>
                ) : null
              }
              {pane.actions}
              {pane.expandable ? (
                <IconButton
                  accessibilityLabel={`Expand ${pane.title}`}
                  icon="maximize-2"
                  size="xs"
                  variant="ghost"
                  onPress={() => expandedId.set(pane.id)}
                />
              ) : null}
            </View>
          </View>
          <CardContent class="flex-1">{pane.render()}</CardContent>
        </Card>

        {/* Trailing edge drag-to-resize handle (12-column snap, works with mouse & touch) */}
        {allowResize ? (
          <View
            accessibilityLabel={`Resize ${pane.title}`}
            onStartShouldSetResponder={() => true}
            onResponderTerminationRequest={() => false}
            onResponderGrant={(e: GestureResponderEvent) => {
              resizeActiveId = pane.id;
              resizeStartX = e.nativeEvent.pageX;
              resizeStartSpan = currentLayout().sizes[pane.id] ?? span;
              resizingInfo.set({ id: pane.id, span: resizeStartSpan });
            }}
            onResponderMove={(e: GestureResponderEvent) => {
              if (resizeActiveId !== pane.id) return;
              const colW = Math.max(40, gridWidth / 12);
              const deltaCols = Math.round((e.nativeEvent.pageX - resizeStartX) / colW);
              const nextSpan = clampSpan(resizeStartSpan + deltaCols, pane.min ?? 3);
              if (resizingInfo()?.span !== nextSpan) {
                resizingInfo.set({ id: pane.id, span: nextSpan });
                resizePane(pane.id, nextSpan);
              }
            }}
            onResponderRelease={() => {
              if (resizeActiveId === pane.id) {
                resizeActiveId = null;
                resizingInfo.set(null);
              }
            }}
            onResponderTerminate={() => {
              if (resizeActiveId === pane.id) {
                resizeActiveId = null;
                resizingInfo.set(null);
              }
            }}
            class="absolute top-2 bottom-2 -right-1.5 w-3 items-center justify-center hover:bg-accent-surface rounded-xs"
          >
            <View class="w-0.5 h-8 rounded-full bg-border-strong opacity-40" />
          </View>
        ) : null}
      </View>
    );
  };

  const expandedPane = () => {
    const id = expandedId();
    return id ? props.panes.find((p) => p.id === id) ?? null : null;
  };

  return (
    <View
      onLayout={(e) => {
        gridWidth = e.bounds.size.width;
        const next = e.bounds.size.width > 0 && e.bounds.size.width < 640;
        if (next !== stacked()) stacked.set(next);
      }}
      onMouseUp={() => {
        if (draggingId()) {
          draggingId.set(null);
          dropTargetId.set(null);
        }
        if (resizeActiveId) {
          resizeActiveId = null;
          resizingInfo.set(null);
        }
      }}
      class={`gap-4 w-full ${props.class ?? ""}`.trim()}
    >
      {() => {
        const isStacked = stacked();
        const layout = currentLayout();
        const byId = new Map(props.panes.map((p) => [p.id, p]));
        const canArrange = !props.static && !isStacked;

        if (isStacked) {
          return layout.rows.flat().map((id) => {
            const pane = byId.get(id);
            if (!pane) return null;
            return <View class="w-full min-w-0">{renderPane(pane, 12, false)}</View>;
          });
        }

        return layout.rows.flatMap((row) =>
          splitRowIntoLines(row, layout.sizes).map((line) => (
            <View class="flex-row items-stretch gap-4 w-full">
              {line.map((id) => {
                const pane = byId.get(id)!;
                const span = layout.sizes[id] ?? pane.span ?? 6;
                return (
                  <View class="min-w-0" style={{ flexGrow: span, flexBasis: 0 }}>
                    {renderPane(pane, span, canArrange)}
                  </View>
                );
              })}
            </View>
          )),
        );
      }}

      {() => {
        const pane = expandedPane();
        const renderExpanded = () => {
          if (!pane) return null;
          // Fill remaining full-viewport modal height cleanly (matching React `estimateExpandedChartDims`)
          const winH = windowSize().height || 800;
          const prev = activeExpandedChartHeight;
          activeExpandedChartHeight = Math.max(280, Math.round(winH - 310));
          try {
            return <Scroll class="flex-1 min-h-0">{pane.render()}</Scroll>;
          } finally {
            activeExpandedChartHeight = prev;
          }
        };
        return (
          <Dialog
            open={pane !== null}
            onOpenChange={(open) => {
              if (!open) expandedId.set(null);
            }}
            title={pane?.title}
            size="full"
          >
            {renderExpanded()}
          </Dialog>
        );
      }}
    </View>
  );
}
