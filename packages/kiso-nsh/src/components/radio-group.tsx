import { colorScheme, Scroll, signal, Text, View, type ViewRef } from "nsh";
import { Button as BaseButton, Radio as BaseRadio, RadioGroup as BaseRadioGroup } from "nsh/base";
import { Icon, type KisoIconName } from "../icons";
import {
  composeKisoTheme,
  kisoThemeOptions,
  KISO_NSH_THEMES,
  type KisoAccent,
  type KisoColorSchemePreference,
  type KisoNeutral,
  type KisoPrimaryStyle,
  type KisoTypeface,
  type ThemeController,
  withoutOmarchyOverrides,
} from "../theme";
import {
  BackgroundPreviewCanvas,
  kisoAppearance,
  PanelPreviewCanvas,
  setKisoAppearance,
  type KisoAppearanceState,
  type KisoAppShellStyle,
  type KisoBackgroundStrength,
  type KisoBackgroundStyle,
  type KisoBorderStyle,
  type KisoBrandBarStyle,
  type KisoCornerMarks,
  type KisoCornerSize,
  type KisoCornerStyle,
  type KisoFrameScope,
  type KisoMarkSize,
  type KisoPanelFill,
  type KisoShadowStyle,
  type KisoVisualStyle,
} from "./appearance";
import { Separator } from "./card";

export interface RadioOption<T extends string = string> {
  value: T;
  label: string;
  description?: string;
  icon?: KisoIconName;
  disabled?: boolean;
}

export type RadioGroupVariant = "standard" | "tile" | "segmented";

export interface RadioGroupProps<T extends string = string> {
  value: T;
  options: readonly RadioOption<T>[];
  variant?: RadioGroupVariant;
  orientation?: "horizontal" | "vertical";
  accessibilityLabel?: string;
  accessibilityDescribedBy?: ViewRef | null;
  testID?: string;
  onChange: (value: T) => void;
  class?: string;
}

/**
 * Kiso RadioGroup supporting `standard`, `tile`, and `segmented` layouts,
 * built on `nsh/base` `RadioGroup` and `Radio`.
 */
export function RadioGroup<T extends string = string>(props: RadioGroupProps<T>) {
  const variant = props.variant ?? "standard";
  const axis = props.orientation ?? (variant === "segmented" ? "horizontal" : "vertical");

  if (variant === "segmented") {
    return (
      <BaseRadioGroup
        testID={props.testID}
        axis="horizontal"
        accessibilityLabel={props.accessibilityLabel}
        accessibilityDescribedBy={props.accessibilityDescribedBy}
        class={`flex-row p-0.5 rounded-lg border border-border bg-muted gap-0.5 ${props.class ?? ""}`.trim()}
      >
        {props.options.map((opt) => {
          const checked = () => props.value === opt.value;
          return (
            <BaseRadio
              checked={checked()}
              disabled={opt.disabled}
              accessibilityLabel={opt.label}
              onChange={(e) => {
                if (e.checked) props.onChange(opt.value);
              }}
              class={`flex-1 h-7 px-2 rounded-md flex-row items-center justify-center gap-1.5 focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-40 ${
                checked() ? "bg-card shadow-xs" : "bg-transparent hover:bg-card/50"
              }`}
            >
              {opt.icon ? <Icon name={opt.icon} size={14} tone={checked() ? "foreground" : "muted"} /> : null}
              <Text class={`text-xs whitespace-nowrap ${checked() ? "text-foreground font-medium" : "text-muted-foreground"}`}>
                {opt.label}
              </Text>
            </BaseRadio>
          );
        })}
      </BaseRadioGroup>
    );
  }

  if (variant === "tile") {
    return (
      <BaseRadioGroup
        testID={props.testID}
        axis={axis}
        accessibilityLabel={props.accessibilityLabel}
        accessibilityDescribedBy={props.accessibilityDescribedBy}
        class={`${axis === "horizontal" ? "flex-row flex-wrap" : "flex-col"} gap-2 ${props.class ?? ""}`.trim()}
      >
        {props.options.map((opt) => {
          const checked = () => props.value === opt.value;
          return (
            <BaseRadio
              checked={checked()}
              disabled={opt.disabled}
              accessibilityLabel={opt.label}
              onChange={(e) => {
                if (e.checked) props.onChange(opt.value);
              }}
              class={`p-3 rounded-(--radius) border gap-1 focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-40 ${
                checked() ? "border-focus bg-accent-surface" : "border-border bg-card hover:bg-muted"
              }`}
            >
              <View class="flex-row items-center gap-2">
                {opt.icon ? <Icon name={opt.icon} size={15} tone={checked() ? "primary" : "muted"} /> : null}
                <Text class="text-base font-medium text-foreground">{opt.label}</Text>
              </View>
              {opt.description ? <Text class="text-sm text-muted-foreground">{opt.description}</Text> : null}
            </BaseRadio>
          );
        })}
      </BaseRadioGroup>
    );
  }

  return (
    <BaseRadioGroup
      testID={props.testID}
      axis={axis}
      accessibilityLabel={props.accessibilityLabel}
      accessibilityDescribedBy={props.accessibilityDescribedBy}
      class={`${axis === "horizontal" ? "flex-row flex-wrap gap-4" : "flex-col gap-2"} ${props.class ?? ""}`.trim()}
    >
      {props.options.map((opt) => {
        const checked = () => props.value === opt.value;
        return (
          <BaseRadio
            checked={checked()}
            disabled={opt.disabled}
            accessibilityLabel={opt.label}
            onChange={(e) => {
              if (e.checked) props.onChange(opt.value);
            }}
            class="flex-row items-center gap-2 focus-visible:ring-2 focus-visible:ring-ring rounded-sm disabled:opacity-40"
          >
            <View
              class={`w-4 h-4 rounded-full border items-center justify-center ${
                checked() ? "border-primary bg-primary" : "border-border-strong bg-card"
              }`}
            >
              {() => (checked() ? <View class="w-1.5 h-1.5 rounded-full bg-primary-foreground" /> : null)}
            </View>
            <View class="gap-0.5">
              <Text class="text-base text-foreground">{opt.label}</Text>
              {opt.description ? <Text class="text-xs text-muted-foreground">{opt.description}</Text> : null}
            </View>
          </BaseRadio>
        );
      })}
    </BaseRadioGroup>
  );
}

