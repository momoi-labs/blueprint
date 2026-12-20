import { computed, Scroll, Text, View, windowSize, type JSX } from "nsh";
import {
  Button as BaseButton,
  Table as BaseTable,
  TableBody as BaseTableBody,
  TableCell as BaseTableCell,
  TableHead as BaseTableHead,
  TableHeader as BaseTableHeader,
  TableRow as BaseTableRow,
} from "nsh/base";
import { kisoFonts } from "../fonts";
import { Icon, type KisoIconName } from "../icons";
import type { BadgeTone } from "./badge";

export interface TableProps {
  accessibilityLabel?: string;
  /** Minimum inner width in points before horizontal scrolling activates (default `0`). */
  minWidth?: number;
  /** Optional footer bar rendered inside the bottom edge of the table frame. */
  footer?: JSX.Element | string;
  children?: JSX.Element;
  class?: string;
}

/** Framed Kiso table with horizontal scroll support and optional bottom footer bar. */
export function Table(props: TableProps) {
  return (
    <View class={`w-full border border-border bg-card rounded-(--radius-surface) overflow-hidden ${props.class ?? ""}`.trim()}>
      <Scroll horizontal fadingEdgeLength={18} class="w-full" contentClass="min-w-full">
        <View class="w-full" style={props.minWidth ? { minWidth: props.minWidth } : undefined}>
          <BaseTable accessibilityLabel={props.accessibilityLabel} class="w-full">
            {props.children}
          </BaseTable>
        </View>
      </Scroll>
      {props.footer ? (
        <View class="px-3 py-2 border-t border-border bg-surface">
          {typeof props.footer === "string" ? (
            <Text class="text-xs text-muted-foreground">{props.footer}</Text>
          ) : (
            props.footer
          )}
        </View>
      ) : null}
    </View>
  );
}

export function TableHeader(props: { children?: JSX.Element; class?: string }) {
  return <BaseTableHeader class={`bg-surface border-b border-border ${props.class ?? ""}`.trim()}>{props.children}</BaseTableHeader>;
}

export function TableBody(props: { children?: JSX.Element; class?: string }) {
  return <BaseTableBody class={props.class}>{props.children}</BaseTableBody>;
}

export function TableRow(props: { children?: JSX.Element; onPress?: () => void; selected?: boolean; class?: string }) {
  return (
    <BaseTableRow
      onMouseUp={props.onPress ? (e) => { if (e.button === "left") props.onPress?.(); } : undefined}
      class={`gap-3 border-b border-border last:border-b-0 ${props.selected ? "bg-selected" : props.onPress ? "hover:bg-muted" : ""} ${props.class ?? ""}`.trim()}
    >
      {props.children}
    </BaseTableRow>
  );
}

const isNarrowTableViewport = computed(() => windowSize().width < 640);

export function TableHead(props: {
  children?: JSX.Element | string;
  numeric?: boolean;
  /** Hides secondary columns automatically on narrow phone viewports (`< 640px`), matching Kiso `.cell-secondary`. */
  secondary?: boolean;
  /** Relative column flex weight (default `1`). */
  weight?: number;
  /** Minimum column width in points. */
  minWidth?: number;
  sortDirection?: "asc" | "desc" | null;
  onSort?: () => void;
  class?: string;
}) {
  const renderCell = () => {
    const inner = (
      <View class="flex-row items-center gap-1">
        {typeof props.children === "string" ? (
          <Text class="text-xs font-medium text-muted-foreground whitespace-nowrap">{props.children}</Text>
        ) : (
          props.children
        )}
        {props.sortDirection ? (
          <Icon name={props.sortDirection === "asc" ? "chevron-up" : "chevron-down"} size={12} tone="primary" />
        ) : null}
      </View>
    );
    return (
      <BaseTableHead
        style={{
          flexGrow: props.weight ?? 1,
          flexBasis: 0,
          ...(props.minWidth ? { minWidth: props.minWidth } : {}),
        }}
        class={`min-w-0 px-3 py-2.5 ${props.numeric ? "items-end" : "items-start"} ${props.class ?? ""}`.trim()}
      >
        {props.onSort ? (
          <BaseButton
            accessibilityLabel={typeof props.children === "string" ? `Sort by ${props.children}` : "Sort column"}
            onPress={props.onSort}
            class="px-1 -mx-1 py-0.5 rounded-xs hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring"
          >
            {inner}
          </BaseButton>
        ) : (
          inner
        )}
      </BaseTableHead>
    );
  };
  if (!props.secondary) return renderCell();
  return <>{() => (isNarrowTableViewport() ? null : renderCell())}</>;
}

