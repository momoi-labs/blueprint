import { Scroll, signal, Text, View, windowSize, type GestureResponderEvent } from "nsh";
import { Button as BaseButton, Input as BaseInput, Tooltip as BaseTooltip } from "nsh/base";
import { Icon } from "../icons";
import { Button, IconButton } from "./button";
import { Popover } from "./overlay";
import { RadioGroup } from "./radio-group";

export type TimeRange = { from: number; to: number };
export type LiveTimeRange =
  | { kind: "relative"; duration: number }
  | { kind: "absolute"; from: number; to: number };
export type TimeRangeUnit = "second" | "minute" | "hour" | "day";
export type TimeRangeState = "live" | "paused";
export type TimeRangePreset = "15m" | "1h" | "6h" | "24h" | "7d" | "30d" | "90d";

export interface TimeRangeOption {
  value: string;
  label: string;
  duration?: number;
}

export interface TimeRangePresetSpec {
  label: string;
  duration: number;
  value?: string;
}

export const defaultTimeRangeLabels = {
  entireRun: "Entire run",
  custom: "Custom range",
  backToPresets: "Back to presets",
  backToLive: "Back to live",
  apply: "Apply range",
  from: (zone: string) => `From (${zone})`,
  to: (zone: string) => `To (${zone})`,
  error: "Choose a start before the end, within the collection window.",
  presets: "Presets",
  live: "Live",
  paused: "Paused",
  pause: "Pause",
  resume: "Resume live",
  reset: "Reset",
  relative: (count: number, unit: TimeRangeUnit) => `Last ${count} ${unit}${count === 1 ? "" : "s"}`,
  duration: (count: number, unit: TimeRangeUnit) => `${count} ${unit}${count === 1 ? "" : "s"}`,
  range: (from: string, to: string, zone: string) => `${from} to ${to} ${zone}`,
  fullRange: (from: string, to: string) => `${from} to ${to}`,
  triggerName: ({ label, state, text, range }: { label: string; state: string; text: string; range: string }) =>
    `${label}, ${state}: ${text}, ${range}`,
  now: "now",
  keeps: (duration: string) => `Keeps ${duration}.`,
  olderThanRetention: "This range is older than the data kept.",
  releaseToLive: (text: string) => `Release to follow the clock: ${text}.`,
  fieldHint: "Use now-15m, a time like 16:37, or 2026-10-28 16:37:05.",
  resolvedHint: (time: string, followsClock: boolean) => (followsClock ? `${time}, follows the clock` : time),
  invalidStart: "Enter a start like now-15m, 16:37, or 2026-10-28 16:37:05.",
  invalidEnd: "Enter an end like now, 16:37, or 2026-10-28 16:37:05.",
  order: "The start must be before the end.",
  retention: "The start must be within the data kept.",
  future: "The end cannot be in the future.",
  moveRange: "Move range",
  rangeStart: "Range start",
  rangeEnd: "Range end",
  chooseStartDate: "Choose start date",
  chooseEndDate: "Choose end date",
  previousMonth: "Previous month",
  nextMonth: "Next month",
  outsideRetention: "outside the data kept",
  timeZone: "Time zone",
  timeZoneButton: (zone: string) => `Time zone: ${zone}`,
  browserTimeZone: (zone: string) => `Browser time zone (${zone})`,
  utc: "UTC",
  searchTimeZones: "Search time zones",
  noTimeZones: "No matching time zones.",
  unavailable: "Time unavailable",
};

export type TimeRangeControlLabels = typeof defaultTimeRangeLabels;

const DAY_MS = 86_400_000;
const UNIT_SIZES = { d: DAY_MS, h: 3_600_000, m: 60_000, s: 1000 } as const;
const UNITS: [TimeRangeUnit, number][] = [
  ["day", DAY_MS],
  ["hour", 3_600_000],
  ["minute", 60_000],
  ["second", 1000],
];

const PRESET_DURATIONS: Record<string, number> = {
  "5m": 300_000,
  "15m": 900_000,
  "30m": 1_800_000,
  "1h": 3_600_000,
  "6h": 21_600_000,
  "24h": DAY_MS,
  "7d": 7 * DAY_MS,
  "30d": 30 * DAY_MS,
  "90d": 90 * DAY_MS,
};

const PRESET_LABELS: Record<string, string> = {
  "5m": "Last 5 minutes",
  "15m": "Last 15 minutes",
  "30m": "Last 30 minutes",
  "1h": "Last 1 hour",
  "6h": "Last 6 hours",
  "24h": "Last 24 hours",
  "7d": "Last 7 days",
  "30d": "Last 30 days",
  "90d": "Last 90 days",
};

const formatters = new Map<string, Intl.DateTimeFormat>();
function dateFormat(locale: string | undefined, options: Intl.DateTimeFormatOptions): Intl.DateTimeFormat {
  const key = JSON.stringify([locale ?? "", options]);
  let fmt = formatters.get(key);
  if (!fmt) {
    fmt = new Intl.DateTimeFormat(locale, options);
    formatters.set(key, fmt);
  }
  return fmt;
}

function browserTimeZone(): string {
  try {
    return new Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
  } catch {
    return "UTC";
  }
}

function validTimeZone(zone: unknown): zone is string {
  if (typeof zone !== "string" || !zone) return false;
  try {
    dateFormat("en-US", { timeZone: zone });
    return true;
  } catch {
    return false;
  }
}

function validInstant(value: number): boolean {
  return Number.isFinite(value) && Math.abs(value) <= 8.64e15;
}

function validRange(range: TimeRange): boolean {
  return validInstant(range.from) && validInstant(range.to) && range.from < range.to;
}

function positive(value: number): boolean {
  return Number.isFinite(value) && value > 0;
}

function allTimeZones(): string[] {
  const fn = (Intl as unknown as { supportedValuesOf?: (key: string) => string[] }).supportedValuesOf;
  const zones = typeof fn === "function" ? fn("timeZone") : [];
  return zones.includes("UTC") ? zones : [...zones, "UTC"];
}

const pad = (value: number, length = 2) => String(value).padStart(length, "0");