/** Miniature forced light/dark UI scene for `ThemeSelector` `variant="cards"` (parity with `kiso-react`). */
function ThemePreviewScene(props: { scheme: "light" | "dark" }) {
  const vars = () => {
    const opts = kisoThemeOptions();
    const composed = composeKisoTheme({
      accent: opts.accent,
      neutral: opts.neutral,
      primary: opts.primary,
    });
    return composed.cssVars[props.scheme];
  };
  const v = (key: string) => String(vars()[key] ?? KISO_NSH_THEMES.base.cssVars[props.scheme][key] ?? "");
  return (
    <View class="flex-1 flex-row min-w-0" style={{ backgroundColor: v("background") }}>
      <View
        class="w-4 px-1 py-1.5 gap-1 border-r"
        style={{ backgroundColor: v("sidebar"), borderColor: v("border") }}
      >
        <View class="h-1.5 w-full rounded-xs" style={{ backgroundColor: v("link") }} />
        <View class="h-1 w-full rounded-xs" style={{ backgroundColor: v("muted-foreground") }} />
        <View class="h-1 w-full rounded-xs" style={{ backgroundColor: v("muted-foreground") }} />
      </View>
      <View class="flex-1 min-w-0">
        <View class="h-3 border-b" style={{ borderColor: v("border") }} />
        <View class="p-1.5 gap-1">
          <View class="h-1.5 w-[80%] rounded-xs" style={{ backgroundColor: v("foreground") }} />
          <View class="h-1 w-[60%] rounded-xs" style={{ backgroundColor: v("muted-foreground") }} />
          <View class="h-2 w-[45%] rounded-xs" style={{ backgroundColor: v("primary") }} />
        </View>
      </View>
    </View>
  );
}

export interface ThemeSelectorProps {
  value: KisoColorSchemePreference;
  onChange: (next: KisoColorSchemePreference) => void;
  /** `"compact"` renders Kiso's single-row `Theme` + `[Monitor | Sun | Moon]` icon toggle; `"cards"` renders 3 miniature scene cards. */
  variant?: "compact" | "cards";
  /** Row label (default `"Theme"`; pass `""` to omit). */
  label?: string;
  labels?: { system?: string; light?: string; dark?: string };
  accessibilityLabel?: string;
  class?: string;
}

const THEME_OPTIONS: readonly {
  value: KisoColorSchemePreference;
  accessibleName: string;
  name: string;
  description: string;
  icon: KisoIconName;
}[] = [
  { value: "system", accessibleName: "Follow system", name: "System", description: "Follow your device", icon: "monitor" },
  { value: "light", accessibleName: "Light theme", name: "Light", description: "Always use light colors", icon: "sun" },
  { value: "dark", accessibleName: "Dark theme", name: "Dark", description: "Always use dark colors", icon: "moon" },
];

/**
 * Kiso `ThemeSelector` with exact visual & behavioral parity to `@momoi-labs/kiso-react`:
 * - `variant="compact"` (default): `Theme` label on the left + recessed 3-icon raised-chip pill track (`System`, `Light`, `Dark`) on the right.
 * - `variant="cards"`: 3 miniature forced-scheme UI preview cards with icon, name, and description.
 */
export function ThemeSelector(props: ThemeSelectorProps) {
  const variant = () => props.variant ?? "compact";
  const rowLabel = () => (props.label === undefined ? "Theme" : props.label);

  if (variant() === "cards") {
    return (
      <View class={`gap-2.5 min-w-0 ${props.class ?? ""}`.trim()}>
        {rowLabel() ? <Text class="text-xs font-medium text-foreground">{rowLabel()}</Text> : null}
        <BaseRadioGroup
          axis="horizontal"
          accessibilityLabel={props.accessibilityLabel ?? "Theme"}
          class="flex-row flex-wrap gap-2.5"
        >
          {THEME_OPTIONS.map((opt) => {
            const checked = () => props.value === opt.value;
            const displayName =
              opt.value === "system"
                ? (props.labels?.system ?? opt.name)
                : opt.value === "light"
                  ? (props.labels?.light ?? opt.name)
                  : (props.labels?.dark ?? opt.name);
            return (
              <BaseRadio
                checked={checked()}
                accessibilityLabel={opt.accessibleName}
                onChange={(e) => {
                  if (e.checked) props.onChange(opt.value);
                }}
                class={`flex-1 min-w-[132px] p-2.5 rounded-(--radius) border gap-2 focus-visible:ring-2 focus-visible:ring-ring ${
                  checked() ? "border-focus bg-accent-surface" : "border-border bg-transparent hover:bg-accent-surface-hover"
                }`}
              >
                <View class="h-16 rounded-(--radius-surface) border border-border overflow-hidden flex-row">
                  {opt.value === "system" ? (
                    <>
                      <ThemePreviewScene scheme="light" />
                      <ThemePreviewScene scheme="dark" />
                    </>
                  ) : (
                    <ThemePreviewScene scheme={opt.value} />
                  )}
                </View>
                <View class="flex-row items-center gap-1.5">
                  <Icon name={opt.icon} size={14} tone={checked() ? "foreground" : "muted"} />
                  <Text class="text-xs font-medium text-foreground">{displayName}</Text>
                </View>
                <Text class="text-xs text-muted-foreground">{opt.description}</Text>
              </BaseRadio>
            );
          })}
        </BaseRadioGroup>
      </View>
    );
  }

  return (
    <View class={`flex-row items-center justify-between gap-2 ${props.class ?? ""}`.trim()}>
      {rowLabel() ? <Text class="text-xs font-medium text-foreground">{rowLabel()}</Text> : null}
      <BaseRadioGroup
        axis="horizontal"
        accessibilityLabel={props.accessibilityLabel ?? "Theme"}
        class="flex-row p-0.5 rounded-lg border border-border bg-muted gap-0.5 shrink-0"
      >
        {THEME_OPTIONS.map((opt) => {
          const checked = () => props.value === opt.value;
          return (
            <BaseRadio
              checked={checked()}
              accessibilityLabel={opt.accessibleName}
              onChange={(e) => {
                if (e.checked) props.onChange(opt.value);
              }}
              class={`w-7 h-7 rounded-md items-center justify-center focus-visible:ring-2 focus-visible:ring-ring ${
                checked() ? "bg-card shadow-xs" : "bg-transparent hover:bg-card/50"
              }`}
            >
              <Icon name={opt.icon} size={14} tone={checked() ? "foreground" : "muted"} />
            </BaseRadio>
          );
        })}
      </BaseRadioGroup>
    </View>
  );
}

