import { Canvas, Scroll, signal, Text, token, View, windowSize, type JSX } from "nsh";
import { Button as BaseButton } from "nsh/base";
import { Icon } from "../icons";
import { Button, IconButton } from "./button";
import { Card, CardContent, CardHeader, CardTitle } from "./card";
import { Dialog } from "./overlay";
import { RadioGroup } from "./radio-group";

export interface ChartSeries {
  id: string;
  label: string;
  data: readonly number[];
  /** Chart color token index `1..5` (defaults to series index + 1). */
  colorIndex?: 1 | 2 | 3 | 4 | 5;
  unit?: string;
}

const CHART_TOKEN_KEYS = ["chart-1", "chart-2", "chart-3", "chart-4", "chart-5"] as const;

function seriesColor(index: number, colorIndex?: 1 | 2 | 3 | 4 | 5): string {
  const slot = (colorIndex ?? ((index % 5) + 1)) - 1;
  return token(CHART_TOKEN_KEYS[Math.max(0, Math.min(4, slot))]);
}

export type ChartSummaryColumn = "min" | "max" | "avg" | "current";

export interface ChartLegendProps {
  series: readonly ChartSeries[];
  /** Optional active point index being hovered/inspected. */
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

/** Tabular chart series summary displaying swatch, name, and selected summary stats. */
export function ChartLegend(props: ChartLegendProps) {
  const cols = props.summary ?? DEFAULT_SUMMARY;
  const showMin = cols.includes("min");
  const showMax = cols.includes("max");
  const showAvg = cols.includes("avg");
  const showCurrent = cols.includes("current");
  return (
    <Scroll horizontal class="w-full" contentClass="min-w-full">
      <View class={`gap-1 w-full ${props.class ?? ""}`.trim()}>
        <View class="flex-row items-center justify-between gap-3 pb-1 border-b border-border">
          <Text class="text-xs font-medium text-muted-foreground flex-1">Series</Text>
          <View class="flex-row items-center gap-3 shrink-0">
            {showMin ? <Text class="w-10 text-right text-xs font-medium text-muted-foreground">Min</Text> : null}
            {showMax ? <Text class="w-10 text-right text-xs font-medium text-muted-foreground">Max</Text> : null}
            {showAvg ? <Text class="w-10 text-right text-xs font-medium text-muted-foreground">Avg</Text> : null}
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
            <View class={`flex-row items-center justify-between gap-3 py-1 border-b border-border last:border-b-0 ${isHidden() ? "opacity-40" : ""}`.trim()}>
              <View class="flex-row items-center gap-2 flex-1 min-w-0">
                <View class="w-3 h-0.5 rounded-full shrink-0" style={{ backgroundColor: seriesColor(idx, s.colorIndex) }} />
                <Text class="text-xs font-medium text-foreground truncate">{s.label}</Text>
              </View>
              <View class="flex-row items-center gap-3 shrink-0">
                {showMin ? <Text class="w-10 text-right text-xs font-mono text-muted-foreground tabular-nums">{`${min}${unit}`}</Text> : null}
                {showMax ? <Text class="w-10 text-right text-xs font-mono text-muted-foreground tabular-nums">{`${max}${unit}`}</Text> : null}
                {showAvg ? <Text class="w-10 text-right text-xs font-mono text-muted-foreground tabular-nums">{`${avg}${unit}`}</Text> : null}
                {showCurrent ? <Text class="w-12 text-right text-xs font-mono font-semibold text-foreground tabular-nums">{`${pointVal() ?? "—"}${unit}`}</Text> : null}
              </View>
            </View>
          );
          if (props.onToggleSeries) {
            return (
              <BaseButton
                accessibilityLabel={`Toggle ${s.label} series`}
                onPress={() => props.onToggleSeries?.(s.id)}
                class="rounded-xs hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring"
              >
                {rowContent}
              </BaseButton>
            );
          }
          return rowContent;
        })}
      </View>
    </Scroll>
  );
}