export function TableCell(props: {
  children?: JSX.Element | string;
  numeric?: boolean;
  mono?: boolean;
  /** Hides secondary columns automatically on narrow phone viewports (`< 640px`), matching Kiso `.cell-secondary`. */
  secondary?: boolean;
  /** Relative column flex weight (default `1`). */
  weight?: number;
  /** Minimum column width in points. */
  minWidth?: number;
  class?: string;
}) {
  const renderCell = () => (
    <BaseTableCell
      style={{
        flexGrow: props.weight ?? 1,
        flexBasis: 0,
        ...(props.minWidth ? { minWidth: props.minWidth } : {}),
      }}
      class={`min-w-0 px-3 py-2.5 justify-center ${props.numeric ? "items-end" : "items-start"} ${props.class ?? ""}`.trim()}
    >
      {typeof props.children === "string" ? (
        <Text
          class={`text-sm text-foreground ${props.numeric ? "tabular-nums" : ""} ${props.mono ? "font-mono" : ""}`.trim()}
        >
          {props.children}
        </Text>
      ) : (
        props.children
      )}
    </BaseTableCell>
  );
  if (!props.secondary) return renderCell();
  return <>{() => (isNarrowTableViewport() ? null : renderCell())}</>;
}

export interface EmptyStateProps {
  icon?: KisoIconName;
  title: string;
  description?: string;
  class?: string;
}

/** Empty collection placeholder (per Kiso contract: explanation without an embedded primary CTA). */
export function EmptyState(props: EmptyStateProps) {
  return (
    <View class={`py-10 px-6 items-center justify-center gap-2 ${props.class ?? ""}`.trim()}>
      {props.icon ? <Icon name={props.icon} size={24} tone="muted" /> : null}
      <Text class="text-base font-medium text-foreground text-center">{props.title}</Text>
      {props.description ? (
        <Text class="text-sm text-muted-foreground text-center max-w-[360px]">{props.description}</Text>
      ) : null}
    </View>
  );
}

export interface SkeletonProps {
  width?: number | `${number}%`;
  height?: number;
  rounded?: "sm" | "md" | "full";
  class?: string;
}

/** Layout-preserving loading placeholder. */
export function Skeleton(props: SkeletonProps) {
  const rad = props.rounded === "full" ? "rounded-full" : props.rounded === "md" ? "rounded-(--radius)" : "rounded-sm";
  return (
    <View
      class={`bg-skeleton animate-pulse ${rad} ${props.class ?? ""}`.trim()}
      style={{ width: props.width ?? "100%", height: props.height ?? 16 }}
    />
  );
}

export interface SpinnerProps {
  size?: number;
  label?: string;
  class?: string;
}

/** Indeterminate work spinner. */
export function Spinner(props: SpinnerProps) {
  return (
    <View
      role="progressbar"
      accessibilityLabel={props.label ?? "Loading"}
      class={`flex-row items-center gap-2 ${props.class ?? ""}`.trim()}
    >
      <View class="animate-spin">
        <Icon name="loader-circle" size={props.size ?? 16} tone="muted" />
      </View>
      {props.label ? <Text class="text-sm text-muted-foreground">{props.label}</Text> : null}
    </View>
  );
}

export interface KVEntry {
  label: string;
  value: string | JSX.Element;
  mono?: boolean;
}