/** Official Kiso accent order matching `@momoi-labs/kiso-react`. */
export const KISO_ACCENTS: readonly KisoAccent[] = [
  "violet",
  "terracotta",
  "teal",
  "cobalt",
  "nocturne",
  "tangerine",
  "red",
  "gold",
  "lime",
  "plum",
  "stone",
  "steel",
  "snes",
  "pine",
  "blueprint",
  "aresta",
  "noren",
];

function formatAccentLabel(accent: string): string {
  return accent === "snes" ? "SNES" : `${accent[0].toUpperCase()}${accent.slice(1)}`;
}

export interface AccentSelectorProps {
  value: KisoAccent;
  onChange: (next: KisoAccent) => void;
  accents?: readonly KisoAccent[];
  /** Render Kiso's 120px miniature UI preview below the pills (default `true`). */
  preview?: boolean;
  /** Row label (default `"Accent"`; pass `""` to omit). */
  label?: string;
  /** Optional fixed column count for pills (e.g. `2` inside a narrow settings drawer). */
  columns?: number;
  accessibilityLabel?: string;
  class?: string;
}

/**
 * Interactive Kiso `AccentSelector` matching `@momoi-labs/kiso-react`:
 * rounded-full pills with live light/dark primary swatch + optional 120px miniature UI preview.
 */
export function AccentSelector(props: AccentSelectorProps) {
  const list = () => props.accents ?? KISO_ACCENTS;
  const showPreview = () => props.preview !== false;
  const rowLabel = () => (props.label === undefined ? "Accent" : props.label);

  const swatchColor = (name: KisoAccent) => {
    const scheme = colorScheme() === "dark" ? "dark" : "light";
    return String(
      KISO_NSH_THEMES.accents[name]?.[scheme]?.primary ??
        KISO_NSH_THEMES.base.cssVars[scheme].primary ??
        "",
    );
  };

  const previewVars = () => {
    const scheme = colorScheme() === "dark" ? "dark" : "light";
    const composed = composeKisoTheme({
      accent: props.value,
      neutral: kisoThemeOptions().neutral,
      primary: kisoThemeOptions().primary,
    });
    return composed.cssVars[scheme];
  };
  const pv = (key: string) => {
    const scheme = colorScheme() === "dark" ? "dark" : "light";
    return String(previewVars()[key] ?? KISO_NSH_THEMES.base.cssVars[scheme][key] ?? "");
  };

  const renderPill = (name: KisoAccent, fillWidth: boolean) => {
    const checked = () => props.value === name;
    const label = formatAccentLabel(name);
    return (
      <BaseButton
        selected={checked()}
        accessibilityLabel={label}
        onPress={() => props.onChange(name)}
        class={`${fillWidth ? "flex-1 min-w-0 justify-start" : ""} h-7 px-2.5 flex-row items-center gap-1.5 rounded-full border focus-visible:ring-2 focus-visible:ring-ring ${
          checked()
            ? "border-link bg-accent-surface"
            : "border-border bg-card hover:bg-accent-surface"
        }`.trim()}
      >
        <View class="w-3 h-3 rounded-full shrink-0" style={{ backgroundColor: swatchColor(name) }} />
        <Text class={`text-xs truncate ${checked() ? "text-foreground font-medium" : "text-muted-foreground"}`}>
          {label}
        </Text>
      </BaseButton>
    );
  };

  const renderPills = () => {
    const items = list();
    if (props.columns && props.columns > 1) {
      const cols = props.columns;
      const rows: KisoAccent[][] = [];
      for (let i = 0; i < items.length; i += cols) {
        rows.push(items.slice(i, i + cols));
      }
      return (
        <View role="group" accessibilityLabel={props.accessibilityLabel ?? "Accent"} class="gap-1.5">
          {rows.map((row) => (
            <View class="flex-row gap-1.5">
              {row.map((name) => renderPill(name, true))}
              {row.length < cols ? <View class="flex-1" /> : null}
            </View>
          ))}
        </View>
      );
    }
    return (
      <View
        role="group"
        accessibilityLabel={props.accessibilityLabel ?? "Accent"}
        class="flex-row flex-wrap gap-1.5"
      >
        {items.map((name) => renderPill(name, false))}
      </View>
    );
  };

  return (
    <View class={`gap-2 min-w-0 ${props.class ?? ""}`.trim()}>
      {rowLabel() ? <Text class="text-xs font-medium text-foreground">{rowLabel()}</Text> : null}
      {renderPills()}
      {() =>
        showPreview() ? (
          <View
            class="h-[120px] rounded-lg border border-border overflow-hidden flex-row"
            style={{ backgroundColor: pv("background") }}
          >
            <View
              class="w-1/4 p-2.5 gap-2 border-r"
              style={{ backgroundColor: pv("sidebar"), borderColor: pv("border") }}
            >
              <View class="h-1.5 w-[70%] rounded-xs" style={{ backgroundColor: pv("border-strong") }} />
              <View class="h-1.5 w-[85%] rounded-xs" style={{ backgroundColor: pv("link") }} />
              <View class="h-1.5 w-[70%] rounded-xs" style={{ backgroundColor: pv("border-strong") }} />
              <View class="h-1.5 w-[65%] rounded-xs" style={{ backgroundColor: pv("border-strong") }} />
            </View>
            <View class="flex-1 p-3 gap-2">
              <View class="h-2.5 w-[55%] rounded-xs opacity-80" style={{ backgroundColor: pv("foreground") }} />
              <View class="h-1.5 w-[80%] rounded-xs" style={{ backgroundColor: pv("muted-foreground") }} />
              <View class="h-1.5 w-[40%] rounded-xs" style={{ backgroundColor: pv("link") }} />
              <View class="flex-row gap-2 pt-0.5">
                <View class="h-5 w-14 rounded-xs" style={{ backgroundColor: pv("primary") }} />
                <View
                  class="h-5 w-11 rounded-xs border"
                  style={{ backgroundColor: pv("card"), borderColor: pv("border-strong") }}
                />
              </View>
              <View class="h-3.5 w-full rounded-xs" style={{ backgroundColor: pv("selected") }} />
            </View>
          </View>
        ) : null
      }
    </View>
  );
}

