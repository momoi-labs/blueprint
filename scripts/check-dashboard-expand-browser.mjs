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
  await page.locator('[data-pane-id="cpu"] .chart-plot svg.recharts-surface, [data-panel-ready]').first().waitFor();
  await page.waitForFunction(() => document.styleSheets.length > 0 && (!document.querySelector('.grid-pane-head') || getComputedStyle(document.querySelector('.grid-pane-head')).display === 'flex'));
  return page;
}
const dialog = page => page.getByRole('dialog');
// Radix restores focus a task after the dialog leaves the DOM.
const focusReturns = (page, label) => page.waitForFunction(name => document.activeElement?.getAttribute('aria-label') === name, label);
const settled = page => page.evaluate(() => Promise.all(
  document.getAnimations()
    .filter(a => a.timeline instanceof DocumentTimeline && a.effect?.getComputedTiming().iterations !== Infinity)
    .map(a => a.finished.catch(() => {})),
));
const exited = page => page.waitForFunction(() => !document.querySelector(':is([role="dialog"], [role="alertdialog"])[data-state="closed"]'));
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
    await dialog(page).locator('.chart-plot .recharts-curve').first().waitFor();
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
    await page.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))));
    await page.mouse.move(0, 0);
    await dialog(page).locator('.chart-pin-readout').waitFor();
    await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
    await page.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))));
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
    await page.waitForFunction(() => {
      const svgs = Array.from(document.querySelectorAll('.dashboard-panel-dialog .chart-plot svg.recharts-surface'));
      if (svgs.length !== 2) return false;
      const hs = svgs.map(el => el.getBoundingClientRect().height);
      const xs = Array.from(document.querySelectorAll('.dashboard-panel-dialog .recharts-tooltip-cursor')).map(el => el.getBoundingClientRect().left);
      return hs[0] > 0 && Math.abs(hs[0] - hs[1]) <= 1 && xs.length === 2 && Math.max(...xs) - Math.min(...xs) <= 1;
    });
    assert.equal(await page.evaluate(() => document.activeElement?.closest('.chart-plot') !== null), true, 'primary plot keeps focus after 1 -> 2 restore');
    const xsRestore = await dialog(page).locator('.recharts-tooltip-cursor').evaluateAll(els => els.map(el => el.getBoundingClientRect().left));
    assert.equal(xsRestore.length, 2);
    assert.ok(Math.max(...xsRestore) - Math.min(...xsRestore) <= 1, `expected aligned cursors after 1 -> 2 restore, got ${JSON.stringify(xsRestore)}`);

    await page.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))));
    await page.keyboard.press('ArrowRight');
    await page.waitForFunction(prev => {
      const text = document.querySelector('.dashboard-panel-dialog .chart-inspection strong')?.textContent;
      return Boolean(text && text !== prev);
    }, t2);
    await page.waitForFunction(() => {
      const xs = Array.from(document.querySelectorAll('.dashboard-panel-dialog .recharts-tooltip-cursor')).map(el => el.getBoundingClientRect().left);
      return xs.length === 2 && Math.max(...xs) - Math.min(...xs) <= 1;
    });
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

test('Expanded DashboardPanel blocks background scroll and avoids scrollbar layout shift', async () => {
  const page = await open({ width: 1200, height: 800 }, 'tall=1');
  try {
    await page.evaluate(() => window.scrollTo(0, 400));
    await page.waitForFunction(() => window.scrollY === 400);
    const beforeClientWidth = await page.evaluate(() => document.documentElement.clientWidth);

    await page.getByRole('button', { name: 'Expand CPU (%)' }).click();
    await dialog(page).locator('.chart-plot svg.recharts-surface').first().waitFor();
    const openState = await page.evaluate(() => ({
      scrollY: window.scrollY,
      clientWidth: document.documentElement.clientWidth,
    }));
    assert.deepEqual(openState, { scrollY: 400, clientWidth: beforeClientWidth });

    await dialog(page).locator('.chart-plot [tabindex="0"]').first().focus();
    for (const key of ['Control+End', 'Control+Home', 'PageDown', 'PageUp', 'Space']) {
      await page.keyboard.press(key);
      assert.equal(await page.evaluate(() => window.scrollY), 400, `plot key ${key} scrolled page`);
    }

    await dialog(page).getByRole('link', { name: 'Jump top' }).focus();
    await page.keyboard.press('Space');
    assert.equal(await page.evaluate(() => window.scrollY), 400, 'Space on link scrolled page');

    await dialog(page).getByRole('button', { name: 'Open inner' }).click();
    const inner = page.getByRole('dialog', { name: 'Inner' });
    await inner.waitFor();

    const innerInput = inner.getByLabel('Inner text');
    await innerInput.focus();
    for (const key of ['PageDown', 'PageUp', 'Control+End']) {
      await page.keyboard.press(key);
      assert.equal(await page.evaluate(() => window.scrollY), 400, `inner input ${key} scrolled page`);
    }
    await page.keyboard.type(' world');
    assert.equal(await innerInput.inputValue(), 'hello world');

    for (const [label, key] of [['Inner notes', 'PageDown'], ['Native pick', 'PageDown']]) {
      await inner.getByLabel(label).focus();
      await page.keyboard.press(key);
      assert.equal(await page.evaluate(() => window.scrollY), 400, `${label} ${key} scrolled page`);
    }

    const innerScroller = inner.locator('[data-inner-scroller]');
    await innerScroller.focus();
    await page.keyboard.press('PageDown');
    await page.keyboard.press('End');
    await page.keyboard.press('PageDown');
    const innerTop = await innerScroller.evaluate(el => el.scrollTop);
    assert.ok(innerTop > 0, `expected inner scroller to move, got ${innerTop}`);
    assert.equal(await page.evaluate(() => window.scrollY), 400, 'inner scroller boundary scrolled page');

    await page.keyboard.press('Escape');
    await inner.waitFor({ state: 'detached' });
    await exited(page);
    assert.equal(await dialog(page).count(), 1);

    await page.keyboard.press('Escape');
    await dialog(page).waitFor({ state: 'detached' });
    assert.equal(await page.evaluate(() => window.scrollY), 400);

    await page.getByRole('textbox', { name: 'Filter' }).focus();
    await page.keyboard.press('Tab');
    await page.keyboard.press('PageDown');
    await page.waitForFunction(() => window.scrollY > 400);
  } finally { await page.close(); }
});

test('Expanded DashboardPanel preserves stacked scrims, hover-V focus trap, shared aria-hidden, ref cleanup, and RTL wheel', async () => {
  // Stacked modal Dialog + DashboardPanel + #portal-root child Dialog accessibility & aria-hidden restore + scrim click
  const stackedPage = await open({ width: 1200, height: 800 }, 'stacked=1');
  try {
    await stackedPage.getByRole('button', { name: 'Open parent' }).click();
    await stackedPage.getByRole('dialog', { name: 'Parent' }).waitFor();
    await stackedPage.getByRole('button', { name: 'Expand CPU (%)' }).click();
    await stackedPage.getByRole('dialog', { name: 'CPU (%)' }).waitFor();
    assert.equal(await stackedPage.locator('#portal-root').getAttribute('aria-hidden'), 'true');
    await stackedPage.getByRole('dialog', { name: 'CPU (%)' }).getByRole('button', { name: 'Open portaled dialog' }).click();
    const stackedChild = stackedPage.getByRole('dialog', { name: 'Portaled' });
    await stackedChild.waitFor();
    assert.equal(await stackedChild.isVisible(), true);
    assert.equal(await stackedPage.locator('#portal-root').getAttribute('aria-hidden'), null);
    await stackedPage.keyboard.press('Escape');
    await stackedChild.waitFor({ state: 'detached' });
    await exited(stackedPage);
    assert.equal(await stackedPage.locator('#portal-root').getAttribute('aria-hidden'), 'true');
    const stackedBody = stackedPage.locator('.dashboard-panel-dialog-body');
    await stackedBody.hover();
    await stackedPage.mouse.wheel(0, 300);
    await stackedPage.waitForFunction(() => (document.querySelector('.dashboard-panel-dialog-body')?.scrollTop ?? 0) > 100);
    await stackedPage.evaluate(() => new Promise(r => setTimeout(r, 20)));
    await stackedPage.mouse.click(4, 4);
    await stackedPage.getByRole('dialog', { name: 'CPU (%)' }).waitFor({ state: 'detached' });
    await exited(stackedPage);
    assert.equal(await stackedPage.getByRole('dialog', { name: 'Parent' }).count(), 1);
    assert.equal(await stackedPage.locator('#portal-root').getAttribute('aria-hidden'), 'true');
    await focusReturns(stackedPage, 'Expand CPU (%)');
    await stackedPage.evaluate(() => new Promise(r => setTimeout(r, 20)));
    await stackedPage.mouse.click(4, 4);
    await stackedPage.getByRole('dialog', { name: 'Parent' }).waitFor({ state: 'detached' });
    assert.equal(await stackedPage.locator('#portal-root').getAttribute('aria-hidden'), null);
  } finally { await stackedPage.close(); }

  // Hover pane + V when unrelated outside button has focus
  const focusPage = await open({ width: 1200, height: 800 });
  try {
    await focusPage.getByRole('button', { name: 'Outside' }).focus();
    await focusPage.locator('[data-pane-id="cpu"] .chart-plot').hover();
    await focusPage.keyboard.press('v');
    await dialog(focusPage).waitFor();
    const immediateInside = await focusPage.evaluate(() => Boolean(document.activeElement?.closest('.dashboard-panel-dialog')));
    assert.equal(immediateInside, true);
    await focusPage.keyboard.press('Tab');
    assert.equal(await focusPage.evaluate(() => Boolean(document.activeElement?.closest('.dashboard-panel-dialog'))), true);
    await focusPage.keyboard.press('Escape');
    await dialog(focusPage).waitFor({ state: 'detached' });
    await focusReturns(focusPage, 'Move CPU (%)');
  } finally { await focusPage.close(); }

  // Shared aria-hidden reference counting when unmounting panel under another modal
  const ariaPage = await open({ width: 1200, height: 800 }, 'aria=1');
  try {
    await ariaPage.getByRole('button', { name: 'Expand CPU (%)' }).click();
    await ariaPage.getByRole('dialog', { name: 'CPU (%)' }).waitFor();
    await ariaPage.locator('button').filter({ hasText: 'Open second' }).evaluate(el => el.click());
    await ariaPage.getByRole('dialog', { name: 'Second' }).waitFor();
    await ariaPage.locator('button').filter({ hasText: 'Unmount panel' }).evaluate(el => el.click());
    await ariaPage.getByRole('dialog', { name: 'CPU (%)' }).waitFor({ state: 'detached' });
    assert.equal(await ariaPage.locator('#root').getAttribute('aria-hidden'), 'true');
    await ariaPage.keyboard.press('Escape');
    await ariaPage.getByRole('dialog', { name: 'Second' }).waitFor({ state: 'detached' });
    assert.equal(await ariaPage.locator('#root').getAttribute('aria-hidden'), null);
  } finally { await ariaPage.close(); }

  // React 19 callback ref cleanup
  const refPage = await open({ width: 1200, height: 800 }, 'refs=1');
  try {
    await refPage.getByRole('button', { name: 'Unmount panel' }).click();
    await refPage.locator('[data-pane-id="cpu"]').waitFor({ state: 'detached' });
    assert.deepEqual(await refPage.evaluate(() => window.panelRefEvents), { mounts: 1, cleanups: 1 });
  } finally { await refPage.close(); }

  // RTL horizontal wheel scrolling inside expanded panel
  const rtlPage = await open({ width: 1200, height: 800 }, 'rtl=1');
  try {
    await rtlPage.getByRole('button', { name: 'Expand CPU (%)' }).click();
    await dialog(rtlPage).locator('.chart-plot svg.recharts-surface').first().waitFor();
    const scroller = dialog(rtlPage).locator('[data-scroller]');
    await scroller.hover();
    await rtlPage.mouse.wheel(-200, 0);
    await rtlPage.waitForFunction(() => document.querySelector('.dashboard-panel-dialog [data-scroller]')?.scrollLeft < 0);
    await rtlPage.mouse.wheel(100, 0);
    await rtlPage.waitForFunction(() => {
      const left = document.querySelector('.dashboard-panel-dialog [data-scroller]')?.scrollLeft ?? 0;
      return left < 0 && Math.abs(left + 100) <= 2;
    });
    assert.equal(await rtlPage.evaluate(() => window.scrollX), 0);
  } finally { await rtlPage.close(); }
});

