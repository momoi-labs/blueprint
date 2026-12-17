import assert from 'node:assert/strict';
import { mkdir, readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { before, after, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
const { chromium } = await import(process.env.PLAYWRIGHT_MODULE || 'playwright');
const axeSource = await readFile(createRequire(import.meta.url).resolve('axe-core/axe.min.js'), 'utf8');
const server = await createServer({ root: fileURLToPath(new URL('../', import.meta.url)), configFile: false, logLevel: 'error', server: { host: '127.0.0.1', port: 0 } });
const shots = process.env.SETTINGS_SHOTS_DIR;
const widths = [390, 640, 759, 760, 960, 1280, 1440];
const shiftWidths = [390, 640, 759, 760, 960, 1280];
let browser, url;
before(async () => {
  await server.listen();
  url = `http://127.0.0.1:${server.httpServer.address().port}/scripts/fixtures/settings.html`;
  browser = await chromium.launch();
  if (shots) await mkdir(shots, { recursive: true });
});
after(async () => { await browser?.close(); await server.close(); });

async function open(query = '', width = 1280) {
  const page = await browser.newPage({ viewport: { width, height: 900 } });
  page.setDefaultTimeout(5000);
  await page.route('https://fonts.googleapis.com/**', route => route.abort());
  await page.goto(`${url}?${query}`);
  await page.locator('[data-slot="settings-layout"]').first().waitFor();
  await page.evaluate(() => document.fonts.ready);
  return page;
}
async function axe(page, label) {
  if (!await page.evaluate(() => 'axe' in window)) await page.addScriptTag({ content: axeSource });
  const result = await page.evaluate(() => window.axe.run(document, { resultTypes: ['violations'] }));
  assert.deepEqual(result.violations.map(v => `${v.id}: ${v.nodes.map(n => n.target.join(' ')).join(', ')}`), [], `axe violations (${label})`);
}
async function shot(page, name) {
  if (shots) await page.screenshot({ path: join(shots, `${name}.png`), fullPage: true });
}
const overflow = page => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
const columns = (page, selector) => page.locator(selector).first().evaluate(el => getComputedStyle(el).gridTemplateColumns.split(' ').length);
const settle = page => page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));

function geometry(page) {
  return page.evaluate(() => {
    const box = el => { const r = el.getBoundingClientRect(); return [r.x, r.y, r.width, r.height]; };
    const row = document.querySelector('[data-testid="row-wm"]');
    return {
      switch: box(document.querySelector('[data-testid="switch-wm"]')),
      label: box(row.querySelector('.settings-switch-label')),
      header: box(row.querySelector('.settings-row-main')),
      body: box(row.querySelector('.settings-row-body')),
      meta: box(document.querySelector('[data-testid="section"] .settings-section-meta')),
      section: box(document.querySelector('[data-testid="section"]')),
      scrollHeight: document.documentElement.scrollHeight,
    };
  });
}

