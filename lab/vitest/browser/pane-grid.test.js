// Port of scripts/check-pane-grid-browser.mjs, "Moving a pane into a row keeps every size and wraps the row onto a second line".
import { createElement as h, useState } from 'react';
import { expect, test } from 'vitest';
import { page } from 'vitest/browser';
import { Button, GridPane, PaneGrid } from '@momoi-labs/kiso-react';
import '@momoi-labs/kiso-react/styles.css';
import { $, $$, box, mount, mouse, press, role, soon } from '../kit.js';

const panes = [
  ['url', 'Public URL', 3, 6], ['listener', 'Listener', 2, 4], ['start', 'Start command', 4, 12, true],
  ['packages', 'Packages', 3, 6, true], ['variables', 'Variables', 3, 6], ['health', 'Health', 2, 3, true], ['routes', 'Routes', 2, 3],
];
let layout;
function Fixture() {
  const [state, setState] = useState();
  layout = state;
  return h('main', { className: 'page', style: { maxWidth: 'none' } },
    h(PaneGrid, { title: 'Summary', 'aria-label': 'Summary', onLayoutChange: setState, flow: 'rows' },
      ...panes.map(([id, title, min, size, newRow]) => h(GridPane, { key: id, id, title, min, size, newRow,
        actions: id === 'start' ? h(Button, { size: 'sm', variant: 'ghost' }, 'Copy') : undefined }, h('p', null, `${title} content`)))));
}

const pane = id => $(`[data-pane-id="${id}"]`);
const rows = () => layout?.rows ?? null;
const size = id => parseInt(pane(id).style.getPropertyValue('--s'), 10);
const line = id => parseInt(pane(id).style.getPropertyValue('--r'), 10);
async function dragTo(locator, x, y) {
  const from = box(locator);
  await mouse(['move', from.x + 20, from.y + from.height / 2], ['down'],
    ['move', (from.x + x) / 2, (from.y + y) / 2, { steps: 4 }], ['move', x, y, { steps: 4 }], ['up']);
}

test('PaneGrid keeps every size when a pane moves into a row, and wraps the row onto a second line', async () => {
  await page.viewport(1400, 1000);
  Object.assign(document.documentElement.dataset, { theme: 'dark', cornerStyle: 'pixel', cornerMarks: 'brackets' });
  layout = undefined;
  mount(h(Fixture));
  await soon(() => role('separator', { name: 'Resize Public URL' }).query() !== null).toBe(true);
  const move = name => role('button', { name: `Move ${name}` });
  const variables = box(pane('variables'));
  await dragTo(move('Health'), variables.x + variables.width - 10, variables.y + 40);
  await soon(rows).toEqual([['url', 'listener'], ['start'], ['packages', 'variables', 'health'], ['routes']]);
  expect(['packages', 'variables', 'health'].map(size)).toEqual([6, 6, 3]);
  expect(line('health')).toBe(line('packages') + 1);
  expect($$('[data-pane-id]').map(el => el.dataset.paneId)).toEqual(['url', 'listener', 'start', 'packages', 'variables', 'health', 'routes']);
  // The gap above a row starts a new row; a pane at a row's start rejoins the row above on Enter.
  const packages = box(pane('packages')), start = box(pane('start'));
  await dragTo(move('Routes'), packages.x + 40, (packages.y + start.y + start.height) / 2);
  await soon(rows).toEqual([['url', 'listener'], ['start'], ['routes'], ['packages', 'variables', 'health']]);
  move('Routes').element().focus();
  await press('Enter');
  await soon(rows).toEqual([['url', 'listener'], ['start', 'routes'], ['packages', 'variables', 'health']]);
  await press('ArrowLeft');
  await soon(rows).toEqual([['url', 'listener'], ['routes', 'start'], ['packages', 'variables', 'health']]);
});
