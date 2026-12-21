import { mkdirSync, readFileSync, writeFileSync, existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

// Generates self-contained TypeScript modules for `@momoi-labs/kiso-nsh`:
//   1. `packages/kiso-nsh/src/generated/themes.ts` from `tokens/build/nsh/themes.json`
//   2. `packages/kiso-nsh/src/generated/lucide-icons.ts` from installed `lucide-react`
// Usage: node scripts/generate-nsh-assets.mjs [--check]

const root = fileURLToPath(new URL('../', import.meta.url));
const checkOnly = process.argv.includes('--check');

const ICON_NAMES = [
  'alert-circle',
  'alert-triangle',
  'arrow-down',
  'arrow-left',
  'arrow-right',
  'arrow-up',
  'bell',
  'blend',
  'bold',
  'book-open',
  'calendar',
  'chart-line',
  'check',
  'check-circle',
  'chevron-down',
  'chevron-left',
  'chevron-right',
  'chevron-up',
  'circle-alert',
  'circle-check',
  'circle-dashed',
  'circle-user',
  'circle-x',
  'clock',
  'code',
  'code-xml',
  'container',
  'copy',
  'database',
  'download',
  'ellipsis',
  'ellipsis-vertical',
  'expand',
  'external-link',
  'eye',
  'eye-off',
  'file',
  'file-code',
  'file-text',
  'filter',
  'flask-conical',
  'folder',
  'git-branch',
  'globe',
  'grip-vertical',
  'heading',
  'history',
  'home',
  'info',
  'italic',
  'layers',
  'layout-dashboard',
  'layout-grid',
  'lightbulb',
  'link',
  'list',
  'list-tree',
  'loader-circle',
  'lock',
  'log-out',
  'maximize-2',
  'megaphone',
  'menu',
  'minimize',
  'minimize-2',
  'minus',
  'monitor',
  'moon',
  'package',
  'panel-bottom',
  'panel-left',
  'panel-left-close',
  'panel-left-open',
  'panel-right',
  'panel-top',
  'pause',
  'pencil',
  'picture-in-picture-2',
  'play',
  'plus',
  'presentation',
  'printer',
  'quote',
  'radio',
  'refresh-cw',
  'rotate-ccw',
  'route',
  'save',
  'search',
  'server',
  'settings',
  'sliders-horizontal',
  'square',
  'sun',
  'terminal',
  'timer',
  'trash-2',
  'triangle-alert',
  'undo-2',
  'upload',
  'user',
  'user-cog',
  'x',
  'zap',
];

function escapeAttr(val) {
  return String(val).replace(/&/g, '&amp;').replace(/"/g, '&quot;');
}

function renderIconNode(node) {
  const parts = [];
  for (const [tag, attrs] of node) {
    const attrStr = Object.entries(attrs)
      .filter(([k]) => k !== 'key')
      .map(([k, v]) => `${k}="${escapeAttr(v)}"`)
      .join(' ');
    parts.push(`<${tag} ${attrStr}/>`);
  }
  return (
    '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" ' +
    'fill="none" stroke="#000000" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' +
    parts.join('') +
    '</svg>'
  );
}

function buildThemesModule() {
  const themesPath = path.join(root, 'tokens/build/nsh/themes.json');
  const raw = readFileSync(themesPath, 'utf8').trim();
  const parsed = JSON.parse(raw);
  const accentUnion = Object.keys(parsed.accents).map((k) => JSON.stringify(k)).join(' | ');
  const neutralUnion = Object.keys(parsed.neutrals).map((k) => JSON.stringify(k)).join(' | ');
  const primaryUnion = Object.keys(parsed.primaries).map((k) => JSON.stringify(k)).join(' | ');
  const typefaceUnion = Object.keys(parsed.typefaces).map((k) => JSON.stringify(k)).join(' | ');

  return [
    '// Generated from tokens/build/nsh/themes.json by scripts/generate-nsh-assets.mjs. Do not edit.',
    '',
    `export type KisoAccent = ${accentUnion};`,
    `export type KisoNeutral = "default" | ${neutralUnion};`,
    `export type KisoPrimaryStyle = "accent" | ${primaryUnion};`,
    `export type KisoTypeface = "default" | ${typefaceUnion};`,
    '',
    'export interface KisoNshSyntaxToken {',
    '  color?: string;',
    '  font_style?: "italic" | "normal";',
    '  font_weight?: number;',
    '}',
    '',
    'export interface KisoNshModeVars {',
    '  [key: string]: string | number | Record<string, KisoNshSyntaxToken> | undefined;',
    '  syntax?: Record<string, KisoNshSyntaxToken>;',
    '}',
    '',
    'export interface KisoNshTheme {',
    '  cssVars: {',
    '    theme: Record<string, string | number>;',
    '    light: KisoNshModeVars;',
    '    dark: KisoNshModeVars;',
    '  };',
    '}',
    '',
    'export interface KisoNshAxisDelta {',
    '  theme?: Record<string, string | number>;',
    '  light?: KisoNshModeVars;',
    '  dark?: KisoNshModeVars;',
    '}',
    '',
    'export interface KisoNshThemeCatalog {',
    '  base: KisoNshTheme;',
    '  accents: Record<KisoAccent, KisoNshAxisDelta>;',
    '  neutrals: Record<Exclude<KisoNeutral, "default">, KisoNshAxisDelta>;',
    '  tintedByAccent: Record<KisoAccent, KisoNshAxisDelta>;',
    '  primaries: Record<Exclude<KisoPrimaryStyle, "accent">, KisoNshAxisDelta>;',
    '  typefaces: Record<Exclude<KisoTypeface, "default">, KisoNshAxisDelta>;',
    '}',
    '',
    `export const KISO_NSH_THEMES: KisoNshThemeCatalog = ${raw};`,
    '',
  ].join('\n');
}

async function loadIconNode(iconsDir, filePath, seen = new Set()) {
  if (!existsSync(filePath) || seen.has(filePath)) return null;
  seen.add(filePath);
  const mod = await import(pathToFileURL(filePath).href);
  if (mod.__iconData && Array.isArray(mod.__iconData.node)) return mod.__iconData.node;
  const src = readFileSync(filePath, 'utf8');
  const reexport = /from\s+['"](\.\/[^'"]+)['"]/.exec(src);
  if (reexport) {
    return loadIconNode(iconsDir, path.resolve(path.dirname(filePath), reexport[1]), seen);
  }
  return null;
}

async function buildIconsModule() {
  const iconsDir = path.join(root, 'node_modules/lucide-react/dist/esm/icons');
  const entries = [];
  for (const name of ICON_NAMES) {
    const file = path.join(iconsDir, `${name}.mjs`);
    const node = await loadIconNode(iconsDir, file);
    if (!node) continue;
    const svg = renderIconNode(node);
    const uri = 'data:image/svg+xml,' + encodeURIComponent(svg);
    entries.push([name, uri]);
  }
  const lines = [
    '// Generated from lucide-react by scripts/generate-nsh-assets.mjs. Do not edit.',
    '// Each icon is a single monochrome SVG data URI recolored at render time via NSH `tint-*` / `tintColor`.',
    '',
    'export const KISO_ICONS = {',
    ...entries.map(([name, uri]) => `  ${JSON.stringify(name)}: ${JSON.stringify(uri)},`),
    '} as const;',
    '',
    'export type KisoIconName = keyof typeof KISO_ICONS;',
    '',
  ];
  return lines.join('\n');
}

function buildBundledFontsModule() {
  const fontsDir = path.join(root, 'packages/kiso-nsh/assets/fonts');
  const readB64 = (name) => readFileSync(path.join(fontsDir, name)).toString('base64');
  const weights = [400, 500, 600, 700];
  const inter = weights.map((w) => readB64(`inter-latin-${w}-normal.woff2`));
  const mono = weights.map((w) => [
    readB64(`jetbrains-mono-latin-${w}-normal.woff2`),
    readB64(`kiso-mono-latin-${w}-normal.woff2`),
  ]);
  return [
    '// Generated from packages/kiso-nsh/assets/fonts/*.woff2 by scripts/generate-nsh-assets.mjs. Do not edit.',
    '// Inter and JetBrains Mono are licensed under SIL Open Font License 1.1.',
    'import type { KisoFontSource } from "../fonts";',
    '',
    `const INTER: readonly string[] = ${JSON.stringify(inter)};`,
    `const MONO: readonly (readonly [string, string])[] = ${JSON.stringify(mono)};`,
    '',
    'export const BUNDLED_KISO_FONT_SOURCES: readonly KisoFontSource[] = [',
    '  ...INTER.map((source, i): KisoFontSource => ({ role: "sans", primary: i === 0, encoding: "base64", source })),',
    '  ...MONO.map(([source, linuxSource], i): KisoFontSource => ({ role: "mono", primary: i === 0, encoding: "base64", source, linuxSource })),',
    '];',
    '',
  ].join('\n');
}

const outDir = path.join(root, 'packages/kiso-nsh/src/generated');
const outputs = [
  [path.join(outDir, 'themes.ts'), buildThemesModule()],
  [path.join(outDir, 'lucide-icons.ts'), await buildIconsModule()],
  [path.join(outDir, 'bundled-fonts.ts'), buildBundledFontsModule()],
];

const stale = [];
for (const [file, content] of outputs) {
  const current = existsSync(file) ? readFileSync(file, 'utf8') : null;
  if (current === content) continue;
  if (checkOnly) {
    stale.push(path.relative(root, file));
  } else {
    mkdirSync(path.dirname(file), { recursive: true });
    writeFileSync(file, content);
  }
}

if (stale.length) {
  console.error(`Stale generated NSH files: ${stale.join(', ')}. Run node scripts/generate-nsh-assets.mjs.`);
  process.exit(1);
}
console.log(checkOnly ? 'Generated NSH assets are up to date.' : `Generated ${outputs.length} NSH asset module(s).`);
