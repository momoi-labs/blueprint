import { Animated, Canvas, cleanup, createAnimatedValue, Easing, reduceMotion, signal, Text, token, View, type JSX } from "nsh";
import { Icon, type KisoIconName, type KisoIconTone } from "../icons";
import { LoudMark, type LoudSeverity } from "./appearance";
import { IconButton } from "./button";

export type AlertTone = "info" | "success" | "warning" | "danger" | "accent" | "neutral";

const ALERT_BOX: Record<AlertTone, string> = {
  info: "border-info-border bg-info-surface",
  success: "border-success-border bg-success-surface",
  warning: "border-warning-border bg-warning-surface",
  danger: "border-danger-border bg-danger-surface",
  accent: "border-border bg-accent-surface",
  neutral: "border-border bg-card",
};

const ALERT_TITLE: Record<AlertTone, string> = {
  info: "text-info",
  success: "text-success",
  warning: "text-warning",
  danger: "text-danger",
  accent: "text-accent-ink",
  neutral: "text-foreground",
};

const ALERT_ICON: Record<AlertTone, { name: KisoIconName; tone: KisoIconTone }> = {
  info: { name: "info", tone: "info" },
  success: { name: "circle-check", tone: "success" },
  warning: { name: "triangle-alert", tone: "warning" },
  danger: { name: "circle-x", tone: "danger" },
  accent: { name: "megaphone", tone: "primary" },
  neutral: { name: "info", tone: "muted" },
};

export interface AlertProps {
  tone?: AlertTone;
  /** `"subtle"` (default tinted surface) or `"loud"` (solid status fill with `LoudMark` & hazard tape). */
  variant?: "subtle" | "loud";
  /** Renders diagonal tape stripe along the top edge in `variant="loud"`. */
  tape?: boolean;
  /** Animates the hazard tape scroll in `variant="loud"` (respects `reduceMotion()`). */
  animated?: boolean;
  /** Gently pulses the `LoudMark` emblem in `variant="loud"` (respects `reduceMotion()`). */
  pulse?: boolean;
  title?: string;
  description?: string;
  icon?: KisoIconName;
  dismissible?: boolean;
  onDismiss?: () => void;
  actions?: JSX.Element;
  children?: JSX.Element;
  accessibilityLabel?: string;
  testID?: string;
  class?: string;
}

const LOUD_SURFACE: Record<AlertTone, string> = {
  info: "bg-info-solid border-info-solid",
  success: "bg-success-solid border-success-solid",
  warning: "bg-warning-solid border-warning-solid",
  danger: "bg-danger-solid border-danger-solid",
  accent: "bg-primary border-primary",
  neutral: "bg-foreground border-foreground",
};

const LOUD_TEXT: Record<AlertTone, string> = {
  info: "text-info-solid-foreground",
  success: "text-success-solid-foreground",
  warning: "text-warning-solid-foreground",
  danger: "text-danger-solid-foreground",
  accent: "text-primary-foreground",
  neutral: "text-background",
};

function loudSeverity(tone: AlertTone): LoudSeverity {
  if (tone === "danger") return "error";
  if (tone === "warning") return "warning";
  if (tone === "success") return "success";
  return "info";
}