/** Key-value fact list describing one resource (wrapping long values cleanly without overflow). */
export function KV(props: { items: readonly KVEntry[]; class?: string }) {
  return (
    <View class={`gap-2.5 ${props.class ?? ""}`.trim()}>
      {props.items.map((item) => (
        <View class="flex-row items-start gap-4">
          <Text class="w-[116px] shrink-0 text-xs text-muted-foreground pt-0.5">{item.label}</Text>
          <View class="flex-1 min-w-0 items-start">
            {typeof item.value === "string" ? (
              <Text
                class={`text-xs text-foreground ${item.mono === false ? "" : "font-mono"}`.trim()}
                style={item.mono === false ? undefined : { fontFamily: kisoFonts.mono }}
              >
                {item.value}
              </Text>
            ) : (
              item.value
            )}
          </View>
        </View>
      ))}
    </View>
  );
}

export interface StatProps {
  label: string;
  value: string;
  delta?: string;
  tone?: BadgeTone;
  context?: string;
  /** Omit outer border/background when placed inside a joined `StatGroup`. */
  joined?: boolean;
  class?: string;
}

const DELTA_PILL: Record<BadgeTone, string> = {
  neutral: "border-border bg-surface text-muted-foreground",
  accent: "border-border-strong bg-accent-surface text-accent-ink",
  success: "border-success-border bg-success-surface text-success",
  warning: "border-warning-border bg-warning-surface text-warning",
  danger: "border-danger-border bg-danger-surface text-danger",
  info: "border-info-border bg-info-surface text-info",
};

/** Named numeric metric with optional change pill and context (matching Kiso `.stat`). */
export function Stat(props: StatProps) {
  const tone = props.tone ?? "neutral";
  return (
    <View
      class={`p-4 gap-1.5 min-w-0 ${props.joined ? "" : "border border-border bg-card rounded-(--radius-surface)"} ${props.class ?? ""}`.trim()}
    >
      <View class="flex-row items-center justify-between gap-2">
        <Text class="text-xs text-muted-foreground flex-1 min-w-0">{props.label}</Text>
        {props.delta ? (
          <View class={`px-1.5 py-0.5 rounded-sm border shrink-0 ${DELTA_PILL[tone]}`}>
            <Text class="text-xs font-medium tabular-nums whitespace-nowrap">
              {props.delta}
            </Text>
          </View>
        ) : null}
      </View>
      <Text class="text-2xl font-semibold text-foreground tabular-nums pt-0.5">{props.value}</Text>
      {props.context ? <Text class="text-xs text-muted-foreground">{props.context}</Text> : null}
    </View>
  );
}

/** Joined multi-stat card adapting across 4-col desktop, 2x2 tablet, and 1-col mobile (matching `.layout-stats`). */
export function StatGroup(props: { items: readonly Omit<StatProps, "joined">[]; class?: string }) {
  const cols = () => {
    const w = windowSize().width;
    if (w >= 1024) return 4;
    if (w >= 560) return 2;
    return 1;
  };
  return (
    <View class={`border border-border bg-card rounded-(--radius-surface) overflow-hidden ${props.class ?? ""}`.trim()}>
      {() => {
        const n = cols();
        const rows: (Omit<StatProps, "joined">[])[] = [];
        for (let i = 0; i < props.items.length; i += n) {
          rows.push(props.items.slice(i, i + n));
        }
        return (
          <View>
            {rows.map((row, rIdx) => (
              <View class={`flex-row ${rIdx > 0 ? "border-t border-border" : ""}`}>
                {row.map((item, cIdx) => (
                  <View class={`flex-1 min-w-0 ${cIdx > 0 ? "border-l border-border" : ""}`}>
                    <Stat {...item} joined />
                  </View>
                ))}
              </View>
            ))}
          </View>
        );
      }}
    </View>
  );
}

export interface MeterProps {
  label?: string;
  value: number;
  max?: number;
  tone?: "primary" | "success" | "warning" | "danger";
  showValue?: boolean;
  class?: string;
}

