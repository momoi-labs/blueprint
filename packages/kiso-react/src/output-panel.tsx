"use client";

import { useState, type ComponentProps, type ReactNode } from "react";
import { clsx as cn } from "clsx";
import { Badge } from "./badge.js";
import { Button } from "./button.js";
import { Spinner } from "./spinner.js";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "./tabs.js";

export type OutputPanelState = "idle" | "running" | "done";

export type OutputPanelTab = {
  value: string;
  label: ReactNode;
  count?: number;
  content: ReactNode;
};

export type OutputPanelLabels = { running: string; empty: string };

const outputPanelLabels: OutputPanelLabels = {
  running: "Running…",
  empty: "Run the code to see its output.",
};

export type OutputPanelProps = Omit<ComponentProps<"section">, "title"> & {
  title?: ReactNode;
  meta?: ReactNode;
  state?: OutputPanelState;
  tabs?: OutputPanelTab[];
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  empty?: ReactNode;
  labels?: Partial<OutputPanelLabels>;
};

export function OutputPanel({ className, title, meta, state = "done", tabs, value, defaultValue, onValueChange,
  empty, labels, children, ...props }: OutputPanelProps) {
  const text = { ...outputPanelLabels, ...labels };
  const [inner, setInner] = useState(() => defaultValue ?? tabs?.[0]?.value);
  const known = tabs?.some(tab => tab.value === inner) ?? false;
  const fallback = known ? inner : tabs?.[0]?.value;
  if (value === undefined && inner !== fallback) setInner(fallback);
  const current = value ?? fallback;
  const select = (next: string) => {
    if (value === undefined) setInner(next);
    onValueChange?.(next);
  };
  const busy = state === "running" || undefined;
  const status = <div className="output-panel-status" role="status">
    {state === "running" && <><Spinner size="sm" /><span>{text.running}</span></>}
  </div>;
  const blank = state === "idle"
    ? <div className="output-panel-empty">{empty ?? text.empty}</div>
    : null;
  return (
    <section data-slot="output-panel" data-state={state} className={cn("output-panel", className)} {...props}>
      {(title != null || meta != null) && <header className="output-panel-header">
        {title != null && <h3 className="output-panel-title">{title}</h3>}
        {meta != null && <div className="output-panel-meta">{meta}</div>}
      </header>}
      {tabs?.length
        ? <Tabs className="output-panel-tabs" value={current} onValueChange={select}>
            <TabsList>
              {tabs.map(tab => <TabsTrigger key={tab.value} value={tab.value}>
                {tab.label}
                {tab.count != null && <span className="output-panel-count">{tab.count}</span>}
              </TabsTrigger>)}
            </TabsList>
            {status}
            {tabs.map(tab => <TabsContent key={tab.value} value={tab.value} forceMount aria-busy={busy}
              className="output-panel-body">
              {blank ?? tab.content}
            </TabsContent>)}
          </Tabs>
        : <>{status}<div className="output-panel-body" aria-busy={busy}>{blank ?? children}</div></>}
    </section>
  );
}

export type OutputMessageKind = "ok" | "notice" | "warning" | "info";

export type OutputMessage = {
  id?: string;
  kind: OutputMessageKind;
  text: ReactNode;
  context?: ReactNode;
  note?: ReactNode;
};

export type OutputMessagesProps = ComponentProps<"ol"> & {
  messages: OutputMessage[];
  labels?: Partial<Record<OutputMessageKind, string>>;
};

const messageLabels: Record<OutputMessageKind, string> = {
  ok: "OK", notice: "NOTICE", warning: "WARNING", info: "INFO",
};
const messageVariants = { ok: "success", notice: "info", warning: "warning", info: "neutral" } as const;

export function OutputMessages({ className, messages, labels, ...props }: OutputMessagesProps) {
  const text = { ...messageLabels, ...labels };
  return (
    <ol data-slot="output-messages" className={cn("output-messages", className)} {...props}>
      {messages.map((message, index) => <li key={message.id ?? index} className="output-message"
        data-kind={message.kind}>
        <Badge variant={messageVariants[message.kind]} className="output-message-kind">{text[message.kind]}</Badge>
        <div className="output-message-body">
          <div className="output-message-text">{message.text}</div>
          {message.context != null && <div className="output-message-context">{message.context}</div>}
          {message.note != null && <div className="output-message-note">{message.note}</div>}
        </div>
      </li>)}
    </ol>
  );
}

