"use client";

import { useId, useState, type ComponentProps, type CSSProperties, type ReactNode } from "react";
import { clsx as cn } from "clsx";
import { Check, ChevronRight, Minus, X } from "lucide-react";
import { Badge } from "./badge.js";
import { Button } from "./button.js";
import { ErrorDetail, type ErrorDetailProps } from "./output-panel.js";

export type TestStatus = "pass" | "fail" | "skip";

export type TestResult = {
  id: string;
  index?: number;
  name: string;
  status: TestStatus;
  durationMs?: number;
  group?: string;
  detail?: ReactNode;
  have?: ReactNode;
  want?: ReactNode;
  location?: string;
  line?: number;
};

export type TestRunnerFilter = "all" | "passed" | "failed";

export type TestRunnerLabels = {
  summary: (passed: number, total: number) => string;
  failed: (count: number) => string;
  skipped: (count: number) => string;
  aborted: string;
  filter: string;
  all: string;
  passed: string;
  failing: string;
  group: string;
  allGroups: string;
  rerun: string;
  rerunFailed: string;
  have: string;
  want: string;
  jump: (test: TestResult) => string;
  empty: string;
  noMatch: string;
  status: Record<TestStatus, string>;
  duration: (ms: number) => string;
};

const defaultLabels: TestRunnerLabels = {
  summary: (passed, total) => `${passed}/${total} passed`,
  failed: count => `${count} failed`,
  skipped: count => `${count} skipped`,
  aborted: "Aborted",
  filter: "Filter tests",
  all: "All",
  passed: "Passed",
  failing: "Failed",
  group: "Group",
  allGroups: "All groups",
  rerun: "Rerun",
  rerunFailed: "Rerun failed",
  have: "have",
  want: "want",
  jump: test => test.line != null ? `Go to line ${test.line}` : `Go to ${test.location ?? "source"}`,
  empty: "No tests ran.",
  noMatch: "No tests match this filter.",
  status: { pass: "Passed", fail: "Failed", skip: "Skipped" },
  duration: ms => ms < 1000 ? `${Math.round(ms)} ms` : `${(ms / 1000).toFixed(2)} s`,
};

export type TestRunnerProps = Omit<ComponentProps<"div">, "children" | "onError"> & {
  tests: TestResult[];
  planCount?: number;
  durationLabel?: ReactNode;
  error?: ErrorDetailProps;
  onRerun?: () => void;
  onRerunFailed?: () => void;
  onJump?: (test: TestResult) => void;
  filter?: TestRunnerFilter;
  defaultFilter?: TestRunnerFilter;
  onFilterChange?: (filter: TestRunnerFilter) => void;
  defaultExpanded?: string[];
  labels?: Omit<Partial<TestRunnerLabels>, "status"> & { status?: Partial<Record<TestStatus, string>> };
};

const icons = { pass: Check, fail: X, skip: Minus };

const shownValue = (value: TestResult["have"]) => value === null ? "null"
  : typeof value === "boolean" ? String(value) : value;

