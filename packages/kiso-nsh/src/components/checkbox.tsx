import { Text, View, type ViewRef } from "nsh";
import { Checkbox as BaseCheckbox } from "nsh/base";
import { Icon } from "../icons";
import { isMobileRuntime } from "../platform";

export interface CheckboxProps {
  label?: string;
  checked: boolean;
  indeterminate?: boolean;
  disabled?: boolean;
  invalid?: boolean;
  accessibilityLabel?: string;
  accessibilityHint?: string;
  accessibilityDescribedBy?: ViewRef | null;
  testID?: string;
  onChange: (checked: boolean) => void;
  class?: string;
}

/** Kiso checkbox built on `nsh/base` `Checkbox` with native keyboard and indeterminate support. */
export function Checkbox(props: CheckboxProps) {
  return (
    <BaseCheckbox
      testID={props.testID}
      checked={props.checked}
      indeterminate={props.indeterminate}
      disabled={props.disabled}
      invalid={props.invalid}
      accessibilityLabel={props.accessibilityLabel ?? props.label}
      accessibilityHint={props.accessibilityHint}
      accessibilityDescribedBy={props.accessibilityDescribedBy}
      hitSlop={isMobileRuntime() ? 8 : undefined}
      onChange={(e) => props.onChange(e.checked)}
      class={`flex-row items-center gap-2 focus-visible:ring-2 focus-visible:ring-ring rounded-sm disabled:opacity-40 ${props.class ?? ""}`.trim()}
      indicatorClass={`w-4 h-4 rounded-xs border items-center justify-center ${props.invalid ? "border-danger" : "border-border-strong"} bg-card checked:bg-primary checked:border-primary indeterminate:bg-primary indeterminate:border-primary`}
      indicator={
        props.indeterminate ? (
          <View class="items-center justify-center">
            <Icon name="minus" size={12} tone="primary-foreground" />
          </View>
        ) : props.checked ? (
          <View class="items-center justify-center">
            <Icon name="check" size={12} tone="primary-foreground" />
          </View>
        ) : undefined
      }
    >
      {props.label ? <Text class="text-base text-foreground">{props.label}</Text> : undefined}
    </BaseCheckbox>
  );
}
