import { cleanup, keymap, signal, Text, View, type ViewRef } from "nsh";
import { Button as BaseButton, Slider as BaseSlider, type SliderRef } from "nsh/base";
import { Icon } from "../icons";
import { isMobileRuntime } from "../platform";
import { kisoAppearance } from "./appearance";

export interface RangeBounds {
  min: number;
  max: number;
  step: number;
}

const decimals = (n: number) => (String(n).split(".")[1] ?? "").length;

const precisionOf = (bounds: RangeBounds) => Math.max(decimals(bounds.step), decimals(bounds.min), decimals(bounds.max));

export function clampRangeValue(value: number, bounds: RangeBounds): number {
  if (value <= bounds.min) return bounds.min;
  if (value >= bounds.max) return bounds.max;
  const snapped = bounds.min + Math.round((value - bounds.min) / bounds.step) * bounds.step;
  return Math.min(bounds.max, Math.max(bounds.min, Number(snapped.toFixed(precisionOf(bounds)))));
}

export function stepRangeValue(value: number, delta: number, bounds: RangeBounds): number {
  const current = clampRangeValue(value, bounds);
  if (delta === 0) return current;
  const count = Math.max(1, Math.round(Math.abs(delta) / bounds.step));
  const offset = (current - bounds.min) / bounds.step;
  const nearest = Math.round(offset);
  const onGrid = Math.abs(offset - nearest) < 1e-9;
  const index = delta > 0
    ? (onGrid ? nearest : Math.ceil(offset) - 1) + count
    : (onGrid ? nearest : Math.floor(offset) + 1) - count;
  const next = bounds.min + index * bounds.step;
  if (next <= bounds.min) return bounds.min;
  if (next >= bounds.max) return bounds.max;
  return Number(next.toFixed(precisionOf(bounds)));
}

const SPINBUTTON_KEYS = ["ArrowUp", "ArrowDown", "PageUp", "PageDown", "Home", "End"];

function focusKeys(keys: string[], onKey: (key: string) => void) {
  let unbind: (() => void) | undefined;
  const release = () => {
    unbind?.();
    unbind = undefined;
  };
  const take = () => {
    release();
    unbind = keymap.bind(
      Object.fromEntries(keys.map((key) => [key.toLowerCase(), () => onKey(key)])),
      { forFocus: true, repeat: true },
    );
  };
  cleanup(release);
  return { take, release };
}

export function rangeKeyValue(key: string, value: number, bounds: RangeBounds, kind: "slider" | "spinbutton" = "slider"): number | null {
  const page = Math.max(bounds.step, Math.round((bounds.max - bounds.min) / 10 / bounds.step) * bounds.step);
  const up = kind === "slider" ? key === "ArrowRight" || key === "ArrowUp" : key === "ArrowUp";
  const down = kind === "slider" ? key === "ArrowLeft" || key === "ArrowDown" : key === "ArrowDown";
  if (up) return stepRangeValue(value, bounds.step, bounds);
  if (down) return stepRangeValue(value, -bounds.step, bounds);
  if (key === "PageUp") return stepRangeValue(value, page, bounds);
  if (key === "PageDown") return stepRangeValue(value, -page, bounds);
  if (key === "Home") return bounds.min;
  if (key === "End") return bounds.max;
  return null;
}

export function rangeValueText(value: number, unit?: string): string {
  return unit ? `${value}${unit}` : String(value);
}

export interface SliderProps {
  value: number;
  min?: number;
  max?: number;
  step?: number;
  unit?: string;
  showValue?: boolean;
  disabled?: boolean;
  label?: string;
  accessibilityLabel?: string;
  testID?: string;
  onChange: (value: number) => void;
  class?: string;
}

