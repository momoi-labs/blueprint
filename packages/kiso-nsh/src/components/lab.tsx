import { Clipboard, reduceMotion, Scroll, signal, Text, View, type JSX } from "nsh";
import { TextView } from "nsh/base";
import { kisoFonts } from "../fonts";
import { Icon } from "../icons";
import { Badge, StatusBadge } from "./badge";
import { Button, IconButton } from "./button";
import { CodeEditor } from "./code";
import { Tabs } from "./tabs";

export interface MarkdownEditorProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  defaultMode?: "write" | "preview" | "split";
  accessibilityLabel?: string;
  class?: string;
}

/**
 * Kiso MarkdownEditor combining formatting toolbar, `CodeEditor` (`language="markdown"`),
 * live native `TextView` preview, word count, and `write` / `preview` / `split` modes.
 */
export function MarkdownEditor(props: MarkdownEditorProps) {
  const mode = signal<"write" | "preview" | "split">(props.defaultMode ?? "write");
  const appendSnippet = (snippet: string) => {
    const base = props.value;
    const sep = base.length === 0 || base.endsWith("\n") || base.endsWith(" ") ? "" : "\n";
    props.onChange(`${base}${sep}${snippet}`);
  };
  const wordCount = () => {
    const trimmed = props.value.trim();
    return trimmed ? trimmed.split(/\s+/).length : 0;
  };
  return (
    <View class={`border border-border bg-card rounded-(--radius) overflow-hidden ${props.class ?? ""}`.trim()}>
      <View class="px-3 py-1.5 border-b border-border bg-surface flex-row flex-wrap items-center justify-between gap-2">
        <Tabs
          variant="segmented"
          value={mode()}
          onChange={(id) => mode.set(id as "write" | "preview" | "split")}
          items={[
            { id: "write", label: "Write", icon: "pencil" },
            { id: "preview", label: "Preview", icon: "eye" },
            { id: "split", label: "Split", icon: "layout-grid" },
          ]}
        />
        <View class="flex-row items-center gap-0.5">
          {mode() !== "preview" ? (
            <>
              <IconButton accessibilityLabel="Bold" icon="bold" size="xs" variant="ghost" onPress={() => appendSnippet("**bold text**")} />
              <IconButton accessibilityLabel="Italic" icon="italic" size="xs" variant="ghost" onPress={() => appendSnippet("*italic text*")} />
              <IconButton accessibilityLabel="Heading" icon="heading" size="xs" variant="ghost" onPress={() => appendSnippet("## Heading")} />
              <IconButton accessibilityLabel="Inline code" icon="code" size="xs" variant="ghost" onPress={() => appendSnippet("`code`")} />
              <IconButton accessibilityLabel="Bullet list" icon="list" size="xs" variant="ghost" onPress={() => appendSnippet("- Item")} />
              <IconButton accessibilityLabel="Quote" icon="quote" size="xs" variant="ghost" onPress={() => appendSnippet("> Quote")} />
              <IconButton accessibilityLabel="Link" icon="link" size="xs" variant="ghost" onPress={() => appendSnippet("[label](https://example.com)")} />
            </>
          ) : null}
          <Text class="text-[11px] font-mono text-subtle-foreground pl-2 tabular-nums">{() => `${wordCount()}w`}</Text>
        </View>
      </View>
      <View class="flex-row min-h-[200px]">
        {() =>
          mode() === "write" || mode() === "split" ? (
            <View class="flex-1 min-w-0">
              <CodeEditor
                accessibilityLabel={props.accessibilityLabel ?? "Markdown editor"}
                language="markdown"
                value={props.value}
                onChange={props.onChange}
                placeholder={props.placeholder ?? "Write Markdown…"}
                softWrap
                lineNumbers={false}
                class="border-0 rounded-none min-h-[200px]"
              />
            </View>
          ) : null
        }
        {() =>
          mode() === "preview" || mode() === "split" ? (
            <Scroll class={`flex-1 min-w-0 p-3 ${mode() === "split" ? "border-l border-border" : ""}`}>
              <TextView markdown={props.value || "*Nothing to preview.*"} selectable />
            </Scroll>
          ) : null
        }
      </View>
    </View>
  );
}

