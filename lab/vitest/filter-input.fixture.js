import { createElement as h, useState } from 'react';
import { Chip, ChipInput, ChipInputBox, ChipInputField, ChipName, ChipValue, FilterInput } from '@momoi-labs/kiso-react';
import '@momoi-labs/kiso/tokens.css';
import '@momoi-labs/kiso/ui.css';
import { $, named } from './kit.js';

const fields = [
  { key: 'status', type: 'text', values: ['active', 'paused', 'failed'] },
  { key: 'region', type: 'text', values: ['eu', 'us', 'ap'] },
  { key: 'lag', type: 'number' },
  { key: 'owner', type: 'text', nullable: true },
];
const wrap = { style: { display: 'block', overflowWrap: 'anywhere' } };
export function Fixture() {
  const [value, setValue] = useState([]);
  const [disabled, setDisabled] = useState(false);
  const [submitted, setSubmitted] = useState(0);
  const [version, setVersion] = useState('latest');
  return h('main', null,
    h('form', { onSubmit: event => { event.preventDefault(); setSubmitted(submitted + 1); } },
      h(FilterInput, { id: 'filters', label: 'Find replicas', value, fields, onValueChange: setValue, disabled }),
      h('button', { type: 'submit' }, 'Search')),
    h('button', { onClick: () => setDisabled(!disabled) }, 'Toggle disabled'),
    h('output', { 'aria-label': 'Filter state', ...wrap }, JSON.stringify(value)),
    h('output', { 'aria-label': 'Submissions', ...wrap }, submitted),
    h(ChipInput, null, h(ChipInputBox, null,
      h(Chip, null, h(ChipName, null, 'node'), h(ChipValue, { value: version, onCommit: setVersion })),
      h(ChipInputField, { 'aria-label': 'Dependencies' }))));
}
export const input = named('combobox', 'Find replicas');
export const root = () => $('[data-slot="filter-input"]');
export const state = () => JSON.parse(named('status', 'Filter state').element().textContent);
export const submissions = () => named('status', 'Submissions').element().textContent;
export const enabledButtons = () => [...root().querySelectorAll('button:enabled')];
