---
"@momoi-labs/kiso": minor
"@momoi-labs/kiso-react": minor
---

Add enter/exit motion for Dialog, AlertDialog, and Drawer overlays and stacked depth transitions for nested modal dialogs.

- Track active modal dialog and drawer stack depth automatically across both JSX-nested and sibling modal trees.
- Recede parent dialogs in depth (scale, upward header peek, subtle dimming, inert pointer events) when a nested Dialog or AlertDialog opens on top, without double-darkening the backdrop.
- Add token-driven enter (`--motion-duration-normal`) and exit (`--motion-duration-fast`) transitions for overlays, dialogs, and drawers, disabled under `prefers-reduced-motion: reduce` while keeping the static stack hierarchy.
