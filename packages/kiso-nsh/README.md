# kiso-nsh

Kiso design-system components, generated NSH themes, bundled fonts, and tinted vector icons for **Native Shell (`nsh` >= 0.10.1)** across Web, Linux (GTK 4), macOS (AppKit), Windows, iOS, and Android.

Published on [crates.io](https://crates.io/crates/kiso-nsh) as an `nshm` package.

## Quick start

1. Add `kiso-nsh` to your NSH app:

```sh
nsh add kiso-nsh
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
} from "kiso-nsh";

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

## Omarchy themes

`createOmarchyThemeOverrides({ background, foreground, accent, mode? })` turns the three base colors of an Omarchy `colors.toml` into light and dark overrides. Surfaces mix the foreground into the background the same way the Aresta `Theme.qml` does, and every text and fill role is nudged until it passes WCAG AA. `applyOmarchyTheme(colors)` applies them over the `aresta` accent and neutral and sets the color scheme from the background.

```tsx
import { applyOmarchyTheme } from "kiso-nsh";

applyOmarchyTheme({ background: "#f5f4ee", foreground: "#2d2a26", accent: "#8c6d46" });
```

## Parity and capabilities

- **Token parity:** all 74 semantic tokens, syntax tokens, 17 accents (including `aresta` and `noren`), 6 neutrals (including `aresta`) (including per-accent OKLCH `tinted`), `primary: "contrast"`, and `typeface: "dm-sans"` generated from `tokens/tokens.json` and checked by `scripts/check-nsh-parity.mjs`.
- **Component catalog (98/98 `@momoi-labs/kiso-react` modules):** core controls (`nsh/base`, `Slider`, `Stepper`, `Kbd`, `KbdGroup`), forms and filters (`Combobox`, `ChipInput`, `FilterInput`, `DetailSelect`, `FileDropzone`), console pages (`ListPage`, `DetailPage`, `FormPage`, `SettingsSection`, `ScopeSwitcher`, `Lifecycle`, `CommandPalette`), data and charts (`Chart`, `ChartLegend`, `Sparkline`, `Diagram`, `TimeRangeControl`, `PaneGrid`, `DashboardGrid`, `Table`), code and lab (`CodeEditor`, `CodeBlock`, `MarkdownEditor`, `OutputPanel`, `TestRunner`, `DockWorkspace`), and site/presentation (`SiteSection`, `FeatureGrid`, `WindowFrame`, `Slide`, `PresenterView`).
- **Kiso appearance axes:** 11 official Kiso presets + `Keiko (Pine)` + `Aresta` (macOS System Settings chrome: floating sidebar, solid active pill, grouped settings cards with `note`), 9 vector border styles, 4 corner styles, 5 corner mark types, `frameScope` (`panels` / `all`), `panelFill` (`solid` / `translucent` / `glass`), 15 canvas backgrounds, and `Alert` / `Toast` `loud` variants.
- **Bundled OFL fonts and tinted icons:** `Inter` (400-700) + `JetBrains Mono` / Linux-safe `Kiso Mono` (400-700) via `loadBundledKisoFonts()`, plus monochrome Lucide SVG data URIs tinted natively via `tint-*`.