function wallParts(value: number, zone: string) {
  const parts: Record<string, string> = {};
  for (const part of dateFormat("en-US", {
    timeZone: zone,
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    era: "short",
  }).formatToParts(value)) {
    parts[part.type] = part.value;
  }
  const year = Number(parts.year);
  return {
    year: parts.era === "BC" || parts.era === "B" ? 1 - year : year,
    month: Number(parts.month),
    day: Number(parts.day),
    hour: Number(parts.hour) % 24,
    minute: Number(parts.minute),
    second: Number(parts.second),
    millisecond: ((value % 1000) + 1000) % 1000,
  };
}

function utcMs(year: number, month: number, day: number, hour: number, minute: number, second: number, ms: number): number {
  const date = new Date(0);
  date.setUTCFullYear(year, month - 1, day);
  date.setUTCHours(hour, minute, second, ms);
  return date.getTime();
}

function zoneOffset(value: number, zone: string): number {
  const wall = wallParts(value, zone);
  return utcMs(wall.year, wall.month, wall.day, wall.hour, wall.minute, wall.second, wall.millisecond) - value;
}

function wallString(value: number, zone: string, precision: "second" | "millisecond"): string {
  if (zone === "UTC" && precision === "millisecond") return new Date(value).toISOString().slice(0, 23);
  const wall = wallParts(value, zone);
  const year = wall.year < 0 ? `-${pad(-wall.year, 6)}` : wall.year > 9999 ? `+${pad(wall.year, 6)}` : pad(wall.year, 4);
  const text = `${year}-${pad(wall.month)}-${pad(wall.day)}T${pad(wall.hour)}:${pad(wall.minute)}:${pad(wall.second)}`;
  return precision === "millisecond" ? `${text}.${pad(wall.millisecond, 3)}` : text;
}

function parseWallTime(text: string, zone: string): number {
  try {
    const match = /^([+-]\d{6}|\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2})(?:\.(\d{1,3}))?)?$/.exec(text);
    if (!match) return NaN;
    const [year, month, day, hour, minute, second = 0] = match.slice(1, 7).map((p) => Number(p ?? 0));
    const ms = Number((match[7] ?? "").padEnd(3, "0"));
    const wall = utcMs(year, month, day, hour, minute, second, ms);
    if (!validInstant(wall) || month < 1 || month > 12 || day < 1 || day > 31 || hour > 23 || minute > 59 || second > 59) return NaN;
    if (zone === "UTC") return wall;
    const before = zoneOffset(wall - DAY_MS, zone);
    const after = zoneOffset(wall + DAY_MS, zone);
    const same = (value: number) => {
      const p = wallParts(value, zone);
      return utcMs(p.year, p.month, p.day, p.hour, p.minute, p.second, p.millisecond) === wall;
    };
    const candidates = [...new Set([wall - before, wall - after])].filter(same);
    if (candidates.length) return Math.min(...candidates);
    if (before === after) return NaN;
    let low = Math.min(wall - before, wall - after);
    let high = Math.max(wall - before, wall - after);
    const target = zoneOffset(high, zone);
    while (high - low > 1) {
      const mid = Math.floor((low + high) / 2);
      if (zoneOffset(mid, zone) === target) high = mid;
      else low = mid;
    }
    return high;
  } catch {
    return NaN;
  }
}

function zoneName(value: number, zone: string, locale?: string): string {
  if (zone === "UTC") return "UTC";
  const at = validInstant(value) ? value : Date.now();
  return dateFormat(locale, { timeZone: zone, timeZoneName: "short" })
    .formatToParts(at)
    .find((p) => p.type === "timeZoneName")?.value ?? zone;
}

type RangeText = { kind: "relative"; offset: number } | { kind: "absolute"; at: number };

function daysInMonth(year: number, month: number): number {
  const date = new Date(0);
  date.setUTCFullYear(year, month, 0);
  return date.getUTCDate();
}

function parseRangeText(text: string, zone: string, now: number): RangeText | null {
  const value = text.trim().toLowerCase();
  const rel = /^now(?:\s*-\s*(\d+)\s*([smhd]))?$/.exec(value);
  if (rel) {
    const offset = rel[1] ? Number(rel[1]) * UNIT_SIZES[rel[2] as keyof typeof UNIT_SIZES] : 0;
    return Number.isSafeInteger(offset) ? { kind: "relative", offset } : null;
  }
  const full = /^(\d{4}-\d{2}-\d{2})[ t](\d{1,2}):(\d{2})(?::(\d{2}))?$/.exec(value);
  const clock = full ? null : /^(\d{1,2}):(\d{2})(?::(\d{2}))?$/.exec(value);
  if (!full && !clock) return null;
  if (clock && !validInstant(now)) return null;
  const date = full ? full[1] : wallString(now, zone, "second").slice(0, 10);
  const [hour, minute, second = "0"] = (full ? full.slice(2) : clock!.slice(1)).map((p) => p ?? "0");
  const [year, month, day] = date.split("-").map(Number);
  if (month < 1 || month > 12 || day < 1 || day > daysInMonth(year, month)) return null;
  if (Number(hour) > 23 || Number(minute) > 59 || Number(second) > 59) return null;
  const at = parseWallTime(`${date}T${pad(Number(hour))}:${pad(Number(minute))}:${pad(Number(second))}`, zone);
  return validInstant(at) ? { kind: "absolute", at } : null;
}

const resolveRangeText = (text: RangeText, now: number) => (text.kind === "relative" ? now - text.offset : text.at);

function relativeRangeText(duration: number): string {
  const unit = (Object.keys(UNIT_SIZES) as (keyof typeof UNIT_SIZES)[]).find((k) => duration % UNIT_SIZES[k] === 0);
  return unit ? `now-${duration / UNIT_SIZES[unit]}${unit}` : `now-${Math.max(1, Math.round(duration / 1000))}s`;
}

function absoluteRangeText(instant: number, zone: string): string {
  return validInstant(instant) ? wallString(instant, zone, "second").replace("T", " ") : "";
}

function durationText(duration: number, template: (count: number, unit: TimeRangeUnit) => string): string {
  const [unit, size] = UNITS.find(([, s]) => duration % s === 0) ?? ["second", 1000];
  return template(Math.max(1, Math.round(duration / size)), unit);
}

const ceilSecond = (v: number) => Math.ceil(v / 1000) * 1000;
const floorSecond = (v: number) => Math.floor(v / 1000) * 1000;
const minimumSpan = (maxDuration: number) => Math.min(1000, maxDuration);

