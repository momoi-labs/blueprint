# MarkdownEditor

Edits a short piece of Markdown, such as a PDF footer strip or a lesson
notice, in a native textarea. It adds a format toolbar with inline marks, code
blocks and lists, completes variables
such as `{nome}` and shows a live preview that the product renders. Kiso ships
no Markdown parser.

## Anatomy and API

1. **Frame**: the FormField grouped control frame around everything. It
   carries the border, corners, marks, fill and the focus, invalid and
   disabled states.
2. **Toolbar**: a `role="toolbar"` row with the format buttons, the Variable
   menu and the line counter.
3. **Native textarea**: the value, caret, selection and editing.
4. **Variable list (optional)**: a listbox below the textarea while the text
   before the caret is `{` and a filter that matches.
5. **Preview strip (optional)**: a header and the product's rendering of the
   value, under the textarea, inside the same frame.

`MarkdownEditor` accepts textarea props. `value` and `defaultValue` are
strings, and `onChange` receives the native change event. Place it inside
[FormField](form-field.md), which supplies the Label, hint, error and ID
wiring.

```tsx
<FormField label="PDF footer strip" hint="Up to 3 lines." error={errors.strip}>
  <MarkdownEditor value={strip} onChange={(event) => setStrip(event.target.value)}
    variables={[{ token: "{nome}", label: "Student name" }]} maxLines={3}
    renderPreview={(value) => <InlineMarkdown source={value} />} previewMeta="Ana Souza" />
</FormField>
```

| Prop | Default | Behavior |
| --- | --- | --- |
| `features` | all seven | Which format actions show, in this order, and answer their shortcut: `"bold"`, `"italic"`, `"code"`, `"codeBlock"`, `"bulletList"`, `"orderedList"`, `"link"`. Pass `["bold", "italic", "code", "link"]` for inline-only text such as a 3-line footer strip. |
| `variables` | none | Variables to insert. `token` is the full text with braces, such as `"{nome}"`. The Variable menu and the `{` list show `label`, or `description` when `label` is omitted. With one or more variables, the Variable menu and `{` completion turn on. |
| `renderPreview` | none | Renders the value under the textarea on every change. Kiso does not parse or sanitize the value; the product does. |
| `previewMeta` | none | Short context at the end of the preview header, such as the record the preview uses. |
| `maxLines` | none | Shows `lines/maxLines` in the toolbar. Lines count after `\r\n` and `\r` become `\n`; an empty value has 0 lines. Over the limit, the frame and the counter get `data-over-limit="true"`. The value is never cut. |
| `labels` | English | All copy: `toolbarLabel`, `bold`, `italic`, `code`, `codeBlock` ("Code block"), `bulletList` ("Bullet list"), `orderedList` ("Numbered list"), `link`, `insertVariable`, `variablesListLabel`, `previewLabel`, `linesCount(count, max)` and `suggestionsAnnouncement(count, active)`. |
| `rows` | `3` | Visible lines. The textarea resizes vertically. |
| `className` | none | Goes on the frame. Other props go on the textarea. |

The editor does not set `aria-invalid` when the value passes `maxLines`.
Pass FormField's `error`, which sets it and names the problem in text.

## Editing

Every edit that the editor makes, from a button, a shortcut or a variable,
goes through the native textarea value and one `input` event. The product
gets one `onChange` per edit, in controlled and uncontrolled use, and the
caret or selection lands where the edit put it.

