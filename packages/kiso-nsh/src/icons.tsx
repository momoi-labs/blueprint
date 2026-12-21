import { Image } from "nsh";
import { KISO_ICONS, type KisoIconName } from "./generated/lucide-icons";

export type { KisoIconName };
export { KISO_ICONS };

export type KisoIconTone =
  | "foreground"
  | "muted"
  | "subtle"
  | "primary"
  | "primary-foreground"
  | "accent"
  | "success"
  | "warning"
  | "danger"
  | "info"
  | "danger-solid-foreground"
  | "inherit";

const TONE_CLASS: Record<KisoIconTone, string> = {
  foreground: "tint-foreground",
  muted: "tint-muted-foreground",
  subtle: "tint-subtle-foreground",
  primary: "tint-primary",
  "primary-foreground": "tint-primary-foreground",
  accent: "tint-accent-ink",
  success: "tint-success",
  warning: "tint-warning",
  danger: "tint-danger",
  info: "tint-info",
  "danger-solid-foreground": "tint-danger-solid-foreground",
  inherit: "",
};

const customIcons = new Map<string, string>();

/** Encodes a raw SVG string as an `Image`-compatible `data:image/svg+xml` URI. */
export function svgDataUri(svg: string): string {
  return svg.startsWith("data:") ? svg : "data:image/svg+xml," + encodeURIComponent(svg);
}

/** Registers custom monochrome SVG icons for use with `<Icon name="..." />`. */
export function registerKisoIcons(icons: Record<string, string>): void {
  for (const [name, svg] of Object.entries(icons)) {
    customIcons.set(name, svgDataUri(svg));
  }
}

export interface IconProps {
  /** Built-in Lucide icon name (or a custom name added via `registerKisoIcons`). */
  name?: KisoIconName | (string & {});
  /** Inline SVG string or `data:image/svg+xml` URI; overrides `name`. */
  svg?: string;
  /** Width and height in points (default `16`). */
  size?: number;
  /** Semantic tint tone (default `"foreground"`). Pass `"inherit"` to supply your own `tint-*` class. */
  tone?: KisoIconTone;
  /** Optional accessible label; omit for decorative icons beside text. */
  accessibilityLabel?: string;
  /** Extra Tailwind classes (e.g. custom `tint-*` or opacity). */
  class?: string;
}

/**
 * Vector icon backed by a single monochrome SVG data URI recolored at render
 * time via NSH `tint-*` utilities (works identically on Web, GTK 4, macOS,
 * Windows, iOS, and Android without duplicating light/dark SVG files).
 */
export function Icon(props: IconProps) {
  const size = () => props.size ?? 16;
  const src = () =>
    props.svg
      ? svgDataUri(props.svg)
      : props.name
        ? customIcons.get(props.name) ?? KISO_ICONS[props.name as KisoIconName]
        : undefined;
  const tintClass = () => TONE_CLASS[props.tone ?? "foreground"];
  return (
    <>
      {() => {
        const resolved = src();
        if (!resolved) return null;
        return (
          <Image
            accessibilityLabel={props.accessibilityLabel}
            src={resolved}
            class={`${tintClass()} ${props.class ?? ""}`.trim()}
            style={{ width: size(), height: size() }}
          />
        );
      }}
    </>
  );
}