function snapDuration(span: number, maxDuration: number): number {
  const minute = Math.round(span / 60_000) * 60_000;
  if (minute >= 60_000 && minute <= maxDuration) return minute;
  return Math.min(maxDuration, Math.max(minimumSpan(maxDuration), Math.round(span / 1000) * 1000));
}

function parsePresetDuration(key: string): number {
  if (PRESET_DURATIONS[key]) return PRESET_DURATIONS[key];
  const m = /^(\d+)([smhd])$/i.exec(key.trim());
  if (!m) return 30 * DAY_MS;
  return Number(m[1]) * UNIT_SIZES[m[2].toLowerCase() as keyof typeof UNIT_SIZES];
}

function formatDurationKey(duration: number): string {
  for (const [k, v] of Object.entries(PRESET_DURATIONS)) {
    if (v === duration) return k;
  }
  const unit = (Object.keys(UNIT_SIZES) as (keyof typeof UNIT_SIZES)[]).find((k) => duration % UNIT_SIZES[k] === 0);
  return unit ? `${duration / UNIT_SIZES[unit]}${unit}` : `${Math.max(1, Math.round(duration / 1000))}s`;
}

const toUtcDate = (day: string) => new Date(`${day}T00:00:00Z`);
const toUtcDay = (date: Date) => date.toISOString().slice(0, 10);

function addDays(day: string, count: number): string {
  const date = toUtcDate(day);
  date.setUTCDate(date.getUTCDate() + count);
  return toUtcDay(date);
}

function addMonths(day: string, count: number): string {
  const date = toUtcDate(day);
  const target = date.getUTCDate();
  date.setUTCDate(1);
  date.setUTCMonth(date.getUTCMonth() + count);
  const last = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 0)).getUTCDate();
  date.setUTCDate(Math.min(target, last));
  return toUtcDay(date);
}

function weekStart(locale: string | undefined): number {
  try {
    const info = new Intl.Locale(locale ?? "en-US") as Intl.Locale & {
      getWeekInfo?: () => { firstDay: number };
      weekInfo?: { firstDay: number };
    };
    const firstDay = (info.getWeekInfo?.() ?? info.weekInfo)?.firstDay;
    return typeof firstDay === "number" ? firstDay % 7 : 0;
  } catch {
    return 0;
  }
}

interface Formats {
  zone: string;
  language: string | undefined;
  text: TimeRangeControlLabels;
  time: (instant: number, withDate: boolean) => string;
  full: (instant: number) => string;
  hint: (instant: number) => string;
  axis: (instant: number, withDate: boolean) => string;
  sameDay: (a: number, b: number) => boolean;
}

type DragMode = "move" | "from" | "to";

function shiftRange(mode: DragMode, range: TimeRange, delta: number, start: number, end: number, span: number): TimeRange {
  if (mode === "move") {
    const clamped = Math.max(start - range.from, Math.min(end - range.to, delta));
    return { from: range.from + clamped, to: range.to + clamped };
  }
  if (mode === "from") {
    return { from: Math.max(start, Math.min(range.to - span, range.from + delta)), to: range.to };
  }
  return { from: range.from, to: Math.min(end, Math.max(range.from + span, range.to + delta)) };
}

function RangeCalendar(props: {
  day: () => string;
  min: () => string;
  max: () => string;
  locale: string | undefined;
  label: string;
  text: TimeRangeControlLabels;
  onPick: (day: string) => void;
}) {
  const open = signal(false);
  const focus = signal(props.day());
  const clamp = (v: string) => {
    const min = props.min();
    const max = props.max();
    return v < min ? min : v > max ? max : v;
  };
  const first = weekStart(props.locale);
  const utc = (options: Intl.DateTimeFormatOptions) => dateFormat(props.locale, { timeZone: "UTC", ...options });

  const month = () => focus().slice(0, 7);
  const firstMonth = () => props.min().slice(0, 7);
  const lastMonth = () => props.max().slice(0, 7);
  const monthStart = () => `${month()}-01`;
  const title = () => utc({ month: "long", year: "numeric" }).format(toUtcDate(monthStart()));

  const weeks = () => {
    const start = monthStart();
    const lead = (toUtcDate(start).getUTCDay() - first + 7) % 7;
    const rows: string[][] = [];
    for (let cursor = addDays(start, -lead); rows.length < 6 && (rows.length < 4 || cursor.slice(0, 7) === month()); ) {
      rows.push(Array.from({ length: 7 }, (_, i) => addDays(cursor, i)));
      cursor = addDays(cursor, 7);
    }
    return rows;
  };

  const allowed = (v: string) => v >= props.min() && v <= props.max();

  return (
    <Popover
      open={open()}
      onOpenChange={(next) => {
        open.set(next);
        if (next) focus.set(clamp(props.day()));
      }}
      placement="bottom"
      align="end"
      offset={6}
      popupClass="p-3 rounded-(--radius-lg) shadow-lg"
      trigger={
        <View
          accessibilityLabel={props.label}
          class="h-7 w-7 mr-1 rounded-sm items-center justify-center hover:bg-muted"
        >
          <Icon name="calendar" size={14} tone="muted" />
        </View>
      }
    >
      <View class="w-[252px] gap-2">
        <View class="flex-row items-center justify-between gap-2">
          <IconButton
            icon="chevron-left"
            size="xs"
            variant="ghost"
            accessibilityLabel={props.text.previousMonth}
            disabled={month() <= firstMonth()}
            onPress={() => focus.set(clamp(addMonths(focus(), -1)))}
          />
          <Text class="text-[13px] font-semibold text-foreground">{() => title()}</Text>
          <IconButton
            icon="chevron-right"
            size="xs"
            variant="ghost"
            accessibilityLabel={props.text.nextMonth}
            disabled={month() >= lastMonth()}
            onPress={() => focus.set(clamp(addMonths(focus(), 1)))}
          />
        </View>

        <View class="gap-0.5">
          {() => {
            const rows = weeks();
            const head = rows[0] ?? [];
            const selectedDay = props.day();
            const curMonth = month();
            const todayMax = props.max();
            return (
              <View class="gap-0.5">
                <View class="flex-row">
                  {head.map((d) => (
                    <View class="flex-1 h-7 items-center justify-center">
                      <Text class="text-[11px] font-medium text-muted-foreground">
                        {utc({ weekday: "narrow" }).format(toUtcDate(d))}
                      </Text>
                    </View>
                  ))}
                </View>
                {rows.map((week) => (
                  <View class="flex-row">
                    {week.map((d) => {
                      const inside = allowed(d);
                      const isSelected = d === selectedDay;
                      const outsideMonth = d.slice(0, 7) !== curMonth;
                      const isToday = d === todayMax;
                      const dayNum = String(Number(d.slice(8)));
                      return (
                        <BaseButton
                          disabled={!inside}
                          accessibilityLabel={utc({ weekday: "long", year: "numeric", month: "long", day: "numeric" }).format(toUtcDate(d))}
                          onPress={() => {
                            if (!inside) return;
                            props.onPick(d);
                            open.set(false);
                          }}
                          class={`flex-1 h-8 rounded-md items-center justify-center ${
                            isSelected
                              ? "bg-primary"
                              : inside
                                ? "hover:bg-accent-surface"
                                : "opacity-40"
                          } ${!isSelected && isToday ? "border border-border-strong" : ""}`.trim()}
                        >
                          <Text
                            class={`text-[13px] ${
                              isSelected
                                ? "text-primary-foreground font-medium"
                                : !inside
                                  ? "text-muted-foreground line-through"
                                  : outsideMonth
                                    ? "text-muted-foreground"
                                    : "text-foreground"
                            }`}
                          >
                            {dayNum}
                          </Text>
                        </BaseButton>
                      );
                    })}
                  </View>
                ))}
              </View>
            );
          }}
        </View>
      </View>
    </Popover>
  );
}

