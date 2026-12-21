import { createMotion, reduceMotion, signal, Text, View, type JSX, type ViewRef } from "nsh";
import {
  Dialog as BaseDialog,
  Menu as BaseMenu,
  MenuItem as BaseMenuItem,
  MenuSeparator as BaseMenuSeparator,
  Popover as BasePopover,
  Select as BaseSelect,
  Sheet as BaseSheet,
  Tooltip as BaseTooltip,
  type SelectItem,
} from "nsh/base";
import { Icon, type KisoIconName } from "../icons";
import { safeAreaClass } from "../platform";
import { IconButton } from "./button";

export type OverlayPlacement = "top" | "bottom" | "left" | "right";
export type OverlayAlign = "start" | "center" | "end";

export interface PopoverProps {
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  placement?: OverlayPlacement;
  align?: OverlayAlign;
  offset?: number;
  anchor?: ViewRef | null;
  trigger?: JSX.Element;
  children?: JSX.Element;
  popupClass?: string;
  class?: string;
}

/** Anchored popover backed by `nsh/base` `Popover`. */
export function Popover(props: PopoverProps) {
  return (
    <BasePopover
      open={props.open}
      defaultOpen={props.defaultOpen}
      placement={props.placement ?? "bottom"}
      align={props.align ?? "start"}
      offset={props.offset ?? 4}
      anchor={props.anchor}
      trigger={props.trigger}
      onOpenChange={props.onOpenChange ? (e) => props.onOpenChange?.(e.open) : undefined}
      popupClass={`bg-popover border border-border rounded-(--radius) p-2 shadow-md transition-all duration-150 ${props.popupClass ?? ""}`.trim()}
      popupStartingClass="opacity-0 scale-95"
      popupEndingClass="opacity-0 scale-95"
      class={props.class}
    >
      {props.children}
    </BasePopover>
  );
}

export interface DropdownMenuProps {
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  placement?: OverlayPlacement;
  align?: OverlayAlign;
  offset?: number;
  trigger?: JSX.Element;
  children?: JSX.Element;
  popupClass?: string;
}

/** Contextual menu adapting automatically between desktop popup and mobile sheet via `nsh/base` `Menu`. */
export function DropdownMenu(props: DropdownMenuProps) {
  return (
    <BaseMenu
      open={props.open}
      defaultOpen={props.defaultOpen}
      placement={props.placement ?? "bottom"}
      align={props.align ?? "end"}
      offset={props.offset ?? 4}
      trigger={props.trigger}
      onOpenChange={props.onOpenChange ? (e) => props.onOpenChange?.(e.open) : undefined}
      popupClass={`min-w-[180px] p-1 bg-popover border border-border rounded-(--radius) shadow-md transition-all duration-150 ${props.popupClass ?? ""}`.trim()}
      popupStartingClass="opacity-0 scale-95"
      popupEndingClass="opacity-0 scale-95"
      backdropClass="bg-overlay"
    >
      {props.children}
    </BaseMenu>
  );
}

export interface DropdownMenuItemProps {
  label: string;
  icon?: KisoIconName;
  destructive?: boolean;
  disabled?: boolean;
  checked?: boolean | null;
  onSelect?: () => void;
  class?: string;
}

export function DropdownMenuItem(props: DropdownMenuItemProps) {
  return (
    <BaseMenuItem
      disabled={props.disabled}
      destructive={props.destructive}
      checked={props.checked}
      accessibilityLabel={props.label}
      onSelect={props.onSelect}
      class={`h-8 px-2 rounded-sm flex-row items-center gap-2 hover:bg-muted focus:bg-muted disabled:opacity-40 ${props.class ?? ""}`.trim()}
    >
      {props.icon ? (
        <Icon name={props.icon} size={15} tone={props.destructive ? "danger" : "muted"} />
      ) : null}
      <Text class={`text-[13px] flex-1 ${props.destructive ? "text-danger font-medium" : "text-popover-foreground"}`}>
        {props.label}
      </Text>
    </BaseMenuItem>
  );
}

