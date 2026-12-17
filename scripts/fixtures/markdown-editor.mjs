import { createElement as h, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Button, Dialog, DialogBody, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger, FormField, MarkdownEditor } from '../../packages/kiso-react/dist/index.js';
import '../../packages/kiso-react/dist/styles.css';
const params = new URLSearchParams(location.search);
document.documentElement.dataset.theme = params.get('theme') || 'light';
for (const key of ['borderStyle', 'cornerStyle', 'frameScope', 'markScope']) {
  if (params.has(key)) document.documentElement.dataset[key] = params.get(key);
}
window.changes = { controlled: 0, uncontrolled: 0, dialog: 0, blocks: 0 };
const variables = [
  { token: '{nome}', label: 'Student name' },
  { token: '{email}', label: 'Student email' },
  { token: '{turma}', label: 'Class code' },
  { token: '{data}', label: 'Issue date' },
  { token: '{var.docs_url}', label: 'Docs link' },
  { token: '{dd-mm-aaaa}', label: 'Date with dashes' },
  { token: '{dd/mm/aaaa}', label: 'Date with slashes' },
];
const inline = /(\*\*[^*]+\*\*)|(\*[^*]+\*)|(`[^`]+`)|(\[[^\]]+\]\([^)]+\))/g;
function preview(value) {
  if (!value) return h('span', { className: 'muted' }, 'Empty');
  return value.split(/\r\n?|\n/).map((line, index) => {
    const out = []; let last = 0;
    for (const match of line.matchAll(inline)) {
      if (match.index > last) out.push(line.slice(last, match.index));
      const text = match[0];
      if (match[1]) out.push(h('strong', { key: match.index }, text.slice(2, -2)));
      else if (match[2]) out.push(h('em', { key: match.index }, text.slice(1, -1)));
      else if (match[3]) out.push(h('code', { key: match.index }, text.slice(1, -1)));
      else out.push(h('a', { key: match.index, href: '#' }, text.slice(1, text.indexOf(']'))));
      last = match.index + text.length;
    }
    out.push(line.slice(last));
    return h('div', { key: index, 'data-preview-line': index + 1 }, ...out);
  });
}
function Fixture() {
  const [value, setValue] = useState(params.get('value') ?? 'Guia de estudo para **{nome}**\nTurma {turma}');
  const [dialogValue, setDialogValue] = useState('');
  const over = value.replace(/\r\n?/g, '\n').split('\n').length > 3;
  return h('main', { className: 'stack', style: { maxWidth: '40rem' } },
    h('h1', null, 'MarkdownEditor'),
    h(FormField, { id: 'footer', label: 'PDF footer strip', hint: 'Inline Markdown and variables, up to 3 lines.',
      error: over ? 'The strip takes at most 3 lines.' : undefined },
      h(MarkdownEditor, { value, onChange: e => { window.changes.controlled++; setValue(e.target.value); },
        variables, maxLines: 3, renderPreview: preview, previewMeta: 'Ana Souza · PG-2026.2', placeholder: 'Write the strip' })),
    h(FormField, { id: 'notice', label: 'Lesson notice' },
      h(MarkdownEditor, { defaultValue: 'Read the *slides*', onChange: () => { window.changes.uncontrolled++; },
        variables, features: ['bold', 'italic'] })),
    h(FormField, { id: 'blocks', label: 'Lesson body', hint: 'Code blocks and lists.' },
      h(MarkdownEditor, { defaultValue: '', rows: 6, onChange: () => { window.changes.blocks++; } })),
    h(FormField, { id: 'inline', label: 'Inline only' },
      h(MarkdownEditor, { defaultValue: 'a', features: ['bold', 'italic', 'code', 'link'] })),
    h(FormField, { id: 'plain', label: 'Without variables' },
      h(MarkdownEditor, { defaultValue: '', renderPreview: preview })),
    h(FormField, { id: 'disabled', label: 'Disabled', hint: 'Locked at the organization level.' },
      h(MarkdownEditor, { defaultValue: 'Locked **text**', variables, maxLines: 3, renderPreview: preview, disabled: true })),
    h(FormField, { id: 'readonly', label: 'Read-only' },
      h(MarkdownEditor, { defaultValue: 'Read only {nome}', variables, renderPreview: preview, readOnly: true })),
    h(Dialog, null,
      h(DialogTrigger, { asChild: true }, h(Button, null, 'Open dialog')),
      h(DialogContent, null,
        h(DialogHeader, null, h(DialogTitle, null, 'Edit notice'), h(DialogDescription, null, 'Escape closes the list first.')),
        h(DialogBody, null,
          h(FormField, { id: 'dialog-editor', label: 'Dialog notice' },
            h(MarkdownEditor, { value: dialogValue, onChange: e => { window.changes.dialog++; setDialogValue(e.target.value); }, variables, renderPreview: preview }))))));
}
createRoot(document.getElementById('root')).render(h(Fixture));