const METER_FILL = {
  primary: "bg-primary",
  success: "bg-success",
  warning: "bg-warning",
  danger: "bg-danger",
} as const;

/** Measurement against a known bound (or progress bar). */
export function Meter(props: MeterProps) {
  const max = props.max ?? 100;
  const clamped = () => Math.max(0, Math.min(max, props.value));
  const pct = () => (max > 0 ? Math.round((clamped() / max) * 100) : 0);
  return (
    <View class={`gap-1 ${props.class ?? ""}`.trim()}>
      {props.label || props.showValue ? (
        <View class="flex-row items-center justify-between gap-2">
          {props.label ? <Text class="text-xs font-medium text-muted-foreground">{props.label}</Text> : <View />}
          {props.showValue ? <Text class="text-xs text-foreground tabular-nums">{`${pct()}%`}</Text> : null}
        </View>
      ) : null}
      <View
        role="progressbar"
        accessibilityLabel={props.label}
        accessibilityValue={{ min: 0, max, now: clamped() }}
        class="h-2 w-full rounded-full bg-muted overflow-hidden"
      >
        <View class={`h-full rounded-full ${METER_FILL[props.tone ?? "primary"]}`} style={{ width: `${pct()}%` }} />
      </View>
    </View>
  );
}

export interface BarGaugeItem {
  label: string;
  value: number;
  display?: string;
  tone?: "primary" | "success" | "warning" | "danger";
}

/** Labelled bars on a shared scale. */
export function BarGauge(props: { items: readonly BarGaugeItem[]; max?: number; class?: string }) {
  const max = () => props.max ?? Math.max(1, ...props.items.map((i) => i.value));
  return (
    <View class={`gap-2 ${props.class ?? ""}`.trim()}>
      {props.items.map((item) => {
        const pct = Math.max(0, Math.min(100, Math.round((item.value / max()) * 100)));
        return (
          <View class="gap-1">
            <View class="flex-row items-center justify-between gap-2">
              <Text class="text-xs text-foreground">{item.label}</Text>
              <Text class="text-xs font-mono text-muted-foreground tabular-nums">
                {item.display ?? String(item.value)}
              </Text>
            </View>
            <View class="h-1.5 w-full rounded-full bg-muted overflow-hidden">
              <View class={`h-full rounded-full ${METER_FILL[item.tone ?? "primary"]}`} style={{ width: `${pct}%` }} />
            </View>
          </View>
        );
      })}
    </View>
  );
}

export interface LogLine {
  id?: string;
  timestamp?: string;
  level?: "info" | "warn" | "error" | "debug";
  text: string;
}

const LOG_LEVEL_CLASS = {
  info: "text-info",
  warn: "text-warning",
  error: "text-danger",
  debug: "text-subtle-foreground",
} as const;

/** Scrollable monospace log view using Kiso semantic tokens. */
export function LogView(props: { lines: readonly LogLine[]; accessibilityLabel?: string; class?: string }) {
  return (
    <Scroll
      accessibilityLabel={props.accessibilityLabel ?? "Logs"}
      class={`border border-border bg-surface p-2 ${props.class ?? ""}`.trim()}
    >
      <View class="gap-0.5">
        {props.lines.map((line) => (
          <View class="flex-row items-start gap-2">
            {line.timestamp ? (
              <Text class="text-xs text-subtle-foreground tabular-nums shrink-0" style={{ fontFamily: kisoFonts.mono }}>
                {line.timestamp}
              </Text>
            ) : null}
            {line.level ? (
              <Text
                class={`text-xs font-medium shrink-0 ${LOG_LEVEL_CLASS[line.level]}`}
                style={{ fontFamily: kisoFonts.mono }}
              >
                {line.level.toUpperCase()}
              </Text>
            ) : null}
            <Text class="text-xs text-foreground flex-1" style={{ fontFamily: kisoFonts.mono }}>
              {line.text}
            </Text>
          </View>
        ))}
      </View>
    </Scroll>
  );
}