function contrastOf(page, selector) {
  return page.evaluate(selector => {
    const canvas = document.createElement('canvas'); canvas.width = canvas.height = 1;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    const rgba = color => { ctx.clearRect(0, 0, 1, 1); ctx.fillStyle = color; ctx.fillRect(0, 0, 1, 1); return [...ctx.getImageData(0, 0, 1, 1).data]; };
    const lum = ([r, g, b]) => { const f = c => { c /= 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
    const background = el => { for (let node = el; node; node = node.parentElement) { const c = rgba(getComputedStyle(node).backgroundColor); if (c[3] === 255) return c; } return [255, 255, 255, 255]; };
    const out = [];
    for (const el of document.querySelectorAll(selector)) {
      if (![...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim())) continue;
      if (el.closest('button, input, select, textarea, [role="switch"]')) continue;
      const style = getComputedStyle(el);
      const bg = background(el);
      const fg = rgba(style.color);
      const opacity = (() => { let o = 1; for (let n = el; n; n = n.parentElement) o *= Number(getComputedStyle(n).opacity); return o; })();
      const mixed = fg.slice(0, 3).map((c, i) => c * (fg[3] / 255) * opacity + bg[i] * (1 - (fg[3] / 255) * opacity));
      const [a, b] = [lum(mixed), lum(bg)].sort((x, y) => y - x);
      out.push({ text: el.textContent.trim().slice(0, 30), ratio: (a + 0.05) / (b + 0.05) });
    }
    return out;
  }, selector);
}

for (const theme of ['light', 'dark']) {
  test(`Option D fits ${widths.join('/')} in ${theme} with no overflow, no axe violations and readable inactive text`, async () => {
    for (const width of widths) {
      const page = await open(`theme=${theme}`, width);
      try {
        assert.equal(await overflow(page), 0, `overflow at ${width}`);
        assert.equal(await columns(page, '[data-testid="section"]'), width - 32 >= 760 ? 2 : 1, `section columns at ${width}`);
        await axe(page, `${theme} ${width} active`);
        await shot(page, `option-d-${width}-${theme}-active`);
        await page.evaluate(() => window.settings.setActive(false));
        await settle(page);
        assert.equal(await overflow(page), 0, `inactive overflow at ${width}`);
        await axe(page, `${theme} ${width} inactive`);
        const ratios = await contrastOf(page, '[data-testid="row-wm"] .settings-row-body *');
        assert(ratios.length >= 3, 'inactive body has text to measure');
        for (const { text, ratio } of ratios) assert(ratio >= 4.5, `${theme} ${width} "${text}" contrast ${ratio.toFixed(2)}`);
        await shot(page, `option-d-${width}-${theme}-disabled`);
      } finally { await page.close(); }
    }
  });
}

async function assertNoShift(page, label) {
  const on = await geometry(page);
  await page.getByTestId('switch-wm').click();
  await settle(page);
  assert.equal(await page.locator('[data-testid="row-wm"] .settings-row-fieldset').getAttribute('inert'), '');
  assert.deepEqual(await geometry(page), on, `active to inactive at ${label}`);
  await page.getByTestId('switch-wm').click();
  await settle(page);
  assert.deepEqual(await geometry(page), on, `inactive to active at ${label}`);
  await page.evaluate(() => window.settings.setMeta('1 alterado aqui'));
  await settle(page);
  assert.equal(await page.locator('[data-testid="section"] .settings-section-meta').textContent(), '1 alterado aqui');
  assert.deepEqual(await geometry(page), on, `meta empty to filled at ${label}`);
  await page.evaluate(() => window.settings.setMeta(''));
  await settle(page);
  assert.deepEqual(await geometry(page), on, `meta filled to empty at ${label}`);
}

test('Toggling active and meta causes 0.0px shift at every Option D width', async () => {
  for (const width of shiftWidths) {
    const page = await open('', width);
    try {
      await assertNoShift(page, `viewport ${width}`);
    } finally { await page.close(); }
  }
});

test('Exact 759px and 760px containers switch columns at the boundary with 0.0px shift', async () => {
  for (const [container, expected] of [[759, 1], [760, 2]]) {
    const page = await open(`container=${container}`, 1280);
    try {
      assert.equal(await page.getByTestId('split').evaluate(el => el.getBoundingClientRect().width), container, `container width ${container}`);
      assert.equal(await columns(page, '[data-testid="section"]'), expected, `section columns in a ${container}px container`);
      await assertNoShift(page, `container ${container}`);
      assert.equal(await overflow(page), 0);
    } finally { await page.close(); }
  }
});

test('Tab from the Switch skips the whole inactive body, and hide removes it', async () => {
  const page = await open('active=false');
  try {
    const body = page.locator('[data-testid="row-wm"] .settings-row-fieldset');
    assert.equal(await body.evaluate(el => el.disabled && el.inert), true);
    await page.getByTestId('switch-wm').focus();
    const seen = [];
    for (let i = 0; i < 3; i++) {
      await page.keyboard.press('Tab');
      seen.push(await page.evaluate(() => {
        const el = document.activeElement;
        return { inBody: !!el.closest('.settings-row-fieldset'), text: el.getAttribute('aria-labelledby') ? 'switch' : el.textContent.trim() };
      }));
    }
    assert.deepEqual(seen.map(s => s.inBody), [false, false, false]);
    assert.deepEqual(seen.map(s => s.text), ['Lock', 'switch', 'switch'], 'Lock, the next row switch, then the hide row switch');
    const preview = page.getByTestId('preview-wm');
    assert.equal(await preview.count(), 1, 'the inert body keeps its preview link');
    assert.equal(await preview.isVisible(), true);
    await preview.click({ force: true });
    assert.notEqual(await page.evaluate(() => location.hash), '#preview', 'inert link ignores clicks');
    const hidden = page.locator('[data-testid="row-hide"] .settings-row-body');
    assert.equal(await hidden.isHidden(), true);
    await page.getByTestId('switch-hide').click();
    assert.equal(await hidden.isVisible(), true);
    assert.equal(await page.getByTestId('row-hide').locator('.settings-row-fieldset').getAttribute('inert'), null);
  } finally { await page.close(); }
});

test('A 420px container inside a 1440px viewport uses the narrow layout', async () => {
  const page = await open('container=420', 1440);
  try {
    assert.equal(await columns(page, '[data-testid="section"]'), 1);
    assert.equal(await columns(page, '[data-testid="row-wm"] .settings-row-main'), 1, 'a row with actions stacks at <= 460px');
    const rowWidth = await page.locator('[data-testid="row-wm"] .settings-row-right').evaluate(el => [el.getBoundingClientRect().width, el.parentElement.clientWidth - parseFloat(getComputedStyle(el.parentElement).paddingLeft) * 2]);
    assert(Math.abs(rowWidth[0] - rowWidth[1]) < 1, 'the control rail takes the full width');
    assert.equal(await page.locator('.settings-actions-buttons').first().evaluate(el => getComputedStyle(el).gridTemplateColumns.split(' ').length), 2);
    assert.equal(await overflow(page), 0);
  } finally { await page.close(); }
});

test('SettingsSplit inside a Dialog follows the dialog width and keeps popovers unclipped', async () => {
  const page = await open('view=dialog', 1440);
  try {
    const split = page.getByTestId('dialog-split');
    const [splitWidth, groupWidth] = await split.evaluate(el => [el.getBoundingClientRect().width, el.querySelector('.settings-group').getBoundingClientRect().width]);
    assert(splitWidth > 200 && splitWidth < 760, `dialog split ${splitWidth}`);
    assert(Math.abs(splitWidth - groupWidth) < 1, 'the group fills the stacked section');
    await axe(page, 'dialog');
    await page.getByTestId('density').click();
    const listbox = page.getByRole('listbox');
    await listbox.waitFor();
    const visible = await listbox.evaluate(el => { const r = el.getBoundingClientRect(); const hit = document.elementFromPoint(r.x + r.width / 2, r.y + r.height - 4); return el.contains(hit); });
    assert.equal(visible, true, 'the Select list is painted above the dialog');
  } finally { await page.close(); }
});

test('Sidebar variant shows Navigation on wide containers and a Select on narrow ones', async () => {
  const wide = await open('view=sidebar', 1280);
  try {
    assert.equal(await wide.locator('.settings-sidebar-nav').isVisible(), true);
    assert.equal(await wide.locator('.settings-sidebar-select').isVisible(), false);
    assert.equal(await wide.locator('.settings-sidebar-nav [aria-current="page"]').textContent(), 'General');
    assert.equal(await wide.locator('.settings-sidebar-subnav a').count(), 2);
    assert.equal(await columns(wide, '.settings-sidebar-content .settings-section'), 2);
    await axe(wide, 'sidebar wide');
    await shot(wide, 'option-f-1280-light-nav');
    await wide.getByRole('link', { name: 'Alerts' }).click();
    assert.equal(await wide.locator('.settings-sidebar-nav [aria-current="page"]').textContent(), 'Alerts3');
    assert.equal(await wide.locator('.settings-sidebar-subnav').count(), 0);
    await shot(wide, 'option-f-1280-light-after-nav');
  } finally { await wide.close(); }
  const mid = await open('view=sidebar', 960);
  try {
    assert.equal(await mid.locator('.settings-sidebar-nav').isVisible(), true);
    assert.equal(await columns(mid, '.settings-sidebar-content .settings-section'), 1, 'the content column queries its own width, not the viewport');
  } finally { await mid.close(); }
  const narrow = await open('view=sidebar&container=700', 1440);
  try {
    assert.equal(await narrow.locator('.settings-sidebar-nav').isVisible(), false);
    assert.equal(await narrow.locator('.settings-sidebar-select').isVisible(), true);
  } finally { await narrow.close(); }
  const phone = await open('view=sidebar', 390);
  try {
    assert.equal(await overflow(phone), 0);
    await axe(phone, 'sidebar phone');
    await shot(phone, 'option-f-390-light-select');
    await phone.getByRole('combobox', { name: 'Settings section' }).click();
    await phone.getByRole('option', { name: 'Databases' }).click();
    assert.equal(await phone.getByRole('combobox', { name: 'Settings section' }).textContent(), 'Databases');
    assert.equal(await phone.evaluate(() => location.hash), '', 'callback mode leaves the URL alone');
    await shot(phone, 'option-f-390-light-after-select');
  } finally { await phone.close(); }
});

test('Sidebar Select follows section links when no onSectionChange is given', async () => {
  const phone = await open('view=sidebar&mode=links', 390);
  try {
    assert.equal(await phone.locator('.settings-sidebar-select').isVisible(), true);
    const select = phone.getByRole('combobox', { name: 'Settings section' });
    for (const [name, hash] of [['Alerts', '#alerts'], ['Databases', '#databases']]) {
      await select.click();
      await phone.getByRole('option', { name }).click();
      await phone.waitForFunction(([expectedHash, expectedName]) => location.hash === expectedHash
        && document.querySelector('.settings-sidebar-select [role="combobox"]')?.textContent === expectedName, [hash, name]);
      assert.equal(await select.textContent(), name);
    }
    await shot(phone, 'option-f-390-light-links-after-select');
  } finally { await phone.close(); }
});

for (const [query, width] of [['view=sidebar', 1280], ['view=sidebar', 390], ['view=table&aside=open', 1280], ['view=table&aside=open', 390]]) {
  test(`${query} at ${width} has no axe violations in dark theme`, async () => {
    const page = await open(`${query}&theme=dark`, width);
    try {
      await axe(page, `${query} ${width} dark`);
      assert.equal(await overflow(page), 0);
    } finally { await page.close(); }
  });
}

test('Table variant toggles the aside without remounting and collapses below 860px', async () => {
  const page = await open('view=table', 1280);
  try {
    const toggle = page.getByRole('button', { name: 'shared_buffers' });
    await toggle.click();
    assert.equal(await toggle.getAttribute('aria-expanded'), 'true');
    const detail = await toggle.getAttribute('aria-controls');
    assert.equal(await page.locator(`[id="${detail}"]`).isVisible(), true);
    assert.equal(await page.getByRole('button', { name: 'work_mem' }).getAttribute('aria-expanded'), 'true');
    assert.equal(await page.locator('.settings-table-split > .splitter').isVisible(), false);
    await shot(page, 'option-h-1280-light-aside-closed');
    await toggle.focus();
    await page.evaluate(() => { document.body.style.minBlockSize = '3000px'; window.scrollTo(0, 40); });
    const scroll = await page.evaluate(() => window.scrollY);
    assert(scroll > 0, `the page scrolled before toggling (${scroll})`);
    await page.evaluate(() => window.settings.setAsideOpen(true));
    await settle(page);
    assert.equal(await page.evaluate(() => window.mounts), 1, 'children kept their state');
    assert.equal(await toggle.getAttribute('aria-expanded'), 'true');
    assert.equal(await toggle.evaluate(el => document.activeElement === el), true, 'focus stays');
    assert.equal(await page.evaluate(() => window.scrollY), scroll);
    assert.equal(await page.locator('.settings-table-aside').isVisible(), true);
    const splitter = page.getByRole('separator', { name: 'Resize preview' });
    assert.equal(await splitter.isVisible(), true);
    const main = await page.locator('.settings-table-main').evaluate(el => el.getBoundingClientRect().width / el.parentElement.getBoundingClientRect().width);
    assert(main > 0.6 && main < 0.72, `main pane ${main}`);
    const filled = await page.locator('.settings-table-split').evaluate(el => [...el.children].reduce((sum, child) => sum + child.getBoundingClientRect().width, 0) / el.getBoundingClientRect().width);
    assert(Math.abs(filled - 1) < 0.01, `main, splitter and aside fill the split (${filled})`);
    await axe(page, 'table aside open');
    await shot(page, 'option-h-1280-light-aside-open');
    await page.evaluate(() => window.settings.setAsideOpen(false));
    await settle(page);
    assert.equal(await page.evaluate(() => window.mounts), 1);
    assert.equal(await toggle.getAttribute('aria-expanded'), 'true');
  } finally { await page.close(); }
  const narrow = await open('view=table&aside=open', 800);
  try {
    assert.equal(await narrow.locator('.settings-table-split').evaluate(el => getComputedStyle(el).display), 'grid');
    assert.equal(await narrow.locator('.settings-table-split > .splitter').evaluate(el => getComputedStyle(el).display), 'none');
    const [main, aside] = await narrow.evaluate(() => ['.settings-table-main', '.settings-table-aside'].map(s => document.querySelector(s).getBoundingClientRect()).map(r => [r.x, r.y, r.width]));
    assert.equal(main[2], aside[2], 'aside stacks at full width');
    assert(aside[1] > main[1]);
    await narrow.getByTestId('toggle-aside').focus();
    for (let i = 0; i < 12; i++) {
      await narrow.keyboard.press('Tab');
      assert.notEqual(await narrow.evaluate(() => document.activeElement.getAttribute('role')), 'separator');
    }
    assert.equal(await overflow(narrow), 0);
  } finally { await narrow.close(); }
  const phone = await open('view=table&aside=open', 390);
  try {
    assert.equal(await overflow(phone), 0);
    await axe(phone, 'table phone');
    await shot(phone, 'option-h-390-light-stacked');
    const expand = phone.getByRole('button', { name: 'shared_buffers' });
    await expand.click();
    const chevron = expand.locator('.settings-table-chevron');
    await chevron.evaluate(el => Promise.all(el.getAnimations().map(animation => animation.finished)));
    assert(await chevron.evaluate(el => new DOMMatrix(getComputedStyle(el).transform).b > 0.99), 'chevron is rotated 90deg');
    await shot(phone, 'option-h-390-light-expanded');
  } finally { await phone.close(); }
});