export function Slider(props: SliderProps) {
  const bounds = (): RangeBounds => ({ min: props.min ?? 0, max: props.max ?? 100, step: props.step ?? 1 });
  const current = () => clampRangeValue(props.value, bounds());
  const text = () => rangeValueText(current(), props.unit);
  const commit = (next: number) => {
    if (next !== current()) props.onChange(next);
  };
  const pill = () => kisoAppearance().visualStyle === "aresta";
  const coarse = isMobileRuntime();
  const squared = () => {
    const app = kisoAppearance();
    return !pill() && app.frameScope === "all" && (app.corners === "square" || app.corners === "pixel");
  };
  const round = () => (squared() ? "rounded-none" : "rounded-full");
  let sliderRef: SliderRef | undefined;
  const describedBy = signal<ViewRef | null>(null);
  const describe = (node: ViewRef) => describedBy.set(node);
  const takeFocus = () => {
    if (!props.disabled) sliderRef?.focus();
  };
  return (
    <View class={`gap-1 min-w-0 ${props.disabled ? "opacity-40" : ""} ${props.class ?? ""}`.trim()}>
      {props.label || props.showValue ? (
        <View class="flex-row items-center justify-between gap-2">
          {props.label ? <Text class="text-[13px] text-foreground">{props.label}</Text> : <View />}
          {props.showValue ? (
            <View ref={props.unit ? describe : undefined}>
              <Text class="text-[13px] text-foreground tabular-nums">{text()}</Text>
            </View>
          ) : null}
        </View>
      ) : null}
      {props.unit && !props.showValue ? (
        <View ref={describe} class="absolute w-px h-px overflow-hidden opacity-0">
          <Text>{text()}</Text>
        </View>
      ) : null}
      <BaseSlider
        ref={(r) => (sliderRef = r ?? undefined)}
        testID={props.testID}
        value={current()}
        min={bounds().min}
        max={bounds().max}
        step={bounds().step}
        disabled={props.disabled}
        accessibilityLabel={props.accessibilityLabel ?? props.label}
        accessibilityDescribedBy={props.unit ? describedBy() : null}
        class="min-w-24"
        trackClass={`${coarse ? "h-11" : "h-5"} ${pill() ? "px-[11px]" : "px-[7px]"} justify-center ${props.disabled ? "" : "cursor-pointer"}`.trim()}
        indicatorClass={`w-full h-1 ${round()} bg-secondary`}
        rangeClass={`${round()} ${props.disabled ? "bg-muted-foreground" : "bg-primary"}`}
        thumbClass={`h-3.5 ${pill() ? "w-[22px] rounded-full bg-primary-foreground" : `w-3.5 ${round()} bg-elevated-surface`} border border-border-strong shadow-sm focus-visible:ring-2 focus-visible:ring-ring`}
        onChange={({ value }) => {
          if (typeof value === "number") commit(clampRangeValue(value, bounds()));
          takeFocus();
        }}
        onChangeEnd={takeFocus}
      />
    </View>
  );
}

export interface StepperProps {
  value: number;
  min: number;
  max: number;
  step?: number;
  unit?: string;
  disabled?: boolean;
  accessibilityLabel?: string;
  incrementLabel?: string;
  decrementLabel?: string;
  testID?: string;
  onChange: (value: number) => void;
  class?: string;
}

export function Stepper(props: StepperProps) {
  const bounds = (): RangeBounds => ({ min: props.min, max: props.max, step: props.step ?? 1 });
  const current = () => clampRangeValue(props.value, bounds());
  const text = () => rangeValueText(current(), props.unit);
  const commit = (next: number) => {
    if (next !== current()) props.onChange(next);
  };
  const atMax = () => Boolean(props.disabled) || current() >= props.max;
  const atMin = () => Boolean(props.disabled) || current() <= props.min;
  const keys = focusKeys(SPINBUTTON_KEYS, (key) => {
    if (props.disabled) return;
    const next = rangeKeyValue(key, current(), bounds(), "spinbutton");
    if (next != null) commit(next);
  });
  const coarse = isMobileRuntime();
  const button = (up: boolean) => (
    <BaseButton
      testID={props.testID ? `${props.testID}-${up ? "increment" : "decrement"}` : undefined}
      accessibilityLabel={up ? (props.incrementLabel ?? "Increase") : (props.decrementLabel ?? "Decrease")}
      disabled={up ? atMax() : atMin()}
      focusable={false}
      onPress={() => commit(stepRangeValue(current(), (up ? 1 : -1) * bounds().step, bounds()))}
      class={`${coarse ? "w-11 bg-muted" : "flex-1"} items-center justify-center hover:bg-secondary disabled:opacity-40`}
    >
      <Icon name={coarse ? (up ? "plus" : "minus") : up ? "chevron-up" : "chevron-down"} size={coarse ? 14 : 10} tone="muted" />
    </BaseButton>
  );
  const value = (
    <View
      testID={props.testID}
      role="spinbutton"
      focusable={!props.disabled}
      accessibilityLabel={props.accessibilityLabel}
      accessibilityValue={{ min: props.min, max: props.max, now: current(), text: text() }}
      accessibilityState={{ disabled: Boolean(props.disabled) }}
      class={`min-w-11 px-2 flex-row items-center ${coarse ? "justify-center" : "justify-end"} focus-visible:ring-2 focus-visible:ring-ring`}
      onFocus={keys.take}
      onBlur={keys.release}
    >
      <Text class="text-[13px] text-foreground tabular-nums">{text()}</Text>
    </View>
  );
  const frame = `${coarse ? "h-[46px]" : "h-6"} flex-row items-stretch self-start rounded-(--radius-sm) border border-border bg-surface overflow-hidden ${props.disabled ? "opacity-40" : ""} ${props.class ?? ""}`.trim();
  if (coarse) {
    return (
      <View class={frame}>
        {button(false)}
        <View class="w-px bg-border" />
        {value}
        <View class="w-px bg-border" />
        {button(true)}
      </View>
    );
  }
  return (
    <View class={frame}>
      {value}
      <View class="w-px bg-border" />
      <View class="w-[18px] bg-muted">
        {button(true)}
        {button(false)}
      </View>
    </View>
  );
}
