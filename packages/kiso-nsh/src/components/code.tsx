import { Clipboard, signal, Text, View } from "nsh";
import {
  Editor,
  TextView,
  type EditorDecoration,
  type EditorDiagnostic,
  type EditorRef,
} from "nsh/base";
import { kisoFonts } from "../fonts";
import { editorMetrics } from "../platform";
import { Button } from "./button";

export interface CodeEditorProps {
  value: string;
  onChange?: (value: string) => void;
  language?: string;
  placeholder?: string;
  readOnly?: boolean;
  softWrap?: boolean;
  lineNumbers?: boolean;
  /** Optional 0-based line index highlighted with Kiso danger-surface + error diagnostic. */
  errorLine?: number | null;
  errorMessage?: string;
  /** Optional custom decorations; when `highlighting` is omitted, custom decorations still merge with `errorLine`. */
  decorations?: EditorDecoration[];
  diagnostics?: EditorDiagnostic[];
  /** Override built-in syntax highlighting (defaults to `true` using Kiso's generated `syntax` theme). */
  highlighting?: boolean;
  tabSize?: number;
  hardTabs?: boolean;
  fontSize?: number;
  lineHeight?: number;
  invalid?: boolean;
  accessibilityLabel?: string;
  testID?: string;
  ref?: (ref: EditorRef) => void;
  class?: string;
}

function buildErrorDiagnostics(code: string, errorLine: number | null | undefined, message: string): EditorDiagnostic[] {
  if (!code.length || errorLine === null || errorLine === undefined || !Number.isInteger(errorLine) || errorLine < 0) {
    return [];
  }
  const lines = code.replace(/\r\n/g, "\n").split("\n");
  if (errorLine >= lines.length) return [];
  return [
    {
      range: { start: { line: errorLine, column: 0 }, end: { line: errorLine, column: lines[errorLine].length } },
      severity: "error",
      message,
    },
  ];
}

function buildErrorDecorations(code: string, errorLine: number | null | undefined): EditorDecoration[] {
  if (!code.length || errorLine === null || errorLine === undefined || !Number.isInteger(errorLine) || errorLine < 0) {
    return [];
  }
  const lines = code.replace(/\r\n/g, "\n").split("\n");
  if (errorLine >= lines.length) return [];
  return [
    {
      range: { start: { line: errorLine, column: 0 }, end: { line: errorLine, column: 0 } },
      lineClass: "bg-danger-surface",
    },
  ];
}

/**
 * Kiso CodeEditor built on `nsh/base` `Editor`.
 *
 * Encapsulates:
 * - Cross-platform Linux GTK 4 vs Web font/line-height scaling (`editorMetrics`)
 * - Full-height gutter hairline border and Kiso padding
 * - Empty/short-document press forwarding so clicking below the last row focuses reliably on Web
 * - Safe bounds-checked `errorLine` highlighting using Kiso semantic tokens
 */
