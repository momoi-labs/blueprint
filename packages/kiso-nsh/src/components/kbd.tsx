import { Text, View } from "nsh";

export interface KbdProps {
  children: string;
  class?: string;
}

export function Kbd(props: KbdProps) {
  return (
    <View
      class={`h-[18px] min-w-[18px] px-1 items-center justify-center rounded-xs border border-border border-b-2 bg-muted shrink-0 ${props.class ?? ""}`.trim()}
    >
      <Text class="font-mono text-[11px] leading-none text-muted-foreground">{props.children}</Text>
    </View>
  );
}

export interface KbdGroupProps {
  keys: readonly string[];
  separator?: string;
  accessibilityLabel?: string;
  class?: string;
}

export function KbdGroup(props: KbdGroupProps) {
  const separator = () => props.separator ?? "+";
  return (
    <View
      accessibilityLabel={props.accessibilityLabel ?? props.keys.join(` ${separator()} `)}
      class={`flex-row items-center gap-1 shrink-0 ${props.class ?? ""}`.trim()}
    >
      {props.keys.flatMap((key, i) => [
        i > 0 && separator() ? <Text class="text-[11px] text-muted-foreground">{separator()}</Text> : null,
        <Kbd>{key}</Kbd>,
      ])}
    </View>
  );
}
