import type { KisoNshModeVars } from "./generated/themes";

export interface OmarchyColors {
  background: string;
  foreground: string;
  accent: string;
  mode?: "light" | "dark";
}

export interface OmarchyThemeOverrides {
  mode: "light" | "dark";
  light: KisoNshModeVars;
  dark: KisoNshModeVars;
}

type Rgb = [number, number, number];

const BLACK: Rgb = [0, 0, 0];
const WHITE: Rgb = [255, 255, 255];
const DARK_INK: Rgb = [17, 17, 19];

function parseHex(hex: string): Rgb {
  const value = hex.trim().replace(/^#/, "");
  const full = value.length === 3 ? value.split("").map((c) => c + c).join("") : value.slice(0, 6);
  if (!/^[0-9a-f]{6}$/i.test(full)) throw new Error(`Invalid hex color: ${hex}`);
  return [0, 2, 4].map((i) => parseInt(full.slice(i, i + 2), 16)) as Rgb;
}

function toHex(rgb: Rgb): string {
  return `#${rgb.map((c) => Math.round(Math.min(255, Math.max(0, c))).toString(16).padStart(2, "0")).join("")}`;
}

function blend(from: Rgb, to: Rgb, amount: number): Rgb {
  return from.map((c, i) => c + (to[i] - c) * amount) as Rgb;
}

function luminance(rgb: Rgb): number {
  const [r, g, b] = rgb.map((c) => {
    const v = c / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrastRatio(a: string, b: string): number {
  const la = luminance(parseHex(a));
  const lb = luminance(parseHex(b));
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

function ratio(a: Rgb, b: Rgb): number {
  return contrastRatio(toHex(a), toHex(b));
}

function ensureContrast(color: Rgb, against: Rgb[], min: number, toward: Rgb): Rgb {
  let next = color;
  for (let step = 0; step <= 50; step++) {
    next = blend(color, toward, step / 50);
    if (against.every((bg) => ratio(next, bg) >= min)) return next;
  }
  return next;
}

function fillWithText(accent: Rgb): { fill: Rgb; text: Rgb } {
  const text = luminance(accent) > 0.3 ? DARK_INK : WHITE;
  const toward = text === WHITE ? BLACK : WHITE;
  return { fill: ensureContrast(accent, [text], 4.5, toward), text };
}

export function createOmarchyThemeOverrides(colors: OmarchyColors): OmarchyThemeOverrides {
  const bg = parseHex(colors.background);
  const fgBase = parseHex(colors.foreground);
  const accent = parseHex(colors.accent);
  const mode = colors.mode ?? (luminance(bg) > 0.5 ? "light" : "dark");
  const dark = mode === "dark";
  const inkward = dark ? WHITE : BLACK;
  const mix = (amount: number) => blend(bg, fgBase, amount);

  const surface = mix(0.05);
  const sidebar = mix(0.06);
  const elevated = dark ? mix(0.1) : bg;
  const muted = mix(0.09);
  const secondary = mix(0.14);
  const secondaryHover = mix(0.2);
  const surfaces = [bg, surface, sidebar, elevated, muted];

  const foreground = ensureContrast(fgBase, [...surfaces, secondary], 4.5, inkward);
  const fg = (amount: number) => blend(bg, foreground, amount);
  const mutedForeground = ensureContrast(fg(0.62), surfaces, 4.5, inkward);
  const subtleForeground = ensureContrast(fg(0.45), surfaces, 3, inkward);
  const border = fg(0.1);
  const borderStrong = ensureContrast(fg(0.4), surfaces, 3, inkward);
  const link = ensureContrast(accent, surfaces, 4.5, inkward);

  const { fill: primary, text: primaryForeground } = fillWithText(accent);
  const primaryHover = ensureContrast(
    blend(primary, primaryForeground === WHITE ? BLACK : WHITE, 0.12),
    [primaryForeground],
    4.5,
    primaryForeground === WHITE ? BLACK : WHITE,
  );
  const accentSurface = blend(bg, accent, dark ? 0.16 : 0.1);
  const accentSurfaceHover = blend(bg, accent, dark ? 0.22 : 0.16);
  const selected = blend(bg, accent, dark ? 0.3 : 0.24);
  const selectedForeground = ensureContrast(foreground, [selected], 4.5, inkward);

  const hex = toHex;
  const vars: KisoNshModeVars = {
    background: hex(bg),
    surface: hex(surface),
    "elevated-surface": hex(elevated),
    card: hex(surface),
    "card-foreground": hex(foreground),
    popover: hex(elevated),
    "popover-foreground": hex(foreground),
    muted: hex(muted),
    sidebar: hex(sidebar),
    "sidebar-border": hex(border),
    "sidebar-foreground": hex(foreground),
    secondary: hex(secondary),
    "secondary-foreground": hex(foreground),
    "secondary-hover": hex(secondaryHover),
    foreground: hex(foreground),
    "muted-foreground": hex(mutedForeground),
    "subtle-foreground": hex(subtleForeground),
    border: hex(border),
    "border-strong": hex(borderStrong),
    "corner-mark": hex(borderStrong),
    input: hex(fg(0.14)),
    disabled: hex(fg(0.3)),
    "disabled-surface": hex(surface),
    skeleton: hex(muted),
    hatch: hex(muted),
    primary: hex(primary),
    "primary-hover": hex(primaryHover),
    "primary-foreground": hex(primaryForeground),
    "accent-foreground": hex(primaryForeground),
    accent: hex(link),
    "accent-ink": hex(link),
    link: hex(link),
    focus: hex(link),
    ring: hex(link),
    "accent-surface": hex(accentSurface),
    "accent-surface-hover": hex(accentSurfaceHover),
    selected: hex(selected),
    "selected-foreground": hex(selectedForeground),
    "sidebar-primary": hex(primary),
    "sidebar-primary-foreground": hex(primaryForeground),
    "sidebar-accent": hex(accentSurface),
    "sidebar-accent-foreground": hex(foreground),
    "sidebar-ring": hex(link),
  };
  return { mode, light: vars, dark: vars };
}
