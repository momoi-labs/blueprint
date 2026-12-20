import { Text, View, type ViewRef } from "nsh";
import { Radio as BaseRadio, RadioGroup as BaseRadioGroup } from "nsh/base";
import { Icon, type KisoIconName } from "../icons";
import {
  KISO_NSH_THEMES,
  type KisoAccent,
  type KisoColorSchemePreference,
} from "../theme";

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
        class={`flex-row rounded-(--radius) border border-border bg-surface overflow-hidden ${props.class ?? ""}`.trim()}
      >
        {props.options.map((opt, idx) => {
          const checked = () => props.value === opt.value;
          return (
            <BaseRadio
              checked={checked()}
              disabled={opt.disabled}
              accessibilityLabel={opt.label}
              onChange={(e) => {
                if (e.checked) props.onChange(opt.value);
              }}
              class={`flex-1 h-8 px-2 flex-row items-center justify-center gap-1.5 focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-40 ${idx > 0 ? "border-l border-border" : ""} ${checked() ? "bg-selected" : "bg-card hover:bg-muted"}`}
            >
              {opt.icon ? <Icon name={opt.icon} size={14} tone={checked() ? "accent" : "muted"} /> : null}
              <Text class={`text-sm ${checked() ? "text-selected-foreground font-medium" : "text-foreground"}`}>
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
              class={`p-3 rounded-(--radius) border gap-1 focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-40 ${checked() ? "border-focus bg-accent-surface" : "border-border bg-card hover:bg-muted"}`}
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
              class={`w-4 h-4 rounded-full border items-center justify-center ${checked() ? "border-primary bg-primary" : "border-border-strong bg-card"}`}
            >
              {checked() ? <View class="w-1.5 h-1.5 rounded-full bg-primary-foreground" /> : null}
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

export interface ThemeSelectorProps {
  value: KisoColorSchemePreference;
  onChange: (next: KisoColorSchemePreference) => void;
  labels?: { light?: string; dark?: string; system?: string };
  accessibilityLabel?: string;
  class?: string;
}

/** Segmented Light / Dark / System selector matching Kiso's `ThemeSelector` contract. */
export function ThemeSelector(props: ThemeSelectorProps) {
  const options: RadioOption<KisoColorSchemePreference>[] = [
    { value: "light", label: props.labels?.light ?? "Light", icon: "sun" },
    { value: "dark", label: props.labels?.dark ?? "Dark", icon: "moon" },
    { value: "system", label: props.labels?.system ?? "System", icon: "monitor" },
  ];
  return (
    <RadioGroup
      variant="segmented"
      accessibilityLabel={props.accessibilityLabel ?? "Theme"}
      value={props.value}
      options={options}
      onChange={props.onChange}
      class={props.class}
    />
  );
}

export interface AccentSelectorProps {
  value: KisoAccent;
  onChange: (next: KisoAccent) => void;
  accents?: readonly KisoAccent[];
  accessibilityLabel?: string;
  class?: string;
}

/** Interactive Kiso accent selector displaying each accent's generated primary swatch. */
export function AccentSelector(props: AccentSelectorProps) {
  const list = props.accents ?? (Object.keys(KISO_NSH_THEMES.accents) as KisoAccent[]);
  return (
    <BaseRadioGroup
      axis="horizontal"
      accessibilityLabel={props.accessibilityLabel ?? "Accent"}
      class={`flex-row flex-wrap gap-1.5 ${props.class ?? ""}`.trim()}
    >
      {list.map((name) => {
        const swatch =
          (KISO_NSH_THEMES.accents[name]?.light?.primary as string | undefined) ??
          (KISO_NSH_THEMES.base.cssVars.light.primary as string);
        const checked = () => props.value === name;
        return (
          <BaseRadio
            checked={checked()}
            accessibilityLabel={name}
            onChange={(e) => {
              if (e.checked) props.onChange(name);
            }}
            class={`h-7 px-2 flex-row items-center gap-1.5 rounded-(--radius) border focus-visible:ring-2 focus-visible:ring-ring ${checked() ? "border-focus bg-accent-surface" : "border-border bg-card hover:bg-muted"}`}
          >
            <View class="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: swatch }} />
            <Text class={`text-sm ${checked() ? "text-foreground font-medium" : "text-muted-foreground"}`}>{name}</Text>
          </BaseRadio>
        );
      })}
    </BaseRadioGroup>
  );
}
