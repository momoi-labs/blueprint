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
  url = `http://127.0.0.1:${server.httpServer.address().port}/scripts/fixtures/sidebar.html`;
  browser = await chromium.launch();
});
after(async () => { await browser?.close(); await server.close(); });

async function open(query = '', options = {}) {
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 }, ...options });
  page.setDefaultTimeout(5000);
  await page.route('https://fonts.googleapis.com/**', route => route.abort());
  await page.goto(`${url}?${query}`);
  await page.getByRole('heading', { name: 'Overview', exact: true }).waitFor();
  return page;
}

for (const controlled of [false, true]) test(`Header toggle preserves state and focus, controlled=${controlled}`, async () => {
  const page = await open(`headerToggle${controlled ? '&controlled' : ''}`);
  try {
    const toggle = page.getByRole('button', { name: 'Collapse sidebar' });
    assert.equal(await page.locator('.sidebar-toggle').count(), 1);
    assert.equal(await page.locator('.sidebar .sidebar-toggle').count(), 0);
    assert.equal(await page.locator('.topbar .sidebar-toggle').count(), 1);
    assert.equal(await toggle.getAttribute('aria-controls'), await page.locator('.sidebar').getAttribute('id'));
    await toggle.focus(); await page.keyboard.press('Enter');
    const expand = page.getByRole('button', { name: 'Expand sidebar' });
    assert.equal(await expand.getAttribute('aria-expanded'), 'false');
    assert(await expand.evaluate(el => el === document.activeElement));
    await page.keyboard.press('Space');
    assert.equal(await toggle.getAttribute('aria-expanded'), 'true');
    if (controlled) {
      await page.getByRole('button', { name: 'Create application' }).click();
      assert(await expand.evaluate(el => el === document.activeElement), 'Hidden sidebar content hands focus to the visible header control');
    }
    if (screenshots) await page.screenshot({ path: `${screenshots}/sidebar-header-${controlled ? 'controlled' : 'uncontrolled'}.png` });
  } finally { await page.close(); }
});

test('Header toggle works without header content and follows the narrow breakpoint', async () => {
  const page = await open('headerToggle&noHeader&collapsed');
  try {
    const expand = page.getByRole('button', { name: 'Expand sidebar' });
    assert(await expand.isVisible());
    await page.setViewportSize({ width: 390, height: 850 });
    assert.equal(await expand.isVisible(), false);
    await page.getByRole('button', { name: 'Open navigation' }).click();
    assert(await page.getByRole('dialog').getByRole('link', { name: 'Overview', exact: true }).isVisible());
    await page.keyboard.press('Escape');
    await page.getByRole('dialog').waitFor({ state: 'detached' });
    await page.waitForFunction(el => el === document.activeElement, await page.getByRole('button', { name: 'Open navigation' }).elementHandle());
    await page.setViewportSize({ width: 1280, height: 900 });
    assert(await expand.isVisible());
    assert.equal(await expand.getAttribute('aria-expanded'), 'false');
    await page.goto(`${url}?headerToggle&noHeader&plain`);
    assert.equal(await page.locator('.sidebar-toggle').count(), 0);
    assert.equal(await page.locator('.topbar:visible').count(), 0, 'The phone header stays out of a wide screen');
  } finally { await page.close(); }
});

for (const theme of ['light', 'dark']) for (const border of ['square', 'round']) {
  test(`Sidebar collapses without losing navigation or ${theme}/${border} appearance`, async () => {
    const page = await open(`theme=${theme}&border=${border}&marks=arcs`);
    try {
      const sidebar = page.locator('[data-slot="sidebar"]');
      const collapse = page.getByRole('button', { name: 'Collapse sidebar' });
      assert.equal(await collapse.getAttribute('aria-controls'), await sidebar.getAttribute('id'));
      assert.equal(await collapse.getAttribute('aria-expanded'), 'true');
      const expanded = await sidebar.boundingBox();
      assert.equal(expanded.height, 900, 'Rail fills the viewport');
      const radius = await collapse.evaluate(element => getComputedStyle(element).borderRadius);
      if (screenshots) await page.screenshot({ path: `${screenshots}/sidebar-expanded-${theme}-${border}.png` });
      await collapse.focus();
      await page.keyboard.press('Enter');
      const expand = page.getByRole('button', { name: 'Expand sidebar' });
      assert.equal(await expand.getAttribute('aria-expanded'), 'false');
      assert(await expand.evaluate(element => element === document.activeElement));
      const compact = await sidebar.boundingBox();
      assert(compact.width < expanded.width / 2);
      assert.equal(compact.height, 900);
      assert.equal((await page.locator('[data-slot="app-shell-main"]').boundingBox()).x, compact.width);
      assert.equal(await expand.evaluate(element => getComputedStyle(element).borderRadius), radius);
      assert.equal(await page.locator('html').getAttribute('data-border-style'), border);
      assert.equal(await page.locator('html').getAttribute('data-corner-marks'), 'arcs');
      if (screenshots) await page.screenshot({ path: `${screenshots}/sidebar-collapsed-${theme}-${border}.png` });
      await page.keyboard.press('Tab');
      assert(await page.getByRole('link', { name: 'Overview', exact: true }).evaluate(element => element === document.activeElement));
      await page.getByRole('link', { name: 'Applications', exact: true }).click();
      await page.getByRole('heading', { name: 'Applications', exact: true }).waitFor();
      assert.equal(await page.getByRole('link', { name: 'Applications', exact: true }).getAttribute('aria-current'), 'page');
      assert.equal(await sidebar.getAttribute('data-collapsed'), 'true', 'Route changes preserve the preference');
      const labelOnly = page.getByRole('link', { name: 'Settings', exact: true });
      assert((await labelOnly.locator('.sidebar-link-label').boundingBox()).width > 1, 'Destinations without icons keep visible labels');
      await labelOnly.click();
      assert(page.url().endsWith('#settings'), 'Native links still navigate');
      await expand.focus();
      await page.keyboard.press('Space');
      assert.equal(await collapse.getAttribute('aria-expanded'), 'true');
      assert.equal((await sidebar.boundingBox()).width, expanded.width);
      assert.equal(await page.getByRole('status', { name: 'Requested collapse state' }).textContent(), 'false');
    } finally { await page.close(); }
  });
}