export function DropdownMenuSeparator() {
  return <BaseMenuSeparator class="h-px bg-border my-1" />;
}

export interface SelectOption {
  value: string;
  label: string;
  disabled?: boolean;
  group?: string;
}

export interface SelectProps {
  options: readonly SelectOption[];
  value?: string | null;
  defaultValue?: string | null;
  placeholder?: string;
  searchable?: boolean;
  searchPlaceholder?: string;
  disabled?: boolean;
  accessibilityLabel?: string;
  testID?: string;
  onChange?: (value: string | null) => void;
  class?: string;
  popupClass?: string;
}

/** Single-value select built on `nsh/base` `Select` (popup on desktop/web, sheet on mobile). */
export function Select(props: SelectProps) {
  const internalValue = signal<string | null>(props.defaultValue ?? null);
  const currentValue = () => (props.value !== undefined ? props.value : internalValue());
  const selectedLabel = () => props.options.find((opt) => opt.value === currentValue())?.label ?? null;

  const items = (): SelectItem[] =>
    props.options.map((opt) => ({
      value: opt.value,
      title: opt.label,
      disabled: opt.disabled,
      group: opt.group,
    }));

  return (
    <BaseSelect
      testID={props.testID}
      items={items()}
      value={props.value}
      defaultValue={props.defaultValue}
      placeholder={props.placeholder ?? "Select…"}
      searchable={props.searchable}
      searchPlaceholder={props.searchPlaceholder}
      disabled={props.disabled}
      accessibilityLabel={props.accessibilityLabel}
      onChange={(e) => {
        internalValue.set(e.value);
        props.onChange?.(e.value);
      }}
      trigger={
        <View
          class={`h-9 px-3 flex-row items-center justify-between gap-2 rounded-(--radius) border border-input bg-card hover:border-border-strong focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-40 ${props.class ?? ""}`.trim()}
        >
          <Text class={`text-sm flex-1 truncate ${selectedLabel() ? "text-foreground" : "text-subtle-foreground"}`}>
            {() => selectedLabel() ?? props.placeholder ?? "Select…"}
          </Text>
          <Icon name="chevron-down" size={14} tone="muted" />
        </View>
      }
      popupClass={`bg-popover border border-border rounded-(--radius) p-1 shadow-md transition-all duration-150 ${props.popupClass ?? ""}`.trim()}
      popupStartingClass="opacity-0 scale-95"
      popupEndingClass="opacity-0 scale-95"
      backdropClass="bg-overlay"
      itemClass="h-8 px-2 rounded-sm text-[13px] text-popover-foreground hover:bg-muted selected:bg-selected"
      searchClass="h-8 px-2 mb-1 rounded-sm border border-input bg-card text-sm text-foreground"
    />
  );
}

export interface DialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title?: string;
  description?: string;
  role?: "dialog" | "alertdialog";
  size?: "sm" | "md" | "lg" | "full";
  footer?: JSX.Element;
  children?: JSX.Element;
  testID?: string;
  class?: string;
}

const DIALOG_SIZE = {
  sm: "m-auto w-[380px] max-w-[94%] max-h-[90%]",
  md: "m-auto w-[480px] max-w-[94%] max-h-[90%]",
  lg: "m-auto w-[920px] max-w-[94%] max-h-[90%]",
  full: "w-full h-full p-4",
} as const;

