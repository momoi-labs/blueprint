import assert from 'node:assert/strict';
import { createElement as h } from 'react';
import { renderToString } from 'react-dom/server';
import { before, after, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import { Chart } from '../packages/kiso-react/dist/index.js';
const playwright = await import(process.env.PLAYWRIGHT_MODULE || 'playwright');
const rawBrowser = process.env.BROWSER;
const engine = rawBrowser && !rawBrowser.includes('/') && !rawBrowser.includes(' ') ? rawBrowser : 'chromium';
assert(['chromium', 'firefox', 'webkit'].includes(engine), `Unsupported browser: ${engine}`);
const server = await createServer({ root: fileURLToPath(new URL('../', import.meta.url)), configFile: false, logLevel: 'error', server: { host: '127.0.0.1', port: 0 } });
let browser, url;
before(async () => { await server.listen(); url = `http://127.0.0.1:${server.httpServer.address().port}/scripts/fixtures/dashboard-expand.html`; browser = await playwright[engine].launch(); });
after(async () => { await browser?.close(); await server.close(); });
async function open(viewport = { width: 1400, height: 900 }, query = '') {
  const page = await browser.newPage({ viewport });
  page.setDefaultTimeout(5000);
  await page.route('https://fonts.googleapis.com/**', route => route.abort());
  await page.goto(query ? `${url}?${query}` : url);
  await page.locator('[data-pane-id="cpu"] .chart-plot svg.recharts-surface').first().waitFor();
  return page;
}
const dialog = page => page.getByRole('dialog');
// Radix restores focus a task after the dialog leaves the DOM.
const focusReturns = (page, label) => page.waitForFunction(name => document.activeElement?.getAttribute('aria-label') === name, label);
const plotHeight = page => page.locator('.dashboard-panel-dialog .chart-plot').first().evaluate(el => el.offsetHeight);

test('V on a focused pane opens it full viewport; Escape returns focus to the head', async () => {
  const page = await open();
  try {
    await page.getByRole('button', { name: 'Move CPU (%)' }).focus();
    await page.keyboard.press('v');
    await assert.doesNotReject(dialog(page).waitFor());
    assert.equal(await dialog(page).getByRole('heading').textContent(), 'CPU (%)');
    const bounds = await dialog(page).boundingBox();
    assert.ok(bounds.width > 1300 && bounds.height > 800, `dialog fills the viewport: ${JSON.stringify(bounds)}`);
    // The plot takes the room the dialog leaves, well beyond the compact 165px.
    await page.waitForFunction(() => document.querySelector('.dashboard-panel-dialog .chart-plot')?.offsetHeight > 500);
    assert.equal(await page.evaluate(() => document.activeElement?.closest('.chart-plot') !== null), true);
    await page.keyboard.press('Escape');
    await dialog(page).waitFor({ state: 'detached' });
    await focusReturns(page, 'Move CPU (%)');
    assert.equal(await page.evaluate(() => window.dashboardLayout ?? null), null);
  } finally { await page.close(); }
});

test('The Expand button opens the panel and V closes it, returning focus to the button', async () => {
  const page = await open();
  try {
    const expand = page.getByRole('button', { name: 'Expand Memory (%)' });
    assert.equal(await expand.getAttribute('aria-keyshortcuts'), 'v');
    await expand.click();
    await dialog(page).waitFor();
    await page.keyboard.press('v');
    await dialog(page).waitFor({ state: 'detached' });
    await focusReturns(page, 'Expand Memory (%)');
  } finally { await page.close(); }
});

test('V expands the pane under the pointer, and does nothing while typing or on a panel that is not expandable', async () => {
  const page = await open();
  try {
    await page.getByRole('textbox', { name: 'Filter' }).focus();
    await page.keyboard.press('v');
    assert.equal(await dialog(page).count(), 0);
    assert.equal(await page.getByRole('textbox', { name: 'Filter' }).inputValue(), 'v');
    await page.getByRole('textbox', { name: 'Filter' }).blur();
    await page.locator('[data-pane-id="connections"]').hover();
    await page.keyboard.press('v');
    assert.equal(await dialog(page).count(), 0);
    await page.locator('[data-pane-id="memory"] .chart-plot').hover();
    await page.keyboard.press('v');
    await dialog(page).waitFor();
    assert.equal(await dialog(page).getByRole('heading').textContent(), 'Memory (%)');
    await page.keyboard.press('Escape');
    await dialog(page).waitFor({ state: 'detached' });
    await focusReturns(page, 'Move Memory (%)');
  } finally { await page.close(); }
});

test('On a phone the dialog is edge to edge and the plot still grows', async () => {
  const page = await open({ width: 390, height: 844 });
  try {
    await page.getByRole('button', { name: 'Expand CPU (%)' }).click();
    await dialog(page).waitFor();
    assert.deepEqual(Object.values(await dialog(page).boundingBox()).map(Math.round), [0, 0, 390, 844]);
    await page.waitForFunction(() => document.querySelector('.dashboard-panel-dialog .chart-plot')?.offsetHeight > 400);
    assert.ok(await plotHeight(page) > 400);
  } finally { await page.close(); }
});

test('Expanded Chart honors fixed height, container width changes, and immediate exact-values toggle', async () => {
  const page = await open({ width: 1400, height: 900 }, 'fixedHeight=123');
  try {
    await page.getByRole('button', { name: 'Expand CPU (%)' }).click();
    await dialog(page).waitFor();
    await dialog(page).locator('.chart-plot svg.recharts-surface').first().waitFor();
    const dims = await dialog(page).locator('.chart-plot').evaluate(el => ({
      plot: el.offsetHeight,
      svg: Math.round(el.querySelector('svg.recharts-surface').getBoundingClientRect().height),
    }));
    assert.deepEqual(dims, { plot: 123, svg: 123 });
    await dialog(page).locator('.chart-values summary').click();
    assert.equal(await dialog(page).locator('.chart-values tbody tr').count(), 60);
    await page.keyboard.press('Escape');
    await dialog(page).waitFor({ state: 'detached' });
    await page.getByRole('button', { name: 'Expand CPU (%)' }).click();
    await dialog(page).locator('.chart-plot svg.recharts-surface').first().waitFor();
    assert.equal(await plotHeight(page), 123);
  } finally { await page.close(); }

  const widthPage = await open({ width: 1400, height: 900 }, 'widthBox=1');
  try {
    await widthPage.getByRole('button', { name: 'Expand CPU (%)' }).click();
    await dialog(widthPage).locator('.chart-plot svg.recharts-surface').first().waitFor();
    const initialW = await dialog(widthPage).locator('.chart-plot svg.recharts-surface').first().evaluate(el => Math.round(el.getBoundingClientRect().width));
    assert.ok(initialW > 800, `expected wide expanded plot, got ${initialW}`);
    await dialog(widthPage).locator('#width-box').evaluate(el => el.style.setProperty('--probe-w', '330px'));
    await widthPage.waitForFunction(() => document.querySelector('.dashboard-panel-dialog .chart-plot svg.recharts-surface')?.getBoundingClientRect().width <= 335);
    const resized = await dialog(widthPage).locator('.chart-plot').evaluate(el => ({
      plot: el.clientWidth,
      svg: Math.round(el.querySelector('svg.recharts-surface').getBoundingClientRect().width),
    }));
    assert.ok(resized.plot <= 330 && resized.svg <= 330, `expected resized plot <= 330, got ${JSON.stringify(resized)}`);

    // Restore wide width cleanly, close dialog, shrink wrapper while closed, then reopen
    // and verify the very first painted SVG frame matches the 330px wrapper.
    await dialog(widthPage).locator('#width-box').evaluate(el => el.style.removeProperty('--probe-w'));
    await widthPage.waitForFunction(() => document.querySelector('.dashboard-panel-dialog .chart-plot svg.recharts-surface')?.getBoundingClientRect().width > 800);
    await widthPage.keyboard.press('Escape');
    await dialog(widthPage).waitFor({ state: 'detached' });
    await widthPage.evaluate(() => {
      document.documentElement.style.setProperty('--probe-w', '330px');
      window.__frameWidths = [];
      const watch = () => {
        const svg = document.querySelector('.dashboard-panel-dialog .chart-plot svg.recharts-surface');
        if (svg) window.__frameWidths.push(Math.round(svg.getBoundingClientRect().width));
        if (window.__frameWidths.length < 4) requestAnimationFrame(watch);
      };
      requestAnimationFrame(watch);
    });
    await widthPage.getByRole('button', { name: 'Expand CPU (%)' }).click();
    await widthPage.waitForFunction(() => (window.__frameWidths?.length ?? 0) >= 4);
    const frameWidths = await widthPage.evaluate(() => window.__frameWidths);
    assert.ok(frameWidths.every(w => w > 0 && w <= 330), `expected every painted frame > 0 and <= 330px after shrink while closed, got ${JSON.stringify(frameWidths)}`);
  } finally { await widthPage.close(); }
});

test('Expanded Chart supports first-frame pointer pin, immediate exact-values table, and hover readout', async () => {
  const page = await open({ width: 1280, height: 800 });
  try {
    await page.getByRole('button', { name: 'Expand CPU (%)' }).click();
    await dialog(page).locator('.chart-plot svg.recharts-surface').first().waitFor();
    assert.equal(await dialog(page).locator('.chart-values tbody tr').count(), 60);

    const box = await dialog(page).locator('.chart-plot').boundingBox();
    assert.ok(box && box.width > 500 && box.height > 400);
    const hitCheck = await dialog(page).locator('.chart-plot').evaluate(el => {
      const r = el.getBoundingClientRect();
      const target = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
      return {
        pointerEvents: getComputedStyle(el).pointerEvents,
        hitsPlot: Boolean(target && el.contains(target)),
      };
    });
    assert.deepEqual(hitCheck, { pointerEvents: 'auto', hitsPlot: true });

    await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.move(0, 0);
    await dialog(page).locator('.chart-pin-readout').waitFor();
    await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
    await page.mouse.move(0, 0);
    await page.waitForFunction(() => document.querySelectorAll('.dashboard-panel-dialog .chart-pin-readout').length === 0);
    assert.equal(await dialog(page).count(), 1);

    await dialog(page).locator('.chart-values summary').click();
    const tableState = await dialog(page).locator('.chart-values').evaluate(el => ({
      open: el.open,
      rows: el.querySelectorAll('tbody tr').length,
      visibleRowHeight: el.querySelector('tbody tr')?.getBoundingClientRect().height ?? 0,
    }));
    assert.equal(tableState.open, true);
    assert.equal(tableState.rows, 60);
    assert.ok(tableState.visibleRowHeight > 0);

    await page.mouse.move(box.x + box.width * 0.6, box.y + box.height * 0.5);
    await dialog(page).locator('.chart-inspection').waitFor();
  } finally { await page.close(); }
});

test('Expanded split Chart synchronizes all lanes across repeated opens and handles dynamic layout switches', async () => {
  for (const query of ['localStyle=inline', 'htmlSplit=1', 'propSplit=1', 'strict=1&dynamic=1&htmlSplit=1', 'strict=1&dynamic=1&propSplit=1']) {
    const expectedLanes = query.includes('dynamic=1') ? 3 : 2;
    const page = await open({ width: 1200, height: 800 }, query);
    try {
      for (let attempt = 1; attempt <= 3; attempt++) {
        if (attempt === 3) {
          await page.getByRole('button', { name: 'Expand CPU (%)' }).focus();
          await page.keyboard.press('v');
        } else {
          await page.getByRole('button', { name: 'Expand CPU (%)' }).click();
        }
        await dialog(page).locator('.chart-plot svg.recharts-surface').nth(expectedLanes - 1).waitFor();
        await page.waitForFunction(expected => document.querySelectorAll('.dashboard-panel-dialog .recharts-tooltip-cursor').length === expected, expectedLanes);
        const syncState = await dialog(page).evaluate(() => ({
          lanes: document.querySelectorAll('.dashboard-panel-dialog .chart-lane').length,
          cursors: document.querySelectorAll('.dashboard-panel-dialog .recharts-tooltip-cursor').length,
          hasReadout: Boolean(document.querySelector('.dashboard-panel-dialog .chart-inspection')),
        }));
        assert.deepEqual(syncState, { lanes: expectedLanes, cursors: expectedLanes, hasReadout: true }, `${query} split sync on open ${attempt}`);
        await page.keyboard.press('Escape');
        await dialog(page).waitFor({ state: 'detached' });
        await focusReturns(page, 'Expand CPU (%)');
      }
    } finally { await page.close(); }
  }

  const togglePage = await open({ width: 1200, height: 800 }, 'htmlSplit=1');
  try {
    await togglePage.getByRole('button', { name: 'Expand CPU (%)' }).click();
    await dialog(togglePage).locator('.chart-plot svg.recharts-surface').nth(1).waitFor();
    await togglePage.keyboard.press('Escape');
    await dialog(togglePage).waitFor({ state: 'detached' });

    await togglePage.evaluate(() => { document.documentElement.dataset.chartLayout = 'standard'; });
    await togglePage.getByRole('button', { name: 'Expand CPU (%)' }).click();
    await dialog(togglePage).locator('.chart-plot svg.recharts-surface').first().waitFor();
    assert.equal(await dialog(togglePage).locator('.chart-plot').count(), 1);
    const standardH = await plotHeight(togglePage);

    await togglePage.evaluate(() => { document.documentElement.dataset.chartLayout = 'split'; });
    await togglePage.waitForFunction(() => document.querySelectorAll('.dashboard-panel-dialog .chart-plot').length === 2);
    const splitLaneH = await plotHeight(togglePage);
    assert.ok(splitLaneH < standardH, `expected split lane height (${splitLaneH}) < standard height (${standardH})`);

    await togglePage.evaluate(() => { document.documentElement.dataset.chartLayout = 'standard'; });
    await togglePage.waitForFunction(() => document.querySelectorAll('.dashboard-panel-dialog .chart-plot').length === 1);
    await togglePage.waitForFunction(prev => document.querySelector('.dashboard-panel-dialog .chart-plot')?.offsetHeight > prev, splitLaneH);
  } finally { await togglePage.close(); }
});

test('Expanded split Chart preserves focus and ArrowRight across 2 -> 1 -> 2 series updates and aligns hover cursors on resize', async () => {
  // Part A: StrictMode split chart dropping 2 -> 1 -> 2 while open keeps focus and ArrowRight navigation intact.
  const page = await open({ width: 1200, height: 800 }, 'strict=1&dynamic=1&htmlSplit=1&seriesCount=2');
  try {
    await page.getByRole('button', { name: 'Expand CPU (%)' }).click();
    await dialog(page).locator('.chart-plot svg.recharts-surface').nth(1).waitFor();
    await page.waitForFunction(() => document.querySelectorAll('.dashboard-panel-dialog .recharts-tooltip-cursor').length === 2);
    assert.equal(await page.evaluate(() => document.activeElement?.closest('.chart-plot') !== null), true);

    await page.evaluate(() => window.setChartFixtureState({ seriesCount: 1 }));
    await page.waitForFunction(() => document.querySelectorAll('.dashboard-panel-dialog .chart-lane').length === 1);
    assert.equal(await page.evaluate(() => document.activeElement?.closest('.chart-plot') !== null), true, 'surviving plot keeps focus after 2 -> 1 drop');
    const t1 = await dialog(page).locator('.chart-inspection strong').textContent();
    await page.keyboard.press('ArrowRight');
    await page.waitForFunction(prev => {
      const text = document.querySelector('.dashboard-panel-dialog .chart-inspection strong')?.textContent;
      return Boolean(text && text !== prev);
    }, t1);
    const t2 = await dialog(page).locator('.chart-inspection strong').textContent();

    await page.evaluate(() => window.setChartFixtureState({ seriesCount: 2 }));
    await dialog(page).locator('.chart-plot svg.recharts-surface').nth(1).waitFor();
    await page.waitForFunction(() => document.querySelectorAll('.dashboard-panel-dialog .recharts-tooltip-cursor').length === 2);
    assert.equal(await page.evaluate(() => document.activeElement?.closest('.chart-plot') !== null), true, 'primary plot keeps focus after 1 -> 2 restore');
    const xsRestore = await dialog(page).locator('.recharts-tooltip-cursor').evaluateAll(els => els.map(el => el.getBoundingClientRect().left));
    assert.equal(xsRestore.length, 2);
    assert.ok(Math.max(...xsRestore) - Math.min(...xsRestore) <= 1, `expected aligned cursors after 1 -> 2 restore, got ${JSON.stringify(xsRestore)}`);

    await page.keyboard.press('ArrowRight');
    await page.waitForFunction(prev => {
      const text = document.querySelector('.dashboard-panel-dialog .chart-inspection strong')?.textContent;
      return Boolean(text && text !== prev);
    }, t2);
    const xsStep = await dialog(page).locator('.recharts-tooltip-cursor').evaluateAll(els => els.map(el => el.getBoundingClientRect().left));
    assert.equal(xsStep.length, 2);
    assert.ok(Math.max(...xsStep) - Math.min(...xsStep) <= 1, `expected aligned cursors after ArrowRight, got ${JSON.stringify(xsStep)}`);
  } finally { await page.close(); }

  // Part B: Viewport resize while pointer hovers lane 0 keeps all 3 lane cursors aligned.
  const resizePage = await open({ width: 1200, height: 800 }, 'dynamic=1&htmlSplit=1');
  try {
    await resizePage.getByRole('button', { name: 'Expand CPU (%)' }).click();
    await dialog(resizePage).locator('.chart-plot svg.recharts-surface').nth(2).waitFor();
    await resizePage.waitForFunction(() => document.querySelectorAll('.dashboard-panel-dialog .recharts-tooltip-cursor').length === 3);
    const lane0Box = await dialog(resizePage).locator('.chart-plot').first().boundingBox();
    assert.ok(lane0Box);
    await resizePage.mouse.move(lane0Box.x + lane0Box.width * 0.45, lane0Box.y + lane0Box.height * 0.5);
    await resizePage.waitForFunction(() => document.querySelectorAll('.dashboard-panel-dialog .recharts-tooltip-cursor').length === 3);

    await resizePage.setViewportSize({ width: 900, height: 800 });
    await resizePage.waitForFunction(() => {
      const svg = document.querySelector('.dashboard-panel-dialog .chart-plot svg.recharts-surface');
      return Boolean(svg && svg.getBoundingClientRect().width <= 860);
    });
    await resizePage.waitForTimeout(120);
    const xsResize = await dialog(resizePage).locator('.recharts-tooltip-cursor').evaluateAll(els => els.map(el => el.getBoundingClientRect().left));
    assert.equal(xsResize.length, 3, `expected 3 cursors after hover+resize, got ${JSON.stringify(xsResize)}`);
    assert.ok(Math.max(...xsResize) - Math.min(...xsResize) <= 1, `expected aligned cursors after hover+resize, got ${JSON.stringify(xsResize)}`);
  } finally { await resizePage.close(); }
});

test('Expanded Chart re-measures before paint when series count or headline changes while closed', async () => {
  // Part A: Split chart drops from 3 series to 2 while closed — exact-values summary top must not jump across first frames.
  const splitPage = await open({ width: 1200, height: 800 }, 'dynamic=1&htmlSplit=1');
  try {
    await splitPage.getByRole('button', { name: 'Expand CPU (%)' }).click();
    await dialog(splitPage).locator('.chart-plot svg.recharts-surface').nth(2).waitFor();
    await splitPage.keyboard.press('Escape');
    await dialog(splitPage).waitFor({ state: 'detached' });

    await splitPage.evaluate(() => {
      window.setChartFixtureState({ seriesCount: 2 });
      window.__summaryTops = [];
      const watch = () => {
        const dlg = document.querySelector('.dashboard-panel-dialog');
        const svgs = dlg?.querySelectorAll('.chart-plot svg.recharts-surface').length ?? 0;
        const summary = dlg?.querySelector('.chart-values summary');
        if (svgs === 2 && summary) window.__summaryTops.push(Math.round(summary.getBoundingClientRect().top));
        if (window.__summaryTops.length < 4) requestAnimationFrame(watch);
      };
      requestAnimationFrame(watch);
    });
    await splitPage.getByRole('button', { name: 'Expand CPU (%)' }).click();
    await splitPage.waitForFunction(() => (window.__summaryTops?.length ?? 0) >= 4);
    const tops = await splitPage.evaluate(() => window.__summaryTops);
    assert.ok(Math.max(...tops) - Math.min(...tops) <= 2, `expected stable summary top after series removal, got ${JSON.stringify(tops)}`);
  } finally { await splitPage.close(); }

  // Part B: Standard chart removes headline while closed — first painted SVG must already include the freed height.
  const headlinePage = await open({ width: 1200, height: 800 }, 'dynamic=1');
  try {
    await headlinePage.getByRole('button', { name: 'Expand CPU (%)' }).click();
    await dialog(headlinePage).locator('.chart-plot svg.recharts-surface').first().waitFor();
    const withHeadlineH = await dialog(headlinePage).locator('.chart-plot svg.recharts-surface').first().evaluate(el => Math.round(el.getBoundingClientRect().height));
    await headlinePage.keyboard.press('Escape');
    await dialog(headlinePage).waitFor({ state: 'detached' });

    await headlinePage.evaluate(() => {
      window.setChartFixtureState({ showHeadline: false });
      window.__svgHeights = [];
      const watch = () => {
        const svg = document.querySelector('.dashboard-panel-dialog .chart-plot svg.recharts-surface');
        if (svg) window.__svgHeights.push(Math.round(svg.getBoundingClientRect().height));
        if (window.__svgHeights.length < 4) requestAnimationFrame(watch);
      };
      requestAnimationFrame(watch);
    });
    await headlinePage.getByRole('button', { name: 'Expand CPU (%)' }).click();
    await headlinePage.waitForFunction(() => (window.__svgHeights?.length ?? 0) >= 4);
    const heights = await headlinePage.evaluate(() => window.__svgHeights);
    assert.ok(heights[0] > withHeadlineH + 15, `expected taller frame-1 SVG after headline removal (${heights[0]} vs ${withHeadlineH}): ${JSON.stringify(heights)}`);
    assert.ok(Math.max(...heights) - Math.min(...heights) <= 2, `expected stable SVG heights across early frames after headline removal, got ${JSON.stringify(heights)}`);
  } finally { await headlinePage.close(); }
});

test('Expanded Chart preserves local CSS overrides without data-chart-* attributes', async () => {
  for (const [mode, expected] of [
    ['inline', { line: 'curved', layout: 'split', lanes: 2 }],
    ['class', { line: 'stepped', fill: 'dots', layout: 'compact', legend: 'inline', lanes: 1 }],
  ]) {
    const page = await open({ width: 1200, height: 800 }, `localStyle=${mode}`);
    try {
      const readChart = scope => scope.locator('[data-slot="chart"]').evaluate(el => ({
        line: el.dataset.line,
        fill: el.dataset.fill,
        layout: el.dataset.layout,
        legend: el.dataset.legend,
        lanes: el.querySelectorAll('.chart-plot').length,
      }));
      const collapsed = await readChart(page.locator('[data-pane-id="cpu"]'));
      await page.getByRole('button', { name: 'Expand CPU (%)' }).click();
      await dialog(page).locator('.chart-plot svg.recharts-surface').first().waitFor();
      const expanded = await readChart(dialog(page));
      for (const [k, v] of Object.entries(expected)) {
        assert.equal(collapsed[k], v, `${mode} collapsed ${k}`);
        assert.equal(expanded[k], v, `${mode} expanded ${k}`);
      }
    } finally { await page.close(); }
  }
});

test('Chart SSR exact values hydrate cleanly with zero recoverable errors', async () => {
  const data = Array.from({ length: 60 }, (_, index) => ({ timestamp: 1000 + index * 1000, values: { a: 20 + (index % 10) * 5, b: 10 + (index % 7) * 3 } }));
  const series = [{ key: 'a', label: 'User', slot: 1 }, { key: 'b', label: 'System', slot: 2 }];
  const ssrHtml = renderToString(h('main', { className: 'page', style: { maxWidth: 'none' } },
    h(Chart, { label: 'CPU (%)', data, series, min: 0, max: 100, layout: 'compact', legend: 'inline' })));
  const page = await browser.newPage({ viewport: { width: 1200, height: 800 } });
  const errors = [];
  page.setDefaultTimeout(5000);
  page.on('pageerror', err => errors.push(err.message));
  page.on('console', msg => {
    if (msg.type() === 'error' && !msg.location()?.url?.includes('/@vite/client') && !msg.text().includes('WebSocket connection') && !msg.text().includes('[vite] failed to connect')) {
      errors.push(msg.text());
    }
  });
  try {
    await page.route('https://fonts.googleapis.com/**', route => route.abort());
    await page.route('**/dashboard-expand.html*', async route => {
      const response = await route.fetch();
      const body = await response.text();
      await route.fulfill({
        response,
        body: body.replace('<div id="root"></div>', `<div id="root">${ssrHtml}</div>`),
      });
    });
    await page.goto(`${url}?mode=hydrate`);
    await page.locator('.chart-plot svg.recharts-surface').first().waitFor();
    const state = await page.evaluate(() => ({
      hydrationErrors: window.hydrationErrors,
      beforeRows: window.ssrTableRowsBeforeHydrate,
      afterRows: document.querySelectorAll('.chart-values tbody tr').length,
    }));
    assert.deepEqual(errors, []);
    assert.deepEqual(state, { hydrationErrors: [], beforeRows: 60, afterRows: 60 });
  } finally { await page.close(); }
});
