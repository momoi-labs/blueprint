import { createElement as h, StrictMode, useState } from 'react';
import { createRoot, hydrateRoot } from 'react-dom/client';
import { Chart, DashboardGrid, DashboardPanel, Meter } from '../../packages/kiso-react/dist/index.js';
import '../../packages/kiso-react/dist/styles.css';
const q = new URLSearchParams(location.search);
Object.assign(document.documentElement.dataset, { theme: q.get('theme') || 'dark', accent: 'violet' });
const data = Array.from({ length: 60 }, (_, index) => ({ timestamp: 1000 + index * 1000, values: { a: 20 + (index % 10) * 5, b: 10 + (index % 7) * 3 } }));
const series = [{ key: 'a', label: 'User', slot: 1 }, { key: 'b', label: 'System', slot: 2 }];
if (q.get('mode') === 'hydrate') {
  window.hydrationErrors = [];
  window.ssrTableRowsBeforeHydrate = document.querySelectorAll('.chart-values tbody tr').length;
  hydrateRoot(
    document.getElementById('root'),
    h('main', { className: 'page', style: { maxWidth: 'none' } },
      h(Chart, { label: 'CPU (%)', data, series, min: 0, max: 100, layout: 'compact', legend: 'inline' })),
    { onRecoverableError: err => window.hydrationErrors.push(err?.message || String(err)) },
  );
} else {
  const fixedHeight = q.get('fixedHeight') ? Number(q.get('fixedHeight')) : undefined;
  const localStyle = q.get('localStyle');
  const htmlSplit = q.get('htmlSplit') === '1';
  const propSplit = q.get('propSplit') === '1';
  const dynamic = q.get('dynamic') === '1';
  const strict = q.get('strict') === '1';
  const initialSeriesCount = q.get('seriesCount') ? Number(q.get('seriesCount')) : 3;
  const widthBox = q.get('widthBox') === '1';
  if (htmlSplit) document.documentElement.dataset.chartLayout = 'split';
  const baseData = dynamic
    ? Array.from({ length: 60 }, (_, index) => ({ timestamp: 1000 + index * 1000, values: { a: 20 + (index % 10) * 5, b: 10 + (index % 7) * 3, c: 5 + (index % 5) * 2 } }))
    : data;
  const allSeries = dynamic
    ? [{ key: 'a', label: 'User', slot: 1 }, { key: 'b', label: 'System', slot: 2 }, { key: 'c', label: 'Idle', slot: 3 }]
    : series;
  const chart = (label, override = {}) => h(Chart, { label, data: baseData, series: allSeries, min: 0, max: 100, syncId: 'fixture',
    ...(localStyle || htmlSplit ? {} : propSplit ? { layout: 'split', legend: 'inline' } : { layout: 'compact', legend: 'inline' }), ...override });
  function Fixture() {
    const [layout, setLayout] = useState();
    const [chartState, setChartState] = useState({ seriesCount: initialSeriesCount, showHeadline: true });
    window.dashboardLayout = layout;
    window.setChartFixtureState = patch => setChartState(prev => ({ ...prev, ...patch }));
    const cpuOverride = {
      ...(fixedHeight ? { height: fixedHeight } : {}),
      ...(dynamic ? {
        series: allSeries.slice(0, chartState.seriesCount),
        headline: chartState.showHeadline ? 'Peak load: 45% across active cores in window.' : undefined,
      } : {}),
    };
    let cpu = chart('CPU (%)', cpuOverride);
    if (widthBox) cpu = h('div', { id: 'width-box', style: { width: 'var(--probe-w, 100%)' } }, cpu);
    if (localStyle === 'inline') cpu = h('div', { style: { '--chart-line': 'curved', '--chart-layout': 'split' } }, cpu);
    if (localStyle === 'class') cpu = h('div', { className: 'custom-chart-theme' }, cpu);
    return h('main', { className: 'page', style: { maxWidth: 'none' } },
      localStyle === 'class' && h('style', null, '.custom-chart-theme { --chart-line: stepped; --chart-fill: dots; --chart-layout: compact; --chart-legend: inline; }'),
      h('input', { 'aria-label': 'Filter' }),
      h(DashboardGrid, { 'aria-label': 'Metrics', onLayoutChange: setLayout },
        h(DashboardPanel, { id: 'cpu', title: 'CPU (%)', size: 8, min: 4, expandable: true }, cpu),
        h(DashboardPanel, { id: 'memory', title: 'Memory (%)', size: 4, min: 3, expandable: true }, chart('Memory (%)')),
        h(DashboardPanel, { id: 'connections', title: 'Connections', size: 12, newRow: true }, h(Meter, { label: 'Connections', value: 64, max: 100 }))));
  }
  const app = h(Fixture);
  createRoot(document.getElementById('root')).render(strict ? h(StrictMode, null, app) : app);
}