test('Expanded DashboardPanel locks classic scrollbars, handles native inputs/contenteditable/wheel/touch, immediate Escape, high-z outside clicks, and wrapped charts', async () => {
  // 1. Wrapped Chart with sibling fits without overflow, and non-expandable panel without actions omits actions slot
  const wrappedPage = await open({ width: 1200, height: 800 }, 'wrapped=1');
  try {
    assert.equal(await wrappedPage.locator('[data-pane-id="connections"] [data-slot="grid-pane-actions"]').count(), 0);
    await wrappedPage.getByRole('button', { name: 'Expand CPU (%)' }).click();
    await dialog(wrappedPage).locator('.chart-plot svg.recharts-surface').first().waitFor();
    const fit = await wrappedPage.evaluate(() => {
      const body = document.querySelector('.dashboard-panel-dialog-body');
      const sibling = document.querySelector('.dashboard-panel-dialog-body [data-sibling]');
      const br = body.getBoundingClientRect();
      const sr = sibling.getBoundingClientRect();
      return { overflowY: body.scrollHeight > body.clientHeight + 1, siblingVisible: sr.bottom <= br.bottom + 1 };
    });
    assert.deepEqual(fit, { overflowY: false, siblingVisible: true });
    await wrappedPage.keyboard.press('Escape');
    await dialog(wrappedPage).waitFor({ state: 'detached' });
  } finally { await wrappedPage.close(); }

  // 2. Single-press Escape closes expanded Chart even when a sample is pinned
  const pinPage = await open({ width: 1200, height: 800 });
  try {
    await pinPage.getByRole('button', { name: 'Expand CPU (%)' }).click();
    await dialog(pinPage).locator('.chart-plot svg.recharts-surface').first().waitFor();
    await dialog(pinPage).locator('.chart-inspection').waitFor();
    await pinPage.evaluate(() => new Promise(r => requestAnimationFrame(r)));
    const plotBox = await dialog(pinPage).locator('.chart-plot').boundingBox();
    await pinPage.mouse.click(plotBox.x + plotBox.width / 2, plotBox.y + plotBox.height / 2);
    await pinPage.evaluate(() => new Promise(r => requestAnimationFrame(r)));
    await pinPage.mouse.move(0, 0);
    await dialog(pinPage).locator('.chart-pin-readout').waitFor();
    await pinPage.keyboard.press('Escape');
    await dialog(pinPage).waitFor({ state: 'detached' });
  } finally { await pinPage.close(); }

  // 3. Controls in non-overflowing & overflowing dialogs, high-z outside clicks/links, wheel cancel/Text-node/deltaMode, and frame-0 nested Escape
  const page = await open({ width: 1200, height: 800 }, 'tall=1&controls=1');
  let openedPages = 0;
  const onPopupPage = p => { openedPages++; p.close().catch(() => {}); };
  page.context().on('page', onPopupPage);
  try {
    await page.evaluate(() => window.scrollTo(0, 400));
    await page.waitForFunction(() => window.scrollY === 400);

    // Non-overflowing panel (Memory): checkboxes, radios, button inputs, range paging, non-overflowing contenteditable
    await page.getByRole('button', { name: 'Expand Memory (%)' }).click();
    await dialog(page).locator('[data-controls="Compact"]').waitFor();

    // Edge editables: visibility:hidden wrapper w/ visible child, empty inline span, collapsible whitespace, inline SVG, contenteditable=false input
    const visEditable = dialog(page).getByLabel('Compact visibility editable');
    await visEditable.focus();
    await visEditable.evaluate(el => {
      const s = window.getSelection(), r = document.createRange();
      r.setStart(el.firstChild.firstChild, 0);
      r.collapse(true);
      s.removeAllRanges();
      s.addRange(r);
    });
    await page.keyboard.press('PageDown');
    await page.keyboard.type('X');
    assert.deepEqual(
      await visEditable.evaluate(el => ({ first: el.children[0].textContent, second: el.children[1].textContent })),
      { first: 'First row.', second: 'Visible last row.X' },
    );

    const emptyInlineEditable = dialog(page).getByLabel('Compact empty inline editable');
    await emptyInlineEditable.focus();
    await emptyInlineEditable.evaluate(el => {
      const s = window.getSelection(), r = document.createRange();
      r.setStart(el.firstChild, 0);
      r.collapse(true);
      s.removeAllRanges();
      s.addRange(r);
    });
    await page.keyboard.press('PageDown');
    await page.keyboard.type('X');
    assert.equal(await emptyInlineEditable.evaluate(el => el.innerHTML), 'Visible textX<span></span>');

    const wsEditable = dialog(page).getByLabel('Compact ws editable');
    await wsEditable.focus();
    await wsEditable.evaluate(el => {
      const s = window.getSelection(), r = document.createRange();
      r.setStart(el.children[0].firstChild, 0);
      r.collapse(true);
      s.removeAllRanges();
      s.addRange(r);
    });
    await page.keyboard.press('PageDown');
    await page.keyboard.type('Z');
    assert.deepEqual(
      await wsEditable.evaluate(el => [el.children[0].textContent, el.children[1].textContent]),
      ['Alpha', 'BetaZ'],
    );
    await wsEditable.evaluate(el => {
      const s = window.getSelection(), r = document.createRange();
      const t = el.children[1].firstChild;
      r.setStart(t, t.textContent.length);
      r.collapse(true);
      s.removeAllRanges();
      s.addRange(r);
    });
    await page.keyboard.press('PageUp');
    await page.keyboard.type('Z');
    assert.deepEqual(
      await wsEditable.evaluate(el => [el.children[0].textContent, el.children[1].textContent]),
      ['ZAlpha', 'BetaZ'],
    );

    const svgEditable = dialog(page).getByLabel('Compact svg editable');
    await svgEditable.focus();
    await svgEditable.evaluate(el => {
      const s = window.getSelection(), r = document.createRange();
      r.setStart(el.firstChild, 0);
      r.collapse(true);
      s.removeAllRanges();
      s.addRange(r);
    });
    await page.keyboard.press('PageDown');
    await page.keyboard.type('Z');
    assert.deepEqual(
      await svgEditable.evaluate(el => ({
        svgText: el.querySelector('svg')?.textContent ?? null,
        endsWithZ: el.textContent.endsWith('Z'),
      })),
      { svgText: '', endsWithZ: true },
    );

    const islandInput = dialog(page).getByLabel('Island input');
    await islandInput.focus();
    await page.keyboard.press('PageDown');
    assert.equal(await page.evaluate(() => document.activeElement?.getAttribute('aria-label')), 'Island input');
    assert.equal(await page.evaluate(() => window.scrollY), 400);

    const edgeControlsEditable = dialog(page).getByLabel('Compact edge controls editable');
    await edgeControlsEditable.focus();
    await edgeControlsEditable.evaluate(el => {
      const s = window.getSelection(), r = document.createRange();
      r.setStart(el.firstChild, 0);
      r.collapse(true);
      s.removeAllRanges();
      s.addRange(r);
    });
    await page.keyboard.press('PageDown');
    assert.deepEqual(
      await edgeControlsEditable.evaluate(el => {
        const s = window.getSelection();
        return { isHost: s?.anchorNode === el, offset: s?.anchorOffset };
      }),
      { isHost: true, offset: 4 },
    );
    await page.keyboard.type('Z');
    assert.deepEqual(
      await edgeControlsEditable.evaluate(el => ({
        selectVal: el.querySelector('select')?.value,
        areaVal: el.querySelector('textarea')?.value,
        canvasText: el.querySelector('canvas')?.textContent,
        directText: Array.from(el.childNodes).filter(n => n.nodeType === Node.TEXT_NODE).map(n => n.textContent).join(''),
      })),
      { selectVal: 'a', areaVal: 'area', canvasText: 'Fallback', directText: 'Head Z' },
    );

    const blockBrEditable = dialog(page).getByLabel('Compact block br editable');
    await blockBrEditable.focus();
    await blockBrEditable.evaluate(el => {
      const s = window.getSelection(), r = document.createRange();
      const t = el.firstElementChild.firstChild;
      r.setStart(t, 0);
      r.collapse(true);
      s.removeAllRanges();
      s.addRange(r);
    });
    await page.keyboard.press('PageDown');
    await page.keyboard.type('Z');
    assert.deepEqual(
      await blockBrEditable.evaluate(el => ({
        firstBlock: el.firstElementChild?.textContent,
        afterFirstBlock: el.innerHTML.startsWith('<div>foo</div>Z'),
      })),
      { firstBlock: 'foo', afterFirstBlock: true },
    );
    const compactBounds = await dialog(page).locator('.dashboard-panel-dialog-body').evaluate(el => ({
      scrollHeight: el.scrollHeight,
      clientHeight: el.clientHeight,
    }));
    assert.ok(compactBounds.scrollHeight <= compactBounds.clientHeight, `expected non-overflowing Memory body, got ${JSON.stringify(compactBounds)}`);

    await dialog(page).getByLabel('Compact agree').focus();
    for (const key of ['ArrowDown', 'Home', 'End', 'Control+End', 'PageDown']) {
      await page.keyboard.press(key);
      assert.equal(await page.evaluate(() => window.scrollY), 400, `checkbox ${key} scrolled page`);
    }
    await page.keyboard.press('Space');
    assert.equal(await dialog(page).getByLabel('Compact agree').isChecked(), true);

    await dialog(page).getByLabel('Compact mode A').focus();
    for (const key of ['Home', 'End', 'Control+End']) {
      await page.keyboard.press(key);
      assert.equal(await page.evaluate(() => window.scrollY), 400, `radio ${key} scrolled page`);
    }

    await dialog(page).locator('input[value="Compact native button"]').focus();
    for (const key of ['ArrowDown', 'End', 'PageDown']) {
      await page.keyboard.press(key);
      assert.equal(await page.evaluate(() => window.scrollY), 400, `button input ${key} scrolled page`);
    }

    const compactRange = dialog(page).getByLabel('Compact level');
    await compactRange.focus();
    const rangeStart = Number(await compactRange.inputValue());
    await page.keyboard.press('PageUp');
    const rangeUp = Number(await compactRange.inputValue());
    assert.ok(rangeUp > rangeStart, `expected range PageUp to increase from ${rangeStart}, got ${rangeUp}`);
    await page.keyboard.press('PageDown');
    await page.keyboard.press('PageDown');
    const rangeDown = Number(await compactRange.inputValue());
    assert.ok(rangeDown < rangeUp, `expected range PageDown to decrease from ${rangeUp}, got ${rangeDown}`);
    for (const key of ['Space', 'Control+End']) {
      await page.keyboard.press(key);
      assert.equal(await page.evaluate(() => window.scrollY), 400, `range ${key} scrolled page`);
    }

    // Preexisting aria-hidden Toast cannot take focus or receive clicks (swallowed as outside pointerdown closing panel)
    assert.equal(await page.evaluate(() => {
      const preexisting = document.querySelector('[data-slot="toast"]');
      preexisting?.focus();
      return preexisting?.closest('[aria-hidden="true"]') !== null && document.activeElement !== preexisting && document.activeElement?.closest('[aria-hidden="true"]') === null;
    }), true);
    const toastClose = page.locator('[data-slot="toast-close"]');
    const toastCloseBox = await toastClose.boundingBox();
    await page.mouse.click(toastCloseBox.x + toastCloseBox.width / 2, toastCloseBox.y + toastCloseBox.height / 2);
    await dialog(page).waitFor({ state: 'detached' });
    assert.equal(await toastClose.count(), 1);
    await page.mouse.click(toastCloseBox.x + toastCloseBox.width / 2, toastCloseBox.y + toastCloseBox.height / 2);
    await toastClose.waitFor({ state: 'detached' });
    await page.getByRole('button', { name: 'Expand Memory (%)' }).click();
    await dialog(page).locator('[data-controls="Compact"]').waitFor();
    assert.equal(await page.evaluate(() => window.scrollY), 400);

    // Non-overflowing contenteditable: PageDown/PageUp move/extend caret across boundaries without scrolling page after Escape
    const compactEditable = dialog(page).getByLabel('Compact editable');
    await compactEditable.focus();
    await compactEditable.evaluate(el => {
      const s = window.getSelection(), r = document.createRange();
      r.setStart(el.firstChild.firstChild, 0);
      r.collapse(true);
      s.removeAllRanges();
      s.addRange(r);
    });
    await page.keyboard.press('PageDown');
    assert.deepEqual(
      await page.evaluate(() => ({ node: window.getSelection()?.focusNode?.textContent, offset: window.getSelection()?.focusOffset })),
      { node: 'Row 2', offset: 5 },
    );
    await page.keyboard.press('Escape');
    await dialog(page).waitFor({ state: 'detached' });
    await page.waitForTimeout(350);
    assert.equal(await page.evaluate(() => window.scrollY), 400, 'non-overflowing contenteditable PageDown scrolled page after Escape');
    await page.getByRole('button', { name: 'Expand Memory (%)' }).click();
    await dialog(page).locator('[data-controls="Compact"]').waitFor();

    await compactEditable.focus();
    await compactEditable.evaluate(el => {
      const s = window.getSelection(), r = document.createRange();
      r.setStart(el.lastChild.firstChild, el.lastChild.firstChild.textContent.length);
      r.collapse(true);
      s.removeAllRanges();
      s.addRange(r);
    });
    await page.keyboard.press('PageUp');
    assert.deepEqual(
      await page.evaluate(() => ({ node: window.getSelection()?.focusNode?.textContent, offset: window.getSelection()?.focusOffset })),
      { node: 'Row 0', offset: 0 },
    );
    await page.keyboard.press('Shift+PageDown');
    assert.equal(await page.evaluate(() => window.getSelection()?.toString()), 'Row 0\nRow 1\nRow 2');
    await page.keyboard.press('Escape');
    await dialog(page).waitFor({ state: 'detached' });
    await page.waitForTimeout(350);
    assert.equal(await page.evaluate(() => window.scrollY), 400, 'non-overflowing contenteditable PageUp scrolled page after Escape');
    await page.getByRole('button', { name: 'Expand Memory (%)' }).click();
    await dialog(page).locator('[data-controls="Compact"]').waitFor();

    // Rich compact editable: PageDown/Shift+PageDown skip trailing hidden row and land outside contenteditable="false" chip
    const compactRichEditable = dialog(page).getByLabel('Compact rich editable');
    await compactRichEditable.focus();
    await compactRichEditable.evaluate(el => {
      const s = window.getSelection(), r = document.createRange();
      r.setStart(el.firstChild.firstChild, 0);
      r.collapse(true);
      s.removeAllRanges();
      s.addRange(r);
    });
    await page.keyboard.press('PageDown');
    await page.keyboard.type('Z');
    const richState = await compactRichEditable.evaluate(el => ({
      endRow: el.children[1].textContent,
      secretRow: el.children[2].textContent,
    }));
    assert.deepEqual(richState, { endRow: 'End CHIPZ', secretRow: 'Secret' });
    await compactRichEditable.evaluate(el => {
      const s = window.getSelection(), r = document.createRange();
      r.setStart(el.firstChild.firstChild, 0);
      r.collapse(true);
      s.removeAllRanges();
      s.addRange(r);
    });
    await page.keyboard.press('Shift+PageDown');
    const richSel = await page.evaluate(() => window.getSelection()?.toString() ?? '');
    assert.ok(richSel.includes('CHIP') && !richSel.includes('Secret'), `expected Shift+PageDown to include CHIP without Secret, got ${JSON.stringify(richSel)}`);
    await page.keyboard.press('Escape');
    await dialog(page).waitFor({ state: 'detached' });
    await page.waitForTimeout(350);
    assert.equal(await page.evaluate(() => window.scrollY), 400, 'rich non-overflowing contenteditable scrolled page after Escape');
    await page.getByRole('button', { name: 'Expand Memory (%)' }).click();
    await dialog(page).locator('[data-controls="Compact"]').waitFor();

    // Synthetic Ctrl+wheel over scrim remains uncanceled; normal wheel over scrim is canceled
    const overlayWheel = await page.locator('.kiso-react-overlay').evaluate(el => {
      const zoomEv = new WheelEvent('wheel', { deltaY: -120, ctrlKey: true, bubbles: true, cancelable: true });
      el.dispatchEvent(zoomEv);
      const scrollEv = new WheelEvent('wheel', { deltaY: 120, bubbles: true, cancelable: true });
      el.dispatchEvent(scrollEv);
      return { zoomCanceled: zoomEv.defaultPrevented, scrollCanceled: scrollEv.defaultPrevented };
    });
    assert.deepEqual(overlayWheel, { zoomCanceled: false, scrollCanceled: true });

    // Ctrl+click, right-click, and middle-click on high-z background <a> must never open a new tab or reach its handlers
    const highZLinkBox = await page.locator('a', { hasText: 'High z link' }).boundingBox();
    await page.keyboard.down('Control');
    try {
      await page.mouse.click(highZLinkBox.x + highZLinkBox.width / 2, highZLinkBox.y + highZLinkBox.height / 2);
    } finally {
      await page.keyboard.up('Control');
    }
    await page.waitForTimeout(80);
    assert.equal(await dialog(page).count(), 1);
    await page.mouse.click(highZLinkBox.x + highZLinkBox.width / 2, highZLinkBox.y + highZLinkBox.height / 2, { button: 'right' });
    await page.waitForTimeout(80);
    assert.equal(await dialog(page).count(), 1);
    await page.mouse.click(highZLinkBox.x + highZLinkBox.width / 2, highZLinkBox.y + highZLinkBox.height / 2, { button: 'middle' });
    await dialog(page).waitFor({ state: 'detached' });
    await page.waitForTimeout(100);
    assert.equal(openedPages, 0);
    assert.deepEqual(await page.evaluate(() => window.highZLinkEvents), { pointerdown: 0, click: 0, auxclick: 0, contextmenu: 0 });

    // 650ms press-and-hold on high-z outside button must dismiss panel with 0 pointerdown/click activations
    await page.getByRole('button', { name: 'Expand Memory (%)' }).click();
    await dialog(page).locator('[data-controls="Compact"]').waitFor();
    const highZBox = await page.locator('button', { hasText: 'High z outside' }).boundingBox();
    await page.mouse.move(highZBox.x + highZBox.width / 2, highZBox.y + highZBox.height / 2);
    await page.mouse.down();
    await page.waitForTimeout(650);
    await page.mouse.up();
    await dialog(page).waitFor({ state: 'detached' });
    assert.equal(await page.evaluate(() => window.highZClicks), 0);
    assert.equal(await page.evaluate(() => window.highZPointerDowns), 0);

    // Button appended directly to document.body after expansion must not activate on click
    await page.getByRole('button', { name: 'Expand Memory (%)' }).click();
    await dialog(page).waitFor();
    const dynBox = await page.evaluate(() => {
      window.bodyBtnClicks = 0;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.id = 'dyn-body-btn';
      btn.textContent = 'Body high z';
      Object.assign(btn.style, { position: 'fixed', top: '60px', left: '64px', zIndex: '100' });
      btn.addEventListener('click', () => { window.bodyBtnClicks++; });
      document.body.appendChild(btn);
      return btn.getBoundingClientRect();
    });
    await page.mouse.click(dynBox.left + dynBox.width / 2, dynBox.top + dynBox.height / 2);
    await dialog(page).waitFor({ state: 'detached' });
    assert.equal(await page.evaluate(() => window.bodyBtnClicks), 0);
    await page.evaluate(() => document.getElementById('dyn-body-btn')?.remove());

    // Tall overflowing panel (CPU): PageDown from checkbox scrolls dialog body; text & date inputs keep background steady
    await page.getByRole('button', { name: 'Expand CPU (%)' }).click();
    await dialog(page).locator('[data-controls="Tall"]').waitFor();
    const dlgBody = dialog(page).locator('.dashboard-panel-dialog-body');
    await dialog(page).getByLabel('Tall agree').focus();
    await page.keyboard.press('PageDown');
    const topAfterCheck = await dlgBody.evaluate(el => el.scrollTop);
    assert.ok(topAfterCheck > 0, `expected checkbox PageDown to scroll tall dialog body, got ${topAfterCheck}`);
    assert.equal(await page.evaluate(() => window.scrollY), 400);

    for (const label of ['Tall text', 'Tall date']) {
      const ctrl = dialog(page).getByLabel(label);
      const beforeDate = label === 'Tall date' ? await ctrl.inputValue() : null;
      await ctrl.focus();
      await page.keyboard.press('PageDown');
      if (label === 'Tall date' && engine === 'firefox') {
        assert.notEqual(await ctrl.inputValue(), beforeDate, 'expected Firefox date input PageDown stepping');
      }
      await page.keyboard.press('PageUp');
      assert.equal(await page.evaluate(() => window.scrollY), 400, `${label} PageDown/PageUp scrolled page`);
    }

    // Multi-line growing contenteditable inside overflowing panel: PageDown/PageUp advance caret without scrolling background
    const tallEditable = dialog(page).getByLabel('Tall editable');
    await tallEditable.focus();
    for (const key of ['PageDown', 'PageDown', 'PageUp']) {
      await page.keyboard.press(key);
      assert.equal(await page.evaluate(() => window.scrollY), 400, `tall contenteditable ${key} scrolled page`);
    }
    await tallEditable.evaluate(el => {
      const sel = window.getSelection();
      const range = document.createRange();
      range.setStart(el.firstChild, 0);
      range.collapse(true);
      sel.removeAllRanges();
      sel.addRange(range);
    });
    await page.keyboard.press('PageDown');
    await page.keyboard.type('Z');
    const editableRows = await tallEditable.evaluate(el => ({
      firstRow: el.firstElementChild.textContent,
      zRow: Array.from(el.children).findIndex(ch => ch.textContent.includes('Z')),
    }));
    assert.equal(editableRows.firstRow, 'Row 0', `expected Z off row 0, got ${JSON.stringify(editableRows)}`);
    assert.ok(editableRows.zRow > 0, `expected PageDown to advance caret in contenteditable, got ${JSON.stringify(editableRows)}`);

    // Outside high-z click while Popover, Combobox, or nested non-modal Dialog is open closes only child layer with 0 activations
    await dialog(page).getByRole('button', { name: 'Open popover' }).click();
    const pop = page.locator('[data-slot="popover-content"][data-state="open"]');
    await pop.waitFor();
    await page.mouse.click(highZBox.x + highZBox.width / 2, highZBox.y + highZBox.height / 2);
    await pop.waitFor({ state: 'detached' });
    assert.equal(await dialog(page).count(), 1);
    assert.equal(await page.evaluate(() => window.highZClicks), 0);
    assert.equal(await page.evaluate(() => window.highZPointerDowns), 0);

    for (const button of ['right', 'middle']) {
      await dialog(page).getByRole('button', { name: 'Open popover' }).click();
      await pop.waitFor();
      await page.mouse.click(highZLinkBox.x + highZLinkBox.width / 2, highZLinkBox.y + highZLinkBox.height / 2, { button });
      await pop.waitFor({ state: 'detached' });
      await page.waitForTimeout(80);
      assert.equal(await dialog(page).count(), 1);
      assert.equal(openedPages, 0);
      assert.deepEqual(await page.evaluate(() => window.highZLinkEvents), { pointerdown: 0, click: 0, auxclick: 0, contextmenu: 0 });
    }

    // Sticky popover preventing dismissal only for pointerType==='mouse' receives onPointerDownOutside strictly once with preserved metadata
    await dialog(page).getByRole('button', { name: 'Open sticky popover' }).click();
    const stickyPop = page.locator('[data-sticky-popover][data-state="open"]');
    await stickyPop.waitFor();
    await page.waitForTimeout(50);
    let expectedCalls = 0;
    for (const button of ['left', 'middle', 'right']) {
      expectedCalls += 1;
      if (button === 'left') await page.keyboard.down('Shift');
      try {
        await page.mouse.click(highZBox.x + highZBox.width / 2, highZBox.y + highZBox.height / 2, { button });
      } finally {
        if (button === 'left') await page.keyboard.up('Shift');
      }
      await page.waitForTimeout(80);
      assert.equal(await stickyPop.count(), 1);
      assert.equal(await page.locator('.dashboard-panel-dialog').count(), 1);
      assert.equal(await page.evaluate(() => window.stickyPopoverOutsideCalls), expectedCalls, `sticky popover ${button} call count`);
      if (button === 'left') {
        const meta = await page.evaluate(() => window.lastStickyOutsideMeta);
        assert.deepEqual(
          { pointerType: meta?.pointerType, shiftKey: meta?.shiftKey, button: meta?.button },
          { pointerType: 'mouse', shiftKey: true, button: 0 },
        );
        assert.ok(meta.clientX > 0 && meta.clientY > 0, `expected preserved coordinates, got ${JSON.stringify(meta)}`);
      }
      assert.equal(await page.evaluate(() => window.highZClicks), 0);
      assert.equal(await page.evaluate(() => window.highZPointerDowns), 0);
    }
    expectedCalls += 1;
    await page.evaluate(({ hx, hy }) => {
      window.__modForwardedClicks = [];
      const overlay = document.querySelector('[data-slot="dialog-overlay"]');
      window.__onModOverlayClick = e => {
        if (!e.isTrusted) {
          window.__modForwardedClicks.push({
            ctor: e.constructor.name,
            buttons: e.buttons,
            movementX: e.movementX,
            movementY: e.movementY,
            capsLock: e.getModifierState('CapsLock'),
            numLock: e.getModifierState('NumLock'),
          });
        }
      };
      window.__modForwardedDown = [];
      window.__onModOverlayDown = e => {
        if (!e.isTrusted) {
          window.__modForwardedDown.push({
            movementX: e.movementX,
            movementY: e.movementY,
            altitudeAngle: e.altitudeAngle,
            azimuthAngle: e.azimuthAngle,
          });
        }
      };
      overlay?.addEventListener('pointerdown', window.__onModOverlayDown);
      overlay?.addEventListener('click', window.__onModOverlayClick);
      const target = document.elementFromPoint(hx, hy) || document.body;
      target.dispatchEvent(new PointerEvent('pointerdown', {
        bubbles: true,
        cancelable: true,
        clientX: hx,
        clientY: hy,
        movementX: 27,
        movementY: -8,
        altitudeAngle: 0.59,
        azimuthAngle: 1.6,
        button: 0,
        buttons: 1,
        shiftKey: true,
        modifierCapsLock: true,
        modifierNumLock: true,
        pointerType: 'pen',
      }));
      target.dispatchEvent(new MouseEvent('click', {
        bubbles: true,
        cancelable: true,
        clientX: hx,
        clientY: hy,
        movementX: 3,
        movementY: -9,
        button: 0,
        buttons: 0,
        shiftKey: true,
        modifierCapsLock: true,
        modifierNumLock: true,
      }));
    }, { hx: highZBox.x + highZBox.width / 2, hy: highZBox.y + highZBox.height / 2 });
    const modDownMeta = await page.evaluate(() => {
      const overlay = document.querySelector('[data-slot="dialog-overlay"]');
      overlay?.removeEventListener('pointerdown', window.__onModOverlayDown);
      overlay?.removeEventListener('click', window.__onModOverlayClick);
      return {
        down: window.lastStickyOutsideMeta,
        forwardedDown: window.__modForwardedDown,
        clicks: window.__modForwardedClicks,
      };
    });
    assert.deepEqual(
      {
        pointerType: modDownMeta.down?.pointerType,
        shiftKey: modDownMeta.down?.shiftKey,
        capsLock: modDownMeta.down?.capsLock,
        numLock: modDownMeta.down?.numLock,
        movementX: modDownMeta.down?.movementX,
        movementY: modDownMeta.down?.movementY,
        altitudeAngle: modDownMeta.down?.altitudeAngle,
        azimuthAngle: modDownMeta.down?.azimuthAngle,
      },
      { pointerType: 'pen', shiftKey: true, capsLock: true, numLock: true, movementX: 27, movementY: -8, altitudeAngle: 0.59, azimuthAngle: 1.6 },
    );
    assert.deepEqual(modDownMeta.forwardedDown, [{ movementX: 27, movementY: -8, altitudeAngle: 0.59, azimuthAngle: 1.6 }]);
    assert.deepEqual(modDownMeta.clicks, [{ ctor: 'MouseEvent', buttons: 0, movementX: 3, movementY: -9, capsLock: true, numLock: true }]);
    assert.equal(await page.evaluate(() => window.stickyPopoverOutsideCalls), expectedCalls);
    assert.equal(await page.evaluate(() => window.highZClicks), 0);
    assert.equal(await page.evaluate(() => window.highZPointerDowns), 0);
    if (engine === 'chromium') {
      await page.evaluate(() => {
        window.__penClickMeta = [];
        window.__onPenClick = e => window.__penClickMeta.push({
          trusted: e.isTrusted,
          ctor: e.constructor.name,
          pointerType: e.pointerType,
          button: e.button,
          buttons: e.buttons,
          shiftKey: e.shiftKey,
        });
        window.addEventListener('click', window.__onPenClick, { capture: true });
      });
      expectedCalls += 1;
      const penCdp = await page.context().newCDPSession(page);
      try {
        const hx = highZBox.x + highZBox.width / 2;
        const hy = highZBox.y + highZBox.height / 2;
        await penCdp.send('Input.dispatchMouseEvent', {
          type: 'mousePressed',
          x: hx,
          y: hy,
          button: 'left',
          buttons: 1,
          clickCount: 1,
          pointerType: 'pen',
          force: 0.63,
          tangentialPressure: 0.27,
          tiltX: 22,
          tiltY: -32,
          twist: 81,
          modifiers: 8,
        });
        await penCdp.send('Input.dispatchMouseEvent', {
          type: 'mouseReleased',
          x: hx,
          y: hy,
          button: 'left',
          buttons: 0,
          clickCount: 1,
          pointerType: 'pen',
          modifiers: 0,
        });
      } finally {
        await penCdp.detach().catch(() => {});
      }
      await page.waitForFunction(expected => window.stickyPopoverOutsideCalls === expected && (window.__penClickMeta?.length ?? 0) >= 2, expectedCalls);
      const penMeta = await page.evaluate(() => window.lastStickyOutsideMeta);
      const penClickSynthetic = await page.evaluate(() => {
        window.removeEventListener('click', window.__onPenClick, { capture: true });
        return window.__penClickMeta.find(m => !m.trusted) ?? null;
      });
      assert.deepEqual(
        { pointerType: penMeta?.pointerType, shiftKey: penMeta?.shiftKey, button: penMeta?.button, tiltX: penMeta?.tiltX, tiltY: penMeta?.tiltY, twist: penMeta?.twist },
        { pointerType: 'pen', shiftKey: true, button: 0, tiltX: 22, tiltY: -32, twist: 81 },
      );
      assert.ok(Math.abs((penMeta?.tangentialPressure ?? 0) - 0.27) < 0.02, `expected pen tangentialPressure ~0.27, got ${JSON.stringify(penMeta)}`);
      assert.deepEqual(penClickSynthetic, { trusted: false, ctor: 'PointerEvent', pointerType: 'pen', button: 0, buttons: 0, shiftKey: false });
      assert.equal(await stickyPop.count(), 1);
      assert.equal(await page.evaluate(() => window.highZClicks), 0);
      assert.equal(await page.evaluate(() => window.highZPointerDowns), 0);
    }
    await page.keyboard.press('Escape');
    await stickyPop.waitFor({ state: 'detached' });
    assert.equal(await dialog(page).count(), 1);

    // Non-deferred sticky DropdownMenu (modal=false) receives strictly 1 call on left click
    await dialog(page).getByRole('button', { name: 'Open sticky menu' }).click();
    const stickyMenu = page.locator('[data-sticky-menu][data-state="open"]');
    await stickyMenu.waitFor();
    await page.waitForTimeout(50);
    await page.mouse.click(highZBox.x + highZBox.width / 2, highZBox.y + highZBox.height / 2);
    await page.waitForTimeout(80);
    assert.equal(await stickyMenu.count(), 1);
    assert.equal(await page.locator('.dashboard-panel-dialog').count(), 1);
    assert.equal(await page.evaluate(() => window.stickyMenuOutsideCalls), 1);
    assert.equal(await page.evaluate(() => window.highZClicks), 0);
    assert.equal(await page.evaluate(() => window.highZPointerDowns), 0);
    // Fable R12 F3: Tab inside an open modeless DropdownMenu stays inside the menu instead of jumping to panel Close
    await stickyMenu.locator('[role="menuitem"]').first().focus();
    await page.keyboard.press('Tab');
    assert.equal(await stickyMenu.count(), 1);
    assert.equal(await page.evaluate(() => document.activeElement?.closest('[role="menu"]') !== null), true);
    await page.keyboard.press('Escape');
    await stickyMenu.waitFor({ state: 'detached' });
    assert.equal(await dialog(page).count(), 1);

    // Nested Dialog portaled into a pre-existing container preceding #root keeps its role accessible and closes cleanly (including with Kiso grandchild and body Popover)
    await dialog(page).getByRole('button', { name: 'Open portaled dialog' }).click();
    const portaledDlg = page.getByRole('dialog', { name: 'Portaled' });
    await portaledDlg.waitFor();
    assert.equal(await portaledDlg.isVisible(), true);
    await page.locator('[data-portaled-action]').click();
    assert.equal(await page.evaluate(() => window.portaledActionClicks), 1);
    await portaledDlg.getByRole('button', { name: 'Open grandchild popover' }).click();
    const grandchildPop = page.locator('[data-grandchild-popover][data-state="open"]');
    await grandchildPop.waitFor();
    assert.equal(await grandchildPop.evaluate(el => el.closest('[aria-hidden="true"]') === null), true);
    await page.keyboard.press('Escape');
    await grandchildPop.waitFor({ state: 'detached' });
    assert.equal(await portaledDlg.count(), 1);
    assert.equal(await page.locator('.dashboard-panel-dialog').count(), 1);
    await page.keyboard.press('Escape');
    await portaledDlg.waitFor({ state: 'detached' });
    assert.equal(await page.locator('#portal-root').getAttribute('aria-hidden'), 'true');
    assert.equal(await page.locator('.dashboard-panel-dialog').count(), 1);

    // Body-mounted Popover remains visible to accessibility tree when #portal-root modeless Dialog opens later
    await dialog(page).getByRole('button', { name: 'Open sticky popover' }).click();
    await stickyPop.waitFor();
    await page.waitForTimeout(50);
    await dialog(page).getByRole('button', { name: 'Open portaled modeless' }).evaluate(el => el.click());
    const portaledModelessDlg = page.getByRole('dialog', { name: 'Portaled modeless' });
    await portaledModelessDlg.waitFor();
    assert.equal(await stickyPop.evaluate(el => el.closest('[aria-hidden="true"]') === null), true);
    assert.equal(await portaledModelessDlg.isVisible(), true);
    await page.waitForTimeout(50);
    await page.keyboard.press('Escape');
    await portaledModelessDlg.waitFor({ state: 'detached' });
    assert.equal(await stickyPop.evaluate(el => el.closest('[aria-hidden="true"]') === null), true);
    await page.keyboard.press('Escape');
    await stickyPop.waitFor({ state: 'detached' });

    // Neon R11 F1: Tab from Close through Chart <svg tabindex="0"> advances without looping back to Close while modeless Dialog is open
    await dialog(page).getByRole('button', { name: 'Open portaled modeless' }).evaluate(el => el.click());
    await portaledModelessDlg.waitFor();
    await page.waitForTimeout(50);
    await page.locator('.dashboard-panel-dialog').getByRole('button', { name: 'Close', exact: true }).focus();
    await page.keyboard.press('Tab');
    if (await page.evaluate(() => document.activeElement?.classList.contains('dashboard-panel-dialog-body'))) {
      await page.keyboard.press('Tab');
    }
    assert.equal(await page.evaluate(() => document.activeElement instanceof SVGElement && !!document.activeElement.closest('.chart-plot')), true);
    await page.keyboard.press('Tab');
    assert.equal(await page.evaluate(() => !document.activeElement?.closest('.chart-plot') && document.activeElement?.getAttribute('aria-label') !== 'Close'), true);
    assert.equal(await portaledModelessDlg.count(), 1);
    await page.waitForTimeout(50);
    await page.keyboard.press('Escape');
    await portaledModelessDlg.waitFor({ state: 'detached' });

    // AlertDialog overlay acts as a portal surface: direct clicks hit it without forwarding to the panel scrim
    await dialog(page).getByRole('button', { name: 'Open alert dialog' }).click();
    const alertDlg = page.getByRole('alertdialog', { name: 'Confirm action' });
    await alertDlg.waitFor();
    await page.evaluate(() => {
      window.__alertOverlayHits = { pointerdown: 0, click: 0 };
      window.__panelScrimSyntheticHits = 0;
      const aOverlay = document.querySelector('[data-slot="alert-dialog-overlay"]');
      const pOverlay = document.querySelector('.kiso-react-overlay:not([data-slot="alert-dialog-overlay"])');
      aOverlay?.addEventListener('pointerdown', e => { if (e.isTrusted) window.__alertOverlayHits.pointerdown++; });
      aOverlay?.addEventListener('click', e => { if (e.isTrusted) window.__alertOverlayHits.click++; });
      pOverlay?.addEventListener('pointerdown', e => { if (!e.isTrusted) window.__panelScrimSyntheticHits++; });
    });
    await page.mouse.click(4, 4);
    await page.waitForTimeout(60);
    assert.deepEqual(await page.evaluate(() => window.__alertOverlayHits), { pointerdown: 1, click: 1 });
    assert.equal(await page.evaluate(() => window.__panelScrimSyntheticHits), 0);
    assert.equal(await page.evaluate(() => document.activeElement?.closest('[role="alertdialog"]') !== null), true);
    assert.equal(await alertDlg.count(), 1);
    await page.keyboard.press('Escape');
    await alertDlg.waitFor({ state: 'detached' });
    await exited(page);
    assert.equal(await dialog(page).count(), 1);

    await dialog(page).getByLabel('Panel combobox').click();
    const combo = page.locator('[data-slot="combobox-content"][data-state="open"]');
    await combo.waitFor();
    await page.mouse.click(highZBox.x + highZBox.width / 2, highZBox.y + highZBox.height / 2);
    await combo.waitFor({ state: 'detached' });
    assert.equal(await dialog(page).count(), 1);
    assert.equal(await page.evaluate(() => window.highZClicks), 0);
    assert.equal(await page.evaluate(() => window.highZPointerDowns), 0);

    await dialog(page).getByRole('button', { name: 'Open inner' }).click();
    const innerModaless = page.getByRole('dialog', { name: 'Inner' });
    await innerModaless.waitFor();
    await page.mouse.click(highZBox.x + highZBox.width / 2, highZBox.y + highZBox.height / 2);
    await innerModaless.waitFor({ state: 'detached' });
    await exited(page);
    assert.equal(await dialog(page).count(), 1);
    assert.equal(await page.evaluate(() => window.highZClicks), 0);
    assert.equal(await page.evaluate(() => window.highZPointerDowns), 0);

    // Wheel cancellation on target + Text-node wheel + DOM_DELTA_LINE clamp
    const cancelEl = dialog(page).locator('[data-wheel-cancel]');
    await cancelEl.scrollIntoViewIfNeeded();
    await cancelEl.hover();
    await page.mouse.wheel(0, 300);
    await page.waitForTimeout(40);
    assert.equal(await dialog(page).locator('[data-scroller]').evaluate(el => el.scrollTop), 0);
    assert.equal(await page.evaluate(() => window.scrollY), 400);

    await dialog(page).locator('[data-scroller]').evaluate(el => { el.scrollTop = 0; });
    const wideBox = await dialog(page).locator('[data-scroller] > div:last-child').boundingBox();
    await page.mouse.move(wideBox.x + 20, wideBox.y + 10);
    await page.mouse.wheel(0, 120);
    await page.waitForFunction(() => (document.querySelector('.dashboard-panel-dialog [data-scroller]')?.scrollTop ?? 0) > 0);

    const lineResult = await dialog(page).locator('[data-scroller]').evaluate(el => {
      const maxY = el.scrollHeight - el.clientHeight;
      el.scrollTop = Math.max(0, maxY - 5);
      const textNode = Array.from(el.lastElementChild.childNodes).find(n => n.nodeType === 3);
      const ev = new WheelEvent('wheel', { deltaY: 3, deltaMode: 1, bubbles: true, cancelable: true });
      textNode.dispatchEvent(ev);
      return { atBottom: Math.abs(el.scrollTop - maxY) <= 1, canceled: ev.defaultPrevented, scrollY: window.scrollY };
    });
    assert.deepEqual(lineResult, { atBottom: true, canceled: true, scrollY: 400 });

    // Immediate frame-0 Escape after opening nested non-modal dialog leaves outer open
    await dialog(page).getByRole('button', { name: 'Open inner' }).click();
    const inner = page.getByRole('dialog', { name: 'Inner' });
    await inner.waitFor();
    await page.keyboard.press('Escape');
    await inner.waitFor({ state: 'detached' });
    await exited(page);
    assert.equal(await dialog(page).count(), 1);

    // A Toast opened after the panel expands closes on click or alone on first Escape without closing the panel
    await page.evaluate(() => window.openLateToast());
    const lateToastClose = page.locator('[data-slot="toast-close"]', { hasText: 'Dismiss late toast' });
    await lateToastClose.waitFor();
    // Fable R11 F1 & Neon R12 F2: late Toast opened after Expand is exposed outside aria-hidden, dismisses cleanly on click, and keeps focus out of aria-hidden
    const lateToast = page.locator('[data-slot="toast"]', { hasText: 'Late alert' });
    assert.equal(await lateToast.evaluate(el => {
      el.focus();
      return el.closest('[aria-hidden="true"]') === null && document.activeElement?.closest('[aria-hidden="true"]') === null;
    }), true);
    await lateToastClose.click();
    await lateToastClose.waitFor({ state: 'detached' });
    assert.equal(await dialog(page).count(), 1);
    await page.evaluate(() => window.openLateToast());
    await lateToastClose.waitFor();
    await dialog(page).getByRole('button', { name: 'Open portaled modeless' }).evaluate(el => el.click());
    await portaledModelessDlg.waitFor();
    assert.equal(await lateToast.evaluate(el => {
      el.focus();
      return document.activeElement === el && el.closest('[aria-hidden="true"]') === null;
    }), true);
    await page.keyboard.press('Escape');
    await portaledModelessDlg.waitFor({ state: 'detached' });
    await page.keyboard.press('Escape');
    await lateToastClose.waitFor({ state: 'detached' });
    assert.equal(await dialog(page).count(), 1);
    assert.equal(await page.locator('#root').getAttribute('aria-hidden'), 'true');

    // Late background inline listbox and menu cannot intercept Escape/V or receive outside pointerdown/click
    await page.evaluate(() => window.showLateBgWidgets('listbox'));
    const bgListboxItem = page.locator('[data-bg-listbox-item]');
    await bgListboxItem.waitFor();
    await page.keyboard.press('Escape');
    await dialog(page).waitFor({ state: 'detached' });

    await page.getByRole('button', { name: 'Expand CPU (%)' }).click();
    await dialog(page).locator('[data-controls="Tall"]').waitFor();
    await dialog(page).getByRole('button', { name: 'Open popover' }).focus();
    await page.keyboard.press('v');
    await dialog(page).waitFor({ state: 'detached' });

    await page.getByRole('button', { name: 'Expand CPU (%)' }).click();
    await dialog(page).locator('[data-controls="Tall"]').waitFor();
    const bgListBox = await bgListboxItem.boundingBox();
    await page.mouse.click(bgListBox.x + bgListBox.width / 2, bgListBox.y + bgListBox.height / 2);
    await dialog(page).waitFor({ state: 'detached' });
    assert.deepEqual(await page.evaluate(() => window.lateBgEvents.listbox), { pointerdown: 0, click: 0 });

    await page.getByRole('button', { name: 'Expand CPU (%)' }).click();
    await dialog(page).locator('[data-controls="Tall"]').waitFor();
    await page.evaluate(() => window.showLateBgWidgets('menu'));
    const bgMenuItem = page.locator('[data-bg-menu-item]');
    await bgMenuItem.waitFor();
    const bgMenuBox = await bgMenuItem.boundingBox();
    await dialog(page).getByRole('button', { name: 'Open popover' }).click();
    await pop.waitFor();
    await page.mouse.click(bgMenuBox.x + bgMenuBox.width / 2, bgMenuBox.y + bgMenuBox.height / 2);
    await pop.waitFor({ state: 'detached' });
    assert.equal(await dialog(page).count(), 1);
    assert.deepEqual(await page.evaluate(() => window.lateBgEvents.menu), { pointerdown: 0, click: 0 });
    await page.mouse.click(bgMenuBox.x + bgMenuBox.width / 2, bgMenuBox.y + bgMenuBox.height / 2);
    await dialog(page).waitFor({ state: 'detached' });
    assert.deepEqual(await page.evaluate(() => window.lateBgEvents.menu), { pointerdown: 0, click: 0 });

    // Background role="dialog" button or pointer-events:auto button under modal child cannot spoof higher layers
    const panelDlg = page.locator('.dashboard-panel-dialog');
    await page.getByRole('button', { name: 'Expand CPU (%)' }).click();
    await panelDlg.locator('[data-controls="Tall"]').waitFor();
    await panelDlg.getByRole('button', { name: 'Open popover' }).click();
    await pop.waitFor();
    await page.evaluate(() => window.showLateBgWidgets('fake-dialog'));
    const fakeBgDlg = page.locator('[data-fake-bg-dialog]');
    await fakeBgDlg.waitFor();
    const fakeBgBox = await fakeBgDlg.boundingBox();
    await page.mouse.click(fakeBgBox.x + fakeBgBox.width / 2, fakeBgBox.y + fakeBgBox.height / 2);
    await pop.waitFor({ state: 'detached' });
    assert.equal(await panelDlg.count(), 1);
    await page.mouse.click(fakeBgBox.x + fakeBgBox.width / 2, fakeBgBox.y + fakeBgBox.height / 2);
    await panelDlg.waitFor({ state: 'detached' });
    assert.deepEqual(await page.evaluate(() => window.lateBgEvents.fakeDialog), { pointerdown: 0, click: 0 });

    await page.getByRole('button', { name: 'Expand CPU (%)' }).click();
    await dialog(page).locator('[data-controls="Tall"]').waitFor();
    await page.evaluate(() => window.showLateBgWidgets('auto-button'));
    const autoBgBtn = page.locator('[data-auto-bg-button]');
    await autoBgBtn.waitFor();
    const autoBgBox = await autoBgBtn.boundingBox();
    await dialog(page).getByRole('button', { name: 'Open portaled dialog' }).click();
    await portaledDlg.waitFor();
    await page.mouse.click(autoBgBox.x + autoBgBox.width / 2, autoBgBox.y + autoBgBox.height / 2);
    await portaledDlg.waitFor({ state: 'detached' });
    await exited(page);
    assert.equal(await dialog(page).count(), 1);
    assert.deepEqual(await page.evaluate(() => window.lateBgEvents.autoButton), { pointerdown: 0, click: 0 });
    await page.keyboard.press('Escape');
    await dialog(page).waitFor({ state: 'detached' });
    await page.evaluate(() => window.showLateBgWidgets(null));
  } finally {
    page.context().off('page', onPopupPage);
    await page.close();
  }

  // Real Control+wheel over scrim in an isolated browser so per-origin zoom state does not shift subsequent tests
  const zoomBrowser = await playwright[engine].launch();
  try {
    const zoomPage = await zoomBrowser.newPage({ viewport: { width: 1200, height: 800 } });
    zoomPage.setDefaultTimeout(5000);
    await zoomPage.route('https://fonts.googleapis.com/**', route => route.abort());
    await zoomPage.goto(`${url}?tall=1&controls=1`);
    await zoomPage.locator('[data-pane-id="cpu"] .chart-plot svg.recharts-surface').first().waitFor();
    await zoomPage.getByRole('button', { name: 'Expand CPU (%)' }).click();
    await dialog(zoomPage).locator('[data-controls="Tall"]').waitFor();
    await zoomPage.evaluate(() => {
      window.__overlayWheelEvents = [];
      const el = document.querySelector('.kiso-react-overlay');
      el?.addEventListener('wheel', ev => {
        window.__overlayWheelEvents.push({ ctrlKey: ev.ctrlKey, defaultPrevented: ev.defaultPrevented });
      });
    });
    await zoomPage.mouse.move(4, 4);
    await zoomPage.keyboard.down('Control');
    try {
      await zoomPage.mouse.wheel(0, -120);
    } finally {
      await zoomPage.keyboard.up('Control');
    }
    await zoomPage.waitForFunction(() => (window.__overlayWheelEvents?.length ?? 0) >= 1);
    assert.deepEqual(await zoomPage.evaluate(() => window.__overlayWheelEvents[0]), { ctrlKey: true, defaultPrevented: false });
  } finally {
    await zoomBrowser.close();
  }

  // 4. Chromium classic scrollbar gutter + drag lock and horizontal range touch drag
  if (engine === 'chromium') {
    const classicBrowser = await playwright.chromium.launch({ ignoreDefaultArgs: ['--hide-scrollbars'] });
    try {
      const cPage = await classicBrowser.newPage({ viewport: { width: 1200, height: 800 } });
      cPage.setDefaultTimeout(5000);
      await cPage.route('https://fonts.googleapis.com/**', route => route.abort());
      await cPage.goto(`${url}?tall=1`);
      await cPage.locator('[data-pane-id="cpu"] .chart-plot svg.recharts-surface').first().waitFor();
      await cPage.evaluate(() => window.scrollTo(0, 400));
      await cPage.waitForFunction(() => window.scrollY === 400);
      const dimsBefore = await cPage.evaluate(() => ({
        gutter: window.innerWidth - document.documentElement.clientWidth,
        clientWidth: document.documentElement.clientWidth,
      }));
      assert.ok(dimsBefore.gutter > 0, `expected non-zero classic scrollbar gutter, got ${dimsBefore.gutter}`);
      await cPage.getByRole('button', { name: 'Expand CPU (%)' }).click();
      await dialog(cPage).waitFor();
      assert.equal(await cPage.evaluate(() => document.documentElement.clientWidth), dimsBefore.clientWidth);

      // Drag classic scrollbar thumb downward while modal is open
      await cPage.mouse.move(1192, 160);
      await cPage.mouse.down();
      await cPage.mouse.move(1192, 560, { steps: 12 });
      await cPage.mouse.up();
      await cPage.waitForFunction(() => window.scrollY === 400);
      assert.equal(await cPage.evaluate(() => window.scrollY), 400);
      assert.equal(await dialog(cPage).count(), 1);
      await cPage.keyboard.press('Escape');
      await dialog(cPage).waitFor({ state: 'detached' });
      await focusReturns(cPage, 'Expand CPU (%)');

      // Classic both-axes bottom-right clamp must hold exact scrollX/scrollY
      await cPage.evaluate(() => {
        const wide = document.createElement('div');
        wide.id = 'wide-scroll-spacer';
        wide.style.cssText = 'width: 2400px; height: 20px;';
        document.body.appendChild(wide);
        window.scrollTo(document.documentElement.scrollWidth, document.documentElement.scrollHeight);
      });
      await cPage.waitForFunction(() => window.scrollX > 0 && window.scrollY > 0);
      const cornerBefore = await cPage.evaluate(() => ({ x: window.scrollX, y: window.scrollY }));
      assert.ok(cornerBefore.x > 0 && cornerBefore.y > 0, `expected scrolled corner > 0, got ${JSON.stringify(cornerBefore)}`);
      await cPage.getByRole('button', { name: 'Expand CPU (%)' }).evaluate(el => el.click());
      await dialog(cPage).waitFor();
      await cPage.mouse.move(1192, 500);
      await cPage.mouse.down();
      await cPage.mouse.move(1192, 200, { steps: 10 });
      await cPage.mouse.up();
      await cPage.waitForTimeout(40);
      const cornerAfter = await cPage.evaluate(() => ({ x: window.scrollX, y: window.scrollY }));
      assert.ok(Math.abs(cornerAfter.x - cornerBefore.x) <= 1 && Math.abs(cornerAfter.y - cornerBefore.y) <= 1, `expected corner clamp within 1px of ${JSON.stringify(cornerBefore)}, got ${JSON.stringify(cornerAfter)}`);
      await cPage.close();

      const tContext = await classicBrowser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true });
      const tPage = await tContext.newPage();
      tPage.setDefaultTimeout(5000);
      await tPage.route('https://fonts.googleapis.com/**', route => route.abort());
      await tPage.goto(`${url}?tall=1&controls=1`);
      await tPage.locator('[data-pane-id="cpu"] .chart-plot svg.recharts-surface').first().waitFor();
      const expandMem = tPage.getByRole('button', { name: 'Expand Memory (%)' });
      await expandMem.scrollIntoViewIfNeeded();
      await expandMem.click();
      const rangeLoc = dialog(tPage).getByLabel('Compact level');
      await rangeLoc.waitFor();
      const scrollBeforeTouch = await tPage.evaluate(() => window.scrollY);
      assert.ok(scrollBeforeTouch > 0, `expected scrolled viewport before touch drag, got ${scrollBeforeTouch}`);
      const rBox = await rangeLoc.boundingBox();
      const cdp = await tContext.newCDPSession(tPage);
      const y = rBox.y + rBox.height / 2;
      const startX = rBox.x + rBox.width * 0.30;
      const endX = rBox.x + rBox.width * 0.80;
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: startX, y, id: 1 }] });
      for (let i = 1; i <= 5; i++) {
        await cdp.send('Input.dispatchTouchEvent', {
          type: 'touchMove',
          touchPoints: [{ x: startX + ((endX - startX) * i) / 5, y, id: 1 }],
        });
      }
      await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      const touchedVal = Number(await rangeLoc.inputValue());
      assert.ok(touchedVal > 55, `expected range touch drag > 55, got ${touchedVal}`);
      assert.equal(await tPage.evaluate(() => window.scrollY), scrollBeforeTouch);
      await tContext.close();
    } finally {
      await classicBrowser.close();
    }
  }
});

