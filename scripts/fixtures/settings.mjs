import { createElement as h, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Bell, Database, Server } from 'lucide-react';
import {
  Badge, Button, Dialog, DialogBody, DialogContent, DialogHeader, DialogTitle, DialogTrigger, FormField, Input, Search,
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue, SettingsFilterBar, SettingsGroup, SettingsLayout,
  SettingsRow, SettingsRowActions, SettingsSection, SettingsSplit, SettingsSwitchLabel, SettingsTableRow,
  SettingsTableSection, Switch,
} from '../../packages/kiso-react/dist/index.js';
import '../../packages/kiso-react/dist/styles.css';

const params = new URLSearchParams(location.search);
document.documentElement.dataset.theme = params.get('theme') || 'light';
const view = params.get('view') || 'split';
const width = params.get('container');

function WatermarkRow({ active, setActive, whenInactive = 'disable', id = 'wm' }) {
  return h(SettingsRow, {
    'data-testid': `row-${id}`,
    title: 'PDF watermark', description: 'Stamp the student name on every page.',
    badges: h(Badge, { variant: 'neutral' }, 'PDF'),
    control: ids => h('div', { className: 'settings-row-control' },
      h(SettingsSwitchLabel, { checked: active, onLabel: 'Enabled', offLabel: 'Disabled', id: `${id}-state` }),
      h(Switch, { checked: active, onCheckedChange: setActive, 'aria-labelledby': ids.titleId, 'aria-describedby': `${id}-state`, 'data-testid': `switch-${id}` })),
    actions: h(Button, { variant: 'ghost', size: 'sm' }, 'Lock'),
    active, whenInactive,
    footer: h(SettingsRowActions, { status: active ? 'Saved 2 min ago' : 'Inactive, kept for later' },
      h(Button, { size: 'sm', disabled: !active }, 'Reset'),
      h(Button, { size: 'sm', variant: 'primary', disabled: !active }, 'Save')),
  },
    h(FormField, { id: `${id}-text`, label: 'Watermark text' }, h(Input, { defaultValue: '{nome} · {email}' })),
    h('p', { className: 'settings-preview' }, 'Preview: ', h('a', { href: '#preview', 'data-testid': `preview-${id}` }, 'open sample PDF')));
}

function SplitDemo() {
  const [active, setActive] = useState(params.get('active') !== 'false');
  const [hidden, setHidden] = useState(false);
  const [notify, setNotify] = useState(true);
  const [meta, setMeta] = useState(params.get('meta') ?? '');
  window.settings = { setActive, setMeta, setHidden };
  return h(SettingsSplit, { 'data-testid': 'split' },
    h(SettingsSection, { headingLevel: 'h2', title: 'PDF output', description: 'How exported guides look.', meta, 'data-testid': 'section' },
      h(WatermarkRow, { active, setActive }),
      h(SettingsRow, { title: 'Page numbers', description: 'Show n of N in the footer.',
        control: ids => h(Switch, { checked: notify, onCheckedChange: setNotify, 'aria-labelledby': ids.titleId }) })),
    h(SettingsSection, { headingLevel: 'h2', title: 'Hidden body', description: 'Inactive body is removed.' },
      h(WatermarkRow, { id: 'hide', active: hidden, setActive: setHidden, whenInactive: 'hide' })));
}

const sections = [
  { id: 'general', title: 'General', icon: h(Server), items: [{ id: 'host', title: 'Host' }, { id: 'domains', title: 'Domains' }] },
  { id: 'alerts', title: 'Alerts', icon: h(Bell), badge: 3 },
  { id: 'databases', title: 'Databases', icon: h(Database) },
];

const linkOnly = params.get('mode') === 'links';
const sectionFromHash = () => sections.some(section => `#${section.id}` === location.hash) ? location.hash.slice(1) : 'general';

