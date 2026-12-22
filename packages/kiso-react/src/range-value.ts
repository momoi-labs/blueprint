export type RangeBounds = { min: number; max: number; step: number };

export function clampRangeValue(value: number, { min, max, step }: RangeBounds) {
  const snapped = min + Math.round((value - min) / step) * step;
  const decimals = (String(step).split(".")[1] ?? "").length;
  return Math.min(max, Math.max(min, Number(snapped.toFixed(decimals))));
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