export function CodeEditor(props: CodeEditorProps) {
  const viewportHeight = signal(0);
  let editor: EditorRef | null = null;
  let focused = false;
  let downAt: { x: number; y: number } | null = null;

  const metrics = editorMetrics(props.fontSize ?? 12, props.lineHeight ?? 18);

  const focusEnd = () => {
    if (!editor || props.readOnly) return;
    const lines = props.value.replace(/\r\n/g, "\n").split("\n");
    const last = Math.max(0, lines.length - 1);
    const col = lines[last]?.length ?? 0;
    editor.focus();
    editor.setSelections([{ anchor: { line: last, column: col }, head: { line: last, column: col } }]);
  };

  const mergedDiagnostics = () => [
    ...(props.diagnostics ?? []),
    ...buildErrorDiagnostics(props.value, props.errorLine, props.errorMessage ?? "Error on this line"),
  ];

  const mergedDecorations = () => [
    ...(props.decorations ?? []),
    ...buildErrorDecorations(props.value, props.errorLine),
  ];

  return (
    <View
      testID={props.testID}
      class={`flex-1 min-h-0 border rounded-(--radius) bg-card overflow-hidden focus-within:ring-2 focus-within:ring-ring ${props.invalid ? "border-danger" : "border-input"} ${props.class ?? ""}`.trim()}
      onTouchStart={(e) => {
        downAt = { x: e.pageX, y: e.pageY };
      }}
      onTouchEnd={(e) => {
        const start = downAt;
        downAt = null;
        if (focused) return;
        if (start && Math.hypot(e.pageX - start.x, e.pageY - start.y) > 6) return;
        focusEnd();
      }}
      onMouseUp={(e) => {
        const start = downAt;
        downAt = null;
        if (e.button !== "left" || focused) return;
        if (start && Math.hypot(e.pagePosition.x - start.x, e.pagePosition.y - start.y) > 6) return;
        focusEnd();
      }}
    >
      <Editor
        ref={(r) => {
          editor = r;
          props.ref?.(r);
        }}
        accessibilityLabel={props.accessibilityLabel ?? "Code editor"}
        language={props.highlighting === false ? "text" : (props.language ?? "text")}
        highlighting={props.highlighting ?? true}
        readOnly={props.readOnly}
        lineNumbers={props.lineNumbers ?? true}
        activeLine={false}
        folding={false}
        indentGuides={false}
        tabSize={props.tabSize ?? 2}
        hardTabs={props.hardTabs ?? false}
        fontFamily={kisoFonts.mono}
        fontSize={metrics.fontSize}
        lineHeight={metrics.lineHeight}
        placeholder={props.placeholder}
        value={props.value}
        onChange={props.onChange ? (e) => props.onChange?.(e.value) : undefined}
        onFocus={() => {
          focused = true;
        }}
        onBlur={() => {
          focused = false;
        }}
        softWrap={props.softWrap}
        scrollBeyondLastLine={false}
        class="flex-1 min-h-0"
        onLayout={(e) => {
          const h = Math.round(e.bounds.size.height);
          if (h !== viewportHeight()) viewportHeight.set(h);
        }}
        classes={{
          gutter: "px-2 border-r border-border",
          lineNumber: "text-muted-foreground",
          activeLineNumber: "text-muted-foreground",
          content: props.softWrap ? "min-w-0 py-2 px-3" : "min-w-full py-2 px-3",
          placeholder: "w-max text-muted-foreground",
        }}
        styles={{
          gutter: { minHeight: viewportHeight() },
          placeholder: { width: "max-content" },
        }}
        diagnostics={mergedDiagnostics()}
        decorations={mergedDecorations()}
      />
    </View>
  );
}

export interface CodeBlockProps {
  code: string;
  language?: string;
  title?: string;
  copyable?: boolean;
  copyLabel?: string;
  copiedLabel?: string;
  class?: string;
}

/** Read-only highlighted code block with optional title bar and clipboard copy action. */
export function CodeBlock(props: CodeBlockProps) {
  const copied = signal(false);
  const copy = () => {
    void Clipboard.write({ text: props.code }).then(
      () => {
        copied.set(true);
        setTimeout(() => copied.set(false), 1800);
      },
      () => undefined,
    );
  };
  const lang = props.language ?? "";
  const markdown = () => `\`\`\`${lang}\n${props.code}\n\`\`\``;

  return (
    <View class={`border border-border bg-card rounded-(--radius) overflow-hidden ${props.class ?? ""}`.trim()}>
      {props.title || props.copyable !== false ? (
        <View class="h-8 px-3 flex-row items-center justify-between gap-2 border-b border-border bg-surface">
          <Text class="text-xs font-mono text-muted-foreground">{props.title ?? (lang || "code")}</Text>
          {props.copyable !== false ? (
            <Button
              label={copied() ? (props.copiedLabel ?? "Copied") : (props.copyLabel ?? "Copy")}
              icon={copied() ? "check" : "copy"}
              variant="ghost"
              size="xs"
              onPress={copy}
            />
          ) : null}
        </View>
      ) : null}
      <View class="p-3">
        <TextView
          markdown={markdown()}
          selectable
          classes={{
            codeBlock: "bg-transparent border-0 p-0 m-0 font-mono text-sm",
          }}
        />
      </View>
    </View>
  );
}
