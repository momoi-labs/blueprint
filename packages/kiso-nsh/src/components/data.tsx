import { effect, Scroll, signal, Text, View, type JSX, type ScrollEvent, type ScrollRef } from "nsh";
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
import { isNarrowViewport, statGroupColumns } from "../platform";
import { KisoPanelSurface, kisoNeedsVectorFrame, PanelShadow } from "./appearance";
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

/** Framed Kiso table with horizontal scroll support, live vector appearance framing, and optional bottom footer bar. */
export function Table(props: TableProps) {
  return (
    <KisoPanelSurface clipContent class={`w-full ${props.class ?? ""}`.trim()}>
      <Scroll horizontal fadingEdgeLength={18} class="w-full" contentClass="min-w-full">
        <View class="w-full" style={props.minWidth ? { minWidth: props.minWidth } : undefined}>
          <BaseTable accessibilityLabel={props.accessibilityLabel} class="w-full">
            {props.children}
          </BaseTable>
        </View>
      </Scroll>
      {props.footer ? (
        <View class="px-3 py-2 border-t border-border">
          {typeof props.footer === "string" ? (
            <Text class="text-xs text-muted-foreground">{props.footer}</Text>
          ) : (
            props.footer
          )}
        </View>
      ) : null}
    </KisoPanelSurface>
  );
}

export function TableHeader(props: { children?: JSX.Element; class?: string }) {
  return (
    <BaseTableHeader
      class={`${kisoNeedsVectorFrame() ? "bg-transparent" : "bg-surface"} border-b border-border ${props.class ?? ""}`.trim()}
    >
      {props.children}
    </BaseTableHeader>
  );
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
  return <>{() => (isNarrowViewport() ? null : renderCell())}</>;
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
  return <>{() => (isNarrowViewport() ? null : renderCell())}</>;
}

export interface EmptyStateProps {
  icon?: KisoIconName;
  title: string;
  description?: string;
  /** Optional trailing action elements (matching `EmptyStateActions`). */
  actions?: JSX.Element;
  class?: string;
}

