import { signal, Text, View, type InputRef, type JSX, type ViewRef } from "nsh";
import { Input as BaseInput } from "nsh/base";
import { Icon } from "../icons";
import { IconButton } from "./button";

export interface LabelProps {
  children: string;
  required?: boolean;
  class?: string;
}

export function Label(props: LabelProps) {
  return (
    <View class={`flex-row items-center gap-1 ${props.class ?? ""}`.trim()}>
      <Text class="text-sm font-medium text-foreground">{props.children}</Text>
      {props.required ? <Text class="text-sm text-danger">*</Text> : null}
    </View>
  );
}

export interface HelperTextProps {
  children: string;
  ref?: (node: ViewRef) => void;
  class?: string;
}

export function HelperText(props: HelperTextProps) {
  return (
    <View ref={props.ref}>
      <Text class={`text-xs text-muted-foreground ${props.class ?? ""}`.trim()}>{props.children}</Text>
    </View>
  );
}

export interface ValidationMessageProps {
  children: string;
  tone?: "danger" | "warning" | "success";
  ref?: (node: ViewRef) => void;
  class?: string;
}

export function ValidationMessage(props: ValidationMessageProps) {
  const tone = props.tone ?? "danger";
  const textClass = tone === "success" ? "text-success" : tone === "warning" ? "text-warning" : "text-danger";
  const iconName = tone === "success" ? "circle-check" : tone === "warning" ? "triangle-alert" : "circle-alert";
  return (
    <View ref={props.ref} role="alert" class="flex-row items-center gap-1.5">
      <Icon name={iconName} size={13} tone={tone} />
      <Text class={`text-xs font-medium ${textClass} ${props.class ?? ""}`.trim()}>{props.children}</Text>
    </View>
  );
}

export interface InputProps {
  value?: string;
  defaultValue?: string;
  placeholder?: string;
  disabled?: boolean;
  readonly?: boolean;
  invalid?: boolean;
  masked?: boolean;
  accessibilityLabel?: string;
  accessibilityDescribedBy?: ViewRef | null;
  testID?: string;
  onChange?: (value: string) => void;
  onSubmit?: (text: string) => void;
  ref?: (node: InputRef) => void;
  class?: string;
}

/** Single-line text input styled with Kiso field tokens. */
export function Input(props: InputProps) {
  return (
    <BaseInput
      ref={props.ref}
      testID={props.testID}
      value={props.value}
      defaultValue={props.defaultValue}
      placeholder={props.placeholder}
      disabled={props.disabled}
      readonly={props.readonly}
      masked={props.masked}
      accessibilityLabel={props.accessibilityLabel}
      accessibilityDescribedBy={props.accessibilityDescribedBy ?? undefined}
      onChange={props.onChange ? (e) => props.onChange?.(e.value) : undefined}
      onSubmit={props.onSubmit ? (e) => props.onSubmit?.(e.text) : undefined}
      class={`h-9 px-3 rounded-(--radius) border text-base text-foreground placeholder:text-subtle-foreground focus:ring-2 focus:ring-ring disabled:bg-disabled-surface disabled:text-disabled ${props.invalid ? "border-danger" : "border-input hover:border-border-strong"} bg-card ${props.class ?? ""}`.trim()}
    />
  );
}

export interface TextareaProps extends Omit<InputProps, "masked" | "onSubmit"> {
  rows?: number;
}

/** Multi-line free-form text input. */
export function Textarea(props: TextareaProps) {
  const minHeight = (props.rows ?? 4) * 20 + 16;
  return (
    <BaseInput
      ref={props.ref}
      testID={props.testID}
      multiline
      value={props.value}
      defaultValue={props.defaultValue}
      placeholder={props.placeholder}
      disabled={props.disabled}
      readonly={props.readonly}
      accessibilityLabel={props.accessibilityLabel}
      accessibilityDescribedBy={props.accessibilityDescribedBy ?? undefined}
      onChange={props.onChange ? (e) => props.onChange?.(e.value) : undefined}
      style={{ minHeight }}
      class={`p-3 rounded-(--radius) border text-base text-foreground placeholder:text-subtle-foreground focus:ring-2 focus:ring-ring disabled:bg-disabled-surface disabled:text-disabled ${props.invalid ? "border-danger" : "border-input hover:border-border-strong"} bg-card ${props.class ?? ""}`.trim()}
    />
  );
}

export interface PasswordInputProps extends Omit<InputProps, "masked"> {
  showLabel?: string;
  hideLabel?: string;
}

/** Secret input masked by default with an accessible Show/Hide toggle. */
export function PasswordInput(props: PasswordInputProps) {
  const revealed = signal(false);
  return (
    <View
      class={`h-9 flex-row items-center rounded-(--radius) border ${props.invalid ? "border-danger" : "border-input hover:border-border-strong"} bg-card focus-within:ring-2 focus-within:ring-ring ${props.class ?? ""}`.trim()}
    >
      <BaseInput
        ref={props.ref}
        testID={props.testID}
        masked={!revealed()}
        value={props.value}
        defaultValue={props.defaultValue}
        placeholder={props.placeholder}
        disabled={props.disabled}
        readonly={props.readonly}
        accessibilityLabel={props.accessibilityLabel}
        accessibilityDescribedBy={props.accessibilityDescribedBy ?? undefined}
        onChange={props.onChange ? (e) => props.onChange?.(e.value) : undefined}
        onSubmit={props.onSubmit ? (e) => props.onSubmit?.(e.text) : undefined}
        class="flex-1 h-full px-3 text-base text-foreground placeholder:text-subtle-foreground bg-transparent"
      />
      <IconButton
        accessibilityLabel={revealed() ? (props.hideLabel ?? "Hide password") : (props.showLabel ?? "Show password")}
        icon={revealed() ? "eye-off" : "eye"}
        variant="ghost"
        size="xs"
        class="mr-1"
        onPress={() => revealed.set(!revealed())}
      />
    </View>
  );
}

export interface FormFieldProps {
  label: string;
  required?: boolean;
  hint?: string;
  error?: string | null;
  children: JSX.Element | ((describedBy: () => ViewRef | null) => JSX.Element);
  class?: string;
}

/** Composes Label + control + HelperText + ValidationMessage with ARIA wiring. */
export function FormField(props: FormFieldProps) {
  const descRef = signal<ViewRef | null>(null);
  return (
    <View class={`gap-1.5 ${props.class ?? ""}`.trim()}>
      <Label required={props.required}>{props.label}</Label>
      {typeof props.children === "function" ? props.children(() => descRef()) : props.children}
      {props.error ? (
        <ValidationMessage ref={(n) => descRef.set(n)}>{props.error}</ValidationMessage>
      ) : props.hint ? (
        <HelperText ref={(n) => descRef.set(n)}>{props.hint}</HelperText>
      ) : null}
    </View>
  );
}
