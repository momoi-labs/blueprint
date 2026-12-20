import { Text, View, type JSX } from "nsh";
import { CornerMarks, kisoAppearance, PanelShadow } from "./appearance";

export interface CardProps {
  accessibilityLabel?: string;
  testID?: string;
  /** Optional corner marks override (`true` uses active Kiso appearance). */
  cornerMarks?: boolean;
  /** Optional offset panel shadow (`true` or automatic under `borders: "manga"`). */
  shadow?: boolean;
  children?: JSX.Element;
  class?: string;
}

/**
 * Grouped content surface using Kiso's `surface`/`card`, hairline/manga
 * borders, and optional Kiso corner registration marks.
 */
export function Card(props: CardProps) {
  const app = kisoAppearance();
  const radiusClass = () =>
    app.corners === "rounded" ? "rounded-lg" : "rounded-(--radius-surface)";
  const borderClass = () =>
    app.borders === "manga" ? "border-2 border-foreground" : "border border-border";
  const showMarks = () =>
    props.cornerMarks ?? (app.corners === "bracket" || app.corners === "pixel" || app.corners === "chamfer");
  const markStyle = () =>
    app.corners === "pixel" ? "pixel" : app.corners === "chamfer" ? "chamfer" : "bracket";

  const surface = (
    <View
      testID={props.testID}
      accessibilityLabel={props.accessibilityLabel}
      class={`relative bg-card ${borderClass()} ${radiusClass()} ${props.class ?? ""}`.trim()}
    >
      {props.children}
      {() => (showMarks() ? <CornerMarks style={markStyle()} /> : null)}
    </View>
  );

  return props.shadow || app.borders === "manga" ? <PanelShadow>{surface}</PanelShadow> : surface;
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
