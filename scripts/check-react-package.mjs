import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { cp, mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { appearanceCode } from '../apps/kiso-gallery/src/appearance-settings.ts';
import { catalog } from '../kiso/blocks/react-prototype/src/catalog.ts';
import { tableCode, tableOptions } from '../kiso/blocks/react-prototype/src/table-code.ts';

const root = fileURLToPath(new URL('../', import.meta.url));
const fixture = await mkdtemp(path.join(tmpdir(), 'kiso-consumer-'));
const run = (command, args, cwd = fixture) => execFileSync(command, args, {
  cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'],
});
try {
  const tarballs = [];
  for (const name of ['kiso', 'kiso-react']) {
    const [packed] = JSON.parse(run('npm', ['pack', '--workspace', `@momoi-labs/${name}`,
      '--pack-destination', fixture, '--json'], root));
    assert(!packed.files.some(file => /node_modules|blocks\/|prototype/.test(file.path)));
    const files = new Set(packed.files.map(file => file.path));
    for (const file of name === 'kiso'
      ? ['tokens/build/tokens.css', 'kiso/ui.css', 'kiso/assets/momoi-symbol.svg', 'kiso/assets/momoi-repeat.svg', 'kiso/docs/components/button.md', 'kiso/docs/components/steps.md', 'kiso/docs/components/radio-group.md', 'kiso/docs/components/file-dropzone.md', 'kiso/docs/components/password-input.md', 'kiso/docs/components/code-editor.md', 'kiso/docs/components/markdown-editor.md', 'kiso/docs/components/settings.md', 'kiso/docs/components/code-block.md', 'kiso/docs/components/form.md', 'kiso/docs/components/form-actions.md', 'kiso/docs/components/chart.md', 'kiso/docs/components/detail-select.md', 'kiso/docs/components/time-range-control.md', 'kiso/docs/components/pane-grid.md', 'kiso/docs/components/scope-switcher.md', 'kiso/docs/components/site-section.md', 'kiso/docs/patterns/site-page.md']
      : ['dist/index.js', 'dist/index.d.ts', 'dist/steps.js', 'dist/detail-select.js', 'dist/detail-select.d.ts', 'dist/media-preview.js', 'dist/media-preview.d.ts', 'dist/radio-group.js', 'dist/file-dropzone.js', 'dist/password-input.js', 'dist/code-editor.js', 'dist/markdown-editor.js', 'dist/settings.js', 'dist/settings.d.ts', 'dist/code-block.js', 'dist/filter-input.js', 'dist/pane-grid.js', 'dist/scope-switcher.js', 'dist/scope-switcher.d.ts', 'dist/site-section.js', 'dist/site-header.js', 'dist/filter-expression.d.ts', 'dist/styles.css', 'SHADCN-LICENSE']) {
      assert(files.has(file), `${name} is missing ${file}`);
    }
    tarballs.push(path.join(fixture, packed.filename));
  }
  await writeFile(path.join(fixture, 'package.json'), JSON.stringify({ private: true, type: 'module' }));
  run('npm', ['install', '--ignore-scripts', '--no-audit', '--no-fund', ...tarballs,
    'react@19.2.8', 'react-dom@19.2.8', '@types/react@19.2.18', '@types/react-dom@19.2.7']);
  const manifest = JSON.parse(await readFile(path.join(fixture, 'node_modules/@momoi-labs/kiso-react/package.json')));
  assert.match(manifest.dependencies['@momoi-labs/kiso'], /^\^\d+\.\d+\.\d+$/);
  assert(!manifest.dependencies.react);
  // Hoisted workspace dependencies can hide missing package declarations.
  const declared = new Set([...Object.keys(manifest.dependencies), ...Object.keys(manifest.peerDependencies)]);
  const dist = path.join(fixture, 'node_modules/@momoi-labs/kiso-react/dist');
  for (const file of (await readdir(dist)).filter(file => /\.(js|ts)$/.test(file))) {
    const source = await readFile(path.join(dist, file), 'utf8');
    for (const [, specifier] of source.matchAll(/(?:(?<![\w"'$.])from\s*|\bimport\s*(?:\(\s*)?)["']([^"']+)["']/g)) {
      if (specifier.startsWith('.')) continue;
      const dependency = specifier.split('/').slice(0, specifier.startsWith('@') ? 2 : 1).join('/');
      assert(declared.has(dependency), `${file} imports undeclared dependency ${dependency}`);
    }
  }
  const css = await readFile(path.join(fixture, 'node_modules/@momoi-labs/kiso/kiso/ui.css'), 'utf8');
  assert.equal(css, await readFile(path.join(root, 'kiso/ui.css'), 'utf8'));
  const tokens = await readFile(path.join(fixture, 'node_modules/@momoi-labs/kiso/tokens/build/tokens.css'), 'utf8');
  const { html: appearanceHTML } = appearanceCode({ theme: 'dark', accent: 'terracotta',
    borderStyle: 'solid', cornerStyle: 'pixel', cornerMarks: 'diagonal', cornerSize: 'small', markSize: 'medium', visualStyle: 'editorial', appShell: 'inset', outerBorderStyle: 'brush', outerCornerStyle: 'inherit', outerCornerMarks: 'none', frameScope: 'panels', markScope: 'outer', markClearance: 'sheet', backgroundStyle: 'momoi', backgroundStrength: 'quiet', panelFill: 'translucent' });
  for (const [, attribute] of appearanceHTML.matchAll(/(data-[\w-]+)="[^"]+"/g)) {
    assert((tokens + css).includes(`[${attribute}`), `Package CSS ignores ${attribute}`);
  }
  assert.match(css, /@media\s*\(prefers-reduced-motion:\s*reduce\)\s*\{\s*\*,/,
    'Reduced motion must work without gallery CSS');
  assert(!/fonts\.googleapis\.com/.test(css),
    'ui.css must not @import Google Fonts; nested @import breaks after tokens when flattened');
  assert.match(css, /\.app-shell\[data-layout=["']topbar["']\]\s*\{[^}]*grid-template-columns:\s*minmax\(0,\s*1fr\)/);
  const reactStyles = await readFile(
    path.join(fixture, 'node_modules/@momoi-labs/kiso-react/dist/styles.css'), 'utf8');
  assert(!/fonts\.googleapis\.com/.test(reactStyles),
    'kiso-react styles.css must not @import Google Fonts; a blocking @import delays first paint');
  for (const rule of ['.list-filters {', '.lifecycle {', '.cluster-verbs {', '.detail-tabs {', '.form-page {', '[data-fill="false"]']) {
    assert(css.includes(rule), `ui.css is missing ${rule}`);
  }
  const iconRule = css.match(/\.icon \{([^}]+)\}/)[1];
  for (const declaration of ['stroke: currentColor', 'fill: none', 'stroke-width: 1.75',
    'stroke-linecap: round', 'stroke-linejoin: round']) {
    assert(iconRule.includes(declaration));
  }
  const brandRule = css.match(/\.brand-mark \{([^}]+)\}/)[1];
  assert(brandRule.includes('font-weight: var(--type-weight-bold)'));
  assert(brandRule.includes('font-size: var(--type-size-label)'));
  await writeFile(path.join(fixture, 'verify.mjs'), `
    import assert from 'node:assert/strict';
    import { createElement as h } from 'react';
    import { renderToStaticMarkup as render } from 'react-dom/server';
    import { Button, Form, FormActions, FormField, Checkbox, AlertDialog, Table, TableFrame, ThemeSelector, BrandMark, TerminalIcon,
      Alert, AlertTitle, AlertDescription, Breadcrumb, BreadcrumbList, BreadcrumbItem, BreadcrumbPage,
      CommandPalette, Drawer, DropdownMenu, EmptyState, Header, Link, Navigation, NavigationList,
      NavigationItem, NavigationLink, BottomNav, BottomNavLink, BottomNavBadge, PageHeader, PageHeaderTitle, Pagination, PaginationPage, Popover,
      Search, Select, DetailSelect, Sidebar, Skeleton, Spinner, Sparkline, Switch, Tabs, Textarea, Toast, Tooltip,
      ValidationMessage, ApplicationShell, Chart, ChartLegend, Meter, Progress, BarGauge,
      Disclosure, TimeRangeControl, DashboardGrid, DashboardPanel,
      AppShell, AppShellMain, AppShellPanel, AppShellPanelToggle, Dot, KV, KVKey, KVValue, Separator, Split, Pane, Splitter,
      Toasts, useToast, Lifecycle, StatusBadge, FilterInput, parseFilterExpression,
      Stat, StatLabel, StatValue, LogView, LogViewLine, LogViewTime, LogViewLevel, CodeEditor, MarkdownEditor, CodeBlock,
      SettingsSplit, SettingsSection, SettingsRow, SettingsLayout, SettingsDialogContent, SettingsOriginAction,
      AudioPreview, DetailOption, ImagePreview, isPlayPreviewKey } from '@momoi-labs/kiso-react';
    for (const component of [DetailSelect, Chart, ChartLegend, Meter, Progress, BarGauge, Disclosure,
      TimeRangeControl, DashboardGrid, DashboardPanel]) assert.equal(typeof component, 'function');
    assert.match(render(h(Alert, { appearance: 'rail', variant: 'warning', role: 'note' })), /role="note"/);
    const option = render(h(DetailOption, { id: 'voice', role: 'option', size: 'sm', label: 'Aiko', description: 'Calm',
      illustration: h(AudioPreview, { src: '/aiko.wav', label: 'Aiko' }) }));
    for (const part of ['aria-labelledby="voice-label"', 'aria-describedby="voice-description"', 'data-size="sm"',
      'aria-label="Play Aiko"', 'data-state="paused"']) assert(option.includes(part), part);
    assert.match(render(h(ImagePreview, { src: '/dawn.png', alt: '' })), /loading="lazy"/);
    assert(isPlayPreviewKey({ key: 'Enter', ctrlKey: true, metaKey: false, altKey: false, shiftKey: false }));
    assert(!isPlayPreviewKey({ key: 'Enter', ctrlKey: false, metaKey: false, altKey: false, shiftKey: false }));
    assert(isPlayPreviewKey({ key: 'Enter', ctrlKey: false, metaKey: true, altKey: false, shiftKey: false }));
    assert.match(render(h(Alert, { appearance: 'rail' })), /alert-rail/);
    const table = render(h(TableFrame, { frame: 'none' }, h(Table, { density: 'spacious', header: 'plain' })));
    assert.match(table, /data-frame="none"/);
    assert.match(table, /data-density="spacious"/);
    assert.match(table, /data-header="plain"/);
    const metrics = render(h(Chart, { label: 'CPU (%)',
      series: [{ key: 'cpu', label: 'CPU' }],
      data: [{ timestamp: 1000, values: { cpu: 0 } }, { timestamp: 2000, values: { cpu: null } }],
    }));
    assert.match(metrics, /Not collected/);
    assert.match(metrics, /View exact values/);
    const filterFields = [{ key: 'region', type: 'text', values: ['eu', 'us'] }];
    const filterValue = parseFilterExpression('region IN (eu, us,)', filterFields);
    assert.equal(filterValue.ok, true);
    const filter = render(h(FilterInput, { label: 'Filters', fields: filterFields,
      value: filterValue.value, onValueChange() {} }));
    assert.match(filter, /data-slot="filter-input"/);
    assert.match(filter, /role="combobox"/);
    const form = render(h(Form, { id: 'project', action: '/projects', method: 'post', className: 'custom' },
      h(FormField, { label: 'Name', name: 'name', required: true }),
      h(FormActions, { sticky: true, tone: 'warning', message: 'Unsaved changes.' },
        h(Button, { type: 'submit' }, 'Save'))));
    assert(form.includes('<form'));
    for (const attribute of ['class="form custom"', 'id="project"', 'action="/projects"', 'method="post"',
      'data-sticky="true"', 'data-tone="warning"']) assert(form.includes(attribute));
    assert(form.includes('role="status" aria-atomic="true">Unsaved changes.</div>'));
    assert.match(form, /class="form-actions-buttons"><button[^>]*type="submit"/);
    assert.equal((form.match(/role="status"/g) || []).length, 1);
    const emptyActions = render(h(FormActions, null, h(Button, null, 'Cancel')));
    assert(emptyActions.includes('role="status" aria-atomic="true"></div>'));
    assert(!emptyActions.includes('data-sticky'));
    assert.match(emptyActions, /data-tone="neutral"/);
    const field = render(h(FormField, { id: 'name', label: 'Name', hint: 'Required', 'aria-describedby': 'extra' }));
    assert.match(field, /for="name"/);
    assert.match(field, /aria-describedby="extra name-help"/);
    assert.match(field, /id="name-help"/);
    const composedField = render(h(FormField, {
      id: 'compose', label: 'Compose file', hint: 'YAML', error: 'Image is required.',
    }, h(Textarea, { rows: 4, 'aria-describedby': 'format' })));
    assert.match(composedField, /for="compose"/);
    assert.match(composedField, /<textarea [^>]*id="compose"/);
    assert.match(composedField, /aria-describedby="format compose-help compose-error"/);
    assert.match(composedField, /aria-invalid="true"/);
    assert.match(composedField, /id="compose-error"/);
    assert.match(render(h(Button, null, 'Save')), /type="button"/);
    assert(!render(h(Button, {asChild: true}, h('a', {href: '/next'}, 'Next'))).includes('type="button"'));
    assert.match(render(h(Checkbox, {defaultChecked: 'indeterminate', 'aria-label': 'All'})), /data-state="indeterminate"/);
    assert.equal(typeof AlertDialog, 'function');
    assert.equal(typeof Table, 'function');
    assert.equal(typeof ThemeSelector, 'function');
    const letter = render(h(BrandMark, { id: 'brand', className: 'custom', 'aria-hidden': false }, 'S'));
    assert.match(letter, /^<span /);
    assert.match(letter, /data-slot="brand-mark"/);
    assert.match(letter, /class="brand-mark custom"/);
    assert.match(letter, /id="brand"/);
    assert.match(letter, /aria-hidden="true">S<[/]span>$/);
    const customIcon = render(h(BrandMark, null,
      h('svg', { className: 'custom-icon', viewBox: '0 0 16 16' }, h('path', { d: 'M1 1L2 2' }))));
    assert.match(customIcon, /aria-hidden="true"><svg /);
    assert.match(customIcon, /class="icon icon-sm custom-icon"/);
    assert.match(customIcon, /viewBox="0 0 16 16"/);
    assert.match(customIcon, /d="M1 1L2 2"/);
    const logo = render(h(BrandMark, null, h(TerminalIcon)));
    assert.match(logo, /aria-hidden="true"><svg /);
    assert.match(logo, /class="[^"]*icon-sm[^"]*"/);
    assert.match(logo, /viewBox="0 0 16 16"/);
    assert.match(logo, /focusable="false"/);
    assert.match(logo, /d="M4 4.5L8 8l-4 3.5"/);
    assert.match(logo, /d="M9.5 11.5H13"/);
    const alert = render(h(Alert, { variant: 'error' }, h(AlertTitle, null, 'Could not deploy')));
    assert.match(alert, /class="alert alert-danger"/);
    assert.match(alert, /role="alert"/);
    assert.match(render(h(Alert, { variant: 'info' })), /role="status"/);
    const crumbs = render(h(Breadcrumb, null, h(BreadcrumbList, null,
      h(BreadcrumbItem, null, h(BreadcrumbPage, null, 'paperless')))));
    assert.match(crumbs, /aria-label="Breadcrumb"/);
    assert.match(crumbs, /<ol[^>]*class="breadcrumb"/);
    assert.match(crumbs, /aria-current="page"/);
    const nav = render(h(Navigation, { 'aria-label': 'Primary' }, h(NavigationList, null,
      h(NavigationItem, null, h(NavigationLink, { href: '/overview', active: true }, 'Overview')))));
    assert.match(nav, /<nav [^>]*aria-label="Primary"/);
    assert.match(nav, /<a [^>]*aria-current="page" class="nav-item" href="\\/overview"/);
    const bottomNav = render(h(BottomNav, { 'aria-label': 'Primary' },
      h(BottomNavLink, { href: '/inbox', active: true }, 'Inbox', h(BottomNavBadge, null, '3'))));
    assert.match(bottomNav, /<nav [^>]*aria-label="Primary"[^>]*><ul class="bottom-nav-list"><li[^>]*><a [^>]*aria-current="page" class="bottom-nav-link"/);
    assert.match(bottomNav, /class="bottom-nav-badge">3</);
    assert.match(render(h(Search, { 'aria-label': 'Find' })), /class="input-group"/);
    assert.match(render(h(Spinner, { label: 'Deploying' })), /role="status"/);
    assert.match(render(h(Spinner)), /aria-hidden="true"/);
    assert.match(render(h(Skeleton, { variant: 'circle' })), /class="skeleton skeleton-circle"/);
    assert.match(render(h(Textarea, { rows: 3 })), /class="textarea"/);
    const code = render(h(FormField, { id: 'script', label: 'Script', error: 'Required.' },
      h(CodeEditor, { defaultValue: 'a<b', highlight: value => ({ __html: value.replace('<', '&lt;') }) })));
    assert.match(code, /class="field-control code-editor" data-slot="code-editor" data-highlighted="true"/);
    assert.match(code, /<textarea [^>]*id="script"[^>]*aria-invalid="true"/);
    assert.match(code, /class="code-editor-gutter" aria-hidden="true"/);
    assert.match(code, /class="code-editor-highlight" aria-hidden="true"><div>a&lt;b<[/]div>/);
    assert(!render(h(CodeEditor, { defaultValue: 'x', highlight: () => null })).includes('code-editor-highlight'));
    const markdown = render(h(FormField, { id: 'notice', label: 'Notice', error: 'Too long.' },
      h(MarkdownEditor, { defaultValue: 'a\\nb', maxLines: 1, variables: [{ token: '{nome}' }], renderPreview: value => h('p', null, value) })));
    assert.match(markdown, /class="field-control markdown-editor" data-slot="markdown-editor" data-over-limit="true"/);
    assert.match(markdown, /role="toolbar" aria-label="Formatting"/);
    assert.match(markdown, /<textarea [^>]*id="notice"[^>]*aria-describedby="notice-error [^"]+-lines"[^>]*aria-haspopup="listbox"/);
    assert.match(markdown, /class="markdown-editor-preview-body"><p>a\\nb<[/]p>/);
    const settings = render(h(SettingsSplit, null, h(SettingsSection, { title: 'PDF' },
      h(SettingsRow, { title: 'Watermark', active: false }, h('input', { 'aria-label': 'Text' })))));
    assert.match(settings, /class="settings-layout settings-split"/);
    assert.match(settings, /<fieldset class="settings-row-fieldset" disabled="" inert=""/);
    assert.equal(typeof SettingsDialogContent, 'function');
    assert.match(render(h(SettingsOriginAction, null, 'Restore')), /<button data-slot="settings-origin-action" type="button"/);
    assert.match(render(h(SettingsLayout, { variant: 'table', aside: 'p' }, 'x')), /data-aside-open="false"/);
    const block = render(h(CodeBlock, { title: 'Changes', diff: true, lineNumbers: true, code: '-a\\n+"b\\nc"',
      highlight: value => value.split(/("[^"]*")/).map((part, i) => i % 2 ? h('span', { key: i, className: 'code-string' }, part) : part) }));
    assert.match(block, /<figure class="code-block" data-slot="code-block"/);
    assert.match(block, /<figcaption class="code-block-header"><span class="code-block-title">Changes<[/]span><[/]figcaption>/);
    assert.match(block, /data-change="removed"><span class="code-block-number" aria-hidden="true">1<[/]span><span class="code-block-marker" aria-hidden="true">−<[/]span><span class="code-block-change">Removed line: <[/]span>/);
    assert.match(block, /<span class="code-string">&quot;b<[/]span>[^]*<span class="code-string">c&quot;<[/]span>/, 'a token that spans lines reopens on the next line');
    assert.match(render(h(CodeBlock, { code: 'x\\ny', highlight: () => ({ __html: '<b>x\\ny</b>' }) })), /<span><b>x<[/]b><[/]span>[^]*<span><b>y<[/]b><[/]span>/);
    assert.match(render(h(ValidationMessage, { id: 'e' }, 'Use lowercase letters.')), /class="field-error"/);
    assert.match(render(h(PageHeader, { actions: h(Button, null, 'Deploy') },
      h(PageHeaderTitle, null, 'Applications'))), /class="between"/);
    const lifecycle = render(h(Lifecycle, { className: 'custom', status: h(StatusBadge, { tone: 'success' }, 'Running'),
      actions: h(Button, null, 'Stop'), destructive: h(Button, { className: 'btn-danger-ghost' }, 'Remove') }));
    assert.match(lifecycle, /^<div data-slot="lifecycle" class="lifecycle custom">/);
    assert.match(lifecycle, /class="cluster cluster-status" role="group" aria-label="Status"><span[^>]*class="badge badge-success"/);
    assert.match(lifecycle, /class="cluster cluster-verbs" role="group" aria-label="Actions"><button/);
    assert.match(lifecycle, /<[/]div><button[^>]*class="[^"]*btn-danger-ghost[^"]*"[^>]*>Remove<[/]button><button[^>]*class="[^"]*lifecycle-more[^"]*"[^>]*aria-label="More actions"/);
    assert(!render(h(Lifecycle, { status: 'Built' })).includes('cluster-verbs'));
    assert(!render(h(Lifecycle, { status: 'Built' })).includes('lifecycle-more'), 'nothing to act on, no sheet');
    assert(!render(h(StatusBadge, { tone: 'neutral' }, 'Stopped')).includes('dot-pulse'));
    assert.match(render(h(StatusBadge, { tone: 'danger', pulse: true }, 'Failed')), /class="badge badge-danger"[^>]*><span[^>]*class="dot dot-pulse"/);
    assert.match(render(h(Pagination, null, h(PaginationPage, { active: true }, '2'))), /aria-label="Pagination"/);
    assert.match(render(h(Header, null, 'chrome')), /class="topbar"/);
    assert.match(render(h(Sidebar, null, 'nav')), /class="sidebar"/);
    assert.match(render(h(EmptyState, { size: 'sm' })), /class="empty hatch empty-sm"/);
    assert.match(render(h(Link, { href: '/x', variant: 'standalone', active: true }, 'x')), /class="nav-item"/);
    for (const part of [CommandPalette, Drawer, DropdownMenu, Popover, Select, Switch, Tabs, Toast, Tooltip]) {
      assert.equal(typeof part, 'function');
    }
    const terminal = render(h(TerminalIcon, { className: 'custom', id: 'terminal' }));
    assert.match(terminal, /class="icon custom"/);
    assert.match(terminal, /id="terminal"/);
    assert.match(terminal, /aria-hidden="true"/);
    assert.equal(render(h(AppShell, null, h(AppShellMain, null, 'Overview'))),
      '<div data-slot="app-shell" class="app-shell"><main data-slot="app-shell-main" class="grow"><span class="panel-shadow" aria-hidden="true"><span><span></span></span><span></span></span>Overview</main></div>');
    assert.match(render(h(AppShellPanel, { hidden: true, 'aria-label': 'Settings' }, 'Controls')), /data-slot="app-shell-panel"[^>]*hidden=""/);
    assert.match(render(h(AppShellPanelToggle, { placement: 'floating', 'aria-controls': 'settings', 'aria-expanded': false })), /aria-label="Open panel"/);
    const applicationShell = render(h(ApplicationShell, {
      brand: h('span', null, 'self-host'),
      navigation: [{ label: 'Applications', destinations: [
        { href: '#app-1', active: true, label: 'paperless' },
      ] }],
      footer: h('a', { href: '/settings' }, 'Settings'),
      header: h('span', null, 'Healthy'),
    }, h('section', null, 'Overview')));
    assert.match(applicationShell, /class="app-shell"/);
    assert.doesNotMatch(applicationShell, /data-layout="topbar"/);
    assert.match(applicationShell, /<aside [^>]*class="sidebar"/);
    assert.match(applicationShell, /aria-label="Primary"/);
    assert.match(applicationShell, /aria-current="page"[^>]*href="#app-1"/);
    assert.match(applicationShell, /data-phone-drawer="true"/);
    assert.match(applicationShell, /<header [^>]*class="topbar"><span class="panel-shadow" aria-hidden="true"><span><span><[/]span><[/]span><span><[/]span><[/]span><button [^>]*aria-label="Open navigation"[^>]*>.*?<[/]button><span>Healthy/);
    assert.match(applicationShell, /<main [^>]*class="grow"/);
    const topbarShell = render(h(ApplicationShell, {
      layout: 'topbar',
      brand: h('span', null, 'Organizeitor'),
      primaryAction: h('button', { type: 'button' }, 'Criar projeto'),
      header: h('span', null, 'Meus cards'),
    }, h('section', null, 'Board')));
    assert.match(topbarShell, /data-layout="topbar"/);
    assert.doesNotMatch(topbarShell, /class="sidebar"/);
    assert.doesNotMatch(topbarShell, /aria-label="Primary"/);
    assert.match(topbarShell, /<header [^>]*class="topbar"/);
    assert.match(topbarShell, /<span>Organizeitor<[/]span>/);
    assert.match(topbarShell, /<button type="button">Criar projeto<[/]button>/);
    assert.match(topbarShell, /<span>Meus cards<[/]span>/);
    assert.match(topbarShell, /<main [^>]*class="grow"/);
    assert.match(topbarShell, /<section>Board<[/]section>/);
    assert.doesNotMatch(topbarShell, /Open navigation|data-phone-drawer/, 'a topbar shell has no sidebar to move');
    assert.equal(typeof Toasts, 'function');
    assert.equal(typeof useToast, 'function');
    assert.match(render(h(Dot, { variant: 'success', size: 'lg', pulse: true })),
      /class="dot success dot-lg dot-pulse"/);
    assert.match(render(h(Separator, null)), /class="separator"/);
    assert.match(render(h(Separator, { orientation: 'vertical' })),
      /data-orientation="vertical"/);
    assert.match(render(h(Separator, { orientation: 'vertical' })), /class="separator-v"/);
    assert.match(render(h(KV, null, h(KVKey, null, 'Image'), h(KVValue, null, 'kiso:1'))),
      /<dl [^>]*class="kv"><dt [^>]*>Image<[/]dt><dd [^>]*>kiso:1<[/]dd><[/]dl>/);
    const stat = render(h(Stat, null, h(StatLabel, null, 'Applications'), h(StatValue, null, '4')));
    assert.match(stat, /class="stat">/);
    assert.match(stat, /class="stat-label">Applications<[/]span>/);
    assert.match(stat, /class="stat-value">4<[/]span>/);
    // A named Sparkline is role="img"; an unnamed one is decoration. Below two
    // samples it draws nothing at all.
    const spark = render(h(Sparkline, { values: [1, 2] }));
    assert.match(spark, /class="sparkline"/);
    assert.match(spark, /aria-hidden="true"/);
    assert.match(render(h(Sparkline, { values: [1, 2], label: 'CPU, last 5 minutes' })),
      /role="img"/);
    assert.match(render(h(Sparkline, { values: [1, 2], tone: 'primary', height: 18 })),
      /data-tone="primary"/);
    assert.equal(render(h(Sparkline, { values: [4] })), '');
    // The divider is a real separator, so it is reachable and resizable without a pointer.
    const splitter = render(h(Split, null, h(Pane, null, 'list'), h(Splitter, { defaultSize: 42 })));
    assert.match(splitter, /class="split"><div [^>]*class="pane">list/);
    assert.match(splitter, /role="separator"/);
    assert.match(splitter, /tabindex="0"/);
    assert.match(splitter, /aria-orientation="vertical"/);
    assert.match(splitter, /aria-valuenow="42"/);
    assert.match(splitter, /aria-valuemin="25"/);
    assert.match(splitter, /aria-valuemax="75"/);
    assert.match(splitter, /aria-label="Resize panes"/);
    assert.match(splitter, /class="splitter"/);
    // The scroller is inside the frame, which is what lets LogView follow the tail.
    const log = render(h(LogView, null, h(LogViewLine, null,
      h(LogViewTime, null, '09:41:02.114'), h(LogViewLevel, { level: 'error' }, 'ERROR'), ' denied')));
    assert.match(log, /class="logview"><span class="panel-shadow" aria-hidden="true"><span><span><[/]span><[/]span><span><[/]span><[/]span><div [^>]*class="log-scroll">/);
    assert.match(log, /data-follow="true"/);
    assert.match(log, /class="log-time">09:41:02.114<[/]span>/);
    assert.match(log, /class="log-error"[^>]*>ERROR<[/]span>/);
  `);
  run(process.execPath, ['verify.mjs']);
  await writeFile(path.join(fixture, 'index.html'), appearanceHTML.replace('<!-- Your panel content -->',
    '<div id="root"></div><script type="module" src="/main.tsx"></script>'));
  const samples = path.join(root, 'kiso/blocks/react-prototype/src/samples');
  assert.deepEqual((await readdir(samples)).sort(), catalog.map(([id]) => `${id}.tsx`).sort(),
    'every catalog component needs one sample');
  await cp(samples, path.join(fixture, 'samples'), { recursive: true });
  const tableSample = await readFile(path.join(samples, 'table.tsx'), 'utf8');
  const tableVariants = Object.entries(tableOptions).reduce(
    (variants, [name, values]) => variants.flatMap(variant => values.map(value => ({ ...variant, [name]: value }))), [{}]);
  const tableCodes = tableVariants.map(options => tableCode(tableSample, options));
  assert.equal(new Set(tableCodes).size, tableVariants.length, 'each Table option must change the code');
  await Promise.all(tableCodes.map((code, index) => writeFile(path.join(fixture, 'samples', `table-${index}.tsx`), code)));
  await writeFile(path.join(fixture, 'main.tsx'), `
    import { createRoot } from 'react-dom/client';
    import { ApplicationShell, AppShellPanel, AppShellPanelToggle, PageHeader, PageHeaderTitle, Button, FormField, BrandMark, TerminalIcon, Textarea, Table, TableFrame, Alert, Input, Select, SelectTrigger, SelectValue,
      Toasts, useToast, Steps, RadioGroup, RadioGroupItem, FileDropzone, DetailSelect, Sparkline, type ChartStyle,
      Diagram, DiagramNode, DiagramNodeGroup, PanelShadow, type DiagramShadowStyle,
      SettingsLayout, SettingsSection, SettingsRow, SettingsFilterBar, SettingsTableSection, SettingsTableRow, type SettingsLayoutProps } from '@momoi-labs/kiso-react';
    import { Zap } from 'lucide-react';
    import { StorefrontTopology } from './samples/diagram';
    import '@momoi-labs/kiso-react/styles.css';
    function NoticeButton() {
      const notify = useToast();
      return <Button onClick={() => notify('success', 'Saved')}>Save</Button>;
    }
    createRoot(document.getElementById('root')!).render(<>
      <StorefrontTopology />
      <Diagram label="Local shadows" shadowStyle={'hard' satisfies DiagramShadowStyle}>
        <DiagramNodeGroup aria-label="Group" shadowStyle="soft"><DiagramNode id="local" title="Node" borderStyle="rail" shadowStyle="none" /></DiagramNodeGroup>
      </Diagram>
      <div className="card"><PanelShadow />Native contour</div>
      <Steps label="Progress" current="first" items={[{ id: 'first', label: 'Start' }]} />
      <RadioGroup label="Format" defaultValue="compact" variant="tiles" controlSize="xl"><RadioGroupItem value="compact" label="Compact" /></RadioGroup>
      <DetailSelect label="Definition" defaultValue="image" options={[{ value: "image", label: "Container image", icon: <TerminalIcon />, illustration: <span>Image</span>, description: <><p>Run a published image.</p><a href="/guide">Read the guide</a></> }]} />
      <Sparkline values={[1, 2]} chartStyle={'rounded' satisfies ChartStyle} />
      <FileDropzone label="Choose file" accept=".txt" onFilesSelected={() => {}} />
      <Button presentation="tile" size="xl" description="Immediate action">Choose</Button>
      <FormField label="Large value" controlSize="xl" />
      <ApplicationShell layout="topbar" headerVariant="plain" brand="Sample"><Textarea controlSize="xl" /></ApplicationShell>
      <FormField label="RAM" layout="inline" suffix="GB" controlSize="lg"><Input size={6} /></FormField>
      <Select defaultValue="linux"><FormField label="OS" layout="inline"><SelectTrigger controlSize="sm"><SelectValue /></SelectTrigger></FormField></Select>
      <Alert appearance="rail" variant="warning" role="note" />
      <TableFrame frame="none"><Table density="spacious" header="plain" /></TableFrame>
      <Button variant="primary">Save</Button><FormField label="Name" hint="Required" />
      <FormField label="Compose" error="Required"><Textarea /></FormField>
      <Toasts><NoticeButton /></Toasts>
      <ApplicationShell brand="Kiso" navigation={[]} panel={<AppShellPanel aria-label="Settings"><AppShellPanelToggle placement="floating" aria-controls="panel" aria-expanded={false} /></AppShellPanel>}><div>Page</div></ApplicationShell>
      <ApplicationShell variant="inset" collapsible togglePlacement="header" brand="Kiso" navigation={[]}>
        <PageHeader variant="editorial"><PageHeaderTitle>Homelab</PageHeaderTitle></PageHeader>
      </ApplicationShell>
      <BrandMark className="custom">S</BrandMark>
      <BrandMark><TerminalIcon /></BrandMark>
      <BrandMark><svg viewBox="0 0 16 16"><path d="M1 1L2 2" /></svg></BrandMark>
      <SettingsLayout variant="split"><SettingsSection title="PDF" meta=""><SettingsRow title="Watermark" active={false} whenInactive="disable" control={ids => <input aria-labelledby={ids.titleId} aria-describedby={ids.descriptionId} />}><Input /></SettingsRow></SettingsSection></SettingsLayout>
      <SettingsLayout variant="sidebar" sections={[{ id: 'general', title: 'General', icon: <Zap />, badge: 3, items: [{ id: 'host', title: 'Host' }] }]} activeSection="general" onSectionChange={(id: string) => id}>
        <SettingsSection title="Host" headingLevel="h2" framed={false} />
      </SettingsLayout>
      <SettingsLayout variant="table" asideOpen={false} aside={<pre>conf</pre>} mainDefaultSize={68} filter={<SettingsFilterBar />}>
        <SettingsTableSection title="Memory" columns={['Parameter', 'Value']}><SettingsTableRow name="work_mem" cells={['64MB']} detail="Per sort" /></SettingsTableSection>
      </SettingsLayout>
      <SettingsLayout {...({ variant: 'split' } satisfies SettingsLayoutProps)} />
    </>);
  `);
  await writeFile(path.join(fixture, 'tsconfig.json'), JSON.stringify({
    compilerOptions: { target: 'ES2022', module: 'ESNext', moduleResolution: 'Bundler',
      jsx: 'react-jsx', strict: true, skipLibCheck: true, noEmit: true }, include: ['main.tsx', 'samples'],
  }));
  run(process.execPath, [path.join(root, 'node_modules/typescript/bin/tsc'), '-p', 'tsconfig.json']);
  await writeFile(path.join(fixture, 'vite.config.mjs'), 'export default {}');
  run(process.execPath, [path.join(root, 'node_modules/vite/bin/vite.js'), 'build']);
  const assetDir = path.join(fixture, 'dist/assets');
  const cssAsset = (await readdir(assetDir)).find((name) => name.endsWith('.css'));
  assert(cssAsset, 'vite build must emit a CSS asset');
  const bundled = await readFile(path.join(assetDir, cssAsset), 'utf8');
  for (const attribute of ['border-style', 'chart-style', 'corner-marks', 'corner-size', 'mark-size']) {
    assert(bundled.includes(`[data-${attribute}`), `Bundled CSS ignores data-${attribute}`);
  }
  const fontImport = bundled.match(/@import[^;]*fonts\.googleapis\.com[^;]*;/);
  if (fontImport) {
    assert(!bundled.slice(0, bundled.indexOf(fontImport[0])).includes('{'),
      'font @import must precede all rules in the bundled stylesheet');
  }
  console.log('Packed packages passed isolated installation, rendering, TypeScript, and CSS bundling checks.');
} finally {
  await rm(fixture, { recursive: true, force: true });
}