export interface OutputRow {
  kind: "notice" | "error" | "output" | "info";
  code?: string;
  message: string;
  detail?: string;
  hint?: string;
  location?: string;
}

export interface OutputPanelProps {
  title?: string;
  rows: readonly OutputRow[];
  rawText?: string;
  emptyText?: string;
  class?: string;
}

/** Structured command / SQL diagnostic output panel with kind filter, copy-to-clipboard, and raw view toggle. */
export function OutputPanel(props: OutputPanelProps) {
  const showRaw = signal(false);
  const filterKind = signal<"all" | "error" | "notice">("all");
  const copied = signal(false);

  const visibleRows = () => {
    const f = filterKind();
    if (f === "all") return props.rows;
    return props.rows.filter((r) => r.kind === f);
  };

  const copyOutput = () => {
    const text =
      props.rawText ??
      props.rows.map((r) => `[${r.kind.toUpperCase()}]${r.code ? ` ${r.code}` : ""} ${r.message}`).join("\n");
    void Clipboard.write({ text }).then(() => {
      copied.set(true);
      setTimeout(() => copied.set(false), 1500);
    });
  };

  const rowBadge = (kind: OutputRow["kind"]) => {
    if (kind === "error") return <Badge tone="danger">ERROR</Badge>;
    if (kind === "notice") return <Badge tone="info">NOTICE</Badge>;
    if (kind === "info") return <Badge tone="neutral">INFO</Badge>;
    return <Badge tone="success">OK</Badge>;
  };

  return (
    <View class={`border border-border bg-card rounded-(--radius-surface) overflow-hidden ${props.class ?? ""}`.trim()}>
      <View class="h-9 px-3 border-b border-border bg-surface flex-row items-center justify-between gap-2">
        <View class="flex-row items-center gap-2">
          <Text class="text-xs font-semibold text-muted-foreground">{(props.title ?? "Output").toUpperCase()}</Text>
          {props.rows.length > 0 && !showRaw() ? (
            <View class="flex-row items-center gap-1">
              <Button label="All" size="xs" variant={filterKind() === "all" ? "default" : "ghost"} onPress={() => filterKind.set("all")} />
              <Button label="Errors" size="xs" variant={filterKind() === "error" ? "default" : "ghost"} onPress={() => filterKind.set("error")} />
              <Button label="Notices" size="xs" variant={filterKind() === "notice" ? "default" : "ghost"} onPress={() => filterKind.set("notice")} />
            </View>
          ) : null}
        </View>
        <View class="flex-row items-center gap-1">
          {props.rows.length > 0 || props.rawText ? (
            <Button
              label={copied() ? "Copied" : "Copy"}
              icon={copied() ? "check" : "copy"}
              size="xs"
              variant="ghost"
              onPress={copyOutput}
            />
          ) : null}
          {props.rawText ? (
            <Button
              label={showRaw() ? "Formatted" : "Raw"}
              icon="code-xml"
              size="xs"
              variant="ghost"
              selected={showRaw()}
              onPress={() => showRaw.set(!showRaw())}
            />
          ) : null}
        </View>
      </View>
      <Scroll class="flex-1 min-h-0 p-3">
        {() =>
          showRaw() && props.rawText ? (
            <Text class="text-xs text-foreground" style={{ fontFamily: kisoFonts.mono }}>
              {props.rawText}
            </Text>
          ) : visibleRows().length === 0 ? (
            <Text class="text-sm text-muted-foreground">{props.emptyText ?? "No output yet."}</Text>
          ) : (
            <View class="gap-2.5">
              {visibleRows().map((row) => (
                <View class="p-2.5 rounded-sm border border-border bg-surface gap-1">
                  <View class="flex-row items-center gap-2">
                    {rowBadge(row.kind)}
                    {row.code ? <Text class="text-xs font-mono text-muted-foreground">{row.code}</Text> : null}
                    {row.location ? <Text class="text-xs font-mono text-subtle-foreground ml-auto">{row.location}</Text> : null}
                  </View>
                  <Text class="text-sm text-foreground">{row.message}</Text>
                  {row.detail ? <Text class="text-xs text-muted-foreground">{`DETAIL: ${row.detail}`}</Text> : null}
                  {row.hint ? <Text class="text-xs text-info">{`HINT: ${row.hint}`}</Text> : null}
                </View>
              ))}
            </View>
          )
        }
      </Scroll>
    </View>
  );
}

