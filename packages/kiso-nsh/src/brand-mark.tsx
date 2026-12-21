import { Image, Text, View } from "nsh";
import { svgDataUri } from "./icons";
import { isDarkMode } from "./theme";

const MOMOI_SYMBOL_SVG = svgDataUri(
  '<svg xmlns="http://www.w3.org/2000/svg" width="36" height="26" viewBox="14 19 36 26">' +
    '<path d="M16.8 42.2 L23.2 21.8 M28.4 42.2 L34.8 21.8 M41.2 42.2 L47.2 42.2" ' +
    'fill="none" stroke="#000000" stroke-width="5.6" stroke-linecap="round" stroke-linejoin="round"/></svg>',
);

const KISO_ENSO_SVG = svgDataUri(
  '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" ' +
    'fill="none" stroke="#000000" stroke-width="2.6" stroke-linecap="round">' +
    '<path d="M19.8 14.2A8.2 8.2 0 1 1 16.5 5.2"/></svg>',
);

export interface BrandMarkProps {
  /** Built-in mark (`"kiso"` or `"momoi"`), or pass `svg` / `letter`. */
  preset?: "kiso" | "momoi";
  /** Custom monochrome SVG string (tinted with `tint-primary`) or `{ light, dark }` pair for multi-color marks. */
  svg?: string | { light: string; dark: string };
  /** Single-character fallback monogram when no SVG is provided. */
  letter?: string;
  /** Optional product wordmark rendered beside the symbol. */
  name?: string;
  /** Optional secondary line rendered below `name`. */
  subtitle?: string;
  /** Symbol size in points (default `24`). */
  size?: number;
  /** Monochrome tint (`"primary"` default, or `"foreground"` for neutral seals/marks). */
  tone?: "primary" | "foreground";
  /** Accessible name (defaults to `name ?? "Brand"`). */
  accessibilityLabel?: string;
  class?: string;
}

/** Decorative brand symbol or lockup aligned with Kiso's `BrandMark` contract. */
export function BrandMark(props: BrandMarkProps) {
  const size = props.size ?? 24;

  const renderSymbol = () => {
    if (props.svg && typeof props.svg === "object") {
      const uri = svgDataUri(isDarkMode() ? props.svg.dark : props.svg.light);
      return <Image src={uri} style={{ width: size, height: size }} />;
    }
    if (props.svg && typeof props.svg === "string") {
      const tintClass = props.tone === "foreground" ? "tint-foreground" : "tint-primary";
      return <Image src={svgDataUri(props.svg)} class={tintClass} style={{ width: size, height: size }} />;
    }
    if (props.letter) {
      return (
        <View
          class="items-center justify-center rounded-sm bg-primary"
          style={{ width: size, height: size }}
        >
          <Text class="text-sm font-semibold text-primary-foreground">{props.letter}</Text>
        </View>
      );
    }
    const src = props.preset === "momoi" ? MOMOI_SYMBOL_SVG : KISO_ENSO_SVG;
    const width = props.preset === "momoi" ? Math.round((size * 36) / 26) : size;
    const tintClass = props.tone === "foreground" ? "tint-foreground" : "tint-primary";
    return <Image src={src} class={tintClass} style={{ width, height: size }} />;
  };

  return (
    <View
      accessibilityLabel={props.accessibilityLabel ?? props.name}
      class={`flex-row items-center gap-2 shrink-0 ${props.class ?? ""}`.trim()}
    >
      {renderSymbol()}
      {props.name ? (
        <View class="min-w-0">
          <Text class="text-base font-semibold text-foreground truncate">{props.name}</Text>
          {props.subtitle ? (
            <Text class="text-xs text-muted-foreground truncate">{props.subtitle}</Text>
          ) : null}
        </View>
      ) : null}
    </View>
  );
}
