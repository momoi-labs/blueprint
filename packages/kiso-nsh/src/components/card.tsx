import { Text, View, type JSX } from "nsh";
import { KisoPanelSurface } from "./appearance";

export interface CardProps {
  accessibilityLabel?: string;
  testID?: string;
  /** Optional corner marks override (`true` uses active Kiso appearance). */
  cornerMarks?: boolean;
  /** Optional offset panel shadow (`true` or automatic under `borders: "manga"` / `shadow: "hard"`). */
  shadow?: boolean;
  children?: JSX.Element;
  class?: string;
}

/**
 * Grouped content surface rendered through `KisoPanelSurface` with full vector
 * parity for all Kiso borders (solid, rail, dash, double, base, offset, manga,
 * brush), corners (square, rounded, asym, pixel), shadows, and corner marks.
 */
export function Card(props: CardProps) {
  return (
    <KisoPanelSurface
      testID={props.testID}
      accessibilityLabel={props.accessibilityLabel}
      cornerMarks={props.cornerMarks}
      shadow={props.shadow}
      class={props.class}
    >
      {props.children}
    </KisoPanelSurface>
  );
}

export function CardHeader(props: { children?: JSX.Element; class?: string }) {
  return <View class={`px-4 py-3 border-b border-border gap-1 ${props.class ?? ""}`.trim()}>{props.children}</View>;
}

export function CardTitle(props: { children: string; class?: string }) {
  return <Text class={`text-lg font-semibold text-card-foreground ${props.class ?? ""}`.trim()}>{props.children}</Text>;
}

export function CardDescription(props: { children: string; class?: string }) {
  return <Text class={`text-sm text-muted-foreground ${props.class ?? ""}`.trim()}>{props.children}</Text>;
}

export function CardContent(props: { children?: JSX.Element; class?: string }) {
  return <View class={`p-4 gap-3 ${props.class ?? ""}`.trim()}>{props.children}</View>;
}

export function CardFooter(props: { children?: JSX.Element; class?: string }) {
  return (
    <View class={`px-4 py-3 border-t border-border flex-row items-center justify-end gap-2 ${props.class ?? ""}`.trim()}>
      {props.children}
    </View>
  );
}

export interface SeparatorProps {
  orientation?: "horizontal" | "vertical";
  class?: string;
}

/** Hairline visual divider. */
export function Separator(props: SeparatorProps) {
  const vertical = props.orientation === "vertical";
  return (
    <View
      class={`${vertical ? "w-px self-stretch" : "h-px w-full"} bg-border ${props.class ?? ""}`.trim()}
    />
  );
}
