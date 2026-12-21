import { Text, View } from "nsh";
import { Icon, type KisoIconName, type KisoIconTone } from "../icons";

export type BadgeTone = "neutral" | "accent" | "success" | "warning" | "danger" | "info";

const BADGE_SURFACE: Record<BadgeTone, string> = {
  neutral: "border-border bg-elevated-surface",
  accent: "border-border-strong bg-accent-surface",
  success: "border-success-border bg-success-surface",
  warning: "border-warning-border bg-warning-surface",
  danger: "border-danger-border bg-danger-surface",
  info: "border-info-border bg-info-surface",
};

const BADGE_TEXT: Record<BadgeTone, string> = {
  neutral: "text-foreground",
  accent: "text-accent-ink",
  success: "text-success",
  warning: "text-warning",
  danger: "text-danger",
  info: "text-info",
};

const BADGE_ICON: Record<BadgeTone, KisoIconTone> = {
  neutral: "foreground",
  accent: "accent",
  success: "success",
  warning: "warning",
  danger: "danger",
  info: "info",
};

const DOT_BG: Record<BadgeTone, string> = {
  neutral: "bg-muted-foreground",
  accent: "bg-primary",
  success: "bg-success",
  warning: "bg-warning",
  danger: "bg-danger",
  info: "bg-info",
};

export interface DotProps {
  tone?: BadgeTone;
  size?: number;
  pulse?: boolean;
  class?: string;
}

/** Decorative status dot placed beside readable text. */
export function Dot(props: DotProps) {
  const size = props.size ?? 6;
  const tone = props.tone ?? "neutral";
  return (
    <View
      class={`rounded-full shrink-0 ${DOT_BG[tone]} ${props.pulse ? "animate-pulse" : ""} ${props.class ?? ""}`.trim()}
      style={{ width: size, height: size }}
    />
  );
}

export interface BadgeProps {
  tone?: BadgeTone;
  icon?: KisoIconName;
  accessibilityLabel?: string;
  testID?: string;
  children: string;
  class?: string;
}

/** Compact non-interactive status or metadata label. */
export function Badge(props: BadgeProps) {
  const tone = () => props.tone ?? "neutral";
  return (
    <View
      testID={props.testID}
      accessibilityLabel={props.accessibilityLabel ?? props.children}
      class={`h-5 px-1.5 flex-row items-center gap-1 rounded-(--radius-sm) border shrink-0 ${BADGE_SURFACE[tone()]} ${props.class ?? ""}`.trim()}
    >
      {props.icon ? <Icon name={props.icon} size={12} tone={BADGE_ICON[tone()]} /> : null}
      <Text class={`text-xs font-medium whitespace-nowrap ${BADGE_TEXT[tone()]}`}>{props.children}</Text>
    </View>
  );
}

export type StatusTone = "success" | "warning" | "danger" | "info" | "neutral";

export interface StatusBadgeProps {
  tone?: StatusTone;
  pulse?: boolean;
  accessibilityLabel?: string;
  testID?: string;
  children: string;
  class?: string;
}

/**
 * Record-state badge pairing a colored status dot with a readable label
 * (aligned with Kiso's `StatusBadge` contract and `kiso-core`).
 */
export function StatusBadge(props: StatusBadgeProps) {
  const tone = () => props.tone ?? "success";
  return (
    <View
      testID={props.testID}
      accessibilityLabel={props.accessibilityLabel ?? props.children}
      class={`h-5 px-1.5 flex-row items-center gap-1.5 rounded-(--radius-sm) border shrink-0 ${BADGE_SURFACE[tone()]} ${props.class ?? ""}`.trim()}
    >
      <Dot tone={tone()} pulse={props.pulse} />
      <Text class={`text-xs font-medium whitespace-nowrap ${BADGE_TEXT[tone()]}`}>{props.children}</Text>
    </View>
  );
}