export interface ChartProps {
  title?: string;
  series: readonly ChartSeries[];
  labels?: readonly string[];
  kind?: "line" | "area" | "bar";
  height?: number;
  showLegend?: boolean;
  /** Summary columns to display in the legend table (defaults to all four). */
  summary?: readonly ChartSummaryColumn[];
  /** Wrap chart in a `<Card>` frame (default `true`; pass `false` when inside a `DashboardGrid` panel). */
  framed?: boolean;
  /** Enables interactive hover crosshair & clickable series visibility toggles (default `true`). */
  interactive?: boolean;
  accessibilityLabel?: string;
  class?: string;
}

/** Framed Kiso line / area / bar chart painted natively via `<Canvas>` using `chart-1..5` tokens with interactive hover crosshair & series toggles. */
export function Chart(props: ChartProps) {
  const height = props.height ?? 180;
  const kind = props.kind ?? "line";
  const interactive = props.interactive !== false;
  const hoverIndex = signal<number | null>(null);
  const hiddenIds = signal<string[]>([]);
  const canvasWidth = signal(0);

  const toggleSeries = (id: string) => {
    const cur = hiddenIds();
    if (cur.includes(id)) {
      hiddenIds.set(cur.filter((x) => x !== id));
    } else if (cur.length + 1 < props.series.length) {
      hiddenIds.set([...cur, id]);
    }
  };

  const maxPoints = () => Math.max(0, ...props.series.map((s) => s.data.length));

  const updateHoverFromX = (x: number) => {
    if (!interactive) return;
    const w = canvasWidth();
    const n = maxPoints();
    if (w <= 16 || n <= 0) return;
    const padL = 32;
    const padR = 8;
    const plotW = Math.max(1, w - padL - padR);
    const ratio = Math.max(0, Math.min(1, (x - padL) / plotW));
    const idx = kind === "bar" ? Math.min(n - 1, Math.floor(ratio * n)) : Math.round(ratio * Math.max(1, n - 1));
    hoverIndex.set(idx);
  };

  const body = (
    <View class="gap-3 w-full">
      <Canvas
        style={{ width: "100%", height }}
        onLayout={(e) => canvasWidth.set(e.bounds.size.width)}
        onMouseMove={(e) => updateHoverFromX(e.position.x)}
        onMouseLeave={() => hoverIndex.set(null)}
        draw={(cx, { width, height: h }) => {
          const padL = 32;
          const padR = 8;
          const padT = 12;
          const padB = 14;
          const plotW = Math.max(1, width - padL - padR);
          const plotH = Math.max(1, h - padT - padB);
          const hidden = hiddenIds();
          const visibleSeries = props.series
            .map((s, origIdx) => ({ s, origIdx }))
            .filter(({ s }) => !hidden.includes(s.id));
          const allVals = visibleSeries.flatMap(({ s }) => s.data);
          const minV = allVals.length ? Math.min(0, ...allVals) : 0;
          const maxV = allVals.length ? Math.max(1, ...allVals) : 1;
          const span = Math.max(1e-6, maxV - minV);
          const activeIdx = hoverIndex();

          // Grid lines + Y-axis labels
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
            cx.fillText(String(tickVal), padL - 6, y);
          }

          visibleSeries.forEach(({ s, origIdx }, vIdx) => {
            if (!s.data.length) return;
            const color = seriesColor(origIdx, s.colorIndex);
            const n = s.data.length;

            if (kind === "bar") {
              const groupW = plotW / n;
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
              const x = padL + (n === 1 ? plotW / 2 : (i / (n - 1)) * plotW);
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
                const x = padL + (n === 1 ? plotW / 2 : (i / (n - 1)) * plotW);
                const y = padT + plotH - ((v - minV) / span) * plotH;
                if (i === 0) cx.moveTo(x, y);
                else cx.lineTo(x, y);
              });
            }

            cx.strokeStyle = color;
            cx.lineWidth = 2;
            cx.stroke();
          });

          // Hover crosshair & highlighted data markers
          if (activeIdx !== null && maxPoints() > 0 && kind !== "bar") {
            const n = maxPoints();
            const x = padL + (n === 1 ? plotW / 2 : (activeIdx / (n - 1)) * plotW);
            cx.save();
            cx.strokeStyle = token("border-strong");
            cx.lineWidth = 1;
            cx.beginPath();
            cx.moveTo(x, padT);
            cx.lineTo(x, padT + plotH);
            cx.stroke();
            cx.restore();

            visibleSeries.forEach(({ s, origIdx }) => {
              if (activeIdx >= s.data.length) return;
              const v = s.data[activeIdx];
              const y = padT + plotH - ((v - minV) / span) * plotH;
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
      {props.labels?.length ? (
        <View class="flex-row items-center justify-between pl-8 pr-2">
          <Text class="text-xs font-mono text-subtle-foreground">{props.labels[0]}</Text>
          {props.labels.length > 4 ? (
            <Text class="text-xs font-mono text-subtle-foreground">
              {props.labels[Math.floor(props.labels.length / 2)]}
            </Text>
          ) : null}
          <Text class="text-xs font-mono text-subtle-foreground">{props.labels[props.labels.length - 1]}</Text>
        </View>
      ) : null}
      {props.showLegend !== false ? (
        <ChartLegend
          series={props.series}
          summary={props.summary}
          activeIndex={hoverIndex()}
          hiddenIds={hiddenIds()}
          onToggleSeries={interactive ? toggleSeries : undefined}
        />
      ) : null}
    </View>
  );

  if (props.framed === false) {
    return (
      <View accessibilityLabel={props.accessibilityLabel ?? props.title ?? "Chart"} class={`w-full ${props.class ?? ""}`.trim()}>
        {body}
      </View>
    );
  }

  return (
    <Card accessibilityLabel={props.accessibilityLabel ?? props.title ?? "Chart"} class={props.class}>
      {props.title ? (
        <CardHeader>
          <View class="flex-row items-center justify-between gap-2">
            <CardTitle>{props.title}</CardTitle>
            {() => {
              const idx = hoverIndex();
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
  colorIndex?: 1 | 2 | 3 | 4 | 5;
  accessibilityLabel?: string;
  class?: string;
}

/** Cell-sized inline metric trendline painted with Kiso chart tokens. */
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
        const min = Math.min(...props.data);
        const max = Math.max(...props.data);
        const span = Math.max(1e-6, max - min);
        cx.strokeStyle = seriesColor(0, props.colorIndex ?? 1);
        cx.lineWidth = 1.5;
        cx.beginPath();
        props.data.forEach((v, i) => {
          const x = props.data.length === 1 ? w / 2 : (i / (props.data.length - 1)) * (w - 2) + 1;
          const y = h - 2 - ((v - min) / span) * (h - 4);
          if (i === 0) cx.moveTo(x, y);
          else cx.lineTo(x, y);
        });
        cx.stroke();
      }}
    />
  );
}

export type TimeRangePreset = "15m" | "1h" | "6h" | "24h" | "7d";

export interface TimeRangeControlProps {
  value: TimeRangePreset;
  onChange: (preset: TimeRangePreset) => void;
  live?: boolean;
  onLiveChange?: (live: boolean) => void;
  presets?: readonly TimeRangePreset[];
  class?: string;
}

/** Preset time-window selector with optional live-tail toggle. */
export function TimeRangeControl(props: TimeRangeControlProps) {
  const presets = props.presets ?? (["15m", "1h", "6h", "24h", "7d"] as const);
  return (
    <View class={`flex-row flex-wrap items-center gap-2 ${props.class ?? ""}`.trim()}>
      <RadioGroup
        variant="segmented"
        accessibilityLabel="Time range"
        value={props.value}
        onChange={props.onChange}
        options={presets.map((p) => ({ value: p, label: p }))}
      />
      {props.onLiveChange ? (
        <Button
          label={props.live ? "Live" : "Paused"}
          icon="radio"
          size="sm"
          selected={props.live}
          variant={props.live ? "default" : "ghost"}
          onPress={() => props.onLiveChange?.(!props.live)}
        />
      ) : null}
    </View>
  );
}

export interface DiagramNode {
  id: string;
  label: string;
  subtitle?: string;
  column: number;
  tone?: "default" | "accent" | "success" | "warning" | "danger";
}

export interface DiagramEdge {
  from: string;
  to: string;
  label?: string;
}

export interface DiagramProps {
  nodes: readonly DiagramNode[];
  edges: readonly DiagramEdge[];
  accessibilityLabel?: string;
  class?: string;
}

/** Structured column-based architecture diagram connecting typed nodes with arrows. */
export function Diagram(props: DiagramProps) {
  const cols = () => {
    const map = new Map<number, DiagramNode[]>();
    for (const node of props.nodes) {
      const list = map.get(node.column) ?? [];
      list.push(node);
      map.set(node.column, list);
    }
    return [...map.entries()].sort((a, b) => a[0] - b[0]);
  };

  const nodeTone = (tone: DiagramNode["tone"]) => {
    if (tone === "accent") return "border-focus bg-accent-surface";
    if (tone === "success") return "border-success-border bg-success-surface";
    if (tone === "warning") return "border-warning-border bg-warning-surface";
    if (tone === "danger") return "border-danger-border bg-danger-surface";
    return "border-border bg-card";
  };

  return (
    <View
      accessibilityLabel={props.accessibilityLabel ?? "Architecture diagram"}
      class={`p-4 border border-border bg-surface gap-3 ${props.class ?? ""}`.trim()}
    >
      <View class="flex-row items-center gap-3 flex-wrap">
        {cols().map(([col, list], cIdx) => (
          <View class="flex-row items-center gap-3">
            {cIdx > 0 ? <Icon name="arrow-right" size={16} tone="muted" /> : null}
            <View accessibilityLabel={`Column ${col}`} class="gap-2">
              {list.map((node) => (
                <View class={`px-3 py-2 rounded-sm border min-w-[130px] gap-0.5 ${nodeTone(node.tone)}`}>
                  <Text class="text-sm font-medium text-foreground">{node.label}</Text>
                  {node.subtitle ? <Text class="text-xs text-muted-foreground">{node.subtitle}</Text> : null}
                </View>
              ))}
            </View>
          </View>
        ))}
      </View>
      {props.edges.length > 0 ? (
        <View class="flex-row flex-wrap gap-2 pt-2 border-t border-border">
          {props.edges.map((edge) => (
            <Text class="text-xs font-mono text-muted-foreground">
              {`${edge.from} → ${edge.to}${edge.label ? ` (${edge.label})` : ""}`}
            </Text>
          ))}
        </View>
      ) : null}
    </View>
  );
}

export interface GridPaneItem {
  id: string;
  title: string;
  /** Column span out of 12 (`3`, `4`, `6`, `8`, `12`). */
  span?: 3 | 4 | 6 | 8 | 12;
  /** Force this pane to start a new row (matching Kiso `DashboardPanel` `newRow`). */
  newRow?: boolean;
  /** Render a maximize trigger that opens this pane in a full-size modal dialog. */
  expandable?: boolean;
  /** Visual container style: `"card"` (default) or `"none"` for frameless sections like tables. */
  frame?: "card" | "none";
  /** Optional action element rendered on the trailing edge of the pane header. */
  actions?: JSX.Element;
  render: () => JSX.Element;
}

function groupPaneRows(panes: readonly GridPaneItem[]): GridPaneItem[][] {
  const rows: GridPaneItem[][] = [];
  let current: GridPaneItem[] = [];
  let used = 0;
  for (const pane of panes) {
    const span = pane.span ?? 6;
    if (current.length > 0 && (pane.newRow || used + span > 12)) {
      rows.push(current);
      current = [];
      used = 0;
    }
    current.push(pane);
    used += span;
  }
  if (current.length > 0) rows.push(current);
  return rows;
}

function renderGridPane(pane: GridPaneItem, onExpand?: () => void) {
  if (pane.frame === "none") {
    return (
      <View class="gap-3 flex-1 min-w-0">
        <View class="flex-row flex-wrap items-center justify-between gap-2">
          <Text class="text-base font-semibold text-foreground">{pane.title}</Text>
          <View class="flex-row items-center gap-2">
            {pane.actions}
            {pane.expandable && onExpand ? (
              <IconButton
                accessibilityLabel={`Expand ${pane.title}`}
                icon="maximize-2"
                size="xs"
                variant="ghost"
                onPress={onExpand}
              />
            ) : null}
          </View>
        </View>
        {pane.render()}
      </View>
    );
  }

  return (
    <Card class="flex-1 min-w-0">
      <View class="px-4 py-2.5 border-b border-border flex-row items-center justify-between gap-2">
        <Text class="text-base font-semibold text-card-foreground flex-1 min-w-0 truncate">{pane.title}</Text>
        <View class="flex-row items-center gap-1.5 shrink-0">
          {pane.actions}
          {pane.expandable && onExpand ? (
            <IconButton
              accessibilityLabel={`Expand ${pane.title}`}
              icon="maximize-2"
              size="xs"
              variant="ghost"
              onPress={onExpand}
            />
          ) : null}
        </View>
      </View>
      <CardContent class="flex-1">{pane.render()}</CardContent>
    </Card>
  );
}

export interface PaneGridProps {
  panes: readonly GridPaneItem[];
  class?: string;
}

/** 12-column responsive summary pane grid with equal-height rows and automatic mobile stacking. */
export function PaneGrid(props: PaneGridProps) {
  const containerWidth = signal(0);
  const stacked = () => {
    const w = containerWidth() || windowSize().width;
    return w < 640;
  };
  return (
    <View
      onLayout={(e) => containerWidth.set(e.bounds.size.width)}
      class={`gap-4 w-full ${props.class ?? ""}`.trim()}
    >
      {() => {
        if (stacked()) {
          return props.panes.map((pane) => <View class="w-full min-w-0">{renderGridPane(pane)}</View>);
        }
        return groupPaneRows(props.panes).map((row) => (
          <View class="flex-row items-stretch gap-4 w-full">
            {row.map((pane) => (
              <View class="min-w-0" style={{ flexGrow: pane.span ?? 6, flexBasis: 0 }}>
                {renderGridPane(pane)}
              </View>
            ))}
          </View>
        ));
      }}
    </View>
  );
}

export interface DashboardGridProps {
  panes: readonly GridPaneItem[];
  class?: string;
}

/**
 * Interactive 12-column dashboard grid with equal-height rows, frameless panel
 * support, and modal dialog expansion for `expandable` panes (matching Kiso React).
 */
export function DashboardGrid(props: DashboardGridProps) {
  const expandedId = signal<string | null>(null);
  const containerWidth = signal(0);
  const stacked = () => {
    const w = containerWidth() || windowSize().width;
    return w < 640;
  };
  const expandedPane = () => {
    const id = expandedId();
    return id ? props.panes.find((p) => p.id === id) ?? null : null;
  };

  return (
    <View
      onLayout={(e) => containerWidth.set(e.bounds.size.width)}
      class={`gap-4 w-full ${props.class ?? ""}`.trim()}
    >
      {() => {
        if (stacked()) {
          return props.panes.map((pane) => (
            <View class="w-full min-w-0">
              {renderGridPane(pane, pane.expandable ? () => expandedId.set(pane.id) : undefined)}
            </View>
          ));
        }
        return groupPaneRows(props.panes).map((row) => (
          <View class="flex-row items-stretch gap-4 w-full">
            {row.map((pane) => (
              <View class="min-w-0" style={{ flexGrow: pane.span ?? 6, flexBasis: 0 }}>
                {renderGridPane(pane, pane.expandable ? () => expandedId.set(pane.id) : undefined)}
              </View>
            ))}
          </View>
        ));
      }}
      {() => {
        const pane = expandedPane();
        return (
          <Dialog
            open={pane !== null}
            onOpenChange={(open) => {
              if (!open) expandedId.set(null);
            }}
            title={pane?.title}
            size="lg"
          >
            {pane ? pane.render() : null}
          </Dialog>
        );
      }}
    </View>
  );
}
