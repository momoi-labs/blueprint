import { colorScheme, setColorScheme, setTheme, signal, Storage, type Theme } from "nsh";
import {
  KISO_NSH_THEMES,
  type KisoAccent,
  type KisoNeutral,
  type KisoNshModeVars,
  type KisoNshTheme,
  type KisoPrimaryStyle,
  type KisoTypeface,
} from "./generated/themes";

import { createOmarchyThemeOverrides, type OmarchyColors } from "./omarchy";

export type { KisoAccent, KisoNeutral, KisoPrimaryStyle, KisoTypeface, KisoNshTheme, KisoNshModeVars };
export { KISO_NSH_THEMES };
export {
  contrastRatio,
  createOmarchyThemeOverrides,
  hasOmarchyOverrides,
  withoutOmarchyOverrides,
  type OmarchyColors,
  type OmarchyThemeOverrides,
} from "./omarchy";

export type KisoColorSchemePreference = "light" | "dark" | "system";

export interface KisoThemeOptions {
  accent?: KisoAccent;
  neutral?: KisoNeutral;
  primary?: KisoPrimaryStyle;
  typeface?: KisoTypeface;
  overrides?: {
    theme?: Record<string, string | number>;
    light?: KisoNshModeVars;
    dark?: KisoNshModeVars;
  };
}

function mergeModeVars(base: KisoNshModeVars, patch?: KisoNshModeVars): KisoNshModeVars {
  if (!patch) return { ...base };
  const merged: KisoNshModeVars = { ...base, ...patch };
  if (base.syntax || patch.syntax) {
    merged.syntax = { ...(base.syntax ?? {}), ...(patch.syntax ?? {}) };
  }
  return merged;
}

/**
 * Resolves simple `var(--token)` references inside a mode object so composed
 * axes (such as `primary: "contrast"` over any `neutral`) evaluate cleanly
 * across all NSH targets.
 */
function resolveVarRefs(vars: KisoNshModeVars): KisoNshModeVars {
  const out: KisoNshModeVars = { ...vars };
  for (const [key, value] of Object.entries(out)) {
    if (typeof value !== "string") continue;
    const match = /^var\(--([\w-]+)\)$/.exec(value.trim());
    if (!match) continue;
    const target = out[match[1]];
    if (typeof target === "string" || typeof target === "number") {
      out[key] = target;
    }
  }
  return out;
}

let activeRadiusOverrides: Record<string, string> = {};
let registeredFontOverrides: Record<string, string> = {};

/** Updates dynamic control & surface radius CSS variables (called by `setKisoAppearance`). */
export function setKisoRadiusOverrides(radii: Record<string, string>) {
  activeRadiusOverrides = { ...radii };
  const opts = currentThemeOptions();
  if (Object.keys(opts).length > 0 || Object.keys(activeRadiusOverrides).length > 0) {
    applyKisoTheme(opts);
  }
}

/**
 * Registers resolved runtime font families (such as bundled `Inter` and Linux
 * Fontconfig-safe `Kiso Mono`) so they persist across subsequent theme updates
 * while still allowing explicit `typeface` overrides (like `"dm-sans"`) to win
 * for sans/heading roles.
 */
export function setKisoRegisteredFonts(fonts: { sans?: string; heading?: string; mono?: string }) {
  const next: Record<string, string> = { ...registeredFontOverrides };
  if (fonts.sans !== undefined) next["font-sans"] = fonts.sans;
  if (fonts.heading !== undefined) next["font-heading"] = fonts.heading;
  if (fonts.mono !== undefined) next["font-mono"] = fonts.mono;
  registeredFontOverrides = next;
  applyKisoTheme(currentThemeOptions());
}

/**
 * Composes a complete NSH `Theme` from Kiso's generated token catalog using
 * the exact CSS cascade order: `base -> registered fonts -> accent -> neutral -> primary -> typeface -> overrides`.
 */
export function composeKisoTheme(options: KisoThemeOptions = {}): KisoNshTheme {
  let themeVars: Record<string, string | number> = {
    ...KISO_NSH_THEMES.base.cssVars.theme,
    ...registeredFontOverrides,
    ...activeRadiusOverrides,
  };
  let lightVars: KisoNshModeVars = mergeModeVars(KISO_NSH_THEMES.base.cssVars.light);
  let darkVars: KisoNshModeVars = mergeModeVars(KISO_NSH_THEMES.base.cssVars.dark);

  const applyDelta = (delta?: {
    theme?: Record<string, string | number>;
    light?: KisoNshModeVars;
    dark?: KisoNshModeVars;
  }) => {
    if (!delta) return;
    if (delta.theme) themeVars = { ...themeVars, ...delta.theme };
    if (delta.light) lightVars = mergeModeVars(lightVars, delta.light);
    if (delta.dark) darkVars = mergeModeVars(darkVars, delta.dark);
  };

  if (options.accent) applyDelta(KISO_NSH_THEMES.accents[options.accent]);
  if (options.neutral && options.neutral !== "default") {
    if (options.neutral === "tinted" && options.accent && KISO_NSH_THEMES.tintedByAccent[options.accent]) {
      applyDelta(KISO_NSH_THEMES.tintedByAccent[options.accent]);
    } else {
      applyDelta(KISO_NSH_THEMES.neutrals[options.neutral]);
    }
  }
  if (options.primary && options.primary !== "accent") applyDelta(KISO_NSH_THEMES.primaries[options.primary]);
  if (options.typeface && options.typeface !== "default") applyDelta(KISO_NSH_THEMES.typefaces[options.typeface]);
  if (options.overrides) applyDelta(options.overrides);

  return {
    cssVars: {
      theme: themeVars,
      light: resolveVarRefs(lightVars),
      dark: resolveVarRefs(darkVars),
    },
  };
}

