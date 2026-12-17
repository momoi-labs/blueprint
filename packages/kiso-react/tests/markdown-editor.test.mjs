import assert from 'node:assert/strict';
import test from 'node:test';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { FormField, MarkdownEditor } from '../dist/index.js';

const render = props => renderToStaticMarkup(h(MarkdownEditor, props));
const count = html => html.match(/class="markdown-editor-count"[^>]*><span aria-hidden="true">([^<]*)<\/span>/)?.[1];

test('MarkdownEditor counts lines like the server: empty is zero and CR or CRLF end a line', () => {
  assert.equal(count(render({ defaultValue: '', maxLines: 3 })), '0/3');
  assert.equal(count(render({ defaultValue: 'a\n', maxLines: 3 })), '2/3');
  assert.equal(count(render({ defaultValue: 'a\r\nb\rc', maxLines: 3 })), '3/3');
  const over = render({ defaultValue: 'a\nb\nc\nd', maxLines: 3 });
  assert.equal(count(over), '4/3');
  assert.match(over, /class="markdown-editor-count" data-over-limit="true"/);
  assert.doesNotMatch(over, /aria-invalid/, 'the caller owns aria-invalid');
});

test('MarkdownEditor puts FormField wiring on the textarea and className on the frame', () => {
  const html = renderToStaticMarkup(h(FormField, { id: 'strip', label: 'Strip', hint: 'Inline only.' },
    h(MarkdownEditor, { className: 'custom', value: 'x', onChange() {}, maxLines: 2, 'aria-describedby': 'extra' })));
  assert.match(html, /class="field-control markdown-editor custom"/);
  const textarea = html.match(/<textarea [^>]*>/)[0];
  assert.match(textarea, /id="strip"/);
  assert.match(textarea, /aria-describedby="extra strip-help [^"]+-lines"/);
  assert.doesNotMatch(textarea, /role=|aria-expanded|aria-controls|aria-activedescendant|aria-haspopup/);
});

test('MarkdownEditor shows the chosen features, the variable button and localized labels', () => {
  const html = render({ defaultValue: '', features: ['bold', 'link'], variables: [{ token: '{nome}', label: 'Nome' }],
    labels: { toolbarLabel: 'Formatação', bold: 'Negrito', link: 'Link', insertVariable: 'Variável', previewLabel: 'Prévia' },
    renderPreview: value => h('p', null, `[${value}]`), previewMeta: 'Ana' });
  assert.match(html, /role="toolbar" aria-label="Formatação"/);
  assert.deepEqual([...html.matchAll(/data-feature="(\w+)"/g)].map(m => m[1]), ['bold', 'link']);
  assert.match(html, /aria-label="Negrito"/);
  assert.match(html, /Variável<\/button>/);
  assert.match(html, /aria-haspopup="listbox" aria-autocomplete="list"/);
  assert.match(html, /<span>Prévia<\/span><span class="markdown-editor-preview-meta">Ana<\/span>/);
  assert.match(html, /<p>\[\]<\/p>/);
  assert.doesNotMatch(html, /role="listbox"/, 'the list mounts only while it has matches');
});

test('MarkdownEditor disables every toolbar control when disabled or read-only', () => {
  for (const state of [{ disabled: true }, { readOnly: true }]) {
    const html = render({ defaultValue: 'x', variables: [{ token: '{nome}' }], ...state });
    const buttons = html.match(/<button [^>]*>/g);
    assert.equal(buttons.length, 8);
    for (const button of buttons) assert.match(button, /disabled=""/);
  }
});

test('MarkdownEditor shows all seven features by default with Lucide icons for blocks and lists', () => {
  const html = render({ defaultValue: '' });
  assert.deepEqual([...html.matchAll(/data-feature="(\w+)"/g)].map(m => m[1]),
    ['bold', 'italic', 'code', 'codeBlock', 'bulletList', 'orderedList', 'link']);
  for (const [feature, label, icon] of [['codeBlock', 'Code block', 'square-code'], ['bulletList', 'Bullet list', 'list'],
    ['orderedList', 'Numbered list', 'list-ordered']]) {
    const button = html.match(new RegExp(`<button [^>]*data-feature="${feature}"[^>]*>(.*?)</button>`));
    assert.match(button[0], new RegExp(`aria-label="${label}" title="${label}"`));
    assert.match(button[1], new RegExp(`<svg [^>]*class="lucide lucide-${icon}[ a-z-]* icon icon-sm" aria-hidden="true"`));
  }
});

test('MarkdownEditor keeps an inline-only subset and merges partial block labels', () => {
  const inline = render({ defaultValue: '', features: ['bold', 'italic', 'code', 'link'] });
  assert.deepEqual([...inline.matchAll(/data-feature="(\w+)"/g)].map(m => m[1]), ['bold', 'italic', 'code', 'link']);
  assert.doesNotMatch(inline, /<svg/);
  const localized = render({ defaultValue: '', labels: { codeBlock: 'Bloco de código', orderedList: 'Lista numerada' } });
  assert.match(localized, /aria-label="Bloco de código"/);
  assert.match(localized, /aria-label="Lista numerada"/);
  assert.match(localized, /aria-label="Bullet list"/);
  assert.match(localized, /aria-label="Bold"/);
});
