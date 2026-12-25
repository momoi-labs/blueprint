---
"@momoi-labs/kiso": minor
"@momoi-labs/kiso-react": minor
---

A settings screen fits inside a Dialog, and long Dialog content scrolls in the body:

- `DialogBody` scrolls when the content does not fit. `DialogHeader` and `DialogFooter` keep their height, their edges show when content is hidden above or below, and a body with nothing to focus becomes a tab stop so the keyboard can scroll it. Drawer and an expanded `DashboardPanel` get the same cues and tab stop.
- On a short screen the Dialog surface never scrolls. The body keeps a minimum height, and the header and then the footer scroll when they leave less than that.
- New `SettingsDialogContent`: the one Dialog size for a settings screen. Its height does not follow the content, so a filter never resizes it. `SettingsFilterBar` fits its header, and section titles stay in view while their rows scroll.
- `SettingsRow` takes `origin`, a line that says where the value comes from, with the new `SettingsOriginAction` text button for an action such as Restore.
- A badge in `SettingsRow` with `data-active={false}` is hidden and keeps its space, so a row does not move when its state badge comes and goes.
- `SettingsSection` takes `reserveMeta={false}` to leave out the empty `meta` line.
- Rows directly in a `SettingsSection` with `framed={false}` are now flush with the section and divided by a hairline.