/** Modal dialog backed by `nsh/base` `Dialog` with Kiso surface tokens and instant close (no exit stall). */
export function Dialog(props: DialogProps) {
  const isFull = props.size === "full";
  const sizeClass = DIALOG_SIZE[props.size ?? "md"];
  const motion = createMotion({ enter: "fadeIn", duration: 150 });
  return (
    <BaseDialog
      testID={props.testID}
      open={props.open}
      animation="none"
      role={props.role ?? "dialog"}
      accessibilityLabel={props.title}
      accessibilityDescription={props.description}
      onOpenChange={(e) => props.onOpenChange(e.open)}
      backdropClass="bg-overlay"
      class={`${sizeClass} ${props.class ?? ""}`.trim()}
    >
      <View
        style={reduceMotion() ? undefined : motion.style}
        class={`w-full ${isFull ? "flex-1 h-full" : ""} rounded-(--radius-surface) border border-border bg-elevated-surface shadow-lg overflow-hidden`.trim()}
      >
        {props.title ? (
          <View class="px-4 py-3 border-b border-border flex-row items-start justify-between gap-3 shrink-0">
            <View class="flex-1 min-w-0 gap-0.5">
              <Text class="text-lg font-semibold text-foreground">{props.title}</Text>
              {props.description ? <Text class="text-sm text-muted-foreground">{props.description}</Text> : null}
            </View>
            <IconButton
              accessibilityLabel="Close dialog"
              icon="x"
              size="xs"
              variant="ghost"
              onPress={() => props.onOpenChange(false)}
            />
          </View>
        ) : null}
        <View class={`p-4 gap-3 ${isFull ? "flex-1 min-h-0" : ""}`.trim()}>{props.children}</View>
        {props.footer ? (
          <View class="px-4 py-3 border-t border-border flex-row items-center justify-end gap-2 shrink-0">{props.footer}</View>
        ) : null}
      </View>
    </BaseDialog>
  );
}

export interface DrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  side?: "left" | "right" | "bottom";
  title?: string;
  children?: JSX.Element;
  footer?: JSX.Element;
  testID?: string;
  class?: string;
}

/** Viewport-adaptive drawer / sheet backed by `nsh/base` `Sheet` with safe-area padding. */
export function Drawer(props: DrawerProps) {
  const side = props.side ?? "right";
  const sizeClass = side === "bottom" ? "w-full max-h-[82%]" : "w-[320px] max-w-[88%] h-full";
  return (
    <BaseSheet
      testID={props.testID}
      open={props.open}
      side={side}
      closeOnSwipe={side === "bottom"}
      grabber={side === "bottom"}
      grabberClass="w-10 h-1 rounded-full bg-border-strong self-center my-2"
      accessibilityLabel={props.title}
      onOpenChange={(e) => props.onOpenChange(e.open)}
      backdropClass="bg-overlay"
      popupClass={`${sizeClass} bg-elevated-surface border border-border shadow-lg ${safeAreaClass(["top", "bottom"])} ${props.class ?? ""}`.trim()}
    >
      {props.title ? (
        <View class="px-4 py-3 border-b border-border flex-row items-center justify-between gap-2">
          <Text class="text-lg font-semibold text-foreground">{props.title}</Text>
          <IconButton
            accessibilityLabel="Close drawer"
            icon="x"
            size="xs"
            variant="ghost"
            onPress={() => props.onOpenChange(false)}
          />
        </View>
      ) : null}
      <View class="flex-1 min-h-0 p-4">{props.children}</View>
      {props.footer ? (
        <View class="px-4 py-3 border-t border-border flex-row items-center justify-end gap-2">{props.footer}</View>
      ) : null}
    </BaseSheet>
  );
}

export interface TooltipProps {
  content: string;
  placement?: OverlayPlacement;
  delay?: number;
  disabled?: boolean;
  children: JSX.Element;
}

/** Progressive-enhancement pointer/keyboard tooltip built on `nsh/base` `Tooltip`. */
export function Tooltip(props: TooltipProps) {
  return (
    <View
      tooltip={
        <BaseTooltip
          placement={props.placement ?? "top"}
          delay={props.delay ?? 350}
          disabled={props.disabled}
          class="px-2 py-1 rounded-sm border border-border bg-popover shadow-sm transition-all duration-150"
          startingClass="opacity-0 scale-95"
          endingClass="opacity-0 scale-95"
        >
          <Text class="text-xs text-popover-foreground">{props.content}</Text>
        </BaseTooltip>
      }
    >
      {props.children}
    </View>
  );
}