const currentThemeOptions = signal<KisoThemeOptions>({});

/** Reactive accessor for the currently applied Kiso theme options. */
export const kisoThemeOptions = () => currentThemeOptions();

/** Applies a composed Kiso theme at runtime via `nsh`'s `setTheme`. */
export function applyKisoTheme(options: KisoThemeOptions = {}): KisoNshTheme {
  const composed = composeKisoTheme(options);
  currentThemeOptions.set(options);
  setTheme(composed as unknown as Theme);
  return composed;
}

export function applyOmarchyTheme(colors: OmarchyColors, options: Omit<KisoThemeOptions, "overrides"> = {}): KisoNshTheme {
  const { mode, light, dark } = createOmarchyThemeOverrides(colors);
  const composed = applyKisoTheme({ accent: "aresta", neutral: "aresta", ...options, overrides: { light, dark } });
  setColorScheme(mode);
  return composed;
}

/** Reactive boolean for whether the active appearance is dark. */
export const isDarkMode = () => colorScheme() === "dark";

export interface ThemeControllerOptions extends KisoThemeOptions {
  /** Storage key for persisting color scheme preference (default `"kiso-color-scheme"`). */
  storageKey?: string;
  /** Initial preference before storage loads (default `"system"`). */
  defaultPreference?: KisoColorSchemePreference;
  /** Optional explicit override (e.g. from an env var for deterministic tests). */
  forcedPreference?: "light" | "dark";
}

const VALID_PREFS: readonly KisoColorSchemePreference[] = ["light", "dark", "system"];

/**
 * Creates a reactive theme & appearance controller that syncs color scheme
 * preference with `nsh` (`setColorScheme` + `Storage`) and allows live switching
 * of Kiso axes (`accent`, `neutral`, `primary`, `typeface`).
 */
export function createThemeController(options: ThemeControllerOptions = {}) {
  const storageKey = options.storageKey ?? "kiso-color-scheme";
  const preference = signal<KisoColorSchemePreference>(options.forcedPreference ?? options.defaultPreference ?? "system");
  const accent = signal<KisoAccent>(options.accent ?? "violet");
  const neutral = signal<KisoNeutral>(options.neutral ?? "default");
  const primary = signal<KisoPrimaryStyle>(options.primary ?? "accent");
  const typeface = signal<KisoTypeface>(options.typeface ?? "default");
  const overrides = signal<KisoThemeOptions["overrides"]>(options.overrides);

  const syncTheme = () =>
    applyKisoTheme({
      accent: accent(),
      neutral: neutral(),
      primary: primary(),
      typeface: typeface(),
      overrides: overrides(),
    });

  setColorScheme(preference());
  syncTheme();

  if (!options.forcedPreference) {
    Storage.getItem(storageKey).then(
      (saved) => {
        const valid = VALID_PREFS.find((p) => p === saved);
        if (valid) {
          preference.set(valid);
          setColorScheme(valid);
        }
      },
      () => undefined,
    );
  }

  return {
    preference,
    isDark: isDarkMode,
    accent,
    neutral,
    primary,
    typeface,
    overrides,
    setPreference(next: KisoColorSchemePreference) {
      preference.set(next);
      setColorScheme(next);
      Storage.setItem(storageKey, next).catch(() => undefined);
    },
    setAccent(next: KisoAccent) {
      accent.set(next);
      return syncTheme();
    },
    setNeutral(next: KisoNeutral) {
      neutral.set(next);
      return syncTheme();
    },
    setPrimary(next: KisoPrimaryStyle) {
      primary.set(next);
      return syncTheme();
    },
    setTypeface(next: KisoTypeface) {
      typeface.set(next);
      return syncTheme();
    },
    setOverrides(next: KisoThemeOptions["overrides"]) {
      overrides.set(next);
      return syncTheme();
    },
    syncTheme,
  };
}

export type ThemeController = ReturnType<typeof createThemeController>;