test('Controlled collapse returns focus from hidden content and respects the caller', async () => {
  const page = await open('controlled');
  try {
    await page.getByRole('button', { name: 'Create application' }).click();
    const expand = page.getByRole('button', { name: 'Expand sidebar' });
    await expand.waitFor();
    assert(await expand.evaluate(element => element === document.activeElement), 'Hidden actions must not strand focus');
    await expand.click();
    assert.equal(await page.getByRole('button', { name: 'Collapse sidebar' }).getAttribute('aria-expanded'), 'true');
    await page.goto(`${url}?controlled&veto`);
    await page.getByRole('button', { name: 'Collapse sidebar' }).click();
    assert.equal(await page.getByRole('status', { name: 'Requested collapse state' }).textContent(), 'true');
    assert.equal(await page.getByRole('button', { name: 'Collapse sidebar' }).getAttribute('aria-expanded'), 'true', 'Controlled state changes only when the caller accepts it');
  } finally { await page.close(); }
});

test('Collapsed desktop navigation stays available on narrow screens and restores its state', async () => {
  const page = await open('collapsed', { hasTouch: true });
  try {
    const toggle = page.getByRole('button', { name: 'Expand sidebar' });
    const target = await toggle.boundingBox();
    assert(target.width >= 44 && target.height >= 44);
    const link = page.getByRole('link', { name: 'Overview', exact: true });
    const linkBox = await link.boundingBox();
    assert(linkBox.width >= 44 && linkBox.height >= 44, `Navigation touch target: ${JSON.stringify(linkBox)}`);
    await page.setViewportSize({ width: 390, height: 844 });
    assert.equal(await page.getByRole('button', { name: /sidebar/ }).count(), 0);
    const menu = page.getByRole('button', { name: 'Open navigation' });
    const menuBox = await menu.boundingBox();
    assert(menuBox.width >= 44 && menuBox.height >= 44, `Menu touch target: ${JSON.stringify(menuBox)}`);
    await menu.tap();
    const drawer = page.getByRole('dialog');
    assert((await drawer.getByRole('link', { name: 'Overview', exact: true }).boundingBox()).width > 100,
      'The drawer shows labels even when the desktop sidebar is collapsed');
    await drawer.getByRole('link', { name: 'Applications 4', exact: true }).tap();
    await page.getByRole('heading', { name: 'Applications', exact: true }).waitFor();
    await drawer.waitFor({ state: 'detached' });
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    if (screenshots) await page.screenshot({ path: `${screenshots}/sidebar-narrow.png` });
    await page.setViewportSize({ width: 1280, height: 900 });
    await toggle.waitFor();
    assert.equal(await page.locator('[data-slot="sidebar"]').getAttribute('data-collapsed'), 'true');
  } finally { await page.close(); }
});

for (const mode of ['plain', 'topbar']) {
  test(`${mode} layout remains unchanged without opting in`, async () => {
    const page = await open(mode);
    try {
      assert.equal(await page.getByRole('button', { name: /sidebar/ }).count(), 0);
      if (mode === 'plain') assert.equal((await page.locator('[data-slot="sidebar"]').boundingBox()).width, 248);
      else assert.equal(await page.locator('[data-slot="sidebar"]').count(), 0);
    } finally { await page.close(); }
  });
}

test('A hovered navigation item steps its fill under Pixel corners', async () => {
  const page = await open();
  try {
    const item = page.locator('.sidebar .nav-item:not([aria-current="page"])').first();
    await item.hover();
    const paint = () => item.evaluate(el => ({ color: getComputedStyle(el).backgroundColor, image: getComputedStyle(el).backgroundImage }));
    const plain = await paint();
    assert.equal(plain.image, 'none');
    await page.evaluate(() => Object.assign(document.documentElement.dataset, { cornerStyle: 'pixel', frameScope: 'all' }));
    const pixel = await paint();
    assert.equal(pixel.color, 'rgba(0, 0, 0, 0)');
    assert(pixel.image.startsWith(`linear-gradient(${plain.color}, ${plain.color})`), pixel.image);
    await page.evaluate(() => { document.documentElement.dataset.frameScope = 'outer'; });
    assert.deepEqual(await paint(), plain);
  } finally { await page.close(); }
});

