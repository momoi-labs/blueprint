import { computed, platform, windowSize } from "nsh";
import { isAvailable as desktopAvailable } from "nsh/desktop";
import { isAvailable as mobileAvailable } from "nsh/mobile";

/**
 * Memoized responsive viewport breakpoints (`computed` guarantees subscribers
 * only fire when a threshold is actually crossed, never on every resize pixel).
 */
export const isNarrowViewport = computed(() => windowSize().width < 640);
export const isPhoneViewport = computed(() => windowSize().width < 700);
export const isDesktopViewport = computed(() => windowSize().width >= 1024);
export const statGroupColumns = computed(() => {
  const w = windowSize().width;
  if (w >= 1024) return 4;
  if (w >= 560) return 2;
  return 1;
});
export const pagePaddingClass = computed(() => (windowSize().width < 640 ? "p-4" : "p-6"));

/** True on macOS, Windows, Linux, and browsers in desktop idiom. */
export function isDesktopRuntime(): boolean {
  return platform.desktop;
}

/** True on iOS, Android, Mac Catalyst, and browsers in mobile/tablet idiom. */
export function isMobileRuntime(): boolean {
  return !platform.desktop;
}

/** True on Linux (GTK 4). */
export function isLinuxRuntime(): boolean {
  return platform.os === "linux";
}

/** True in the Web runtime. */
export function isWebRuntime(): boolean {
  return platform.os === "web";
}

/** True when `nsh/desktop` Window, Menu, Tray, and titleBar APIs are available. */
export function desktopApisAvailable(): boolean {
  return desktopAvailable;
}

/** True when `nsh/mobile` TabBar, Haptics, and BackHandler APIs are available. */
export function mobileApisAvailable(): boolean {
  return mobileAvailable;
}

export type SafeAreaEdge = "top" | "bottom" | "left" | "right";

/** Builds Tailwind safe-area padding classes (`pt-[env(safe-area-inset-top)]`, etc.). */
export function safeAreaClass(edges: readonly SafeAreaEdge[] = ["top", "bottom"]): string {
  const parts: string[] = [];
  for (const edge of edges) {
    if (edge === "top") parts.push("pt-[env(safe-area-inset-top)]");
    else if (edge === "bottom") parts.push("pb-[env(safe-area-inset-bottom)]");
    else if (edge === "left") parts.push("pl-[env(safe-area-inset-left)]");
    else if (edge === "right") parts.push("pr-[env(safe-area-inset-right)]");
  }
  return parts.join(" ");
}

/**
 * Computes platform-normalized `Editor` font metrics.
 *
 * In `nsh` 0.10.0 on Linux (GTK 4 / Pango), `Editor`'s `fontSize` and
 * `lineHeight` scale in points (~4/3 of Web CSS px at 96 DPI), causing
 * 12/18px code editors to measure taller and clip uppercase letters.
 * Scaling by 5/6 on Linux (`12 -> 10`, `18 -> 15`) aligns cap-height and
 * consecutive gutter row pitch with Web and macOS.
 */
export function editorMetrics(fontSizePx = 12, lineHeightPx = 18): { fontSize: number; lineHeight: number } {
  if (platform.os === "linux") {
    return {
      fontSize: Math.round((fontSizePx * 5) / 6),
      lineHeight: Math.round((lineHeightPx * 5) / 6),
    };
  }
  return { fontSize: fontSizePx, lineHeight: lineHeightPx };
}