function RangeTimeline(props: {
  range: () => TimeRange | null;
  now: () => number;
  maxDuration: () => number;
  live: () => boolean;
  formats: () => Formats;
  onCommit: (next: LiveTimeRange) => void;
}) {
  const trackWidth = signal(320);
  const drag = signal<{
    mode: DragMode;
    startX: number;
    width: number;
    now: number;
    from: number;
    to: number;
    preview: TimeRange;
    snap: boolean;
  } | null>(null);

  const usable = () => {
    const now = props.now();
    const max = props.maxDuration();
    return validInstant(now) && positive(max) && validInstant(now - max);
  };

  const clampedRange = (): TimeRange | null => {
    const val = props.range();
    if (!usable() || !val) return null;
    const now = props.now();
    const max = props.maxDuration();
    const start = now - max;
    if (val.to < start) return null;
    const span = minimumSpan(max);
    const from = Math.min(now - span, Math.max(start, val.from));
    return { from, to: Math.min(now, Math.max(from + span, val.to)) };
  };

  const metrics = () => {
    const d = drag();
    const r = clampedRange();
    const max = props.maxDuration();
    const wNow = d ? d.now : props.now();
    const wStart = wNow - max;
    const shown = d ? d.preview : r;
    const left = shown && positive(max) ? Math.min(1, Math.max(0, (shown.from - wStart) / max)) : 0;
    const right = shown && positive(max) ? Math.min(1, Math.max(0, (shown.to - wStart) / max)) : 0;
    const widthFrac = Math.max(right - left, 0.015);
    return { d, r, wNow, wStart, left, right, widthFrac, isLive: props.live() && (!d || d.snap) };
  };

  const beginDrag = (e: GestureResponderEvent) => {
    const r = clampedRange();
    const w = trackWidth();
    if (!r || w <= 0) return;
    const m = metrics();
    const lx = e.locationX;
    const segLeft = m.left * w;
    const segRight = (m.left + m.widthFrac) * w;
    const edgeTol = 14;
    let mode: DragMode = "move";
    if (Math.abs(lx - segLeft) <= edgeTol && lx <= (segLeft + segRight) / 2) {
      mode = "from";
    } else if (Math.abs(lx - segRight) <= edgeTol && lx >= (segLeft + segRight) / 2) {
      mode = "to";
    } else if (lx < segLeft) {
      mode = "from";
    } else if (lx > segRight) {
      mode = "to";
    }
    drag.set({
      mode,
      startX: e.pageX,
      width: w,
      now: props.now(),
      from: r.from,
      to: r.to,
      preview: r,
      snap: false,
    });
  };

  const moveDrag = (e: GestureResponderEvent) => {
    const cur = drag();
    if (!cur || cur.width <= 0) return;
    const max = props.maxDuration();
    const span = minimumSpan(max);
    const unit = max >= 2000 ? 1000 : 1;
    const delta = Math.round((((e.pageX - cur.startX) / cur.width) * max) / unit) * unit;
    let preview = shiftRange(cur.mode, cur, delta, cur.now - max, cur.now, span);
    const snap = preview.to >= cur.now - max * 0.015;
    if (snap) preview = { from: preview.from, to: cur.now };
    drag.set({ ...cur, preview, snap });
  };

  const endDrag = () => {
    const cur = drag();
    drag.set(null);
    if (!cur) return;
    if (cur.preview.from === cur.from && cur.preview.to === cur.to) return;
    const max = props.maxDuration();
    if (cur.snap) {
      props.onCommit({ kind: "relative", duration: snapDuration(cur.preview.to - cur.preview.from, max) });
      return;
    }
    const now = props.now();
    const span = minimumSpan(max);
    const from = Math.max(cur.preview.from, now - max);
    const to = Math.min(cur.preview.to, now);
    if (to - from >= span) props.onCommit({ kind: "absolute", from, to });
  };

  return (
    <View class="gap-1.5">
      {() => {
        const val = props.range();
        const now = props.now();
        const max = props.maxDuration();
        const start = now - max;
        const fmts = props.formats();
        const older = usable() && val && val.to < start;
        if (older) {
          return <Text class="text-xs text-muted-foreground">{fmts.text.olderThanRetention}</Text>;
        }
        const m = metrics();
        const w = trackWidth();
        const segLeftPx = Math.round(m.left * w);
        const segWidthPx = Math.max(6, Math.round(m.widthFrac * w));
        return (
          <View
            class="h-6 justify-center relative"
            onLayout={(e) => {
              const w = e.bounds.size.width;
              if (w > 0 && Math.abs(w - trackWidth()) > 1) trackWidth.set(w);
            }}
            onStartShouldSetResponder={() => Boolean(clampedRange())}
            onMoveShouldSetResponder={() => Boolean(clampedRange())}
            onResponderGrant={beginDrag}
            onResponderMove={moveDrag}
            onResponderRelease={endDrag}
            onResponderTerminate={() => drag.set(null)}
          >
            <View class="w-full h-1.5 rounded-full bg-background border border-border overflow-hidden relative">
              {usable() && (m.r || m.d) ? (
                <View
                  class={`h-full rounded-full ${m.isLive ? "bg-primary" : "bg-muted-foreground"}`}
                  style={{ position: "absolute", left: segLeftPx, width: segWidthPx }}
                />
              ) : null}
            </View>
          </View>
        );
      }}
      {() => {
        if (!usable()) return null;
        const fmts = props.formats();
        const m = metrics();
        return (
          <View class="flex-row items-center justify-between gap-2">
            <Text class="text-[11px] text-muted-foreground">
              {fmts.axis(m.wStart, props.maxDuration() >= DAY_MS)}
            </Text>
            <Text class="text-[11px] text-muted-foreground">{fmts.text.now}</Text>
          </View>
        );
      }}
      {() => {
        const d = drag();
        if (!d?.snap) return null;
        const fmts = props.formats();
        const label = durationText(snapDuration(d.preview.to - d.preview.from, props.maxDuration()), fmts.text.relative);
        return <Text class="text-xs text-muted-foreground">{fmts.text.releaseToLive(label)}</Text>;
      }}
    </View>
  );
}

