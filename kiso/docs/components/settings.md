# Settings

Builds a settings screen from sections and rows. One component family covers
three layouts: split sections with an aside, a sidebar with a section menu,
and a filterable table of parameters with an optional preview pane. Icons come
from `lucide-react`.

## Anatomy and API

| Component | Renders | Use |
| --- | --- | --- |
| `SettingsLayout` | the page shell | `variant` picks `"split"` (default), `"sidebar"` or `"table"`. `SettingsLayoutProps` is a union on `variant`. |
| `SettingsSplit` | `SettingsLayout variant="split"` | Sections with a 220px aside and a card. |
| `SettingsSection` | `<section aria-labelledby>` | Title, description, a `meta` slot and a framed group of rows. |
| `SettingsGroup` | a Card surface with `PanelShadow` | Groups rows when `framed={false}` or outside a section. |
| `SettingsRow` | one setting | Title, badges, description, note, origin, control, actions and an inline body. |
| `SettingsOriginAction` | a text button | One action on the origin line, such as Restore. |
| `SettingsRowActions` | status text and buttons | Save and Reset for a row body, usually as `footer`. |
| `SettingsSwitchLabel` | the on and off text of a Switch | Both labels share one grid cell, so the width never changes. |
| `SettingsFilterBar` | `role="search"` row | Search and filter controls above a table layout or in a settings Dialog header. |
| `SettingsDialogContent` | `DialogContent` at the settings size | Hosts a settings screen in a [Dialog](modal-dialog.md#sizes). |
| `SettingsTableSection` | a frameless section with a compact Table | Sections are divided by `Separator`. |
| `SettingsTableRow` | a row with an expand button and a detail row | Parameter name, value cells and a detail. |

### Split

```tsx
<SettingsSplit>
  <SettingsSection title="PDF output" description="How exported guides look." meta={changedCount}>
    <SettingsRow title="Watermark" active={on} whenInactive="disable"
      control={(ids) => <>
        <SettingsSwitchLabel checked={on} onLabel="Enabled" offLabel="Disabled" />
        <Switch checked={on} onCheckedChange={setOn} aria-labelledby={ids.titleId} />
      </>}
      footer={<SettingsRowActions status="Saved"><Button>Reset</Button></SettingsRowActions>}>
      <FormField label="Watermark text"><Input /></FormField>
    </SettingsRow>
  </SettingsSection>
</SettingsSplit>
```

### Sidebar

`sections` lists `{ id, title, icon?, badge?, href?, items? }`. The active
section shows its `items` as nested links. Below a 720px container width the
`Navigation` gives way to a `Select` labelled by `selectLabel`.

When `onSectionChange` or `onItemSelect(sectionId, itemId)` is set, a plain
click on a section or sub-item link calls it and prevents the default
navigation, so a single-page app can route itself. Cmd, Ctrl, Shift, Alt and
middle clicks still follow `href`. The narrow `Select` calls
`onSectionChange` too. Without it, picking a section navigates to its `href`,
or to `#id` when the section has no `href`.

```tsx
<SettingsLayout variant="sidebar" sections={sections} activeSection={section} onSectionChange={setSection}>
  <SettingsSection id="host" title="Host">...</SettingsSection>
</SettingsLayout>
```

### Table

```tsx
<SettingsLayout variant="table" filter={<SettingsFilterBar><Search aria-label="Filter" /></SettingsFilterBar>}
  aside={<ConfigPreview />} asideOpen={preview}>
  <SettingsTableSection title="Memory" columns={["Parameter", "Value"]}>
    <SettingsTableRow name="shared_buffers" cells={["4GB"]} detail={<ParameterDocs />} />
  </SettingsTableSection>
</SettingsLayout>
```

With `aside`, the layout renders one `Split` tree: main `Pane`, `Splitter` and
aside `Pane`. `asideOpen` only hides the splitter and the aside, so the rows
keep their state, focus and scroll. `mainDefaultSize` (68), `mainMinSize` (40)
and `mainMaxSize` (80) are the main pane percentages.

### Dialog

```tsx
<Dialog>
  <DialogTrigger asChild><Button>Project settings</Button></DialogTrigger>
  <SettingsDialogContent>
    <DialogHeader>
      <DialogTitle>Project settings</DialogTitle>
      <DialogDescription>What you change here applies to this project only.</DialogDescription>
      <SettingsFilterBar>
        <Search aria-label="Filter settings" value={query} onChange={search} />
        <div className="btn-group" role="group" aria-label="Show">
          <Button size="sm" aria-pressed={!onlyChanged}>All 11</Button>
          <Button size="sm" aria-pressed={onlyChanged}>Changed 3</Button>
        </div>
      </SettingsFilterBar>
    </DialogHeader>
    <DialogBody>
      <SettingsSplit>
        <SettingsSection title="Access" framed={false} reserveMeta={false}>
          <SettingsRow title="Guest link lifetime" control={days}
            origin={<><span>Workspace default: 3</span>
              <SettingsOriginAction onClick={restore}>Restore</SettingsOriginAction></>} />
        </SettingsSection>
      </SettingsSplit>
    </DialogBody>
    <DialogFooter>
      <SettingsRowActions status="11 of 11 settings">
        <DialogClose asChild><Button size="sm">Close</Button></DialogClose>
      </SettingsRowActions>
    </DialogFooter>
  </SettingsDialogContent>
</Dialog>
```

- The Dialog keeps one size while the filter changes the rows. Only the body
  scrolls, so the filter and the footer stay in view.
- In two columns, the section title stays in view while its rows scroll.
- When the section title stacks above the rows, it grows to heading size. The
  `aresta` visual style stacks it at every width.
- `SettingsFilterBar` in the header takes the search first. At a viewport
  width of 640px or less the search fills the first row and the other controls
  share the next one. A `.btn-group` stretches its buttons to the full row.
- When the filter matches nothing, put an
  [EmptyState](empty-state.md) `no-results` in the body with an action that
  clears the filter.
- `SettingsRowActions` in the footer puts the status at the start and the
  buttons at the end.

### Origin

`origin` says where the value of a row comes from: "Workspace default" while
the row follows its parent, or "Workspace default: 3 days" with a
`SettingsOriginAction` once it has its own value. The line has the same height
with and without the action, so the rows do not move. At a container width of
460px or less, the title and the origin line take the full width of the row,
above and below the control. Text too long for that width wraps to a second
line and moves the rows below, so keep it short.

A badge that comes and goes, such as "Changed here", can wrap under the title
and move the rows too. Keep it mounted and pass `data-active={changed}`:
`false` hides it and keeps its space.

```tsx
<SettingsRow title="Guest link lifetime" control={days}
  badges={<Badge variant="warning" data-active={changed}>Changed here</Badge>}
  origin={changed ? <OriginWithRestore /> : "Workspace default"} />
```

The action leaves when the default comes back, and focus would leave with it.
Move focus after the change is on screen, for example after `flushSync`. A
control focused before the rows move can end up out of view. Move it:

- to the control of the same row, when the row stays;
- to the control of the next row, when a filter such as "Changed" removes the
  row. Use the previous row when it was the last one;
- to the filter, when no row is left.

A Switch set back to the default under that filter removes its row as well, so
move focus the same way. Give each action a name that says which setting it
restores, such as "Restore Guest link lifetime".

`note` is for a technical name or value, in a monospace font. Use `origin`
for a sentence.

## Props

| Prop | Component | Default | Behavior |
| --- | --- | --- | --- |
| `headingLevel` | Section, TableSection | `"h3"` | `"h2"`, `"h3"` or `"h4"` to fit the page outline. |
| `framed` | Section | `true` | Puts the rows in a `SettingsGroup`. `false` renders them bare, flush with the section and divided by a hairline. |
| `note` | Section | none | Muted footnote under the rows. The `aresta` visual style sets it below the grouped card. |
| `meta` | Section | empty | Short count such as `1 changed here`. The slot keeps one line of height when empty. |
| `reserveMeta` | Section | `true` | `false` leaves out the empty `meta` line, for a section that never shows a count. |
| `origin` | Row | none | Where the value comes from, under the note. See [Origin](#origin). |
| `control` | Row | none | A node, or a function that receives `{ titleId, descriptionId }` to label the control. `descriptionId` is `undefined` when the row has no `description`. |
| `actions` | Row | none | Small actions after the control, behind a hairline. |
| `controlLayout` | Row | `"inline"` | `"stack"` puts the control under the text at 460px or less. Rows with `actions` stack there too. |
| `active` | Row | `true` | Whether the inline body applies. |
| `whenInactive` | Row | `"disable"` | `"disable"` keeps the body in place, disabled and `inert`. `"hide"` removes it with `hidden`. |
| `footer` | Row | none | Sits after the body and outside `inert`, so status text stays readable by screen readers. |
| `open`, `defaultOpen`, `onOpenChange` | TableRow | closed | Controlled or uncontrolled detail row. |
| `colSpan` | TableRow | cells + 1 | Columns the detail spans. |

Empty slots render nothing. `null`, `undefined`, `false` and `""` in
`children`, `footer`, `aside` or a section `badge` leave out the body, footer,
preview pane or badge, so `{cond && <Extra />}` never draws an empty box.

## States

- **Inactive, disable**: the body is a `<fieldset disabled inert>` labelled
  by the row title. Tab skips every control and link inside it. The text turns
  muted but keeps at least 4.5:1 contrast. Nothing moves: Switch, label, row,
  body, section and page height stay the same to 0.0px.
- **Inactive, hide**: the body is `hidden`.
- **Meta change**: the meta slot has a fixed one-line height, so a count that
  appears or clears does not move the section. With `reserveMeta={false}` it
  does.
- **Origin change**: the origin line keeps its height when its text changes or
  its action appears.
- **Badge change**: a badge with `data-active={false}` is hidden and keeps its
  space.
- **Expanded table row**: the button has `aria-expanded` and `aria-controls`;
  the chevron turns 90 degrees. The detail row always exists, hidden when
  closed.

## Responsive behavior

Every breakpoint is a container query, so the layout follows its own width in
a Dialog, a pane or a page.

| Container | Width | Change |
| --- | --- | --- |
| `kiso-settings` | `< 760px` | Section aside stacks above the card. |
| `kiso-settings` | `<= 460px` | Tighter row padding; rows with actions or `controlLayout="stack"` stack, the control rail spans the width; `SettingsRowActions` buttons share a 2-column grid. In a row with `origin`, the title and the origin line span the row and the control sits beside the description. |
| `kiso-settings-layout` | `< 720px` | Sidebar becomes a `Select`. |
| `kiso-settings-layout` | `< 860px` | Table aside stacks under the rows and the splitter leaves the tab order. |

## Accessibility

- Sections are `<section aria-labelledby>` landmarks named by their heading.
- The sidebar is a `<nav>` with `aria-current="page"` on the active section.
- `SettingsSwitchLabel` hides the inactive label with `visibility: hidden` and
  `aria-hidden`.
- `SettingsRowActions` status uses `role="status"`.
- `SettingsOriginAction` is a `<button type="button">`. On a coarse pointer its
  target grows to 44px without changing the line.

## When to use

- For a page where people read and change several settings of a product or
  one of its resources.
- `split` for a few sections read from top to bottom, `sidebar` when the
  sections need a menu, `table` for a long list of parameters that people
  filter.
- When a setting needs a title, a description and its control in one row.

## When NOT to use

- Do not use for a task with one submit action, such as creating a resource;
  use [Form](form.md).
- Do not use for one labelled field; use [FormField](form-field.md).
- Do not use for facts nobody edits; use [KV](kv.md).
- Do not use for records that people sort, select or page; use
  [Table](table.md).

## Tokens

Settings uses Kiso color, spacing, type and radius tokens only, plus the Card
surface for groups.

See the [settings pattern](../patterns/settings.md) for page-level guidance.
