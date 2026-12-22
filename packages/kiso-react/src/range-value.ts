export type RangeBounds = { min: number; max: number; step: number };

const decimals = (n: number) => (String(n).split(".")[1] ?? "").length;

export function clampRangeValue(value: number, { min, max, step }: RangeBounds) {
  if (value <= min) return min;
  if (value >= max) return max;
  const snapped = min + Math.round((value - min) / step) * step;
  const precision = Math.max(decimals(step), decimals(min), decimals(max));
  return Math.min(max, Math.max(min, Number(snapped.toFixed(precision))));
}

export function rangeKeyValue(key: string, value: number, bounds: RangeBounds, orientation: "slider" | "spinbutton" = "slider") {
  const page = Math.max(bounds.step, Math.round((bounds.max - bounds.min) / 10 / bounds.step) * bounds.step);
  const up = orientation === "slider" ? ["ArrowRight", "ArrowUp"] : ["ArrowUp"];
  const down = orientation === "slider" ? ["ArrowLeft", "ArrowDown"] : ["ArrowDown"];
  if (up.includes(key)) return clampRangeValue(value + bounds.step, bounds);
  if (down.includes(key)) return clampRangeValue(value - bounds.step, bounds);
  if (key === "PageUp") return clampRangeValue(value + page, bounds);
  if (key === "PageDown") return clampRangeValue(value - page, bounds);
  if (key === "Home") return bounds.min;
  if (key === "End") return bounds.max;
  return null;
}

export function rangeValueText(value: number, unit?: string) {
  return unit ? `${value}${unit}` : String(value);
}