| Action | Result |
| --- | --- |
| Bold, `Ctrl/Cmd+B` | Wraps the selection in `**`. |
| Italic, `Ctrl/Cmd+I` | Wraps the selection in `*`. |
| Code, `Ctrl/Cmd+E` | Wraps the selection in backticks. |
| Link, `Ctrl/Cmd+K` | Writes `[selection](url)` and selects `url`. |
| Code block, `Ctrl/Cmd+Shift+E` | Fences the selection in a ```` ``` ```` block on its own lines and selects the code. |
| Bullet list, `Ctrl/Cmd+Shift+8` | Starts each selected line with `- `. |
| Numbered list, `Ctrl/Cmd+Shift+7` | Starts each selected line with `1. `, `2. `, `3. ` and so on. |
| Variable menu | Opens a menu of the variables. A pick inserts the token where the caret was when the menu opened. |

With no selection, an inline action or a code block inserts its label, such
as `**Bold**`, and selects the label. A code block that starts or ends mid-line
adds a line break first, so the fences always stand on their own lines.

The list actions work on every line that the selection touches. A selection
that ends at the start of a line leaves that line out. Blank lines in a
multi-line selection stay blank. When every non-blank line already has the
list's marker, the action removes the marker. Otherwise it adds the marker and
replaces the other list's marker, so a bullet list turns into a numbered list
in one step. Indentation stays. A collapsed caret moves with its text; a
selection covers the changed lines.

A shortcut only takes over the key when its feature is on and the field is
editable. `Ctrl/Cmd+E` without Shift stays inline code. Toolbar buttons keep
the textarea selection when clicked.

## Variable completion

Typing `{` followed by letters, digits, `_`, `.`, `/` or `-` opens the list
with the variables whose token or label contains that text, in any case.

| Key | With the list open |
| --- | --- |
| `ArrowDown`, `ArrowUp` | Moves the active option, and wraps. |
| `Enter`, `Tab` | Replaces the text from `{` to the caret with the token. A `}` right after the caret is consumed, so `{no|}` becomes `{nome}`. |
| `Shift+Tab` | Closes the list and moves focus back, as usual. |
| `Escape` | Closes only the list. An enclosing [Dialog](modal-dialog.md) stays open. |

When no variable matches, the list closes at once, so `Enter`, `Tab` and
`Shift+Tab` keep their native behavior. Clicking an option also inserts it.

## States

| State | Behavior |
| --- | --- |
| Default | The frame uses the field surface. Toolbar and preview are divided by `--color-border` lines. |
| Focus | The frame shows the field focus ring, as a grouped control does. |
| Completion open | The list floats under the textarea and scrolls past 12rem. The active option uses the selected colors. |
| Over the limit | The counter turns `--color-danger`. Show the error through FormField. |
| Invalid | FormField's error sets `aria-invalid` and colors the frame. |
| Read-only | The value is selectable. Toolbar, shortcuts, completion and the Variable menu do nothing. |
| Disabled | The frame uses the disabled surface. The toolbar, shortcuts, completion and the Variable menu do nothing. |
| Composing | During IME composition, the list closes, the toolbar and shortcuts wait, and Escape goes to the IME. Completion resumes when composition ends. |
| Forced colors | The active option uses `Highlight` and `HighlightText`. |

## Appearance

Inner parts have no fill, border, shadow or radius of their own beyond the
two dividers. Every border style, corner style and frame scope draws only the
frame. The completion list is a [menu](dropdown-menu.md) surface. Under a
Manga or Brush contour that clips the frame, the list can be cut at the frame
edge.

## Accessibility

- The textarea keeps its native textbox role. It does not take
  `role="combobox"` or `aria-expanded`, which a textbox does not allow.
- With variables, the textarea has `aria-haspopup="listbox"` and
  `aria-autocomplete="list"`. While the list shows, `aria-controls` names it
  and `aria-activedescendant` names the active option.
- A visually hidden polite live region announces the match count and the
  active option.
- The toolbar has `role="toolbar"` and the `toolbarLabel` name. Each format
  button has a text name. The code block and list buttons show Lucide icons
  (`SquareCode`, `List`, `ListOrdered`) with `aria-hidden="true"`.
- The line counter is part of the textarea description, as text such as
  "2 of 3 lines".
- The preview is plain content. It is not a live region, so a screen reader
  does not repeat every keystroke.

## Terminal

A terminal has no MarkdownEditor widget in `tui-kiso`. Use
[Textarea](textarea.md) and show the rendered result next to it.

See [terminal interfaces](../terminal-interfaces.md).

## When to use

- Short Markdown with variables that a product renders later, such as footer
  strips, notices and message templates, with inline marks, code blocks or
  simple lists.

## When NOT to use

- Plain text with no formatting; use [Textarea](textarea.md).
- Code or configuration; use [CodeEditor](code-editor.md).
- Long documents or work that needs headings, nested lists, tables or images;
  that needs a full editor.

## Tokens

The frame uses FormField's grouped control: `--color-card`, `--color-input`,
`--color-border-strong`, `--color-focus`, `--color-danger`,
`--color-disabled-surface` and `--color-disabled`. Dividers use
`--color-border`. The counter, the preview header and option labels use
`--color-muted-foreground`; the active option uses `--color-selected` and
`--color-selected-foreground`. Tokens and the counter use
`--type-role-code-font-family`. Padding uses `--spacing-xs`, `--spacing-sm`
and `--spacing-md`.

## Radix/shadcn mapping

Radix and shadcn/ui have no Markdown editor. This composes a native textarea
in Kiso's grouped field frame, a Kiso [Popover](popover.md) for the Variable
menu and the menu styles for the completion list.