const box = (page, selector) => page.locator(selector).first().boundingBox();
const openMark = '.sidebar-header .sidebar-expanded-content .brand-mark';
const railMark = '.sidebar-rail-mark .brand-mark';

for (const placement of ['sidebar', 'header']) test(`The rail keeps the brand mark and expands the sidebar, toggle in ${placement}`, async () => {
  const page = await open(`brandMark&shellLayout${placement === 'header' ? '&headerToggle' : ''}`);
  try {
    assert.equal(await page.locator('.sidebar-rail-mark').count(), 0, 'The open sidebar has no rail mark');
    const before = await box(page, openMark);
    const collapse = page.getByRole('button', { name: 'Collapse sidebar' });
    await collapse.click();
    await page.mouse.move(900, 500);
    const mark = page.locator(railMark);
    assert(await mark.isVisible(), 'The rail shows the mark');
    const after = await mark.boundingBox();
    assert.equal(after.x, before.x, 'The mark keeps its x on collapse');
    assert.equal(after.y, before.y, 'The mark keeps its y on collapse');
    assert.equal(before.x, 17.5, 'The mark starts at the brand inset');
    const expand = page.locator('.sidebar').getByRole('button', { name: 'Expand sidebar' });
    assert.equal(await expand.getAttribute('aria-expanded'), 'false');
    assert.equal(await expand.locator('.sidebar-rail-mark').count(), 1, 'The mark is the expand control');
    await expand.click();
    assert.notEqual(await page.locator('.sidebar').getAttribute('data-collapsed'), 'true', 'A click on the mark expands');
    await page.getByRole('button', { name: 'Collapse sidebar' }).click();
    for (const key of ['Enter', 'Space']) {
      await page.locator('.sidebar').getByRole('button', { name: 'Expand sidebar' }).focus();
      await page.keyboard.press(key);
      assert.notEqual(await page.locator('.sidebar').getAttribute('data-collapsed'), 'true', `${key} on the mark expands`);
      await page.getByRole('button', { name: 'Collapse sidebar' }).click();
    }
  } finally { await page.close(); }
});

for (const border of ['soft', 'inset']) test(`The Header and the sidebar header share one bar, ${border}`, async () => {
  const page = await open(`brandMark&shellLayout&border=${border}`);
  try {
    const head = await box(page, '.sidebar-header');
    const bar = await box(page, '.app-shell-main > .topbar, [data-slot="app-shell-main"] > .topbar');
    assert.equal(head.y + head.height, bar.y + bar.height, 'Both bars end on one line');
    assert.equal(bar.height, 60, 'The bar keeps its height');
    const action = await box(page, '.sidebar-actions');
    assert(action.y >= head.y + head.height, 'The primary action sits below the bar');
    await page.getByRole('button', { name: 'Collapse sidebar' }).click();
    const rail = await box(page, '.sidebar-header');
    assert.equal(rail.y + rail.height, bar.y + bar.height, 'The rail header keeps the bar line');
  } finally { await page.close(); }
});

test('The rail mark hands focus to the Header toggle when it expands', async () => {
  const page = await open('brandMark&shellLayout&collapsed&headerToggle');
  try {
    await page.locator('.sidebar .sidebar-toggle').focus();
    await page.keyboard.press('Enter');
    assert(await page.locator('.topbar .sidebar-toggle').evaluate(el => el === document.activeElement));
  } finally { await page.close(); }
});

test('A floating Header holds the brand and the rail has no mark', async () => {
  const page = await open('brandMark&shellLayout&headerVariant=floating');
  try {
    assert.equal(await page.locator('.app-shell-bar-brand .brand-mark').count(), 1, 'The brand is in the bar');
    assert.equal(await page.locator('.sidebar .brand-mark').count(), 0);
    await page.getByRole('button', { name: 'Collapse sidebar' }).click();
    assert.equal(await page.locator('.sidebar-rail-mark').count(), 0, 'The rail has no mark');
    assert(await page.getByRole('button', { name: 'Expand sidebar' }).isVisible());
  } finally { await page.close(); }
});

for (const query of ['brandMark&shellLayout', 'brandMark&shellLayout&headerVariant=floating', 'brandMark&shellLayout&collapsed']) test(`No sideways scroll at 390px, ${query}`, async () => {
  const page = await open(query, { viewport: { width: 390, height: 850 } });
  try {
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 390);
    assert(await page.locator('.topbar .brand-mark').first().isVisible(), 'The phone header shows the brand');
    if (!query.includes('floating')) assert.equal(await page.locator('.topbar .app-shell-phone-brand .t-label').count(), 0, 'The phone header shows the mark only');
    assert((await box(page, '.topbar')).height < 100, 'The Header keeps its content height');
  } finally { await page.close(); }
});

