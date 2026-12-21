import { Animated, Canvas, cleanup, createAnimatedValue, Easing, reduceMotion, signal, Text, token, View } from "nsh";
import { Toast as BaseToast, ToastStack } from "nsh/base";
import { safeAreaClass } from "../platform";
import { LoudMark, type LoudSeverity } from "./appearance";
import { Button } from "./button";

export type ToastTone = "neutral" | "success" | "warning" | "danger" | "error" | "info";
export type ToastAppearance = "default" | "loud";

export interface ToastActionSpec {
  label: string;
  onPress: () => void;
}

export interface ToastItem {
  id: string;
  title: string;
  description?: string;
  tone?: ToastTone;
  appearance?: ToastAppearance;
  pulse?: boolean;
  action?: ToastActionSpec;
  dismissLabel?: string;
  durationMs?: number;
}

interface TimerRecord {
  timer: ReturnType<typeof setTimeout> | null;
  remainingMs: number;
  startedAt: number;
}

const DEFAULT_TOAST_DURATION_MS = 6000;

const LOUD_SURFACE: Record<ToastTone, string> = {
  neutral: "bg-info-solid border-info-solid",
  info: "bg-info-solid border-info-solid",
  success: "bg-success-solid border-success-solid",
  warning: "bg-warning-solid border-warning-solid",
  danger: "bg-danger-solid border-danger-solid",
  error: "bg-danger-solid border-danger-solid",
};

const LOUD_TEXT: Record<ToastTone, string> = {
  neutral: "text-info-solid-foreground",
  info: "text-info-solid-foreground",
  success: "text-success-solid-foreground",
  warning: "text-warning-solid-foreground",
  danger: "text-danger-solid-foreground",
  error: "text-danger-solid-foreground",
};

function loudSeverity(tone: ToastTone): LoudSeverity {
  if (tone === "danger" || tone === "error") return "error";
  if (tone === "warning") return "warning";
  if (tone === "success") return "success";
  return "info";
}

function isUrgentTone(tone: ToastTone): boolean {
  return tone === "danger" || tone === "error";
}

export function createToastController(defaultDurationMs = DEFAULT_TOAST_DURATION_MS) {
  const items = signal<ToastItem[]>([]);
  const timers = new Map<string, TimerRecord>();
  let paused = false;
  let seq = 0;

  const clearTimer = (id: string) => {
    const rec = timers.get(id);
    if (rec?.timer) clearTimeout(rec.timer);
    timers.delete(id);
  };

  const dismiss = (id: string) => {
    clearTimer(id);
    const next = items().filter((item) => item.id !== id);
    items.set(next);
    if (next.length === 0) paused = false;
  };

  const schedule = (id: string, durationMs: number) => {
    if (!Number.isFinite(durationMs) || durationMs <= 0) return;
    const rec: TimerRecord = {
      timer: null,
      remainingMs: durationMs,
      startedAt: Date.now(),
    };
    if (!paused) {
      rec.timer = setTimeout(() => dismiss(id), durationMs);
    }
    timers.set(id, rec);
  };

  const setPaused = (next: boolean) => {
    if (paused === next) return;
    paused = next;
    const now = Date.now();
    for (const [id, rec] of timers.entries()) {
      if (paused) {
        if (rec.timer) {
          clearTimeout(rec.timer);
          rec.timer = null;
          rec.remainingMs = Math.max(0, rec.remainingMs - (now - rec.startedAt));
        }
      } else if (!rec.timer) {
        rec.startedAt = now;
        rec.timer = setTimeout(() => dismiss(id), Math.max(50, rec.remainingMs));
      }
    }
  };

  const show = (input: string | Omit<ToastItem, "id">): string => {
    const id = `kiso-toast-${++seq}`;
    const raw: Omit<ToastItem, "id"> = typeof input === "string" ? { title: input } : input;
    const tone = raw.tone ?? "neutral";
    const appearance = raw.appearance ?? "default";
    const resolvedDuration =
      raw.durationMs !== undefined
        ? raw.durationMs
        : appearance === "loud" && isUrgentTone(tone)
          ? 0
          : defaultDurationMs;
    const entry: ToastItem = {
      ...raw,
      id,
      tone,
      appearance,
      durationMs: resolvedDuration,
    };
    items.set([...items(), entry]);
    schedule(id, resolvedDuration);
    return id;
  };

  const clear = () => {
    for (const rec of timers.values()) {
      if (rec.timer) clearTimeout(rec.timer);
    }
    timers.clear();
    paused = false;
    items.set([]);
  };

  return { items, show, dismiss, clear, setPaused };
}

export type ToastController = ReturnType<typeof createToastController>;

export interface ToastProps {
  title: string;
  description?: string;
  tone?: ToastTone;
  appearance?: ToastAppearance;
  pulse?: boolean;
  action?: ToastActionSpec;
  dismissLabel?: string;
  onDismiss?: () => void;
  class?: string;
}

