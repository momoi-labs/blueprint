import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { stripScriptComments } from '../packages/kiso-check/src/source.mjs';

// Verifies 100% token & component-catalog parity between `@momoi-labs/kiso` /
// `@momoi-labs/kiso-react` and `@momoi-labs/kiso-nsh`, plus token discipline
// inside `packages/kiso-nsh/src/components/`.

const root = fileURLToPath(new URL('../', import.meta.url));

const tokens = JSON.parse(readFileSync(path.join(root, 'tokens/tokens.json'), 'utf8'));
const nshTheme = JSON.parse(readFileSync(path.join(root, 'tokens/build/nsh/theme.json'), 'utf8'));
const nshThemes = JSON.parse(readFileSync(path.join(root, 'tokens/build/nsh/themes.json'), 'utf8'));

const errors = [];

// 1. Token parity: every semantic role, syntax role, accent, neutral, primary, typeface
const semanticKeys = Object.keys(tokens.semantic).filter((k) => !k.startsWith('$'));
for (const mode of ['light', 'dark']) {
  for (const key of semanticKeys) {
    const expectedKey = key === 'accent' ? 'accent-ink' : key;
    if (!(expectedKey in nshTheme.cssVars[mode])) {
      errors.push(`Missing semantic token "${expectedKey}" in tokens/build/nsh/theme.json (${mode})`);
    }
  }
  for (const synKey of ['comment', 'keyword', 'string', 'number', 'title', 'type', 'operator']) {
    if (!nshTheme.cssVars[mode].syntax?.[synKey]?.color) {
      errors.push(`Missing syntax.${synKey} in tokens/build/nsh/theme.json (${mode})`);
    }
  }
}

for (const [group, target] of [
  ['accent', 'accents'],
  ['neutral', 'neutrals'],
  ['primary', 'primaries'],
  ['typeface', 'typefaces'],
]) {
  for (const name of Object.keys(tokens[group] ?? {}).filter((k) => !k.startsWith('$'))) {
    if (!(name in nshThemes[target])) {
      errors.push(`Missing ${group} "${name}" in tokens/build/nsh/themes.json`);
    }
  }
}

for (const accent of Object.keys(tokens.accent ?? {}).filter((k) => !k.startsWith('$'))) {
  if (!(accent in (nshThemes.tintedByAccent ?? {}))) {
    errors.push(`Missing OKLCH tinted neutral for accent "${accent}" in tokens/build/nsh/themes.json`);
  }
}

// 2. Component catalog parity against packages/kiso-react/src/*.tsx
// Resolve exports strictly reachable from the public entry point in nsh.json.
const nshPkgDir = path.join(root, 'packages/kiso-nsh');
const nshManifest = JSON.parse(readFileSync(path.join(nshPkgDir, 'nsh.json'), 'utf8'));
const nshEntry = path.resolve(nshPkgDir, nshManifest.exports?.['kiso-nsh'] ?? 'src/index.tsx');

function resolveModuleFile(fromFile, specifier) {
  const base = path.resolve(path.dirname(fromFile), specifier);
  for (const candidate of [base, `${base}.tsx`, `${base}.ts`, path.join(base, 'index.tsx'), path.join(base, 'index.ts')]) {
    if (existsSync(candidate)) return candidate;
  }
  return null;
}

function collectPublicExports(entryFile, visited = new Set()) {
  const exported = new Set();
  const abs = path.resolve(entryFile);
  if (visited.has(abs) || !existsSync(abs)) return exported;
  visited.add(abs);
  const text = stripScriptComments(readFileSync(abs, 'utf8'));

  for (const m of text.matchAll(/export\s+(?:async\s+)?(?:function|const|let|var|class)\s+(\w+)/g)) {
    exported.add(m[1]);
  }
  for (const m of text.matchAll(/export\s*\{([^}]+)\}(?:\s*from\s*["']([^"']+)["'])?/g)) {
    const specList = m[1];
    const fromSpec = m[2];
    const targetExports = fromSpec ? collectPublicExports(resolveModuleFile(abs, fromSpec) ?? '', new Set(visited)) : null;
    for (const part of specList.split(',')) {
      const trimmed = part.trim();
      if (!trimmed || trimmed.startsWith('type ')) continue;
      const asMatch = /^(?:type\s+)?(\w+)(?:\s+as\s+(\w+))?$/.exec(trimmed);
      if (!asMatch) continue;
      const [, orig, alias] = asMatch;
      if (!targetExports || targetExports.has(orig)) exported.add(alias ?? orig);
    }
  }
  for (const m of text.matchAll(/export\s*\*\s*from\s*["']([^"']+)["']/g)) {
    const target = resolveModuleFile(abs, m[1]);
    if (!target) {
      errors.push(`Unresolved re-export "${m[1]}" in ${path.relative(root, abs)}`);
      continue;
    }
    for (const name of collectPublicExports(target, visited)) exported.add(name);
  }
  return exported;
}

const nshExports = collectPublicExports(nshEntry);

