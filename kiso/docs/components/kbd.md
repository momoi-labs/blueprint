# Kbd

## Purpose

Kbd shows one key as a keycap. KbdGroup shows a chord, such as `Super` + `W`,
as keycaps joined by a separator.

## Anatomy

1. **Keycap** — `muted` fill, `border` edge with a thicker bottom, mono text
   in `muted-foreground`.
2. **Separator (KbdGroup)** — `+` by default, hidden from assistive
   technology.

## Props

| Component | Prop | Meaning |
| --- | --- | --- |
| Kbd | children | Key name. |
| KbdGroup | `keys` | Key names in press order. |
| KbdGroup | `separator` | Text between keys, `+` by default. |

## Accessibility

- React renders `<kbd>`, so screen readers read the key text.
- In `kiso-nsh`, KbdGroup exposes the whole chord as one label
  (`Super + W`).
- Kbd is static text and never takes focus.

## When to use

- In shortcut lists, menu items, and settings rows that document keys.

## When NOT to use

- As a button; a keycap never takes input.

## Tokens

Use `--color-muted`, `--color-border`, `--color-muted-foreground`,
`--radius-xs`, `--spacing-xs`, `--font-mono`, and `--type-size-metadata`.
