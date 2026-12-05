import assert from 'node:assert/strict';
import { before, after, test } from 'node:test';
import { mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';

const { chromium } = await import(process.env.PLAYWRIGHT_MODULE || 'playwright');
const screenshots = process.env.SCREENSHOT_DIR;
const server = await createServer({ root: fileURLToPath(new URL('../', import.meta.url)), configFile: false, logLevel: 'error', server: { host: '127.0.0.1', port: 0 } });
let browser;
let url;
before(async () => {
  if (screenshots) await mkdir(screenshots, { recursive: true });
  await server.listen();
  url = `http://127.0.0.1:${server.httpServer.address().port}/scripts/fixtures/selection-controls.html`;
  browser = await chromium.launch();
});
after(async () => { await browser?.close(); await server.close(); });

for (const width of [320, 390]) for (const colorScheme of ['light', 'dark']) {
  test(`Long Select at ${width}/${colorScheme} scrolls to both ends and preserves keyboard behavior`, async () => {
    const context = await browser.newContext({ hasTouch: true, viewport: { width, height: 844 }, colorScheme });
    const page = await context.newPage();
    page.setDefaultTimeout(5000);
    await page.route('https://fonts.googleapis.com/**', route => route.abort());
    try {
      await page.goto(url);
      const trigger = page.getByRole('combobox', { name: 'Container', exact: true });
      await trigger.tap();
      const content = page.locator('[data-slot="select-content"]');
      await content.waitFor();
      if (screenshots) await page.screenshot({ path: `${screenshots}/select-${width}-${colorScheme}.png` });
      const box = await content.boundingBox();
      assert(box.y >= 0 && box.y + box.height <= 844, `Popup must fit the viewport: ${JSON.stringify(box)}`);
      const viewport = page.locator('[data-slot="select-viewport"]');
      assert(await viewport.evaluate(element => element.scrollHeight > element.clientHeight), 'Long list needs a real scroll range');
      const session = await context.newCDPSession(page);
      for (const edge of ['last', 'first']) {
        if (edge === 'first') await trigger.tap();
        const bounds = await viewport.boundingBox();
        // Real touch gestures must scroll the list while body scrolling is locked.
        for (let attempt = 0; attempt < 8; attempt++) {
          const reached = await viewport.evaluate((element, edge) => edge === 'first' ? element.scrollTop <= 1 : element.scrollTop + element.clientHeight >= element.scrollHeight - 1, edge);
          if (reached) break;
          const x = bounds.x + bounds.width / 2;
          const start = edge === 'last' ? bounds.y + bounds.height - 30 : bounds.y + 30;
          const end = edge === 'last' ? bounds.y + 30 : bounds.y + bounds.height - 30;
          await session.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y: start }] });
          for (let step = 1; step <= 8; step++) {
            await session.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x, y: start + (end - start) * step / 8 }] });
            await page.evaluate(() => new Promise(requestAnimationFrame));
          }
          await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
        }
        const option = page.getByRole('option', { name: `Container ${edge === 'first' ? 1 : 22}`, exact: true });
        // Check visibility before Playwright can auto-scroll the tap target.
        assert(await option.evaluate(element => {
          const box = element.getBoundingClientRect();
          return box.top >= 0 && box.bottom <= innerHeight;
        }), `${edge} option must be reachable by touch scrolling`);
        await option.tap();
        await page.waitForFunction(() => document.activeElement?.getAttribute('data-slot') === 'select-trigger');
        assert.equal(await page.getByRole('status', { name: 'Selected container' }).textContent(), edge === 'first' ? '1' : '22');
      }
      await trigger.press('Enter');
      await page.getByRole('option', { name: 'Container 1', exact: true }).press('ArrowDown');
      await page.waitForFunction(() => document.activeElement?.textContent === 'Container 3');
      assert.equal(await page.evaluate(() => document.activeElement.textContent), 'Container 3', 'Keyboard navigation skips disabled Container 2');
      await page.keyboard.press('Enter');
      assert.equal(await page.getByRole('status', { name: 'Selected container' }).textContent(), '3');
      await trigger.press('Enter');
      await page.keyboard.press('End');
      await page.waitForFunction(() => document.activeElement?.textContent === 'Container 22');
      await page.keyboard.press('Home');
      await page.waitForFunction(() => document.activeElement?.textContent === 'Container 1');
      await page.keyboard.press('Escape');
      assert.equal(await page.getByRole('status', { name: 'Selected container' }).textContent(), '3', 'Navigation and dismissal do not commit');
      await page.waitForFunction(() => document.activeElement?.getAttribute('data-slot') === 'select-trigger');
    } finally { await context.close(); }
  });
}