export interface KisoAppearancePreset {
  id: string;
  label: string;
  accent: KisoAccent;
  neutral: KisoNeutral;
  primary?: KisoPrimaryStyle;
  typeface?: KisoTypeface;
  appearance: Partial<KisoAppearanceState>;
}

/** Official Kiso Gallery compositions (1:1 with `apps/kiso-gallery/src/appearance.tsx`) plus Keiko's production preset. */
export const KISO_APPEARANCE_PRESETS: readonly KisoAppearancePreset[] = [
  {
    id: "kiso-classic",
    label: "Kiso classic",
    accent: "violet",
    neutral: "default",
    primary: "accent",
    typeface: "default",
    appearance: {
      background: "solid",
      backgroundStrength: "quiet",
      corners: "square",
      cornerSize: "medium",
      cornerMarks: "none",
      markSize: "medium",
      shadow: "soft",
      borders: "solid",
      outerBorders: "inherit",
      outerCorners: "inherit",
      outerMarks: "inherit",
      outerShadow: "inherit",
      frameScope: "panels",
      panelFill: "solid",
      brandBar: "compact",
      appShell: "default",
      visualStyle: "default",
    },
  },
  {
    id: "momoi-signature",
    label: "Momoi signature",
    accent: "violet",
    neutral: "default",
    primary: "accent",
    typeface: "default",
    appearance: {
      background: "momoi-repeat",
      backgroundStrength: "quiet",
      corners: "asym",
      cornerSize: "medium",
      cornerMarks: "none",
      markSize: "medium",
      shadow: "soft",
      borders: "solid",
      outerBorders: "inherit",
      outerCorners: "asym",
      outerMarks: "inherit",
      outerShadow: "inherit",
      frameScope: "panels",
      panelFill: "translucent",
      brandBar: "full",
      appShell: "inset",
      visualStyle: "default",
    },
  },
  {
    id: "snes",
    label: "SNES",
    accent: "violet",
    neutral: "snes",
    primary: "accent",
    typeface: "default",
    appearance: {
      background: "glow",
      backgroundStrength: "quiet",
      corners: "rounded",
      cornerSize: "large",
      cornerMarks: "none",
      markSize: "medium",
      shadow: "soft",
      borders: "solid",
      outerBorders: "none",
      outerCorners: "square",
      outerMarks: "none",
      outerShadow: "none",
      frameScope: "all",
      panelFill: "glass",
      brandBar: "compact",
      appShell: "inset",
      visualStyle: "default",
    },
  },
  {
    id: "keiko",
    label: "Keiko (Pine)",
    accent: "pine",
    neutral: "snes",
    primary: "accent",
    typeface: "default",
    appearance: {
      background: "momoi-repeat",
      backgroundStrength: "quiet",
      corners: "rounded",
      cornerSize: "small",
      cornerMarks: "none",
      markSize: "medium",
      shadow: "soft",
      borders: "solid",
      outerBorders: "inherit",
      outerCorners: "inherit",
      outerMarks: "inherit",
      outerShadow: "inherit",
      frameScope: "panels",
      panelFill: "translucent",
      brandBar: "full",
      appShell: "inset",
      visualStyle: "default",
    },
  },
  {
    id: "blueprint",
    label: "Blueprint",
    accent: "cobalt",
    neutral: "tinted",
    primary: "accent",
    typeface: "default",
    appearance: {
      background: "construction",
      backgroundStrength: "quiet",
      corners: "square",
      cornerSize: "medium",
      cornerMarks: "ticks",
      markSize: "medium",
      shadow: "none",
      borders: "solid",
      outerBorders: "solid",
      outerCorners: "inherit",
      outerMarks: "inherit",
      outerShadow: "inherit",
      frameScope: "all",
      panelFill: "solid",
      brandBar: "compact",
      appShell: "inset",
      visualStyle: "default",
    },
  },
  {
    id: "drawing-plate",
    label: "Drawing plate",
    accent: "terracotta",
    neutral: "default",
    primary: "accent",
    typeface: "default",
    appearance: {
      background: "fibers",
      backgroundStrength: "visible",
      corners: "square",
      cornerSize: "medium",
      cornerMarks: "none",
      markSize: "medium",
      shadow: "hard",
      borders: "solid",
      outerBorders: "double",
      outerCorners: "inherit",
      outerMarks: "ticks",
      outerShadow: "inherit",
      frameScope: "panels",
      panelFill: "solid",
      brandBar: "compact",
      appShell: "inset",
      visualStyle: "editorial",
    },
  },
  {
    id: "drafting-sheet",
    label: "Drafting sheet",
    accent: "violet",
    neutral: "zinc",
    primary: "accent",
    typeface: "dm-sans",
    appearance: {
      background: "dots",
      backgroundStrength: "quiet",
      corners: "square",
      cornerSize: "medium",
      cornerMarks: "none",
      markSize: "small",
      shadow: "none",
      borders: "solid",
      outerBorders: "inherit",
      outerCorners: "inherit",
      outerMarks: "ticks",
      outerShadow: "inherit",
      frameScope: "panels",
      panelFill: "solid",
      brandBar: "compact",
      appShell: "inset",
      visualStyle: "default",
    },
  },
  {
    id: "pixel-workshop",
    label: "Pixel workshop",
    accent: "violet",
    neutral: "default",
    primary: "accent",
    typeface: "default",
    appearance: {
      background: "dots",
      backgroundStrength: "quiet",
      corners: "square",
      cornerSize: "medium",
      cornerMarks: "none",
      markSize: "medium",
      shadow: "hard",
      borders: "rail",
      outerBorders: "solid",
      outerCorners: "pixel",
      outerMarks: "brackets",
      outerShadow: "inherit",
      frameScope: "panels",
      panelFill: "solid",
      brandBar: "compact",
      appShell: "inset",
      visualStyle: "default",
    },
  },
  {
    id: "manga-board",
    label: "Manga board",
    accent: "violet",
    neutral: "default",
    primary: "contrast",
    typeface: "default",
    appearance: {
      background: "screentone",
      backgroundStrength: "quiet",
      corners: "square",
      cornerSize: "medium",
      cornerMarks: "none",
      markSize: "medium",
      shadow: "hard",
      borders: "solid",
      outerBorders: "manga",
      outerCorners: "inherit",
      outerMarks: "diagonal",
      outerShadow: "inherit",
      frameScope: "all",
      panelFill: "solid",
      brandBar: "compact",
      appShell: "inset",
      visualStyle: "default",
    },
  },
  {
    id: "brush-study",
    label: "Brush study",
    accent: "violet",
    neutral: "default",
    primary: "accent",
    typeface: "default",
    appearance: {
      background: "fibers",
      backgroundStrength: "quiet",
      corners: "rounded",
      cornerSize: "small",
      cornerMarks: "none",
      markSize: "medium",
      shadow: "soft",
      borders: "solid",
      outerBorders: "brush",
      outerCorners: "inherit",
      outerMarks: "inherit",
      outerShadow: "inherit",
      frameScope: "panels",
      panelFill: "solid",
      brandBar: "compact",
      appShell: "inset",
      visualStyle: "editorial",
    },
  },
  {
    id: "pg-probe",
    label: "pg-probe",
    accent: "gold",
    neutral: "zinc",
    primary: "contrast",
    typeface: "dm-sans",
    appearance: {
      background: "solid",
      backgroundStrength: "quiet",
      corners: "rounded",
      cornerSize: "small",
      cornerMarks: "none",
      markSize: "medium",
      shadow: "none",
      borders: "solid",
      outerBorders: "inherit",
      outerCorners: "inherit",
      outerMarks: "inherit",
      outerShadow: "inherit",
      frameScope: "all",
      panelFill: "solid",
      brandBar: "compact",
      appShell: "default",
      visualStyle: "default",
    },
  },
  {
    id: "pixel-everywhere",
    label: "Pixel everywhere",
    accent: "violet",
    neutral: "default",
    primary: "accent",
    typeface: "default",
    appearance: {
      background: "checker",
      backgroundStrength: "quiet",
      corners: "pixel",
      cornerSize: "small",
      cornerMarks: "ticks",
      markSize: "medium",
      shadow: "hard",
      borders: "solid",
      outerBorders: "inherit",
      outerCorners: "inherit",
      outerMarks: "inherit",
      outerShadow: "inherit",
      frameScope: "all",
      panelFill: "solid",
      brandBar: "compact",
      appShell: "inset",
      visualStyle: "editorial",
    },
  },
  {
    id: "aresta",
    label: "Aresta",
    accent: "aresta",
    neutral: "aresta",
    primary: "accent",
    typeface: "default",
    appearance: {
      background: "solid",
      backgroundStrength: "quiet",
      corners: "rounded",
      cornerSize: "medium",
      cornerMarks: "none",
      markSize: "medium",
      shadow: "none",
      borders: "solid",
      outerBorders: "inherit",
      outerCorners: "inherit",
      outerMarks: "inherit",
      outerShadow: "inherit",
      frameScope: "panels",
      panelFill: "solid",
      brandBar: "compact",
      appShell: "default",
      visualStyle: "aresta",
    },
  },
];

