"use client";

import { useRef, type HTMLAttributes, type KeyboardEvent, type MouseEvent } from "react";
import { clsx as cn } from "clsx";
import { clampRangeValue, rangeKeyValue, rangeValueText, stepRangeValue } from "./range-value.js";

export type StepperProps = Omit<HTMLAttributes<HTMLDivElement>, "onChange" | "defaultValue"> & {
  value: number;
  min: number;
  max: number;
  step?: number;
  unit?: string;
  disabled?: boolean;
  accessibilityLabel?: string;
  incrementLabel?: string;
  decrementLabel?: string;
  onValueChange?: (value: number) => void;
};

function Chevron({ up }: { up: boolean }) {
  return <svg viewBox="0 0 10 6" width="8" height="5" aria-hidden="true" focusable="false">
    <path d={up ? "M1 5l4-4 4 4" : "M1 1l4 4 4-4"} fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
  </svg>;
}

export function Stepper({ value, min, max, step = 1, unit, disabled = false, accessibilityLabel,
  incrementLabel = "Increase", decrementLabel = "Decrease", onValueChange, className, ...props }: StepperProps) {
  const bounds = { min, max, step };
  const current = clampRangeValue(value, bounds);
  const text = rangeValueText(current, unit);
  const spin = useRef<HTMLDivElement>(null);
  const commit = (next: number) => { if (next !== current) onValueChange?.(next); };
  const keepFocus = (e: MouseEvent<HTMLButtonElement>) => e.preventDefault();
  const press = (delta: number) => {
    spin.current?.focus();
    commit(stepRangeValue(current, delta, bounds));
  };
  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (disabled) return;
    const next = rangeKeyValue(e.key, current, bounds, "spinbutton");
    if (next == null) return;
    e.preventDefault();
    commit(next);
  };
  return <div {...props} data-slot="stepper" data-disabled={disabled || undefined} className={cn("kiso-stepper", className)}>
    <div ref={spin} role="spinbutton" tabIndex={disabled ? -1 : 0} className="kiso-stepper-value"
      aria-label={accessibilityLabel} aria-valuemin={min} aria-valuemax={max} aria-valuenow={current}
      aria-valuetext={text} aria-disabled={disabled || undefined} onKeyDown={onKeyDown}>{text}</div>
    <span className="kiso-stepper-divider" aria-hidden="true" />
    <div className="kiso-stepper-buttons">
      <button type="button" tabIndex={-1} className="kiso-stepper-button" aria-label={incrementLabel}
        disabled={disabled || current >= max} onMouseDown={keepFocus} onClick={() => press(step)}><Chevron up /></button>
      <button type="button" tabIndex={-1} className="kiso-stepper-button" aria-label={decrementLabel}
        disabled={disabled || current <= min} onMouseDown={keepFocus} onClick={() => press(-step)}><Chevron up={false} /></button>
    </div>
  </div>;
}
