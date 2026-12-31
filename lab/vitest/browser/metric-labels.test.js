// Port of scripts/check-metric-labels-browser.mjs, "Meter long labels at 320/dark/200%". Real layout with the real stylesheet.
import { createElement as h } from 'react';
import { expect, test } from 'vitest';
import { commands, page } from 'vitest/browser';
import { Meter } from '@momoi-labs/kiso-react';
import '@momoi-labs/kiso-react/styles.css';
import { $$, mount } from '../kit.js';

const rows = [
  { key: 'zero', label: 'X'.repeat(200), value: 0 },
  { key: 'missing', label: 'services/production/database/'.repeat(8), value: null },
  { key: 'negative', label: 'Negative measurement '.repeat(12), value: -5 },
  { key: 'over', label: 'Y'.repeat(200), value: 120 },
];

test('Meter keeps long labels and values inside the row at 320px, dark, 200% zoom', async () => {
  await page.viewport(320, 900);
  await commands.emulateMedia({ colorScheme: 'dark' });
  mount(h('main', { className: 'stack' }, h('h1', { className: 't-h3' }, 'Meter'),
    h('div', { className: 'stack' }, rows.map(row => h(Meter, { key: row.key, label: row.label, value: row.value, min: -100 })))), { padding: '--spacing-md' });
  document.documentElement.style.zoom = 2;
  const layout = $$('.meter-label').map(row => {
    const [label, value] = row.children;
    const bounds = row.getBoundingClientRect(), labelBox = label.getBoundingClientRect(), valueBox = value.getBoundingClientRect();
    const range = document.createRange();
    range.selectNodeContents(label);
    const labelRects = [...range.getClientRects()];
    range.selectNodeContents(value);
    const valueRects = [...range.getClientRects()];
    return {
      value: value.textContent, right: valueBox.right,
      contained: [...labelRects, ...valueRects].every(rect => rect.left >= bounds.left - 1 && rect.right <= bounds.right + 1 && rect.top >= bounds.top - 1 && rect.bottom <= bounds.bottom + 1),
      separated: labelBox.right < valueBox.left,
      wrapped: labelRects.length > 1,
    };
  });
  expect(innerWidth).toBe(320);
  expect(matchMedia('(prefers-color-scheme: dark)').matches).toBe(true);
  expect(layout.map(row => row.value), 'Zero, missing, negative, and over-limit values stay visible').toEqual(['0 / 100', 'Not collected', '-5 / 100', '120 / 100']);
  expect(document.documentElement.scrollWidth, 'Labels must not widen the document').toBeLessThanOrEqual(innerWidth);
  for (const row of layout) {
    expect(row.contained, `All label and value text must fit inside the row: ${JSON.stringify(row)}`).toBe(true);
    expect(row.separated, 'Label and value must not overlap').toBe(true);
    expect(Math.abs(row.right - layout[0].right), 'Values must align at the end of each row').toBeLessThanOrEqual(1);
    expect(row.wrapped, 'Long labels must wrap without truncation').toBe(true);
  }
});
