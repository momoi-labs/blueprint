import assert from 'node:assert/strict';
import { before, after, test } from 'node:test';
import { mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
const { chromium } = await import(process.env.PLAYWRIGHT_MODULE || 'playwright');
const server = await createServer({ root: fileURLToPath(new URL('../', import.meta.url)), configFile: false, logLevel: 'error', server: { host: '127.0.0.1', port: 0 } });
let browser, url;
before(async () => { await server.listen(); url = `http://127.0.0.1:${server.httpServer.address().port}/scripts/fixtures/table-presentation.html`; browser = await chromium.launch(); if (process.env.SCREENSHOT_DIR) await mkdir(process.env.SCREENSHOT_DIR, { recursive: true }); });
after(async () => { await browser?.close(); await server.close(); });
async function open(query = '', options = {}) {
  const page = await browser.newPage({ viewport: { width: 1200, height: 900 }, ...options });
  page.setDefaultTimeout(5000);
  await page.route('https://fonts.googleapis.com/**', route => route.abort());
  await page.goto(`${url}?${query}`);
  await page.getByRole('table', { name: 'comfortable' }).waitFor();
  return page;
}
for (const theme of ['light', 'dark']) test(`Table densities and inline details in ${theme}`, async () => {
  const page = await open(`theme=${theme}`);
  try {
    const measurements = [];
    for (const density of ['compact', 'comfortable', 'spacious']) {
      measurements.push(await page.locator(`#${density} tbody tr`).first().evaluate(el => ({ height: el.getBoundingClientRect().height, font: getComputedStyle(el.firstElementChild).fontSize })));
    }
    assert(measurements[0].height < measurements[1].height && measurements[1].height < measurements[2].height);
    assert.equal(measurements[1].height, 40);
    assert.equal(new Set(measurements.map(m => m.font)).size, 1);
    const toggle = page.locator('#compact').getByRole('button', { name: 'work_mem' });
    await toggle.focus(); await page.keyboard.press('Enter');
    assert.equal(await toggle.getAttribute('aria-expanded'), 'true');
    assert(await toggle.evaluate(el => el === document.activeElement));
    const padding = await page.locator('.table-detail > td').evaluateAll(cells => cells.map(el => getComputedStyle(el).padding));
    assert.deepEqual(padding, ['16px', '16px', '16px']);
    await page.keyboard.press('Space');
    assert.equal(await page.getByRole('link', { name: 'Read documentation' }).count(), 0);
    if (process.env.SCREENSHOT_DIR) await page.screenshot({ path: `${process.env.SCREENSHOT_DIR}/table-densities-${theme}.png`, fullPage: true });
  } finally { await page.close(); }
});
for (const border of ['square', 'round', 'double', 'offset']) test(`Frameless tables suppress ${border} decorations and retain dividers`, async () => {
  const page = await open(`border=${border}&frameless&plain`);
  try {
    const style = await page.locator('#comfortable').evaluate(el => ({ border: getComputedStyle(el).borderTopWidth, background: getComputedStyle(el).backgroundColor, before: getComputedStyle(el, '::before').content, after: getComputedStyle(el, '::after').content }));
    assert.deepEqual(style, { border: '0px', background: 'rgba(0, 0, 0, 0)', before: 'none', after: 'none' });
    assert.equal(await page.locator('#comfortable tbody tr:first-child td').first().evaluate(el => getComputedStyle(el).borderBottomWidth), '1px');
    const plain = await page.locator('#comfortable th').first().evaluate(el => getComputedStyle(el).backgroundColor);
    await page.locator('#comfortable table').evaluate(el => el.dataset.header = 'tinted');
    assert.notEqual(await page.locator('#comfortable th').first().evaluate(el => getComputedStyle(el).backgroundColor), plain);
    if (process.env.SCREENSHOT_DIR && border === 'square') await page.screenshot({ path: `${process.env.SCREENSHOT_DIR}/table-frameless.png`, fullPage: true });
  } finally { await page.close(); }
});
test('Plain headers preserve product-specific selected column colors', async () => {
  const page = await open('plain&selected');
  try {
    const cells = page.locator('#comfortable thead th');
    const colors = await cells.evaluateAll(els => els.map(el => getComputedStyle(el).backgroundColor));
    assert.notEqual(colors[0], colors[1]);
    await cells.nth(1).evaluate(el => el.removeAttribute('data-selected'));
    assert.equal(await cells.nth(1).evaluate(el => getComputedStyle(el).backgroundColor), colors[0]);
  } finally { await page.close(); }
});
for (const width of [320, 390]) test(`Table scroll and controls remain reachable at ${width}px`, async () => {
  const page = await open('frameless', { viewport: { width, height: 850 }, hasTouch: true });
  try {
    await page.locator('table').evaluateAll(tables => tables.forEach(el => el.style.minWidth = '40rem'));
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    const scroller = page.locator('#compact .table-scroll');
    assert(await scroller.evaluate(el => el.scrollWidth > el.clientWidth));
    const target = await page.locator('#compact button').boundingBox();
    assert(target.height >= 44);
  } finally { await page.close(); }
});

for (const theme of ['light', 'dark']) test(`Aresta table uses macOS HIG header, hairlines, outer insets, striping, and right-aligned sort in ${theme}`, async () => {
  const page = await open(`theme=${theme}&visualStyle=aresta&accent=aresta&neutral=aresta&technicalText=mono&border=solid&marks=none&sortable&footer`);
  try {
    const metrics = await page.evaluate(() => {
      const compact = document.querySelector('#compact');
      const cardBg = getComputedStyle(compact).backgroundColor;
      const bodyFont = getComputedStyle(document.body).fontFamily;
      const th0 = compact.querySelector('thead th:first-child');
      const th1 = compact.querySelector('thead th:last-child');
      const th0Style = getComputedStyle(th0);
      const th1Before = getComputedStyle(th1, '::before');
      const td0 = compact.querySelector('tbody tr:nth-child(1) td:first-child');
      const td1 = compact.querySelector('tbody tr:nth-child(1) td:last-child');
      const footer = compact.querySelector('.table-footer');
      const footerStyle = getComputedStyle(footer);
      const oddRow = compact.querySelector('tbody tr:nth-child(1)');
      const evenRow = compact.querySelector('tbody tr:nth-child(2)');
      const sortBtn = th1.querySelector('.th-sort');
      const sortLabel = sortBtn.querySelector('.th-sort-label').getBoundingClientRect();
      const sortIcon = sortBtn.querySelector('.th-sort-icon').getBoundingClientRect();
      return {
        cardBg,
        bodyFont,
        thBg: th0Style.backgroundColor,
        thFont: th0Style.fontFamily,
        thTransform: th0Style.textTransform,
        thSpacing: th0Style.letterSpacing,
        hairlineContent: th1Before.content,
        hairlineWidth: th1Before.width,
        hairlineBg: th1Before.backgroundColor,
        compactThStart: th0Style.paddingInlineStart,
        compactTdStart: getComputedStyle(td0).paddingInlineStart,
        compactTdEnd: getComputedStyle(td1).paddingInlineEnd,
        footerStart: footerStyle.paddingInlineStart,
        footerEnd: footerStyle.paddingInlineEnd,
        oddBg: getComputedStyle(oddRow).backgroundColor,
        evenBg: getComputedStyle(evenRow).backgroundColor,
        sortDir: getComputedStyle(sortBtn).flexDirection,
        sortIconLeftOfLabel: sortIcon.right <= sortLabel.left + 0.5,
        labelRight: sortLabel.right,
        cellRight: td1.getBoundingClientRect().right - parseFloat(getComputedStyle(td1).paddingInlineEnd),
      };
    });
    assert.equal(metrics.thBg, metrics.cardBg, 'Header sits on card surface');
    assert.equal(metrics.thFont, metrics.bodyFont, 'Aresta table header uses body sans even under technical-text=mono');
    assert.equal(metrics.thTransform, 'none');
    assert.equal(metrics.thSpacing, 'normal');
    assert.equal(metrics.hairlineContent, '""');
    assert.equal(metrics.hairlineWidth, '1px');
    assert.notEqual(metrics.hairlineBg, 'rgba(0, 0, 0, 0)');
    assert.equal(metrics.compactThStart, '12px');
    assert.equal(metrics.compactTdStart, metrics.footerStart, 'Compact body cells align with table-footer');
    assert.equal(metrics.compactTdEnd, metrics.footerEnd);
    assert.notEqual(metrics.evenBg, metrics.oddBg, 'Even rows have subtle alternating stripe');
    assert.equal(metrics.sortDir, 'row-reverse');
    assert(metrics.sortIconLeftOfLabel, 'Numeric sort icon sits to the left of the header label');
    assert(Math.abs(metrics.labelRight - metrics.cellRight) <= 1, `Numeric header label right (${metrics.labelRight}) should align with cell content right (${metrics.cellRight})`);

    const evenRow = page.locator('#compact tbody tr').nth(1);
    await evenRow.hover();
    const hoverBg = await evenRow.evaluate(el => getComputedStyle(el).backgroundColor);
    assert.notEqual(hoverBg, metrics.evenBg, 'Hover overrides even-row striping');

    await evenRow.click();
    await page.mouse.move(0, 0);
    const selectedBg = await evenRow.evaluate(el => getComputedStyle(el).backgroundColor);
    assert.notEqual(selectedBg, metrics.evenBg, 'Selection overrides even-row striping');
    assert.notEqual(selectedBg, hoverBg, 'Selection uses selected token');
  } finally { await page.close(); }
});

test('Segmented RadioGroup and .segmented match Input height (36px) on desktop and keep >= 44px on touch', async () => {
  const desktop = await open('theme=light&visualStyle=aresta&accent=aresta&neutral=aresta&border=solid&marks=none&filters');
  try {
    const heights = await desktop.evaluate(() => ({
      input: document.querySelector('#search-input').getBoundingClientRect().height,
      segMd: document.querySelector('#seg-md').getBoundingClientRect().height,
      segPlain: document.querySelector('#seg-plain').getBoundingClientRect().height,
      segXl: document.querySelector('#seg-xl').getBoundingClientRect().height,
    }));
    assert.equal(heights.input, 36);
    assert.equal(heights.segMd, 36, `Segmented RadioGroup should match 36px input height, got ${heights.segMd}`);
    assert.equal(heights.segPlain, 36, `.segmented should match 36px input height, got ${heights.segPlain}`);
    assert(heights.segXl >= 56, `XL segmented RadioGroup keeps >= 56px height, got ${heights.segXl}`);
  } finally { await desktop.close(); }

  const touch = await open('theme=light&visualStyle=aresta&accent=aresta&neutral=aresta&border=solid&marks=none&filters', { hasTouch: true });
  try {
    const touchHeights = await touch.evaluate(() => ({
      radioItem: document.querySelector('#seg-md [role="radio"]').getBoundingClientRect().height,
      segBtn: document.querySelector('#seg-plain button').getBoundingClientRect().height,
    }));
    assert(touchHeights.radioItem >= 44, `Touch segmented radio item should be >= 44px, got ${touchHeights.radioItem}`);
    assert(touchHeights.segBtn >= 44, `Touch .segmented button should be >= 44px, got ${touchHeights.segBtn}`);
  } finally { await touch.close(); }
});