function SidebarDemo() {
  const [section, setSection] = useState(linkOnly ? sectionFromHash : 'general');
  const [on, setOn] = useState(true);
  useEffect(() => {
    if (!linkOnly) return undefined;
    const sync = () => setSection(sectionFromHash());
    window.addEventListener('hashchange', sync);
    return () => window.removeEventListener('hashchange', sync);
  }, []);
  return h(SettingsLayout, { variant: 'sidebar', sections, activeSection: section, onSectionChange: linkOnly ? undefined : setSection, 'data-testid': 'sidebar' },
    h(SettingsSection, { id: 'host', title: 'Host', description: 'Where apps run.', headingLevel: 'h2' },
      h(SettingsRow, { title: 'Automatic updates', control: ids => h(Switch, { checked: on, onCheckedChange: setOn, 'aria-labelledby': ids.titleId }) })),
    h(SettingsSection, { id: 'domains', title: 'Domains', headingLevel: 'h2', framed: false },
      h(SettingsGroup, null, h(SettingsRow, { title: 'Primary domain', controlLayout: 'stack', control: h(Input, { 'aria-label': 'Primary domain', defaultValue: 'example.com' }) }))));
}

const params2 = [
  ['shared_buffers', '4GB', '25% of memory is a safe start.'],
  ['work_mem', '64MB', 'Per sort or hash, per query node.'],
  ['effective_cache_size', '12GB', 'Planner hint, not an allocation.'],
];

function TableDemo() {
  const [open, setOpen] = useState(params.get('aside') === 'open');
  window.settings = { setAsideOpen: setOpen };
  window.mounts = window.mounts ?? 0;
  return h(SettingsLayout, { variant: 'table', 'data-testid': 'table', asideOpen: open, splitterLabel: 'Resize preview',
    filter: h(SettingsFilterBar, null, h(Search, { 'aria-label': 'Filter parameters', placeholder: 'Filter parameters' }),
      h(Button, { onClick: () => setOpen(!open), 'data-testid': 'toggle-aside' }, open ? 'Hide preview' : 'Show preview')),
    aside: h('div', { className: 'card', style: { padding: 'var(--spacing-md)' } }, h('h2', { className: 'settings-section-title' }, 'postgresql.conf'), h('pre', null, 'shared_buffers = 4GB\nwork_mem = 64MB')) },
    h(Counter),
    h(SettingsTableSection, { headingLevel: 'h2', title: 'Memory', columns: ['Parameter', 'Value'] },
      ...params2.map(([name, value, detail]) => h(SettingsTableRow, { key: name, name, cells: [value], detail, defaultOpen: name === 'work_mem' }))),
    h(SettingsTableSection, { headingLevel: 'h2', title: 'Connections', columns: ['Parameter', 'Value'] },
      h(SettingsTableRow, { name: 'max_connections', cells: ['200'], detail: 'Use a pooler beyond this.' })));
}

function Counter() {
  useState(() => { window.mounts = (window.mounts ?? 0) + 1; return 0; });
  return null;
}

function DialogDemo() {
  return h(Dialog, { defaultOpen: true },
    h(DialogTrigger, { asChild: true }, h(Button, null, 'Open')),
    h(DialogContent, null, h(DialogHeader, null, h(DialogTitle, null, 'Settings')),
      h(DialogBody, null, h(SettingsSplit, { 'data-testid': 'dialog-split' },
        h(SettingsSection, { title: 'Theme', headingLevel: 'h3' },
          h(SettingsRow, { title: 'Density', control: h(Select, { defaultValue: 'compact' },
            h(SelectTrigger, { 'aria-label': 'Density', 'data-testid': 'density' }, h(SelectValue)),
            h(SelectContent, null, h(SelectItem, { value: 'compact' }, 'Compact'), h(SelectItem, { value: 'comfortable' }, 'Comfortable'))) }))))));
}

const views = { split: SplitDemo, sidebar: SidebarDemo, table: TableDemo, dialog: DialogDemo };
const body = h(views[view]);
createRoot(document.getElementById('root')).render(width
  ? h('main', null, h('h1', null, 'Settings'), h('div', { 'data-testid': 'frame', style: { inlineSize: `${width}px` } }, body))
  : h('main', null, h('h1', null, 'Settings'), body));
