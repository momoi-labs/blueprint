import { Text, View, type JSX } from "nsh";
import { Tab as BaseTab, Tabs as BaseTabs } from "nsh/base";
import { Icon, type KisoIconName } from "../icons";

export interface TabItem {
  id: string;
  label: string;
  icon?: KisoIconName;
  disabled?: boolean;
  badge?: string;
}

export type TabsVariant = "underline" | "segmented";

export interface TabsProps {
  items: readonly TabItem[];
  value: string;
  onChange: (id: string) => void;
  variant?: TabsVariant;
  accessibilityLabel?: string;
  testID?: string;
  class?: string;
  children?: JSX.Element;
}

/**
 * Kiso Tabs built on `nsh/base` `Tabs` / `Tab`, inheriting keyboard arrow
 * navigation and `role="tablist"` / `role="tab"` semantics.
 */
export function Tabs(props: TabsProps) {
  const variant = props.variant ?? "underline";

  return (
    <View class={`gap-3 ${props.class ?? ""}`.trim()}>
      <BaseTabs
        testID={props.testID}
        orientation="horizontal"
        accessibilityLabel={props.accessibilityLabel ?? "Tabs"}
        class={
          variant === "segmented"
            ? "flex-row items-center rounded-(--radius) border border-border bg-surface p-0.5 gap-0.5 self-start"
            : "flex-row items-stretch border-b border-border gap-1"
        }
      >
        {props.items.map((item) => {
          const selected = () => props.value === item.id;
          return (
            <BaseTab
              selected={selected()}
              disabled={item.disabled}
              accessibilityLabel={item.label}
              onPress={() => props.onChange(item.id)}
              class={
                variant === "segmented"
                  ? `h-7 px-2.5 flex-row items-center gap-1.5 rounded-sm focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-40 ${selected() ? "bg-selected" : "hover:bg-muted"}`
                  : `h-9 px-3 flex-row items-center gap-1.5 border-b-2 focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-40 ${selected() ? "border-primary" : "border-transparent hover:bg-muted"}`
              }
            >
              {item.icon ? <Icon name={item.icon} size={14} tone={selected() ? "primary" : "muted"} /> : null}
              <Text class={`text-[13px] ${selected() ? "text-foreground font-medium" : "text-muted-foreground"}`}>
                {item.label}
              </Text>
              {item.badge ? (
                <Text class="px-1 rounded-xs bg-muted text-xs text-muted-foreground">{item.badge}</Text>
              ) : null}
            </BaseTab>
          );
        })}
      </BaseTabs>
      {props.children}
    </View>
  );
}