for (const [label, query, bg] of [
  ['default', '', 'solid'],
  ['inset solid', 'variant=inset', 'solid'],
  ['inset patterned', 'variant=inset', 'construction'],
  ['shellLayout default', 'brandMark&shellLayout', 'solid'],
  ['shellLayout inset solid', 'brandMark&shellLayout&variant=inset', 'solid'],
  ['shellLayout inset patterned', 'brandMark&shellLayout&variant=inset', 'construction'],
  ['shellLayout floating default', 'brandMark&shellLayout&headerVariant=floating', 'solid'],
  ['shellLayout floating inset', 'brandMark&shellLayout&headerVariant=floating&variant=inset', 'construction'],
]) test(`ApplicationShell icons keep their position on collapse, ${label}`, async () => {
  const page = await open(query);
  try {
    await page.evaluate(value => { document.documentElement.dataset.backgroundStyle = value; }, bg);
    const icons = () => page.evaluate(() => [...document.querySelectorAll('.sidebar .nav-item .sidebar-link-icon')].map(el => {
      const rect = (el.querySelector('svg') || el).getBoundingClientRect();
      return { x: rect.x, y: rect.y };
    }));
    const before = await icons();
    assert(before.length >= 3);
    await page.getByRole('button', { name: 'Collapse sidebar' }).click();
    const after = await icons();
    for (let i = 0; i < before.length; i++) {
      assert(Math.abs(after[i].x - before[i].x) <= 0.5 && Math.abs(after[i].y - before[i].y) <= 0.5,
        `${label} icon ${i} shifted (${(after[i].x - before[i].x).toFixed(2)}, ${(after[i].y - before[i].y).toFixed(2)})`);
    }
    await page.getByRole('button', { name: 'Expand sidebar' }).click();
    const reopened = await icons();
    for (let i = 0; i < before.length; i++) {
      assert(Math.abs(reopened[i].x - before[i].x) <= 0.5 && Math.abs(reopened[i].y - before[i].y) <= 0.5,
        `${label} reopen icon ${i} shifted (${(reopened[i].x - before[i].x).toFixed(2)}, ${(reopened[i].y - before[i].y).toFixed(2)})`);
    }
  } finally { await page.close(); }
});