/** Empty collection placeholder with optional action slot. */
export function EmptyState(props: EmptyStateProps) {
  return (
    <View class={`py-10 px-6 items-center justify-center gap-2 ${props.class ?? ""}`.trim()}>
      {props.icon ? <Icon name={props.icon} size={24} tone="muted" /> : null}
      <Text class="text-base font-medium text-foreground text-center">{props.title}</Text>
      {props.description ? (
        <Text class="text-sm text-muted-foreground text-center max-w-[360px]">{props.description}</Text>
      ) : null}
      {props.actions ? <View class="pt-2 flex-row items-center gap-2">{props.actions}</View> : null}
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
  const body = (
    <View class={`p-4 gap-1.5 min-w-0 ${props.joined ? props.class ?? "" : ""}`.trim()}>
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
  if (props.joined) return body;
  return <KisoPanelSurface class={props.class}>{body}</KisoPanelSurface>;
}

/** Joined multi-stat card adapting across 4-col desktop, 2x2 tablet, and 1-col mobile (matching `.layout-stats`). */
export function StatGroup(props: { items: readonly Omit<StatProps, "joined">[]; class?: string }) {
  return (
    <KisoPanelSurface clipContent class={props.class}>
      {() => {
        const n = statGroupColumns();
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
    </KisoPanelSurface>
  );
}

export interface MeterProps {
  label?: string;
  value: number;
  max?: number;
  tone?: "neutral" | "primary" | "success" | "warning" | "danger";
  showValue?: boolean;
  class?: string;
}

const METER_FILL = {
  neutral: "bg-secondary-foreground",
  primary: "bg-primary",
  success: "bg-success",
  warning: "bg-warning",
  danger: "bg-danger",
} as const;

export function Meter(props: MeterProps) {
  const max = props.max ?? 100;
  const clamped = () => Math.max(0, Math.min(max, props.value));
  const pct = () => (max > 0 ? Math.round((clamped() / max) * 100) : 0);
  return (
    <View class={`gap-1.5 ${props.class ?? ""}`.trim()}>
      {props.label || props.showValue ? (
        <View class="flex-row items-center justify-between gap-2">
          {props.label ? <Text class="text-[13px] text-foreground">{props.label}</Text> : <View />}
          {props.showValue ? <Text class="text-[13px] text-foreground tabular-nums">{`${pct()}%`}</Text> : null}
        </View>
      ) : null}
      <View
        role="progressbar"
        accessibilityLabel={props.label}
        accessibilityValue={{ min: 0, max, now: clamped() }}
        class="h-1.5 w-full rounded-xs bg-secondary overflow-hidden"
      >
        <View class={`h-full ${METER_FILL[props.tone ?? "neutral"]}`} style={{ width: `${pct()}%` }} />
      </View>
    </View>
  );
}

export interface BarGaugeItem {
  label: string;
  value: number;
  display?: string;
  tone?: "neutral" | "primary" | "success" | "warning" | "danger";
}

export function BarGauge(props: { items: readonly BarGaugeItem[]; max?: number; class?: string }) {
  const max = () => props.max ?? Math.max(1, ...props.items.map((i) => i.value));
  return (
    <View class={`gap-3 ${props.class ?? ""}`.trim()}>
      {props.items.map((item) => {
        const pct = Math.max(0, Math.min(100, Math.round((item.value / max()) * 100)));
        return (
          <View class="gap-1.5">
            <View class="flex-row items-center justify-between gap-2">
              <Text class="text-[13px] text-foreground">{item.label}</Text>
              <Text class="text-[13px] text-foreground tabular-nums">
                {item.display ?? String(item.value)}
              </Text>
            </View>
            <View class="h-1.5 w-full rounded-xs bg-secondary overflow-hidden">
              <View class={`h-full ${METER_FILL[item.tone ?? "neutral"]}`} style={{ width: `${pct}%` }} />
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

export type LogViewLevelKind = "info" | "warn" | "error" | "debug";

const LOG_LEVEL_CLASS: Record<LogViewLevelKind, string> = {
  info: "text-info-on-dark",
  warn: "text-warning-on-dark",
  error: "text-danger-on-dark",
  debug: "text-log-muted",
};

/** Distance from the bottom (in points) that still counts as following the log tail. */
export const LOG_VIEW_BOTTOM_THRESHOLD = 8;

export function isLogAtBottom(offsetY: number, contentHeight: number, viewportHeight: number): boolean {
  if (contentHeight <= viewportHeight) return true;
  return contentHeight - offsetY - viewportHeight <= LOG_VIEW_BOTTOM_THRESHOLD;
}

export interface LogViewHandle {
  scrollToBottom: (animated?: boolean) => void;
  getScrollRef: () => ScrollRef | null;
}

export interface LogViewProps {
  lines?: readonly LogLine[] | (() => readonly LogLine[]);
  children?: JSX.Element;
  follow?: boolean | (() => boolean);
  defaultFollow?: boolean;
  onFollowChange?: (follow: boolean) => void;
  handleRef?: (handle: LogViewHandle) => void;
  accessibilityLabel?: string;
  testID?: string;
  class?: string;
}

export function LogViewLine(props: { children?: JSX.Element; class?: string }) {
  return <View class={`flex-row items-start gap-2 ${props.class ?? ""}`.trim()}>{props.children}</View>;
}

export function LogViewTime(props: { children?: JSX.Element | string; class?: string }) {
  return (
    <Text
      class={`text-sm text-log-muted tabular-nums shrink-0 ${props.class ?? ""}`.trim()}
      style={{ fontFamily: kisoFonts.mono }}
    >
      {props.children}
    </Text>
  );
}

export function LogViewLevel(props: { level?: LogViewLevelKind; children?: JSX.Element | string; class?: string }) {
  const level = props.level ?? "info";
  return (
    <Text
      class={`text-sm font-medium shrink-0 ${LOG_LEVEL_CLASS[level]} ${props.class ?? ""}`.trim()}
      style={{ fontFamily: kisoFonts.mono }}
    >
      {props.children ?? level.toUpperCase()}
    </Text>
  );
}

/**
 * Dark monospace log view matching Kiso's `.logview` contract: pins to the bottom
 * while following, pauses when the reader scrolls away, and resumes within 8px of the end.
 */
export function LogView(props: LogViewProps) {
  let scroller: ScrollRef | null = null;
  let pinnedHeight: number | null = null;
  let lastOffsetY = 0;
  let lastContentHeight = 0;
  let lastViewportHeight = 0;
  const atBottom = signal(props.defaultFollow ?? true);

  const isFollowing = () => {
    if (props.follow !== undefined) {
      return typeof props.follow === "function" ? props.follow() : props.follow;
    }
    return atBottom();
  };

  const scrollToBottom = (animated = false) => {
    if (!scroller) return;
    if (lastContentHeight > 0 && lastViewportHeight > 0) {
      const targetY = Math.max(0, lastContentHeight - lastViewportHeight);
      scroller.scrollTo({ y: targetY, animated });
      lastOffsetY = targetY;
      pinnedHeight = lastContentHeight;
    } else {
      scroller.scrollToEnd({ animated });
    }
  };

  const pinIfFollowing = () => {
    if (!scroller || !isFollowing()) {
      pinnedHeight = null;
      return;
    }
    if (
      lastContentHeight > 0 &&
      lastContentHeight === pinnedHeight &&
      isLogAtBottom(lastOffsetY, lastContentHeight, lastViewportHeight)
    ) {
      return;
    }
    scrollToBottom(false);
  };

  const resolvedLines = () => (typeof props.lines === "function" ? props.lines() : props.lines);

  effect(() => {
    const _lines = resolvedLines();
    const following = isFollowing();
    if (!following) {
      pinnedHeight = null;
      return;
    }
    void _lines;
    pinIfFollowing();
  });

  const handleScroll = (e: ScrollEvent) => {
    lastOffsetY = e.offset.y;
    lastContentHeight = e.contentSize.height;
    lastViewportHeight = e.size.height;
    const bottom = isLogAtBottom(e.offset.y, e.contentSize.height, e.size.height);
    const prev = isFollowing();
    atBottom.set(bottom);
    if (!bottom) pinnedHeight = null;
    if (bottom !== prev) props.onFollowChange?.(bottom);
  };

  return (
    <View
      testID={props.testID}
      class={`relative flex-col rounded-(--radius-surface) border border-border bg-log-surface p-3 min-w-0 ${props.class ?? ""}`.trim()}
    >
      <PanelShadow />
      <Scroll
        ref={(el) => {
          scroller = el;
          if (el) {
            props.handleRef?.({
              scrollToBottom,
              getScrollRef: () => scroller,
            });
            pinIfFollowing();
          }
        }}
        accessibilityLabel={props.accessibilityLabel ?? "Logs"}
        onLayout={(e) => {
          lastViewportHeight = e.bounds.size.height;
          pinIfFollowing();
        }}
        onScroll={handleScroll}
        class="flex-1 min-h-0"
      >
        <View
          class="gap-0.5"
          onLayout={(e) => {
            lastContentHeight = e.bounds.size.height;
            pinIfFollowing();
          }}
        >
          {props.children ??
            (() =>
              (resolvedLines() ?? []).map((line) => (
                <LogViewLine>
                  {line.timestamp ? <LogViewTime>{line.timestamp}</LogViewTime> : null}
                  {line.level ? <LogViewLevel level={line.level}>{line.level.toUpperCase()}</LogViewLevel> : null}
                  <Text class="text-sm text-log-foreground flex-1" style={{ fontFamily: kisoFonts.mono }}>
                    {line.text}
                  </Text>
                </LogViewLine>
              )))}
        </View>
      </Scroll>
    </View>
  );
}