function matchesPreset(preset: KisoAppearancePreset, controller: ThemeController, app: KisoAppearanceState): boolean {
  if (controller.accent() !== preset.accent) return false;
  if (controller.neutral() !== preset.neutral) return false;
  if (preset.primary && controller.primary() !== preset.primary) return false;
  if (preset.typeface && controller.typeface() !== preset.typeface) return false;
  for (const [k, v] of Object.entries(preset.appearance)) {
    if (app[k as keyof KisoAppearanceState] !== v) return false;
  }
  return true;
}

/** Reactive name of the matching Kiso preset (`"Kiso classic"`, `"Keiko (Pine)"`, ..., or `"Custom"`). */
export function activeAppearancePresetName(controller: ThemeController): string {
  const app = kisoAppearance();
  const match = KISO_APPEARANCE_PRESETS.find((preset) => matchesPreset(preset, controller, app));
  return match?.label ?? "Custom";
}

function SegmentedSetting<T extends string>(props: {
  label: string;
  value: T;
  options: readonly { value: T; label: string }[];
  onChange: (next: T) => void;
}) {
  return (
    <View class="gap-1.5">
      <Text class="text-xs font-medium text-foreground">{props.label}</Text>
      <View
        role="group"
        accessibilityLabel={props.label}
        class="flex-row flex-wrap p-0.5 rounded-lg border border-border bg-muted gap-0.5"
      >
        {props.options.map((opt) => {
          const active = () => props.value === opt.value;
          return (
            <BaseButton
              selected={active()}
              accessibilityLabel={`${props.label}: ${opt.label}`}
              onPress={() => props.onChange(opt.value)}
              class={`flex-1 min-w-[54px] h-7 px-2 rounded-md items-center justify-center focus-visible:ring-2 focus-visible:ring-ring ${
                active() ? "bg-card shadow-xs" : "bg-transparent hover:bg-card/50"
              }`}
            >
              <Text class={`text-xs whitespace-nowrap ${active() ? "text-foreground font-medium" : "text-muted-foreground"}`}>
                {opt.label}
              </Text>
            </BaseButton>
          );
        })}
      </View>
    </View>
  );
}

