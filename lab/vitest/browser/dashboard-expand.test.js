// Port of scripts/check-dashboard-expand-browser.mjs, "Expanded Chart supports first-frame pointer pin, immediate exact-values table, and hover readout".
import { createElement as h } from 'react';
import { expect, test } from 'vitest';
import { page } from 'vitest/browser';
import { Chart, DashboardGrid, DashboardPanel, Meter } from '@momoi-labs/kiso-react';
import '@momoi-labs/kiso-react/styles.css';
import { $, $$, box, click, count, frames, mount, mouse, role, soon } from '../kit.js';

const data = Array.from({ length: 60 }, (_, index) => ({ timestamp: 1000 + index * 1000, values: { a: 20 + (index % 10) * 5, b: 10 + (index % 7) * 3 } }));
const series = [{ key: 'a', label: 'User', slot: 1 }, { key: 'b', label: 'System', slot: 2 }];
const chart = label => h(Chart, { label, data, series, min: 0, max: 100, syncId: 'fixture', layout: 'compact', legend: 'inline' });

test('Expanded Chart supports first-frame pointer pin, immediate exact-values table, and hover readout', async () => {
  await page.viewport(1280, 800);
  Object.assign(document.documentElement.dataset, { theme: 'dark', accent: 'violet' });
  mount(h('main', { className: 'page', style: { maxWidth: 'none' } },
    h('input', { 'aria-label': 'Filter' }), h('button', { type: 'button' }, 'Outside'),
    h(DashboardGrid, { 'aria-label': 'Metrics' },
      h(DashboardPanel, { id: 'cpu', title: 'CPU (%)', size: 8, min: 4, expandable: true }, chart('CPU (%)')),
      h(DashboardPanel, { id: 'memory', title: 'Memory (%)', size: 4, min: 3, expandable: true }, chart('Memory (%)')),
      h(DashboardPanel, { id: 'connections', title: 'Connections', size: 12, newRow: true }, h(Meter, { label: 'Connections', value: 64, max: 100 })))));
  await soon(() => $('[data-pane-id="cpu"] .chart-plot svg.recharts-surface') !== null).toBe(true);

  await click(role('button', { name: 'Expand CPU (%)' }));
  const dialog = role('dialog');
  const inDialog = selector => dialog.query()?.querySelector(selector) ?? null;
  await soon(() => inDialog('.chart-plot svg.recharts-surface') !== null).toBe(true);
  await soon(() => inDialog('.chart-plot .recharts-curve') !== null).toBe(true);
  expect(dialog.element().querySelectorAll('.chart-values tbody tr').length).toBe(60);

  const plot = inDialog('.chart-plot'), at = box(plot);
  expect(at.width).toBeGreaterThan(500);
  expect(at.height).toBeGreaterThan(400);
  const x = at.x + at.width / 2, y = at.y + at.height / 2;
  expect(getComputedStyle(plot).pointerEvents).toBe('auto');
  expect(plot.contains(document.elementFromPoint(x, y))).toBe(true);

  await mouse(['click', x, y]);
  await frames();
  await mouse(['move', 0, 0]);
  await soon(() => inDialog('.chart-pin-readout') !== null).toBe(true);
  await mouse(['click', x, y]);
  await frames();
  await mouse(['move', 0, 0]);
  await soon(() => $$('.dashboard-panel-dialog .chart-pin-readout').length).toBe(0);
  expect(count(dialog)).toBe(1);

  await click(page.elementLocator(inDialog('.chart-values summary')));
  const values = inDialog('.chart-values');
  expect(values.open).toBe(true);
  expect(values.querySelectorAll('tbody tr').length).toBe(60);
  expect(values.querySelector('tbody tr').getBoundingClientRect().height).toBeGreaterThan(0);

  await mouse(['move', at.x + at.width * 0.6, at.y + at.height * 0.5]);
  await soon(() => inDialog('.chart-inspection') !== null).toBe(true);
});
