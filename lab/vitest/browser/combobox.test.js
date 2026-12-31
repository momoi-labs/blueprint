// Port of scripts/check-combobox-browser.mjs, "Keyboard only: focus opens, typing filters, arrows move, Enter picks, Escape keeps the text".
import { createElement as h, useState } from 'react';
import { expect, test } from 'vitest';
import { Button, Combobox, FormField } from '@momoi-labs/kiso-react';
import '@momoi-labs/kiso-react/styles.css';
import { attr, count, focused, mount, named, press, role, soon, text, type } from '../kit.js';

const options = [
  ['shared_buffers', 'memory', 'Memory', 'Memory the server uses for shared buffers.'],
  ['work_mem', 'memory', 'Memory', 'Memory for each sort or hash before it spills to disk.'],
  ['maintenance_work_mem', 'memory', 'Memory', 'Memory for VACUUM, CREATE INDEX, and ALTER TABLE.'],
  ['max_connections', 'integer', 'Connections', 'Maximum number of concurrent connections.'],
  ['statement_timeout', 'time', 'Connections', 'End any statement that runs longer than this.'],
  ['wal_level', 'enum', 'Write-ahead log', 'How much information goes into the WAL.'],
  ['checkpoint_timeout', 'time', 'Write-ahead log', 'Maximum time between automatic checkpoints.'],
  ['pool_mode', 'enum', 'PgBouncer', 'When a server connection returns to the pool.'],
].map(([value, note, group, description]) => ({ value, label: value, note, group, description }));

function Setting({ label = 'Setting' }) {
  const [value, setValue] = useState(null);
  const [query, setQuery] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const error = submitted && !value ? `${query} is not a setting of this node. Pick one from the list.` : undefined;
  return h('form', { className: 'stack', noValidate: true, onSubmit: e => { e.preventDefault(); setSubmitted(true); } },
    h(FormField, { label, error, hint: 'Search by name or description.' },
      h(Combobox, { options, value, onValueChange: setValue, query, onQueryChange: setQuery, mono: true, emptyText: q => `No setting matches "${q}".` })),
    h('output', { 'aria-label': `${label} value` }, value ?? 'none'),
    h(Button, { type: 'submit' }, `Check ${label}`));
}

const activeText = () => {
  const id = document.activeElement.getAttribute('aria-activedescendant');
  return id ? document.getElementById(id).querySelector('.combobox-option-label').textContent : null;
};

test('Combobox by keyboard only: focus opens, typing filters, arrows move, Enter picks, Escape keeps the text', async () => {
  document.documentElement.dataset.theme = 'light';
  mount(h('main', { className: 'stack', style: { maxWidth: '30rem' } }, h(Setting)), { padding: '--spacing-lg' });
  await press('Tab');
  const input = named('combobox', 'Setting');
  await soon(() => focused(input)).toBe(true);
  await soon(() => attr(input, 'aria-expanded')).toBe('true');
  expect(attr(input, 'aria-autocomplete')).toBe('list');
  const list = role('listbox');
  await soon(() => attr(input, 'aria-controls')).toBe(attr(list, 'id'));
  const labels = () => [...list.element().querySelectorAll('.combobox-option-label')].map(el => el.textContent);
  expect(count(list.getByRole('option'))).toBe(8);
  expect(list.getByRole('group').elements().map(g => g.getAttribute('aria-labelledby') && document.getElementById(g.getAttribute('aria-labelledby')).textContent))
    .toEqual(['Memory', 'Connections', 'Write-ahead log', 'PgBouncer']);
  await type('timeout');
  await soon(labels).toEqual(['statement_timeout', 'checkpoint_timeout']);
  await type(' ');
  await press('Backspace');
  await press('ArrowDown');
  await soon(activeText).toBe('checkpoint_timeout');
  await press('Home');
  await soon(activeText).toBe('statement_timeout');
  await press('End');
  await soon(activeText).toBe('checkpoint_timeout');
  expect(count(list.getByRole('option', { selected: true }))).toBe(1);
  await press('Enter');
  await soon(() => input.element().value).toBe('checkpoint_timeout');
  await soon(() => attr(input, 'aria-expanded')).toBe('false');
  expect(text(named('status', 'Setting value'))).toBe('checkpoint_timeout');
  await press('ArrowDown');
  await soon(() => count(list.getByRole('option')), 'A picked value reopens on the full list').toBe(8);
  await soon(activeText).toBe('checkpoint_timeout');
  await press('Escape');
  await soon(() => attr(input, 'aria-expanded')).toBe('false');
  expect(input.element().value).toBe('checkpoint_timeout');
  await press('Tab');
  expect(attr(input, 'aria-expanded')).toBe('false');
});
