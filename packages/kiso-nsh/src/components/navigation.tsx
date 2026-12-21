import { reduceMotion, Text, View, type JSX } from "nsh";
import { Button as BaseButton, Pagination as BasePagination } from "nsh/base";
import { kisoFonts } from "../fonts";
import { Icon } from "../icons";
import { kisoAppearance } from "./appearance";

export interface PageHeaderProps {
  title: string;
  subtitle?: string;
  variant?: "default" | "editorial";
  actions?: JSX.Element;
  accessibilityLabel?: string;
  testID?: string;
  class?: string;
}

/** Page title bar composing title, optional subtitle, and page-scoped action buttons with responsive wrapping. */
export function PageHeader(props: PageHeaderProps) {
  const isEditorial = () => (props.variant ?? kisoAppearance().visualStyle) === "editorial";
  return (
    <View
      testID={props.testID}
      accessibilityLabel={props.accessibilityLabel ?? props.title}
      class={`flex-row flex-wrap items-center justify-between gap-3 ${isEditorial() ? "py-2" : ""} ${props.class ?? ""}`.trim()}
    >
      <View class="flex-1 min-w-[200px] gap-1">
        <Text
          class={isEditorial() ? "text-3xl font-semibold text-foreground" : "text-2xl font-semibold text-foreground"}
          style={{ fontFamily: isEditorial() ? kisoFonts.serif : kisoFonts.heading }}
        >
          {props.title}
        </Text>
        {props.subtitle ? (
          <Text class={isEditorial() ? "text-base text-muted-foreground" : "text-sm text-muted-foreground"}>{props.subtitle}</Text>
        ) : null}
      </View>
      {props.actions ? <View class="flex-row flex-wrap items-center gap-2 shrink-0">{props.actions}</View> : null}
    </View>
  );
}

export interface BreadcrumbItem {
  label: string;
  onPress?: () => void;
}

export interface BreadcrumbProps {
  items: readonly BreadcrumbItem[];
  accessibilityLabel?: string;
  class?: string;
}

/** Hierarchical location breadcrumb. */
export function Breadcrumb(props: BreadcrumbProps) {
  return (
    <View
      role="navigation"
      accessibilityLabel={props.accessibilityLabel ?? "Breadcrumb"}
      class={`flex-row items-center gap-1.5 flex-wrap ${props.class ?? ""}`.trim()}
    >
      {props.items.map((item, idx) => {
        const isLast = idx === props.items.length - 1;
        return (
          <View class="flex-row items-center gap-1.5">
            {idx > 0 ? <Text class="text-sm text-subtle-foreground">/</Text> : null}
            {item.onPress && !isLast ? (
              <BaseButton
                role="link"
                accessibilityLabel={item.label}
                onPress={item.onPress}
                class="px-1 py-0.5 rounded-xs hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring"
              >
                <Text class="text-sm text-muted-foreground">{item.label}</Text>
              </BaseButton>
            ) : (
              <Text class={`text-sm ${isLast ? "text-foreground font-medium" : "text-muted-foreground"}`}>
                {item.label}
              </Text>
            )}
          </View>
        );
      })}
    </View>
  );
}

export type StepState = "done" | "active" | "running" | "pending" | "failed";

export interface StepBarProps {
  label: string;
  total: number;
  /** Either a completed count, an array of booleans, or explicit per-step states. */
  done: number | readonly boolean[] | readonly StepState[];
  active?: number;
  testID?: string;
  class?: string;
}