export function TestRunner({ className, tests, planCount, durationLabel, error, onRerun, onRerunFailed, onJump,
  filter: controlled, defaultFilter = "all", onFilterChange, defaultExpanded = [], labels, ...props }: TestRunnerProps) {
  const text = { ...defaultLabels, ...labels, status: { ...defaultLabels.status, ...labels?.status } };
  const id = useId();
  const [inner, setInner] = useState<TestRunnerFilter>(defaultFilter);
  const filter = controlled ?? inner;
  const [group, setGroup] = useState<string | undefined>();
  const [expanded, setExpanded] = useState(() => new Set(defaultExpanded));
  const passed = tests.filter(test => test.status === "pass").length;
  const failed = tests.filter(test => test.status === "fail").length;
  const skipped = tests.filter(test => test.status === "skip").length;
  const total = Math.max(planCount ?? tests.length, tests.length);
  const groups = Array.from(new Set(tests.flatMap(test => test.group ? [test.group] : [])));
  if (group !== undefined && !groups.includes(group)) setGroup(undefined);
  const activeGroup = group !== undefined && groups.includes(group) ? group : undefined;
  const shown = tests.filter(test => (filter === "all" || (filter === "passed" ? test.status === "pass" : test.status === "fail"))
    && (activeGroup === undefined || test.group === activeGroup));
  const choose = (next: TestRunnerFilter) => {
    if (controlled === undefined) setInner(next);
    onFilterChange?.(next);
  };
  const toggle = (key: string) => setExpanded(current => {
    const next = new Set(current);
    if (next.has(key)) next.delete(key); else next.add(key);
    return next;
  });
  const state = error ? "aborted" : failed > 0 ? "fail" : tests.length ? "pass" : "empty";
  const share = (count: number) => total ? count / total : 0;

  return (
    <div data-slot="test-runner" data-state={state} className={cn("test-runner", className)} {...props}>
      <div className="test-runner-summary">
        <span className="test-runner-count">{text.summary(passed, total)}</span>
        {failed > 0 && <Badge variant="danger">{text.failed(failed)}</Badge>}
        {skipped > 0 && <Badge>{text.skipped(skipped)}</Badge>}
        {error && <Badge variant="danger">{text.aborted}</Badge>}
        {durationLabel != null && <span className="test-runner-duration">{durationLabel}</span>}
        {(onRerun || onRerunFailed) && <div className="test-runner-actions">
          {onRerunFailed && failed > 0 && <Button size="sm" onClick={onRerunFailed}>{text.rerunFailed}</Button>}
          {onRerun && <Button size="sm" onClick={onRerun}>{text.rerun}</Button>}
        </div>}
      </div>
      <div className="test-runner-bar" role="img" aria-label={[text.summary(passed, total),
        failed ? text.failed(failed) : "", skipped ? text.skipped(skipped) : ""].filter(Boolean).join(", ")}>
        <span data-status="pass" style={{ "--test-runner-share": share(passed) } as CSSProperties} />
        <span data-status="fail" style={{ "--test-runner-share": share(failed) } as CSSProperties} />
        <span data-status="skip" style={{ "--test-runner-share": share(skipped) } as CSSProperties} />
      </div>
      {error && <ErrorDetail {...error} />}
      {tests.length > 0 && <div className="test-runner-filters">
        <div className="test-runner-filter" role="group" aria-label={text.filter}>
          {(["all", "passed", "failed"] as const).map(option => <button key={option} type="button"
            aria-pressed={filter === option} onClick={() => choose(option)}>
            {option === "all" ? text.all : option === "passed" ? text.passed : text.failing}
            <span className="test-runner-filter-count">
              {option === "all" ? tests.length : option === "passed" ? passed : failed}
            </span>
          </button>)}
        </div>
        {groups.length > 0 && <div className="test-runner-filter" role="group" aria-label={text.group}>
          <button type="button" aria-pressed={activeGroup === undefined} onClick={() => setGroup(undefined)}>
            {text.allGroups}
          </button>
          {groups.map(name => <button key={name} type="button" aria-pressed={activeGroup === name}
            onClick={() => setGroup(name)}>{name}</button>)}
        </div>}
      </div>}
      {tests.length === 0 && !error && <p className="test-runner-empty">{text.empty}</p>}
      {tests.length > 0 && shown.length === 0 && <p className="test-runner-empty">{text.noMatch}</p>}
      {shown.length > 0 && <ol className="test-runner-list">
        {shown.map((test, row) => {
          const Icon = icons[test.status];
          const open = expanded.has(test.id);
          const diff = test.have !== undefined || test.want !== undefined;
          const more = test.status === "fail" && (test.detail != null || diff
            || test.location != null || test.line != null);
          const panel = `${id}-row-${row}`;
          const head = <>
            {more
              ? <ChevronRight className="icon test-runner-chevron" aria-hidden="true" />
              : <span className="test-runner-chevron" aria-hidden="true" />}
            <span className="test-runner-status" data-status={test.status} role="img"
              aria-label={text.status[test.status]}>
              <Icon className="icon" aria-hidden="true" />
            </span>
            {test.index != null && <span className="test-runner-index">{test.index}</span>}
            <span className="test-runner-name">{test.name}</span>
            {test.group && <span className="test-runner-group">{test.group}</span>}
            {test.durationMs != null && <span className="test-runner-time">{text.duration(test.durationMs)}</span>}
          </>;
          return <li key={test.id} className="test-runner-row" data-status={test.status} data-open={open || undefined}>
            {more
              ? <button type="button" className="test-runner-head" aria-expanded={open} aria-controls={open ? panel : undefined}
                  onClick={() => toggle(test.id)}>{head}</button>
              : <div className="test-runner-head">{head}</div>}
            {more && open && <div className="test-runner-detail" id={panel}>
              {test.detail != null && <pre className="test-runner-diagnostic">{test.detail}</pre>}
              {diff && <dl className="test-runner-diff">
                {test.have !== undefined && <div data-side="have"><dt>{text.have}</dt><dd>{shownValue(test.have)}</dd></div>}
                {test.want !== undefined && <div data-side="want"><dt>{text.want}</dt><dd>{shownValue(test.want)}</dd></div>}
              </dl>}
              {(test.location != null || test.line != null) && <div className="test-runner-source">
                {test.location != null && <span className="test-runner-location">{test.location}</span>}
                {onJump && <Button size="sm" variant="ghost" onClick={() => onJump(test)}>{text.jump(test)}</Button>}
              </div>}
            </div>}
          </li>;
        })}
      </ol>}
    </div>
  );
}