export type ErrorDetailLabels = {
  detail: string;
  hint: string;
  context: string;
  line: (line: number) => string;
  jump: (line: number) => string;
};

const errorLabels: ErrorDetailLabels = {
  detail: "Detail",
  hint: "Hint",
  context: "Context",
  line: line => `Line ${line}`,
  jump: line => `Go to line ${line}`,
};

export type ErrorDetailProps = Omit<ComponentProps<"div">, "children"> & {
  code?: string;
  message: ReactNode;
  detail?: ReactNode;
  hint?: ReactNode;
  context?: ReactNode;
  line?: number;
  jumpLabel?: string;
  onJump?: (line: number | undefined) => void;
  labels?: Partial<ErrorDetailLabels>;
};

export function ErrorDetail({ className, code, message, detail, hint, context, line, jumpLabel, onJump, labels,
  ...props }: ErrorDetailProps) {
  const text = { ...errorLabels, ...labels };
  const rows = [[text.detail, detail], [text.hint, hint], [text.context, context]]
    .filter(([, value]) => value != null) as [string, ReactNode][];
  return (
    <div data-slot="error-detail" role="alert" className={cn("error-detail", className)} {...props}>
      <div className="error-detail-head">
        {code && <span className="error-detail-code">{code}</span>}
        <p className="error-detail-message">{message}</p>
      </div>
      {rows.length > 0 && <dl className="error-detail-fields">
        {rows.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
      </dl>}
      {(line != null || onJump) && <div className="error-detail-foot">
        {line != null && <span className="error-detail-line">{text.line(line)}</span>}
        {onJump && <Button size="sm" variant="ghost" className="error-detail-jump" onClick={() => onJump(line)}>
          {jumpLabel ?? (line != null ? text.jump(line) : text.context)}
        </Button>}
      </div>}
    </div>
  );
}

export type ResultGridColumn = { name: string; type?: string; align?: "start" | "end" };
export type ResultGridValue = string | number | bigint | boolean | null | undefined;

export type ResultGridLabels = { null: string; rows: (count: number) => string };

const gridLabels: ResultGridLabels = {
  null: "NULL",
  rows: count => `${count} ${count === 1 ? "row" : "rows"}`,
};

const numericType = /^(int|integer|smallint|bigint|int[248]|numeric|decimal|real|float[48]?|double( precision)?|money|serial|bigserial|oid|number)\b/i;

export type ResultGridProps = Omit<ComponentProps<"div">, "children"> & {
  columns: ResultGridColumn[];
  rows: ResultGridValue[][];
  rowCount?: number;
  durationLabel?: ReactNode;
  label?: string;
  labels?: Partial<ResultGridLabels>;
};

export function ResultGrid({ className, columns, rows, rowCount, durationLabel, label = "Result", labels,
  ...props }: ResultGridProps) {
  const text = { ...gridLabels, ...labels };
  const align = columns.map((column, index) => column.align
    ?? (column.type && numericType.test(column.type) ? "end"
      : rows.some(row => typeof row[index] === "number" || typeof row[index] === "bigint") ? "end" : "start"));
  const count = rowCount ?? rows.length;
  return (
    <div data-slot="result-grid" className={cn("result-grid", className)} {...props}>
      <div className="result-grid-scroll" role="region" aria-label={label} tabIndex={0}>
        <table className="result-grid-table">
          <thead>
            <tr>{columns.map((column, index) => <th key={index} scope="col" data-align={align[index]}>
              <span className="result-grid-name">{column.name}</span>
              {column.type && <span className="result-grid-type">{column.type}</span>}
            </th>)}</tr>
          </thead>
          <tbody>
            {rows.map((row, rowIndex) => <tr key={rowIndex}>
              {columns.map((_, index) => {
                const cell = row[index];
                return <td key={index} data-align={align[index]}>
                  {cell == null ? <span className="result-grid-null">{text.null}</span> : String(cell)}
                </td>;
              })}
            </tr>)}
          </tbody>
        </table>
      </div>
      <div className="result-grid-footer">
        <span>{text.rows(count)}</span>
        {durationLabel != null && <span>{durationLabel}</span>}
      </div>
    </div>
  );
}
