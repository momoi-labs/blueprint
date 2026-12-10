---
"@momoi-labs/kiso-react": patch
---

Avoid background document scrollbar-lock reflow when expanding `DashboardPanel` by using a dedicated portal dialog with shared `aria-hidden` hiding, keyboard/wheel/touch scroll containment, and estimated initial chart dimensions. Kiso overlays (`Dialog`, `AlertDialog`, `Drawer`, `Popover`, and `CommandPalette`) also preserve focus when a descendant or `onKeyDown` handler calls `preventDefault()` on `Tab` instead of letting Radix `FocusScope` wrap focus. This dialog relies on `radix-ui/internal` (`DismissableLayer`, `useDismissableLayerSurface`, `FocusScope`, `FocusGuards`), `aria-hidden`, and React 19 internal `__reactFiber$` links for external Radix overlay detection (while Kiso overlays use the internal ref-based registry), so React or Radix upgrades should re-run `scripts/check-dashboard-expand-browser.mjs`.
