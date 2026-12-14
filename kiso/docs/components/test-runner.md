# TestRunner

Lists the results of a unit-test run, such as pgTAP or Vitest. It shows a
summary, filters by status and group, and opens a failing test to show its
diagnostic and the value it got against the value it wanted. It does not run
tests; the product runs them and passes the results in.

## Anatomy and API

1. **Summary**: passed over total, a failed Badge, a skipped Badge, an
   aborted Badge, the duration and the rerun actions.
2. **Bar**: one proportional bar for passed, failed and skipped.
3. **Error (optional)**: an [ErrorDetail](output-panel.md#errordetail) when
   the run aborted.
4. **Filters**: status (`all`, `passed`, `failed`) and, when tests have a
   `group`, one button per group.
5. **List**: one row per test. A failing row with details is a button that
   opens its detail: the diagnostic, a two-row `have` and `want` diff and the
   source location with a jump action.

```tsx
<TestRunner tests={results} planCount={plan} durationLabel="18 ms"
  onRerun={run} onRerunFailed={runFailed} onJump={(test) => setErrorLine(test.line)} />
```

| Prop | Default | Behavior |
| --- | --- | --- |
| `tests` | required | `{ id, index?, name, status, durationMs?, group?, detail?, have?, want?, location?, line? }[]`. `status` is `pass`, `fail` or `skip`. |
| `planCount` | `tests.length` | Planned total, as from a TAP plan. Tests that never ran count against the pass share. |
| `durationLabel` | none | Duration of the whole run. |
| `error` | none | ErrorDetail props. Shows the box and an Aborted badge. |
| `onRerun`, `onRerunFailed` | none | Show the Rerun and Rerun failed buttons. Rerun failed shows only when a test failed. |
| `onJump` | none | Shows a jump button in an open failure and receives the test. |
| `filter`, `defaultFilter`, `onFilterChange` | `"all"` | The status filter, controlled or not. |
| `defaultExpanded` | `[]` | IDs of failures open at first render. |
| `labels` | English | Every visible string. Functions take counts or the test. |

`labels` keys: `summary(passed, total)`, `failed(n)`, `skipped(n)`, `aborted`,
`filter`, `all`, `passed`, `failing`, `group`, `allGroups`, `rerun`,
`rerunFailed`, `have`, `want`, `jump(test)`, `empty`, `noMatch`,
`status.pass`, `status.fail`, `status.skip` and `duration(ms)`. Every key is
optional, including each `status` key. A product in Portuguese passes, for
example, `{ summary: (p, t) => \`${p}/${t} passaram\`, status: { fail: "Falhou" } }`.

`have` and `want` show `true`, `false` and `null` as text. Leave a side
`undefined` to omit it.

## Layout

The summary and the filters wrap. A row is a grid of chevron, status icon,
index, name, group and time, each in its own column, so a test without an
index keeps its name in place. The name and the group wrap instead of
widening the page, in rows and in the group filter.
Below 640px the group and time move under the name and the detail drops its
indent, so the list fits a 390px viewport without horizontal scroll.

## States

| State | Behavior |
| --- | --- |
| Pass | Every test passed. The bar is all `--color-status-success`. |
| Fail | The failed Badge shows and failing names use `--color-danger`. |
| Aborted | `error` is set. The ErrorDetail shows above the list. |
| Empty | No tests and no error: the empty label. |
| No match | A filter hides every test: the no-match label. |
| Open | A failing row shows its detail and rotates its chevron. |

## Accessibility

- Filters are buttons with `aria-pressed`, in groups named by `labels.filter`
  and `labels.group`.
- A failing row with details is a button with `aria-expanded`. While open,
  `aria-controls` names its detail panel.
- When a new run drops the selected group, the group filter returns to all
  groups and stays there when a later run brings the group back.
- On a coarse pointer, filters and row buttons are at least
  `--size-touch-min` tall.
- Each status icon has `role="img"` and a text name, so status is not color
  alone. The bar is `role="img"` with the summary as its name.
- The have and want rows have text labels and differ in more than color.

## Terminal

`tui-kiso` has no TestRunner. Print TAP-like lines: `ok 1 - name` and
`not ok 2 - name`, with the have and want under a failure.

## When to use

- Results of unit tests a person runs in the product, such as pgTAP tests
  of an exercise, grouped by exercise.

## When NOT to use

- Progress of a multi-step job; use [StepList](step-list.md).
- Pass or fail of one check; use [StatusBadge](status-badge.md).

## Tokens

Status uses `--color-success`, `--color-danger` and
`--color-muted-foreground`. The bar uses `--color-status-success`,
`--color-status-danger`, `--color-border-strong` and `--color-muted`. Pressed
filters use `--color-selected` and `--color-selected-foreground`; hover uses
`--color-accent-surface`; focus uses `--color-focus`. The diff marks
have with a `--color-danger` edge and want with a `--color-success` edge.
The diagnostic uses `--color-surface` and the code type role. Borders use
`--color-border`.

## Radix/shadcn mapping

Radix and shadcn/ui have no test runner. It composes Kiso
[Badge](badge.md), [Button](button.md) and
[ErrorDetail](output-panel.md#errordetail).