function TimeZoneView(props: {
  zone: () => string;
  text: TimeRangeControlLabels;
  onBack: () => void;
  onChoose: (zone: string) => void;
}) {
  const query = signal("");
  const browser = browserTimeZone();

  const matches = () => {
    const q = query().trim().toLowerCase();
    if (!q) return [];
    return allTimeZones()
      .filter((z) => z.toLowerCase().includes(q))
      .slice(0, 50);
  };

  const renderOption = (item: string, label: string) => {
    const active = () => props.zone() === item;
    return (
      <BaseButton
        accessibilityLabel={label}
        onPress={() => props.onChoose(item)}
        class="min-h-10 px-3 py-2 rounded-md flex-row items-center justify-between gap-2 hover:bg-muted"
      >
        <Text class="text-sm text-popover-foreground flex-1">{label}</Text>
        {() => (active() ? <Icon name="check" size={14} tone="muted" /> : null)}
      </BaseButton>
    );
  };

  return (
    <View class="gap-3">
      <View class="items-center">
        <Button label={props.text.backToPresets} variant="ghost" size="sm" onPress={props.onBack} />
      </View>
      <View class="gap-1">
        {renderOption(browser, props.text.browserTimeZone(browser))}
        {browser !== "UTC" ? renderOption("UTC", props.text.utc) : null}
      </View>
      <View class="h-9 px-3 rounded-(--radius) border border-input bg-card flex-row items-center gap-2">
        <Icon name="search" size={14} tone="muted" />
        <BaseInput
          value={query()}
          placeholder={props.text.searchTimeZones}
          accessibilityLabel={props.text.searchTimeZones}
          onChange={(e) => query.set(e.value)}
          class="flex-1 h-full text-sm text-foreground bg-transparent"
        />
      </View>
      {() => {
        const q = query().trim();
        if (!q) return null;
        const list = matches();
        if (list.length === 0) {
          return <Text class="text-xs text-muted-foreground px-1">{props.text.noTimeZones}</Text>;
        }
        return (
          <Scroll class="max-h-[220px]">
            <View class="gap-0.5">{list.map((z) => renderOption(z, z))}</View>
          </Scroll>
        );
      }}
    </View>
  );
}

export interface TimeRangeControlProps {
  /** Simplified preset value (e.g. `"30d"`) OR full React-style `LiveTimeRange` (`{ kind: "relative", duration }` / `{ kind: "absolute", from, to }`). */
  value: string | LiveTimeRange;
  /** Called with preset key when a preset is selected (simplified API). */
  onChange?: (preset: string) => void;
  /** Called with full `LiveTimeRange` on any change (pause, resume, preset, timeline drag, From/To apply). */
  onValueChange?: (value: LiveTimeRange) => void;
  /** Simplified live/paused flag (when `value` is a preset string). */
  live?: boolean;
  onLiveChange?: (live: boolean) => void;
  /** Wall-clock epoch milliseconds of the consumer's last query (defaults to mount time). */
  now?: number;
  /** Retention window in milliseconds (defaults to the longest preset duration). */
  maxDuration?: number;
  /** Relative duration applied on "Back to live" / Resume (defaults to last relative choice). */
  resumeDuration?: number;
  /** Optional refresh action joined onto the trailing edge of the control group. */
  onRefresh?: () => void;
  /** Preset list (`"7d"` strings, `{ value, label }` options, or `{ label, duration }` specs). */
  presets?: readonly (string | TimeRangeOption | TimeRangePresetSpec)[];
  /** `"live"` renders the Kiso live pause/play + two-column popover; `"segmented"` renders inline segmented buttons. */
  variant?: "live" | "segmented";
  mode?: "live" | "artifact";
  /** Optional custom range label displayed when narrowed externally (e.g. chart drag-to-zoom). */
  customLabel?: string | null;
  /** External absolute bounds when zoomed externally with simplified API. */
  selectedRange?: TimeRange | null;
  timeZone?: string;
  onTimeZoneChange?: (timeZone: string) => void;
  locale?: string;
  label?: string;
  disabled?: boolean;
  labels?: Partial<TimeRangeControlLabels>;
  class?: string;
}

interface NormalizedPreset {
  key: string;
  label: string;
  duration: number;
}

function normalizePresets(raw?: readonly (string | TimeRangeOption | TimeRangePresetSpec)[]): NormalizedPreset[] {
  const list = raw ?? (["15m", "1h", "6h", "24h", "7d"] as const);
  return list
    .map((item) => {
      if (typeof item === "string") {
        return { key: item, label: PRESET_LABELS[item] ?? item, duration: parsePresetDuration(item) };
      }
      if ("duration" in item && typeof item.duration === "number") {
        const key = ("value" in item && item.value) || formatDurationKey(item.duration);
        return { key, label: item.label, duration: item.duration };
      }
      const opt = item as TimeRangeOption;
      return { key: opt.value, label: opt.label, duration: opt.duration ?? parsePresetDuration(opt.value) };
    })
    .filter((p) => positive(p.duration));
}

