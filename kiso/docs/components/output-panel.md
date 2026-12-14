# OutputPanel

Shows what a run of code or a command returned: status messages, a structured
error and a typed result grid, usually in tabs. It does not run anything; the
product runs the code and passes the result in. Four exports work together:
`OutputPanel`, `OutputMessages`, `ErrorDetail` and `ResultGrid`.

## Anatomy and API

1. **Frame**: a card surface with an optional header.
2. **Header (optional)**: a `title` and a `meta` slot for a live badge, an
   engine status or a timer.
3. **Tabs (optional)**: [Tabs](tabs.md) with one trigger per output kind and
   an optional count.
4. **Body**: the selected tab's content, or `children` when there are no tabs.

```tsx
<OutputPanel title="Output" meta={<Badge variant="success">live</Badge>} state={state}
  tabs={[
    { value: "messages", label: "Messages", count: messages.length, content: <OutputMessages messages={messages} /> },
    { value: "result", label: "Result", content: <ResultGrid columns={columns} rows={rows} durationLabel="4 ms" /> },
    { value: "tests", label: "Tests", content: <TestRunner tests={tests} /> },
  ]} />
```

| Prop | Default | Behavior |
| --- | --- | --- |
| `title` | none | Heading of the panel. |
| `meta` | none | Content at the end of the header. |
| `state` | `"done"` | `idle` shows the empty text, `running` shows a Spinner and the running label and keeps the last output at full contrast, `done` shows the content. |
| `tabs` | none | `{ value, label, count?, content }[]`. Without tabs the panel shows `children`. |
| `value`, `defaultValue`, `onValueChange` | first tab | The selected tab, as on Tabs. An uncontrolled panel keeps its tab while it stays in `tabs`, even after a reorder. When the tab leaves, the panel selects the first tab and keeps it if the old tab comes back. When `tabs` becomes empty, the selection resets, and the first tab of the next list is selected. |
| `empty` | `labels.empty` | Content for the `idle` state. |
| `labels` | English | `running` and `empty`. |

### OutputMessages

`messages` is `{ id?, kind, text, context?, note? }[]`. `kind` is `ok`,
`notice`, `warning` or `info`, and each maps to a [Badge](badge.md): success,
info, warning and neutral. `labels` renames the badges, for example
`{ notice: "AVISO" }`. Text uses the code type role; context and note use
`--color-muted-foreground`.

### ErrorDetail

| Prop | Behavior |
| --- | --- |
| `message` | The error, in `--color-danger`. Required. |
| `code` | A short code, such as a SQLSTATE, in a bordered tag. |
| `detail`, `hint`, `context` | Labeled rows under the message. |
| `line` | One-based source line, shown as text. |
| `onJump`, `jumpLabel` | A ghost Button that receives `line`. Use it to move the caret or set `errorLine` on [CodeEditor](code-editor.md). |
| `labels` | `detail`, `hint`, `context`, `line(n)` and `jump(n)`. |

The box has `role="alert"`, so a new error is announced once.

### ResultGrid

| Prop | Behavior |
| --- | --- |
| `columns` | `{ name, type?, align? }[]`. The type shows under the name. |
| `rows` | Arrays of `string`, `number`, `bigint`, `boolean`, `null` or `undefined`, in column order. |
| `rowCount` | Count in the footer when the grid shows fewer rows than the query returned. Defaults to `rows.length`. |
| `durationLabel` | Text at the end of the footer. |
| `label` | Accessible name of the scroll region. Default `"Result"`. |
| `labels` | `null` and `rows(count)`. |

A column aligns to the end when `align` is `"end"`, when its type is numeric
(`int4`, `numeric`, `float8` and the like) or when a cell holds a number.
`null` and `undefined` render as the `NULL` label in italic
`--color-muted-foreground`, so an empty string stays distinct from no value.

## Layout

The grid scrolls inside its own region on both axes, with a sticky header, so
a wide result never widens the page; at 390px the panel fits the viewport and
the grid scrolls sideways. Cells keep their spaces and line breaks, do not wrap
and use tabular numerals. Below
640px a message and an error field stack their label over the value.

## States

| State | Behavior |
| --- | --- |
| Idle | The body shows the empty text in `--color-muted-foreground`. |
| Running | A small decorative Spinner and the running label in a `role="status"` region; the body keeps the last result at full contrast and sets `aria-busy`. |
| Done | The selected tab shows its content. |
| Error | Put an ErrorDetail in the messages tab, or in place of the grid. |

## Accessibility

- The tabs follow [Tabs](tabs.md): arrow keys move between triggers.
- Every tab panel stays mounted, so filters and open rows survive a tab
  switch. An inactive panel is `display: none`, out of the tab order and
  the accessibility tree.
- The status region stays mounted outside the busy body, so the running
  label is announced.
- The grid's scroll region is focusable and named, so a keyboard can scroll a
  wide result.
- Column headers are `th scope="col"`.
- ErrorDetail is `role="alert"`, and its jump action is a real button.
- Message kinds are text in the badge, not color alone.

## Terminal

`tui-kiso` has no OutputPanel. Print messages as lines with their kind, and a
result as a table.

## When to use

- The output of code a person runs in the product: a SQL lab, a playground,
  a live lesson stage.

## When NOT to use

- A stream of log lines; use [LogView](log-view.md).
- A sortable, paginated data list; use [Table](table.md).
- The error of one form field; use [FormField](form-field.md).

## Tokens

The frame uses `--color-card`, `--color-card-foreground`, `--color-border` and
`--radius-surface`. Counts use `--color-secondary` and
`--color-secondary-foreground`. ErrorDetail uses `--color-danger` text and a
`--color-danger-border` frame on `--color-card`. The grid uses
`--color-surface` for the header, `--color-border` between rows,
`--color-muted-foreground` for types and NULL and `--color-focus` for its
focus ring. Code text uses `--type-role-code-font-family` and
`--type-role-code-font-size`. Spacing uses `--spacing-2xs` to `--spacing-lg`.

## Radix/shadcn mapping

Tabs come from Radix through Kiso [Tabs](tabs.md). shadcn/ui has no output
panel; the grid is a plain table in its own scroll region.
