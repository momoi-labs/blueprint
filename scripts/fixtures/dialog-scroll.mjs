import { createElement as h, useState } from 'react';
import { createRoot } from 'react-dom/client';
import {
  Badge, Button, Dialog, DialogBody, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
  Drawer, DrawerBody, DrawerContent, DrawerFooter, DrawerHeader, DrawerTitle, FormField, Input, Search, SettingsDialogContent,
  SettingsFilterBar, SettingsOriginAction, SettingsRow, SettingsRowActions, SettingsSection, SettingsSplit, Switch,
} from '@momoi-labs/kiso-react';

const params = new URLSearchParams(location.search);
document.documentElement.dataset.theme = params.get('theme') || 'light';
if (params.get('style')) document.documentElement.dataset.visualStyle = params.get('style');
const view = params.get('view') || 'text';

const lines = count => Array.from({ length: count }, (_, index) => h('p', { key: index }, `Paragraph ${index + 1} of the terms for this project.`));
const footer = h(DialogFooter, null, h(DialogClose, { asChild: true }, h(Button, null, 'Close')));
const header = h(DialogHeader, null, h(DialogTitle, null, 'Terms'), params.get('title') !== 'only' && h(DialogDescription, null, 'Read before you continue.'));

function TextDialog({ wrapper }) {
  const [count, setCount] = useState(Number(params.get('lines') ?? 60));
  const [link, setLink] = useState(false);
  const [button, setButton] = useState(params.get('button'));
  window.fixture = { setCount, setLink, setButton };
  const parts = [header, h(DialogBody, { 'data-testid': 'body' }, link && h('a', { href: '#terms' }, 'Full terms'),
    button && h('div', { className: button }, h('button', { type: 'button' }, 'Copy')), ...lines(count)), footer]
    .map((part, index) => h(part.type, { key: index, ...part.props }));
  return h(Dialog, { defaultOpen: true }, h(DialogContent, null, wrapper ? h('form', { className: wrapper }, parts) : parts));
}

function DrawerView() {
  return h(Drawer, { defaultOpen: true }, h(DrawerContent, { placement: 'side' },
    h(DrawerHeader, null, h(DrawerTitle, null, 'Terms')), h(DrawerBody, { 'data-testid': 'body' }, ...lines(60)),
    h(DrawerFooter, null, h(Button, null, 'Accept'))));
}

const groups = ['Access', 'Deploys', 'Previews', 'Notifications'];

function SettingsView() {
  const [query, setQuery] = useState('');
  const [changed, setChanged] = useState(true);
  const shown = groups.filter(group => group.toLowerCase().includes(query.toLowerCase()));
  return h(Dialog, { defaultOpen: true }, h(SettingsDialogContent, null,
    h(DialogHeader, null, h(DialogTitle, null, 'Project settings'), h(DialogDescription, null, 'What you change here applies to this project only.'),
      h(SettingsFilterBar, null, h(Search, { 'aria-label': 'Filter settings', value: query, onChange: event => setQuery(event.target.value) }),
        h('div', { className: 'btn-group', role: 'group', 'aria-label': 'Show' },
          h(Button, { size: 'sm', 'aria-pressed': true }, 'All'), h(Button, { size: 'sm', 'aria-pressed': false }, 'Changed')))),
    h(DialogBody, { 'data-testid': 'body' }, h(SettingsSplit, null, ...shown.map(group =>
      h(SettingsSection, { key: group, title: group, description: 'What this group controls.', framed: false, reserveMeta: false },
        ...[1, 2, 3].map(index => h(SettingsRow, {
          key: index, 'data-testid': `${group}-${index}`, title: `${group} option ${index}`, description: 'One line about the option.',
          badges: h(Badge, { variant: 'warning', 'data-active': changed }, 'Changed here'),
          origin: changed ? [h('span', { key: 'text' }, 'Workspace default: 3 days'),
            h(SettingsOriginAction, { key: 'restore', onClick: () => setChanged(false), 'aria-label': `Restore ${group} option ${index}` }, 'Restore')] : 'Workspace default',
          control: ids => index === 2 ? h(Input, { defaultValue: '7', 'aria-labelledby': ids.titleId }) : h(Switch, { 'aria-labelledby': ids.titleId }),
        })))))),
    h(DialogFooter, null, h(SettingsRowActions, { status: `${shown.length} groups` }, h(DialogClose, { asChild: true }, h(Button, { size: 'sm' }, 'Close'))))));
}

const productRules = `.kiso-react-dialog > .form { flex: 1 1 auto; min-block-size: 0; overflow: hidden; }
.kiso-react-dialog > .form > .dialog-body { flex: 1 1 auto; min-block-size: 0; overflow-y: auto; }
.kiso-react-dialog:has(> .dialog-scroll) > :is(.dialog-header, .dialog-footer) { flex-shrink: 0; }`;

function UserView() {
  const [nesting, setNesting] = useState({ wrapper: params.get('wrapper'), outside: '' });
  window.fixture = { setNesting };
  const { wrapper, outside = '', hidden, shape } = nesting;
  const head = h(DialogHeader, { key: 'head' }, h(DialogTitle, null, 'New user'),
    h(DialogDescription, null, 'Create the account, then choose where the person teaches and how they sign in.'));
  const body = h(DialogBody, { key: 'body', 'data-testid': 'body' }, ...['Name', 'Email', 'Role', 'Team', 'Phone', 'Notes'].map(label => h(FormField, { key: label, label })));
  const foot = !params.has('nofooter') && h(DialogFooter, { key: 'foot' },
    h(DialogClose, { asChild: true }, h(Button, { type: 'button' }, 'Close')), h(Button, { type: 'button', variant: 'primary' }, 'Next'));
  const note = key => h('p', { key }, 'All fields are required.');
  const content = {
    nested: [h(DialogBody, { key: 'outer' }, h(DialogBody, { ...body.props, key: 'body', style: { maxHeight: 80 } }))],
    apart: [note('before'), body, note('after')],
    both: [head, body, foot],
    token: [h('input', { key: 'first', type: 'hidden' }), body, h('input', { key: 'last', type: 'hidden' })],
  }[shape] ?? [body];
  const inside = [!outside.includes('header') && head, ...content, !outside.includes('footer') && foot];
  const parts = !wrapper ? [head, ...content, foot]
    : [outside.includes('header') && head, h('form', { key: 'form', className: wrapper, hidden }, inside), outside.includes('footer') && foot];
  return h(Dialog, { key: [wrapper, outside, shape].join(), defaultOpen: true }, params.has('product') && h('style', null, productRules),
    h(params.has('sized') ? SettingsDialogContent : DialogContent, null, parts));
}

const views = {
  text: () => h(TextDialog), scroll: () => h(TextDialog, { wrapper: 'dialog-scroll' }), form: () => h(TextDialog, { wrapper: 'form' }),
  drawer: DrawerView, settings: SettingsView, user: UserView,
};
createRoot(document.getElementById('root')).render(h('main', null, h('h1', null, 'Dialog scroll'), h(views[view])));
