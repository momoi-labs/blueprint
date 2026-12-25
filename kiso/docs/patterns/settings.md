# Settings

Configuration pages with predictable form layout and explicit save behavior.
Settings are preferences and product configuration — not entity CRUD for a
list of resources.

User story #31.

## Purpose

Let the person change durable product or workspace options with clear grouping,
immediate vs deferred persistence, and unambiguous save feedback.

## Component composition

| Region | Compose with | Role |
| --- | --- | --- |
| Page framing | [PageHeader](../components/page-header.md) | "Settings" or section title; section context; submit actions belong in FormActions |
| Section nav | [Tabs](../components/tabs.md) or Sidebar sub-nav [Link](../components/link.md)s | Split General / Notifications / API, etc. |
| Layout, sections and rows | [Settings](../components/settings.md) | Split sections, a sidebar with a section menu, or a filterable parameter table; rows disable or hide their inline body |
| Groups | [Card](../components/card.md) | One settings group per Card |
| Text / choice fields | [FormField](../components/form-field.md) | [Label](../components/label.md) + [Input](../components/input.md) / [Select](../components/select.md) / [Textarea](../components/textarea.md) + [HelperText](../components/helper-text.md) + [ValidationMessage](../components/validation-message.md) |
| Repeated values with their own options | [ChipInput](../components/chip-input.md) | One field for a list a person types, such as dependencies or scopes, instead of a form section per entry |
| Booleans | [Switch](../components/switch.md) (immediate) or [Checkbox](../components/checkbox.md) inside FormField (part of a saved form) | Switch for single immediate preferences; Checkbox when the value submits with Save |
| Short choices | [RadioGroup](../components/radio-group.md) `segmented` (immediate) | Two to four short options that save at once, such as a boolean that can also follow a parent: see [Inherited values](#inherited-values) |
| Actions | [FormActions](../components/form-actions.md) + [Button](../components/button.md) | Save (primary), Reset/Cancel (secondary) for explicit-save sections |
| Feedback | [Toast](../components/toast.md), [Alert](../components/alert.md), [ValidationMessage](../components/validation-message.md) | Saved confirmation; section errors; field errors |
| Shell | [Application shell](application-shell.md) | Authenticated framing |

Tokens: `--color-background` canvas, `--color-card` Cards, `--color-border`
separators, `--color-foreground` / `--color-muted-foreground` copy,
`--color-primary` for current section/nav, `--color-ring` on controls.

## Theme

Appearance is a settings row like any other: label left, control right, inside
a Card with the rest of the preferences. Use
[ThemeSelector](../components/theme-selector.md); that contract owns the
values, persistence, and markup.

Three points bind here rather than there:

- The default is `system` — no `data-theme` attribute on `<html>` — and it
  keeps following the OS while the page is open.
- The choice is local and instant. It persists to `localStorage` under
  `kiso-theme`; it does not go through the section's Save button, and it does
  not raise a "Settings saved" Toast.
- It is exempt from the explicit-save rule above for the same reason a Switch
  is: the person sees the result immediately, so a confirmation would only
  restate what already happened.

```text
Card: Appearance
  Theme                                   [ ▣ ][ ☀ ][ ☾ ]
  Accent                                  [ ● ][ ● ][ ● ][ ● ]
```

The accent is the second row of the same card, with
[AccentSelector](../components/accent-selector.md). It follows the same three
points: `violet` is the default, the choice is local and instant, and it
persists under `kiso-accent` outside the section's Save button.

## Form actions

Every explicit-submit form composes [Form](../components/form.md) and
[FormActions](../components/form-actions.md). Place one primary submit action
and any secondary actions after the fields. Use sticky actions when the form
extends beyond the page or panel viewport. Follow the FormActions contract for
scroll ownership, optional messages, and responsive layout.

The product owns dirty tracking, validation, submission, and navigation.
Discard restores the last saved values; Cancel leaves the task. Keep entries
on failure. Announce feedback in the message region, not around the buttons.
Immediate preferences and automatic filters do not require FormActions.

## Flow

### Explicit save (default for multi-field sections)

1. Person opens Settings and optionally a section Tab.
2. Edits FormFields; Save stays disabled until dirty (recommended) or remains
   available — pick one rule per product and keep it.
3. Save validates; ValidationMessage on fields; Alert for section-level
   failures (what / why / now).
4. On success: Toast "Settings saved" (or equivalent); clear dirty state.
5. Leaving a dirty section prompts only when unsaved loss is material.

### Immediate Switch

1. Person toggles Switch.
2. Value persists immediately; failure reverts the Switch and shows Toast or
   inline Alert with recovery.
3. Do not also require Save for that same boolean.

A segmented RadioGroup for a short choice follows the same flow: the choice
persists when picked, a failure puts the saved option back, and no Save
applies to it.

### Inherited values

Some settings follow a parent, such as a workspace default that each project
can override. Show the inheritance as a choice, not as a hidden state:

- Offer it as a segmented RadioGroup. The first option follows the parent
  and names the parent's current value, such as "Workspace (Off)". The other
  options set the value here: "On", "Off".
- The row shows the option that is saved here. Do not show the parent's
  value as if this level set it.
- Following the parent means a later change of the parent applies here too.
  Say so in the row's description.
- On the parent's own settings, say that it applies to everything that
  follows it.

A value that does not fit a short choice, such as a number of days, cannot
offer the parent as an option. Show the origin line of
[SettingsRow](../components/settings.md#origin) instead: "Workspace default"
while the row follows the parent, and "Workspace default: 3 days" with
Restore once the value is set here. In a list that mixes switches and other
values, use the origin line on every row, with a "Changed here" badge on the
rows set here. Restore makes the row follow the parent again.

### In a Dialog

Use a [settings Dialog](../components/settings.md#dialog) when the person
adjusts settings without leaving the work behind them, such as the settings of
the open project. Use a page for product or workspace settings, for anything
with its own address, and when sections need a menu.

- Controls save at once, so the footer holds Close and not Save.
- Put the filter in the header when the settings need more than one screen.

Do not mix both persistence models inside one Card without labeling which
controls save immediately.

## States

| State | Behavior |
| --- | --- |
| loading | Skeleton for known Card/field layout; keep section nav visible. |
| empty | Rare; if a section has no configurable options yet, short explanatory copy — not a collection EmptyState. |
| dirty | Visual cue that Save applies; warn on navigate-away when appropriate. |
| invalid | Field ValidationMessage; focus first error; preserve other values. |
| saving | Save Button loading; prevent duplicate submits. |
| error | Alert with what / why / now; values preserved; Switch and segmented choice failures revert. |
| success | Toast or quiet confirmation; do not block the page. |

## Layout sketch

```text
┌──────────────────────────────────────────────────────────────────────┐
│ PageHeader: Settings                                                 │
│ Tabs: [General]  Notifications  API                                  │
├──────────────────────────────────────────────────────────────────────┤
│ Card: Workspace                                                      │
│   FormField  Display name                                            │
│   FormField  Default region     [Select]                             │
│                                                                      │
│ Card: Query defaults                                                 │
│   Switch     Persist query history                                   │
│   FormField  Statement timeout                                       │
│                                                                      │
│                                      [Reset]  [Save changes]         │
└──────────────────────────────────────────────────────────────────────┘
```

## When to use

- Product, workspace, or user preference screens.
- Multi-section configuration that is not a resource list.

## When NOT to use

- Creating/editing listed resources (connections, users as entities) —
  [CRUD](crud.md) + [List-detail](list-detail.md).
- One-off destructive operations — confirmation / destructive-action patterns.

## Related patterns

- [CRUD](crud.md) — entity forms vs preference forms.
- [Application shell](application-shell.md)
- [Login / authentication](login-authentication.md) — account recovery and
  auth entry, not general settings.