/** Segmented progress bar summarizing step completion (aligned with Kiso `StepBar`). */
export function StepBar(props: StepBarProps) {
  const states = (): StepState[] => {
    const raw = props.done;
    if (typeof raw === "number") {
      return Array.from({ length: props.total }, (_, i) =>
        i < raw ? "done" : props.active === i ? "active" : "pending",
      );
    }
    if (raw.length > 0 && typeof raw[0] === "string") {
      return raw as StepState[];
    }
    const bools = raw as readonly boolean[];
    return Array.from({ length: props.total }, (_, i) =>
      bools[i] ? "done" : props.active === i ? "active" : "pending",
    );
  };

  const count = () => states().filter((s) => s === "done").length;

  const segClass = (state: StepState) => {
    if (state === "done") return "bg-primary";
    if (state === "failed") return "bg-danger";
    if (state === "running") return `bg-success ${reduceMotion() ? "" : "animate-pulse"}`.trim();
    if (state === "active") return "bg-accent-surface border border-focus";
    return "bg-surface border border-border";
  };

  return (
    <View
      testID={props.testID}
      role="progressbar"
      accessibilityLabel={props.label}
      accessibilityValue={{ min: 0, max: props.total, now: count() }}
      class={`h-1.5 flex-row gap-0.5 w-full ${props.class ?? ""}`.trim()}
    >
      {states().map((state, i) => (
        <View
          accessibilityLabel={`Step ${i + 1}: ${state}`}
          class={`flex-1 h-full rounded-full ${segClass(state)}`}
        />
      ))}
    </View>
  );
}

export interface GuidedStep {
  id: string;
  title: string;
  state: StepState;
  disabled?: boolean;
}

export interface StepsProps {
  steps: readonly GuidedStep[];
  activeId: string;
  onSelect?: (id: string) => void;
  accessibilityLabel?: string;
  class?: string;
}

/** Interactive multi-step bar with proportional label weighting to prevent clipping on GTK 4 & Web. */
export function Steps(props: StepsProps) {
  return (
    <View
      role="tablist"
      accessibilityLabel={props.accessibilityLabel ?? "Steps"}
      class={`flex-row items-stretch border-b border-border bg-surface ${props.class ?? ""}`.trim()}
    >
      {props.steps.map((step, idx) => {
        const isCurrent = () => props.activeId === step.id;
        return (
          <BaseButton
            role="tab"
            selected={isCurrent()}
            disabled={step.disabled}
            accessibilityLabel={step.title}
            onPress={() => props.onSelect?.(step.id)}
            style={{ flexGrow: Math.max(1, Math.min(3, Math.ceil(step.title.length / 10))) }}
            class={`shrink min-w-0 h-9 px-2.5 flex-row items-center gap-1.5 border-b-2 focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-40 ${isCurrent() ? "border-primary bg-accent-surface" : "border-transparent hover:bg-muted"}`}
          >
            {step.state === "done" ? (
              <Icon name="circle-check" size={14} tone="success" />
            ) : step.state === "failed" ? (
              <Icon name="circle-x" size={14} tone="danger" />
            ) : step.state === "running" ? (
              <View class="relative w-3.5 h-3.5 items-center justify-center">
                {!reduceMotion() ? (
                  <View class="absolute inset-0 rounded-full bg-success-surface animate-pulse" />
                ) : null}
                <View class="w-2 h-2 rounded-full bg-success" />
              </View>
            ) : (
              <Text class="text-xs font-mono text-muted-foreground">{String(idx + 1)}</Text>
            )}
            <Text class={`text-sm truncate ${isCurrent() ? "text-foreground font-medium" : "text-muted-foreground"}`}>
              {step.title}
            </Text>
          </BaseButton>
        );
      })}
    </View>
  );
}

export interface PaginationProps {
  page: number;
  totalPages: number;
  onChange: (page: number) => void;
  disabled?: boolean;
  accessibilityLabel?: string;
  class?: string;
}

/** Page navigation built on `nsh/base` `Pagination`. */
export function Pagination(props: PaginationProps) {
  return (
    <BasePagination
      page={props.page}
      totalPages={props.totalPages}
      disabled={props.disabled}
      accessibilityLabel={props.accessibilityLabel ?? "Pagination"}
      onChange={(e) => props.onChange(e.page)}
      class={`flex-row items-center gap-1 ${props.class ?? ""}`.trim()}
      itemClass="h-8 min-w-[32px] px-2 rounded-(--radius) border border-border bg-card text-sm text-foreground hover:bg-muted selected:bg-primary selected:text-primary-foreground selected:border-primary"
    />
  );
}
