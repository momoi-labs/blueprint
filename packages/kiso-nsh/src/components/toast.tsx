import { signal, Text, View } from "nsh";
import { Toast as BaseToast, ToastStack } from "nsh/base";
import { Icon, type KisoIconName, type KisoIconTone } from "../icons";
import { safeAreaClass } from "../platform";
import { IconButton } from "./button";

export type ToastTone = "neutral" | "success" | "warning" | "danger" | "info";

export interface ToastItem {
  id: string;
  title: string;
  description?: string;
  tone?: ToastTone;
  durationMs?: number;
}

const TOAST_ICON: Record<ToastTone, { name: KisoIconName; tone: KisoIconTone } | null> = {
  neutral: null,
  success: { name: "circle-check", tone: "success" },
  warning: { name: "triangle-alert", tone: "warning" },
  danger: { name: "circle-x", tone: "danger" },
  info: { name: "info", tone: "info" },
};

const TOAST_BORDER: Record<ToastTone, string> = {
  neutral: "border-border",
  success: "border-success-border",
  warning: "border-warning-border",
  danger: "border-danger-border",
  info: "border-info-border",
};

/** Creates a reactive toast queue controller with auto-dismissal. */
export function createToastController() {
  const items = signal<ToastItem[]>([]);
  const timers = new Map<string, ReturnType<typeof setTimeout>>();
  let seq = 0;

  const dismiss = (id: string) => {
    const timer = timers.get(id);
    if (timer) {
      clearTimeout(timer);
      timers.delete(id);
    }
    items.set(items().filter((item) => item.id !== id));
  };

  const show = (input: string | Omit<ToastItem, "id">): string => {
    const id = `kiso-toast-${++seq}`;
    const entry: ToastItem =
      typeof input === "string"
        ? { id, title: input, tone: "neutral", durationMs: 4000 }
        : { id, tone: "neutral", durationMs: 4000, ...input };
    items.set([...items(), entry]);
    if (entry.durationMs && entry.durationMs > 0) {
      timers.set(
        id,
        setTimeout(() => dismiss(id), entry.durationMs),
      );
    }
    return id;
  };

  const clear = () => {
    for (const timer of timers.values()) clearTimeout(timer);
    timers.clear();
    items.set([]);
  };

  return { items, show, dismiss, clear };
}

export type ToastController = ReturnType<typeof createToastController>;

export interface ToastProps {
  title: string;
  description?: string;
  tone?: ToastTone;
  onDismiss?: () => void;
  class?: string;
}

/** Single Kiso toast surface built on `nsh/base` `Toast`. */
export function Toast(props: ToastProps) {
  const tone = () => props.tone ?? "neutral";
  const iconSpec = () => TOAST_ICON[tone()];
  return (
    <BaseToast
      role="status"
      accessibilityLabel={props.title}
      swipeDirection="right"
      onDismissRequest={props.onDismiss}
      class={`w-[340px] max-w-[92%] px-3.5 py-2.5 rounded-(--radius) border ${TOAST_BORDER[tone()]} bg-popover shadow-md flex-row items-start gap-2.5 transition-all duration-200 ${props.class ?? ""}`.trim()}
      startingClass="opacity-0 translate-y-3"
      endingClass="opacity-0 translate-x-6"
    >
      {iconSpec() ? (
        <View class="pt-0.5 shrink-0">
          <Icon name={iconSpec()!.name} size={16} tone={iconSpec()!.tone} />
        </View>
      ) : null}
      <View class="flex-1 min-w-0 gap-0.5">
        <Text class="text-[13px] font-medium text-popover-foreground">{props.title}</Text>
        {props.description ? <Text class="text-xs text-muted-foreground">{props.description}</Text> : null}
      </View>
      {props.onDismiss ? (
        <IconButton accessibilityLabel="Close notification" icon="x" size="xs" variant="ghost" onPress={props.onDismiss} />
      ) : null}
    </BaseToast>
  );
}

export interface ToasterProps {
  controller: ToastController;
  class?: string;
}

/** Renders the active toast queue using `nsh/base` `ToastStack` with safe-area padding. */
export function Toaster(props: ToasterProps) {
  return (
    <ToastStack
      placement="bottomRight"
      closeOnEscape
      onCancel={() => {
        const list = props.controller.items();
        if (list.length > 0) props.controller.dismiss(list[list.length - 1].id);
      }}
      class={`p-4 gap-2 ${safeAreaClass(["bottom", "right"])} ${props.class ?? ""}`.trim()}
    >
      {() =>
        props.controller.items().map((item) => (
          <Toast
            title={item.title}
            description={item.description}
            tone={item.tone}
            onDismiss={() => props.controller.dismiss(item.id)}
          />
        ))
      }
    </ToastStack>
  );
}
