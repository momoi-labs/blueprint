import { Text, type ViewRef } from "nsh";
import { Switch as BaseSwitch } from "nsh/base";
import { isMobileRuntime } from "../platform";

export interface SwitchProps {
  label?: string;
  checked: boolean;
  disabled?: boolean;
  accessibilityLabel?: string;
  accessibilityHint?: string;
  accessibilityDescribedBy?: ViewRef | null;
  testID?: string;
  onChange: (checked: boolean) => void;
  class?: string;
}

/**
 * Kiso boolean toggle built directly on `nsh/base` `Switch` (native keyboard
 * activation, `role="switch"`, accessible state, and smooth thumb transition).
 */
export function Switch(props: SwitchProps) {
  return (
    <BaseSwitch
      testID={props.testID}
      checked={props.checked}
      disabled={props.disabled}
      accessibilityLabel={props.accessibilityLabel ?? props.label}
      accessibilityHint={props.accessibilityHint}
      accessibilityDescribedBy={props.accessibilityDescribedBy}
      hitSlop={isMobileRuntime() ? 8 : undefined}
      onChange={(e) => props.onChange(e.checked)}
      class={`flex-row items-center gap-2 focus-visible:ring-2 focus-visible:ring-ring rounded-sm disabled:opacity-40 ${props.class ?? ""}`.trim()}
      trackClass="w-8 h-[18px] rounded-full p-0.5 justify-center bg-border-strong checked:bg-primary transition-colors"
      thumbClass="w-3.5 h-3.5 rounded-full bg-elevated-surface checked:bg-primary-foreground checked:translate-x-3.5 transition-transform"
    >
      {props.label ? <Text class="text-[13px] text-foreground">{props.label}</Text> : undefined}
    </BaseSwitch>
  );
}
