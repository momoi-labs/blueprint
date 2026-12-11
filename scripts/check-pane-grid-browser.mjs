import assert from 'node:assert/strict';
import { before, after, test } from 'node:test';
import { mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import { resolveBrowserEngine } from './lib/test-runtime.mjs';
const playwright = await import(process.env.PLAYWRIGHT_MODULE || 'playwright');
const engine = resolveBrowserEngine();
const server = await createServer({ root: fileURLToPath(new URL('../', import.meta.url)), configFile: false, logLevel: 'error', server: { host: '127.0.0.1', port: 0 } });
let browser, url;
before(async () => { await server.listen(); url = `http://127.0.0.1:${server.httpServer.address().port}/scripts/fixtures/pane-grid.html`; browser = await playwright[engine].launch(); if (process.env.SCREENSHOT_DIR) await mkdir(process.env.SCREENSHOT_DIR, { recursive: true }); });
after(async () => { await browser?.close(); await server.close(); });
async function open(query = '', options = {}) {
  const pageOptions = { viewport: { width: 1400, height: 1000 }, ...options };
  if (engine === 'firefox') delete pageOptions.isMobile;
  const page = await browser.newPage(pageOptions);
  page.setDefaultTimeout(5000);
  await page.route('https://fonts.googleapis.com/**', route => route.abort());
  await page.goto(`${url}?${query}`);
  if (!query.includes('hidden')) {
    if (query.includes('static')) await page.locator('[data-pane-id="url"]').waitFor();
    else await page.getByRole('separator', { name: 'Resize Public URL' }).or(page.getByRole('button', { name: 'Move Public URL' })).first().waitFor();
  }
  return page;
}
const rows = page => page.evaluate(() => window.paneLayout?.rows ?? null);
const size = (page, id) => page.locator(`[data-pane-id="${id}"]`).evaluate(el => parseInt(el.style.getPropertyValue('--s'), 10));
const line = (page, id) => page.locator(`[data-pane-id="${id}"]`).evaluate(el => parseInt(el.style.getPropertyValue('--r'), 10));
async function drag(page, locator, dx, dy = 0) {
  const box = await locator.boundingBox();
  const vw = page.viewportSize()?.width ?? 1400;
  const clampX = x => engine === 'firefox' ? Math.max(2, Math.min(vw - 2, x)) : x;
  await page.mouse.move(box.x + Math.min(20, box.width / 2), box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(clampX(box.x + 20 + dx / 2), box.y + box.height / 2 + dy / 2, { steps: 4 });
  await page.mouse.move(clampX(box.x + 20 + dx), box.y + box.height / 2 + dy, { steps: 4 });
  await page.mouse.up();
}
async function dragTo(page, locator, x, y) {
  const box = await locator.boundingBox();
  await page.mouse.move(box.x + 20, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move((box.x + x) / 2, (box.y + y) / 2, { steps: 4 });
  await page.mouse.move(x, y, { steps: 4 });
  await page.mouse.up();
}

test('Rows come from newRow and a pane grows into the free columns only', async () => {
  const page = await open();
  try {
    const separator = page.getByRole('separator', { name: 'Resize Public URL' });
    assert.deepEqual(await separator.evaluate(el => [el.getAttribute('aria-valuemin'), el.getAttribute('aria-valuenow'), el.getAttribute('aria-valuemax')]), ['3', '6', '8']);
    await drag(page, separator, 900);
    assert.equal(await size(page, 'url'), 8);
    await drag(page, separator, -2000);
    assert.equal(await size(page, 'url'), 3);
    await separator.focus();
    await page.keyboard.press('End');
    assert.equal(await size(page, 'url'), 8);
    await page.keyboard.press('ArrowLeft');
    assert.equal(await size(page, 'url'), 7);
    assert.deepEqual(await rows(page), [['url', 'listener'], ['start'], ['packages', 'variables'], ['health', 'routes']]);
    assert.equal(await page.evaluate(() => window.paneLayout.sizes.url), 7);
    assert.equal(await page.getByRole('separator', { name: 'Resize Start command' }).getAttribute('aria-disabled'), null);
    assert.equal(await page.getByRole('separator', { name: 'Resize Listener' }).getAttribute('aria-valuemax'), '5');
    const [urlBox, listenerBox, startBox] = await Promise.all(['url', 'listener', 'start'].map(id => page.locator(`[data-pane-id="${id}"]`).boundingBox()));
    assert.equal(Math.round(startBox.y - listenerBox.y - listenerBox.height), Math.round(listenerBox.x - urlBox.x - urlBox.width));
    if (process.env.SCREENSHOT_DIR) await page.screenshot({ path: `${process.env.SCREENSHOT_DIR}/pane-grid.png`, fullPage: true });
  } finally { await page.close(); }
});

test('Moving a pane into a row keeps every size and wraps the row onto a second line', async () => {
  const page = await open();
  try {
    const variables = await page.locator('[data-pane-id="variables"]').boundingBox();
    await dragTo(page, page.getByRole('button', { name: 'Move Health' }), variables.x + variables.width - 10, variables.y + 40);
    assert.deepEqual(await rows(page), [['url', 'listener'], ['start'], ['packages', 'variables', 'health'], ['routes']]);
    assert.deepEqual(await Promise.all(['packages', 'variables', 'health'].map(id => size(page, id))), [6, 6, 3]);
    assert.equal(await line(page, 'health'), await line(page, 'packages') + 1);
    const order = await page.locator('[data-pane-id]').evaluateAll(els => els.map(el => el.dataset.paneId));
    assert.deepEqual(order, ['url', 'listener', 'start', 'packages', 'variables', 'health', 'routes']);
    // The gap above a row starts a new row; a pane at a row's start rejoins the row above on Enter.
    const packages = await page.locator('[data-pane-id="packages"]').boundingBox();
    const start = await page.locator('[data-pane-id="start"]').boundingBox();
    await dragTo(page, page.getByRole('button', { name: 'Move Routes' }), packages.x + 40, (packages.y + start.y + start.height) / 2);
    assert.deepEqual(await rows(page), [['url', 'listener'], ['start'], ['routes'], ['packages', 'variables', 'health']]);
    await page.getByRole('button', { name: 'Move Routes' }).focus();
    await page.keyboard.press('Enter');
    assert.deepEqual(await rows(page), [['url', 'listener'], ['start', 'routes'], ['packages', 'variables', 'health']]);
    await page.keyboard.press('ArrowLeft');
    assert.deepEqual(await rows(page), [['url', 'listener'], ['routes', 'start'], ['packages', 'variables', 'health']]);
  } finally { await page.close(); }
});

test('Actions in a pane head click without starting a move', async () => {
  const page = await open();
  try {
    await page.getByRole('button', { name: 'Copy' }).click();
    assert.equal(await page.evaluate(() => window.copied), true);
    assert.equal(await rows(page), null);
  } finally { await page.close(); }
});

test('Scroll overflow keeps a wide row on one line, up to two screens', async () => {
  const page = await open('overflow=scroll');
  try {
    const variables = await page.locator('[data-pane-id="variables"]').boundingBox();
    await dragTo(page, page.getByRole('button', { name: 'Move Health' }), variables.x + variables.width - 10, variables.y + 40);
    await dragTo(page, page.getByRole('button', { name: 'Move Routes' }), variables.x + variables.width - 10, variables.y + 40);
    assert.deepEqual(await rows(page), [['url', 'listener'], ['start'], ['packages', 'variables', 'routes', 'health']]);
    const scroller = page.locator('.pane-grid-scroll');
    assert.equal(await scroller.count(), 1);
    const metrics = await scroller.evaluate(el => ({ wide: el.scrollWidth > el.clientWidth, tall: el.scrollHeight > el.clientHeight }));
    assert.deepEqual(metrics, { wide: true, tall: false });
    assert.equal(await page.getByRole('separator', { name: 'Resize Health' }).getAttribute('aria-valuemax'), '9');
    await page.getByRole('separator', { name: 'Resize Health' }).focus();
    await page.keyboard.press('End');
    assert.equal(await size(page, 'health'), 9);
    await dragTo(page, page.getByRole('button', { name: 'Move Start command' }), variables.x + 40, variables.y + 40);
    assert.deepEqual(await rows(page), [['url', 'listener'], ['start'], ['packages', 'variables', 'routes', 'health']]);
    const column = await page.locator('[data-pane-id="url"], .pane-grid-scroll > [data-pane-id="packages"]').evaluateAll(els => els.map(el => el.getBoundingClientRect().width));
    assert.equal(Math.round(column[0]), Math.round(column[1]));
  } finally { await page.close(); }
});

test('Pack puts the big panes first and fill spends the free columns', async () => {
  const page = await open('pack&fill');
  try {
    assert.deepEqual(await Promise.all(['url', 'listener'].map(id => size(page, id))), [7, 5]);
    assert.equal(await page.getByRole('separator', { name: 'Resize Public URL' }).getAttribute('aria-valuenow'), '6');
  } finally { await page.close(); }
});

test('Rules stay quiet until a drag, and debug labels rows, free columns and bounds', async () => {
  const page = await open();
  try {
    const rule = page.locator('.pane-grid-rule').first();
    assert.equal(await rule.evaluate(el => getComputedStyle(el, '::after').borderTopColor), 'rgba(0, 0, 0, 0)');
    const head = await page.getByRole('button', { name: 'Move Health' }).boundingBox();
    await page.mouse.move(head.x + 20, head.y + 20); await page.mouse.down(); await page.mouse.move(head.x + 60, head.y + 20, { steps: 3 });
    assert.notEqual(await rule.evaluate(el => getComputedStyle(el, '::after').borderTopColor), 'rgba(0, 0, 0, 0)');
    await page.mouse.up();
    assert.equal(await page.locator('.grid-pane-meta').count(), 0);
    await page.goto(`${url}?debug`);
    await page.locator('.grid-pane-meta').first().waitFor();
    assert.equal(await page.locator('.grid-pane-meta').first().textContent(), 'size=6 · min=3 · max=8');
    assert.deepEqual(await page.locator('.pane-grid-rule').evaluateAll(els => els.map(el => el.textContent)), ['row 1 · 10/12', 'row 2 · 12/12', 'row 3 · 12/12', 'row 4 · 6/12']);
    assert.deepEqual(await page.locator('.pane-grid-free').evaluateAll(els => els.map(el => el.textContent)), ['free 2', 'free 6']);
  } finally { await page.close(); }
});

for (const [width, columns] of [[900, 6], [390, 1]]) test(`At ${width}px the grid shows ${columns} columns and does not edit`, async () => {
  const page = await open('', { viewport: { width, height: 900 }, hasTouch: true });
  try {
    assert.equal(await page.locator('.pane-grid-body').getAttribute('data-columns'), String(columns));
    assert.equal(await page.getByRole('separator').count(), 0);
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    const spans = await page.locator('[data-pane-id]').evaluateAll(els => els.map(el => parseInt(el.style.getPropertyValue('--s'), 10)));
    assert(spans.every(span => span <= columns));
    if (columns === 1) assert(spans.every(span => span === 1));
    else assert.deepEqual(spans.slice(0, 3), [3, 2, 6]);
    if (process.env.SCREENSHOT_DIR) await page.screenshot({ path: `${process.env.SCREENSHOT_DIR}/pane-grid-${width}.png`, fullPage: true });
  } finally { await page.close(); }
});

test('A finger moves a stacked pane up and down', async () => {
  const page = await open('', { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  try {
    const headBtn = page.getByRole('button', { name: 'Move Listener' });
    const head = await headBtn.boundingBox();
    const url = await page.locator('[data-pane-id="url"]').boundingBox();
    if (engine === 'chromium') {
      const cdp = await page.context().newCDPSession(page);
      const touch = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });
      await touch('touchStart', head.x + 20, head.y + 20);
      await touch('touchMove', head.x + 20, head.y - 40);
      await touch('touchMove', url.x + 20, url.y + 30);
      await touch('touchEnd');
    } else {
      await headBtn.dispatchEvent('pointerdown', { pointerId: 9, pointerType: 'touch', isPrimary: true, button: 0, bubbles: true, clientX: head.x + 20, clientY: head.y + 20 });
      await headBtn.dispatchEvent('pointermove', { pointerId: 9, pointerType: 'touch', isPrimary: true, bubbles: true, clientX: head.x + 20, clientY: head.y - 40 });
      await headBtn.dispatchEvent('pointermove', { pointerId: 9, pointerType: 'touch', isPrimary: true, bubbles: true, clientX: url.x + 20, clientY: url.y + 30 });
      await headBtn.dispatchEvent('pointerup', { pointerId: 9, pointerType: 'touch', isPrimary: true, button: 0, bubbles: true, clientX: url.x + 20, clientY: url.y + 30 });
    }
    assert.deepEqual((await rows(page))[0], ['listener', 'url']);
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  } finally { await page.close(); }
});

test('Masonry keeps natural heights, fills below shorter panes, and respects row boundaries', async () => {
  const page = await open('masonry&pack');
  try {
    const boxes = async () => Promise.all(['url', 'listener', 'packages', 'start'].map(id => page.locator(`[data-pane-id="${id}"]`).boundingBox()));
    await page.waitForFunction(() => document.querySelector('[data-pane-id="packages"]').getBoundingClientRect().top > document.querySelector('[data-pane-id="listener"]').getBoundingClientRect().top);
    let [tall, short, below, nextRow] = await boxes();
    assert.ok(tall.height > short.height + 200);
    assert.ok(Math.abs(below.x - short.x) < 1);
    assert.ok(below.y >= short.y + short.height);
    assert.ok(below.y < tall.y + tall.height);
    assert.ok(nextRow.y >= Math.max(tall.y + tall.height, below.y + below.height));
    await page.locator('[data-pane-id="listener"] p').evaluate(el => { el.style.height = '240px'; });
    await page.waitForFunction(() => {
      const a = document.querySelector('[data-pane-id="listener"]').getBoundingClientRect();
      const b = document.querySelector('[data-pane-id="packages"]').getBoundingClientRect();
      return b.top >= a.bottom;
    });
    [tall, short, below, nextRow] = await boxes();
    assert.ok(nextRow.y >= Math.max(tall.y + tall.height, below.y + below.height));
    const handle = page.getByRole('separator', { name: 'Resize Public URL' });
    assert.equal(await handle.getAttribute('aria-valuemax'), '12');
    await handle.focus();
    await page.keyboard.press('End');
    assert.equal(await size(page, 'url'), 12);
    await page.waitForFunction(() => document.querySelector('[data-pane-id="listener"]').getBoundingClientRect().top >= document.querySelector('[data-pane-id="url"]').getBoundingClientRect().bottom);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.waitForFunction(() => document.querySelector('.pane-grid-body').dataset.columns === '1');
    assert.equal(await page.getByRole('separator').count(), 0);
    assert.equal(await page.evaluate(() => window.paneLayout.sizes.url), 12);
  } finally { await page.close(); }
});

test('Masonry drag targets the short pane under the pointer and retains widths', async () => {
  const page = await open('masonry');
  try {
    const listener = await page.locator('[data-pane-id="listener"]').boundingBox();
    await dragTo(page, page.getByRole('button', { name: 'Move Start command' }), listener.x + listener.width - 10, listener.y + 40);
    assert.deepEqual(await rows(page), [['url', 'listener', 'start', 'packages']]);
    assert.equal(await size(page, 'start'), 12);
    await page.getByRole('button', { name: 'Move Start command' }).focus();
    await page.keyboard.press('Enter');
    assert.deepEqual(await rows(page), [['url', 'listener'], ['start', 'packages']]);
  } finally { await page.close(); }
});

test('Masonry pack preserves DOM order, ignores fill, and scroll uses rows flow', async () => {
  const page = await open('masonry&pack&fill');
  try {
    const handle = page.getByRole('separator', { name: 'Resize Public URL' });
    await handle.focus();
    await page.keyboard.press('Home');
    assert.equal(await size(page, 'url'), 3);
    await page.waitForFunction(() => Number(document.querySelector('[data-pane-id="listener"]').style.getPropertyValue('--masonry-r')) < Number(document.querySelector('[data-pane-id="url"]').style.getPropertyValue('--masonry-r')));
    assert.deepEqual(await page.locator('[data-pane-id]').evaluateAll(nodes => nodes.map(node => node.dataset.paneId)), ['url', 'listener', 'packages', 'start']);
    await page.goto(`${url}?masonry&overflow=scroll`);
    await page.getByRole('separator', { name: 'Resize Public URL' }).waitFor();
    assert.equal(await page.locator('.pane-grid-body').getAttribute('data-flow'), 'rows');
  } finally { await page.close(); }
});
test('On touch a pane header scrolls the page and its grip moves the pane', async () => {
  const page = await open('', { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
  try {
    const head = page.getByRole('button', { name: 'Move Public URL' });
    assert.equal(await head.evaluate(el => getComputedStyle(el).touchAction), 'pan-y');
    const grip = head.locator('.grid-pane-grip');
    assert(await grip.isVisible());
    assert.equal(await grip.evaluate(el => getComputedStyle(el).touchAction), 'none');
    const box = await grip.boundingBox();
    assert(box.width >= 44 && box.height >= 44, `The grip is ${box.width}x${box.height}`);
    // A gesture the browser takes over for scrolling cancels the move.
    const before = await rows(page);
    await head.dispatchEvent('pointerdown', { pointerId: 7, pointerType: 'touch', clientX: 100, clientY: 100, isPrimary: true, button: 0 });
    await head.dispatchEvent('pointermove', { pointerId: 7, pointerType: 'touch', clientX: 100, clientY: 400, isPrimary: true });
    await head.dispatchEvent('pointercancel', { pointerId: 7, pointerType: 'touch', isPrimary: true });
    assert.deepEqual(await rows(page), before);
  } finally { await page.close(); }
});

test('A GridPane casts the selected shadow under shaped corners', async () => {
  const page = await open();
  try {
    await page.evaluate(() => Object.assign(document.documentElement.dataset, { cornerStyle: 'pixel', frameScope: 'all', shadowStyle: 'soft' }));
    const pane = page.locator('.grid-pane').first();
    const actual = await pane.evaluate(el => ({ layer: getComputedStyle(el.querySelector(':scope > .panel-shadow')).display, shaped: getComputedStyle(el.querySelector(':scope > .panel-shadow > span')).opacity, head: el.querySelector(':scope > [data-slot="grid-pane-head"]').getBoundingClientRect().top - el.getBoundingClientRect().top }));
    assert.equal(actual.layer, 'block');
    assert.equal(actual.shaped, '1');
    assert(actual.head < 4, 'The paint layer takes no grid row');
  } finally { await page.close(); }
});

test('Masonry sizes container total, matches grid gap and width, and supports RTL, print, and live flow toggles', async () => {
  // 1. Container height, exact horizontal/vertical gap, and column width parity vs rows flow
  const page = await open('masonry&pack');
  try {
    const m = await page.evaluate(() => {
      const body = document.querySelector('.pane-grid-body');
      const bodyRect = body.getBoundingClientRect();
      const panes = Array.from(body.querySelectorAll(':scope > [data-pane-id]')).map(el => ({ id: el.dataset.paneId, rect: el.getBoundingClientRect() }));
      const byId = Object.fromEntries(panes.map(p => [p.id, p.rect]));
      return {
        columnGap: parseFloat(getComputedStyle(body).columnGap) || 0,
        bodyHeight: bodyRect.height,
        maxBottom: Math.max(...panes.map(p => p.rect.bottom)) - bodyRect.top,
        hGap: byId.listener.left - byId.url.right,
        vGap: byId.packages.top - byId.listener.bottom,
        urlWidth: byId.url.width,
        startWidth: byId.start.width,
      };
    });
    assert.ok(m.columnGap > 0, `expected non-zero columnGap on block masonry body, got ${m.columnGap}`);
    assert.ok(Math.abs(m.bodyHeight - m.maxBottom) <= 1, `expected body height (${m.bodyHeight}) to match maxBottom (${m.maxBottom})`);
    assert.ok(Math.abs(m.hGap - m.columnGap) <= 1, `expected horizontal gap (${m.hGap}) == columnGap (${m.columnGap})`);
    assert.ok(Math.abs(m.vGap - m.columnGap) <= 1, `expected vertical gap (${m.vGap}) == columnGap (${m.columnGap})`);

    const rowPage = await open('');
    try {
      const rowUrlWidth = await rowPage.locator('[data-pane-id="url"]').evaluate(el => el.getBoundingClientRect().width);
      assert.ok(Math.abs(m.urlWidth - rowUrlWidth) <= 1, `expected masonry 6-col width (${m.urlWidth}) == rows 6-col width (${rowUrlWidth})`);
    } finally { await rowPage.close(); }

    // Print media renders masonry panes in DOM order and hides gap probe
    await page.emulateMedia({ media: 'print' });
    const printed = await page.evaluate(() => {
      const body = document.querySelector('.pane-grid-body');
      const panes = Array.from(body.querySelectorAll(':scope > [data-pane-id]')).map(el => ({
        id: el.dataset.paneId,
        rect: el.getBoundingClientRect(),
      }));
      return {
        display: getComputedStyle(body).display,
        gapDisplay: getComputedStyle(body.querySelector('.pane-grid-gap')).display,
        ids: panes.map(p => p.id),
        stacked: panes.slice(1).every((p, i) => p.rect.top >= panes[i].rect.bottom - 0.5),
      };
    });
    assert.equal(printed.display, 'block');
    assert.equal(printed.gapDisplay, 'none');
    assert.deepEqual(printed.ids, ['url', 'listener', 'packages', 'start']);
    assert.equal(printed.stacked, true);
  } finally { await page.close(); }

  // 2. RTL placement aligns column 1 to inline-start (right edge) with zero overlap or overflow
  const rtlPage = await open('masonry&pack&rtl');
  try {
    const rtl = await rtlPage.evaluate(() => {
      const body = document.querySelector('.pane-grid-body');
      const bodyRect = body.getBoundingClientRect();
      const panes = Array.from(body.querySelectorAll(':scope > [data-pane-id]')).map(el => ({ id: el.dataset.paneId, rect: el.getBoundingClientRect() }));
      const byId = Object.fromEntries(panes.map(p => [p.id, p.rect]));
      const overlap = panes.some((a, i) => panes.slice(i + 1).some(b =>
        a.rect.left < b.rect.right - 1 && a.rect.right > b.rect.left + 1 && a.rect.top < b.rect.bottom - 1 && a.rect.bottom > b.rect.top + 1));
      return {
        overflow: document.documentElement.scrollWidth > innerWidth,
        overlap,
        urlRightDelta: Math.abs(byId.url.right - bodyRect.right),
        listenerLeftDelta: Math.abs(byId.listener.left - bodyRect.left),
      };
    });
    assert.equal(rtl.overflow, false);
    assert.equal(rtl.overlap, false);
    assert.ok(rtl.urlRightDelta <= 1, `expected col 1 aligned to RTL right edge, delta=${rtl.urlRightDelta}`);
    assert.ok(rtl.listenerLeftDelta <= 1, `expected second col aligned to RTL left edge, delta=${rtl.listenerLeftDelta}`);
  } finally { await rtlPage.close(); }

  // 3. Hidden -> shown, debug rule insertion, and masonry -> rows inline style cleanup
  const togglePage = await open('masonry&pack&hidden');
  try {
    await togglePage.locator('.pane-grid').waitFor({ state: 'attached' });
    const hiddenState = await togglePage.locator('.pane-grid').evaluate(el => ({
      display: getComputedStyle(el).display,
      height: el.getBoundingClientRect().height,
    }));
    assert.deepEqual(hiddenState, { display: 'none', height: 0 });
    await togglePage.evaluate(() => window.setPaneGridState({ hidden: false }));
    await togglePage.locator('[data-pane-id="url"]').waitFor();
    const afterShow = await togglePage.evaluate(() => {
      const body = document.querySelector('.pane-grid-body');
      const panes = Array.from(body.querySelectorAll(':scope > [data-pane-id]')).map(el => el.getBoundingClientRect());
      const overlap = panes.some((a, i) => panes.slice(i + 1).some(b =>
        a.left < b.right - 1 && a.right > b.left + 1 && a.top < b.bottom - 1 && a.bottom > b.top + 1));
      return {
        gridTemplateRows: body.style.gridTemplateRows,
        bodyHeight: body.getBoundingClientRect().height,
        overlap,
      };
    });
    assert.notEqual(afterShow.gridTemplateRows, '');
    assert.ok(afterShow.bodyHeight > 0, `expected body height > 0 after unhide, got ${afterShow.bodyHeight}`);
    assert.equal(afterShow.overlap, false);

    await togglePage.evaluate(() => window.setPaneGridState({ debug: true }));
    await togglePage.locator('[data-pane-row="0"]').waitFor({ state: 'attached' });
    assert.equal(await togglePage.locator('[data-pane-row="0"]').evaluate(el => el.style.getPropertyValue('--masonry-r')), '1');

    await togglePage.evaluate(() => window.setPaneGridState({ flow: 'rows' }));
    await togglePage.waitForFunction(() => document.querySelector('.pane-grid-body')?.getAttribute('data-flow') === 'rows');
    const cleaned = await togglePage.evaluate(() => {
      const body = document.querySelector('.pane-grid-body');
      const panes = Array.from(body.querySelectorAll(':scope > [data-pane-id]'));
      const rules = Array.from(body.querySelectorAll(':scope > [data-pane-row]'));
      return {
        gridTemplateRows: body.style.gridTemplateRows,
        paneProps: panes.some(p => p.style.getPropertyValue('--masonry-r') || p.style.getPropertyValue('--masonry-e') || p.style.getPropertyValue('--masonry-c')),
        ruleProps: rules.some(r => r.style.getPropertyValue('--masonry-r')),
        gapProbeCount: body.querySelectorAll('.pane-grid-gap').length,
        display: getComputedStyle(body).display,
      };
    });
    assert.deepEqual(cleaned, { gridTemplateRows: '', paneProps: false, ruleProps: false, gapProbeCount: 0, display: 'grid' });
  } finally { await togglePage.close(); }
});

test('Masonry @property isolation, scroll-only --pane-grid-width, and dynamic static toggle hold across resizes', async () => {
  const page = await open('masonry&pack');
  try {
    // @property inherits: false stops --masonry-* cascade to descendants
    const iso = await page.evaluate(() => {
      const body = document.querySelector('.pane-grid-body');
      const pkg = body.querySelector(':scope > [data-pane-id="packages"]');
      const pkgBody = pkg.querySelector('[data-slot="grid-pane-body"]');
      return {
        paneRow: getComputedStyle(pkg).getPropertyValue('--masonry-r').trim(),
        childRow: getComputedStyle(pkgBody).getPropertyValue('--masonry-r').trim(),
        paneEnd: getComputedStyle(pkg).getPropertyValue('--masonry-e').trim(),
        childEnd: getComputedStyle(pkgBody).getPropertyValue('--masonry-e').trim(),
        paneCol: getComputedStyle(pkg).getPropertyValue('--masonry-c').trim(),
        childCol: getComputedStyle(pkgBody).getPropertyValue('--masonry-c').trim(),
      };
    });
    assert.ok(Number(iso.paneRow) > 1, `expected packages --masonry-r > 1, got ${iso.paneRow}`);
    assert.equal(iso.childRow, 'auto');
    assert.ok(Number(iso.paneEnd) > Number(iso.paneRow), `expected packages --masonry-e (${iso.paneEnd}) > --masonry-r (${iso.paneRow})`);
    assert.equal(iso.childEnd, 'auto');
    assert.equal(iso.paneCol, '7');
    assert.equal(iso.childCol, '1');

    // --pane-grid-width is omitted in wrap mode and across same-breakpoint resizes,
    // populated on live wrap -> scroll toggle, and cleared back on scroll -> wrap
    assert.equal(await page.evaluate(() => document.querySelector('.pane-grid-body').style.getPropertyValue('--pane-grid-width')), '');
    await page.setViewportSize({ width: 1300, height: 1000 });
    await page.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))));
    assert.equal(await page.evaluate(() => document.querySelector('.pane-grid-body').style.getPropertyValue('--pane-grid-width')), '');

    await page.evaluate(() => window.setPaneGridState({ overflow: 'scroll' }));
    await page.waitForFunction(() => document.querySelector('.pane-grid-body')?.dataset.overflow === 'scroll');
    const scrolled = await page.evaluate(() => {
      const body = document.querySelector('.pane-grid-body');
      return { widthVar: body.style.getPropertyValue('--pane-grid-width'), clientWidth: `${body.clientWidth}px`, flow: body.dataset.flow };
    });
    assert.equal(scrolled.flow, 'rows');
    assert.equal(scrolled.widthVar, scrolled.clientWidth);

    await page.evaluate(() => window.setPaneGridState({ overflow: 'wrap' }));
    await page.waitForFunction(() => document.querySelector('.pane-grid-body')?.dataset.overflow === 'wrap');
    assert.equal(await page.evaluate(() => document.querySelector('.pane-grid-body').style.getPropertyValue('--pane-grid-width')), '');
  } finally { await page.close(); }

  const staticPage = await open('masonry&static', { viewport: { width: 900, height: 900 } });
  try {
    assert.equal(await staticPage.locator('.pane-grid-body').getAttribute('data-columns'), '1');
    await staticPage.evaluate(() => window.setPaneGridState({ static: false }));
    await staticPage.waitForFunction(() => document.querySelector('.pane-grid-body')?.dataset.columns === '6');
  } finally { await staticPage.close(); }
});

test('Masonry keeps flex intrinsic width, React key remounts, delimiter-safe keys, border-box sizing, and dynamic gap updates', async () => {
  // 1. Untitled masonry grid inside a flex row keeps non-zero intrinsic width matching rows flow
  const flexMasonry = await open('masonry&flex');
  const flexRows = await open('flex');
  try {
    const wMasonry = await flexMasonry.locator('[data-slot="pane-grid"]').evaluate(el => el.getBoundingClientRect().width);
    const wRows = await flexRows.locator('[data-slot="pane-grid"]').evaluate(el => el.getBoundingClientRect().width);
    assert.ok(wMasonry > 20, `expected non-zero masonry flex intrinsic width, got ${wMasonry}`);
    assert.ok(Math.abs(wMasonry - wRows) <= 1, `expected masonry flex width (${wMasonry}) == rows flex width (${wRows})`);
  } finally { await flexMasonry.close(); await flexRows.close(); }

  // 2. React key remount on second pane keeps column placement, observer tracking, and delimiter-safe layout keys
  const page = await open('masonry');
  try {
    const before = await page.locator('[data-pane-id="listener"]').boundingBox();
    await page.evaluate(() => window.setPaneGridState({ paneKeys: { listener: 'listener-remounted' } }));
    await page.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))));
    const after = await page.locator('[data-pane-id="listener"]').boundingBox();
    const urlBox = await page.locator('[data-pane-id="url"]').boundingBox();
    assert.ok(Math.abs(after.x - before.x) <= 1, `remounted listener shifted x: ${before.x} -> ${after.x}`);
    assert.ok(after.x >= urlBox.x + urlBox.width, 'remounted listener overlaps url');

    const pkgBefore = await page.locator('[data-pane-id="packages"]').boundingBox();
    await page.locator('[data-pane-id="listener"] p').evaluate(el => { el.style.height = '240px'; });
    await page.waitForFunction((y) => document.querySelector('[data-pane-id="packages"]').getBoundingClientRect().top > y + 100, pkgBefore.y);

    // Delimiter collision: ["a:6,b"] -> ["a", "b"] (all size 6)
    await page.evaluate(() => window.setPaneGridState({ panes: [['a:6,b', 'Combined', 1, 6]] }));
    await page.locator('[data-pane-id="a:6,b"]').waitFor();
    await page.evaluate(() => window.setPaneGridState({ panes: [['a', 'Pane A', 1, 6], ['b', 'Pane B', 1, 6]] }));
    await page.locator('[data-pane-id="b"]').waitFor();
    await page.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))));
    const [aBox, bBox] = await Promise.all(['a', 'b'].map(id => page.locator(`[data-pane-id="${id}"]`).boundingBox()));
    assert.ok(bBox.x >= aBox.x + aBox.width - 1, `expected pane b beside pane a, got a=${JSON.stringify(aBox)} b=${JSON.stringify(bBox)}`);
  } finally { await page.close(); }

  // 3. border-box observation on border-top mutation + dynamic --presentation-grid-gap change (multi-col & 1-col)
  const gapPage = await open('masonry&pack');
  try {
    const startBefore = await gapPage.locator('[data-pane-id="start"]').boundingBox();
    await gapPage.locator('[data-pane-id="url"]').evaluate(el => { el.style.borderTop = '80px solid transparent'; });
    await gapPage.waitForFunction((y) => document.querySelector('[data-pane-id="start"]').getBoundingClientRect().top >= y + 78, startBefore.y);
    const [uBox, sBox] = await Promise.all(['url', 'start'].map(id => gapPage.locator(`[data-pane-id="${id}"]`).boundingBox()));
    const gapNow = await gapPage.evaluate(() => parseFloat(getComputedStyle(document.querySelector('.pane-grid-body')).columnGap) || 0);
    assert.ok(sBox.y - (uBox.y + uBox.height) >= gapNow - 1, `expected next row >= ${gapNow}px below bordered pane`);

    await gapPage.evaluate(() => { document.documentElement.style.setProperty('--presentation-grid-gap', '48px'); });
    await gapPage.waitForFunction(() => {
      const a = document.querySelector('[data-pane-id="listener"]').getBoundingClientRect();
      const b = document.querySelector('[data-pane-id="packages"]').getBoundingClientRect();
      return Math.abs((b.top - a.bottom) - 48) <= 1.5;
    });

    await gapPage.setViewportSize({ width: 390, height: 844 });
    await gapPage.waitForFunction(() => document.querySelector('.pane-grid-body')?.dataset.columns === '1');
    await gapPage.evaluate(() => { document.documentElement.style.setProperty('--presentation-grid-gap', '32px'); });
    await gapPage.waitForFunction(() => {
      const a = document.querySelector('[data-pane-id="url"]').getBoundingClientRect();
      const b = document.querySelector('[data-pane-id="listener"]').getBoundingClientRect();
      return Math.abs((b.top - a.bottom) - 32) <= 1.5;
    });
  } finally { await gapPage.close(); }

  // 4. Sol R2 invariants: height: 100% stability, alignSelf: end, fractional 0.5px gaps, and percentage gap calc(2% + 16px)
  const r2Page = await open('masonry');
  try {
    await r2Page.evaluate(() => window.setPaneGridState({
      paneStyles: { url: { height: '100%' }, listener: { alignSelf: 'end' }, start: { height: '100%' } },
    }));
    const heights = await r2Page.evaluate(async () => {
      const body = document.querySelector('.pane-grid-body');
      const samples = [];
      for (let i = 0; i < 6; i++) {
        await new Promise(r => requestAnimationFrame(r));
        samples.push(body.getBoundingClientRect().height);
      }
      const br = body.getBoundingClientRect();
      const listener = body.querySelector('[data-pane-id="listener"]').getBoundingClientRect();
      const packages = body.querySelector('[data-pane-id="packages"]').getBoundingClientRect();
      return { samples, listenerDelta: Math.abs(listener.top - br.top), packagesGap: packages.top - listener.bottom };
    });
    assert.ok(Math.max(...heights.samples) - Math.min(...heights.samples) <= 1, `height: 100% loop detected: ${heights.samples}`);
    assert.ok(heights.samples[0] < 900, `unexpected height inflation with height: 100%: ${heights.samples[0]}`);
    assert.ok(heights.listenerDelta <= 1, `alignSelf: end dropped listener down: delta=${heights.listenerDelta}`);
    assert.ok(heights.packagesGap >= 14, `alignSelf: end overlapped packages: gap=${heights.packagesGap}`);

    // Fractional 0.5px gap across 35 stacked panes (no +17px cumulative ceil drift)
    await r2Page.evaluate(() => {
      document.documentElement.style.setProperty('--presentation-grid-gap', '0.5px');
      window.setPaneGridState({
        paneStyles: {},
        paneContentHeight: 20,
        panes: Array.from({ length: 35 }, (_, i) => [`p${i}`, `Pane ${i}`, 1, 12]),
      });
    });
    await r2Page.locator('[data-pane-id="p34"]').waitFor();
    await r2Page.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))));
    const frac = await r2Page.evaluate(() => {
      const body = document.querySelector('.pane-grid-body');
      const first = body.querySelector('[data-pane-id="p0"]').getBoundingClientRect();
      const last = body.querySelector('[data-pane-id="p34"]').getBoundingClientRect();
      return { bodyH: body.getBoundingClientRect().height, expected: 35 * first.height + 34 * 0.5, totalSpan: last.bottom - first.top };
    });
    assert.ok(Math.abs(frac.bodyH - frac.expected) <= 2, `fractional 0.5px gap drifted: bodyH=${frac.bodyH} expected=${frac.expected}`);
    assert.ok(Math.abs(frac.totalSpan - frac.expected) <= 2, `fractional 0.5px span drifted: span=${frac.totalSpan} expected=${frac.expected}`);
  } finally { await r2Page.close(); }

  // Percentage gap expression calc(2% + 16px) with ancestor padding and RTL
  for (const rtl of [false, true]) {
    const pctPage = await open(rtl ? 'masonry&pack&rtl' : 'masonry&pack');
    try {
      await pctPage.evaluate(() => {
        const body = document.querySelector('.pane-grid-body');
        body.style.paddingInline = '100px';
        document.documentElement.style.setProperty('--presentation-grid-gap', 'calc(2% + 16px)');
      });
      await pctPage.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(r)))));
      const pg = await pctPage.evaluate(() => {
        const body = document.querySelector('.pane-grid-body');
        const cs = getComputedStyle(body);
        const contentW = body.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
        const expected = 0.02 * contentW + 16;
        const url = body.querySelector('[data-pane-id="url"]').getBoundingClientRect();
        const listener = body.querySelector('[data-pane-id="listener"]').getBoundingClientRect();
        const packages = body.querySelector('[data-pane-id="packages"]').getBoundingClientRect();
        const hGap = document.documentElement.dir === 'rtl' ? url.left - listener.right : listener.left - url.right;
        const vGap = packages.top - listener.bottom;
        return { expected, hGap, vGap, overflow: document.documentElement.scrollWidth > innerWidth };
      });
      assert.equal(pg.overflow, false);
      assert.ok(Math.abs(pg.hGap - pg.expected) <= 1.5, `expected hGap=${pg.expected}, got ${pg.hGap}`);
      assert.ok(Math.abs(pg.vGap - pg.expected) <= 1.5, `expected vGap=${pg.expected}, got ${pg.vGap}`);
    } finally { await pctPage.close(); }
  }

  // 5. Sol R3 + Fable R3: direct column-gap override, synchronous flushSync parent re-render without masonryKey change,
  //    legacy CSS compat without data-masonry="tracks", and StrictMode usePaneLayout persistence
  const r3Page = await open('masonry&pack');
  try {
    // Direct column-gap: calc(2% + 16px) on 1000px content box -> 36px horizontally and vertically
    await r3Page.evaluate(() => {
      const body = document.querySelector('.pane-grid-body');
      body.style.width = '1200px';
      body.style.paddingInline = '100px';
      body.style.columnGap = 'calc(2% + 16px)';
    });
    await r3Page.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))));
    const directCalc = await r3Page.evaluate(() => {
      const url = document.querySelector('[data-pane-id="url"]').getBoundingClientRect();
      const listener = document.querySelector('[data-pane-id="listener"]').getBoundingClientRect();
      const packages = document.querySelector('[data-pane-id="packages"]').getBoundingClientRect();
      return { hGap: listener.left - url.right, vGap: packages.top - listener.bottom };
    });
    assert.ok(Math.abs(directCalc.hGap - 36) <= 1.5, `expected direct calc hGap=36, got ${directCalc.hGap}`);
    assert.ok(Math.abs(directCalc.vGap - 36) <= 1.5, `expected direct calc vGap=36, got ${directCalc.vGap}`);

    // Direct column-gap: 41px at 390px updates 1-col stacked gap
    await r3Page.evaluate(() => {
      const body = document.querySelector('.pane-grid-body');
      body.style.width = '';
      body.style.paddingInline = '';
    });
    await r3Page.setViewportSize({ width: 390, height: 844 });
    await r3Page.waitForFunction(() => document.querySelector('.pane-grid-body')?.dataset.columns === '1');
    await r3Page.evaluate(() => {
      document.querySelector('.pane-grid-body').style.columnGap = '41px';
    });
    await r3Page.waitForFunction(() => {
      const a = document.querySelector('[data-pane-id="url"]').getBoundingClientRect();
      const b = document.querySelector('[data-pane-id="listener"]').getBoundingClientRect();
      return Math.abs((b.top - a.bottom) - 41) <= 1.5;
    });
  } finally { await r3Page.close(); }

  // Synchronous flushSync parent resize without masonryKey change -> zero overlap before/after first paint, zero hole on shrink
  const syncPage = await open('masonry');
  try {
    const growOverlap = await syncPage.evaluate(() => {
      window.flushPaneGridState({ paneBodyHeights: { url: 360, listener: 400 } });
      const panes = Array.from(document.querySelectorAll('.pane-grid-body > [data-pane-id]')).map(el => el.getBoundingClientRect());
      return panes.some((a, i) => panes.slice(i + 1).some(b =>
        a.left < b.right - 1 && a.right > b.left + 1 && a.top < b.bottom - 1 && a.bottom > b.top + 1));
    });
    assert.equal(growOverlap, false, 'flushSync parent grow overlapped panes before paint');
    const shrinkGap = await syncPage.evaluate(() => {
      window.flushPaneGridState({ paneBodyHeights: { url: 80, listener: 80 } });
      const listener = document.querySelector('[data-pane-id="listener"]').getBoundingClientRect();
      const packages = document.querySelector('[data-pane-id="packages"]').getBoundingClientRect();
      return packages.top - listener.bottom;
    });
    assert.ok(shrinkGap >= 14 && shrinkGap <= 20, `expected tight vertical gap on synchronous shrink, got ${shrinkGap}`);
  } finally { await syncPage.close(); }

  // Legacy CSS compat: removing data-masonry="tracks" restores grid-auto-rows: 1px placement with --masonry-h
  const compatPage = await open('masonry');
  try {
    const legacy = await compatPage.evaluate(() => {
      const body = document.querySelector('.pane-grid-body');
      body.removeAttribute('data-masonry');
      body.style.removeProperty('grid-template-rows');
      for (const pane of body.querySelectorAll(':scope > [data-pane-id]')) {
        pane.style.setProperty('--masonry-r', pane.dataset.paneId === 'packages' ? '150' : '1');
        pane.style.setProperty('--masonry-c', pane.dataset.paneId === 'url' ? '1' : '7');
        pane.style.setProperty('--masonry-h', '100');
        pane.style.removeProperty('--masonry-e');
      }
      const pkg = body.querySelector('[data-pane-id="packages"]').getBoundingClientRect().top - body.getBoundingClientRect().top;
      return { autoRows: getComputedStyle(body).gridAutoRows, pkgTop: Math.round(pkg) };
    });
    assert.equal(legacy.autoRows, '1px');
    assert.equal(legacy.pkgTop, 149);
  } finally { await compatPage.close(); }

  // usePaneLayout StrictMode persistence: stable onLayoutChange, same-tick two-call merge, single setItem per call, throwing setItem resilience
  const persistPage = await open('persist');
  try {
    const hookResult = await persistPage.evaluate(() => {
      const fn1 = window.persistApi.onLayoutChange;
      window.__fn1 = fn1;
      const calls = [];
      const origSet = Storage.prototype.setItem;
      Storage.prototype.setItem = function (k, v) { calls.push([k, v]); return origSet.call(this, k, v); };
      fn1({ rows: [['url', 'listener'], ['start']], sizes: { url: 8, listener: 4, start: 12 } });
      const fn2 = window.persistApi.onLayoutChange;
      fn1({ rows: [['url', 'start']], sizes: { url: 5, start: 7 } });
      Storage.prototype.setItem = origSet;
      return {
        sameFnAfterFirstCall: fn1 === fn2,
        setItemCount: calls.length,
        persistedSecondCall: JSON.parse(calls[1][1]),
      };
    });
    await persistPage.waitForFunction(() => window.paneLayout?.sizes?.url === 5 && window.paneLayout?.sizes?.listener === 4);
    assert.equal(hookResult.sameFnAfterFirstCall, true);
    assert.equal(await persistPage.evaluate(() => window.__fn1 === window.persistApi.onLayoutChange), true);
    assert.equal(hookResult.setItemCount, 2);
    assert.deepEqual(hookResult.persistedSecondCall, {
      rows: [['url', 'start'], ['listener']],
      sizes: { url: 5, listener: 4, start: 7 },
    });
    assert.deepEqual(await persistPage.evaluate(() => window.paneLayout), {
      rows: [['url', 'start'], ['listener']],
      sizes: { url: 5, listener: 4, start: 7 },
    });

    const throwOk = await persistPage.evaluate(() => {
      const origSet = Storage.prototype.setItem;
      Storage.prototype.setItem = () => { throw new DOMException('QuotaExceededError'); };
      try {
        window.persistApi.onLayoutChange({ rows: [['start']], sizes: { start: 12 } });
      } finally { Storage.prototype.setItem = origSet; }
      return true;
    });
    await persistPage.waitForFunction(() => window.paneLayout?.sizes?.start === 12);
    assert.equal(throwOk, true);
  } finally { await persistPage.close(); }
});
