import { cleanup, keymap, signal, Text, View, type GestureResponderEvent, type ViewRef } from "nsh";
import { Button as BaseButton } from "nsh/base";
import { Icon } from "../icons";
import { isMobileRuntime } from "../platform";
import { kisoAppearance } from "./appearance";

export interface RangeBounds {
  min: number;
  max: number;
  step: number;
}

export function clampRangeValue(value: number, bounds: RangeBounds): number {
  const snapped = bounds.min + Math.round((value - bounds.min) / bounds.step) * bounds.step;
  const decimals = (String(bounds.step).split(".")[1] ?? "").length;
  return Math.min(bounds.max, Math.max(bounds.min, Number(snapped.toFixed(decimals))));
}

export function rangeKeyValue(key: string, value: number, bounds: RangeBounds, kind: "slider" | "spinbutton" = "slider"): number | null {
  const page = Math.max(bounds.step, Math.round((bounds.max - bounds.min) / 10 / bounds.step) * bounds.step);
  const up = kind === "slider" ? key === "ArrowRight" || key === "ArrowUp" : key === "ArrowUp";
  const down = kind === "slider" ? key === "ArrowLeft" || key === "ArrowDown" : key === "ArrowDown";
  if (up) return clampRangeValue(value + bounds.step, bounds);
  if (down) return clampRangeValue(value - bounds.step, bounds);
  if (key === "PageUp") return clampRangeValue(value + page, bounds);
  if (key === "PageDown") return clampRangeValue(value - page, bounds);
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
  const width = signal(0);
  let control: ViewRef | undefined;
  const bounds = (): RangeBounds => ({ min: props.min ?? 0, max: props.max ?? 100, step: props.step ?? 1 });
  const current = () => clampRangeValue(props.value, bounds());
  const pct = () => {
    const b = bounds();
    return b.max > b.min ? ((current() - b.min) / (b.max - b.min)) * 100 : 0;
  };
  const text = () => rangeValueText(current(), props.unit);
  const commit = (next: number) => {
    if (next !== current()) props.onChange(next);
  };
  const fromX = (x: number) => {
    const w = width();
    if (w <= 0) return;
    const b = bounds();
    commit(clampRangeValue(b.min + (x / w) * (b.max - b.min), b));
  };
  let unbindKeys: (() => void) | undefined;
  const keyHandler = (key: string) => () => {
    if (props.disabled) return;
    const next = rangeKeyValue(key, current(), bounds(), "slider");
    if (next != null) commit(next);
  };
  const releaseKeys = () => {
    unbindKeys?.();
    unbindKeys = undefined;
  };
  const takeKeys = () => {
    releaseKeys();
    unbindKeys = keymap.bind(
      {
        arrowleft: keyHandler("ArrowLeft"),
        arrowright: keyHandler("ArrowRight"),
        arrowup: keyHandler("ArrowUp"),
        arrowdown: keyHandler("ArrowDown"),
      },
      { forFocus: true, repeat: true },
    );
  };
  cleanup(releaseKeys);
  const pill = () => kisoAppearance().visualStyle === "aresta";
  const squared = () => {
    const app = kisoAppearance();
    return !pill() && app.frameScope === "all" && (app.corners === "square" || app.corners === "pixel");
  };
  return (
    <View class={`gap-1 min-w-0 ${props.disabled ? "opacity-40" : ""} ${props.class ?? ""}`.trim()}>
      {props.label || props.showValue ? (
        <View class="flex-row items-center justify-between gap-2">
          {props.label ? <Text class="text-[13px] text-foreground">{props.label}</Text> : <View />}
          {props.showValue ? <Text class="text-[13px] text-foreground tabular-nums">{text()}</Text> : null}
        </View>
      ) : null}
      <View
        ref={(n) => (control = n ?? undefined)}
        testID={props.testID}
        role="adjustable"
        focusable={!props.disabled}
        accessibilityLabel={props.accessibilityLabel ?? props.label}
        accessibilityValue={{ min: bounds().min, max: bounds().max, now: current(), text: text() }}
        accessibilityState={{ disabled: Boolean(props.disabled) }}
        hitSlop={isMobileRuntime() ? 8 : undefined}
        class={`h-5 min-w-24 justify-center relative rounded-(--radius-sm) focus-visible:ring-2 focus-visible:ring-ring ${props.disabled ? "" : "cursor-pointer"}`.trim()}
        onLayout={(e) => {
          const w = e.bounds.size.width;
          if (w > 0 && Math.abs(w - width()) > 0.5) width.set(w);
        }}
        onStartShouldSetResponder={() => !props.disabled}
        onMoveShouldSetResponder={() => !props.disabled}
        onResponderTerminationRequest={() => false}
        onResponderGrant={(e: GestureResponderEvent) => {
          control?.focus();
          fromX(e.locationX);
        }}
        onResponderMove={(e: GestureResponderEvent) => fromX(e.locationX)}
        onFocus={takeKeys}
        onBlur={releaseKeys}
        onKeyDown={(e) => {
          if (props.disabled) return;
          const next = rangeKeyValue(e.key, current(), bounds(), "slider");
          if (next != null) commit(next);
        }}
      >
        <View class={`w-full h-1 ${squared() ? "rounded-none" : "rounded-full"} bg-secondary overflow-hidden`}>
          <View class={`h-full ${props.disabled ? "bg-muted-foreground" : "bg-primary"}`} style={{ width: `${pct()}%` }} />
        </View>
        <View
          class={`absolute h-3.5 ${pill() ? "w-[22px] rounded-full" : `w-3.5 ${squared() ? "rounded-none" : "rounded-full"}`} bg-elevated-surface border border-border-strong shadow-sm`}
          style={{ left: Math.max(0, (pct() / 100) * width() - (pill() ? 11 : 7)) }}
        />
      </View>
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
  return (
    <View
      class={`h-6 flex-row items-stretch self-start rounded-(--radius-sm) border border-border bg-surface overflow-hidden ${props.disabled ? "opacity-40" : ""} ${props.class ?? ""}`.trim()}
    >
      <View
        testID={props.testID}
        role="spinbutton"
        focusable={!props.disabled}
        accessibilityLabel={props.accessibilityLabel}
        accessibilityValue={{ min: props.min, max: props.max, now: current(), text: text() }}
        accessibilityState={{ disabled: Boolean(props.disabled) }}
        class="min-w-11 px-2 flex-row items-center justify-end focus-visible:ring-2 focus-visible:ring-ring"
        onKeyDown={(e) => {
          if (props.disabled) return;
          const next = rangeKeyValue(e.key, current(), bounds(), "spinbutton");
          if (next != null) commit(next);
        }}
      >
        <Text class="text-[13px] text-foreground tabular-nums">{text()}</Text>
      </View>
      <View class="w-px bg-border" />
      <View class="w-[18px] bg-muted">
        <BaseButton
          testID={props.testID ? `${props.testID}-increment` : undefined}
          accessibilityLabel={props.incrementLabel ?? "Increase"}
          disabled={atMax()}
          focusable={false}
          onPress={() => commit(clampRangeValue(current() + bounds().step, bounds()))}
          class="flex-1 items-center justify-center hover:bg-secondary disabled:opacity-40"
        >
          <Icon name="chevron-up" size={10} tone="muted" />
        </BaseButton>
        <BaseButton
          testID={props.testID ? `${props.testID}-decrement` : undefined}
          accessibilityLabel={props.decrementLabel ?? "Decrease"}
          disabled={atMin()}
          focusable={false}
          onPress={() => commit(clampRangeValue(current() - bounds().step, bounds()))}
          class="flex-1 items-center justify-center hover:bg-secondary disabled:opacity-40"
        >
          <Icon name="chevron-down" size={10} tone="muted" />
        </BaseButton>
      </View>
    </View>
  );
}