for (const [label, query] of [
  ['sidebar toggle', ''],
  ['header toggle', 'headerToggle'],
  ['header toggle with a rail mark', 'headerToggle&brandMark'],
  ['inset', 'variant=inset'],
  ['shellLayout default', 'brandMark&shellLayout'],
  ['shellLayout inset', 'brandMark&shellLayout&variant=inset'],
]) test(`ApplicationShell icons keep their position on collapse with a fluid-width brand, ${label}`, async () => {
  const page = await open(`fluidBrand&${query}`);
  try {
    const measure = () => page.evaluate(() => ({
      header: document.querySelector('.sidebar-header').getBoundingClientRect().height,
      overflow: document.documentElement.scrollWidth - window.innerWidth,
      icons: [...document.querySelectorAll('.sidebar .nav-item .sidebar-link-icon')].map(el => {
        const rect = (el.querySelector('svg') || el).getBoundingClientRect();
        const hit = document.elementFromPoint(rect.x + rect.width / 2, rect.y + rect.height / 2);
        return { x: rect.x, y: rect.y, hit: el.closest('.nav-item').contains(hit) };
      }),
    }));
    for (const width of [1280, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      const before = await measure();
      assert(before.icons.length >= 3);
      await page.getByRole('button', { name: 'Collapse sidebar' }).click();
      const after = await measure();
      assert(Math.abs(after.header - before.header) <= 0.5, `${label} ${width} header height changed by ${(after.header - before.header).toFixed(2)}`);
      assert.equal(after.overflow, 0, `${label} ${width} scrolls sideways`);
      for (let i = 0; i < before.icons.length; i++) {
        assert(Math.abs(after.icons[i].x - before.icons[i].x) <= 0.5 && Math.abs(after.icons[i].y - before.icons[i].y) <= 0.5,
          `${label} ${width} icon ${i} shifted (${(after.icons[i].x - before.icons[i].x).toFixed(2)}, ${(after.icons[i].y - before.icons[i].y).toFixed(2)})`);
        assert(after.icons[i].hit, `${label} ${width} icon ${i} does not receive the pointer`);
      }
      await page.getByRole('button', { name: 'Expand sidebar' }).first().click();
    }
  } finally { await page.close(); }
});

for (const theme of ['light', 'dark']) test(`Aresta floating sidebar centers collapsed chrome and clips header cleanly in ${theme}`, async () => {
  const page = await open(`theme=${theme}&visualStyle=aresta&accent=aresta&neutral=aresta&brandMark&shellLayout&headerToggle&groups`);
  try {
    const sidebar = page.locator('[data-slot="sidebar"]');
    const sidebarStyles = await sidebar.evaluate(el => {
      const s = getComputedStyle(el);
      return { overflow: s.overflow, borderRadius: s.borderRadius };
    });
    assert.equal(sidebarStyles.overflow, 'clip');
    assert.equal(sidebarStyles.borderRadius, '15px');

    const headerStyles = await page.locator('.sidebar-header').evaluate(el => {
      const s = getComputedStyle(el);
      return { backgroundColor: s.backgroundColor, borderBottomWidth: s.borderBottomWidth, boxShadow: s.boxShadow };
    });
    assert.equal(headerStyles.backgroundColor, 'rgba(0, 0, 0, 0)');
    assert.equal(headerStyles.borderBottomWidth, '0px');
    assert.equal(headerStyles.boxShadow, 'none');

    const icons = () => page.evaluate(() => [...document.querySelectorAll('.sidebar .nav-item .sidebar-link-icon')].map(el => {
      const rect = (el.querySelector('svg') || el).getBoundingClientRect();
      return { x: rect.x, y: rect.y, width: rect.width, height: rect.height };
    }));
    const markBefore = await box(page, openMark);
    const iconsBefore = await icons();

    await page.getByRole('button', { name: 'Collapse sidebar' }).click();
    await page.mouse.move(900, 500);

    const railBox = await sidebar.boundingBox();
    const mainBox = await page.locator('[data-slot="app-shell-main"]').boundingBox();
    assert.equal(railBox.width, 54, `Expected compact 54px floating rail, got ${railBox.width}`);
    assert.equal(mainBox.x, 70, `Expected 70px collapsed track, got ${mainBox.x}`);

    const markAfter = await box(page, railMark);
    const iconsAfter = await icons();
    const activePillLocator = page.locator('.sidebar .nav-item[aria-current="page"]');
    const activePill = await activePillLocator.boundingBox();
    const pillRadius = await activePillLocator.evaluate(el => getComputedStyle(el).borderRadius);

    assert(Math.abs(markAfter.x - markBefore.x) <= 0.5 && Math.abs(markAfter.y - markBefore.y) <= 0.5,
      `Aresta brand mark shifted (${(markAfter.x - markBefore.x).toFixed(2)}, ${(markAfter.y - markBefore.y).toFixed(2)})`);
    const markLeftGap = markAfter.x - railBox.x;
    const markRightGap = (railBox.x + railBox.width) - (markAfter.x + markAfter.width);
    assert(Math.abs(markLeftGap - markRightGap) <= 1, `Brand mark off-center: left=${markLeftGap}, right=${markRightGap}`);

    assert.equal(activePill.width, 36, `Expected 36px square collapsed pill width, got ${activePill.width}`);
    assert.equal(activePill.height, 36, `Expected 36px square collapsed pill height, got ${activePill.height}`);
    assert.equal(pillRadius, '9px');
    const pillLeftGap = activePill.x - railBox.x;
    const pillRightGap = (railBox.x + railBox.width) - (activePill.x + activePill.width);
    assert(Math.abs(pillLeftGap - pillRightGap) <= 1, `Active pill off-center: left=${pillLeftGap}, right=${pillRightGap}`);
    assert(pillLeftGap >= 8 && pillRightGap >= 8, `Active pill cramped against sidebar border: left=${pillLeftGap}, right=${pillRightGap}`);

    for (let i = 0; i < iconsBefore.length; i++) {
      assert(Math.abs(iconsAfter[i].x - iconsBefore[i].x) <= 0.5,
        `Aresta icon ${i} shifted horizontally (${(iconsAfter[i].x - iconsBefore[i].x).toFixed(2)})`);
    }
    const activeIconLeftGap = iconsAfter[0].x - activePill.x;
    const activeIconRightGap = (activePill.x + activePill.width) - (iconsAfter[0].x + iconsAfter[0].width);
    const activeIconTopGap = iconsAfter[0].y - activePill.y;
    const activeIconBottomGap = (activePill.y + activePill.height) - (iconsAfter[0].y + iconsAfter[0].height);
    assert(Math.abs(activeIconLeftGap - activeIconRightGap) <= 1, `Active icon off-center horizontally in pill: left=${activeIconLeftGap}, right=${activeIconRightGap}`);
    assert(Math.abs(activeIconTopGap - activeIconBottomGap) <= 1, `Active icon off-center vertically in pill: top=${activeIconTopGap}, bottom=${activeIconBottomGap}`);

    const divider = await page.evaluate(() => {
      const group = document.querySelector('.sidebar [data-slot="navigation"] > .nav-group + .nav-group');
      const s = getComputedStyle(group, '::before');
      return { content: s.content, width: s.width, height: s.height, bg: s.backgroundColor };
    });
    assert.equal(divider.content, '""');
    assert.equal(divider.width, '20px');
    assert.equal(divider.height, '1px');
    assert.notEqual(divider.bg, 'rgba(0, 0, 0, 0)');

    await page.getByRole('button', { name: 'Expand sidebar' }).first().click();
    const iconsReopened = await icons();
    for (let i = 0; i < iconsBefore.length; i++) {
      assert(Math.abs(iconsReopened[i].x - iconsBefore[i].x) <= 0.5 && Math.abs(iconsReopened[i].y - iconsBefore[i].y) <= 0.5,
        `Aresta reopen icon ${i} shifted`);
    }
  } finally { await page.close(); }
});

test('Aresta collapsed floating sidebar keeps >= 44px touch targets on coarse pointers', async () => {
  const page = await open('theme=light&visualStyle=aresta&accent=aresta&neutral=aresta&brandMark&shellLayout&headerToggle&collapsed', { hasTouch: true });
  try {
    const railBox = await page.locator('[data-slot="sidebar"]').boundingBox();
    const pillBox = await page.locator('.sidebar .nav-item[aria-current="page"]').boundingBox();
    assert(pillBox.width >= 44 && pillBox.height >= 44, `Expected >= 44px touch pill, got ${JSON.stringify(pillBox)}`);
    const leftGap = pillBox.x - railBox.x;
    const rightGap = (railBox.x + railBox.width) - (pillBox.x + pillBox.width);
    assert(Math.abs(leftGap - rightGap) <= 1, `Coarse pill off-center: left=${leftGap}, right=${rightGap}`);
  } finally { await page.close(); }
});

function parseRgbColor(color) {
  const match = color.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/);
  assert(match, `expected rgb color, got ${color}`);
  return [Number(match[1]), Number(match[2]), Number(match[3])];
}
function relLuminance(rgb) {
  const [r, g, b] = rgb.map(v => {
    const s = v / 255;
    return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
function wcagContrast(a, b) {
  const [hi, lo] = [relLuminance(parseRgbColor(a)), relLuminance(parseRgbColor(b))].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

for (const pageWidth of ['', 'full']) test(`Aresta keeps symmetrical 20px content spacing beside the floating sidebar${pageWidth ? ' with data-width' : ''}`, async () => {
  const page = await open(`theme=light&visualStyle=aresta&accent=aresta&neutral=aresta&brandMark&shellLayout&headerToggle${pageWidth ? `&pageWidth=${pageWidth}` : ''}`);
  try {
    for (const state of ['expanded', 'collapsed']) {
      if (state === 'collapsed') await page.getByRole('button', { name: 'Collapse sidebar' }).click();
      const metrics = await page.evaluate(() => {
        const sidebar = document.querySelector('[data-slot="sidebar"]').getBoundingClientRect();
        const topbar = document.querySelector('.topbar');
        const pageEl = document.querySelector('.page');
        const topStyle = getComputedStyle(topbar);
        const pageStyle = getComputedStyle(pageEl);
        const topToggle = topbar.querySelector('.sidebar-toggle').getBoundingClientRect();
        const card = pageEl.querySelector('.card').getBoundingClientRect();
        return {
          sidebarRight: sidebar.right,
          topStart: topStyle.paddingInlineStart,
          topEnd: topStyle.paddingInlineEnd,
          pageStart: pageStyle.paddingInlineStart,
          pageEnd: pageStyle.paddingInlineEnd,
          topLeftGap: topToggle.left - sidebar.right,
          contentLeftGap: card.left - sidebar.right,
          contentRightGap: window.innerWidth - card.right,
        };
      });
      assert.equal(metrics.topStart, '12px', `${state} topbar start padding`);
      assert.equal(metrics.topEnd, '20px', `${state} topbar end padding`);
      assert.equal(metrics.pageStart, '12px', `${state} page start padding`);
      assert.equal(metrics.pageEnd, '20px', `${state} page end padding`);
      assert.equal(metrics.topLeftGap, 20, `${state} topbar gap from floating sidebar`);
      assert.equal(metrics.contentLeftGap, 20, `${state} page content gap from floating sidebar`);
      assert.equal(metrics.contentRightGap, 20, `${state} page content gap from right edge`);
    }
    await page.setViewportSize({ width: 390, height: 850 });
    const narrowPadding = await page.evaluate(() => {
      const s = getComputedStyle(document.querySelector('.page'));
      return { start: s.paddingInlineStart, end: s.paddingInlineEnd };
    });
    assert.equal(narrowPadding.start, narrowPadding.end, 'Narrow viewport keeps symmetric responsive page padding');
  } finally { await page.close(); }
});

for (const theme of ['light', 'dark']) test(`Aresta active sidebar nav badges keep >= 4.5:1 AA contrast in ${theme}`, async () => {
  const page = await open(`theme=${theme}&visualStyle=aresta&accent=aresta&neutral=aresta&brandMark&shellLayout&headerToggle&groups&badgeTones`);
  try {
    for (const [linkName, tone] of [
      ['Applications 4', 'neutral'],
      ['Virtual machines 1', 'danger'],
      ['Audit 2', 'warning'],
    ]) {
      await page.getByRole('link', { name: linkName, exact: true }).click();
      const badge = await page.evaluate(() => {
        const el = document.querySelector('.sidebar .nav-item[aria-current="page"] .badge');
        const s = getComputedStyle(el);
        return { color: s.color, bg: s.backgroundColor };
      });
      assert(!badge.bg.startsWith('rgba(') || badge.bg.endsWith(', 1)'), `${theme} ${tone} badge background should be opaque: ${badge.bg}`);
      const ratio = wcagContrast(badge.color, badge.bg);
      assert(ratio >= 4.5, `${theme} active Aresta ${tone} badge contrast ${ratio.toFixed(2)} < 4.5 (${badge.color} on ${badge.bg})`);
    }
    const extraTones = await page.evaluate(() => {
      const active = document.querySelector('.sidebar .nav-item[aria-current="page"]');
      return ['badge-success', 'badge-info'].map(cls => {
        const span = document.createElement('span');
        span.className = `badge ${cls} badge-count`;
        span.textContent = '3';
        active.append(span);
        const s = getComputedStyle(span);
        const out = { cls, color: s.color, bg: s.backgroundColor };
        span.remove();
        return out;
      });
    });
    for (const { cls, color, bg } of extraTones) {
      const ratio = wcagContrast(color, bg);
      assert(ratio >= 4.5, `${theme} active Aresta ${cls} contrast ${ratio.toFixed(2)} < 4.5 (${color} on ${bg})`);
    }
  } finally { await page.close(); }
});

for (const bg of ['construction', 'grid']) test(`Patterned ${bg} canvas starts below main > .topbar without double-line collision`, async () => {
  const page = await open('brandMark&shellLayout&headerToggle');
  try {
    for (const [label, attrs, expectStartsBelowBar] of [
      ['inset full-brand-bar both', { appShell: 'inset', brandBar: 'full', brandStripe: 'none', backgroundStyle: bg, backgroundStrength: 'quiet', backgroundPlacement: 'both' }, true],
      ['default shell both', { appShell: 'default', brandBar: 'separate', brandStripe: 'none', backgroundStyle: bg, backgroundStrength: 'quiet', backgroundPlacement: 'both' }, true],
      ['inset inside', { appShell: 'inset', brandBar: 'separate', brandStripe: 'none', backgroundStyle: bg, backgroundStrength: 'quiet', backgroundPlacement: 'inside' }, true],
      ['inset separate both', { appShell: 'inset', brandBar: 'separate', brandStripe: 'none', backgroundStyle: bg, backgroundStrength: 'quiet', backgroundPlacement: 'both' }, false],
    ]) {
      await page.evaluate(next => { Object.assign(document.documentElement.dataset, next); }, attrs);
      const metrics = await page.evaluate(() => {
        const shell = document.querySelector('.app-shell');
        const bar = shell.querySelector(':scope > main > .topbar').getBoundingClientRect();
        const layer = getComputedStyle(shell, '::before');
        const bgPos = layer.backgroundPositionY.split(',')[0].trim();
        return {
          barBottom: bar.bottom,
          layerTop: parseFloat(layer.top),
          layerMarginTop: parseFloat(layer.marginTop),
          layerHeight: parseFloat(layer.height),
          layerMarginBottom: parseFloat(layer.marginBottom),
          bgPosY: parseFloat(bgPos),
          viewport: window.innerHeight,
        };
      });
      if (expectStartsBelowBar) {
        assert(Math.abs(metrics.layerTop - metrics.barBottom) <= 0.5, `${bg}/${label}: layer top (${metrics.layerTop}) should match topbar bottom (${metrics.barBottom})`);
        assert(Math.abs(metrics.layerMarginTop - metrics.barBottom) <= 0.5, `${bg}/${label}: layer margin-top (${metrics.layerMarginTop}) should match topbar bottom (${metrics.barBottom})`);
        assert.equal(metrics.bgPosY, -12, `${bg}/${label}: pattern should offset by half a 24px subcell (-12px), got ${metrics.bgPosY}`);
      } else {
        assert.equal(metrics.layerTop, 0, `${bg}/${label}: outer margin stays painted from top`);
        assert(Math.abs(metrics.bgPosY - (metrics.barBottom - 12)) <= 0.5, `${bg}/${label}: pattern Y (${metrics.bgPosY}) should align half a subcell below topbar (${metrics.barBottom - 12})`);
      }
      assert(metrics.layerMarginTop + metrics.layerHeight + metrics.layerMarginBottom <= metrics.viewport + 1, `${bg}/${label}: canvas fits within viewport`);
    }
  } finally { await page.close(); }
});

for (const appShell of ['inset', 'default']) for (const accent of ['cobalt', 'red']) test(`Full brand bar (${appShell}) continues 2px ${accent} accent stripe across main > .topbar`, async () => {
  const page = await open(`brandMark&shellLayout&headerToggle&accent=${accent}`);
  try {
    await page.evaluate(shell => Object.assign(document.documentElement.dataset, {
      appShell: shell, brandBar: 'full', brandStripe: 'accent', backgroundStyle: 'construction',
    }), appShell);
    const lines = await page.evaluate(shell => {
      const header = document.querySelector('.app-shell > .sidebar > .sidebar-header');
      const topbar = document.querySelector('.app-shell > main > .topbar');
      const probe = document.createElement('span');
      probe.style.color = 'var(--color-primary)';
      document.body.append(probe);
      const primary = getComputedStyle(probe).color;
      probe.remove();
      const headerStyle = getComputedStyle(header);
      const afterStyle = getComputedStyle(header, '::after');
      const topbarStyle = getComputedStyle(topbar);
      return {
        primary,
        headerBottom: header.getBoundingClientRect().bottom,
        topbarBottom: topbar.getBoundingClientRect().bottom,
        headerBorderBottom: parseFloat(headerStyle.borderBottomWidth),
        topbarBorderBottom: parseFloat(topbarStyle.borderBottomWidth),
        brandLine: shell === 'inset' ? afterStyle.boxShadow : headerStyle.boxShadow,
        bridgeBg: shell === 'default' ? afterStyle.backgroundColor : null,
        bridgeHeight: shell === 'default' ? parseFloat(afterStyle.height) : null,
        topbarLine: topbarStyle.boxShadow,
      };
    }, appShell);
    const expected = `${lines.primary} 0px -2px 0px 0px inset`;
    assert(Math.abs(lines.headerBottom - lines.topbarBottom) <= 0.5, `Header (${lines.headerBottom}) and topbar (${lines.topbarBottom}) share bottom edge`);
    assert.equal(lines.headerBorderBottom, 0, 'Brand header drops 1px grey bottom border beneath 2px stripe');
    assert.equal(lines.topbarBorderBottom, 0, 'Topbar drops 1px grey bottom border beneath 2px stripe');
    assert.equal(lines.brandLine, expected, 'Brand header paints 2px primary stripe');
    if (appShell === 'default') {
      assert.equal(lines.bridgeBg, lines.primary, 'Default shell bridges the 1px sidebar border with primary color');
      assert.equal(lines.bridgeHeight, 2, 'Default shell bridge matches 2px stripe height');
    }
    assert(lines.topbarLine.startsWith(expected), `Topbar should continue the same 2px primary stripe, got ${lines.topbarLine}`);

    await page.evaluate(() => { document.documentElement.dataset.brandStripe = 'none'; });
    const noneLines = await page.evaluate(shell => {
      const header = document.querySelector('.app-shell > .sidebar > .sidebar-header');
      const topbar = document.querySelector('.app-shell > main > .topbar');
      const headerStyle = getComputedStyle(header);
      const afterStyle = getComputedStyle(header, '::after');
      const topbarStyle = getComputedStyle(topbar);
      return {
        headerBorderWidth: parseFloat(headerStyle.borderBottomWidth),
        headerBorderColor: headerStyle.borderBottomColor,
        topbarBorderWidth: parseFloat(topbarStyle.borderBottomWidth),
        topbarBorderColor: topbarStyle.borderBottomColor,
        brandLine: shell === 'inset' ? afterStyle.boxShadow : headerStyle.boxShadow,
        topbarLine: topbarStyle.boxShadow,
      };
    }, appShell);
    if (appShell === 'inset') {
      const noneMatch = noneLines.brandLine.match(/^(rgba?\([^)]*\)) 0px -1px 0px 0px inset$/);
      assert(noneMatch, `inset brandStripe=none keeps 1px border line, got ${noneLines.brandLine}`);
      assert(noneLines.topbarLine.startsWith(noneMatch[0]), `inset brandStripe=none topbar matches 1px border line, got ${noneLines.topbarLine}`);
    } else {
      assert.equal(noneLines.headerBorderWidth, 1, 'default brandStripe=none keeps 1px header bottom border');
      assert.equal(noneLines.topbarBorderWidth, 1, 'default brandStripe=none keeps 1px topbar bottom border');
      assert.equal(noneLines.headerBorderColor, noneLines.topbarBorderColor, 'default brandStripe=none header and topbar share border color');
      assert.equal(noneLines.topbarLine, 'none', `default brandStripe=none topbar has no stripe shadow, got ${noneLines.topbarLine}`);
    }
  } finally { await page.close(); }
});

for (const theme of ['light', 'dark']) for (const accent of ['red', 'cobalt']) test(`Solid chrome (${theme}, ${accent}) keeps visible sidebar-header and sidebar dividers with brandStripe=none`, async () => {
  const page = await open(`brandMark&shellLayout&headerToggle&theme=${theme}&accent=${accent}`);
  try {
    await page.evaluate(() => Object.assign(document.documentElement.dataset, {
      appShell: 'default', chromeTone: 'solid', brandStripe: 'none', neutral: 'tinted',
    }));
    const m = await page.evaluate(() => {
      const sidebar = document.querySelector('.app-shell > .sidebar');
      const header = sidebar.querySelector(':scope > .sidebar-header');
      const topbar = document.querySelector('.app-shell > main > .topbar');
      const sStyle = getComputedStyle(sidebar);
      const hStyle = getComputedStyle(header);
      const tStyle = getComputedStyle(topbar);
      return {
        sidebarBg: sStyle.backgroundColor,
        sidebarBorder: sStyle.borderRightColor,
        sidebarBorderWidth: parseFloat(sStyle.borderRightWidth),
        headerBg: hStyle.backgroundColor,
        headerBorder: hStyle.borderBottomColor,
        headerBorderWidth: parseFloat(hStyle.borderBottomWidth),
        topbarBg: tStyle.backgroundColor,
        topbarBorder: tStyle.borderBottomColor,
        topbarBorderWidth: parseFloat(tStyle.borderBottomWidth),
      };
    });
    assert.equal(m.headerBorderWidth, 1, 'sidebar-header keeps 1px bottom border');
    assert.equal(m.sidebarBorderWidth, 1, 'sidebar keeps 1px inline-end border');
    assert.equal(m.topbarBorderWidth, 1, 'topbar keeps 1px bottom border');
    assert.equal(m.headerBorder, m.topbarBorder, 'sidebar-header and topbar share solid chrome border color');
    assert.equal(m.sidebarBorder, m.headerBorder, 'sidebar inline-end divider matches solid chrome border color');
    assert.notEqual(m.headerBorder, m.headerBg, 'sidebar-header bottom divider is distinct from header accent-surface fill');
    const vsHeader = wcagContrast(m.headerBorder, m.headerBg);
    const vsSidebar = wcagContrast(m.sidebarBorder, m.sidebarBg);
    assert(vsHeader >= 1.4, `Solid chrome border vs sidebar-header fill (${m.headerBorder} on ${m.headerBg}) should be clearly visible (>= 1.4:1), got ${vsHeader.toFixed(2)}:1`);
    assert(vsSidebar >= 1.8, `Solid chrome border vs sidebar fill (${m.sidebarBorder} on ${m.sidebarBg}) should be clearly visible (>= 1.8:1), got ${vsSidebar.toFixed(2)}:1`);
  } finally { await page.close(); }
});