export function TimeRangeControl(props: TimeRangeControlProps) {
  const open = signal(false);
  const view = signal<"main" | "zone">("main");
  const chosenZone = signal<string | undefined>(undefined);
  const mountedNow = Date.now();
  const internalLive = signal<LiveTimeRange | null>(null);
  const lastRelative = signal<number | null>(null);
  const draft = signal<{ from?: string; to?: string; zone: string } | null>(null);
  const fieldError = signal<{ field: "from" | "to"; message: string } | null>(null);

  const text: TimeRangeControlLabels = { ...defaultTimeRangeLabels, ...props.labels };
  const presets = () => normalizePresets(props.presets);

  if (props.variant === "segmented") {
    const opts = presets();
    const curVal = () => (typeof props.value === "string" ? props.value : props.value.kind === "relative" ? formatDurationKey(props.value.duration) : "");
    return (
      <View class={`flex-row flex-wrap items-center gap-2 ${props.class ?? ""}`.trim()}>
        <RadioGroup
          variant="segmented"
          accessibilityLabel={props.label ?? "Time range"}
          value={curVal()}
          onChange={(v) => {
            props.onChange?.(v);
            props.onValueChange?.({ kind: "relative", duration: parsePresetDuration(v) });
          }}
          options={opts.map((o) => ({ value: o.key, label: o.label }))}
        />
        {props.onLiveChange ? (
          <Button
            label={props.live ? text.live : text.paused}
            icon={props.live ? "radio" : "pause"}
            size="sm"
            selected={props.live}
            variant={props.live ? "default" : "ghost"}
            onPress={() => props.onLiveChange?.(!props.live)}
          />
        ) : null}
      </View>
    );
  }

  const now = () => props.now ?? mountedNow;
  const maxDuration = () => {
    if (props.maxDuration && positive(props.maxDuration)) return props.maxDuration;
    const all = presets();
    return all.length ? Math.max(...all.map((p) => p.duration)) : 90 * DAY_MS;
  };
  const zone = () =>
    validTimeZone(props.timeZone)
      ? props.timeZone
      : validTimeZone(chosenZone())
        ? chosenZone()!
        : browserTimeZone();

  const liveValue = (): LiveTimeRange => {
    if (typeof props.value !== "string") return props.value;
    const presetDur = presets().find((p) => p.key === props.value)?.duration ?? parsePresetDuration(props.value);
    if (props.selectedRange && validRange(props.selectedRange)) {
      return { kind: "absolute", from: props.selectedRange.from, to: props.selectedRange.to };
    }
    const overridden = internalLive();
    if (props.live === false) {
      if (overridden?.kind === "absolute") return overridden;
      const n = now();
      return { kind: "absolute", from: n - presetDur, to: n };
    }
    if (overridden?.kind === "relative" && !presets().some((p) => p.key === props.value && p.duration === presetDur)) {
      return overridden;
    }
    return { kind: "relative", duration: presetDur };
  };

  const resumeDuration = () => {
    if (props.resumeDuration && positive(props.resumeDuration)) return props.resumeDuration;
    if (lastRelative() && positive(lastRelative()!)) return lastRelative()!;
    if (typeof props.value === "string") return parsePresetDuration(props.value);
    return props.value.kind === "relative" ? props.value.duration : presets()[0]?.duration ?? 30 * DAY_MS;
  };

  const isLive = () => {
    if (typeof props.value !== "string") return props.value.kind === "relative";
    if (props.live !== undefined) return props.live;
    return liveValue().kind === "relative";
  };

  const resolvedRange = (): TimeRange => {
    const val = liveValue();
    const n = now();
    return val.kind === "relative" ? { from: n - val.duration, to: n } : { from: val.from, to: val.to };
  };

  const resolvable = () => validRange(resolvedRange());

  const formats = (): Formats => {
    const z = zone();
    const language = props.locale;
    const sameDay = (a: number, b: number) =>
      wallString(a, z, "second").slice(0, 10) === wallString(b, z, "second").slice(0, 10);
    return {
      zone: z,
      language,
      text,
      sameDay,
      time: (instant, withDate) =>
        dateFormat(language, {
          timeZone: z,
          hour: "2-digit",
          minute: "2-digit",
          second: "2-digit",
          ...(withDate ? { month: "short", day: "numeric" } : {}),
        }).format(instant),
      full: (instant) =>
        dateFormat(language, {
          timeZone: z,
          year: "numeric",
          month: "short",
          day: "numeric",
          hour: "numeric",
          minute: "2-digit",
          second: "2-digit",
          timeZoneName: "longOffset",
        }).format(instant),
      hint: (instant) =>
        dateFormat(language, {
          timeZone: z,
          month: "short",
          day: "numeric",
          hour: "numeric",
          minute: "2-digit",
          second: "2-digit",
          timeZoneName: "short",
        }).format(instant),
      axis: (instant, withDate) =>
        dateFormat(language, {
          timeZone: z,
          hour: "numeric",
          minute: "2-digit",
          ...(withDate ? { month: "short", day: "numeric" } : {}),
        }).format(instant),
    };
  };

  const shortRange = (range: TimeRange) => {
    const fmts = formats();
    if (!validRange(range)) return text.unavailable;
    const crosses = !fmts.sameDay(range.from, range.to);
    return text.range(fmts.time(range.from, crosses), fmts.time(range.to, crosses), zoneName(range.from, fmts.zone, fmts.language));
  };

  const triggerText = () => {
    if (props.customLabel) return props.customLabel;
    const val = liveValue();
    if (val.kind === "relative") {
      const match = presets().find((p) => p.duration === val.duration);
      return match?.label ?? durationText(val.duration, text.relative);
    }
    return shortRange(resolvedRange());
  };

  const triggerTooltip = () => {
    if (!resolvable()) return text.unavailable;
    const r = resolvedRange();
    const fmts = formats();
    const crosses = !fmts.sameDay(r.from, r.to);
    const span = `${fmts.time(r.from, crosses)} – ${fmts.time(r.to, crosses)}`;
    const keeps = positive(maxDuration()) ? ` ${text.keeps(durationText(maxDuration(), text.duration))}` : "";
    return `${span} (${zoneName(r.to, fmts.zone, fmts.language)}).${keeps}`;
  };

  const cleanDraft = () => {
    draft.set(null);
    fieldError.set(null);
  };

  const commit = (next: LiveTimeRange) => {
    cleanDraft();
    internalLive.set(next);
    if (next.kind === "relative") {
      lastRelative.set(next.duration);
      props.onLiveChange?.(true);
      const matched = presets().find((p) => p.duration === next.duration);
      if (matched) props.onChange?.(matched.key);
    } else {
      props.onLiveChange?.(false);
    }
    props.onValueChange?.(next);
  };

  const pause = () => {
    if (resolvable()) commit({ kind: "absolute", ...resolvedRange() });
  };
  const resume = () => commit({ kind: "relative", duration: resumeDuration() });
  const toggleLive = () => (isLive() ? pause() : resume());

  const shownFields = (): [string, string] => {
    const val = liveValue();
    const z = zone();
    if (val.kind === "relative") {
      return positive(val.duration) ? [relativeRangeText(val.duration), "now"] : ["", ""];
    }
    return [absoluteRangeText(ceilSecond(val.from), z), absoluteRangeText(floorSecond(val.to), z)];
  };

  const activeDraft = () => {
    const d = draft();
    return d && d.zone === zone() ? d : null;
  };

  const fromInput = () => activeDraft()?.from ?? shownFields()[0];
  const toInput = () => activeDraft()?.to ?? shownFields()[1];
  const isDirty = () => {
    const [sf, st] = shownFields();
    return fromInput() !== sf || toInput() !== st;
  };

  const updateField = (field: "from" | "to", value: string) => {
    draft.set({ ...(activeDraft() ?? { zone: zone() }), zone: zone(), [field]: value });
    fieldError.set(null);
  };

  const applyFields = () => {
    const z = zone();
    const n = now();
    const max = maxDuration();
    const val = liveValue();
    const [sf, st] = shownFields();
    const fVal = fromInput();
    const tVal = toInput();
    const readEnd = (field: "from" | "to", input: string): RangeText | null => {
      if (val.kind === "absolute" && input === (field === "from" ? sf : st)) {
        return { kind: "absolute", at: val[field] };
      }
      return parseRangeText(input, z, n);
    };
    const start = readEnd("from", fVal);
    const end = readEnd("to", tVal);
    if (!start) {
      fieldError.set({ field: "from", message: text.invalidStart });
      return;
    }
    if (!end) {
      fieldError.set({ field: "to", message: text.invalidEnd });
      return;
    }
    if (start.kind === "relative" && end.kind === "relative" && end.offset === 0) {
      if (start.offset <= 0) {
        fieldError.set({ field: "from", message: text.order });
        return;
      }
      if (start.offset > max) {
        fieldError.set({ field: "from", message: text.retention });
        return;
      }
      commit({ kind: "relative", duration: start.offset });
      return;
    }
    const range = { from: resolveRangeText(start, n), to: resolveRangeText(end, n) };
    if (!(range.from < range.to)) {
      fieldError.set({ field: "from", message: text.order });
      return;
    }
    if (!(range.from >= n - max)) {
      fieldError.set({ field: "from", message: text.retention });
      return;
    }
    if (!(range.to <= n)) {
      fieldError.set({ field: "to", message: text.future });
      return;
    }
    commit({ kind: "absolute", ...range });
  };

  const fieldHint = (input: string) => {
    const z = zone();
    const n = now();
    const fmts = formats();
    const parsed = parseRangeText(input, z, n);
    if (!parsed) return text.fieldHint;
    const at = resolveRangeText(parsed, n);
    return validInstant(at) ? text.resolvedHint(fmts.hint(at), parsed.kind === "relative") : text.fieldHint;
  };

  const dayOf = (instant: number) => wallString(instant, zone(), "second").slice(0, 10);

  const pickCalendarDay = (field: "from" | "to", input: string, picked: string) => {
    const z = zone();
    const n = now();
    const parsed = parseRangeText(input, z, n);
    const at = parsed ? resolveRangeText(parsed, n) : n;
    const timePart = wallString(validInstant(at) ? at : n, z, "second").slice(11);
    updateField(field, `${picked} ${timePart}`);
  };

  const showPauseButton = () => Boolean(props.onLiveChange || props.onValueChange || typeof props.value !== "string");
  const shownPresets = () => presets().filter((p) => p.duration <= maxDuration());
  const widePopover = () => windowSize().width >= 600;
  const popoverWidth = () => Math.min(620, Math.max(280, windowSize().width - 32));

  return (
    <View
      role="group"
      accessibilityLabel={props.label ?? "Time range"}
      class={`flex-row items-center rounded-(--radius) border border-border bg-card overflow-hidden ${props.class ?? ""}`.trim()}
    >
      {showPauseButton() ? (
        <BaseButton
          disabled={props.disabled || (isLive() && !resolvable())}
          tooltip={
            <BaseTooltip
              placement="top"
              delay={350}
              class="px-2 py-1 rounded-(--radius-sm) border border-border bg-popover shadow-sm"
            >
              <Text class="text-xs text-popover-foreground">{() => (isLive() ? text.pause : text.resume)}</Text>
            </BaseTooltip>
          }
          accessibilityLabel={isLive() ? text.pause : text.resume}
          onPress={toggleLive}
          class="h-9 w-9 items-center justify-center border-r border-border hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-40"
        >
          {() => <Icon name={isLive() ? "pause" : "play"} size={14} tone="foreground" />}
        </BaseButton>
      ) : null}

      <Popover
        open={open()}
        onOpenChange={(next) => {
          open.set(next);
          view.set("main");
          cleanDraft();
        }}
        placement="bottom"
        align="end"
        offset={6}
        popupClass="p-4 rounded-(--radius-lg) shadow-lg"
        trigger={
          <View
            tooltip={
              <BaseTooltip
                placement="top"
                delay={350}
                class="px-2.5 py-1.5 rounded-(--radius-sm) border border-border bg-popover shadow-sm"
              >
                <Text class="text-xs text-popover-foreground">{() => triggerTooltip()}</Text>
              </BaseTooltip>
            }
            class="h-9 px-3 flex-row items-center gap-2 hover:bg-muted"
          >
            {() => <Icon name={isLive() ? "radio" : "pause"} size={14} tone="foreground" />}
            <Text class="text-sm font-medium text-foreground whitespace-nowrap">{() => triggerText()}</Text>
            <Icon name="chevron-down" size={14} tone="muted" />
          </View>
        }
      >
        <View style={{ width: popoverWidth() }}>
          {() => {
            if (view() === "zone") {
              return (
                <TimeZoneView
                  zone={zone}
                  text={text}
                  onBack={() => view.set("main")}
                  onChoose={(nextZone) => {
                    chosenZone.set(nextZone);
                    cleanDraft();
                    props.onTimeZoneChange?.(nextZone);
                    view.set("main");
                  }}
                />
              );
            }

            const fieldZone = () => {
              const n = now();
              return zoneName(validInstant(n) ? n : Date.now(), zone(), props.locale);
            };
            const retentionDays = () => {
              const n = now();
              const max = maxDuration();
              return validInstant(n) && positive(max) && validInstant(n - max)
                ? { min: dayOf(n - max), max: dayOf(n) }
                : null;
            };
            const showCalendar = () => {
              const d = retentionDays();
              return Boolean(d && d.min !== d.max);
            };

            return (
              <View class={widePopover() ? "flex-row gap-5" : "gap-4"}>
                <View class={widePopover() ? "flex-1 min-w-0 pr-5 border-r border-border gap-3.5" : "gap-3.5"}>
                  <View class="flex-row items-center justify-between gap-2">
                    <View class="flex-row items-center gap-1.5">
                      <Icon name={isLive() ? "radio" : "pause"} size={14} tone="foreground" />
                      <Text class="text-[13px] font-semibold text-foreground">
                        {() => (isLive() ? text.live : text.paused)}
                      </Text>
                    </View>
                    <Button
                      size="sm"
                      variant="default"
                      icon={isLive() ? "pause" : "play"}
                      label={isLive() ? text.pause : text.backToLive}
                      disabled={isLive() && !resolvable()}
                      onPress={toggleLive}
                    />
                  </View>

                  <RangeTimeline
                    range={() => (resolvable() ? resolvedRange() : null)}
                    now={now}
                    maxDuration={maxDuration}
                    live={isLive}
                    formats={formats}
                    onCommit={commit}
                  />

                  <View class="h-px bg-border" />

                  <View class="gap-3">
                    {(["from", "to"] as const).map((field) => {
                      const valFn = field === "from" ? fromInput : toInput;
                      const err = () => (fieldError()?.field === field ? fieldError()!.message : null);
                      const resolvedDay = () => {
                        const n = now();
                        const parsed = parseRangeText(valFn(), zone(), n);
                        const at = parsed ? resolveRangeText(parsed, n) : NaN;
                        return validInstant(at) ? dayOf(at) : retentionDays()?.max ?? dayOf(n);
                      };
                      return (
                        <View class="gap-1.5">
                          <Text class="text-[13px] font-medium text-foreground">{() => text[field](fieldZone())}</Text>
                          <View
                            class={`h-9 rounded-(--radius) border bg-card flex-row items-center ${
                              err() ? "border-danger" : "border-input"
                            }`}
                          >
                            <BaseInput
                              value={valFn()}
                              accessibilityLabel={text[field](fieldZone())}
                              onChange={(e) => updateField(field, e.value)}
                              onSubmit={applyFields}
                              class="flex-1 h-full px-3 text-sm text-foreground bg-transparent"
                            />
                            {() =>
                              showCalendar() && retentionDays() ? (
                                <RangeCalendar
                                  day={resolvedDay}
                                  min={() => retentionDays()!.min}
                                  max={() => retentionDays()!.max}
                                  locale={props.locale}
                                  label={field === "from" ? text.chooseStartDate : text.chooseEndDate}
                                  text={text}
                                  onPick={(picked) => pickCalendarDay(field, valFn(), picked)}
                                />
                              ) : null
                            }
                          </View>
                          <Text class="text-xs text-muted-foreground">{() => fieldHint(valFn())}</Text>
                          {() => (err() ? <Text class="text-xs text-danger">{err()!}</Text> : null)}
                        </View>
                      );
                    })}

                    {() =>
                      isDirty() ? (
                        <View class="flex-row items-center justify-end gap-2 pt-0.5">
                          <Button label={text.reset} variant="ghost" size="sm" onPress={cleanDraft} />
                          <Button label={text.apply} variant="primary" size="sm" onPress={applyFields} />
                        </View>
                      ) : null
                    }
                  </View>

                  <View class="h-px bg-border" />

                  <BaseButton
                    accessibilityLabel={text.timeZoneButton(zone())}
                    onPress={() => view.set("zone")}
                    class="min-h-9 px-2 py-1.5 rounded-md flex-row items-center gap-2 hover:bg-muted"
                  >
                    <Icon name="globe" size={14} tone="muted" />
                    <Text class="text-[13px] font-medium text-foreground flex-1">
                      {() => text.timeZoneButton(zone())}
                    </Text>
                  </BaseButton>
                </View>

                <View class={widePopover() ? "w-[188px] shrink-0 gap-1" : "gap-1 pt-2 border-t border-border"}>
                  {() =>
                    shownPresets().map((preset) => {
                      const selected = () => {
                        const v = liveValue();
                        return v.kind === "relative" && v.duration === preset.duration;
                      };
                      return (
                        <BaseButton
                          role="option"
                          selected={selected()}
                          accessibilityLabel={preset.label}
                          onPress={() => {
                            commit({ kind: "relative", duration: preset.duration });
                            open.set(false);
                          }}
                          class="min-h-10 px-3 py-2 rounded-md flex-row items-center justify-between gap-2 hover:bg-muted"
                        >
                          <Text class="text-sm text-popover-foreground">{preset.label}</Text>
                          {() => (selected() ? <Icon name="check" size={14} tone="muted" /> : null)}
                        </BaseButton>
                      );
                    })
                  }
                </View>
              </View>
            );
          }}
        </View>
      </Popover>

      {props.onRefresh ? (
        <BaseButton
          accessibilityLabel="Refresh"
          onPress={props.onRefresh}
          class="h-9 px-3 flex-row items-center gap-1.5 border-l border-border hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring"
        >
          <Icon name="refresh-cw" size={14} tone="foreground" />
          <Text class="text-sm font-medium text-foreground whitespace-nowrap">Refresh</Text>
        </BaseButton>
      ) : null}
    </View>
  );
}