test('Expanded DashboardPanel isolates consumer capture listeners, handles forceMount/global Radix overlays, masks lower layers under higher modals, and re-applies portal host aria-hidden', async () => {
  // 1. Consumer onDragExitCapture calling stopPropagation() cannot break raw child clicks (Sol R8 F1)
  const capPage = await open({ width: 1100, height: 800 }, 'layers=1&stopCapture=1');
  try {
    await capPage.getByRole('button', { name: 'Expand CPU (%)' }).click();
    await dialog(capPage).waitFor();
    await capPage.getByRole('button', { name: 'Open portaled child' }).click();
    const rawChild = capPage.getByRole('dialog', { name: 'Raw child' });
    await rawChild.waitFor();
    await rawChild.getByRole('button', { name: 'Raw action' }).click();
    assert.equal(await capPage.evaluate(() => window.layerCounts.portaledAction), 1);
    assert.equal(await capPage.evaluate(() => window.layerCounts.dragCaptures), 0);
    assert.equal(await capPage.locator('.dashboard-panel-dialog').count(), 1);
    assert.equal(await rawChild.count(), 1);
  } finally { await capPage.close(); }

  // 2. forceMount modeless raw dialog + kept-alive Kiso dialog + global sibling raw layers + higher AlertDialog masking + M1/NM1 unwind
  const layerPage = await open({ width: 1100, height: 800 }, 'layers=1');
  try {
    // Repeat Expand -> Escape with tooltip hover leaves #root and #portal-root clean (Neon R10 F1)
    const expandBtn = layerPage.locator('button[aria-label="Expand CPU (%)"]');
    const panelDlg = layerPage.locator('.dashboard-panel-dialog');
    for (let i = 0; i < 2; i++) {
      await expandBtn.hover();
      await layerPage.locator('[role="tooltip"]').waitFor();
      await expandBtn.click();
      await panelDlg.waitFor();
      await layerPage.keyboard.press('Escape');
      await panelDlg.waitFor({ state: 'detached' });
      assert.equal(await layerPage.locator('#root').getAttribute('aria-hidden'), null);
      assert.equal(await layerPage.locator('#portal-root').getAttribute('aria-hidden'), null);
    }

    // Neon R11 F4: closed tooltip wrapper containing a child [role="tooltip"] must not block frame-0 Escape
    await layerPage.evaluate(() => {
      const tipWrap = document.createElement('div');
      tipWrap.id = 'closed-tip-probe';
      tipWrap.setAttribute('data-state', 'closed');
      tipWrap.hidden = true;
      const innerTip = document.createElement('span');
      innerTip.setAttribute('role', 'tooltip');
      innerTip.textContent = 'Closed tip';
      tipWrap.append(innerTip);
      document.body.append(tipWrap);
    });
    await expandBtn.evaluate(el => el.click());
    await panelDlg.waitFor();
    await layerPage.keyboard.press('Escape');
    await panelDlg.waitFor({ state: 'detached' });
    await layerPage.evaluate(() => document.getElementById('closed-tip-probe')?.remove());

    // Prepare kept-closed Kiso dialog BEFORE panel expands so its initial mount seq precedes panel's seq (Fable R8 F5)
    await layerPage.getByRole('button', { name: 'Open keep Kiso' }).evaluate(el => el.click());
    await layerPage.getByRole('dialog', { name: 'Keep Kiso' }).waitFor();
    await layerPage.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))));
    await layerPage.keyboard.press('Escape');
    await layerPage.waitForFunction(() => document.querySelector('.kiso-keep-closed')?.getAttribute('data-state') === 'closed');

    // Open preexisting forceMount raw dialog before panel expands, close, then reopen while panel stays open (Sol R9 F2 / Neon R9 F1 / Fable R9 F1 / Fable R10 F4)
    await layerPage.evaluate(() => window.setLayerFlag('preForceRaw', true));
    const preForceRawDlg = layerPage.locator('[data-pre-force-raw][data-state="open"]');
    await preForceRawDlg.waitFor();
    await expandBtn.evaluate(el => el.click());
    await panelDlg.waitFor();
    await layerPage.evaluate(() => window.setLayerFlag('preForceRaw', false));
    await layerPage.waitForFunction(() => document.querySelector('[data-pre-force-raw]')?.getAttribute('data-state') === 'closed');
    await layerPage.evaluate(() => window.setLayerFlag('preForceRaw', true));
    await preForceRawDlg.waitFor();
    assert.equal(await layerPage.locator('#portal-root').getAttribute('aria-hidden'), null);
    assert.equal(await layerPage.getByRole('dialog', { name: 'Pre force raw' }).count(), 1);
    await preForceRawDlg.getByRole('button', { name: 'Pre force action' }).click();
    assert.equal(await layerPage.evaluate(() => window.layerCounts.preForceRaw), 1);
    assert.equal(await layerPage.evaluate(() => !!document.activeElement?.closest('[data-pre-force-raw]')), true);
    for (let i = 0; i < 6; i++) {
      await layerPage.keyboard.press(i < 3 ? 'Tab' : 'Shift+Tab');
      assert.equal(await layerPage.evaluate(() => !!document.activeElement?.closest('[data-pre-force-raw], .dashboard-panel-dialog')), true, 'preForceRaw Tab containment');
    }
    await layerPage.keyboard.press('Escape');
    await layerPage.waitForFunction(() => document.querySelector('[data-pre-force-raw]')?.getAttribute('data-state') === 'closed');
    assert.equal(await panelDlg.count(), 1);
    await layerPage.keyboard.press('Escape');
    await panelDlg.waitFor({ state: 'detached' });

    // Open M1 (modal) + NM1 (modal={false}) before panel expands (Neon R8 F2)
    await layerPage.locator('button', { hasText: 'Open M1' }).evaluate(el => el.click());
    await layerPage.getByRole('dialog', { name: 'M1 modal' }).waitFor();
    await layerPage.locator('button', { hasText: 'Open NM1' }).evaluate(el => el.click());
    const nm1Dlg = layerPage.locator('[data-slot="dialog-content"]', { hasText: 'NM1 non-modal' });
    await nm1Dlg.waitFor();

    await layerPage.locator('button[aria-label="Expand CPU (%)"]').evaluate(el => el.click());
    await panelDlg.waitFor();

    // Open Raw child in #portal-root while M1 hides #portal-root, then close M1 BEFORE Raw child unwinds
    await panelDlg.getByRole('button', { name: 'Open portaled child' }).click();
    const rawChild = layerPage.getByRole('dialog', { name: 'Raw child' });
    await rawChild.waitFor();
    assert.equal(await layerPage.locator('#portal-root').getAttribute('aria-hidden'), null);

    // Late background button appended into exposed #portal-root stays hidden from AT while Raw child remains discoverable (Sol R8 F3)
    await layerPage.evaluate(() => {
      const btn = document.createElement('button');
      btn.id = 'late-portal-host-bg';
      btn.textContent = 'Late portal host bg';
      document.getElementById('portal-root').append(btn);
    });
    assert.equal(await rawChild.count(), 1);
    assert.equal(await layerPage.getByRole('button', { name: 'Late portal host bg' }).count(), 0);
    await layerPage.evaluate(() => document.getElementById('late-portal-host-bg')?.remove());

    // Higher AlertDialog above Raw child re-hides #portal-root while open, then exposes Raw child on Escape (Neon R8 F1)
    await rawChild.getByRole('button', { name: 'Open confirm' }).click();
    const confirmDlg = layerPage.getByRole('alertdialog', { name: 'Confirm action' });
    await confirmDlg.waitFor();
    await layerPage.waitForFunction(() => document.querySelector('[role="alertdialog"]')?.style.pointerEvents === 'auto');
    assert.equal(await layerPage.locator('#portal-root').getAttribute('aria-hidden'), 'true');
    assert.equal(await rawChild.count(), 0);
    await layerPage.keyboard.press('Escape');
    await confirmDlg.waitFor({ state: 'detached' });
    assert.equal(await layerPage.locator('#portal-root').getAttribute('aria-hidden'), null);
    assert.equal(await rawChild.count(), 1);

    // Close lower M1 while NM1 + Panel + Raw child remain open -> #portal-root must NOT get stranded with aria-hidden="true"
    await layerPage.evaluate(() => window.setLayerFlag('m1', false));
    await layerPage.getByRole('dialog', { name: 'M1 modal' }).waitFor({ state: 'detached' });
    await layerPage.keyboard.press('Escape');
    await rawChild.waitFor({ state: 'detached' });
    assert.equal(await panelDlg.count(), 1);
    assert.equal(await layerPage.locator('#portal-root').getAttribute('aria-hidden'), 'true');

    // Close Panel -> #portal-root must have zero aria-hidden / data-aria-hidden left over NM1
    await layerPage.keyboard.press('Escape');
    await panelDlg.waitFor({ state: 'detached' });
    await settled(layerPage);
    assert.equal(await nm1Dlg.count(), 1);
    assert.equal(await layerPage.locator('#portal-root').getAttribute('aria-hidden'), null);
    assert.equal(await layerPage.locator('#portal-root').getAttribute('data-aria-hidden'), null);
    await layerPage.evaluate(() => window.setLayerFlag('nm1', false));
    await nm1Dlg.waitFor({ state: 'detached' });

    // Re-expand Panel: test Body Popover -> AlertDialog keeps Popover hidden while AlertDialog is open (Fable R8 F2)
    await layerPage.getByRole('button', { name: 'Expand CPU (%)' }).click();
    await panelDlg.waitFor();
    await panelDlg.getByRole('button', { name: 'Open body popover' }).click();
    const bodyPop = layerPage.locator('[data-body-pop][data-state="open"]');
    await bodyPop.waitFor();
    await bodyPop.getByRole('button', { name: 'Open confirm' }).click();
    await confirmDlg.waitFor();
    await layerPage.waitForFunction(() => document.querySelector('[role="alertdialog"]')?.style.pointerEvents === 'auto');
    assert.equal(await bodyPop.evaluate(el => !!el.closest('[aria-hidden="true"]')), true);
    assert.equal(await layerPage.getByRole('dialog', { name: 'Body popover' }).count(), 0);
    await layerPage.keyboard.press('Escape');
    await confirmDlg.waitFor({ state: 'detached' });
    await settled(layerPage);
    assert.equal(await bodyPop.evaluate(el => !el.closest('[aria-hidden="true"]')), true);
    await layerPage.keyboard.press('Escape');
    await bodyPop.waitFor({ state: 'detached' });

    // forceMount modeless raw RadixDialog transitioning data-state closed -> open (Sol R8 F2, R9 F1, R10 F1/F2)
    await panelDlg.getByRole('button', { name: 'Open force raw' }).click();
    const forceRawDlg = layerPage.locator('[data-force-raw][data-state="open"]');
    await forceRawDlg.waitFor();
    await forceRawDlg.getByRole('button', { name: 'Force raw action' }).click();
    assert.equal(await layerPage.evaluate(() => window.layerCounts.forceRaw), 1);
    assert.equal(await layerPage.locator('#portal-root').getAttribute('aria-hidden'), null);
    assert.equal(await panelDlg.count(), 1);
    // Focus trap must stay suspended inside Force raw rather than pulling back into panelDlg
    await layerPage.waitForTimeout(30);
    assert.equal(await layerPage.evaluate(() => document.activeElement?.textContent), 'Force raw action');
    for (let i = 0; i < 6; i++) {
      await layerPage.keyboard.press('Tab');
      assert.equal(await layerPage.evaluate(() => !!document.activeElement?.closest('[data-force-raw], .dashboard-panel-dialog')), true, 'modeless Tab forward stays in exposed surfaces');
    }
    await forceRawDlg.getByLabel('Force raw input').focus();
    for (let i = 0; i < 4; i++) {
      await layerPage.keyboard.press('Shift+Tab');
      assert.equal(await layerPage.evaluate(() => !!document.activeElement?.closest('[data-force-raw], .dashboard-panel-dialog')), true, 'modeless Shift+Tab stays in exposed surfaces');
    }
    // Programmatic .focus() on aria-hidden background button cannot hold focus or fire via Enter (Sol R10 F1)
    await forceRawDlg.getByLabel('Force raw input').focus();
    await layerPage.evaluate(() => {
      document.querySelector('main button')?.focus();
    });
    assert.equal(await layerPage.evaluate(() => !!document.activeElement?.closest('main')), false);
    await layerPage.keyboard.press('Enter');
    assert.equal(await layerPage.getByRole('dialog', { name: 'M1 modal' }).count(), 0);
    // Escape respects e.isTrusted onEscapeKeyDown cancellation, then closes Force raw on next Escape without closing panel (Sol R10 F2)
    await layerPage.evaluate(() => { window.cancelForceEscape = true; window.lastForceEscapeTrusted = false; });
    await layerPage.keyboard.press('Escape');
    await layerPage.waitForTimeout(50);
    assert.equal(await layerPage.evaluate(() => window.lastForceEscapeTrusted), true);
    assert.equal(await forceRawDlg.count(), 1);
    assert.equal(await panelDlg.count(), 1);
    await layerPage.evaluate(() => { window.cancelForceEscape = false; });
    await layerPage.keyboard.press('Escape');
    await layerPage.waitForFunction(() => document.querySelectorAll('#portal-root [data-force-raw][data-state="open"]').length === 0);
    assert.equal(await panelDlg.count(), 1);
    assert.equal(await layerPage.locator('#portal-root').getAttribute('aria-hidden'), 'true');

    // Sync/passive auto-focus on reopened Force raw input (useLayoutEffect & useEffect) must not be yanked back into panel (Neon R10 F2, Fable R10 F1)
    for (const mode of ['layout', 'effect']) {
      await layerPage.evaluate(m => { window.forceRawFocusMode = m; }, mode);
      await panelDlg.getByRole('button', { name: 'Open force raw' }).click();
      await forceRawDlg.waitFor();
      await layerPage.waitForTimeout(40);
      assert.equal(await layerPage.evaluate(() => document.activeElement?.getAttribute('aria-label')), 'Force raw input', `${mode} focus retained`);
      await layerPage.keyboard.press('Escape');
      await layerPage.waitForFunction(() => document.querySelectorAll('#portal-root [data-force-raw][data-state="open"]').length === 0);
    }
    await layerPage.evaluate(() => { window.forceRawFocusMode = null; });

    // Kept-alive Kiso Dialog reopening data-state closed -> open keeps keyboard focus & closes on Escape (Fable R8 F5, Sol R9 F1)
    await layerPage.evaluate(() => window.setLayerFlag('keepKiso', true));
    const keepKisoDlg = layerPage.getByRole('dialog', { name: 'Keep Kiso' });
    await keepKisoDlg.waitFor();
    await keepKisoDlg.getByRole('button', { name: 'Keep Kiso action' }).click();
    assert.equal(await layerPage.evaluate(() => window.layerCounts.keepKiso), 1);
    await layerPage.waitForTimeout(30);
    assert.equal(await layerPage.evaluate(() => document.activeElement?.textContent), 'Keep Kiso action');
    await layerPage.keyboard.press('Escape');
    await layerPage.waitForFunction(() => document.querySelector('.kiso-keep-closed')?.getAttribute('data-state') === 'closed');
    assert.equal(await panelDlg.count(), 1);

    // Closing kept-alive Keep Kiso over open Force raw restores focus to Force raw's last control (Sol R10 F3)
    await panelDlg.getByRole('button', { name: 'Open force raw' }).click();
    await forceRawDlg.waitFor();
    await forceRawDlg.getByRole('button', { name: 'Force raw action' }).click();
    assert.equal(await layerPage.evaluate(() => document.activeElement?.textContent), 'Force raw action');
    await layerPage.evaluate(() => window.setLayerFlag('keepKiso', true));
    await keepKisoDlg.waitFor();
    await layerPage.evaluate(() => new Promise(r => requestAnimationFrame(r)));
    await keepKisoDlg.getByRole('button', { name: 'Keep Kiso action' }).focus();
    assert.equal(await forceRawDlg.count(), 1);
    assert.equal(await layerPage.evaluate(() => document.activeElement?.textContent), 'Keep Kiso action');
    await layerPage.keyboard.press('Escape');
    await layerPage.waitForFunction(() => document.querySelector('.kiso-keep-closed')?.getAttribute('data-state') === 'closed');
    assert.equal(await forceRawDlg.count(), 1);
    await layerPage.waitForFunction(() => document.activeElement?.textContent === 'Force raw action');
    await layerPage.keyboard.press('Escape');
    await layerPage.waitForFunction(() => document.querySelectorAll('#portal-root [data-force-raw][data-state="open"]').length === 0);
    assert.equal(await panelDlg.count(), 1);
    await layerPage.waitForFunction(() => document.activeElement?.closest('.dashboard-panel-dialog') !== null);

    // Sol R11 F2: with kept-alive Keep Kiso still in DOM as closed, Tab/Shift+Tab wrap cleanly within panelDlg (no escape to focus guard)
    await panelDlg.getByRole('button', { name: 'Close' }).focus();
    await layerPage.keyboard.press('Shift+Tab');
    assert.equal(await layerPage.evaluate(() => !!document.activeElement?.closest('.dashboard-panel-dialog') && !document.activeElement.hasAttribute('data-radix-focus-guard')), true);
    await layerPage.keyboard.press('Tab');
    assert.equal(await layerPage.evaluate(() => document.activeElement?.getAttribute('aria-label')), 'Close');

    // Sol R11 F3 / Sol R12 F1 / Neon R12 F3: consumer window & late document-capture Escape vetoes cancel Escape even with kept-alive closed upper layer
    await layerPage.evaluate(() => {
      window.__vetoHandler = e => { if (e.key === 'Escape') e.preventDefault(); };
      window.addEventListener('keydown', window.__vetoHandler, { capture: true });
    });
    await layerPage.keyboard.press('Escape');
    await layerPage.waitForTimeout(40);
    assert.equal(await panelDlg.count(), 1);
    await layerPage.evaluate(() => {
      window.removeEventListener('keydown', window.__vetoHandler, { capture: true });
      document.addEventListener('keydown', window.__vetoHandler, { capture: true });
    });
    await layerPage.keyboard.press('Escape');
    await layerPage.waitForTimeout(40);
    assert.equal(await panelDlg.count(), 1);
    await layerPage.evaluate(() => {
      document.removeEventListener('keydown', window.__vetoHandler, { capture: true });
      delete window.__vetoHandler;
    });
    // Fable R12 F2: hidden static background element with role="tooltip" (not Radix delayed-open/instant-open) does not block panel Escape
    await layerPage.evaluate(() => {
      const tip = document.createElement('div');
      tip.id = 'static-hidden-tooltip';
      tip.setAttribute('role', 'tooltip');
      tip.hidden = true;
      tip.textContent = 'Static hidden tip';
      document.body.append(tip);
    });
    await layerPage.keyboard.press('Escape');
    await panelDlg.waitFor({ state: 'detached' });
    await layerPage.evaluate(() => document.getElementById('static-hidden-tooltip')?.remove());
    await expandBtn.evaluate(el => el.click());
    await panelDlg.waitFor();

    // Global sibling raw modal, modeless dialog, and popover outside DashboardGrid (Fable R8 F1)
    for (const spec of [
      { key: 'globalModal', action: 'Global modal action', title: 'Global raw modal', scroller: 'globalModal' },
      { key: 'globalModeless', action: 'Global modeless action', title: 'Global raw modeless', scroller: 'globalModeless' },
      { key: 'globalPopover', action: 'Global popover action', label: 'Global raw popover', scroller: 'globalPopover' },
    ]) {
      await layerPage.evaluate(k => window.setLayerFlag(k, true), spec.key);
      const loc = spec.title ? layerPage.getByRole('dialog', { name: spec.title }) : layerPage.getByRole('dialog', { name: spec.label });
      await loc.waitFor();
      await loc.getByRole('button', { name: spec.action }).click();
      assert.equal(await layerPage.evaluate(k => window.layerCounts[k], spec.key), 1, `${spec.key} action`);
      const scroller = loc.locator(`[data-layer-scroller="${spec.scroller}"]`);
      const box = await scroller.boundingBox();
      await layerPage.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
      await layerPage.mouse.wheel(0, 200);
      await layerPage.waitForFunction(s => (document.querySelector(`[data-layer-scroller="${s}"]`)?.scrollTop ?? 0) > 0, spec.scroller);
      await layerPage.keyboard.press('Escape');
      await loc.waitFor({ state: 'detached' });
      assert.equal(await panelDlg.count(), 1, `${spec.key} left panel open`);
    }

    // Fable R13 F3: kept-mounted Keep Kiso and forceMount Force raw reopening above globalModeless or bodyPop close alone on Escape
    await layerPage.evaluate(() => window.setLayerFlag('globalModeless', true));
    const globalModelessDlg = layerPage.getByRole('dialog', { name: 'Global raw modeless' });
    await globalModelessDlg.waitFor();
    for (let cycle = 0; cycle < 2; cycle++) {
      await layerPage.evaluate(() => window.setLayerFlag('keepKiso', true));
      await keepKisoDlg.waitFor();
      await layerPage.keyboard.press('Escape');
      await layerPage.waitForFunction(() => {
        const el = document.querySelector('.kiso-keep-closed');
        return !el || el.getAttribute('data-state') === 'closed';
      });
      assert.equal(await globalModelessDlg.count(), 1);
    }
    for (let cycle = 0; cycle < 2; cycle++) {
      await layerPage.evaluate(() => window.setForceRawOpen(true));
      await forceRawDlg.waitFor();
      await layerPage.keyboard.press('Escape');
      await layerPage.waitForFunction(() => document.querySelectorAll('#portal-root [data-force-raw][data-state="open"]').length === 0);
      assert.equal(
        await layerPage.locator('#portal-root [data-force-raw][data-state="closed"]').count(),
        await layerPage.locator('#portal-root [data-force-raw]').count(),
      );
      assert.ok(await layerPage.locator('#portal-root [data-force-raw]').count() >= 1);
      assert.equal(await globalModelessDlg.count(), 1);
    }
    await layerPage.keyboard.press('Escape');
    await globalModelessDlg.waitFor({ state: 'detached' });
    assert.equal(await panelDlg.count(), 1);

    await panelDlg.getByRole('button', { name: 'Open body popover' }).click();
    await bodyPop.waitFor();
    for (let cycle = 0; cycle < 2; cycle++) {
      await layerPage.evaluate(() => window.setLayerFlag('keepKiso', true));
      await keepKisoDlg.waitFor();
      await layerPage.keyboard.press('Escape');
      await layerPage.waitForFunction(() => {
        const el = document.querySelector('.kiso-keep-closed');
        return !el || el.getAttribute('data-state') === 'closed';
      });
      assert.equal(await bodyPop.count(), 1);
    }
    for (let cycle = 0; cycle < 2; cycle++) {
      await layerPage.evaluate(() => window.setForceRawOpen(true));
      await forceRawDlg.waitFor();
      await layerPage.keyboard.press('Escape');
      await layerPage.waitForFunction(() => document.querySelectorAll('#portal-root [data-force-raw][data-state="open"]').length === 0);
      assert.equal(
        await layerPage.locator('#portal-root [data-force-raw][data-state="closed"]').count(),
        await layerPage.locator('#portal-root [data-force-raw]').count(),
      );
      assert.ok(await layerPage.locator('#portal-root [data-force-raw]').count() >= 1);
      assert.equal(await bodyPop.count(), 1);
    }
    await layerPage.keyboard.press('Escape');
    await bodyPop.waitFor({ state: 'detached' });
    assert.equal(await panelDlg.count(), 1);
  } finally { await layerPage.close(); }

  // 3. Raw parent modal inside #portal-root -> Panel -> Raw child in #portal-root -> AlertDialog -> close all (Fable R8 F3)
  const rawParentPage = await open({ width: 1100, height: 800 }, 'layers=1&rawParent=1');
  try {
    await rawParentPage.getByRole('button', { name: 'Open raw parent' }).click();
    const parentDlg = rawParentPage.getByRole('dialog', { name: 'Parent' });
    await parentDlg.waitFor();
    await rawParentPage.getByRole('button', { name: 'Expand CPU (%)' }).click();
    const panelDlg = rawParentPage.locator('.dashboard-panel-dialog');
    await panelDlg.waitFor();
    await panelDlg.getByRole('button', { name: 'Open portaled child' }).click();
    const rawChild = rawParentPage.getByRole('dialog', { name: 'Raw child' });
    await rawChild.waitFor();
    await rawChild.getByRole('button', { name: 'Open confirm' }).click();
    const confirmDlg = rawParentPage.getByRole('alertdialog', { name: 'Confirm action' });
    await confirmDlg.waitFor();
    await rawParentPage.waitForFunction(() => document.querySelector('[role="alertdialog"]')?.style.pointerEvents === 'auto');
    assert.equal(await rawParentPage.locator('#portal-root').getAttribute('aria-hidden'), 'true');
    await rawParentPage.keyboard.press('Escape');
    await confirmDlg.waitFor({ state: 'detached' });
    await rawParentPage.keyboard.press('Escape');
    await rawChild.waitFor({ state: 'detached' });
    await rawParentPage.keyboard.press('Escape');
    await panelDlg.waitFor({ state: 'detached' });
    assert.equal(await rawParentPage.locator('#portal-root').getAttribute('aria-hidden'), null);
    assert.equal(await parentDlg.count(), 1);
    await focusReturns(rawParentPage, 'Expand CPU (%)');
    await rawParentPage.locator('[role="tooltip"]').waitFor();
    await rawParentPage.keyboard.press('Escape');
    await rawParentPage.locator('[role="tooltip"]').waitFor({ state: 'detached' });
    await rawParentPage.keyboard.press('Escape');
    await parentDlg.waitFor({ state: 'detached' });
  } finally { await rawParentPage.close(); }

  // 4. Portal host attached dynamically to document.body after panel expands (Sol R9 F3)
  const lateHostPage = await open({ width: 1100, height: 800 }, 'layers=1&lateHost=1');
  try {
    await lateHostPage.getByRole('button', { name: 'Expand CPU (%)' }).click();
    const panelDlg = lateHostPage.locator('.dashboard-panel-dialog');
    await panelDlg.waitFor();
    assert.equal(await lateHostPage.locator('#late-portal-host').count(), 0);

    await lateHostPage.evaluate(() => { window.attachLatePortalHost(); });
    assert.equal(await lateHostPage.locator('#late-portal-host').getAttribute('aria-hidden'), 'true');
    assert.equal(await lateHostPage.getByRole('button', { name: 'Late host bg', exact: true }).count(), 0);

    await lateHostPage.evaluate(() => window.setLayerFlag('lateHostOpen', true));
    const lateHostDlg = lateHostPage.getByRole('dialog', { name: 'Late host modeless' });
    await lateHostDlg.waitFor();
    assert.equal(await lateHostPage.locator('#late-portal-host').getAttribute('aria-hidden'), null);
    assert.equal(await lateHostDlg.count(), 1);
    assert.equal(await lateHostPage.getByRole('button', { name: 'Late host bg', exact: true }).count(), 0);

    await lateHostDlg.getByRole('button', { name: 'Late host action' }).click();
    assert.equal(await lateHostPage.evaluate(() => window.layerCounts.lateHostAction), 1);
    assert.equal(await lateHostPage.evaluate(() => !!document.activeElement?.closest('[data-late-host-dlg]')), true);

    await lateHostPage.evaluate(() => {
      const b2 = document.createElement('button');
      b2.type = 'button';
      b2.textContent = 'Late host bg 2';
      document.getElementById('late-portal-host').append(b2);
    });
    assert.equal(await lateHostPage.getByRole('button', { name: 'Late host bg 2', exact: true }).count(), 0);

    // Sol R11 F2: fresh modeless dialog Tab/Shift+Tab crosses seamlessly between Late host modeless and panelDlg
    await lateHostDlg.getByRole('button', { name: 'Close late host' }).focus();
    await lateHostPage.keyboard.press('Tab');
    assert.equal(await lateHostPage.evaluate(() => document.activeElement?.getAttribute('aria-label')), 'Close');
    await lateHostPage.keyboard.press('Shift+Tab');
    assert.equal(await lateHostPage.evaluate(() => document.activeElement?.textContent), 'Close late host');
    await lateHostDlg.getByRole('button', { name: 'Late host action' }).focus();
    await lateHostPage.keyboard.press('Shift+Tab');
    assert.equal(await lateHostPage.evaluate(() => !!document.activeElement?.closest('.dashboard-panel-dialog')), true);
    await lateHostPage.keyboard.press('Tab');
    assert.equal(await lateHostPage.evaluate(() => document.activeElement?.textContent), 'Late host action');

    // Sol R11 F1 & Neon R11 F2: disabling or removing saved focus target still blocks background .focus() & Enter on #late-portal-host
    await lateHostPage.evaluate(() => {
      window.__lateBgHits = 0;
      for (const b of document.querySelectorAll('#late-portal-host > button')) {
        b.addEventListener('click', () => { window.__lateBgHits++; });
      }
      const actionBtn = Array.from(document.querySelectorAll('[data-late-host-dlg] button')).find(b => b.textContent === 'Late host action');
      const closeBtn = Array.from(document.querySelectorAll('[data-late-host-dlg] button')).find(b => b.textContent === 'Close late host');
      if (actionBtn) actionBtn.disabled = true;
      document.querySelector('#late-portal-host > button')?.focus();
      window.__afterActionDisable = document.activeElement?.textContent;
      if (closeBtn) closeBtn.disabled = true;
      document.querySelector('#late-portal-host > button')?.focus();
    });
    assert.equal(await lateHostPage.evaluate(() => window.__afterActionDisable), 'Close late host');
    assert.equal(await lateHostPage.evaluate(() => ['Late host bg', 'Late host bg 2'].includes(document.activeElement?.textContent ?? '')), false);
    assert.equal(await lateHostPage.evaluate(() => !!document.activeElement?.closest('[data-late-host-dlg]')), true);
    await lateHostPage.keyboard.press('Enter');
    await lateHostPage.evaluate(() => {
      const actionBtn = Array.from(document.querySelectorAll('[data-late-host-dlg] button')).find(b => b.textContent === 'Late host action');
      actionBtn?.remove();
      document.querySelector('#late-portal-host > button')?.focus();
    });
    assert.equal(await lateHostPage.evaluate(() => ['Late host bg', 'Late host bg 2'].includes(document.activeElement?.textContent ?? '')), false);
    assert.equal(await lateHostPage.evaluate(() => !!document.activeElement?.closest('[data-late-host-dlg]')), true);
    await lateHostPage.keyboard.press('Enter');
    assert.equal(await lateHostPage.evaluate(() => window.__lateBgHits), 0);
    await lateHostPage.evaluate(() => {
      const closeBtn = Array.from(document.querySelectorAll('[data-late-host-dlg] button')).find(b => b.textContent === 'Close late host');
      if (closeBtn) closeBtn.disabled = false;
    });

    // Tab / Shift+Tab / .focus() with open late-host modeless overlay cannot reach Late host bg buttons (Sol R10 F1)
    for (let i = 0; i < 4; i++) {
      await lateHostPage.keyboard.press('Tab');
      assert.equal(await lateHostPage.evaluate(() => !!document.activeElement?.closest('[data-late-host-dlg], .dashboard-panel-dialog')), true, 'lateHost Tab forward');
    }
    for (let i = 0; i < 4; i++) {
      await lateHostPage.keyboard.press('Shift+Tab');
      assert.equal(await lateHostPage.evaluate(() => !!document.activeElement?.closest('[data-late-host-dlg], .dashboard-panel-dialog')), true, 'lateHost Shift+Tab');
    }
    await lateHostPage.evaluate(() => {
      document.querySelector('#late-portal-host > button')?.focus();
    });
    assert.equal(await lateHostPage.evaluate(() => ['Late host bg', 'Late host bg 2'].includes(document.activeElement?.textContent ?? '')), false);
    assert.equal(await lateHostPage.evaluate(() => !!document.activeElement?.closest('[data-late-host-dlg], .dashboard-panel-dialog')), true);

    await lateHostPage.keyboard.press('Escape');
    await lateHostDlg.waitFor({ state: 'detached' });
    assert.equal(await panelDlg.count(), 1);
    assert.equal(await lateHostPage.locator('#late-portal-host').getAttribute('aria-hidden'), 'true');
    assert.equal(await lateHostPage.getByRole('button', { name: 'Late host bg', exact: true }).count(), 0);
    assert.equal(await lateHostPage.getByRole('button', { name: 'Late host bg 2', exact: true }).count(), 0);

    await lateHostPage.keyboard.press('Escape');
    await panelDlg.waitFor({ state: 'detached' });
    assert.equal(await lateHostPage.locator('#late-portal-host').getAttribute('aria-hidden'), null);
    assert.equal(await lateHostPage.getByRole('button', { name: 'Late host bg', exact: true }).count(), 1);
    assert.equal(await lateHostPage.getByRole('button', { name: 'Late host bg 2', exact: true }).count(), 1);
  } finally { await lateHostPage.close(); }
});