// Expected mapping from kiso-react component file stem -> required export in @momoi-labs/kiso-nsh
// (React-internal helper files like chart-style / time-range-calendar / time-range-live are covered by Chart / TimeRangeControl).
const REACT_TO_NSH = {
  'accent-selector': 'AccentSelector',
  'alert-dialog': 'AlertDialog',
  'alert': 'Alert',
  'app-shell': 'AppShell',
  'badge': 'Badge',
  'bar-gauge': 'BarGauge',
  'bottom-nav': 'BottomNav',
  'brand-mark': 'BrandMark',
  'breadcrumb': 'Breadcrumb',
  'button': 'Button',
  'card': 'Card',
  'chart-legend': 'ChartLegend',
  'chart-style': 'Chart',
  'chart': 'Chart',
  'checkbox': 'Checkbox',
  'chip-input': 'ChipInput',
  'code-block': 'CodeBlock',
  'code-editor': 'CodeEditor',
  'combobox': 'Combobox',
  'command-palette': 'CommandPalette',
  'console-shell': 'ConsoleShell',
  'dashboard-grid': 'DashboardGrid',
  'detail-page': 'DetailPage',
  'detail-select': 'DetailSelect',
  'diagram': 'Diagram',
  'dialog': 'Dialog',
  'disclosure': 'Disclosure',
  'dot': 'Dot',
  'drawer': 'Drawer',
  'dropdown-menu': 'DropdownMenu',
  'empty-state': 'EmptyState',
  'feature-grid': 'FeatureGrid',
  'feature-list': 'FeatureList',
  'file-dropzone': 'FileDropzone',
  'filter-input': 'FilterInput',
  'form-field': 'FormField',
  'form-page': 'FormPage',
  'form': 'Form',
  'header': 'Header',
  'input': 'Input',
  'kbd': ['Kbd', 'KbdGroup'],
  'kv': 'KV',
  'label': 'Label',
  'lifecycle': 'Lifecycle',
  'link': 'Link',
  'list-page': 'ListPage',
  'log-view': ['LogView', 'LogViewLine', 'LogViewTime', 'LogViewLevel'],
  'loud-mark': 'LoudMark',
  'markdown-editor': 'MarkdownEditor',
  'media-preview': ['ImagePreview', 'AudioPreview', 'DetailOption'],
  'meter': 'Meter',
  'navigation': 'Navigation',
  'output-panel': 'OutputPanel',
  'page-action': 'PageAction',
  'page-header': 'PageHeader',
  'pagination': 'Pagination',
  'pane-grid': 'PaneGrid',
  'panel-shadow': 'PanelShadow',
  'password-input': 'PasswordInput',
  'perspective-stack': 'PerspectiveStack',
  'popover': 'Popover',
  'presenter-view': 'PresenterView',
  'radio-group': 'RadioGroup',
  'scope-switcher': 'ScopeSwitcher',
  'search': 'Search',
  'select': 'Select',
  'separator': 'Separator',
  'settings': 'SettingsSection',
  'sidebar': 'Sidebar',
  'site-footer': 'SiteFooter',
  'site-header': 'SiteHeader',
  'site-heading': 'SiteHeading',
  'site-section': 'SiteSection',
  'skeleton': 'Skeleton',
  'slide': 'Slide',
  'slider': 'Slider',
  'sparkline': 'Sparkline',
  'spinner': 'Spinner',
  'split': 'Split',
  'stat': 'Stat',
  'status-badge': 'StatusBadge',
  'step-list': 'StepList',
  'steps': 'Steps',
  'stepper': 'Stepper',
  'switch': 'Switch',
  'table': 'Table',
  'tabs': 'Tabs',
  'terminal-icon': 'TerminalIcon',
  'test-runner': 'TestRunner',
  'textarea': 'Textarea',
  'theme-selector': 'ThemeSelector',
  'time-range-calendar': 'TimeRangeControl',
  'time-range-control': 'TimeRangeControl',
  'time-range-live': 'TimeRangeControl',
  'toast': 'Toast',
  'tooltip': 'Tooltip',
  'validation-message': 'ValidationMessage',
  'window-frame': 'WindowFrame',
};

const reactComponents = readdirSync(path.join(root, 'packages/kiso-react/src'))
  .filter((f) => f.endsWith('.tsx'))
  .map((f) => f.replace(/\.tsx$/, ''))
  .sort();

for (const stem of reactComponents) {
  const mapped = REACT_TO_NSH[stem];
  if (!mapped) {
    errors.push(`Unmapped kiso-react component "${stem}" — add its NSH equivalent to packages/kiso-nsh and REACT_TO_NSH`);
    continue;
  }
  const required = Array.isArray(mapped) ? mapped : [mapped];
  for (const name of required) {
    if (!nshExports.has(name)) {
      errors.push(`Missing export "${name}" in @momoi-labs/kiso-nsh (parity with kiso-react/${stem}.tsx)`);
    }
  }
}

// 3. Token discipline: no raw hex/palette Tailwind classes inside kiso-nsh components
const RAW_COLOR_RE = /\b(?:bg|text|border|ring|tint)-(?:\[(?:#[0-9a-fA-F]{3,8}|rgba?\([^)]+\))\]|(?:slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-\d{2,3}\b)/;
const compDir = path.join(root, 'packages/kiso-nsh/src/components');
for (const file of readdirSync(compDir).filter((f) => f.endsWith('.tsx'))) {
  const content = readFileSync(path.join(compDir, file), 'utf8');
  const match = RAW_COLOR_RE.exec(content);
  if (match) {
    errors.push(`Raw color utility "${match[0]}" found in packages/kiso-nsh/src/components/${file}`);
  }
}

if (errors.length) {
  console.error('NSH parity check failed:');
  for (const err of errors) console.error('  -', err);
  process.exit(1);
}

console.log(
  `NSH parity check passed: ${semanticKeys.length} semantic tokens, ${Object.keys(nshThemes.accents).length} accents, ` +
    `${Object.keys(nshThemes.tintedByAccent).length} OKLCH tinted neutrals, ${reactComponents.length}/${reactComponents.length} kiso-react modules covered, 0 raw colors.`
);
