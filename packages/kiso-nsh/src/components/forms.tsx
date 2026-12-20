import { Image, Picker, signal, Text, View, type JSX } from "nsh";
import { Button as BaseButton, Combobox as BaseCombobox, type SelectItem } from "nsh/base";
import { Icon, type KisoIconName } from "../icons";
import { Badge } from "./badge";
import { Button, IconButton } from "./button";
import { Input } from "./input";
import { Popover, type SelectOption } from "./overlay";

export interface FormProps {
  children?: JSX.Element;
  class?: string;
}

/** Semantic form layout container with Kiso vertical spacing. */
export function Form(props: FormProps) {
  return <View class={`gap-4 ${props.class ?? ""}`.trim()}>{props.children}</View>;
}

export interface FormActionsProps {
  primary?: JSX.Element;
  secondary?: JSX.Element;
  feedback?: string | null;
  sticky?: boolean;
  children?: JSX.Element;
  class?: string;
}

/** Groups explicit form submission actions with optional status feedback. */
export function FormActions(props: FormActionsProps) {
  return (
    <View
      class={`pt-3 border-t border-border flex-row items-center justify-between gap-3 ${props.sticky ? "bg-surface px-4 pb-3" : ""} ${props.class ?? ""}`.trim()}
    >
      <View class="flex-1 min-w-0">
        {props.feedback ? <Text class="text-xs text-muted-foreground">{props.feedback}</Text> : null}
      </View>
      <View class="flex-row items-center gap-2 shrink-0">
        {props.secondary}
        {props.primary}
        {props.children}
      </View>
    </View>
  );
}

export interface SearchProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  accessibilityLabel?: string;
  disabled?: boolean;
  testID?: string;
  class?: string;
}

/** Search input with leading search icon and clear button when non-empty. */
export function Search(props: SearchProps) {
  return (
    <View
      class={`h-9 flex-row items-center gap-2 px-2.5 rounded-(--radius) border border-input bg-card focus-within:ring-2 focus-within:ring-ring ${props.class ?? ""}`.trim()}
    >
      <Icon name="search" size={15} tone="muted" />
      <Input
        testID={props.testID}
        value={props.value}
        onChange={props.onChange}
        placeholder={props.placeholder ?? "Search…"}
        disabled={props.disabled}
        accessibilityLabel={props.accessibilityLabel ?? "Search"}
        class="flex-1 h-full border-0 px-0 bg-transparent focus:ring-0"
      />
      {props.value.length > 0 ? (
        <IconButton accessibilityLabel="Clear search" icon="x" size="xs" variant="ghost" onPress={() => props.onChange("")} />
      ) : null}
    </View>
  );
}

export interface ComboboxProps {
  options: readonly SelectOption[];
  value?: string[];
  defaultValue?: string[];
  multiple?: boolean;
  placeholder?: string;
  disabled?: boolean;
  cleanable?: boolean;
  accessibilityLabel?: string;
  testID?: string;
  onChange?: (values: string[]) => void;
  class?: string;
}

/** Filterable single or multi-select combobox built on `nsh/base` `Combobox`. */
export function Combobox(props: ComboboxProps) {
  const items = (): SelectItem[] =>
    props.options.map((opt) => ({
      value: opt.value,
      title: opt.label,
      disabled: opt.disabled,
      group: opt.group,
    }));

  return (
    <BaseCombobox
      testID={props.testID}
      items={items()}
      value={props.value}
      defaultValue={props.defaultValue}
      multiple={props.multiple}
      placeholder={props.placeholder ?? "Search options…"}
      disabled={props.disabled}
      cleanable={props.cleanable}
      accessibilityLabel={props.accessibilityLabel}
      onChange={props.onChange ? (e) => props.onChange?.(e.value) : undefined}
      class={`min-h-[36px] px-2.5 py-1 rounded-(--radius) border border-input bg-card focus-within:ring-2 focus-within:ring-ring ${props.class ?? ""}`.trim()}
      inputClass="text-sm text-foreground placeholder:text-subtle-foreground"
      popupClass="bg-popover border border-border rounded-(--radius) p-1 shadow-md transition-all duration-150"
      popupStartingClass="opacity-0 scale-95"
      popupEndingClass="opacity-0 scale-95"
      backdropClass="bg-overlay"
      itemClass="h-8 px-2 rounded-sm text-[13px] text-popover-foreground hover:bg-muted selected:bg-selected"
    />
  );
}

export interface ChipInputProps {
  values: readonly string[];
  onChange: (next: string[]) => void;
  placeholder?: string;
  suggestions?: readonly string[];
  accessibilityLabel?: string;
  class?: string;
}