export function Toast(props: ToastProps) {
  const tone = () => props.tone ?? "neutral";
  const loud = () => props.appearance === "loud";
  const urgent = () => isUrgentTone(tone());
  const hasTape = () => loud() && (urgent() || tone() === "warning");

  if (loud()) {
    const tapeShift = createAnimatedValue(0);
    if (hasTape() && !reduceMotion()) {
      const loop = Animated.loop(
        Animated.timing(tapeShift, { toValue: 12, duration: 1600, easing: Easing.linear }),
        { resetBeforeIteration: true },
      );
      loop.start();
      cleanup(() => loop.stop());
    }

    return (
      <BaseToast
        role={urgent() ? "alert" : "status"}
        accessibilityLabel={props.description ? `${props.title}. ${props.description}` : props.title}
        swipeDirection="right"
        onDismissRequest={props.onDismiss}
        class={`w-full rounded-(--radius-lg) border overflow-hidden shadow-lg transition-all duration-200 ${LOUD_SURFACE[tone()]} ${props.class ?? ""}`.trim()}
        startingClass="opacity-0 translate-y-3"
        endingClass="opacity-0 translate-x-6"
      >
        {hasTape() ? (
          <View class="relative w-full h-1.5 overflow-hidden">
            <View
              style={
                !reduceMotion()
                  ? { position: "absolute", left: -12, right: -12, top: 0, bottom: 0, transform: [{ translateX: tapeShift }] }
                  : { position: "absolute", left: 0, right: 0, top: 0, bottom: 0 }
              }
            >
              <Canvas
                class="w-full h-1.5"
                draw={(cx, { width, height }) => {
                  cx.fillStyle = token("tape");
                  for (let x = -height - 12; x < width + height + 24; x += 12) {
                    cx.beginPath();
                    cx.moveTo(x, height);
                    cx.lineTo(x + 6, height);
                    cx.lineTo(x + 6 + height, 0);
                    cx.lineTo(x + height, 0);
                    cx.closePath();
                    cx.fill();
                  }
                }}
              />
            </View>
          </View>
        ) : null}
        <View class="p-4 flex-row items-start gap-3">
          <View class="pt-0.5 shrink-0">
            <LoudMark variant={loudSeverity(tone())} size={20} pulse={props.pulse} />
          </View>
          <View class="flex-1 min-w-0 gap-1">
            <Text class={`text-sm font-semibold ${LOUD_TEXT[tone()]}`}>{props.title}</Text>
            {props.description ? <Text class={`text-sm opacity-90 ${LOUD_TEXT[tone()]}`}>{props.description}</Text> : null}
            {props.action ? (
              <View class="pt-1 flex-row">
                <Button
                  label={props.action.label}
                  size="xs"
                  variant="ghost"
                  class={`border border-border ${LOUD_TEXT[tone()]}`}
                  onPress={() => {
                    props.action?.onPress();
                    props.onDismiss?.();
                  }}
                />
              </View>
            ) : null}
          </View>
          {props.onDismiss ? (
            <Button
              label={props.dismissLabel ?? "Dismiss"}
              size="xs"
              variant="ghost"
              class={`shrink-0 ${LOUD_TEXT[tone()]}`}
              onPress={props.onDismiss}
            />
          ) : null}
        </View>
      </BaseToast>
    );
  }

  return (
    <BaseToast
      role={urgent() ? "alert" : "status"}
      accessibilityLabel={props.description ? `${props.title}. ${props.description}` : props.title}
      swipeDirection="right"
      onDismissRequest={props.onDismiss}
      class={`w-full p-4 rounded-(--radius-lg) border border-border bg-popover shadow-lg flex-row items-start gap-3 transition-all duration-200 ${props.class ?? ""}`.trim()}
      startingClass="opacity-0 translate-y-3"
      endingClass="opacity-0 translate-x-6"
    >
      <View class="flex-1 min-w-0 gap-1">
        <Text class="text-sm font-medium text-popover-foreground">{props.title}</Text>
        {props.description ? <Text class="text-sm text-muted-foreground">{props.description}</Text> : null}
        {props.action ? (
          <View class="pt-1 flex-row">
            <Button
              label={props.action.label}
              size="xs"
              variant="default"
              onPress={() => {
                props.action?.onPress();
                props.onDismiss?.();
              }}
            />
          </View>
        ) : null}
      </View>
      {props.onDismiss ? (
        <Button
          label={props.dismissLabel ?? "Dismiss"}
          size="xs"
          variant="ghost"
          class="shrink-0"
          onPress={props.onDismiss}
        />
      ) : null}
    </BaseToast>
  );
}

export interface ToasterProps {
  controller: ToastController;
  class?: string;
}

export function Toaster(props: ToasterProps) {
  return (
    <>
      {() =>
        props.controller.items().length > 0 ? (
          <View
            class={`w-[340px] max-w-[92%] ${safeAreaClass(["bottom", "right"])} ${props.class ?? ""}`.trim()}
            style={{ position: "absolute", right: 16, bottom: 16, zIndex: 60 }}
          >
            <ToastStack
              placement="bottomRight"
              closeOnEscape
              onExpandedChange={(e) => props.controller.setPaused(e.expanded)}
              onCancel={() => {
                const list = props.controller.items();
                if (list.length > 0) props.controller.dismiss(list[list.length - 1].id);
              }}
              class="w-full"
            >
              {() =>
                props.controller.items().map((item) => (
                  <Toast
                    title={item.title}
                    description={item.description}
                    tone={item.tone}
                    appearance={item.appearance}
                    pulse={item.pulse}
                    action={item.action}
                    dismissLabel={item.dismissLabel}
                    onDismiss={() => props.controller.dismiss(item.id)}
                  />
                ))
              }
            </ToastStack>
          </View>
        ) : null
      }
    </>
  );
}
