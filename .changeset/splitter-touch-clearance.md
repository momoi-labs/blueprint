---
"@momoi-labs/kiso": patch
---

Keep `.splitter` at 1px of layout width on every pointer with a 12px invisible grab area (44px on coarse pointers), highlight on drag and only where hover is supported, and pad adjacent `.pane` divider edges to `--pane-clearance` (22px) on touch so controls never sit under the grab area.
