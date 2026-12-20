import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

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
const nshSrcDir = path.join(root, 'packages/kiso-nsh/src');
const nshExports = new Set();
const scanExports = (dir) => {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.name === 'generated') continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) scanExports(full);
    else if (/\.(tsx|ts)$/.test(entry.name)) {
      const text = readFileSync(full, 'utf8');
      for (const m of text.matchAll(/export\s+(?:function|const)\s+(\w+)/g)) {
        nshExports.add(m[1]);
      }
    }
  }
};
scanExports(nshSrcDir);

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
  'kv': 'KV',
  'label': 'Label',
  'lifecycle': 'Lifecycle',
  'link': 'Link',
  'list-page': 'ListPage',
  'log-view': 'LogView',
  'loud-mark': 'LoudMark',
  'markdown-editor': 'MarkdownEditor',
  'media-preview': 'MediaPreview',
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
  'sparkline': 'Sparkline',
  'spinner': 'Spinner',
  'split': 'Split',
  'stat': 'Stat',
  'status-badge': 'StatusBadge',
  'step-list': 'StepList',
  'steps': 'Steps',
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
  } else if (!nshExports.has(mapped)) {
    errors.push(`Missing export "${mapped}" in @momoi-labs/kiso-nsh (parity with kiso-react/${stem}.tsx)`);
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