test('Expanded DashboardPanel preserves Tab handlers, ScopeSwitcher keyboard navigation, and closes open Kiso Tooltip before panel', async () => {
  // 1. Desktop: hover Expand tooltip + V + Escape, real open Kiso Tooltip Escape, panel/AlertDialog/Dialog/Popover Tab interop, static menubar, and standard ScopeSwitcher
  const page = await open({ width: 1200, height: 800 }, 'tabInterop=1');
  try {
    // Fable R13 F1 / R14 F5: hover Expand trigger until tooltip opens, send back-to-back V + Escape with zero pause -> panel closes with no open tooltip; also verify hover background pane tooltip -> V -> Escape ignores aria-hidden tooltip
    const expandBtn = page.getByRole('button', { name: 'Expand CPU (%)' });
    await expandBtn.hover();
    const openTooltip = page.locator('[data-slot="tooltip-content"][data-state="instant-open"], [data-slot="tooltip-content"][data-state="delayed-open"]');
    await openTooltip.waitFor();
    await page.evaluate(() => {
      window.__panelTransitions = { mounted: false, detached: false };
      if (document.querySelector('.dashboard-panel-dialog')) window.__panelTransitions.mounted = true;
      window.__panelObserver = new MutationObserver(() => {
        const present = Boolean(document.querySelector('.dashboard-panel-dialog'));
        if (present) window.__panelTransitions.mounted = true;
        else if (window.__panelTransitions.mounted) window.__panelTransitions.detached = true;
      });
      window.__panelObserver.observe(document.body, { childList: true, subtree: true });
    });
    await page.keyboard.press('v');
    await page.keyboard.press('Escape');
    const panelDlg = page.locator('.dashboard-panel-dialog');
    await panelDlg.waitFor({ state: 'detached' });
    const panelTransitions = await page.evaluate(() => {
      window.__panelObserver?.disconnect();
      delete window.__panelObserver;
      const res = window.__panelTransitions;
      delete window.__panelTransitions;
      return res;
    });
    assert.deepEqual(panelTransitions, { mounted: true, detached: true });
    assert.equal(await openTooltip.count(), 0);

    await page.getByRole('button', { name: 'Panel tooltip trigger' }).hover();
    await openTooltip.waitFor();
    await page.keyboard.press('v');
    await panelDlg.waitFor();
    await page.waitForFunction(() => !!document.querySelector('[data-slot="tooltip-content"][data-state="instant-open"], [data-slot="tooltip-content"][data-state="delayed-open"]')?.closest('[aria-hidden="true"]'));
    await page.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))));
    await page.keyboard.press('Escape');
    await panelDlg.waitFor({ state: 'detached' });

    await expandBtn.click();
    await panelDlg.waitFor();

    // Open real Kiso Tooltip inside panel and press Escape -> tooltip closes alone while panel remains open
    await panelDlg.getByRole('button', { name: 'Panel tooltip trigger' }).hover();
    await page.locator('[data-slot="tooltip-content"][data-state="instant-open"], [data-slot="tooltip-content"][data-state="delayed-open"]').waitFor();
    await page.keyboard.press('Escape');
    await page.waitForFunction(() => !document.querySelector('[data-slot="tooltip-content"][data-state="instant-open"], [data-slot="tooltip-content"][data-state="delayed-open"]'));
    assert.equal(await panelDlg.count(), 1);

    // Panel last-tabbable <textarea> with preventDefault() (with and without stopPropagation()) keeps focus on Tab, uncanceled wraps to Close (Sol R12 F2, Neon R12 F1)
    await page.evaluate(() => window.setShowPanelTextarea(true));
    const panelArea = panelDlg.getByLabel('Panel custom tab textarea');
    await panelArea.waitFor();
    for (const stop of [true, false]) {
      await page.evaluate(s => { window.__cancelPanelTab = true; window.__stopPanelTab = s; }, stop);
      await panelArea.focus();
      await page.keyboard.press('Tab');
      assert.equal(await page.evaluate(() => document.activeElement?.getAttribute('aria-label')), 'Panel custom tab textarea');
    }
    await page.evaluate(() => { window.__cancelPanelTab = false; window.__stopPanelTab = false; });
    await panelArea.focus();
    await page.keyboard.press('Tab');
    assert.equal(await page.evaluate(() => document.activeElement?.getAttribute('aria-label')), 'Close');
    await page.evaluate(() => window.setShowPanelTextarea(false));

    // Single-surface expanded panel ending with checked radio followed by unchecked radio wraps Tab cleanly to Close (Sol R15 F1)
    await page.evaluate(() => window.setShowTrailingRadios(true));
    const trailingRadioA = panelDlg.getByLabel('Trailing radio A');
    await trailingRadioA.waitFor();
    await trailingRadioA.focus();
    await page.keyboard.press('Tab');
    assert.equal(await page.evaluate(() => document.activeElement?.getAttribute('aria-label')), 'Close');
    await page.evaluate(() => window.setShowTrailingRadios(false));

    // Higher 2-tabbable AlertDialog <textarea> calling preventDefault() alone AND preventDefault() + stopPropagation() keeps focus on Tab, uncanceled wraps inside AlertDialog (Sol R13 F3, Neon R12 F1)
    await panelDlg.getByRole('button', { name: 'Open interop alert' }).click();
    const alertDlg = page.getByRole('alertdialog', { name: 'Interop alert' });
    await alertDlg.waitFor();
    const alertArea = alertDlg.getByLabel('Alert custom tab textarea');
    for (const stop of [false, true]) {
      await page.evaluate(s => { window.__cancelAlertTab = true; window.__stopAlertTab = s; }, stop);
      await alertArea.focus();
      await page.keyboard.press('Tab');
      assert.equal(await page.evaluate(() => document.activeElement?.getAttribute('aria-label')), 'Alert custom tab textarea');
    }
    await page.evaluate(() => { window.__cancelAlertTab = false; window.__stopAlertTab = false; });
    await page.keyboard.press('Tab');
    assert.equal(await page.evaluate(() => document.activeElement?.textContent), 'Cancel interop alert');
    await page.keyboard.press('Escape');
    await alertDlg.waitFor({ state: 'detached' });
    await exited(page);

    // Sol R13 F1 + Fable R13 F2: 1-button sibling modeless Kiso Dialog respects preventDefault() on Tab/Shift+Tab, uncanceled crosses, and static role="menubar" does not block Tab
    await page.evaluate(() => window.setSingleSiblingOpen(true));
    const singleDlg = page.getByRole('dialog', { name: 'Single sibling' });
    await singleDlg.waitFor();
    const singleBtn = singleDlg.getByRole('button', { name: 'Single sibling action' });
    for (const stop of [false, true]) {
      await page.evaluate(s => { window.__cancelSingleDialogTab = true; window.__stopSingleDialogTab = s; }, stop);
      for (const key of ['Tab', 'Shift+Tab']) {
        await singleBtn.focus();
        await page.keyboard.press(key);
        assert.equal(await page.evaluate(() => document.activeElement?.textContent), 'Single sibling action', `1-button Dialog ${key} stop=${stop}`);
      }
    }
    await page.evaluate(() => { window.__cancelSingleDialogTab = false; window.__stopSingleDialogTab = false; });
    await settled(page);
    await singleBtn.focus();
    await page.keyboard.press('Tab');
    assert.equal(await page.evaluate(() => document.activeElement?.getAttribute('aria-label')), 'Close');
    await page.keyboard.press('Shift+Tab');
    assert.equal(await page.evaluate(() => document.activeElement?.textContent), 'Single sibling action');

    await page.evaluate(() => window.setShowStaticMenubar(true));
    const staticMenuItem = panelDlg.getByRole('menuitem', { name: 'Static menu action' });
    await staticMenuItem.waitFor();
    await staticMenuItem.focus();
    await page.keyboard.press('Tab');
    assert.equal(await page.evaluate(() => document.activeElement?.textContent), 'Single sibling action');
    await page.evaluate(() => { window.setShowStaticMenubar(false); window.setSingleSiblingOpen(false); });
    await singleDlg.waitFor({ state: 'detached' });

    // Sol R13 F2: modeless Kiso Popovers (default & sticky onFocusOutside) let uncanceled Tab/Shift+Tab leave for panel and respect preventDefault()
    await panelDlg.getByRole('button', { name: 'Open interop popover' }).click();
    const interopPop = page.locator('[data-interop-popover][data-state="open"]');
    await interopPop.waitFor();
    await interopPop.getByRole('button', { name: 'Interop pop last' }).focus();
    await page.keyboard.press('Tab');
    assert.equal(await page.evaluate(() => document.activeElement?.getAttribute('aria-label')), 'Close');
    await panelDlg.getByRole('button', { name: 'Open interop popover' }).click();
    await interopPop.waitFor();
    await interopPop.getByRole('button', { name: 'Interop pop first' }).focus();
    await page.keyboard.press('Shift+Tab');
    assert.equal(await page.evaluate(() => !!document.activeElement?.closest('.dashboard-panel-dialog') && !document.activeElement?.closest('[data-interop-popover]')), true);

    await panelDlg.getByRole('button', { name: 'Open sticky interop popover' }).click();
    const stickyInteropPop = page.locator('[data-sticky-interop-popover][data-state="open"]');
    await stickyInteropPop.waitFor();
    await stickyInteropPop.getByRole('button', { name: 'Sticky pop last' }).focus();
    await page.keyboard.press('Tab');
    assert.equal(await page.evaluate(() => document.activeElement?.getAttribute('aria-label')), 'Close');
    await stickyInteropPop.getByRole('button', { name: 'Sticky pop first' }).focus();
    await page.keyboard.press('Shift+Tab');
    assert.equal(await page.evaluate(() => document.activeElement?.textContent), 'Open single textarea popover');
    await page.evaluate(() => { window.__cancelStickyPopTab = true; });
    await stickyInteropPop.getByRole('button', { name: 'Sticky pop last' }).focus();
    await page.keyboard.press('Tab');
    assert.equal(await page.evaluate(() => document.activeElement?.textContent), 'Sticky pop last');
    await page.evaluate(() => { window.__cancelStickyPopTab = false; });
    await page.keyboard.press('Escape');
    await stickyInteropPop.waitFor({ state: 'detached' });

    // Sol R14 F1: 1-button sibling modeless RAW Radix Dialog respects preventDefault() alone on Tab/Shift+Tab, and uncanceled crosses to panel
    await page.evaluate(() => window.setRawSingleOpen(true));
    const rawSingleDlg = page.getByRole('dialog', { name: 'Raw single sibling' });
    await rawSingleDlg.waitFor();
    const rawSingleBtn = rawSingleDlg.getByRole('button', { name: 'Raw single action' });
    await page.evaluate(() => { window.__cancelRawSingleTab = true; });
    for (const key of ['Tab', 'Shift+Tab']) {
      await rawSingleBtn.focus();
      await page.keyboard.press(key);
      assert.equal(await page.evaluate(() => document.activeElement?.textContent), 'Raw single action', `raw 1-button Dialog ${key} veto`);
    }
    await page.evaluate(() => { window.__cancelRawSingleTab = false; });
    await rawSingleBtn.focus();
    await page.keyboard.press('Tab');
    assert.equal(await page.evaluate(() => document.activeElement?.getAttribute('aria-label')), 'Close');
    await rawSingleBtn.focus();
    await page.keyboard.press('Shift+Tab');
    assert.equal(await page.evaluate(() => document.activeElement?.textContent), 'Open single textarea popover');
    await page.evaluate(() => window.setRawSingleOpen(false));
    await rawSingleDlg.waitFor({ state: 'detached' });

    // Sol R14 F2: modeless Dialog or sticky Popover with ONLY 1 <textarea> allows uncanceled Tab/Shift+Tab to leave and respects preventDefault() alone
    await page.evaluate(() => window.setSingleAreaDialogOpen(true));
    const singleAreaDlg = page.getByRole('dialog', { name: 'Single textarea dialog' });
    await singleAreaDlg.waitFor();
    const singleDlgArea = singleAreaDlg.getByLabel('Single dialog textarea');
    await page.evaluate(() => { window.__cancelSingleAreaDialogTab = false; });
    await singleDlgArea.focus();
    await page.keyboard.press('Tab');
    assert.equal(await page.evaluate(() => document.activeElement?.getAttribute('aria-label')), 'Close');
    await singleDlgArea.focus();
    await page.keyboard.press('Shift+Tab');
    assert.equal(await page.evaluate(() => document.activeElement?.textContent), 'Open single textarea popover');
    await page.evaluate(() => { window.__cancelSingleAreaDialogTab = true; });
    for (const key of ['Tab', 'Shift+Tab']) {
      await singleDlgArea.focus();
      await page.keyboard.press(key);
      assert.equal(await page.evaluate(() => document.activeElement?.getAttribute('aria-label')), 'Single dialog textarea', `single-textarea Dialog ${key} veto`);
    }
    await page.evaluate(() => { window.__cancelSingleAreaDialogTab = false; window.setSingleAreaDialogOpen(false); });
    await singleAreaDlg.waitFor({ state: 'detached' });

    await panelDlg.getByRole('button', { name: 'Open single textarea popover' }).click();
    const singleAreaPop = page.locator('[data-single-area-popover][data-state="open"]');
    await singleAreaPop.waitFor();
    const singlePopArea = singleAreaPop.getByLabel('Single popover textarea');
    await page.evaluate(() => { window.__cancelSingleAreaPopTab = false; });
    await singlePopArea.focus();
    await page.keyboard.press('Tab');
    assert.equal(await page.evaluate(() => document.activeElement?.getAttribute('aria-label')), 'Close');
    await singlePopArea.focus();
    await page.keyboard.press('Shift+Tab');
    assert.equal(await page.evaluate(() => document.activeElement?.textContent), 'Open single textarea popover');
    await page.evaluate(() => { window.__cancelSingleAreaPopTab = true; });
    for (const key of ['Tab', 'Shift+Tab']) {
      await singlePopArea.focus();
      await page.keyboard.press(key);
      assert.equal(await page.evaluate(() => document.activeElement?.getAttribute('aria-label')), 'Single popover textarea', `single-textarea Popover ${key} veto`);
    }
    await page.evaluate(() => { window.__cancelSingleAreaPopTab = false; });
    await page.keyboard.press('Escape');
    await singleAreaPop.waitFor({ state: 'detached' });

    // Standard Kiso ScopeSwitcher segment popover: Tab moves past ScopeSwitcher to #after-scope-btn, Shift+Tab returns to segment trigger (Neon R12 F1)
    const projectTrigger = panelDlg.getByRole('button', { name: /Project/ });
    await projectTrigger.click();
    const projectPopover = page.locator('[data-slot="scope-segment-content"][data-state="open"]');
    await projectPopover.waitFor();
    await projectPopover.getByRole('link', { name: 'Project settings' }).focus();
    await page.keyboard.press('Tab');
    await page.waitForFunction(() => document.activeElement?.id === 'after-scope-btn');
    await projectTrigger.click();
    await projectPopover.waitFor();
    await page.keyboard.press('Shift+Tab');
    await page.waitForFunction(() => document.activeElement?.classList.contains('scope-trigger') && document.activeElement?.textContent === 'Checkout');
  } finally { await page.close(); }

  // 2. Narrow compact ScopeSwitcher: Tab past last control focuses #after-scope-btn, Shift+Tab returns to .scope-compact (Neon R12 F1)
  const narrowPage = await open({ width: 390, height: 800 }, 'tabInterop=1');
  try {
    await narrowPage.getByRole('button', { name: 'Expand CPU (%)' }).click();
    const panelDlg = narrowPage.locator('.dashboard-panel-dialog');
    await panelDlg.waitFor();
    const compactBtn = panelDlg.locator('.scope-compact');
    await compactBtn.click();
    const levelsPop = narrowPage.locator('.scope-popover[data-state="open"]');
    await levelsPop.waitFor();
    await levelsPop.getByRole('button', { name: /Project/ }).focus();
    await narrowPage.keyboard.press('Tab');
    await narrowPage.waitForFunction(() => document.activeElement?.id === 'after-scope-btn');
    await compactBtn.click();
    await levelsPop.waitFor();
    await levelsPop.getByRole('button', { name: /Organization/ }).focus();
    await narrowPage.keyboard.press('Shift+Tab');
    await narrowPage.waitForFunction(() => document.activeElement?.classList.contains('scope-compact'));
  } finally { await narrowPage.close(); }
});