/** Multi-value structured chip input with keyboard submit and chip removal. */
export function ChipInput(props: ChipInputProps) {
  const draft = signal("");
  const add = (raw: string) => {
    const val = raw.trim();
    if (!val || props.values.includes(val)) return;
    props.onChange([...props.values, val]);
    draft.set("");
  };
  const remove = (val: string) => props.onChange(props.values.filter((v) => v !== val));

  const availableSuggestions = () =>
    (props.suggestions ?? []).filter(
      (s) => !props.values.includes(s) && (!draft().trim() || s.toLowerCase().includes(draft().trim().toLowerCase())),
    );

  return (
    <View class={`gap-1.5 ${props.class ?? ""}`.trim()}>
      <View class="p-1.5 flex-row flex-wrap items-center gap-1.5 rounded-(--radius) border border-input bg-card focus-within:ring-2 focus-within:ring-ring">
        {props.values.map((val) => (
          <View class="h-6 pl-2 pr-1 flex-row items-center gap-1 rounded-sm border border-border bg-accent-surface">
            <Text class="text-xs font-medium text-foreground">{val}</Text>
            <IconButton accessibilityLabel={`Remove ${val}`} icon="x" size="xs" variant="ghost" class="w-4 h-4" onPress={() => remove(val)} />
          </View>
        ))}
        <Input
          accessibilityLabel={props.accessibilityLabel ?? "Add item"}
          value={draft()}
          onChange={(v) => draft.set(v)}
          onSubmit={(t) => add(t)}
          placeholder={props.placeholder ?? "Type and press Enter…"}
          class="flex-1 min-w-[120px] h-7 border-0 px-1.5 bg-transparent focus:ring-0"
        />
      </View>
      {() => {
        const list = availableSuggestions();
        if (list.length === 0) return null;
        return (
          <View class="flex-row flex-wrap items-center gap-1">
            {list.slice(0, 6).map((s) => (
              <BaseButton
                accessibilityLabel={`Add ${s}`}
                onPress={() => add(s)}
                class="h-6 px-2 rounded-sm border border-border bg-surface hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring"
              >
                <Text class="text-xs text-muted-foreground">{`+ ${s}`}</Text>
              </BaseButton>
            ))}
          </View>
        );
      }}
    </View>
  );
}

export interface FilterToken {
  field: string;
  operator: "=" | "!=" | "~" | ">" | "<";
  value: string;
}

/** Parses `field=value` / `field!=value` / `field~value` filter expressions into structured tokens. */
export function parseFilterExpression(input: string): FilterToken[] {
  const out: FilterToken[] = [];
  const regex = /(\w+)(=|!=|~|>|<)("[^"]*"|\S+)/g;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(input)) !== null) {
    out.push({
      field: match[1],
      operator: match[2] as FilterToken["operator"],
      value: match[3].replace(/^"|"$/g, ""),
    });
  }
  return out;
}

export interface FilterInputProps {
  tokens: readonly FilterToken[];
  onChange: (tokens: FilterToken[]) => void;
  placeholder?: string;
  accessibilityLabel?: string;
  class?: string;
}

/** Structured condition filter input turning typed `field=value` expressions into removable filter chips. */
export function FilterInput(props: FilterInputProps) {
  const draft = signal("");
  const commit = (text: string) => {
    const parsed = parseFilterExpression(text);
    if (parsed.length > 0) {
      props.onChange([...props.tokens, ...parsed]);
      draft.set("");
    }
  };
  return (
    <View class={`p-1.5 flex-row flex-wrap items-center gap-1.5 rounded-(--radius) border border-input bg-card focus-within:ring-2 focus-within:ring-ring ${props.class ?? ""}`.trim()}>
      <View class="pl-1">
        <Icon name="filter" size={14} tone="muted" />
      </View>
      {props.tokens.map((tok, idx) => (
        <View class="h-6 pl-2 pr-1 flex-row items-center gap-1 rounded-sm border border-border bg-surface">
          <Text class="text-xs font-mono text-muted-foreground">{tok.field}</Text>
          <Text class="text-xs font-mono text-primary">{tok.operator}</Text>
          <Text class="text-xs font-medium text-foreground">{tok.value}</Text>
          <IconButton
            accessibilityLabel={`Remove filter ${tok.field}`}
            icon="x"
            size="xs"
            variant="ghost"
            class="w-4 h-4"
            onPress={() => props.onChange(props.tokens.filter((_, i) => i !== idx))}
          />
        </View>
      ))}
      <Input
        accessibilityLabel={props.accessibilityLabel ?? "Filter expression"}
        value={draft()}
        onChange={(v) => draft.set(v)}
        onSubmit={(t) => commit(t)}
        placeholder={props.placeholder ?? "status=ready region=sa-east-1"}
        class="flex-1 min-w-[160px] h-7 border-0 px-1.5 bg-transparent focus:ring-0"
      />
    </View>
  );
}

export interface DroppedFile {
  name: string;
  type?: string;
  size?: number;
  file?: File | null;
}

export interface FileDropzoneProps {
  label?: string;
  hint?: string;
  accept?: string[];
  multiple?: boolean;
  onFiles: (files: DroppedFile[]) => void;
  class?: string;
}