for (const width of [320, 390]) for (const hasTouch of [true, false]) for (const compact of [false, true]) {
  test(`Pagination at ${width}/${hasTouch ? 'touch' : 'desktop'}/${compact ? 'compact' : 'full'} has usable targets`, async () => {
    const page = await browser.newPage({ hasTouch, viewport: { width, height: 844 } });
    await page.route('https://fonts.googleapis.com/**', route => route.abort());
    try {
      await page.goto(`${url}?pagination${compact ? '&compact' : ''}`);
      const navigation = page.getByRole('navigation', { name: 'Pagination' });
      await navigation.waitFor();
      if (screenshots) await navigation.screenshot({ path: `${screenshots}/pagination-${width}-${hasTouch ? 'touch' : 'desktop'}-${compact ? 'compact' : 'full'}.png` });
      const pages = navigation.locator('[data-slot="pagination-page"]');
      for (const control of await pages.all()) {
        const box = await control.boundingBox();
        assert.equal(box.height, hasTouch ? 44 : 32);
        if (hasTouch) {
          assert(box.width >= 44, `Page targets must be 44px wide, got ${box.width}`);
          for (const [dx, dy] of [[-21, 0], [21, 0], [0, -21], [0, 21]]) {
            assert(await control.evaluate((element, [dx, dy]) => {
              const box = element.getBoundingClientRect();
              return element.contains(document.elementFromPoint(box.x + box.width / 2 + dx, box.y + box.height / 2 + dy));
            }, [dx, dy]), `Page target overlaps or misses (${dx}, ${dy})`);
          }
          await page.touchscreen.tap(box.x + box.width / 2 + 21, box.y + box.height / 2);
        } else {
          assert(box.width < 44, 'Keep desktop pages compact');
          await control.click();
        }
        assert.equal(await control.getAttribute('aria-current'), 'page');
        assert.equal(await page.getByRole('status', { name: 'Current page' }).textContent(), await control.textContent());
      }
      if (hasTouch) assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'Pagination must fit a narrow page');
      assert.equal(await navigation.locator('[data-slot="pagination-ellipsis"][tabindex]').count(), 0);
      await pages.first().focus();
      await page.keyboard.press('Tab');
      assert(await pages.nth(1).evaluate(element => element === document.activeElement));
      await page.keyboard.press('Enter');
      assert.equal(await page.getByRole('status', { name: 'Current page' }).textContent(), '2');
    } finally { await page.close(); }
  });
}