/** Persistent in-page status alert with Kiso semantic subtle and loud variants. */
export function Alert(props: AlertProps) {
  const tone = () => props.tone ?? "info";
  const loud = () => props.variant === "loud";
  const defaultIcon = () => ALERT_ICON[tone()];

  if (loud()) {
    const tapeShift = createAnimatedValue(0);
    if (props.tape && props.animated && !reduceMotion()) {
      const loop = Animated.loop(
        Animated.timing(tapeShift, { toValue: 12, duration: 1600, easing: Easing.linear }),
        { resetBeforeIteration: true },
      );
      loop.start();
      cleanup(() => loop.stop());
    }
    return (
      <View
        testID={props.testID}
        role={tone() === "danger" || tone() === "warning" ? "alert" : "status"}
        accessibilityLabel={props.accessibilityLabel ?? props.title}
        class={`rounded-(--radius-surface) border overflow-hidden ${LOUD_SURFACE[tone()]} ${props.class ?? ""}`.trim()}
      >
        {props.tape ? (
          <View class="relative w-full h-1.5 overflow-hidden">
            <View
              style={
                props.animated && !reduceMotion()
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
        <View class="p-3 flex-row items-start gap-2.5">
          <View class="pt-0.5 shrink-0">
            <LoudMark variant={loudSeverity(tone())} size={18} pulse={props.pulse} />
          </View>
          <View class="flex-1 min-w-0 gap-1">
            {props.title ? <Text class={`text-base font-semibold ${LOUD_TEXT[tone()]}`}>{props.title}</Text> : null}
            {props.description ? <Text class={`text-sm opacity-90 ${LOUD_TEXT[tone()]}`}>{props.description}</Text> : null}
            {props.children}
            {props.actions ? <View class="flex-row items-center gap-2 pt-1">{props.actions}</View> : null}
          </View>
          {props.dismissible && props.onDismiss ? (
            <IconButton accessibilityLabel="Dismiss" icon="x" size="xs" variant="ghost" onPress={props.onDismiss} />
          ) : null}
        </View>
      </View>
    );
  }

  return (
    <View
      testID={props.testID}
      role={tone() === "danger" || tone() === "warning" ? "alert" : "status"}
      accessibilityLabel={props.accessibilityLabel ?? props.title}
      class={`p-3 rounded-(--radius) border flex-row items-start gap-2.5 ${ALERT_BOX[tone()]} ${props.class ?? ""}`.trim()}
    >
      <View class="pt-0.5 shrink-0">
        <Icon name={props.icon ?? defaultIcon().name} size={16} tone={defaultIcon().tone} />
      </View>
      <View class="flex-1 min-w-0 gap-1">
        {props.title ? <Text class={`text-base font-semibold ${ALERT_TITLE[tone()]}`}>{props.title}</Text> : null}
        {props.description ? <Text class="text-sm text-foreground">{props.description}</Text> : null}
        {props.children}
        {props.actions ? <View class="flex-row items-center gap-2 pt-1">{props.actions}</View> : null}
      </View>
      {props.dismissible && props.onDismiss ? (
        <IconButton accessibilityLabel="Dismiss" icon="x" size="xs" variant="ghost" onPress={props.onDismiss} />
      ) : null}
    </View>
  );
}

export interface NoticeBarProps {
  tone?: AlertTone;
  icon?: KisoIconName;
  message: string;
  compact?: boolean;
  defaultCompact?: boolean;
  onCompactChange?: (compact: boolean) => void;
  collapsible?: boolean;
  expandLabel?: string;
  collapseLabel?: string;
  accessibilityLabel?: string;
  testID?: string;
  class?: string;
}

function RichNoticeText(props: { text: string }) {
  const tokens = props.text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g).filter(Boolean);
  return (
    <Text class="text-base text-foreground">
      {tokens.map((tok) => {
        if (tok.startsWith("**") && tok.endsWith("**")) {
          return <Text class="font-semibold text-foreground">{tok.slice(2, -2)}</Text>;
        }
        if (tok.startsWith("`") && tok.endsWith("`")) {
          return (
            <Text class="bg-muted font-mono text-sm text-foreground">{`\u00A0${tok.slice(1, -1)}\u00A0`}</Text>
          );
        }
        return tok;
      })}
    </Text>
  );
}

/**
 * Full-width top announcement bar with optional compact/expand toggle and
 * lightweight inline bold/code formatting (as validated in Keiko Labs).
 */
export function NoticeBar(props: NoticeBarProps) {
  const internalCompact = signal(props.defaultCompact ?? false);
  const isCompact = () => (props.compact !== undefined ? props.compact : internalCompact());
  const toggle = () => {
    const next = !isCompact();
    internalCompact.set(next);
    props.onCompactChange?.(next);
  };
  const tone = () => props.tone ?? "accent";
  const defaultIcon = () => ALERT_ICON[tone()];

  return (
    <View
      testID={props.testID}
      role="status"
      accessibilityLabel={props.accessibilityLabel ?? "Notice"}
      class={`flex-row gap-2 px-4 border-b border-border ${isCompact() ? "items-center py-1" : "items-start py-2"} ${ALERT_BOX[tone()]} ${props.class ?? ""}`.trim()}
    >
      <View class="pt-0.5 shrink-0">
        <Icon name={props.icon ?? defaultIcon().name} size={16} tone={defaultIcon().tone} />
      </View>
      <View class="flex-1 min-w-0">
        {isCompact() ? (
          <Text class="text-sm text-foreground truncate">{props.message.replace(/[*`]/g, "")}</Text>
        ) : (
          <RichNoticeText text={props.message} />
        )}
      </View>
      {props.collapsible !== false ? (
        <IconButton
          accessibilityLabel={isCompact() ? (props.expandLabel ?? "Expand notice") : (props.collapseLabel ?? "Collapse notice")}
          icon={isCompact() ? "chevron-down" : "chevron-up"}
          variant="ghost"
          size="xs"
          onPress={toggle}
        />
      ) : null}
    </View>
  );
}
