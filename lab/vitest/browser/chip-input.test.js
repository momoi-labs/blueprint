// Port of scripts/check-chip-input-browser.mjs, "Add option restores focus after confirm and cancel with a controlled parent".
import { createElement as h, useState } from 'react';
import { expect, test } from 'vitest';
import { Chip, ChipInput, ChipInputBox, ChipInputField, ChipName, ChipOption, ChipOptionAdd, ChipRemove, ChipValue } from '@momoi-labs/kiso-react';
import '@momoi-labs/kiso-react/styles.css';
import { click, count, fill, focused, mount, named, pressOn, role, soon, text } from '../kit.js';

function Fixture() {
  const [query, setQuery] = useState('');
  const [dependencies, setDependencies] = useState(['node']);
  const [version, setVersion] = useState('latest');
  const [option, setOption] = useState('linux');
  const [added, setAdded] = useState('');
  const [commits, setCommits] = useState(0);
  const commit = setter => value => { setter(value); setCommits(n => n + 1); };
  return h('main', null,
    h('h1', null, 'Dependencies'),
    h(ChipInput, null,
      h(ChipInputBox, null,
        dependencies.map(name => h(Chip, { key: name },
          h(ChipName, null, name),
          h(ChipValue, { key: `version-${version}`, value: version, onCommit: commit(setVersion), editLabel: 'Edit version' }),
          h(ChipOption, { key: `option-${option}`, name: 'os', value: option, onCommit: commit(value => setOption(value.replace(/^os=/, ''))), editLabel: 'Edit option' }),
          added
            ? h(ChipOption, { name: 'arch', value: added, onCommit: commit(setAdded), editLabel: 'Edit added option' })
            : h(ChipOptionAdd, { label: 'node', onCommit: commit(setAdded), editLabel: 'Add option' }),
          h(ChipRemove, { 'aria-label': `Remove ${name}`, onClick: () => setDependencies(dependencies.filter(item => item !== name)) }))),
        h(ChipInputField, { 'aria-label': 'Dependencies', value: query, onChange: event => setQuery(event.target.value), onRemoveLast: () => setDependencies(dependencies.slice(0, -1)) }))),
    h('button', null, 'Continue'),
    h('output', { 'aria-label': 'Commits' }, commits));
}

test('ChipOptionAdd restores focus after confirm and cancel with a controlled parent', async () => {
  const label = 'Add option';
  for (const action of ['Enter', 'Escape', 'confirm', 'blur']) {
    mount(h(Fixture, { key: action }), { padding: '--spacing-lg' });
    const trigger = named('button', label);
    await click(trigger);
    const editor = named('textbox', label);
    await fill(editor, '22');
    if (action === 'confirm') await click(role('button', { name: /^Confirm/ }));
    else if (action === 'blur') await click(named('button', 'Continue'));
    else await pressOn(editor, action);
    const destination = action === 'blur' ? named('button', 'Continue') : action !== 'Escape' ? named('button', 'Edit added option') : trigger;
    await soon(() => count(destination) === 1 && focused(destination), `${label}/${action}: focus must return to a surviving control`).toBe(true);
    expect(text(named('status', 'Commits'))).toBe(action === 'Escape' ? '0' : '1');
  }
});
