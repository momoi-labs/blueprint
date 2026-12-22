export type RangeBounds = { min: number; max: number; step: number };

const decimals = (n: number) => (String(n).split(".")[1] ?? "").length;

const precisionOf = ({ min, max, step }: RangeBounds) => Math.max(decimals(step), decimals(min), decimals(max));

export function clampRangeValue(value: number, { min, max, step }: RangeBounds) {
  if (value <= min) return min;
  if (value >= max) return max;
  const snapped = min + Math.round((value - min) / step) * step;
  return Math.min(max, Math.max(min, Number(snapped.toFixed(precisionOf({ min, max, step })))));
}

export function stepRangeValue(value: number, delta: number, bounds: RangeBounds) {
  const { min, max, step } = bounds;
  const current = clampRangeValue(value, bounds);
  if (delta === 0) return current;
  const count = Math.max(1, Math.round(Math.abs(delta) / step));
  const offset = (current - min) / step;
  const nearest = Math.round(offset);
  const onGrid = Math.abs(offset - nearest) < 1e-9;
  const index = delta > 0
    ? (onGrid ? nearest : Math.ceil(offset) - 1) + count
    : (onGrid ? nearest : Math.floor(offset) + 1) - count;
  const next = min + index * step;
  if (next <= min) return min;
  if (next >= max) return max;
  return Number(next.toFixed(precisionOf(bounds)));
}

export function rangeKeyValue(key: string, value: number, bounds: RangeBounds, orientation: "slider" | "spinbutton" = "slider") {
  const page = Math.max(bounds.step, Math.round((bounds.max - bounds.min) / 10 / bounds.step) * bounds.step);
  const up = orientation === "slider" ? ["ArrowRight", "ArrowUp"] : ["ArrowUp"];
  const down = orientation === "slider" ? ["ArrowLeft", "ArrowDown"] : ["ArrowDown"];
  if (up.includes(key)) return stepRangeValue(value, bounds.step, bounds);
  if (down.includes(key)) return stepRangeValue(value, -bounds.step, bounds);
  if (key === "PageUp") return stepRangeValue(value, page, bounds);
  if (key === "PageDown") return stepRangeValue(value, -page, bounds);
  if (key === "Home") return bounds.min;
  if (key === "End") return bounds.max;
  return null;
}

export function rangeValueText(value: number, unit?: string) {
  return unit ? `${value}${unit}` : String(value);
}