for (const width of [320, 390, 1280]) for (const hasTouch of [true, false]) {
  test(`Splitter at ${width}/${hasTouch ? 'touch' : 'desktop'} can drag at both edges without intercepting buttons`, async () => {
    const context = await browser.newContext({ hasTouch, viewport: { width, height: 844 } });
    const page = await context.newPage();
    page.setDefaultTimeout(5000);
    await page.route('https://fonts.googleapis.com/**', route => route.abort());
    try {
      await page.goto(`${url}?split`);
      const splitter = page.getByRole('separator', { name: 'Resize panes' });
      await splitter.waitFor();
      if (screenshots) await page.locator('main').screenshot({ path: `${screenshots}/splitter-${width}-${hasTouch ? 'touch' : 'desktop'}.png` });
      const box = await splitter.boundingBox();
      assert.equal(box.width, 1, 'Keep the divider visually 1px wide');
      for (const dx of hasTouch ? [-21, 21] : [-3, 3]) {
        assert(await splitter.evaluate((element, dx) => {
          const box = element.getBoundingClientRect();
          return element.contains(document.elementFromPoint(box.x + box.width / 2 + dx, box.y + 20));
        }, dx), `Divider misses target at ${dx}px`);
      }
      if (hasTouch) {
        const covered = await splitter.evaluate(element => {
          const box = element.getBoundingClientRect();
          const hit = parseFloat(getComputedStyle(element, '::after').width);
          const left = box.x + box.width / 2 - hit / 2;
          const hits = [];
          for (let x = left + 0.5; x < left + hit; x += 1) for (let y = box.y + 0.5; y < box.bottom; y += 4) {
            const under = document.elementsFromPoint(x, y).find(node => node !== element && node.matches('button, a[href], input, select, textarea, [tabindex], [role="button"]'));
            if (under) hits.push(`${under.textContent.trim() || under.tagName} at ${Math.round(x - box.x)}`);
          }
          return { hit, hits: [...new Set(hits)] };
        });
        assert.equal(covered.hit, 44, 'Touch grab area is 44px');
        assert.deepEqual(covered.hits, [], 'No control may sit under the touch grab area');
      }
      for (const name of ['Left', 'Right']) {
        const button = page.getByRole('button', { name, exact: true });
        const bounds = await button.boundingBox();
        const x = hasTouch ? (name === 'Left' ? bounds.x + bounds.width - 2 : bounds.x + 2) : bounds.x + bounds.width / 2;
        const y = bounds.y + bounds.height / 2;
        assert(await button.evaluate((element, { x, y }) => element.contains(document.elementFromPoint(x, y)), { x, y }), 'Divider must not cover adjacent controls');
        if (hasTouch) await page.touchscreen.tap(x, y);
        else await page.mouse.click(x, y);
        assert.equal(await page.getByRole('status', { name: `${name} clicks` }).textContent(), '1');
        assert.equal(await splitter.getAttribute('aria-valuenow'), '50');
      }
      const session = hasTouch ? await context.newCDPSession(page) : null;
      for (const edge of [-1, 1]) {
        const bounds = await splitter.boundingBox();
        const start = bounds.x + bounds.width / 2 + edge * (hasTouch ? 21 : 3);
        const y = bounds.y + 20;
        const splitWidth = await page.locator('[data-slot="split"]').evaluate(element => element.getBoundingClientRect().width);
        const move = splitWidth * 0.1 * edge;
        if (hasTouch) {
          await session.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: start, y }] });
          for (let step = 1; step <= 5; step++) {
            await session.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: start + move * step / 5, y }] });
            await page.evaluate(() => new Promise(requestAnimationFrame));
          }
          await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
        } else {
          await page.mouse.move(start, y);
          await page.mouse.down();
          await page.mouse.move(start + move, y, { steps: 5 });
          await page.mouse.up();
        }
        assert.equal(await splitter.getAttribute('aria-valuenow'), edge === -1 ? '40' : '50', 'Drag must resize by the pointer delta without jumping at the target edge');
        await page.waitForFunction(() => !document.querySelector('[data-slot="splitter"]').classList.contains('dragging'));
        assert(!((await splitter.getAttribute('class')).includes('dragging')), 'Pointer release ends dragging');
      }
      await splitter.focus();
      for (const [key, expected] of [['ArrowLeft', '48'], ['ArrowRight', '50'], ['Home', '25'], ['ArrowLeft', '25'], ['End', '75'], ['ArrowRight', '75']]) {
        await splitter.press(key);
        assert.equal(await splitter.getAttribute('aria-valuenow'), expected, `${key} respects bounds`);
      }
      assert.equal(await page.getByRole('status', { name: 'Left clicks' }).textContent(), '1');
      assert.equal(await page.getByRole('status', { name: 'Right clicks' }).textContent(), '1');
    } finally { await context.close(); }
  });
}
