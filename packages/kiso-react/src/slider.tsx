"use client";

import { useId, useRef, type CSSProperties, type HTMLAttributes, type KeyboardEvent, type PointerEvent } from "react";
import { clsx as cn } from "clsx";
import { clampRangeValue, rangeKeyValue, rangeValueText } from "./range-value.js";

export { clampRangeValue, rangeKeyValue, rangeValueText, stepRangeValue } from "./range-value.js";

export type SliderProps = Omit<HTMLAttributes<HTMLDivElement>, "onChange" | "defaultValue"> & {
  value: number;
  min?: number;
  max?: number;
  step?: number;
  unit?: string;
  showValue?: boolean;
  disabled?: boolean;
  label?: string;
  accessibilityLabel?: string;
  onValueChange?: (value: number) => void;
};

export function Slider({ value, min = 0, max = 100, step = 1, unit, showValue = false, disabled = false, label,
  accessibilityLabel, onValueChange, className, ...props }: SliderProps) {
  const id = useId();
  const track = useRef<HTMLDivElement>(null);
  const thumb = useRef<HTMLSpanElement>(null);
  const bounds = { min, max, step };
  const current = clampRangeValue(value, bounds);
  const pct = max > min ? ((current - min) / (max - min)) * 100 : 0;
  const text = rangeValueText(current, unit);
  const commit = (next: number) => { if (next !== current) onValueChange?.(next); };
  const fromPointer = (clientX: number) => {
    const rect = track.current?.getBoundingClientRect();
    if (!rect || rect.width <= 0) return;
    const thumbW = thumb.current?.getBoundingClientRect().width ?? 0;
    const x = clientX - rect.left;
    const ratio = rect.width > thumbW ? (x - thumbW / 2) / (rect.width - thumbW) : x / rect.width;
    commit(ratio <= 1e-9 ? min : ratio >= 1 - 1e-9 ? max : clampRangeValue(min + ratio * (max - min), bounds));
  };
  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (disabled || e.button !== 0) return;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    e.currentTarget.focus();
    fromPointer(e.clientX);
  };
  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (disabled || !e.currentTarget.hasPointerCapture?.(e.pointerId)) return;
    fromPointer(e.clientX);
  };
  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (disabled) return;
    const next = rangeKeyValue(e.key, current, bounds, "slider");
    if (next == null) return;
    e.preventDefault();
    commit(next);
  };
  return <div {...props} data-slot="slider" data-disabled={disabled || undefined} className={cn("kiso-slider", className)}>
    {(label || showValue) && <div className="kiso-slider-head">
      {label && <span id={`${id}-label`} className="kiso-slider-label">{label}</span>}
      {showValue && <span className="kiso-slider-value" aria-hidden="true">{text}</span>}
    </div>}
    <div ref={track} role="slider" tabIndex={disabled ? -1 : 0} className="kiso-slider-control"
      aria-label={accessibilityLabel}
      aria-labelledby={!accessibilityLabel && label ? `${id}-label` : undefined}
      aria-valuemin={min} aria-valuemax={max} aria-valuenow={current} aria-valuetext={text}
      aria-orientation="horizontal" aria-disabled={disabled || undefined}
      onPointerDown={onPointerDown} onPointerMove={onPointerMove} onKeyDown={onKeyDown}
      style={{ "--kiso-slider-pct": `${pct}%`, "--kiso-slider-ratio": pct / 100 } as CSSProperties}>
      <span className="kiso-slider-track" aria-hidden="true"><span className="kiso-slider-fill" /></span>
      <span ref={thumb} className="kiso-slider-thumb" aria-hidden="true" />
    </div>
  </div>;
}
