"use client";

import {
  useEffect,
  useId,
  useRef,
  useState,
  type ComponentProps,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import { clsx as cn } from "clsx";
import { List, ListOrdered, SquareCode } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "./popover.js";
import { useIsomorphicLayoutEffect } from "./use-isomorphic-layout-effect.js";

export type MarkdownEditorFeature = "bold" | "italic" | "code" | "codeBlock" | "bulletList" | "orderedList" | "link";

export type MarkdownVariable = { token: string; label?: string; description?: string };

export type MarkdownEditorLabels = {
  toolbarLabel: string;
  bold: string;
  italic: string;
  code: string;
  codeBlock: string;
  bulletList: string;
  orderedList: string;
  link: string;
  insertVariable: string;
  variablesListLabel: string;
  previewLabel: string;
  linesCount: (count: number, max: number) => string;
  suggestionsAnnouncement: (count: number, active: string) => string;
};

export type MarkdownEditorProps = Omit<ComponentProps<"textarea">, "children" | "value" | "defaultValue" | "className"> & {
  value?: string;
  defaultValue?: string;
  className?: string;
  features?: readonly MarkdownEditorFeature[];
  variables?: readonly MarkdownVariable[];
  renderPreview?: (value: string) => ReactNode;
  previewMeta?: ReactNode;
  maxLines?: number;
  labels?: Partial<MarkdownEditorLabels>;
};

const defaultLabels: MarkdownEditorLabels = {
  toolbarLabel: "Formatting",
  bold: "Bold",
  italic: "Italic",
  code: "Code",
  codeBlock: "Code block",
  bulletList: "Bullet list",
  orderedList: "Numbered list",
  link: "Link",
  insertVariable: "Variable",
  variablesListLabel: "Variables",
  previewLabel: "Preview",
  linesCount: (count, max) => `${count} of ${max} lines`,
  suggestionsAnnouncement: (count, active) =>
    `${count} ${count === 1 ? "suggestion" : "suggestions"}, ${active} selected`,
};

const allFeatures: readonly MarkdownEditorFeature[] = ["bold", "italic", "code", "codeBlock", "bulletList", "orderedList", "link"];
const shortcuts: Record<string, MarkdownEditorFeature> = { b: "bold", i: "italic", e: "code", k: "link" };
const shiftShortcuts: Record<string, MarkdownEditorFeature> = {
  KeyE: "codeBlock", Digit8: "bulletList", Digit7: "orderedList", e: "codeBlock", "8": "bulletList", "7": "orderedList",
};
const bullet = /^(\s*)- /;
const ordered = /^(\s*)\d+\.\s+/;
const marks: Record<"bold" | "italic" | "code" | "link", [string, string]> = {
  bold: ["**", "**"],
  italic: ["*", "*"],
  code: ["`", "`"],
  link: ["[", "](url)"],
};
const trigger = /\{([a-zA-Z0-9_./-]*)$/;

function countMarkdownLines(value: string) {
  const text = value.replace(/\r\n?/g, "\n");
  return text === "" ? 0 : text.split("\n").length;
}

type Suggest = { start: number; query: string; active: number };

export function MarkdownEditor({
  className, value, defaultValue = "", features = allFeatures, variables, renderPreview, previewMeta,
  maxLines, labels, rows = 3, disabled, readOnly, onChange, onKeyDown, onKeyUp, onClick, onBlur, onSelect,
  onCompositionStart, onCompositionEnd, ref,
  "aria-describedby": describedBy, ...props
}: MarkdownEditorProps) {
  const text = { ...defaultLabels, ...labels };
  const [uncontrolled, setUncontrolled] = useState(defaultValue);
  const current = value ?? uncontrolled;
  const input = useRef<HTMLTextAreaElement | null>(null);
  const pending = useRef<{ start: number; end: number } | null>(null);
  const saved = useRef<{ start: number; end: number } | null>(null);
  const list = useRef<HTMLUListElement>(null);
  const guarded = useRef<Event | null>(null);
  const programmatic = useRef(false);
  const composingNow = useRef(false);
  const [composing, setComposing] = useState(false);
  const [suggest, setSuggest] = useState<Suggest | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const id = useId();
  const listId = `${id}-variables`;
  const counterId = `${id}-lines`;
  const editable = !disabled && !readOnly;
  const ready = editable && !composing;
  const hasVariables = (variables?.length ?? 0) > 0;
  const query = suggest?.query.toLowerCase() ?? "";
  const matches = suggest && ready && variables
    ? variables.filter((item) => item.token.toLowerCase().includes(query) || item.label?.toLowerCase().includes(query))
    : [];
  const open = matches.length > 0;
  const active = open ? Math.min(suggest!.active, matches.length - 1) : 0;
  const optionId = (index: number) => `${listId}-${index}`;
  const lines = countMarkdownLines(current);
  const over = maxLines !== undefined && lines > maxLines;
  const description = [describedBy, maxLines !== undefined ? counterId : undefined].filter(Boolean).join(" ") || undefined;

  useIsomorphicLayoutEffect(() => {
    const range = pending.current;
    if (!range || !input.current) return;
    pending.current = null;
    input.current.setSelectionRange(range.start, range.end);
  });

  useIsomorphicLayoutEffect(() => {
    list.current?.querySelector('[aria-selected="true"]')?.scrollIntoView?.({ block: "nearest" });
  }, [open, active, query]);

  useEffect(() => {
    if (!open) return;
    const guard = (event: globalThis.KeyboardEvent) => {
      if (event.key !== "Escape" || event.isComposing || composingNow.current || event.target !== input.current) return;
      guarded.current = event;
      event.preventDefault();
    };
    window.addEventListener("keydown", guard, true);
    return () => window.removeEventListener("keydown", guard, true);
  }, [open]);

  useEffect(() => {
    if (!editable) setMenuOpen(false);
  }, [editable]);

  function edit(next: string, start: number, end: number) {
    const node = input.current;
    if (!node) return;
    pending.current = { start, end };
    Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, "value")?.set?.call(node, next);
    programmatic.current = true;
    try {
      node.dispatchEvent(new Event("input", { bubbles: true }));
    } finally {
      programmatic.current = false;
    }
    if (value === undefined) node.setSelectionRange(start, end);
  }

  function format(feature: MarkdownEditorFeature) {
    const node = input.current;
    if (!node || !editable || composingNow.current) return;
    const { selectionStart: start, selectionEnd: end, value: source } = node;
    if (feature === "codeBlock") fence(source, start, end);
    else if (feature === "bulletList" || feature === "orderedList") prefix(feature, source, start, end);
    else wrap(feature, source, start, end);
    setSuggest(null);
  }

  function wrap(feature: keyof typeof marks, source: string, start: number, end: number) {
    const [before, close] = marks[feature];
    const selected = source.slice(start, end) || text[feature];
    const next = source.slice(0, start) + before + selected + close + source.slice(end);
    const from = start + before.length;
    if (feature === "link" && start !== end) {
      const url = from + selected.length + 2;
      edit(next, url, url + 3);
    } else {
      edit(next, from, from + selected.length);
    }
  }

  function fence(source: string, start: number, end: number) {
    const lead = start > 0 && source[start - 1] !== "\n" ? "\n" : "";
    const trail = end < source.length && source[end] !== "\n" ? "\n" : "";
    const inner = source.slice(start, end) || text.codeBlock;
    const from = start + lead.length + 4;
    edit(source.slice(0, start) + lead + "```\n" + inner + "\n```" + trail + source.slice(end), from, from + inner.length);
  }

  function prefix(feature: "bulletList" | "orderedList", source: string, start: number, end: number) {
    const first = start === 0 ? 0 : source.lastIndexOf("\n", start - 1) + 1;
    const stop = end > start && source[end - 1] === "\n" ? end - 1 : end;
    const found = source.indexOf("\n", stop);
    const last = found < 0 ? source.length : found;
    const lines = source.slice(first, last).split("\n");
    const own = feature === "bulletList" ? bullet : ordered;
    const filled = lines.filter((line) => line.trim() !== "");
    const off = filled.length > 0 && filled.every((line) => own.test(line));
    let count = 0;
    const next = lines.map((line) => {
      if (off) return line.replace(own, "$1");
      if (line.trim() === "" && lines.length > 1) return line;
      const bare = bullet.test(line) ? line.replace(bullet, "$1") : line.replace(ordered, "$1");
      const indent = /^\s*/.exec(bare)![0];
      count += 1;
      return indent + (feature === "bulletList" ? "- " : `${count}. `) + bare.slice(indent.length);
    }).join("\n");
    const output = source.slice(0, first) + next + source.slice(last);
    if (start === end && lines.length === 1) {
      const caret = Math.max(first, start + next.length - lines[0].length);
      edit(output, caret, caret);
    } else {
      edit(output, first, first + next.length);
    }
  }

  function insert(token: string, start: number, end: number, closing = false) {
    const node = input.current;
    if (!node || !editable || composingNow.current) return;
    const source = node.value;
    const tail = closing && source[end] === "}" ? end + 1 : end;
    const caret = start + token.length;
    edit(source.slice(0, start) + token + source.slice(tail), caret, caret);
    setSuggest(null);
    return caret;
  }

  function live(node: HTMLTextAreaElement) {
    if (!suggest || node.selectionStart !== node.selectionEnd) return false;
    const match = trigger.exec(node.value.slice(0, node.selectionStart));
    return !!match && match[1] === suggest.query && node.selectionStart - match[0].length === suggest.start;
  }

  function detect(node: HTMLTextAreaElement, keep: boolean) {
    if (!editable || composingNow.current || !hasVariables || node.selectionStart !== node.selectionEnd) return setSuggest(null);
    const match = trigger.exec(node.value.slice(0, node.selectionStart));
    if (!match) return setSuggest(null);
    const start = node.selectionStart - match[0].length;
    setSuggest((previous) => previous || keep
      ? { start, query: match[1], active: previous?.query === match[1] ? previous.active : 0 }
      : null);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    onKeyDown?.(event);
    const optedOut = event.defaultPrevented && event.nativeEvent !== guarded.current;
    if (optedOut || event.nativeEvent.isComposing || composingNow.current || !editable) return;
    if (open) {
      if (event.key === "ArrowDown" || event.key === "ArrowUp") {
        event.preventDefault();
        const step = event.key === "ArrowDown" ? 1 : -1;
        setSuggest({ ...suggest!, active: (active + step + matches.length) % matches.length });
        return;
      }
      if ((event.key === "Enter" || event.key === "Tab") && !event.shiftKey && !event.ctrlKey && !event.metaKey && !event.altKey) {
        if (!live(event.currentTarget)) return setSuggest(null);
        event.preventDefault();
        insert(matches[active].token, suggest!.start, event.currentTarget.selectionStart, true);
        return;
      }
      if (event.key === "Tab") return setSuggest(null);
      if (event.key === "Escape") {
        event.preventDefault();
        event.stopPropagation();
        setSuggest(null);
        return;
      }
    }
    const key = event.key.toLowerCase();
    const feature = event.shiftKey ? shiftShortcuts[event.code] ?? shiftShortcuts[key] : shortcuts[key];
    if (feature && (event.ctrlKey || event.metaKey) && !event.altKey && features.includes(feature)) {
      event.preventDefault();
      format(feature);
    }
  }

  const buttons = features.map((feature) => (
    <button key={feature} type="button" className="btn btn-ghost btn-xs markdown-editor-action" data-feature={feature}
      aria-label={text[feature]} title={text[feature]} disabled={!ready}
      onMouseDown={(event) => event.preventDefault()} onClick={() => format(feature)}>
      {feature === "bold" ? <b aria-hidden="true">B</b>
        : feature === "italic" ? <i aria-hidden="true">I</i>
        : feature === "code" ? <span aria-hidden="true" className="markdown-editor-mono">{"</>"}</span>
        : feature === "codeBlock" ? <SquareCode className="icon icon-sm" aria-hidden="true" />
        : feature === "bulletList" ? <List className="icon icon-sm" aria-hidden="true" />
        : feature === "orderedList" ? <ListOrdered className="icon icon-sm" aria-hidden="true" />
        : <span aria-hidden="true">{text.link}</span>}
    </button>
  ));

  return (
    <div className={cn("field-control markdown-editor", className)} data-slot="markdown-editor"
      data-over-limit={over || undefined}>
      <div className="markdown-editor-toolbar" role="toolbar" aria-label={text.toolbarLabel}>
        {buttons}
        {hasVariables && (
          <Popover open={menuOpen && editable} onOpenChange={(next) => {
            const node = input.current;
            if (next && node) saved.current = { start: node.selectionStart, end: node.selectionEnd };
            setSuggest(null);
            setMenuOpen(next);
          }}>
            <PopoverTrigger asChild>
              <button type="button" className="btn btn-ghost btn-xs markdown-editor-variable" disabled={!ready}
                onMouseDown={(event) => event.preventDefault()}>
                <span aria-hidden="true" className="markdown-editor-mono">{"{ }"}</span> {text.insertVariable}
              </button>
            </PopoverTrigger>
            <PopoverContent className="markdown-editor-menu" aria-label={text.variablesListLabel}
              onCloseAutoFocus={(event) => {
                event.preventDefault();
                const node = input.current;
                node?.focus();
                if (node && saved.current) node.setSelectionRange(saved.current.start, saved.current.end);
              }}>
              {variables!.map((item) => (
                <button key={item.token} type="button" className="menu-item markdown-editor-option"
                  onClick={() => {
                    const range = saved.current ?? { start: current.length, end: current.length };
                    const caret = insert(item.token, range.start, range.end);
                    if (caret !== undefined) saved.current = { start: caret, end: caret };
                    setMenuOpen(false);
                  }}>
                  <code>{item.token}</code>
                  {(item.label ?? item.description) && <span className="muted">{item.label ?? item.description}</span>}
                </button>
              ))}
            </PopoverContent>
          </Popover>
        )}
        {maxLines !== undefined && (
          <span id={counterId} className="markdown-editor-count" data-over-limit={over || undefined}>
            <span aria-hidden="true">{lines}/{maxLines}</span>
            <span className="markdown-editor-sr">{text.linesCount(lines, maxLines)}</span>
          </span>
        )}
      </div>
      <div className="markdown-editor-body">
        <textarea {...props}
          ref={(node) => {
            input.current = node;
            if (typeof ref === "function") return ref(node);
            if (ref) ref.current = node;
          }}
          className="markdown-editor-input" rows={rows} disabled={disabled} readOnly={readOnly} value={current}
          aria-describedby={description}
          aria-haspopup={hasVariables ? "listbox" : undefined}
          aria-autocomplete={hasVariables ? "list" : undefined}
          aria-controls={open ? listId : undefined}
          aria-activedescendant={open ? optionId(active) : undefined}
          onChange={(event) => {
            if (!programmatic.current) pending.current = null;
            if (value === undefined) setUncontrolled(event.target.value);
            if (!event.nativeEvent || !(event.nativeEvent as InputEvent).isComposing) detect(event.target, true);
            onChange?.(event);
          }}
          onKeyDown={handleKeyDown}
          onKeyUp={(event) => {
            onKeyUp?.(event);
            if (suggest && /^(ArrowLeft|ArrowRight|Home|End)$/.test(event.key)) detect(event.currentTarget, false);
          }}
          onClick={(event) => { onClick?.(event); if (suggest) detect(event.currentTarget, false); }}
          onSelect={(event) => { onSelect?.(event); if (suggest) detect(event.currentTarget, false); }}
          onCompositionStart={(event) => {
            onCompositionStart?.(event);
            composingNow.current = true;
            setComposing(true);
            setSuggest(null);
          }}
          onCompositionEnd={(event) => {
            onCompositionEnd?.(event);
            composingNow.current = false;
            setComposing(false);
            detect(event.currentTarget, true);
          }}
          onBlur={(event) => { onBlur?.(event); setSuggest(null); }} />
        {open && (
          <ul id={listId} ref={list} role="listbox" aria-label={text.variablesListLabel} tabIndex={0}
            className="menu markdown-editor-list" onMouseDown={(event) => event.preventDefault()}>
            {matches.map((item, index) => (
              <li key={item.token} id={optionId(index)} role="option" aria-selected={index === active}
                className="menu-item markdown-editor-option"
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => {
                  const node = input.current;
                  if (!node || !live(node)) return setSuggest(null);
                  insert(item.token, suggest!.start, node.selectionStart, true);
                }}>
                <code>{item.token}</code>
                {(item.label ?? item.description) && <span className="muted">{item.label ?? item.description}</span>}
              </li>
            ))}
          </ul>
        )}
        {hasVariables && (
          <span className="markdown-editor-sr" aria-live="polite">
            {open ? text.suggestionsAnnouncement(matches.length, matches[active].label ?? matches[active].token) : ""}
          </span>
        )}
      </div>
      {renderPreview && (
        <div className="markdown-editor-preview">
          <div className="markdown-editor-preview-header">
            <span>{text.previewLabel}</span>
            {previewMeta != null && <span className="markdown-editor-preview-meta">{previewMeta}</span>}
          </div>
          <div className="markdown-editor-preview-body">{renderPreview(current)}</div>
        </div>
      )}
    </div>
  );
}
