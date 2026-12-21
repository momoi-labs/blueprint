import { AudioPlayer, cleanup, effect, Image, Picker, signal, Text, View, type JSX } from "nsh";
import { Button as BaseButton, Combobox as BaseCombobox, type SelectItem } from "nsh/base";
import { Icon, type KisoIconName } from "../icons";
import { Badge } from "./badge";
import { Button, IconButton } from "./button";
import { Input, ValidationMessage } from "./input";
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
  /** Optional maximum number of chips allowed. */
  maxChips?: number;
  accessibilityLabel?: string;
  class?: string;
}

/** Multi-value structured chip input with Enter/comma commit, suggestions, max limit, and clear-all. */
export function ChipInput(props: ChipInputProps) {
  const draft = signal("");
  const atLimit = () => props.maxChips !== undefined && props.values.length >= props.maxChips;
  const add = (raw: string) => {
    if (atLimit()) return;
    const parts = raw
      .split(/[,;]+/)
      .map((s) => s.trim())
      .filter(Boolean);
    if (parts.length === 0) return;
    const next = [...props.values];
    for (const part of parts) {
      if (props.maxChips !== undefined && next.length >= props.maxChips) break;
      if (!next.includes(part)) next.push(part);
    }
    if (next.length !== props.values.length) props.onChange(next);
    draft.set("");
  };
  const remove = (val: string) => props.onChange(props.values.filter((v) => v !== val));

  const availableSuggestions = () =>
    atLimit()
      ? []
      : (props.suggestions ?? []).filter(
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
          disabled={atLimit()}
          onChange={(v) => {
            if (v.includes(",") || v.includes(";")) {
              add(v);
            } else {
              draft.set(v);
            }
          }}
          onSubmit={(t) => add(t)}
          placeholder={atLimit() ? `Maximum ${props.maxChips} items` : (props.placeholder ?? "Type and press Enter…")}
          class="flex-1 min-w-[120px] h-7 border-0 px-1.5 bg-transparent focus:ring-0"
        />
        {props.values.length > 0 ? (
          <IconButton accessibilityLabel="Clear all chips" icon="x" size="xs" variant="ghost" onPress={() => props.onChange([])} />
        ) : null}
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
  /** Optional quick facet suggestions rendered as clickable chips below the input. */
  suggestions?: readonly FilterToken[];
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
  const hasToken = (t: FilterToken) =>
    props.tokens.some((x) => x.field === t.field && x.operator === t.operator && x.value === t.value);

  return (
    <View class={`gap-1.5 ${props.class ?? ""}`.trim()}>
      <View class="p-1.5 flex-row flex-wrap items-center gap-1.5 rounded-(--radius) border border-input bg-card focus-within:ring-2 focus-within:ring-ring">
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
        {props.tokens.length > 0 ? (
          <Button label="Clear" size="xs" variant="ghost" onPress={() => props.onChange([])} />
        ) : null}
      </View>
      {props.suggestions?.length ? (
        <View class="flex-row flex-wrap items-center gap-1">
          {props.suggestions
            .filter((s) => !hasToken(s))
            .slice(0, 6)
            .map((s) => (
              <BaseButton
                accessibilityLabel={`Filter by ${s.field}${s.operator}${s.value}`}
                onPress={() => props.onChange([...props.tokens, s])}
                class="h-6 px-2 rounded-sm border border-border bg-surface hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring"
              >
                <Text class="text-xs font-mono text-muted-foreground">{`+ ${s.field}${s.operator}${s.value}`}</Text>
              </BaseButton>
            ))}
        </View>
      ) : null}
    </View>
  );
}

export interface DroppedFile {
  name: string;
  type?: string;
  size?: number;
  file?: File | null;
}

export type FileRejectionReason = "type" | "multiple";

export interface FileRejection {
  file: DroppedFile;
  reason: FileRejectionReason;
}

function parseAcceptRules(accept?: string | readonly string[]): string[] {
  if (!accept) return [];
  const raw: string[] = typeof accept === "string" ? accept.split(",") : [...accept];
  return raw
    .map((rule) => rule.trim().toLowerCase())
    .filter(Boolean)
    .map((rule) => (rule.startsWith(".") || rule.includes("/") ? rule : `.${rule}`));
}

function matchesAccept(file: DroppedFile, rules: readonly string[]): boolean {
  if (rules.length === 0) return true;
  const name = file.name.toLowerCase();
  const type = (file.type ?? "").toLowerCase();
  return rules.some((rule) => {
    if (rule.startsWith(".")) return name.endsWith(rule);
    if (rule.endsWith("/*")) return type.startsWith(rule.slice(0, -1));
    return type === rule;
  });
}

function pickerExtensions(accept?: string | readonly string[]): string[] {
  return parseAcceptRules(accept)
    .filter((rule) => rule.startsWith("."))
    .map((rule) => rule.slice(1));
}

/**
 * Validates a file selection against `multiple` and `accept`. Rejects the whole
 * selection when any file violates the rules, matching Kiso's `FileDropzone` contract.
 */
export function validateDroppedFiles(
  files: readonly DroppedFile[],
  options: { accept?: string | readonly string[]; multiple?: boolean } = {},
): { accepted: DroppedFile[]; rejected: FileRejection[] } {
  if (files.length === 0) return { accepted: [], rejected: [] };
  if (!options.multiple && files.length > 1) {
    return {
      accepted: [],
      rejected: files.map((file) => ({ file, reason: "multiple" })),
    };
  }
  const rules = parseAcceptRules(options.accept);
  const invalid = files.filter((file) => !matchesAccept(file, rules));
  if (invalid.length > 0) {
    return {
      accepted: [],
      rejected: invalid.map((file) => ({ file, reason: "type" })),
    };
  }
  return { accepted: [...files], rejected: [] };
}

export interface FileDropzoneProps {
  label?: string;
  description?: string;
  hint?: string;
  icon?: KisoIconName;
  error?: string;
  accept?: string | readonly string[];
  multiple?: boolean;
  disabled?: boolean;
  invalidTypeMessage?: string;
  multipleFilesMessage?: string;
  onFiles?: (files: DroppedFile[]) => void;
  onFilesSelected?: (files: DroppedFile[]) => void;
  onFilesRejected?: (rejected: FileRejection[]) => void;
  testID?: string;
  class?: string;
}

/** Native file picker & drop target backed by `nsh` `Picker.pickFiles` and `onFileDrop`. */
export function FileDropzone(props: FileDropzoneProps) {
  const dragOver = signal(false);
  const rejection = signal<string | undefined>(undefined);
  const invalidTypeMessage = () => props.invalidTypeMessage ?? "Choose a file of an accepted type.";
  const multipleFilesMessage = () => props.multipleFilesMessage ?? "Choose one file at a time.";
  const message = () => props.error || rejection();

  const handleSelection = (files: readonly DroppedFile[]) => {
    if (props.disabled || files.length === 0) return;
    const { accepted, rejected } = validateDroppedFiles(files, {
      accept: props.accept,
      multiple: props.multiple ?? false,
    });
    if (rejected.length > 0) {
      rejection.set(rejected[0].reason === "multiple" ? multipleFilesMessage() : invalidTypeMessage());
      props.onFilesRejected?.(rejected);
      return;
    }
    rejection.set(undefined);
    props.onFiles?.(accepted);
    props.onFilesSelected?.(accepted);
  };

  const pick = () => {
    if (props.disabled) return;
    const extensions = pickerExtensions(props.accept);
    void Picker.pickFiles({
      multiple: props.multiple ?? false,
      filters: extensions.length ? [{ name: "Allowed files", extensions }] : undefined,
    }).then(
      (picked) => {
        if (picked && picked.length > 0) {
          handleSelection(picked.map((f) => ({ name: f.name, type: f.type, size: f.size, file: f.file })));
        }
      },
      () => undefined,
    );
  };

  const subtitle = () => props.description ?? props.hint;

  return (
    <View testID={props.testID} class={`gap-1.5 ${props.class ?? ""}`.trim()}>
      <BaseButton
        disabled={props.disabled}
        accessibilityLabel={props.label ?? "Select files"}
        onPress={pick}
        onFileDragEnter={() => {
          if (!props.disabled) dragOver.set(true);
        }}
        onFileDragLeave={() => dragOver.set(false)}
        onFileDrop={(e) => {
          dragOver.set(false);
          const list = (e.files ?? []).map((f) => ({ name: f.name, type: f.type, size: f.size, file: f.file }));
          handleSelection(list);
        }}
        class={`p-6 items-center justify-center gap-2 rounded-(--radius) border border-dashed disabled:opacity-40 ${
          message()
            ? "border-danger bg-surface"
            : dragOver()
              ? "border-primary bg-accent-surface"
              : "border-border-strong bg-surface hover:bg-muted"
        }`}
      >
        <Icon name={props.icon ?? "upload"} size={20} tone={dragOver() ? "primary" : "muted"} />
        <Text class="text-sm font-medium text-foreground">{props.label ?? "Drop files here or click to browse"}</Text>
        {subtitle() ? <Text class="text-xs text-muted-foreground">{subtitle()}</Text> : null}
      </BaseButton>
      {() => {
        const msg = message();
        return msg ? <ValidationMessage>{msg}</ValidationMessage> : null;
      }}
    </View>
  );
}

export interface ImagePreviewProps {
  src: string;
  /** Describes the image, or `""` when the text beside it already names it. */
  alt: string;
  size?: number;
  width?: number;
  height?: number;
  testID?: string;
  class?: string;
}

/** A thumbnail that crops the image to fill its box (`kiso-react` `ImagePreview` parity). */
export function ImagePreview(props: ImagePreviewProps) {
  const width = props.width ?? props.size ?? 36;
  const height = props.height ?? props.size ?? 36;
  return (
    <View
      testID={props.testID}
      class={`items-center justify-center rounded-sm border border-border bg-surface overflow-hidden shrink-0 ${props.class ?? ""}`.trim()}
      style={{ width, height }}
    >
      <Image
        src={props.src}
        accessible={props.alt.length > 0}
        accessibilityLabel={props.alt || undefined}
        style={{ width, height, objectFit: "cover" }}
      />
    </View>
  );
}

export interface AudioPreviewPlayer {
  on(event: "end", listener: () => void): () => void;
  on(event: "error", listener: () => void): () => void;
  play(): Promise<void>;
  pause(): void;
  seek(seconds: number): void;
  dispose(): void;
}

let activeAudioPreview: { player: AudioPreviewPlayer; stop: () => void } | null = null;

/** Stops whichever `AudioPreview` is currently playing, if any. */
export function stopActiveAudioPreview() {
  if (activeAudioPreview) {
    activeAudioPreview.stop();
  }
}

export interface AudioPreviewProps {
  src: string | (() => string);
  /** What plays. The button is named `"Play {label}"` or `"Pause {label}"`. */
  label: string;
  disabled?: boolean;
  onPress?: () => void;
  onPlayStateChange?: (playing: boolean) => void;
  /** Optional player factory (defaults to `nsh`'s `AudioPlayer`, injectable for deterministic tests). */
  createPlayer?: (src: string) => AudioPreviewPlayer;
  testID?: string;
  class?: string;
}

export interface AudioPreviewControllerOptions {
  disabled?: () => boolean;
  onPlayStateChange?: (playing: boolean) => void;
  /** Optional player factory (defaults to `nsh`'s `AudioPlayer`, injectable for deterministic tests). */
  createPlayer?: (src: string) => AudioPreviewPlayer;
}

/**
 * Reactive playback controller backing `AudioPreview`.
 * Loads lazily on first toggle, enforces one active preview at a time, and stops/disposes
 * immediately whenever `getSrc()` changes.
 */
export function createAudioPreviewController(
  getSrc: () => string,
  options: AudioPreviewControllerOptions = {},
) {
  const playing = signal(false);
  let player: AudioPreviewPlayer | null = null;
  let playerSrc: string | null = null;
  let unsubs: Array<() => void> = [];

  const detachPlayer = () => {
    for (const unsub of unsubs) unsub();
    unsubs = [];
    if (player) {
      if (activeAudioPreview?.player === player) activeAudioPreview = null;
      try {
        player.pause();
      } catch {}
      try {
        player.dispose();
      } catch {}
      player = null;
      playerSrc = null;
    }
  };

  const stop = () => {
    if (player) {
      try {
        player.pause();
      } catch {}
      if (activeAudioPreview?.player === player) activeAudioPreview = null;
    }
    if (playing()) {
      playing.set(false);
      options.onPlayStateChange?.(false);
    }
  };

  const dispose = () => {
    stop();
    detachPlayer();
  };

  effect(() => {
    const nextSrc = getSrc();
    if (player && playerSrc !== nextSrc) {
      dispose();
    }
  });

  cleanup(dispose);

  const toggle = () => {
    if (options.disabled?.()) return;
    const src = getSrc();
    if (player && playerSrc !== src) {
      dispose();
    }
    if (player && activeAudioPreview?.player === player) {
      stop();
      return;
    }
    if (!player) {
      try {
        const next: AudioPreviewPlayer = options.createPlayer ? options.createPlayer(src) : new AudioPlayer(src);
        unsubs = [
          next.on("end", () => {
            if (player !== next) return;
            try {
              next.seek(0);
            } catch {}
            if (activeAudioPreview?.player === next) activeAudioPreview = null;
            if (playing()) {
              playing.set(false);
              options.onPlayStateChange?.(false);
            }
          }),
          next.on("error", () => {
            if (player !== next) return;
            stop();
          }),
        ];
        player = next;
        playerSrc = src;
      } catch {
        stop();
        return;
      }
    }
    const current = player;
    if (activeAudioPreview && activeAudioPreview.player !== current) {
      activeAudioPreview.stop();
    }
    activeAudioPreview = { player: current, stop };
    playing.set(true);
    options.onPlayStateChange?.(true);
    current.play().catch((error: { name?: string } | undefined) => {
      if (player === current && error?.name !== "AbortError") stop();
    });
  };

  return { playing, toggle, stop, dispose };
}

/**
 * A button that plays and pauses a short sound via `nsh` `AudioPlayer`.
 * Loads nothing until pressed, never auto-plays, pauses any previously playing preview,
 * and stops/disposes immediately when `src` changes or the component unmounts.
 */
export function AudioPreview(props: AudioPreviewProps) {
  const controller = createAudioPreviewController(
    () => (typeof props.src === "function" ? props.src() : props.src),
    {
      disabled: () => Boolean(props.disabled),
      onPlayStateChange: (next) => props.onPlayStateChange?.(next),
      createPlayer: props.createPlayer,
    },
  );

  return (
    <BaseButton
      testID={props.testID}
      disabled={props.disabled}
      accessibilityLabel={`${controller.playing() ? "Pause" : "Play"} ${props.label}`}
      onPress={() => {
        props.onPress?.();
        controller.toggle();
      }}
      class={`h-7 w-7 items-center justify-center rounded-(--radius) border border-border bg-surface hover:bg-muted disabled:opacity-40 shrink-0 ${props.class ?? ""}`.trim()}
    >
      {() => <Icon name={controller.playing() ? "pause" : "play"} size={14} tone="foreground" />}
    </BaseButton>
  );
}

/**
 * Ctrl+Enter, or Cmd+Enter on macOS, plays or pauses the audio preview of the
 * highlighted option while focus stays on the selection.
 */
export function isPlayPreviewKey(event: {
  key: string;
  ctrlKey?: boolean;
  metaKey?: boolean;
  altKey?: boolean;
  shiftKey?: boolean;
}): boolean {
  return event.key === "Enter" && Boolean(event.ctrlKey || event.metaKey) && !event.altKey && !event.shiftKey;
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
  if (props.src) {
    return <ImagePreview src={props.src} alt={props.label ?? ""} size={size} class={props.class} />;
  }
  return (
    <View
      class={`items-center justify-center rounded-sm border border-border bg-surface overflow-hidden shrink-0 ${props.class ?? ""}`.trim()}
      style={{ width: size, height: size }}
    >
      <Icon name={props.icon ?? "file"} size={Math.round(size * 0.55)} tone="muted" />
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
