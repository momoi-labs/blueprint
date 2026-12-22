import { KISO_NSH_THEMES, type KisoNshModeVars, type KisoNshSyntaxToken } from "./generated/themes";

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
const HEX = /^#?(?:[0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i;
const MIX_SCALES = [1, 0.75, 0.5, 0.25, 0];

const STATUS_ROLES = ["success", "warning", "danger", "info"] as const;
const CHART_ROLES = ["chart-1", "chart-2", "chart-3", "chart-4", "chart-5"] as const;

type OverridesShape = { theme?: Record<string, string | number>; light?: KisoNshModeVars; dark?: KisoNshModeVars };

const omarchyModeVars = new WeakSet<KisoNshModeVars>();

export function hasOmarchyOverrides(overrides: OverridesShape | undefined): boolean {
  return Boolean(overrides && [overrides.light, overrides.dark].some((vars) => vars && omarchyModeVars.has(vars)));
}

export function withoutOmarchyOverrides<T extends OverridesShape>(overrides: T | undefined): T | undefined {
  if (!overrides) return undefined;
  const next = { ...overrides };
  if (next.light && omarchyModeVars.has(next.light)) delete next.light;
  if (next.dark && omarchyModeVars.has(next.dark)) delete next.dark;
  return Object.keys(next).length > 0 ? next : undefined;
}

function parseHex(hex: string): Rgb {
  const value = hex.trim();
  if (!HEX.test(value)) throw new Error(`Invalid hex color: ${hex}`);
  const digits = value.replace(/^#/, "");
  const full = digits.length === 3 ? digits.split("").map((c) => c + c).join("") : digits.slice(0, 6);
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
  const rounded = (rgb: Rgb) => parseHex(toHex(rgb));
  const la = luminance(rounded(a));
  const lb = luminance(rounded(b));
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

function worst(color: Rgb, against: Rgb[]): number {
  return Math.min(...against.map((bg) => ratio(color, bg)));
}

function ensureContrast(color: Rgb, against: Rgb[], min: number, preferred: Rgb): Rgb | undefined {
  const other = preferred === WHITE ? BLACK : WHITE;
  for (const toward of [preferred, other]) {
    for (let step = 0; step <= 50; step++) {
      const next = blend(color, toward, step / 50);
      if (worst(next, against) >= min) return next;
    }
  }
  return undefined;
}

function onFill(fill: Rgb): Rgb {
  return ratio(WHITE, fill) >= ratio(DARK_INK, fill) ? WHITE : DARK_INK;
}

function fillWithText(accent: Rgb): { fill: Rgb; text: Rgb } {
  const text = luminance(accent) > 0.3 ? DARK_INK : WHITE;
  const toward = text === WHITE ? BLACK : WHITE;
  return { fill: ensureContrast(accent, [text], 4.5, toward) ?? toward, text };
}

function derive(bg: Rgb, fgBase: Rgb, accent: Rgb, dark: boolean, scale: number): KisoNshModeVars | undefined {
  const inkward = dark ? WHITE : BLACK;
  const mix = (amount: number) => blend(bg, fgBase, amount * scale);
  const tint = (color: Rgb, amount: number) => blend(bg, color, amount * scale);

  const surface = mix(0.05);
  const sidebar = mix(0.06);
  const elevated = dark ? mix(0.1) : bg;
  const muted = mix(0.09);
  const secondary = mix(0.14);
  const secondaryHover = mix(0.2);
  const accentSurface = tint(accent, dark ? 0.16 : 0.1);
  const accentSurfaceHover = tint(accent, dark ? 0.22 : 0.16);
  const surfaces = [bg, surface, sidebar, elevated, muted];

  const foreground = ensureContrast(fgBase, [...surfaces, secondary, secondaryHover, accentSurface, accentSurfaceHover], 4.5, inkward);
  if (!foreground) return undefined;
  const fg = (amount: number) => blend(bg, foreground, amount);
  const mutedForeground = ensureContrast(fg(0.62), [...surfaces, accentSurface, accentSurfaceHover], 4.5, inkward);
  const subtleForeground = ensureContrast(fg(0.45), surfaces, 3, inkward);
  const borderStrong = ensureContrast(fg(0.4), surfaces, 3, inkward);
  const link = ensureContrast(accent, [...surfaces, accentSurface, accentSurfaceHover], 4.5, inkward);
  if (!mutedForeground || !subtleForeground || !borderStrong || !link) return undefined;
  const border = fg(0.1);

  const { fill: primary, text: primaryForeground } = fillWithText(accent);
  const hoverToward = primaryForeground === WHITE ? BLACK : WHITE;
  const primaryHover = ensureContrast(blend(primary, hoverToward, 0.12), [primaryForeground], 4.5, hoverToward) ?? hoverToward;
  const selected = tint(accent, dark ? 0.3 : 0.24);
  const selectedForeground = ensureContrast(foreground, [selected], 4.5, inkward);
  if (!selectedForeground) return undefined;

  const hex = toHex;
  const seeds = KISO_NSH_THEMES.base.cssVars[dark ? "dark" : "light"];
  const status: KisoNshModeVars = {};
  for (const name of STATUS_ROLES) {
    const base = parseHex(seeds[name] as string);
    const statusSurface = tint(base, 0.12);
    const text = ensureContrast(base, [...surfaces, statusSurface], 4.5, inkward);
    if (!text) return undefined;
    status[name] = hex(text);
    status[`${name}-surface`] = hex(statusSurface);
    status[`${name}-border`] = hex(tint(text, 0.35));
  }
  const danger = parseHex(status.danger as string);
  status["danger-foreground"] = hex(onFill(danger));
  status.destructive = status.danger;
  status["destructive-foreground"] = status["danger-foreground"];

  const charts: KisoNshModeVars = {};
  for (const name of CHART_ROLES) {
    const color = ensureContrast(parseHex(seeds[name] as string), surfaces, 3, inkward);
    if (!color) return undefined;
    charts[name] = hex(color);
  }

  const syntax: Record<string, KisoNshSyntaxToken> = {};
  for (const [name, token] of Object.entries(seeds.syntax ?? {})) {
    if (!token.color) continue;
    const color = ensureContrast(parseHex(token.color), surfaces, 4.5, inkward);
    if (!color) return undefined;
    syntax[name] = { ...token, color: hex(color) };
  }

  return {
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
    accent: hex(accentSurface),
    "accent-foreground": hex(foreground),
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
    ...status,
    "code-comment": hex(mutedForeground),
    "code-keyword": status.info,
    "code-string": status.success,
    "code-constant": status.warning,
    "code-name": hex(link),
    ...charts,
    syntax,
  };
}

export function createOmarchyThemeOverrides(colors: OmarchyColors): OmarchyThemeOverrides {
  const bg = parseHex(colors.background);
  const fgBase = parseHex(colors.foreground);
  const accent = parseHex(colors.accent);
  const mode = colors.mode ?? (luminance(bg) > 0.5 ? "light" : "dark");
  for (const scale of MIX_SCALES) {
    const vars = derive(bg, fgBase, accent, mode === "dark", scale);
    if (vars) {
      omarchyModeVars.add(vars);
      return { mode, light: vars, dark: vars };
    }
  }
  throw new Error(`Cannot derive an AA-safe theme from ${colors.background}`);
}
