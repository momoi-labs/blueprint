import { Text, View, type JSX, type ViewRef } from "nsh";
import { Button as BaseButton } from "nsh/base";
import { Icon, type KisoIconName, type KisoIconTone } from "../icons";
import { isMobileRuntime } from "../platform";

export type ButtonVariant = "default" | "primary" | "secondary" | "ghost" | "danger";
export type ButtonSize = "xs" | "sm" | "md";

const VARIANT_BOX: Record<ButtonVariant, string> = {
  default: "border border-border bg-card hover:bg-muted active:bg-secondary",
  primary: "border border-primary bg-primary hover:bg-primary-hover active:opacity-90",
  secondary: "border border-border bg-secondary hover:bg-secondary-hover",
  ghost: "border border-transparent bg-transparent hover:bg-muted active:bg-secondary",
  danger: "border border-danger-solid bg-danger-solid hover:opacity-90 active:opacity-85",
};

const VARIANT_TEXT: Record<ButtonVariant, string> = {
  default: "text-foreground",
  primary: "text-primary-foreground",
  secondary: "text-secondary-foreground",
  ghost: "text-foreground",
  danger: "text-danger-solid-foreground",
};

const VARIANT_ICON_TONE: Record<ButtonVariant, KisoIconTone> = {
  default: "foreground",
  primary: "primary-foreground",
  secondary: "foreground",
  ghost: "foreground",
  danger: "danger-solid-foreground",
};

const SIZE_BOX: Record<ButtonSize, string> = {
  xs: "h-6 px-1.5 gap-1 rounded-(--radius-sm)",
  sm: "h-8 px-2.5 gap-1.5 rounded-(--radius)",
  md: "h-9 px-3.5 gap-2 rounded-(--radius)",
};

const SIZE_TEXT: Record<ButtonSize, string> = {
  xs: "text-sm",
  sm: "text-[13px]",
  md: "text-base",
};

const SIZE_ICON: Record<ButtonSize, number> = {
  xs: 14,
  sm: 15,
  md: 16,
};

export interface ButtonProps {
  /** Visible text label (also used as accessible name unless `accessibilityLabel` is set). */
  label?: string;
  children?: JSX.Element | string;
  icon?: KisoIconName | (string & {});
  trailingIcon?: KisoIconName | (string & {});
  variant?: ButtonVariant;
  size?: ButtonSize;
  selected?: boolean;
  disabled?: boolean;
  busy?: boolean;
  expanded?: boolean | null;
  hasPopup?: boolean;
  accessibilityLabel?: string;
  accessibilityHint?: string;
  testID?: string;
  onPress?: () => void;
  class?: string;
  ref?: (node: ViewRef) => void;
}

/**
 * Kiso action button built on `nsh/base` `Button` with native focus-visible
 * rings, keyboard activation, accessible state, and mobile hit-slop.
 */
export function Button(props: ButtonProps) {
  const variant = () => props.variant ?? "default";
  const size = () => props.size ?? "sm";
  const iconTone = (): KisoIconTone => (props.selected && variant() !== "primary" ? "accent" : VARIANT_ICON_TONE[variant()]);

  return (
    <BaseButton
      ref={props.ref}
      testID={props.testID}
      disabled={props.disabled}
      selected={props.selected}
      busy={props.busy}
      expanded={props.expanded}
      hasPopup={props.hasPopup}
      accessibilityLabel={props.accessibilityLabel ?? props.label}
      accessibilityHint={props.accessibilityHint}
      hitSlop={isMobileRuntime() && size() === "xs" ? 6 : undefined}
      onPress={props.onPress}
      class={`flex-row items-center justify-center shrink-0 focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-40 ${SIZE_BOX[size()]} ${VARIANT_BOX[variant()]} ${props.selected ? "bg-selected border-border-strong" : ""} ${props.class ?? ""}`.trim()}
    >
      {props.icon ? <Icon name={props.icon} size={SIZE_ICON[size()]} tone={iconTone()} /> : null}
      {props.children !== undefined ? (
        typeof props.children === "string" ? (
          <Text class={`font-medium ${SIZE_TEXT[size()]} ${VARIANT_TEXT[variant()]}`}>{props.children}</Text>
        ) : (
          props.children
        )
      ) : props.label ? (
        <Text class={`font-medium ${SIZE_TEXT[size()]} ${VARIANT_TEXT[variant()]}`}>{props.label}</Text>
      ) : null}
      {props.trailingIcon ? <Icon name={props.trailingIcon} size={SIZE_ICON[size()]} tone={iconTone()} /> : null}
    </BaseButton>
  );
}

export interface IconButtonProps {
  /** Required accessible name for icon-only actions (per Kiso `IconButton` contract). */
  accessibilityLabel: string;
  icon: KisoIconName | (string & {});
  variant?: ButtonVariant;
  size?: ButtonSize;
  selected?: boolean;
  disabled?: boolean;
  busy?: boolean;
  expanded?: boolean | null;
  hasPopup?: boolean;
  testID?: string;
  onPress?: () => void;
  class?: string;
  ref?: (node: ViewRef) => void;
}

const ICON_BTN_BOX: Record<ButtonSize, string> = {
  xs: "w-6 h-6 rounded-(--radius-sm)",
  sm: "w-8 h-8 rounded-(--radius)",
  md: "w-9 h-9 rounded-(--radius)",
};

/** Compact icon-only button requiring an explicit `accessibilityLabel`. */
export function IconButton(props: IconButtonProps) {
  const variant = () => props.variant ?? "ghost";
  const size = () => props.size ?? "sm";
  const iconTone = (): KisoIconTone => (props.selected && variant() !== "primary" ? "accent" : VARIANT_ICON_TONE[variant()]);

  return (
    <BaseButton
      ref={props.ref}
      testID={props.testID}
      disabled={props.disabled}
      selected={props.selected}
      busy={props.busy}
      expanded={props.expanded}
      hasPopup={props.hasPopup}
      accessibilityLabel={props.accessibilityLabel}
      hitSlop={isMobileRuntime() ? 6 : undefined}
      onPress={props.onPress}
      class={`items-center justify-center shrink-0 focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-40 ${ICON_BTN_BOX[size()]} ${VARIANT_BOX[variant()]} ${props.selected ? "bg-selected border-border-strong" : ""} ${props.class ?? ""}`.trim()}
    >
      <View class="items-center justify-center">
        <Icon name={props.icon} size={SIZE_ICON[size()]} tone={iconTone()} />
      </View>
    </BaseButton>
  );
}
