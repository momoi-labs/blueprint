# @momoi-labs/kiso-nsh

Kiso design-system components, generated NSH themes, bundled fonts, and tinted vector icons for **Native Shell (`nsh` >= 0.10.0)** across Web, Linux (GTK 4), macOS, Windows, iOS, and Android.

## Quick start

1. Point your app's `nsh.json` at the generated Kiso theme:

```json
{
  "name": "My App",
  "id": "dev.momoilabs.myapp",
  "version": "0.1.0",
  "theme": "./node_modules/@momoi-labs/kiso-nsh/tokens/theme.json"
}
```

2. Load the bundled Kiso fonts (`Inter` + `JetBrains Mono`, automatically using `"Kiso Mono"` on Linux GTK 4 to avoid Fontconfig `48-guessfamily.conf` hijacking), compose any Kiso axes, and mount:

```tsx
import { mount, signal, View } from "nsh";
import {
  applyKisoTheme,
  Badge,
  Button,
  CodeEditor,
  ConsoleShell,
  loadBundledKisoFonts,
  PageHeader,
  Switch,
} from "@momoi-labs/kiso-nsh";

applyKisoTheme({ accent: "pine", neutral: "tinted" });

function App() {
  const follow = signal(true);
  const sql = signal("SELECT now();");

  return (
    <ConsoleShell brand={{ preset: "kiso", name: "Keiko" }}>
      <View class="p-4 gap-4 flex-1">
        <PageHeader title="SQL Lab" actions={<Button variant="primary" label="Run" icon="play" />} />
        <Switch label="Follow instructor" checked={follow()} onChange={(v) => follow.set(v)} />
        <Badge tone="success" icon="circle-check">PostgreSQL 19 · Local</Badge>
        <CodeEditor language="sql" value={sql()} onChange={(v) => sql.set(v)} />
      </View>
    </ConsoleShell>
  );
}

void loadBundledKisoFonts().finally(() => mount(App));
```

## Parity & capabilities

- **100% token parity** with `tokens/tokens.json` — all 74 semantic tokens, syntax tokens, 15 accents, 4 neutrals (including exact per-accent OKLCH `neutral.tinted`), `primary: "contrast"`, and `typeface: "dm-sans"`, verified automatically by `scripts/check-nsh-parity.mjs`.
- **Full component catalog parity (95/95 `@momoi-labs/kiso-react` modules)** — core controls (`nsh/base`), forms & filters (`Combobox`, `ChipInput`, `FilterInput`, `DetailSelect`, `FileDropzone`), console pages (`ListPage`, `DetailPage`, `FormPage`, `SettingsSection`, `ScopeSwitcher`, `Lifecycle`, `CommandPalette`), data & visuals (`Chart`, `ChartLegend`, `Sparkline`, `Diagram`, `TimeRangeControl`, `PaneGrid`, `DashboardGrid`, `Table`), code & lab (`CodeEditor`, `CodeBlock`, `MarkdownEditor`, `OutputPanel`, `TestRunner`, `DockWorkspace`), site & presentation (`SiteSection`, `FeatureGrid`, `WindowFrame`, `Slide`, `PresenterView`).
- **Kiso visual appearance axes** — `CornerMarks` (`bracket`, `pixel`, `chamfer`), `PanelShadow`, `Hatch`, and `Alert variant="loud"` with `LoudMark` & hazard `tape`.
- **Bundled OFL fonts & single-SVG tinted icons** — `Inter` (400–700) + `JetBrains Mono` / Linux-safe `Kiso Mono` (400–700) via `loadBundledKisoFonts()`, plus 80+ monochrome Lucide SVG data URIs tinted natively via `tint-*`.
