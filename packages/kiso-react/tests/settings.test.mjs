import assert from 'node:assert/strict';
import test from 'node:test';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  SettingsLayout, SettingsSplit, SettingsSection, SettingsRow, SettingsRowActions, SettingsSwitchLabel,
  SettingsFilterBar, SettingsTableSection, SettingsTableRow,
  SettingsOriginAction,
} from '../dist/index.js';

const row = props => renderToStaticMarkup(h(SettingsRow, { title: 'Watermark', ...props }, h('a', { href: '#p' }, 'Preview')));

test('SettingsSplit is the split layout container', () => {
  const html = renderToStaticMarkup(h(SettingsSplit, null, h(SettingsSection, { title: 'PDF', meta: '1 alterado aqui' }, 'x')));
  assert.match(html, /data-variant="split" class="settings-layout settings-split"/);
  assert.match(html, /<section data-slot="settings-section" aria-labelledby="([^"]+)" class="settings-section"><div class="settings-section-aside"><h3 id="\1"/);
  assert.match(html, /class="settings-section-meta">1 alterado aqui</);
  assert.match(html, /class="card settings-group"><span class="panel-shadow"/);
});

test('SettingsSection keeps an empty meta slot, a chosen heading level and an unframed body', () => {
  const html = renderToStaticMarkup(h(SettingsSection, { title: 'A', headingLevel: 'h2', framed: false }, 'x'));
  assert.match(html, /<h2 id=/);
  assert.match(html, /<div class="settings-section-meta"><\/div>/);
  assert.match(html, /class="settings-section-body">x</);
  assert.doesNotMatch(html, /settings-group/);
});

test('SettingsSection leaves out only an empty meta slot when reserveMeta is false', () => {
  const section = meta => renderToStaticMarkup(h(SettingsSection, { title: 'A', reserveMeta: false, meta }, 'x'));
  for (const empty of [undefined, null, false, '']) assert.doesNotMatch(section(empty), /settings-section-meta/);
  assert.match(section('1 changed here'), /class="settings-section-meta">1 changed here</);
  assert.match(section(0), /class="settings-section-meta">0</);
});

test('SettingsRow renders the origin after the note and leaves out an empty one', () => {
  const html = row({ note: 'pdf.watermark', origin: ['Workspace default: 3 days', h(SettingsOriginAction, { key: 'restore', className: 'own' }, 'Restore')] });
  assert.match(html, /<p class="settings-row-note">pdf\.watermark<\/p><div class="settings-row-origin">Workspace default: 3 days<button data-slot="settings-origin-action" type="button" class="btn btn-link settings-origin-action own">Restore<\/button><\/div>/);
  for (const empty of [undefined, null, false, '']) assert.doesNotMatch(row({ origin: empty }), /settings-row-origin/);
});

test('SettingsRow disables an inactive body with an inert fieldset labelled by the title', () => {
  const html = row({ active: false, footer: h(SettingsRowActions, { status: 'Saved' }, h('button', { disabled: true }, 'Reset')) });
  const title = html.match(/<span id="([^"]+)" class="settings-row-title">/)[1];
  assert.match(html, /class="settings-row-body" data-inactive="disabled"/);
  assert.match(html, new RegExp(`<fieldset class="settings-row-fieldset" disabled="" inert="" aria-labelledby="${title}">`));
  assert.match(html, /<\/fieldset><div class="settings-row-footer"><div data-slot="settings-row-actions" class="settings-actions"><span class="settings-actions-status" role="status">Saved/);
});

test('SettingsRow hides an inactive body when whenInactive is hide and leaves an active body alone', () => {
  assert.match(row({ active: false, whenInactive: 'hide' }), /class="settings-row-body" hidden=""><fieldset class="settings-row-fieldset" aria-labelledby/);
  const active = row({});
  assert.doesNotMatch(active, /inert|disabled|hidden|data-inactive/);
});

test('SettingsRow passes title ids to a control render function and marks actions', () => {
  const html = renderToStaticMarkup(h(SettingsRow, { title: 'A', description: 'B', actions: h('button', null, 'Lock'),
    control: ids => h('button', { role: 'switch', 'aria-labelledby': ids.titleId, 'aria-describedby': ids.descriptionId }) }));
  const id = html.match(/<span id="([^"]+)" class="settings-row-title">/)[1];
  assert.match(html, new RegExp(`aria-labelledby="${id}"`));
  assert.match(html, /data-has-actions="true"/);
  assert.match(html, /class="settings-row-actions"><button>Lock/);
});