type LookTabId = "look" | "frame" | "canvas";

export interface AppearanceSettingsProps {
  controller: ThemeController;
  /** Optional subset of accents (omit to show all 15 Kiso accents). */
  accents?: readonly KisoAccent[];
  /** Show curated one-click presets (`Kiso classic`, `Keiko (Pine)`, `Momoi signature`, `SNES`, `Blueprint`, `Manga board`, `Pixel workshop`). */
  showPresets?: boolean;
  class?: string;
}

/**
 * Full Kiso Look & Appearance configurator matching Kiso Gallery (`Look` / `Frame` / `Canvas` tabs):
 * visual preset cards, compact ThemeSelector, 15 accents, neutrals, primary action, typeface,
 * visual style, inset frame, brand bar, visual border/corner/background previews, and strength.
 */
export function AppearanceSettings(props: AppearanceSettingsProps) {
  const activeTab = signal<LookTabId>("look");
  const app = () => kisoAppearance();

  const applyPreset = (preset: KisoAppearancePreset) => {
    props.controller.setAccent(preset.accent);
    props.controller.setNeutral(preset.neutral);
    props.controller.setPrimary(preset.primary ?? "accent");
    props.controller.setTypeface(preset.typeface ?? "default");
    props.controller.setOverrides(withoutOmarchyOverrides(props.controller.overrides()));
    setKisoAppearance(preset.appearance);
  };

  const tabItems: readonly { id: LookTabId; label: string; icon: KisoIconName }[] = [
    { id: "look", label: "Look", icon: "sliders-horizontal" },
    { id: "frame", label: "Frame", icon: "layout-grid" },
    { id: "canvas", label: "Canvas", icon: "layers" },
  ];

  const borderOptions: readonly { value: KisoBorderStyle; label: string }[] = [
    { value: "solid", label: "Solid" },
    { value: "none", label: "None" },
    { value: "rail", label: "Side rail" },
    { value: "dash", label: "Dashed" },
    { value: "double", label: "Double" },
    { value: "base", label: "Weighted base" },
    { value: "offset", label: "Offset" },
    { value: "manga", label: "Manga panel" },
    { value: "brush", label: "Brush frame" },
  ];

  const cornerOptions: readonly { value: KisoCornerStyle; label: string }[] = [
    { value: "square", label: "Square" },
    { value: "rounded", label: "Rounded" },
    { value: "asym", label: "Asymmetric" },
    { value: "pixel", label: "Pixel classic" },
  ];

  const markOptions: readonly { value: KisoCornerMarks; label: string }[] = [
    { value: "none", label: "None" },
    { value: "ticks", label: "Original ticks" },
    { value: "brackets", label: "Outer brackets" },
    { value: "arcs", label: "Curved brackets" },
    { value: "diagonal", label: "Diagonal ticks" },
  ];

  const pixelCompatibleBorder = (b: KisoBorderStyle) =>
    b === "solid" || b === "hairline" || b === "none" || b === "manga" || b === "brush";
  const isExpressive = (b: KisoBorderStyle) => b === "manga" || b === "brush";
  const incompatibleMark = (m: KisoCornerMarks, b: KisoBorderStyle, c: KisoCornerStyle) =>
    (m === "arcs" && (isExpressive(b) || c === "pixel")) || (m === "brackets" && b === "brush");

  const backgroundOptions: readonly { value: KisoBackgroundStyle; label: string }[] = [
    { value: "solid", label: "Solid" },
    { value: "dots", label: "Dot grid" },
    { value: "grid", label: "Fine grid" },
    { value: "crosses", label: "Cross grid" },
    { value: "construction", label: "Construction" },
    { value: "guides", label: "Drawing guides" },
    { value: "fibers", label: "Paper fibers" },
    { value: "hatch", label: "Fine hatch" },
    { value: "masu", label: "Masu fretwork" },
    { value: "koshi", label: "Koshi lattice" },
    { value: "ajiro", label: "Ajiro herringbone" },
    { value: "weave", label: "Basketweave" },
    { value: "momoi", label: "Momoi watermark" },
    { value: "momoi-repeat", label: "Momoi repeat" },
    { value: "enso", label: "Kiso enso" },
    { value: "checker", label: "Checker" },
    { value: "glow", label: "Glow" },
    { value: "stripes", label: "Stripes" },
    { value: "rings", label: "Rings" },
    { value: "screentone", label: "Screentone" },
  ];

  const renderTwoColGrid = <T,>(items: readonly T[], renderCell: (item: T) => ReturnType<typeof View>) => {
    const rows: T[][] = [];
    for (let i = 0; i < items.length; i += 2) {
      rows.push(items.slice(i, i + 2));
    }
    return (
      <View class="gap-1.5">
        {rows.map((row) => (
          <View class="flex-row gap-1.5">
            {row.map((item) => (
              <View class="flex-1 min-w-0">{renderCell(item)}</View>
            ))}
            {row.length < 2 ? <View class="flex-1" /> : null}
          </View>
        ))}
      </View>
    );
  };

  return (
    <View class={`flex-1 min-h-0 gap-3 ${props.class ?? ""}`.trim()}>
      {/* Tab strip matching Kiso Gallery LookSettings */}
      <View role="tablist" accessibilityLabel="Appearance groups" class="flex-row border-b border-border gap-1 shrink-0">
        {tabItems.map((tab) => {
          const selected = () => activeTab() === tab.id;
          return (
            <BaseButton
              role="tab"
              selected={selected()}
              accessibilityLabel={tab.label}
              onPress={() => activeTab.set(tab.id)}
              class={`flex-1 h-9 px-2 flex-row items-center justify-center gap-1.5 border-b-2 focus-visible:ring-2 focus-visible:ring-ring ${
                selected() ? "border-primary" : "border-transparent hover:bg-muted"
              }`}
            >
              <Icon name={tab.icon} size={14} tone={selected() ? "primary" : "muted"} />
              <Text class={`text-xs ${selected() ? "text-foreground font-semibold" : "text-muted-foreground"}`}>
                {tab.label}
              </Text>
            </BaseButton>
          );
        })}
      </View>

      <Scroll class="flex-1 min-h-0">
        {() => {
          const tab = activeTab();
          if (tab === "frame") {
            return (
              <View class="gap-4 pb-4">
                <SegmentedSetting<KisoAppShellStyle>
                  label="Application frame"
                  value={app().appShell}
                  options={[
                    { value: "default", label: "Default" },
                    { value: "inset", label: "Inset" },
                  ]}
                  onChange={(appShell) => setKisoAppearance({ appShell })}
                />

                <SegmentedSetting<KisoBrandBarStyle>
                  label="Brand bar"
                  value={app().brandBar}
                  options={[
                    { value: "compact", label: "Compact" },
                    { value: "full", label: "Full row" },
                  ]}
                  onChange={(brandBar) => setKisoAppearance({ brandBar })}
                />

                <Separator />

                <View class="gap-2">
                  <Text class="text-xs font-medium text-foreground">Border style</Text>
                  {renderTwoColGrid(borderOptions, (opt) => {
                    const active = () =>
                      app().borders === opt.value || (opt.value === "solid" && app().borders === "hairline");
                    const disabled = () => app().corners === "pixel" && !pixelCompatibleBorder(opt.value);
                    return (
                      <BaseButton
                        selected={active()}
                        disabled={disabled()}
                        accessibilityLabel={`Border style: ${opt.label}`}
                        onPress={() => setKisoAppearance({ borders: opt.value })}
                        class={`w-full p-1.5 rounded-md border flex-row items-center gap-2 focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-40 ${
                          active() ? "border-focus bg-accent-surface" : "border-transparent bg-card hover:bg-accent-surface-hover"
                        }`}
                      >
                        <PanelPreviewCanvas border={opt.value} width={44} height={32} />
                        <Text class={`text-xs leading-tight flex-1 ${active() ? "text-foreground font-medium" : "text-muted-foreground"}`}>
                          {opt.label}
                        </Text>
                      </BaseButton>
                    );
                  })}
                </View>

                <SegmentedSetting<KisoShadowStyle>
                  label="Panel shadow"
                  value={app().shadow === "auto" ? "soft" : app().shadow}
                  options={[
                    { value: "none", label: "None" },
                    { value: "soft", label: "Soft" },
                    { value: "hard", label: "Hard" },
                  ]}
                  onChange={(shadow) => setKisoAppearance({ shadow })}
                />

                {() =>
                  !isExpressive(app().borders) ? (
                    <View class="gap-2">
                      <Text class="text-xs font-medium text-foreground">Corner type</Text>
                      {renderTwoColGrid(cornerOptions, (opt) => {
                        const active = () => app().corners === opt.value;
                        const disabled = () => opt.value === "pixel" && !pixelCompatibleBorder(app().borders);
                        return (
                          <BaseButton
                            selected={active()}
                            disabled={disabled()}
                            accessibilityLabel={`Corner type: ${opt.label}`}
                            onPress={() =>
                              setKisoAppearance({
                                corners: opt.value,
                                ...(opt.value !== "square" && app().cornerSize === "off" ? { cornerSize: "medium" } : {}),
                              })
                            }
                            class={`w-full p-1.5 rounded-md border flex-row items-center gap-2 focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-40 ${
                              active() ? "border-focus bg-accent-surface" : "border-transparent bg-card hover:bg-accent-surface-hover"
                            }`}
                          >
                            <PanelPreviewCanvas corner={opt.value} width={44} height={32} />
                            <Text class={`text-xs leading-tight flex-1 ${active() ? "text-foreground font-medium" : "text-muted-foreground"}`}>
                              {opt.label}
                            </Text>
                          </BaseButton>
                        );
                      })}
                    </View>
                  ) : null
                }

                {() =>
                  !isExpressive(app().borders) && app().corners !== "square" ? (
                    <SegmentedSetting<KisoCornerSize>
                      label="Corner size"
                      value={app().cornerSize === "off" ? "medium" : app().cornerSize}
                      options={[
                        { value: "small", label: "Small" },
                        { value: "medium", label: "Medium" },
                        { value: "large", label: "Large" },
                      ]}
                      onChange={(cornerSize) => setKisoAppearance({ cornerSize })}
                    />
                  ) : null
                }

                <Separator />

                <View class="gap-2">
                  <Text class="text-xs font-medium text-foreground">Corner marks</Text>
                  {renderTwoColGrid(markOptions, (opt) => {
                    const active = () => app().cornerMarks === opt.value;
                    const disabled = () => incompatibleMark(opt.value, app().borders, app().corners);
                    return (
                      <BaseButton
                        selected={active()}
                        disabled={disabled()}
                        accessibilityLabel={`Corner marks: ${opt.label}`}
                        onPress={() => setKisoAppearance({ cornerMarks: opt.value })}
                        class={`w-full p-1.5 rounded-md border flex-row items-center gap-2 focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-40 ${
                          active() ? "border-focus bg-accent-surface" : "border-transparent bg-card hover:bg-accent-surface-hover"
                        }`}
                      >
                        <PanelPreviewCanvas
                          cornerMarks={opt.value}
                          corner={opt.value === "arcs" ? "rounded" : "square"}
                          width={44}
                          height={32}
                        />
                        <Text class={`text-xs leading-tight flex-1 ${active() ? "text-foreground font-medium" : "text-muted-foreground"}`}>
                          {opt.label}
                        </Text>
                      </BaseButton>
                    );
                  })}
                </View>

                {() =>
                  app().cornerMarks !== "none" ? (
                    <SegmentedSetting<KisoMarkSize>
                      label="Mark size"
                      value={app().markSize}
                      options={[
                        { value: "small", label: "Small" },
                        { value: "medium", label: "Medium" },
                        { value: "large", label: "Large" },
                      ]}
                      onChange={(markSize) => setKisoAppearance({ markSize })}
                    />
                  ) : null
                }

                <SegmentedSetting<KisoFrameScope>
                  label="Frame scope"
                  value={app().frameScope}
                  options={[
                    { value: "panels", label: "Panels" },
                    { value: "all", label: "All controls" },
                  ]}
                  onChange={(frameScope) => setKisoAppearance({ frameScope })}
                />

                <SegmentedSetting<KisoPanelFill>
                  label="Panel fill"
                  value={app().panelFill}
                  options={[
                    { value: "solid", label: "Solid" },
                    { value: "translucent", label: "Translucent" },
                    { value: "glass", label: "Glass" },
                  ]}
                  onChange={(panelFill) => setKisoAppearance({ panelFill })}
                />
              </View>
            );
          }

          if (tab === "canvas") {
            return (
              <View class="gap-4 pb-4">
                <View class="gap-2">
                  <Text class="text-xs font-medium text-foreground">Canvas background</Text>
                  {renderTwoColGrid(backgroundOptions, (opt) => {
                    const active = () => app().background === opt.value;
                    return (
                      <BaseButton
                        selected={active()}
                        accessibilityLabel={`Canvas background: ${opt.label}`}
                        onPress={() => setKisoAppearance({ background: opt.value })}
                        class={`w-full p-1.5 rounded-md border flex-row items-center gap-2 focus-visible:ring-2 focus-visible:ring-ring ${
                          active() ? "border-focus bg-accent-surface" : "border-transparent bg-card hover:bg-accent-surface-hover"
                        }`}
                      >
                        <BackgroundPreviewCanvas background={opt.value} strength={app().backgroundStrength} width={44} height={32} />
                        <Text class={`text-xs leading-tight flex-1 ${active() ? "text-foreground font-medium" : "text-muted-foreground"}`}>
                          {opt.label}
                        </Text>
                      </BaseButton>
                    );
                  })}
                </View>

                <SegmentedSetting<KisoBackgroundStrength>
                  label="Background strength"
                  value={app().backgroundStrength}
                  options={[
                    { value: "quiet", label: "Quiet" },
                    { value: "visible", label: "Visible" },
                  ]}
                  onChange={(backgroundStrength) => setKisoAppearance({ backgroundStrength })}
                />
              </View>
            );
          }

          // Default tab: "look" (Presets + Theme + Colors & Type)
          return (
            <View class="gap-4 pb-4">
              {props.showPresets !== false ? (
                <View class="gap-2">
                  <View class="flex-row items-center justify-between gap-2">
                    <Text class="text-[11px] font-semibold tracking-wider text-muted-foreground">PRESETS</Text>
                    <Text class="text-xs text-muted-foreground">
                      {() => `Current: ${activeAppearancePresetName(props.controller)}`}
                    </Text>
                  </View>
                  {renderTwoColGrid(KISO_APPEARANCE_PRESETS, (preset) => {
                    const selected = () => matchesPreset(preset, props.controller, app());
                    return (
                      <BaseButton
                        selected={selected()}
                        accessibilityLabel={`Preset: ${preset.label}`}
                        onPress={() => applyPreset(preset)}
                        class={`w-full p-1.5 rounded-md border flex-row items-center gap-2 focus-visible:ring-2 focus-visible:ring-ring ${
                          selected() ? "border-focus bg-accent-surface" : "border-transparent bg-card hover:bg-accent-surface-hover"
                        }`}
                      >
                        <PanelPreviewCanvas
                          accent={preset.accent}
                          neutral={preset.neutral}
                          background={preset.appearance.background}
                          border={preset.appearance.borders}
                          corner={preset.appearance.corners}
                          cornerSize={preset.appearance.cornerSize}
                          cornerMarks={preset.appearance.cornerMarks}
                          shadow={preset.appearance.shadow}
                          width={38}
                          height={28}
                        />
                        <Text class={`text-xs leading-tight flex-1 ${selected() ? "text-foreground font-medium" : "text-foreground"}`}>
                          {preset.label}
                        </Text>
                        {() => (selected() ? <Icon name="check" size={12} tone="primary" /> : null)}
                      </BaseButton>
                    );
                  })}
                </View>
              ) : null}

              <Separator />

              <ThemeSelector
                variant="compact"
                value={props.controller.preference()}
                onChange={(pref) => props.controller.setPreference(pref)}
              />

              <Separator />

              <View class="gap-3">
                <Text class="text-[11px] font-semibold tracking-wider text-muted-foreground">COLORS AND TYPE</Text>
                <AccentSelector
                  preview={false}
                  columns={2}
                  value={props.controller.accent()}
                  accents={props.accents}
                  onChange={(a) => props.controller.setAccent(a)}
                />

                <SegmentedSetting<KisoNeutral>
                  label="Neutral"
                  value={props.controller.neutral()}
                  options={[
                    { value: "default", label: "Warm" },
                    { value: "zinc", label: "Zinc" },
                    { value: "snes", label: "SNES" },
                    { value: "polygon", label: "Polygon" },
                    { value: "tinted", label: "Tinted" },
                    { value: "aresta", label: "Aresta" },
                  ]}
                  onChange={(n) => props.controller.setNeutral(n)}
                />

                <SegmentedSetting<KisoPrimaryStyle>
                  label="Primary action"
                  value={props.controller.primary()}
                  options={[
                    { value: "accent", label: "Accent" },
                    { value: "contrast", label: "Contrast" },
                  ]}
                  onChange={(p) => props.controller.setPrimary(p)}
                />

                <SegmentedSetting<KisoTypeface>
                  label="Typeface"
                  value={props.controller.typeface()}
                  options={[
                    { value: "default", label: "Inter" },
                    { value: "dm-sans", label: "DM Sans" },
                  ]}
                  onChange={(t) => props.controller.setTypeface(t)}
                />

                <SegmentedSetting<KisoVisualStyle>
                  label="Visual style"
                  value={app().visualStyle}
                  options={[
                    { value: "default", label: "Default" },
                    { value: "editorial", label: "Editorial" },
                    { value: "aresta", label: "Aresta" },
                  ]}
                  onChange={(visualStyle) => setKisoAppearance({ visualStyle })}
                />
              </View>
            </View>
          );
        }}
      </Scroll>
    </View>
  );
}
