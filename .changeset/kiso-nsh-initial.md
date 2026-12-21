---
"@momoi-labs/kiso": minor
"@momoi-labs/kiso-check": minor
---

Add official Native Shell (`nsh` 0.10.0) support to Kiso with full token and catalog parity:

- `@momoi-labs/kiso`: generate `tokens/build/nsh/theme.json` and `tokens/build/nsh/themes.json` directly from `tokens/tokens.json` (74 semantic tokens, log surface tokens, syntax tokens, 15 accents, 4 neutrals including per-accent OKLCH `neutral.tinted`, `primary: "contrast"`, and `typeface: "dm-sans"`).
- `kiso-nsh` (`nsh add kiso-nsh`, published to crates.io from `packages/kiso-nsh`): new TSX component library covering all 95 `@momoi-labs/kiso-react` component modules (`ImagePreview`, `AudioPreview`, `FileDropzone` whole-selection validation, `LogView` follow-tail, runtime theme composer `composeKisoTheme`/`applyKisoTheme`/`createThemeController`, bundled OFL `Inter` + `JetBrains Mono` / Linux Fontconfig-safe `Kiso Mono` fonts, single-SVG tinted Lucide icons, Kiso appearance axes, charts/diagrams, `CodeEditor`, `MarkdownEditor`, `OutputPanel`, `TestRunner`, `ConsoleShell`/`AppShell`, `ListPage`/`DetailPage`/`FormPage`, `PresenterView`/`Slide`, and `DockWorkspace`).
- `@momoi-labs/kiso-check`: auto-detect NSH apps (`nsh.json`) and validate `kiso-nsh` dependencies (`nsh.lock`, `nsh.json`, or workspace `node_modules`), theme hygiene (`N2`), semantic token discipline (`N3`), local primitive duplication (`N4`), and `nsh/desktop` platform guards (`N5`).