export interface TestCaseResult {
  id: string;
  name: string;
  status: "pass" | "fail" | "pending" | "running";
  duration?: string;
  message?: string;
}

export interface TestRunnerProps {
  title?: string;
  cases: readonly TestCaseResult[];
  running?: boolean;
  onRun?: () => void;
  actions?: JSX.Element;
  class?: string;
}

/** Interactive assertion/test runner panel with status filters, running pulse, and failure details. */
export function TestRunner(props: TestRunnerProps) {
  const filter = signal<"all" | "fail" | "pass">("all");
  const passed = () => props.cases.filter((c) => c.status === "pass").length;
  const failed = () => props.cases.filter((c) => c.status === "fail").length;
  const shown = () => {
    const f = filter();
    if (f === "all") return props.cases;
    return props.cases.filter((c) => c.status === f);
  };

  return (
    <View class={`border border-border bg-card rounded-(--radius-surface) overflow-hidden ${props.class ?? ""}`.trim()}>
      <View class="px-3 py-2 border-b border-border bg-surface flex-row flex-wrap items-center justify-between gap-2">
        <View class="flex-row items-center gap-2">
          <Text class="text-sm font-semibold text-foreground">{props.title ?? "Tests"}</Text>
          <StatusBadge tone={failed() > 0 ? "danger" : passed() === props.cases.length && props.cases.length > 0 ? "success" : "neutral"}>
            {`${passed()}/${props.cases.length} passed`}
          </StatusBadge>
        </View>
        <View class="flex-row items-center gap-1.5">
          {props.cases.length > 1 ? (
            <View class="flex-row items-center gap-0.5">
              <Button label="All" size="xs" variant={filter() === "all" ? "default" : "ghost"} onPress={() => filter.set("all")} />
              <Button label={`Fail (${failed()})`} size="xs" variant={filter() === "fail" ? "default" : "ghost"} onPress={() => filter.set("fail")} />
              <Button label={`Pass (${passed()})`} size="xs" variant={filter() === "pass" ? "default" : "ghost"} onPress={() => filter.set("pass")} />
            </View>
          ) : null}
          {props.actions}
          {props.onRun ? (
            <Button
              label={props.running ? "Running…" : "Run tests"}
              icon="play"
              size="xs"
              variant="primary"
              disabled={props.running}
              busy={props.running}
              onPress={props.onRun}
            />
          ) : null}
        </View>
      </View>
      <View>
        {() =>
          shown().length === 0 ? (
            <Text class="px-3 py-4 text-xs text-muted-foreground">No tests match this filter.</Text>
          ) : (
            shown().map((tc) => (
              <View class="px-3 py-2 border-b border-border last:border-b-0 gap-1">
                <View class="flex-row items-center justify-between gap-2">
                  <View class="flex-row items-center gap-2 flex-1 min-w-0">
                    {tc.status === "running" ? (
                      <View class="relative w-4 h-4 items-center justify-center">
                        {!reduceMotion() ? <View class="absolute inset-0 rounded-full bg-info-surface animate-pulse" /> : null}
                        <View class="w-2 h-2 rounded-full bg-info" />
                      </View>
                    ) : (
                      <Icon
                        name={tc.status === "pass" ? "circle-check" : tc.status === "fail" ? "circle-x" : "circle-dashed"}
                        size={15}
                        tone={tc.status === "pass" ? "success" : tc.status === "fail" ? "danger" : "muted"}
                      />
                    )}
                    <Text class="text-sm text-foreground truncate">{tc.name}</Text>
                  </View>
                  {tc.duration ? <Text class="text-xs font-mono text-muted-foreground tabular-nums">{tc.duration}</Text> : null}
                </View>
                {tc.message ? <Text class="pl-6 text-xs font-mono text-danger">{tc.message}</Text> : null}
              </View>
            ))
          )
        }
      </View>
    </View>
  );
}