test('SettingsSwitchLabel stacks both labels and hides the inactive one', () => {
  assert.equal(renderToStaticMarkup(h(SettingsSwitchLabel, { checked: true, onLabel: 'Ativado', offLabel: 'Desativado' })),
    '<span data-slot="settings-switch-label" class="settings-switch-label"><span data-active="true">Ativado</span><span data-active="false" aria-hidden="true">Desativado</span></span>');
});

test('SettingsLayout sidebar renders navigation, sub-items for the active section and a Select fallback', () => {
  const html = renderToStaticMarkup(h(SettingsLayout, { variant: 'sidebar', activeSection: 'net', sections: [
    { id: 'gen', title: 'General' },
    { id: 'net', title: 'Network', badge: 2, items: [{ id: 'dns', title: 'DNS' }] },
  ] }, 'body'));
  assert.match(html, /data-variant="sidebar"/);
  assert.match(html, /<nav data-slot="navigation" class="settings-sidebar-nav" aria-label="Settings">/);
  assert.match(html, /aria-current="page"[^>]*href="#net"|href="#net"[^>]*aria-current="page"/);
  assert.match(html, /settings-sidebar-badge">2</);
  assert.match(html, /href="#dns"/);
  assert.match(html, /aria-label="Settings section"/);
  assert.match(html, /class="settings-sidebar-content">body</);
});

test('SettingsLayout sidebar links call back on a plain click and leave modified clicks to the browser', () => {
  const sectionCalls = [];
  const itemCalls = [];
  const layout = SettingsLayout({ variant: 'sidebar', activeSection: 'net', sections: [
    { id: 'gen', title: 'General' },
    { id: 'net', title: 'Network', items: [{ id: 'dns', title: 'DNS' }] },
  ], onSectionChange: id => sectionCalls.push(id), onItemSelect: (section, item) => itemCalls.push([section, item]) });
  const links = [];
  const walk = node => {
    if (Array.isArray(node)) return node.forEach(walk);
    if (!node || typeof node !== 'object' || !node.props) return;
    if (/settings-sidebar-(sub)?link/.test(node.props.className ?? '')) links.push(node);
    walk(node.props.children);
  };
  walk(layout.type(layout.props));
  const link = className => links.find(node => node.props.className === className);
  const click = (node, init = {}) => {
    let prevented = false;
    node.props.onClick({ button: 0, metaKey: false, ctrlKey: false, shiftKey: false, altKey: false, ...init, preventDefault: () => { prevented = true; } });
    return prevented;
  };
  const section = links.find(node => node.props.href === '#gen');
  assert.equal(click(section), true);
  assert.equal(click(section, { metaKey: true }), false);
  assert.equal(click(section, { ctrlKey: true }), false);
  assert.equal(click(section, { button: 1 }), false);
  assert.deepEqual(sectionCalls, ['gen']);
  assert.equal(click(link('settings-sidebar-sublink')), true);
  assert.equal(click(link('settings-sidebar-sublink'), { shiftKey: true }), false);
  assert.deepEqual(itemCalls, [['net', 'dns']]);

  const plain = SettingsLayout({ variant: 'sidebar', activeSection: 'gen', sections: [{ id: 'gen', title: 'General' }] });
  links.length = 0;
  walk(plain.type(plain.props));
  assert.equal(click(links[0]), false);
});

test('SettingsLayout sidebar Select calls back when it can and otherwise follows the section link', () => {
  const sections = [{ id: 'gen', title: 'General' }, { id: 'alerts', title: 'Alerts' }, { id: 'docs', title: 'Docs', href: '/settings/docs' }];
  const selectOf = props => {
    const layout = SettingsLayout({ variant: 'sidebar', activeSection: 'gen', sections, ...props });
    let found;
    const walk = node => {
      if (Array.isArray(node)) return node.forEach(walk);
      if (!node || typeof node !== 'object' || !node.props) return;
      if (typeof node.props.onValueChange === 'function') found = node;
      walk(node.props.children);
    };
    walk(layout.type(layout.props));
    return found;
  };
  const calls = [];
  const assigned = [];
  const previous = globalThis.window;
  globalThis.window = { location: { hash: '', assign: target => assigned.push(target) } };
  try {
    selectOf({ onSectionChange: id => calls.push(id) }).props.onValueChange('alerts');
    assert.deepEqual(calls, ['alerts']);
    assert.equal(globalThis.window.location.hash, '');
    const linkOnly = selectOf({});
    linkOnly.props.onValueChange('alerts');
    assert.equal(globalThis.window.location.hash, '#alerts');
    linkOnly.props.onValueChange('docs');
    assert.deepEqual(assigned, ['/settings/docs']);
  } finally {
    if (previous === undefined) delete globalThis.window; else globalThis.window = previous;
  }
});

test('Settings slots skip empty nodes and rows without a description expose no description id', () => {
  const empty = renderToStaticMarkup(h(SettingsRow, { title: 'A', footer: false }, false, null));
  assert.doesNotMatch(empty, /settings-row-body|settings-row-footer|fieldset/);
  const footerOnly = renderToStaticMarkup(h(SettingsRow, { title: 'A', footer: 'Saved' }, null));
  assert.match(footerOnly, /<div class="settings-row-body"><div class="settings-row-footer">Saved<\/div><\/div>/);
  assert.doesNotMatch(renderToStaticMarkup(h(SettingsLayout, { variant: 'table', aside: false }, 'rows')), /split/);
  const sidebar = renderToStaticMarkup(h(SettingsLayout, { variant: 'sidebar', activeSection: 'a', sections: [
    { id: 'a', title: 'A', badge: '' }, { id: 'b', title: 'B', badge: false }, { id: 'c', title: 'C', badge: null }, { id: 'd', title: 'D', badge: 0 },
  ] }));
  assert.equal([...sidebar.matchAll(/settings-sidebar-badge/g)].length, 1);
  assert.match(sidebar, /settings-sidebar-badge">0</);
  let ids;
  renderToStaticMarkup(h(SettingsRow, { title: 'A', control: value => { ids = value; return null; } }));
  assert.equal(ids.descriptionId, undefined);
  renderToStaticMarkup(h(SettingsRow, { title: 'A', description: 'B', control: value => { ids = value; return null; } }));
  assert.match(ids.descriptionId, /-description$/);
});

test('SettingsLayout table keeps one Split tree and hides the aside and splitter when closed', () => {
  const html = renderToStaticMarkup(h(SettingsLayout, { variant: 'table', filter: h(SettingsFilterBar, null, 'f'), aside: 'preview', asideOpen: false }, 'rows'));
  assert.match(html, /role="search"/);
  assert.match(html, /class="split settings-table-split" data-aside-open="false"><div data-slot="pane" class="pane settings-table-main">rows/);
  assert.match(html, /aria-valuenow="68"[^>]*hidden=""|hidden=""[^>]*aria-valuenow="68"/);
  assert.match(html, /class="pane settings-table-aside" hidden="">preview/);
  const noAside = renderToStaticMarkup(h(SettingsLayout, { variant: 'table' }, 'rows'));
  assert.doesNotMatch(noAside, /split/);
});

test('SettingsTableRow always renders the detail row it controls', () => {
  const html = renderToStaticMarkup(h(SettingsTableSection, { title: 'Memory', columns: ['Name', 'Value'] },
    h(SettingsTableRow, { name: 'shared_buffers', cells: ['4GB'], detail: 'Docs' }),
    h(SettingsTableRow, { name: 'work_mem', cells: ['64MB'], detail: 'More', defaultOpen: true })));
  const [closed, open] = [...html.matchAll(/aria-expanded="(\w+)" aria-controls="([^"]+)"/g)];
  assert.equal(closed[1], 'false');
  assert.match(html, new RegExp(`<tr data-slot="table-row" class="settings-table-detail" id="${closed[2]}" hidden=""><td data-slot="table-cell" class="" colSpan="2">Docs`));
  assert.equal(open[1], 'true');
  assert.match(html, new RegExp(`<tr data-slot="table-row" class="settings-table-detail" id="${open[2]}"><td`));
  assert.match(html, /<button type="button" class="settings-table-toggle"/);
});