/** Native file picker & drop target backed by `nsh` `Picker.pickFiles` and `onFileDrop`. */
export function FileDropzone(props: FileDropzoneProps) {
  const dragOver = signal(false);
  const pick = () => {
    void Picker.pickFiles({
      multiple: props.multiple,
      filters: props.accept?.length ? [{ name: "Allowed files", extensions: props.accept }] : undefined,
    }).then(
      (picked) => {
        if (picked && picked.length > 0) {
          props.onFiles(picked.map((f) => ({ name: f.name, type: f.type, size: f.size, file: f.file })));
        }
      },
      () => undefined,
    );
  };

  return (
    <BaseButton
      accessibilityLabel={props.label ?? "Select files"}
      onPress={pick}
      onFileDragEnter={() => dragOver.set(true)}
      onFileDragLeave={() => dragOver.set(false)}
      onFileDrop={(e) => {
        dragOver.set(false);
        const list = (e.files ?? []).map((f) => ({ name: f.name, type: f.type, size: f.size, file: f.file }));
        if (list.length > 0) props.onFiles(list);
      }}
      class={`p-6 items-center justify-center gap-2 rounded-(--radius) border border-dashed ${dragOver() ? "border-primary bg-accent-surface" : "border-border-strong bg-surface hover:bg-muted"} ${props.class ?? ""}`.trim()}
    >
      <Icon name="upload" size={20} tone={dragOver() ? "primary" : "muted"} />
      <Text class="text-sm font-medium text-foreground">{props.label ?? "Drop files here or click to browse"}</Text>
      {props.hint ? <Text class="text-xs text-muted-foreground">{props.hint}</Text> : null}
    </BaseButton>
  );
}

export interface MediaPreviewProps {
  src?: string;
  icon?: KisoIconName;
  size?: number;
  label?: string;
  class?: string;
}

/** Thumbnail preview inside illustrated options (`DetailOption`, `DetailSelect`). */
export function MediaPreview(props: MediaPreviewProps) {
  const size = props.size ?? 32;
  return (
    <View
      class={`items-center justify-center rounded-sm border border-border bg-surface overflow-hidden shrink-0 ${props.class ?? ""}`.trim()}
      style={{ width: size, height: size }}
    >
      {props.src ? (
        <Image src={props.src} accessibilityLabel={props.label} style={{ width: size, height: size, objectFit: "cover" }} />
      ) : (
        <Icon name={props.icon ?? "file"} size={Math.round(size * 0.55)} tone="muted" />
      )}
    </View>
  );
}

export interface DetailOptionItem {
  value: string;
  title: string;
  description?: string;
  badge?: string;
  mediaSrc?: string;
  icon?: KisoIconName;
  disabled?: boolean;
}

export interface DetailOptionProps {
  option: DetailOptionItem;
  selected?: boolean;
  onPress?: () => void;
  class?: string;
}

/** Rich illustrated option row for `DetailSelect` and custom autocompletes. */
export function DetailOption(props: DetailOptionProps) {
  return (
    <BaseButton
      role="option"
      selected={props.selected}
      disabled={props.option.disabled}
      accessibilityLabel={props.option.title}
      onPress={props.onPress}
      class={`p-2 rounded-sm flex-row items-center gap-2.5 disabled:opacity-40 ${props.selected ? "bg-selected" : "hover:bg-muted"} ${props.class ?? ""}`.trim()}
    >
      <MediaPreview src={props.option.mediaSrc} icon={props.option.icon} size={32} label={props.option.title} />
      <View class="flex-1 min-w-0 gap-0.5">
        <View class="flex-row items-center gap-1.5">
          <Text class="text-sm font-medium text-foreground truncate">{props.option.title}</Text>
          {props.option.badge ? <Badge tone="neutral">{props.option.badge}</Badge> : null}
        </View>
        {props.option.description ? (
          <Text class="text-xs text-muted-foreground truncate">{props.option.description}</Text>
        ) : null}
      </View>
      {props.selected ? <Icon name="check" size={14} tone="primary" /> : null}
    </BaseButton>
  );
}

export interface DetailSelectProps {
  options: readonly DetailOptionItem[];
  value: string | null;
  onChange: (value: string) => void;
  placeholder?: string;
  accessibilityLabel?: string;
  class?: string;
}

/** Illustrated option selector anchored via Kiso `Popover`. */
export function DetailSelect(props: DetailSelectProps) {
  const open = signal(false);
  const current = () => props.options.find((o) => o.value === props.value);
  return (
    <Popover
      open={open()}
      onOpenChange={(v) => open.set(v)}
      popupClass="w-[340px] p-1"
      trigger={
        <Button
          accessibilityLabel={props.accessibilityLabel ?? "Select option"}
          label={current()?.title ?? props.placeholder ?? "Choose…"}
          icon={current()?.icon}
          trailingIcon="chevron-down"
          class={`justify-between ${props.class ?? ""}`.trim()}
        />
      }
    >
      <View class="gap-0.5">
        {props.options.map((opt) => (
          <DetailOption
            option={opt}
            selected={props.value === opt.value}
            onPress={() => {
              props.onChange(opt.value);
              open.set(false);
            }}
          />
        ))}
      </View>
    </Popover>
  );
}
