import assert from 'node:assert/strict';
import { before, after, test } from 'node:test';
import { mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import { decodePng } from './lib/png.mjs';
const { chromium } = await import(process.env.PLAYWRIGHT_MODULE || 'playwright');
const screenshots = process.env.SCREENSHOT_DIR;
const server = await createServer({ root: fileURLToPath(new URL('../', import.meta.url)), configFile: false, logLevel: 'error', server: { host: '127.0.0.1', port: 0 } });
let browser, url;
before(async () => { await server.listen(); url = `http://127.0.0.1:${server.httpServer.address().port}/scripts/fixtures/appearance-frames.html`; browser = await chromium.launch(); if (process.env.SCREENSHOT_DIR) await mkdir(process.env.SCREENSHOT_DIR, { recursive: true }); });
after(async () => { await browser?.close(); await server.close(); });
async function open(query) {
  const page = await browser.newPage({ viewport: { width: 1440, height: 1100 } });
  page.setDefaultTimeout(5000); await page.route('https://fonts.googleapis.com/**', route => route.abort());
  // The first load compiles the fixture through vite, which is slow when other checks run alongside.
  await page.goto(`${url}?${query}`, { timeout: 30000 }); await page.locator('#sample, #solid-square').first().waitFor({ timeout: 30000 });
  return page;
}
const radii = el => { const s = getComputedStyle(el); return [s.borderTopLeftRadius, s.borderTopRightRadius].map(parseFloat); };

for (const theme of ['light', 'dark']) test(`Table bands and separators fill every contour in ${theme}`, async () => {
  const page = await open(`contents&theme=${theme}&corners=pixel&frameScope=all&marks=ticks`);
  try {
    await page.evaluate(() => {
      document.documentElement.style.cssText = '--color-card:rgb(16,16,16);--color-muted:rgb(80,80,80);--color-border:rgb(240,0,240);--color-foreground:rgb(240,0,240)';
    });
    const geomErrors = await page.evaluate(() => {
      const errs = [];
      for (const border of ['solid', 'manga', 'brush', 'double', 'dash', 'rail', 'base', 'offset', 'none']) {
        for (const size of ['small', 'medium', 'large']) {
          Object.assign(document.documentElement.dataset, { borderStyle: border, cornerStyle: ['solid', 'manga', 'brush'].includes(border) ? 'pixel' : 'rounded', cornerSize: size, frameDetail: size });
          for (const id of ['plain-table', 'chrome-table']) {
            const el = document.getElementById(id);
            const content = el.querySelector('.table-surface') || el.querySelector('.table-scroll');
            const frame = el.getBoundingClientRect(), box = content.getBoundingClientRect(), s = getComputedStyle(el);
            const ink = getComputedStyle(el, '::before');
            const geometry = { left: box.left - frame.left, right: frame.right - box.right, border: parseFloat(s.borderLeftWidth), ink: parseFloat(ink.left) || 0 };
            const expected = geometry.border + (['manga', 'brush'].includes(border) ? geometry.ink : 0);
            if (!(Math.abs(geometry.left - expected) < 1 && Math.abs(geometry.right - expected) < 1)) {
              errs.push(`${id}/${border}/${size}: content reaches both frame edges: ${JSON.stringify(geometry)}`);
            }
          }
        }
      }
      return errs;
    });
    assert.deepEqual(geomErrors, []);
    const table = page.locator('#plain-table');
    await table.scrollIntoViewIfNeeded();
    for (const border of ['solid', 'manga', 'brush']) {
      for (const size of ['small', 'medium', 'large']) {
        await page.evaluate(({ border, size }) => {
          Object.assign(document.documentElement.dataset, { borderStyle: border, cornerStyle: 'pixel', cornerSize: size, frameDetail: size });
        }, { border, size });
        const box = await table.boundingBox(), head = await table.locator('thead').boundingBox();
        const clip = { x: Math.floor(box.x - 16), y: Math.floor(box.y - 16), width: Math.ceil(box.width + 32), height: Math.ceil(box.height + 32) };
        const png = await page.screenshot({ clip });
        const img = decodePng(png);
        const y = Math.floor(head.y + head.height / 2 - clip.y);
        const line = Math.round(head.y + head.height - clip.y);
        const at = (x, row) => { const idx = (row * img.width + x) * 4; return [img.data[idx], img.data[idx + 1], img.data[idx + 2]]; };
        const isInk = rgb => rgb[0] > 150 && rgb[1] < 80 && rgb[2] > 150;
        let left = -1, right = -1;
        for (let x = 0; x < img.width; x++) {
          if (isInk(at(x, y))) { if (left < 0) left = x; right = x; }
        }
        let leftInkEnd = left;
        for (let n = 0; n < 16; n++) if (!isInk(at(left + n, y))) { leftInkEnd = left + n; break; }
        let rightInkEnd = right;
        for (let n = 0; n < 16; n++) if (!isInk(at(right - n, y))) { rightInkEnd = right - n; break; }
        let separator = 0;
        for (const dy of [-1, 0, 1]) {
          let count = 0;
          for (let x = left + 4; x < right - 4; x++) if (isInk(at(x, line + dy))) count++;
          if (count > separator) separator = count;
        }
        const pixels = { left: at(leftInkEnd + 1, y), right: at(rightInkEnd - 1, y), separator, span: right - left - 8 };
        for (const edge of [pixels.left, pixels.right]) assert(edge.every(value => Math.abs(value - 80) <= 3), `${border}/${size}: header has no rim, got ${JSON.stringify(pixels)}`);
        assert(pixels.separator >= pixels.span - 2, `${border}/${size}: separator reaches the ink, got ${JSON.stringify(pixels)}`);
      }
    }
    await page.evaluate(() => Object.assign(document.documentElement.dataset, { borderStyle: 'none', cornerStyle: 'rounded', cornerSize: 'large', frameDetail: 'large' }));
    const toggle = page.locator('#plain-table').getByRole('button', { name: 'work_mem' });
    await toggle.focus(); await page.keyboard.press('Enter');
    assert.equal(await toggle.getAttribute('aria-expanded'), 'true');
    assert(await page.locator('#plain-table').getByRole('link', { name: 'Memory details' }).isVisible());
    await page.keyboard.press('Space');
    assert.equal(await page.locator('#plain-table tbody tr:nth-child(2) td').first().evaluate(el => getComputedStyle(el).borderBottomWidth), '0px', 'A hidden detail row does not leave a second bottom border');
  } finally { await page.close(); }
});

test('Frameless tables and frame scopes remove content decoration without losing scroll or controls', async () => {
  const page = await open('contents&frameless&corners=pixel&frameScope=all');
  try {
    for (const border of ['solid', 'manga', 'brush']) for (const scope of ['all', 'panels', 'outer']) {
      await page.evaluate(({ border, scope }) => Object.assign(document.documentElement.dataset, { borderStyle: border, frameScope: scope }), { border, scope });
      const surface = await page.locator('#plain-table .table-surface').evaluate(el => {
        const s = getComputedStyle(el); return [s.margin, s.clipPath, s.backgroundColor];
      });
      assert.deepEqual(surface, ['0px', 'none', 'rgba(0, 0, 0, 0)']);
      if (scope === 'outer') assert.equal(await page.locator('#chrome-table .table-surface').evaluate(el => getComputedStyle(el).margin), '0px');
    }
    for (const width of [320, 390, 1200]) {
      await page.setViewportSize({ width, height: 900 });
      await page.locator('#chrome-table table').evaluate(el => { el.style.minWidth = '120rem'; });
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      const scroller = page.locator('#chrome-table .table-scroll');
      await scroller.evaluate(el => { el.scrollLeft = el.scrollWidth; });
      assert(await scroller.evaluate(el => el.scrollLeft > 0), `${width}: wide rows scroll inside the frame`);
      await page.getByRole('button', { name: 'Next page' }).click();
    }
  } finally { await page.close(); }
});

test('A single-class transparent background clears the pixel fill of a layered editor', async () => {
  const page = await open('contents&corners=pixel&frameScope=all&marks=none');
  try {
    await page.addStyleTag({ content: '.layered-editor { background: transparent; color: transparent; }' });
    const notes = page.locator('#fields > .textarea');
    const paint = () => notes.evaluate(el => { const s = getComputedStyle(el); return { image: s.backgroundImage, color: s.backgroundColor }; });
    assert((await paint()).image.includes('gradient'), 'A plain pixel textarea still paints its fill');
    await notes.evaluate(el => el.classList.add('layered-editor'));
    assert.deepEqual(await paint(), { image: 'none', color: 'rgba(0, 0, 0, 0)' }, 'The consumer background wins');
    if (screenshots) await page.locator('#fields').screenshot({ path: `${screenshots}/layered-editor.png` });
    assert((await page.locator('#fields > .input').evaluate(el => getComputedStyle(el).backgroundImage)).includes('gradient'), 'A plain pixel input still paints its fill');
  } finally { await page.close(); }
});

test('Fields, structured inputs and grouped actions retain their frame scope and keyboard operation', async () => {
  const page = await open('contents&corners=pixel&frameScope=all&marks=none');
  // A reload resets the fixture's state; record it so a failure says why.
  let loads = 0; const errors = [];
  page.on('load', () => loads++); page.on('pageerror', error => errors.push(error.message));
  try {
    const dependencies = page.getByRole('combobox', { name: 'Dependencies', exact: true });
    const filters = page.getByRole('combobox', { name: 'Filters', exact: true });
    for (const border of ['solid', 'manga', 'brush']) for (const scope of ['all', 'panels', 'outer']) {
      await page.evaluate(({ border, scope }) => Object.assign(document.documentElement.dataset, { borderStyle: border, frameScope: scope }), { border, scope });
      for (const [field, frame] of [
        [page.getByRole('textbox', { name: 'Name', exact: true }), '#fields > .input'],
        [page.getByRole('textbox', { name: 'Notes', exact: true }), '#fields > .textarea'],
        [page.getByRole('textbox', { name: 'RAM', exact: true }), '#fields .field-control'],
        [dependencies, '#fields > .chip-input .chip-input-box'],
        [filters, '#fields .filter-box'],
      ]) {
        await field.fill('Retained'); await field.focus();
        const style = await page.locator(frame).evaluate(el => {
          const s = getComputedStyle(el), probe = document.body.appendChild(document.createElement('i'));
          probe.style.color = 'var(--color-focus)'; const focus = getComputedStyle(probe).color; probe.remove();
          return { radius: s.borderRadius, border: s.borderColor, width: s.borderTopWidth, image: s.backgroundImage, outline: s.outlineColor, clip: s.clipPath, focus };
        });
        assert.equal(await field.inputValue(), 'Retained');
        if (scope !== 'all') {
          assert.equal(style.radius, '4px', `${frame}/${border}/${scope}: controls keep standard corners`);
          assert.equal(style.width, '1px');
        } else if (border === 'solid') {
          assert(style.image.includes('linear-gradient'));
          assert.equal(style.border, 'rgba(0, 0, 0, 0)', `${frame}: Pixel has no rectangular border`);
          assert.equal(style.outline, 'rgba(0, 0, 0, 0)', `${frame}: focus follows the stepped edge`);
        } else {
          assert.equal(style.width, '3px', `${frame}/${border}: the field border is the ink`);
          assert(style.clip.startsWith('polygon('), `${frame}/${border}: fields use the irregular control contour`);
          // Border colors transition, so wait for the focused ink to settle.
          await page.waitForFunction(({ frame, focus }) => getComputedStyle(document.querySelector(frame)).borderTopColor === focus, { frame, focus: style.focus }, { timeout: 2000 })
            .catch(() => assert.fail(`${frame}/${border}: focus turns the ink to the focus color`));
          assert.equal(style.outline, 'rgba(0, 0, 0, 0)', `${frame}/${border}: no ring is clipped by the contour`);
        }
      }
      await filters.fill('');
    }
    await page.getByRole('button', { name: 'Edit version', exact: true }).click();
    const editor = page.getByRole('textbox', { name: 'Edit version', exact: true });
    await editor.fill('22'); await editor.press('Enter');
    assert.equal(await page.getByRole('button', { name: 'Edit version', exact: true }).textContent(), '22');
    await page.getByRole('button', { name: 'Remove node', exact: true }).click();
    assert.equal(await page.getByRole('button', { name: 'Edit version', exact: true }).count(), 0);
    // Removing a chip moves focus to the chip field on the next frame. Filling first lets that late focus
    // move land mid-typing, so wait for it.
    await page.waitForFunction(() => document.activeElement?.getAttribute('aria-label') === 'Dependencies');
    await filters.fill('status=active');
    const typed = await filters.inputValue();
    await filters.press('Enter');
    await page.locator('.filter-chip').first().waitFor({ timeout: 3000 }).catch(async () => assert.fail(
      `No filter chip after Enter: typed=${JSON.stringify(typed)}, now=${JSON.stringify(await filters.inputValue())}, reloads=${loads}, errors=${JSON.stringify(errors)}`));
    assert.equal(await filters.inputValue(), '');
    for (const name of ['Previous', 'Following', 'Stop']) {
      const button = page.getByRole('button', { name, exact: true }); await button.focus(); await button.press('Enter');
      assert(await button.evaluate(el => el === document.activeElement));
    }
  } finally { await page.close(); }
});

test('Pixel footer bands retain their fill and leave the corner cutouts clear', async () => {
  const page = await open('contents&corners=pixel&frameScope=all&marks=none');
  try {
    await page.locator('#band-card').evaluate(el => {
      el.style.cssText = '--color-muted:rgb(80,80,80);--color-card:rgb(16,16,16);--color-border:rgb(240,0,240)';
    });
    await page.evaluate(() => {
      document.body.style.background = 'rgb(200,200,200)';
      document.querySelector('#form-card').style.cssText = '--color-warning-surface:rgb(80,80,80);--color-card:rgb(16,16,16)';
    });
    for (const size of ['small', 'medium', 'large']) {
      await page.evaluate(size => document.documentElement.dataset.cornerSize = size, size);
      for (const selector of ['#band-card .card-footer', '#form-card .form-actions']) {
        const footer = page.locator(selector);
        await footer.scrollIntoViewIfNeeded();
        const box = await footer.boundingBox(), png = await footer.screenshot();
        const pixel = await page.evaluate(async source => {
          const image = new Image(); image.src = source; await image.decode();
          const canvas = document.createElement('canvas'); canvas.width = image.width; canvas.height = image.height;
          const ctx = canvas.getContext('2d'); ctx.drawImage(image, 0, 0);
          return [Math.floor(canvas.width / 2), 0].map(x => [...ctx.getImageData(x, canvas.height - 2, 1, 1).data].slice(0, 3));
        }, `data:image/png;base64,${png.toString('base64')}`);
        assert.deepEqual(pixel[0], [80, 80, 80], `${selector}/${size}: the footer retains its band color`);
        assert.deepEqual(pixel[1], [200, 200, 200], `${selector}/${size}: fill does not cover the corner cutout`);
        assert(box.height > 36);
        const button = footer.getByRole('button'); await button.focus(); await page.keyboard.press('Enter');
        assert(await button.evaluate(el => { const b = el.getBoundingClientRect(); return el.contains(document.elementFromPoint(b.x + b.width / 2, b.y + b.height / 2)); }));
      }
    }
  } finally { await page.close(); }
});

test('React dialogs and drawers retain Pixel paint and obey outer-only scope', async () => {
  const page = await open('corners=pixel&frameScope=all&size=large');
  try {
    for (const kind of ['dialog', 'drawer']) {
      await page.getByRole('button', { name: `Open ${kind}`, exact: true }).click();
      const modal = page.getByRole('dialog'); await modal.waitFor();
      const paint = await modal.evaluate(el => {
        const s = getComputedStyle(el), layer = getComputedStyle(el.querySelector(':scope > .panel-shadow > span + span'));
        return { fill: s.backgroundColor, image: s.backgroundImage, border: s.borderColor, shadow: s.boxShadow, layerFill: layer.backgroundColor, layerClip: layer.clipPath };
      });
      assert.match(paint.fill, /(?:\/ 0|, 0\))/);
      // The paint layer fills the steps as one polygon, so the bands are off.
      assert.equal(paint.image, 'none', `${kind}: banded fill seams at fractional zoom`);
      assert.doesNotMatch(paint.layerFill, /(?:\/ 0|, 0\))/, `${kind}: the paint layer carries the Pixel fill`);
      assert.match(paint.layerClip, /^polygon\(/, `${kind}: the Pixel fill follows the steps`);
      assert.match(paint.border, /(?:\/ 0|, 0\))/);
      assert.equal(paint.shadow, 'none', `${kind}: a rectangular shadow cannot fill the Pixel cutouts`);
      await page.evaluate(() => document.documentElement.dataset.frameScope = 'outer');
      assert.equal(await modal.evaluate(el => getComputedStyle(el).borderTopWidth), '0px');
      assert.equal(await modal.evaluate(el => getComputedStyle(el).boxShadow), 'none');
      await page.evaluate(() => document.documentElement.dataset.frameScope = 'all');
      await page.emulateMedia({ forcedColors: 'active' });
      assert.equal(await modal.evaluate(el => getComputedStyle(el).backgroundImage), 'none');
      assert.equal(await modal.evaluate(el => getComputedStyle(el).borderTopWidth), '1px');
      await page.emulateMedia({ forcedColors: 'none' });
      await page.keyboard.press('Escape'); await modal.waitFor({ state: 'hidden' });
      await page.waitForFunction(name => document.activeElement?.textContent === name, `Open ${kind}`);
      await page.evaluate(() => document.documentElement.dataset.frameScope = 'all');
    }
  } finally { await page.close(); }
});
for (const [shape, panel, control] of [['square', [0, 0], [4, 4]], ['soft', [8, 8], [4, 4]], ['round', [16, 16], [8, 8]], ['rounded', [16, 16], [8, 8]], ['asym', [12, 3], [6, 2]]]) test(`${shape} corners survive independent borders, sizes and nested scopes`, async () => {
  const page = await open(`corners=${shape}`);
  try {
    const failures = await page.evaluate(({ shape, panel, control }) => {
      const radii = el => { const s = getComputedStyle(el); return [s.borderTopLeftRadius, s.borderTopRightRadius].map(parseFloat); };
      const eq = (a, b) => a[0] === b[0] && a[1] === b[1];
      const errors = [];
      for (const [size, scale] of [['small', .5], ['medium', 1], ['large', 1.5], ['off', 0]]) {
        document.documentElement.dataset.cornerSize = size;
        for (const border of ['solid', 'none', 'rail', 'dash', 'bevel', 'double', 'base', 'offset']) {
          document.documentElement.dataset.borderStyle = border;
          const expectedPanel = panel.map(n => n * scale);
          const expectedControl = control.map(n => n * (shape === 'square' && scale !== 0 ? 1 : scale));
          for (const selector of ['#sample', '#sample .table-wrap', '#nested .card']) {
            const actual = radii(document.querySelector(selector));
            if (!eq(actual, expectedPanel)) errors.push(`${selector}: ${border}/${size} got ${actual} expected ${expectedPanel}`);
          }
          const fc = radii(document.querySelector('#sample .field-control'));
          if (!eq(fc, expectedControl)) errors.push(`field-control: ${border}/${size} got ${fc} expected ${expectedControl}`);
          const btn = radii(document.querySelector('#sample button'));
          if (!eq(btn, expectedControl)) errors.push(`button: ${border}/${size} got ${btn} expected ${expectedControl}`);
        }
      }
      document.documentElement.dataset.cornerSize = 'off';
      document.querySelector('#nested').dataset.cornerSize = 'medium';
      const restored = radii(document.querySelector('#nested .card'));
      if (!eq(restored, panel)) errors.push(`nested restore got ${restored} expected ${panel}`);
      return errors;
    }, { shape, panel, control });
    assert.deepEqual(failures, []);
  } finally { await page.close(); }
});

test('Square controls are square only when frames include controls', async () => {
  const page = await open('corners=square');
  try {
    for (const [scope, expected] of [['all', [0, 0]], ['panels', [4, 4]], ['outer', [4, 4]]]) for (const size of ['small', 'medium', 'large']) {
      await page.evaluate(({ scope, size }) => Object.assign(document.documentElement.dataset, { frameScope: scope, cornerSize: size }), { scope, size });
      for (const selector of ['#sample .field-control', '#sample button']) assert.deepEqual(await page.locator(selector).evaluate(radii), expected, `${scope}/${size}: ${selector}`);
    }
  } finally { await page.close(); }
});

test('Square switches are square only when frames include controls', async () => {
  const page = await browser.newPage({ viewport: { width: 1000, height: 400 } });
  page.setDefaultTimeout(5000); await page.route('https://fonts.googleapis.com/**', route => route.abort());
  await page.goto(`${url}?controls&corners=square`); await page.locator('#controls').waitFor();
  try {
    for (const [scope, expected] of [['all', '0px'], ['panels', '9999px']]) {
      await page.evaluate(scope => document.documentElement.dataset.frameScope = scope, scope);
      const shapes = await page.evaluate(() => {
        const radius = (el, pseudo) => getComputedStyle(el, pseudo).borderTopLeftRadius;
        const react = document.querySelector('button[data-slot="switch"]'), native = document.querySelector('.switch input');
        return [radius(react), radius(react.querySelector('[data-slot="switch-thumb"]')), radius(native), radius(native, '::after')];
      });
      assert.deepEqual(shapes, Array(4).fill(expected), `${scope}: switch tracks and thumbs`);
    }
  } finally { await page.close(); }
});

test('Legacy border presets preserve their radii without a corner override', async () => {
  const page = await open('border=square');
  try {
    for (const [border, panel, control] of [['square', [0, 0], [4, 4]], ['soft', [8, 8], [4, 4]], ['round', [16, 16], [8, 8]], ['asym', [12, 3], [6, 2]], ['rail', [6, 6], [3, 3]]]) {
      await page.evaluate(border => document.documentElement.dataset.borderStyle = border, border);
      assert.deepEqual(await page.locator('#sample').evaluate(radii), panel);
      assert.deepEqual(await page.locator('#sample .field-control').evaluate(radii), control);
    }
  } finally { await page.close(); }
});

for (const theme of ['light', 'dark']) test(`Frameless surfaces keep separators, fields and modal focus in ${theme}`, async () => {
  const page = await open(`border=none&corners=rounded&theme=${theme}`);
  const frameless = async locator => {
    const style = await locator.evaluate(el => { const s = getComputedStyle(el); return [s.borderTopWidth, s.boxShadow, getComputedStyle(el, '::before').content, getComputedStyle(el, '::after').content]; });
    assert.deepEqual(style, ['0px', 'none', 'none', 'none']);
  };
  try {
    for (const selector of ['#sample', '#sample .table-wrap', '#code', '#log', '#palette', '#inset']) await frameless(page.locator(selector));
    assert.equal(await page.locator('#sample .card-footer').evaluate(el => getComputedStyle(el).borderTopWidth), '1px');
    assert.equal(await page.locator('#sample tr:first-child td').first().evaluate(el => getComputedStyle(el).borderBottomWidth), '1px');
    assert.equal(await page.locator('#sample .alert').evaluate(el => getComputedStyle(el).borderInlineStartWidth), '4px');
    const input = page.getByRole('spinbutton', { name: 'RAM' });
    await input.fill('16'); await input.focus();
    assert.equal(await input.evaluate(el => getComputedStyle(el.parentElement).outlineWidth), '2px');
    assert.equal(await input.evaluate(el => getComputedStyle(el.parentElement).borderTopWidth), '1px');
    assert.equal(await page.locator('#nested .card').evaluate(el => getComputedStyle(el).borderTopWidth), '1px');
    assert.equal(await page.locator('#nested .card').evaluate(el => getComputedStyle(el, '::before').content), '""');
    for (const kind of ['dialog', 'drawer']) {
      const trigger = page.getByRole('button', { name: `Open ${kind}`, exact: true });
      await trigger.click();
      const modal = page.getByRole('dialog'); await modal.waitFor(); await frameless(modal);
      if (process.env.SCREENSHOT_DIR) await page.screenshot({ path: `${process.env.SCREENSHOT_DIR}/frameless-${kind}-${theme}.png` });
      await page.keyboard.press('Escape'); await modal.waitFor({ state: 'hidden' });
      await page.waitForFunction(name => document.activeElement?.textContent === name, `Open ${kind}`);
    }
    assert.equal(await input.inputValue(), '16');
  } finally { await page.close(); }
  if (process.env.SCREENSHOT_DIR) {
    const matrix = await open(`matrix&theme=${theme}`);
    try { await matrix.screenshot({ path: `${process.env.SCREENSHOT_DIR}/borders-and-corners-${theme}.png`, fullPage: true }); }
    finally { await matrix.close(); }
  }
});

for (const theme of ['light', 'dark']) test(`Canvas watermark, scope boundaries and native controls in ${theme}`, async () => {
  const page = await open(`canvas&theme=${theme}&corners=pixel&marks=ticks&outerBorderStyle=brush&outerCornerMarks=none&frameScope=panels&markScope=outer&backgroundStyle=momoi&panelFill=translucent`);
  try {
    const style = (el, pseudo) => { const s = getComputedStyle(el, pseudo); return { content: s.content, background: s.backgroundImage, color: s.backgroundColor, mask: s.maskImage, clip: s.clipPath, pointer: s.pointerEvents, opacity: s.opacity }; };
    const canvas = await page.locator('#canvas').evaluate(style, '::before');
    assert(canvas.mask.includes('svg'));
    assert.equal(canvas.background, 'none');
    assert.equal(canvas.pointer, 'none');
    assert.equal(canvas.opacity, '0.14');
    assert.equal((await page.locator('#outer').evaluate(style)).color, 'rgba(0, 0, 0, 0)');
    assert((await page.locator('#outer').evaluate(style, '::before')).clip.startsWith('polygon('));
    assert((await page.locator('#sample').evaluate(style, '::before')).clip.startsWith('polygon('));
    assert.equal((await page.locator('#nested .card').evaluate(style, '::before')).clip, 'none', 'A local corner override clears pixel geometry');
    assert.equal((await page.locator('#sample').evaluate(style, '::after')).content, 'none', 'Outer-only marks do not leak into cards');
    await page.evaluate(() => { document.documentElement.dataset.frameScope = 'outer'; document.documentElement.dataset.markScope = 'panels'; });
    assert.equal((await page.locator('#sample').evaluate(style, '::before')).content, 'none');
    assert.notEqual((await page.locator('#sample').evaluate(style, '::after')).content, 'none', 'Mark scope is independent of frame scope');
    await page.evaluate(() => { document.documentElement.dataset.frameScope = 'all'; document.documentElement.dataset.markScope = 'all'; });
    const input = page.getByRole('textbox', { name: 'Native field', exact: true });
    await input.fill('User data'); await input.focus();
    assert.equal(await input.inputValue(), 'User data');
    assert((await input.evaluate(style)).background.includes('linear-gradient'));
    assert.equal((await input.evaluate(style)).clip, 'none', 'The native input and its focus outline are not clipped');
    const paint = await page.evaluate(() => {
      const probe = document.createElement('span'); document.body.append(probe);
      const color = token => { probe.style.color = `var(${token})`; return getComputedStyle(probe).color; };
      const result = {
        button: getComputedStyle(document.querySelector('#sample button')).backgroundImage.includes(color('--color-primary')),
        error: getComputedStyle(document.querySelector('[aria-label="Native field"]')).backgroundImage.includes(color('--color-danger')),
      };
      probe.remove(); return result;
    });
    assert.equal(paint.button, true, 'Pixel preserves the primary button fill');
    assert.equal(paint.error, true, 'Pixel preserves the invalid field border color');
    const trigger = page.getByRole('button', { name: 'Open dialog', exact: true });
    await trigger.click();
    const dialog = page.getByRole('dialog'); await dialog.waitFor();
    assert((await dialog.evaluate(style, '::before')).clip.startsWith('polygon('), 'Portal keeps inner pixel style');
    assert(!(await dialog.evaluate(style)).background.includes('momoi'), 'Portal does not duplicate the watermark');
    await page.keyboard.press('Escape'); await dialog.waitFor({ state: 'hidden' });
    await page.waitForFunction(() => document.activeElement?.textContent === 'Open dialog');
    for (const width of [1440, 768, 375, 320]) {
      await page.setViewportSize({ width, height: 900 });
      const geometry = await page.evaluate(() => {
        const canvas = document.querySelector('#canvas'); const outer = document.querySelector('#outer');
        const css = getComputedStyle(canvas, '::before'); const rect = outer.getBoundingClientRect();
        return { size: css.backgroundSize, position: css.backgroundPosition, margin: parseFloat(getComputedStyle(outer).marginRight), width: rect.width, overflow: document.documentElement.scrollWidth > innerWidth };
      });
      const symbol = width < 700 ? '64px' : '160px';
      assert(geometry.size.includes(symbol), `The symbol has a ${symbol} preferred width`);
      assert(geometry.position.includes('8px'), 'Both edge insets are 8px');
      assert.equal(geometry.margin, width < 700 ? 0 : 16, 'The signature uses the same frame margin as other patterns');
      const watermarkFrame = await page.locator('#outer').boundingBox();
      await page.evaluate(() => document.documentElement.dataset.backgroundStyle = 'momoi-repeat');
      assert.deepEqual(await page.locator('#outer').boundingBox(), watermarkFrame, 'Switching between a watermark and repeating symbols does not resize the frame');
      await page.evaluate(() => document.documentElement.dataset.backgroundStyle = 'momoi');
      assert(geometry.width > 150, 'The frame remains usable on narrow screens');
      assert.equal(geometry.overflow, false, `No document overflow at ${width}`);
      if (process.env.SCREENSHOT_DIR) await page.screenshot({ path: `${process.env.SCREENSHOT_DIR}/canvas-${theme}-${width}.png`, fullPage: true });
    }
  } finally { await page.close(); }
});

test('New border contours, clearance, patterns and frameless suppression compose', async () => {
  const page = await open('canvas&corners=rounded&outerCornerStyle=pixel&outerCornerMarks=diagonal&backgroundStyle=dots');
  try {
    for (const border of ['solid', 'none', 'manga', 'brush']) {
      await page.evaluate(border => { document.documentElement.dataset.borderStyle = border; document.documentElement.dataset.outerBorderStyle = border; }, border);
      for (const id of ['#sample', '#outer']) {
        const result = await page.locator(id).evaluate(el => { const p = getComputedStyle(el, '::before'); return { content: p.content, mask: p.maskImage, clip: p.clipPath, position: p.maskPosition }; });
        if (border === 'none') assert.equal(result.content, 'none');
        if (border === 'manga') { assert(result.clip.startsWith('polygon(')); assert.equal(result.mask, 'none'); }
        if (border === 'brush') { assert(result.clip.startsWith('polygon(')); assert.equal(result.mask, 'none'); }
      }
    }
    for (const background of ['solid', 'dots', 'grid', 'crosses', 'construction', 'guides', 'fibers', 'hatch', 'masu', 'koshi', 'ajiro', 'weave', 'momoi', 'momoi-repeat', 'screentone']) {
      await page.evaluate(background => document.documentElement.dataset.backgroundStyle = background, background);
      const image = await page.locator('#canvas').evaluate(el => { const s = getComputedStyle(el, '::before'); return [s.backgroundImage, s.maskImage]; });
      assert.equal(image.every(value => value === 'none'), background === 'solid', background);
    }
    await page.evaluate(() => { document.documentElement.dataset.borderStyle = 'offset'; document.documentElement.dataset.markClearance = 'sheet'; document.documentElement.dataset.cornerMarks = 'brackets'; });
    // Sheet marks sit on the center of the grid gap, outside the offset stroke.
    const sheet = await page.locator('#sample').evaluate(el => { const mark = getComputedStyle(el, '::after'); return { top: parseFloat(mark.top) - parseFloat(mark.outlineWidth) + parseFloat(getComputedStyle(el).borderTopWidth), line: parseFloat(mark.outlineWidth), gap: parseFloat(getComputedStyle(el).getPropertyValue('--presentation-grid-gap')), stroke: parseFloat(getComputedStyle(el).getPropertyValue('--appearance-effect-clearance')) }; });
    assert(sheet.line > 0 && sheet.top <= -sheet.gap / 2 && sheet.top + sheet.line >= -sheet.gap / 2 && sheet.gap / 2 > sheet.stroke, `Offset plus drawing-sheet clearance stays outside the frame: ${JSON.stringify(sheet)}`);
  } finally { await page.close(); }
});

// Side rail, Weighted base and Offset outline are hard shadows: light from the
// right, from above, and from the top left. Each frame is compared with Solid
// in flat test colors: border and shadow red, outside and fill distinct.
const casts = { rail: [-1, 0], base: [0, 1], offset: [1, 1] };
const shadowFrames = [
  ...['rounded', 'asym', 'square'].flatMap(corners => Object.keys(casts).map(border => ({ query: `corners=${corners}`, border, shapes: { '#sample': corners, '#outer': corners } }))),
  // The outer frame resolves its own corners when they differ from the panels.
  { query: 'corners=rounded&outerCornerStyle=square', border: 'rail', shapes: { '#sample': 'rounded', '#outer': 'square' } },
  { query: 'corners=square&outerCornerStyle=rounded', border: 'base', shapes: { '#sample': 'square', '#outer': 'rounded' } },
];
test('Shadow border styles cast away from the light and keep the panel geometry', async () => {
  const colors = ':root, [data-theme] { --color-border-strong: rgb(255, 0, 0) !important; --color-border: rgb(255, 0, 0) !important; --color-card: rgb(255, 255, 255) !important; --color-background: rgb(0, 160, 0) !important; --color-sidebar: rgb(0, 0, 0) !important; --color-accent-surface: rgb(0, 0, 0) !important; } :root { --shadow-xs: 0 0 transparent; }';
  const byQuery = new Map();
  for (const frame of shadowFrames) {
    if (!byQuery.has(frame.query)) byQuery.set(frame.query, []);
    byQuery.get(frame.query).push(frame);
  }
  const analyzeShadow = (S, T, box, radius, direction, outside, fill) => {
    const scale = S.width / (box.width + 20);
    const at = (img, x, y) => {
      const i = (Math.round(y) * img.width + Math.round(x)) * 4;
      return [img.data[i], img.data[i + 1], img.data[i + 2]];
    };
    const near = (a, b, d = 60) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) < d;
    const red = p => p[0] > 180 && p[1] < 90 && p[2] < 90;
    const L = 10 * scale, Tp = 10 * scale, R = L + box.width * scale - 1, B = Tp + box.height * scale - 1;
    const span = (from, to) => Array.from({ length: Math.floor(to - from) }, (_, n) => from + n);
    const margin = (radius + 6) * scale;
    const xs = span(L + margin, R - margin), ys = span(Tp + margin, B - margin);
    const strip = (img, side, from, to) => {
      let hits = 0, total = 0;
      for (let d = from * scale; d <= to * scale; d++) {
        if (side === 'left') for (const y of ys) { total++; if (red(at(img, L - d, y))) hits++; }
        if (side === 'right') for (const y of ys) { total++; if (red(at(img, R + d, y))) hits++; }
        if (side === 'top') for (const x of xs) { total++; if (red(at(img, x, Tp - d))) hits++; }
        if (side === 'bottom') for (const x of xs) { total++; if (red(at(img, x, B + d))) hits++; }
      }
      return hits / total;
    };
    const sides = ['left', 'right', 'top', 'bottom'];
    const out = Object.fromEntries(sides.map(side => [side, strip(T, side, 1.5, 2.5)]));
    const inside = Object.fromEntries(sides.map(side => [side, strip(T, side, -2.5, -1.5)]));
    let changed = 0, gaps = 0;
    const w = S.width, h = S.height;
    const sd = S.data, td = T.data;
    const ring = (x, y) => x >= L && x <= R && y >= Tp && y <= B && Math.min(x - L, R - x, y - Tp, B - y) < 6 * scale;
    const isOutside = (x, y) => {
      const i = (Math.round(y) * w + Math.round(x)) * 4;
      const dr = sd[i] - outside[0], dg = sd[i + 1] - outside[1], db = sd[i + 2] - outside[2];
      return dr * dr + dg * dg + db * db < 3600;
    };
    const length = Math.hypot(direction[0], direction[1]);
    const ux = direction[0] / length, uy = direction[1] / length;
    for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
      const i = (y * w + x) * 4;
      const sr = sd[i], sg = sd[i + 1], sb = sd[i + 2];
      const tr = td[i], tg = td[i + 1], tb = td[i + 2];
      const same = sr === tr && sg === tg && sb === tb;
      if (!same && ring(x, y) && !isOutside(x, y)) {
        let adjOut = false;
        for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [1, 1], [-1, 1], [1, -1]]) {
          if (isOutside(x + dx, y + dy)) { adjOut = true; break; }
        }
        if (!adjOut) {
          const nearRed = (sr - 255) ** 2 + sg * sg + sb * sb < 1600;
          const nearFill = (sr - fill[0]) ** 2 + (sg - fill[1]) ** 2 + (sb - fill[2]) ** 2 < 1600;
          const nearST = (sr - tr) ** 2 + (sg - tg) ** 2 + (sb - tb) ** 2 < 1600;
          if ((nearRed || nearFill) && !nearST) changed++;
        }
      }
      if (tr > 180 && tg < 90 && tb < 90 && isOutside(x, y)) {
        for (let step = 1; step <= 4 * scale; step++) {
          const px = x - ux * step, py = y - uy * step;
          if (!isOutside(px, py)) break;
          const pi = (Math.round(py) * w + Math.round(px)) * 4;
          const dr = td[pi] - outside[0], dg = td[pi + 1] - outside[1], db = td[pi + 2] - outside[2];
          if (dr * dr + dg * dg + db * db < 3600) { gaps++; break; }
        }
      }
    }
    return { out, inside, changed, gaps };
  };

  const failures = [];
  await Promise.all([...byQuery.entries()].map(async ([query, frames]) => {
    const page = await browser.newPage({ viewport: { width: 1440, height: 1100 }, deviceScaleFactor: 2 });
    page.setDefaultTimeout(5000);
    await page.route('https://fonts.googleapis.com/**', route => route.abort());
    const cdp = await page.context().newCDPSession(page);
    try {
      await page.goto(`${url}?canvas&marks=none&${query}`, { timeout: 30000 });
      await page.locator('#outer #sample').waitFor({ timeout: 30000 });
      await page.addStyleTag({ content: colors });
      const solidCache = new Map();
      const shot = async (id, border) => {
        await page.evaluate(border => { document.documentElement.dataset.borderStyle = border; }, border);
        const el = page.locator(id);
        await el.scrollIntoViewIfNeeded();
        const box = await el.boundingBox();
        const pad = 10;
        const png = await page.screenshot({ clip: { x: box.x - pad, y: box.y - pad, width: box.width + 2 * pad, height: box.height + 2 * pad } });
        return { img: decodePng(png), box, radius: await el.evaluate(el => parseFloat(getComputedStyle(el).borderTopLeftRadius)) };
      };
      for (const frame of frames) {
        for (const [id, shape] of Object.entries(frame.shapes)) {
          if (!solidCache.has(id)) solidCache.set(id, await shot(id, 'solid'));
          const solid = solidCache.get(id);
          const cast = await shot(id, frame.border);
          const result = analyzeShadow(solid.img, cast.img, solid.box, solid.radius, casts[frame.border], id === '#outer' ? [0, 0, 0] : [0, 160, 0], id === '#outer' ? [0, 160, 0] : [255, 255, 255]);
          const [dx, dy] = casts[frame.border];
          const castSides = [dx < 0 && 'left', dx > 0 && 'right', dy < 0 && 'top', dy > 0 && 'bottom'].filter(Boolean);
          const name = `${id} ${frame.border} ${frame.query} (${shape})`;
          const check = (ok, message) => { if (!ok) failures.push(`${name}: ${message} ${JSON.stringify(result)}`); };
          const within = shape === 'square' && frame.border !== 'offset';
          for (const side of ['left', 'right', 'top', 'bottom']) {
            const casting = castSides.includes(side);
            check(casting && !within ? result.out[side] > .9 : result.out[side] < .02, `outside ${side}`);
            check(casting && within ? result.inside[side] > .6 : result.inside[side] < .02, `inside ${side}`);
          }
          if (shape !== 'square') {
            check(result.changed <= 6, 'the panel border and fill match Solid');
            check(result.gaps === 0, 'the shadow meets the panel without a gap');
          }
        }
      }
    } finally { await cdp.detach().catch(() => {}); await page.close(); }
  }));
  assert.deepEqual(failures, []);
});

// At the curved joint, an opaque translated frame must cover the background
// underneath the antialiased border. A separate shadow overlay leaks green here.
for (const dpr of [1, 2]) test(`Curved Card and Diagram casts have no background seam at DPR ${dpr}`, async () => {
  const page = await browser.newPage({ viewport: { width: 800, height: 600 }, deviceScaleFactor: dpr });
  await page.route('https://fonts.googleapis.com/**', route => route.abort());
  try {
    await page.goto(`${url}?casts&corners=rounded&marks=none`);
    await page.locator('#cast-card').waitFor();
    await page.addStyleTag({ content: ':root, [data-theme] { --color-border-strong: red !important; --color-border: blue !important; --color-card: black !important; --color-background: rgb(0,160,0) !important; --shadow-xs: 0 0 transparent; } body { background: rgb(0,160,0); } .diagram { background: rgb(0,160,0); }' });
    for (const corners of ['rounded', 'asym']) for (const border of Object.keys(casts)) for (const fraction of [0, .25]) {
      await page.evaluate(({ corners, fraction }) => {
        Object.assign(document.documentElement.dataset, { cornerStyle: corners });
        document.querySelector('#sample').style.transform = `translate(${fraction}px, ${fraction}px)`;
      }, { corners, fraction });
      for (const selector of ['#cast-card', '.diagram-node']) {
        const box = await page.locator(selector).boundingBox();
        const clip = { x: Math.floor(box.x - 8), y: Math.floor(box.y - 8), width: Math.ceil(box.width + 17), height: Math.ceil(box.height + 17) };
        const shot = async style => {
          await page.evaluate(style => { document.documentElement.dataset.borderStyle = style; }, style);
          return `data:image/png;base64,${(await page.screenshot({ clip })).toString('base64')}`;
        };
        const solid = await shot('solid'), cast = await shot(border);
        const contact = await page.evaluate(async ({ solid, cast, direction, dpr }) => {
          const pixels = async source => {
            const image = new Image(); image.src = source; await image.decode();
            const canvas = document.createElement('canvas'); canvas.width = image.width; canvas.height = image.height;
            const ctx = canvas.getContext('2d'); ctx.drawImage(image, 0, 0);
            return { width: image.width, height: image.height, data: ctx.getImageData(0, 0, image.width, image.height).data };
          };
          const s = await pixels(solid), t = await pixels(cast);
          const at = (image, x, y, channel) => image.data[(y * image.width + x) * 4 + channel];
          let samples = 0, leaks = 0, maxGreen = 0;
          for (let y = 3 * dpr; y < s.height - 3 * dpr; y++) for (let x = 3 * dpr; x < s.width - 3 * dpr; x++) {
            const green = at(s, x, y, 1);
            // A partly covered blue border, backed by the full 3px cast shape.
            const bx = x - direction[0] * 3 * dpr, by = y - direction[1] * 3 * dpr;
            if (green > 1 && green < 159 && at(s, x, y, 2) > 1 && at(s, bx, by, 1) === 0) {
              samples++;
              const g = at(t, x, y, 1); maxGreen = Math.max(maxGreen, g);
              if (g > 1) leaks++;
            }
          }
          return { samples, leaks, maxGreen };
        }, { solid, cast, direction: casts[border], dpr });
        assert(contact.samples > 0, `${selector}/${corners}/${border}/${fraction}: contact pixels were sampled`);
        assert.equal(contact.leaks, 0, `${selector}/${corners}/${border}/${fraction}: ${JSON.stringify(contact)}`);
      }
    }
  } finally { await page.close(); }
});

for (const theme of ['light', 'dark']) test(`Hard shadow borders match their cast with real ${theme} theme colors`, async () => {
  const page = await open(`casts&corners=rounded&marks=none&frameScope=all&theme=${theme}`);
  const paint = el => {
    const style = getComputedStyle(el), probe = document.createElement('span'); el.append(probe);
    const ctx = document.createElement('canvas').getContext('2d');
    const rgb = color => { ctx.clearRect(0, 0, 1, 1); ctx.fillStyle = color; ctx.fillRect(0, 0, 1, 1); return [...ctx.getImageData(0, 0, 1, 1).data].slice(0, 3); };
    const token = name => { probe.style.color = `var(${name})`; return rgb(getComputedStyle(probe).color); };
    const result = { border: rgb(style.borderBottomColor), ink: token('--appearance-cast-ink'), strong: token('--color-border-strong'), normal: token('--color-border'), shadow: style.boxShadow };
    probe.remove(); return result;
  };
  try {
    for (const accent of ['stone', 'nocturne']) for (const corners of ['rounded', 'asym']) for (const border of Object.keys(casts)) {
      await page.evaluate(({ accent, corners, border }) => Object.assign(document.documentElement.dataset, { accent, cornerStyle: corners, borderStyle: border }), { accent, corners, border });
      for (const selector of ['#cast-card', '.diagram-node', '.radio-item']) {
        for (const el of await page.locator(selector).all()) {
          const p = await el.evaluate(paint), name = `${theme}/${accent}/${corners}/${border}/${selector}`;
          assert.deepEqual(p.border, p.ink, `${name}: border and cast share a color`);
          if (selector !== '.radio-item') assert.deepEqual(p.border, p.strong, `${name}: neutral frames use the strong border`);
          assert(p.shadow.includes('3px'), `${name}: the surface paints the exterior cast`);
        }
      }
      for (const status of ['accent', 'failed']) {
        await page.locator('.diagram-node').evaluate((node, status) => {
          node.toggleAttribute('data-accent', status === 'accent');
          if (status === 'failed') node.dataset.status = 'failed'; else delete node.dataset.status;
        }, status);
        const p = await page.locator('.diagram-node').evaluate(paint);
        assert.deepEqual(p.border, p.ink, `${theme}/${border}/${status}: explicit frame color reaches its shadow`);
        assert.notDeepEqual(p.border, p.strong, `${theme}/${border}/${status}: explicit frame color still wins`);
      }
      await page.locator('.diagram-node').evaluate(node => { node.removeAttribute('data-accent'); delete node.dataset.status; });
    }
    for (const border of ['solid', 'dash', 'double', 'bevel']) {
      await page.evaluate(border => { document.documentElement.dataset.borderStyle = border; }, border);
      const p = await page.locator('#cast-card').evaluate(paint);
      assert.deepEqual(p.border, p.normal, `${theme}/${border}: other border styles keep their color`);
    }
  } finally { await page.close(); }
});

for (const theme of ['light', 'dark']) test(`Momoi masks follow the active accent in ${theme}`, async () => {
  const page = await open(`canvas&theme=${theme}&backgroundStyle=momoi&panelFill=translucent`);
  try {
    for (const accent of ['violet', 'tangerine', 'red', 'gold', 'lime']) for (const background of ['momoi', 'momoi-repeat']) {
      await page.evaluate(({ accent, background }) => Object.assign(document.documentElement.dataset, { accent, backgroundStyle: background }), { accent, background });
      const paint = await page.locator('#canvas').evaluate((el, theme) => {
        const style = getComputedStyle(el, '::before');
        // Light paper takes the deeper accent at reduced strength.
        const probe = document.createElement('span'); probe.style.color = theme === 'light' ? 'color-mix(in srgb, var(--color-accent-600) 57%, transparent)' : 'var(--color-accent-400)'; el.append(probe);
        const accent = getComputedStyle(probe).color; probe.remove();
        return { color: style.backgroundColor, accent, image: style.backgroundImage, mask: style.maskImage, position: style.maskPosition, repeat: style.maskRepeat };
      }, theme);
      assert.equal(paint.color, paint.accent);
      assert.equal(paint.image, 'none');
      assert(paint.mask.includes('svg'));
      assert.equal(paint.repeat, background === 'momoi' ? 'no-repeat' : 'repeat');
      // In the corner of the frame: its margin plus the 8px inset.
      if (background === 'momoi') assert(/\b(8|24)px/.test(paint.position), paint.position);
    }
    await page.evaluate(() => document.documentElement.dataset.backgroundStyle = 'solid');
    assert.equal(await page.locator('#canvas').evaluate(el => getComputedStyle(el, '::before').maskImage), 'none');
  } finally { await page.close(); }
});

test('Patterns keep inactive tabs and breadcrumb ancestors secondary on opaque surfaces', async () => {
  const page = await open('canvas&backgroundStyle=fibers&panelFill=solid');
  try {
    for (const theme of ['light', 'dark']) {
      await page.evaluate(theme => { document.documentElement.dataset.theme = theme; document.documentElement.dataset.backgroundStyle = 'fibers'; document.documentElement.dataset.panelFill = 'solid'; }, theme);
      const color = selector => page.locator(selector).evaluate(el => getComputedStyle(el).color);
      assert.notEqual(await color('#header-crumbs a'), await color('#header-crumbs [aria-current]'), `${theme}: header ancestor differs from current`);
      assert.notEqual(await color('#header-tabs button:not([aria-selected])'), await color('#header-tabs [aria-selected]'), `${theme}: header inactive tab differs from current`);
      assert.equal(await color('#bare-crumbs a'), await color('#bare-crumbs [aria-current]'), `${theme}: bare canvas stays at full contrast`);
      await page.evaluate(() => { document.documentElement.dataset.panelFill = 'translucent'; });
      assert.equal(await color('#header-crumbs a'), await color('#header-crumbs [aria-current]'), `${theme}: translucent header stays at full contrast`);
    }
  } finally { await page.close(); }
});

test('Panel translucency retains contrast across every background, paper tone, theme and accent', async () => {
  const accentGroups = [
    ['violet', 'terracotta', 'teal', 'cobalt'],
    ['nocturne', 'tangerine', 'red'],
    ['gold', 'lime', 'plum'],
    ['stone', 'steel', 'pine', 'noren'],
  ];
  const results = await Promise.all(accentGroups.map(async accents => {
    const page = await open('canvas&backgroundStyle=momoi&panelFill=translucent&corners=square');
    try {
      return await page.evaluate(accents => {
        const outer = document.querySelector('#outer'), card = document.querySelector('#sample');
        const canvas = document.createElement('canvas'); canvas.width = canvas.height = 1;
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        const rgbCache = new Map();
        function rgb(color) {
          let hit = rgbCache.get(color);
          if (hit) return hit;
          ctx.clearRect(0, 0, 1, 1); ctx.fillStyle = color; ctx.fillRect(0, 0, 1, 1);
          hit = [...ctx.getImageData(0, 0, 1, 1).data].slice(0, 3);
          rgbCache.set(color, hit);
          return hit;
        }
        const outerProbe = document.createElement('span'); outer.append(outerProbe);
        const cardProbe = document.createElement('span'); card.append(cardProbe);
        function token(probe, name) { probe.style.color = `var(${name})`; return rgb(getComputedStyle(probe).color); }
        const blend = (top, bottom, alpha) => [
          top[0] * alpha + bottom[0] * (1 - alpha),
          top[1] * alpha + bottom[1] * (1 - alpha),
          top[2] * alpha + bottom[2] * (1 - alpha),
        ];
        const lum = c => {
          const ch = n => { const v = n / 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; };
          return ch(c[0]) * .2126 + ch(c[1]) * .7152 + ch(c[2]) * .0722;
        };
        const contrast = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };

        let minimumText = Infinity, minimumFocus = Infinity;
        const failures = [];
        const backgrounds = ['solid', 'dots', 'grid', 'crosses', 'construction', 'guides', 'fibers', 'hatch', 'masu', 'koshi', 'ajiro', 'weave', 'momoi', 'momoi-repeat', 'screentone'];
        for (const background of backgrounds) for (const tone of ['theme', 'accent']) for (const theme of ['light', 'dark']) for (const accent of accents) for (const strength of ['quiet', 'visible']) for (const fill of ['solid', 'translucent']) {
          Object.assign(document.documentElement.dataset, { theme, accent, backgroundStyle: background, paperTone: tone, backgroundStrength: strength, panelFill: fill });
          const paper = token(outerProbe, tone === 'accent' ? '--color-accent-surface' : '--color-sidebar');
          const alpha = strength === 'quiet' ? .14 : .22;
          const pattern = background === 'solid' ? paper : blend(token(outerProbe, background.startsWith('momoi') ? '--color-accent-400' : '--color-border-strong'), paper, alpha);
          const solidCard = token(cardProbe, '--color-card');
          const backing = fill === 'solid' ? solidCard : blend(solidCard, pattern, .65);
          const canvasText = background === 'solid' && fill === 'solid' ? token(outerProbe, '--color-background') : pattern;
          let textMin = Infinity;
          for (const name of ['--color-foreground', '--color-muted-foreground', '--color-subtle-foreground']) {
            const role = name === '--color-subtle-foreground' ? 4.5 / 3 : 1;
            const r1 = contrast(token(cardProbe, name), backing) * role;
            const r2 = contrast(token(outerProbe, name), canvasText) * role;
            if (r1 < textMin) textMin = r1;
            if (r2 < textMin) textMin = r2;
          }
          const focus = contrast(token(cardProbe, '--color-ring'), backing);
          if (textMin < minimumText) minimumText = textMin;
          if (focus < minimumFocus) minimumFocus = focus;
          if (textMin < 4.5) failures.push(`${background}/${tone}/${theme}/${accent}/${strength}/${fill}: text ${textMin}`);
          if (focus < 3) failures.push(`${background}/${tone}/${theme}/${accent}/${strength}/${fill}: focus ${focus}`);
        }
        outerProbe.remove(); cardProbe.remove();
        return { minimumText, minimumFocus, failures };
      }, accents);
    } finally { await page.close(); }
  }));
  const failures = results.flatMap(r => r.failures);
  const minimumText = Math.min(...results.map(r => r.minimumText));
  const minimumFocus = Math.min(...results.map(r => r.minimumFocus));
  assert.deepEqual(failures, []);
  console.log(`Canvas contrast minima: text ${minimumText.toFixed(2)}:1, focus ${minimumFocus.toFixed(2)}:1`);
});


test('Noren keeps subtle shell text readable on accent paper with every neutral', async () => {
  const page = await open('canvas&backgroundStyle=solid&panelFill=solid&paperTone=accent&corners=square');
  try {
    const failures = await page.evaluate(() => {
      const probe = document.createElement('span'); document.querySelector('.app-shell').append(probe);
      const ctx = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
      const luminance = name => {
        probe.style.color = `var(${name})`;
        ctx.clearRect(0, 0, 1, 1); ctx.fillStyle = getComputedStyle(probe).color; ctx.fillRect(0, 0, 1, 1);
        const [r, g, b] = [...ctx.getImageData(0, 0, 1, 1).data].map(n => { const v = n / 255; return v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; });
        return r * .2126 + g * .7152 + b * .0722;
      };
      const found = [];
      for (const neutral of [null, 'warm', 'zinc', 'snes', 'polygon', 'tinted', 'aresta']) for (const theme of ['light', 'dark']) {
        Object.assign(document.documentElement.dataset, { theme, accent: 'noren' });
        if (neutral) document.documentElement.dataset.neutral = neutral;
        else delete document.documentElement.dataset.neutral;
        const text = luminance('--color-subtle-foreground'), paper = luminance('--color-accent-surface');
        const ratio = (Math.max(text, paper) + .05) / (Math.min(text, paper) + .05);
        if (ratio < 3) found.push(`${neutral}/${theme}: ${ratio}`);
      }
      return found;
    });
    assert.deepEqual(failures, []);
  } finally { await page.close(); }
});

test('Incompatible marks stay saved and return when the contour supports them', async () => {
  const page = await open('canvas&corners=pixel&marks=arcs');
  try {
    const opacity = () => page.locator('#sample').evaluate(el => getComputedStyle(el, '::after').opacity);
    assert.equal(await opacity(), '0');
    assert.equal(await page.evaluate(() => document.documentElement.dataset.cornerMarks), 'arcs');
    await page.evaluate(() => document.documentElement.dataset.cornerStyle = 'rounded');
    assert.equal(await opacity(), '1');
    await page.evaluate(() => { document.documentElement.dataset.borderStyle = 'brush'; document.documentElement.dataset.cornerMarks = 'brackets'; });
    assert.equal(await opacity(), '0');
    await page.evaluate(() => document.documentElement.dataset.borderStyle = 'solid');
    assert.equal(await opacity(), '1');
  } finally { await page.close(); }
});

test('Manga ink forms one continuous outline at wide and tall aspect ratios', async () => {
  const page = await open('border=manga&corners=square');
  try {
    await page.evaluate(() => {
      document.querySelector('#root').style.visibility = 'hidden';
      document.body.style.background = 'white';
      document.documentElement.style.setProperty('--color-foreground', 'rgb(255,0,255)');
      const probe = document.createElement('div');
      probe.id = 'ink-probe'; probe.className = 'card';
      probe.style.cssText = 'position:fixed;left:24px;top:24px;z-index:999;background:white;--appearance-ink-color:rgb(255,0,255);--corner-mark:0';
      document.body.append(probe);
    });
    for (const [width, height] of [[160, 80], [800, 180], [260, 700]]) for (const detail of ['small', 'medium', 'large']) {
      await page.locator('#ink-probe').evaluate((el, { width, height, detail }) => {
        el.style.width = `${width}px`; el.style.height = `${height}px`; document.documentElement.dataset.frameDetail = detail;
      }, { width, height, detail });
      const png = await page.screenshot({ clip: { x: 8, y: 8, width: width + 32, height: height + 32 } });
      const components = await page.evaluate(async source => {
        const image = new Image(); image.src = source; await image.decode();
        const canvas = document.createElement('canvas'); canvas.width = image.width; canvas.height = image.height;
        const ctx = canvas.getContext('2d'); ctx.drawImage(image, 0, 0);
        const { data } = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const ink = new Set();
        for (let i = 0; i < data.length; i += 4) if (data[i] > 220 && data[i + 1] < 140 && data[i + 2] > 220) ink.add(i / 4);
        const counts = [];
        while (ink.size) {
          const pending = [ink.values().next().value]; ink.delete(pending[0]); let count = 0;
          while (pending.length) {
            const pixel = pending.pop(); count++;
            for (const delta of [-canvas.width - 1, -canvas.width, -canvas.width + 1, -1, 1, canvas.width - 1, canvas.width, canvas.width + 1]) if (ink.delete(pixel + delta)) pending.push(pixel + delta);
          }
          counts.push(count);
        }
        return counts;
      }, `data:image/png;base64,${png.toString('base64')}`);
      if (components.length !== 1 && process.env.SCREENSHOT_DIR) await page.screenshot({ path: `${process.env.SCREENSHOT_DIR}/manga-disconnected.png`, clip: { x: 8, y: 8, width: width + 32, height: height + 32 } });
      assert.equal(components.length, 1, `${width}x${height}/${detail}: ink must connect at all four corners (${components})`);
      assert(components[0] > width + height, 'The entire outline is painted');
    }
  } finally { await page.close(); }
});

function innerInk(png, start, step, scale) {
  let covered = 0, longest = 0, run = 0;
  const margin = 48 * scale;
  for (let x = margin; x < png.width - margin; x++) {
    let y = start;
    while (Math.abs(y - start) < 32 * scale && png.data[(y * png.width + x) * 4] > 239) y += step;
    assert(Math.abs(y - start) < 32 * scale, 'Missing ink');
    if (png.data[(y * png.width + x) * 4] >= 16) {
      covered++;
      run = 0;
    } else longest = Math.max(longest, ++run);
  }
  return { coverage: covered / (png.width - 2 * margin), longest };
}

test('Manga smooths the inner edges of shells, panels, tiles and dropzones', async () => {
  for (const scale of [1, 1.5, 2]) {
    const page = await browser.newPage({ viewport: { width: 1920, height: 400 }, deviceScaleFactor: scale });
    try {
      await page.goto(`${url}?border=manga&frameScope=all&corners=square&marks=none`);
      await page.locator('#sample').waitFor();
      await page.evaluate(() => {
        document.documentElement.style.cssText = '--color-foreground:black;--color-card:white;--color-background:white;--color-border-strong:black';
        document.body.innerHTML = `<div class="app-shell" data-variant="inset" data-layout="topbar"><main>
          <div><div class="card"></div></div>
          <div class="radio-group" data-variant="tiles"><div class="radio-item"></div></div>
          <div class="file-dropzone-field"><div class="file-dropzone"></div></div>
        </main></div>`;
      });
      await page.addStyleTag({ content: `
        body { background: white; }
        .app-shell > main, .card, .radio-item, .file-dropzone {
          isolation: isolate; position: absolute !important; inset: 20px 16px auto !important; margin: 0 !important;
          height: 360px; min-height: 0 !important; padding: 0 !important;
        }
        .card, .radio-item, .file-dropzone { height: 64px; }
        .radio-item { top: 148px !important; }
        .file-dropzone { top: 276px !important; }
      ` });
      for (const width of [1200, 1920]) {
        await page.setViewportSize({ width, height: 400 });
        for (const detail of ['small', 'medium', 'large']) {
          await page.evaluate(detail => document.documentElement.dataset.frameDetail = detail, detail);
          const smooth = decodePng(await page.screenshot());
          await page.evaluate(() => document.documentElement.style.setProperty('--manga-aa', '0px'));
          const hard = decodePng(await page.screenshot());
          await page.evaluate(() => document.documentElement.style.removeProperty('--manga-aa'));
          for (const [name, top, bottom] of [['shell', 20, 380], ['panel', 40, 104], ['tile', 168, 232], ['dropzone', 296, 360]]) {
            for (const [edge, y, step] of [['top', top, -1], ['bottom', bottom, 1]]) {
              const start = Math.round((y - step * 8) * scale);
              const control = innerInk(hard, start, step, scale);
              const { coverage, longest } = innerInk(smooth, start, step, scale);
              const label = `${width}@${scale} ${detail} ${name} ${edge}: ${coverage}, gap ${longest}, control ${control.coverage}`;
              assert(coverage >= .8 && coverage > control.coverage && longest <= 24, label);
            }
          }
        }
      }
    } finally { await page.close(); }
  }
});

test('Accent paper and drawing guides retain placement, theme contrast and matching rails', async () => {
  const page = await open('canvas&paperTone=accent&backgroundStyle=guides&backgroundPlacement=inside&corners=square');
  try {
    for (const theme of ['light', 'dark']) for (const accent of ['violet', 'terracotta', 'teal', 'cobalt', 'nocturne', 'tangerine', 'red', 'gold', 'lime', 'plum', 'stone', 'steel', 'pine', 'noren']) {
      const colors = await page.evaluate(({ theme, accent }) => {
        Object.assign(document.documentElement.dataset, { theme, accent });
        const main = document.querySelector('#outer'), card = document.querySelector('#sample'), shell = document.querySelector('#canvas');
        const ctx = document.createElement('canvas').getContext('2d');
        const rgb = value => { ctx.fillStyle = value; ctx.fillRect(0, 0, 1, 1); return [...ctx.getImageData(0, 0, 1, 1).data].slice(0, 3); };
        const token = name => { const span = document.createElement('span'); span.style.color = `var(${name})`; main.append(span); const value = getComputedStyle(span).color; span.remove(); return value; };
        const lum = color => rgb(color).map(v => v / 255).map(v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4).reduce((sum, value, i) => sum + value * [.2126, .7152, .0722][i], 0);
        const ratio = (a, b) => (Math.max(lum(a), lum(b)) + .05) / (Math.min(lum(a), lum(b)) + .05);
        const paper = getComputedStyle(card).backgroundColor;
        return { paper, expected: token('--color-accent-surface'), canvas: getComputedStyle(shell).backgroundColor, rail: getComputedStyle(document.querySelector('#rail')).backgroundColor, sidebar: token('--color-sidebar'), text: ratio(getComputedStyle(card).color, paper), focus: ratio(token('--color-ring'), paper), inset: getComputedStyle(shell, '::before').marginTop, frameInset: getComputedStyle(main).marginTop };
      }, { theme, accent });
      assert.equal(colors.paper, colors.expected); assert.equal(colors.canvas, colors.expected);
      assert.equal(colors.rail, colors.expected, 'Navigation shares the accent paper');
      assert.equal(colors.inset, colors.frameInset, 'Inside guides align to the frame');
      assert(colors.text >= 4.5, `${theme}/${accent} text: ${colors.text}`);
      assert(colors.focus >= 3, `${theme}/${accent} focus: ${colors.focus}`);
    }
    for (const placement of ['outside', 'both', 'inside']) {
      await page.evaluate(placement => document.documentElement.dataset.backgroundPlacement = placement, placement);
      const fill = await page.locator('#outer').evaluate(el => getComputedStyle(el).backgroundColor);
      assert.equal(fill === 'rgba(0, 0, 0, 0)', placement !== 'outside', 'Around-frame patterns have opaque content backing');
    }
  } finally { await page.close(); }
});

for (const border of ['manga', 'brush']) test(`A sticky header cannot cover the ${border} frame top edge`, async () => {
  const page = await open(`canvas&border=${border}&corners=square&frameScope=panels&marks=none`);
  try {
    await page.evaluate(() => document.documentElement.style.setProperty('--color-foreground', 'rgb(255,0,255)'));
    for (const width of [800, 1440]) for (const detail of ['small', 'medium', 'large']) {
      await page.setViewportSize({ width, height: 900 });
      await page.evaluate(detail => document.documentElement.dataset.frameDetail = detail, detail);
      const box = await page.locator('#outer').boundingBox();
      const png = await page.screenshot({ clip: { x: box.x + 12, y: box.y - 12, width: Math.floor(box.width - 24), height: 24 } });
      const missed = await page.evaluate(async source => {
        const image = new Image(); image.src = source; await image.decode();
        const canvas = document.createElement('canvas'); canvas.width = image.width; canvas.height = image.height;
        const ctx = canvas.getContext('2d'); ctx.drawImage(image, 0, 0);
        const { data } = ctx.getImageData(0, 0, canvas.width, canvas.height);
        let missing = 0;
        for (let x = 0; x < canvas.width; x++) {
          let found = false;
          for (let y = 0; y < canvas.height; y++) {
            const p = (y * canvas.width + x) * 4;
            if (data[p] > data[p + 1] + 60 && data[p + 2] > data[p + 1] + 60) found = true;
          }
          if (!found) missing++;
        }
        return missing;
      }, `data:image/png;base64,${png.toString('base64')}`);
      assert.equal(missed, 0, `${width}px/${detail}: every column of the top ink edge remains visible`);
    }
  } finally { await page.close(); }
});

test('The Pixel shell header preserves its border at 175% and 200% scale', async () => {
  for (const [width, scale] of [[1143, 1.75], [1000, 2]]) {
    const page = await browser.newPage({ viewport: { width, height: 700 }, deviceScaleFactor: scale });
    try {
      await page.route('https://fonts.googleapis.com/**', route => route.abort());
      await page.goto(`${url}?canvas&border=solid&corners=pixel&marks=ticks&panelFill=translucent&shadowStyle=hard`);
      await page.locator('#outer').waitFor();
      await page.evaluate(() => document.documentElement.style.setProperty('--color-border', 'magenta'));
      const box = await page.locator('#outer').boundingBox();
      const images = [];
      for (const hidden of [false, true]) {
        await page.locator('#outer > .topbar').evaluate((el, hidden) => el.style.visibility = hidden ? 'hidden' : 'visible', hidden);
        const png = await page.screenshot({ clip: { x: box.x + box.width - 30, y: box.y - 8, width: 40, height: 40 } });
        images.push(`data:image/png;base64,${png.toString('base64')}`);
      }
      const paint = await page.evaluate(async sources => {
        const pixels = [];
        for (const source of sources) {
          const image = new Image(); image.src = source; await image.decode();
          const canvas = document.createElement('canvas'); canvas.width = image.width; canvas.height = image.height;
          const ctx = canvas.getContext('2d'); ctx.drawImage(image, 0, 0);
          pixels.push(ctx.getImageData(0, 0, canvas.width, canvas.height).data);
        }
        const [shown, hidden] = pixels;
        let covered = 0, opaqueInk = 0;
        for (let i = 0; i < hidden.length; i += 4) {
          // Compare the opaque stroke, not renderer-dependent edge coverage.
          if (hidden[i] >= 250 && hidden[i + 1] <= 5 && hidden[i + 2] >= 250) {
            opaqueInk++;
            if (shown[i + 1] > hidden[i + 1] + 8) covered++;
          }
        }
        return { covered, opaqueInk };
      }, images);
      assert(paint.opaqueInk > 20, `${scale}: the crop contains an opaque border stroke`);
      assert.equal(paint.covered, 0, `${scale}: showing the header must not wash out the Pixel border (${paint.opaqueInk} opaque pixels)`);
    } finally { await page.close(); }
  }
});

test('The inset shell shadow stays outside the desktop content scroller', async () => {
  // Headless Chromium normally hides the native scrollbar paint that leaked.
  const visibleScrollbars = await chromium.launch({ ignoreDefaultArgs: ['--hide-scrollbars'] });
  const page = await visibleScrollbars.newPage({ viewport: { width: 1143, height: 700 }, deviceScaleFactor: 1.75 });
  try {
    await page.route('https://fonts.googleapis.com/**', route => route.abort());
    await page.goto(`${url}?canvas&border=solid&corners=pixel&marks=ticks&panelFill=translucent&shadowStyle=hard`);
    await page.locator('#outer').waitFor();
    await page.evaluate(() => {
      document.documentElement.style.cssText = '--color-background:black;--color-sidebar:black;--color-card:black;--color-border:red';
    });
    for (const width of [1000, 1143]) {
      await page.setViewportSize({ width, height: 700 });
      const shadow = page.locator('#outer > .panel-shadow');
      const paint = await shadow.evaluate(el => {
        const s = getComputedStyle(el);
        return { display: s.display, overflow: s.overflow, flexGrow: s.flexGrow };
      });
      assert.equal(paint.display, 'block', 'The hard shadow is active');
      assert.equal(paint.overflow, 'visible', `${width}: the shadow must not paint scrollbars in its cut-out corners`);
      assert.equal(paint.flexGrow, '0', 'The shadow is not page content');
      if (width >= 1024) {
        const content = page.locator('#outer > .page');
        await content.evaluate(el => { el.scrollTop = 100; });
        assert(await content.evaluate(el => el.scrollTop > 0), 'Page content still scrolls');
        const scrollbar = await content.evaluate(el => {
          const s = getComputedStyle(el);
          const rect = el.getBoundingClientRect();
          const gutter = el.offsetWidth - el.clientWidth - parseFloat(s.borderLeftWidth) - parseFloat(s.borderRightWidth);
          return { gutter, right: rect.right, top: rect.top, height: rect.height };
        });
        assert(scrollbar.gutter > 0, `${width}: native scrollbar gutter must be visible`);
        const trackPng = await page.screenshot({
          clip: {
            x: Math.floor(scrollbar.right - scrollbar.gutter),
            y: Math.floor(scrollbar.top + Math.min(40, scrollbar.height / 4)),
            width: Math.max(1, Math.floor(scrollbar.gutter)),
            height: Math.max(1, Math.min(60, Math.floor(scrollbar.height / 2))),
          },
        });
        const trackVisible = await page.evaluate(async source => {
          const image = new Image(); image.src = source; await image.decode();
          const canvas = document.createElement('canvas'); canvas.width = image.width; canvas.height = image.height;
          const ctx = canvas.getContext('2d'); ctx.drawImage(image, 0, 0);
          const { data } = ctx.getImageData(0, 0, canvas.width, canvas.height);
          return Array.from(data).filter((_, i) => i % 4 === 1).some(value => value > 40);
        }, `data:image/png;base64,${trackPng.toString('base64')}`);
        assert.equal(trackVisible, true, `${width}: native scrollbar track must be painted`);
        const box = await page.locator('#outer').boundingBox();
        const png = await page.screenshot({ clip: { x: box.x + box.width - 3, y: box.y + box.height - 3, width: 2, height: 2 } });
        const light = await page.evaluate(async source => {
          const image = new Image(); image.src = source; await image.decode();
          const canvas = document.createElement('canvas'); canvas.width = image.width; canvas.height = image.height;
          const ctx = canvas.getContext('2d'); ctx.drawImage(image, 0, 0);
          const { data } = ctx.getImageData(0, 0, canvas.width, canvas.height);
          return Array.from(data).filter((_, i) => i % 4 === 1).some(value => value > 40);
        }, `data:image/png;base64,${png.toString('base64')}`);
        assert.equal(light, false, 'The native scrollbar does not paint white over the cut-out corner');
      }
      if (screenshots) await page.screenshot({ path: `${screenshots}/pixel-shell-shadow-${width}.png` });
    }
  } finally { await visibleScrollbars.close(); }
});

test('Translucent Pixel panels paint one uniform fill and retain cut-out corners', async () => {
  const page = await open('canvas&border=solid&corners=pixel&marks=none&panelFill=translucent');
  try {
    await page.evaluate(() => {
      const outer = document.querySelector('#outer'), sample = document.querySelector('#sample');
      const body = sample.parentElement; sample.replaceChildren(); body.replaceChildren(sample); outer.replaceChildren(body);
      outer.style.background = 'black';
      outer.style.minHeight = '600px';
      document.body.style.background = 'black';
      document.querySelector('#canvas').style.background = 'black';
      sample.style.cssText = 'position:fixed;left:400px;top:100px;width:160px;height:120px;margin:0;--color-card:white;box-shadow:none';
    });
    for (const corner of ['square', 'pixel']) for (const detail of ['small', 'medium', 'large']) {
      await page.evaluate(({ corner, detail }) => Object.assign(document.documentElement.dataset, { cornerStyle: corner, cornerSize: detail }), { corner, detail });
      const png = await page.screenshot({ clip: await page.locator('#sample').boundingBox() });
      const pixels = await page.evaluate(async source => {
        const image = new Image(); image.src = source; await image.decode();
        const canvas = document.createElement('canvas'); canvas.width = image.width; canvas.height = image.height;
        const ctx = canvas.getContext('2d'); ctx.drawImage(image, 0, 0);
        return [[80, 2], [80, 9], [80, 60], [1, 1]].map(([x, y]) => ctx.getImageData(x, y, 1, 1).data[0]);
      }, `data:image/png;base64,${png.toString('base64')}`);
      for (const value of pixels.slice(0, 3)) assert(Math.abs(value - 166) <= 2, `${corner}/${detail}: each fill band has 65% opacity, got ${pixels}`);
      if (corner === 'pixel') assert.equal(pixels[3], 0, 'The missing corner shows the canvas, not a rectangular fill');
    }
  } finally { await page.close(); }
});

for (const border of ['manga', 'brush']) test(`${border} fills reach every ink edge in solid and translucent panels`, async () => {
  const page = await open(`canvas&border=${border}&corners=square&marks=none&outerBorderStyle=none`);
  try {
    await page.evaluate(() => {
      const outer = document.querySelector('#outer'), sample = document.querySelector('#sample');
      const body = sample.parentElement; sample.replaceChildren(); body.replaceChildren(sample); outer.replaceChildren(body);
      outer.style.background = 'black'; outer.style.minHeight = '800px';
      document.body.style.background = 'black'; document.querySelector('#canvas').style.background = 'black';
      document.documentElement.style.setProperty('--color-foreground', 'rgb(255,0,255)');
      sample.style.cssText = 'position:fixed;left:400px;top:100px;margin:0;--color-card:white;box-shadow:none';
    });
    for (const [width, height] of [[260, 400], [700, 180]]) for (const detail of ['small', 'medium', 'large']) for (const fill of ['solid', 'translucent']) {
      await page.evaluate(({ width, height, detail, fill }) => {
        Object.assign(document.documentElement.dataset, { frameDetail: detail, panelFill: fill });
        Object.assign(document.querySelector('#sample').style, { width: `${width}px`, height: `${height}px` });
      }, { width, height, detail, fill });
      const box = await page.locator('#sample').boundingBox();
      const clip = { x: box.x - 16, y: box.y - 16, width: box.width + 32, height: box.height + 32 };
      const png = await page.screenshot({ clip });
      const result = await page.evaluate(async ({ source, fill }) => {
        const image = new Image(); image.src = source; await image.decode();
        const canvas = document.createElement('canvas'); canvas.width = image.width; canvas.height = image.height;
        const ctx = canvas.getContext('2d'); ctx.drawImage(image, 0, 0);
        const { data } = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const at = (x, y) => [...data.slice((y * canvas.width + x) * 4, (y * canvas.width + x) * 4 + 3)];
        const ink = ([r, g, b]) => r > g + 60 && b > g + 60;
        let leaks = 0, rows = 0, columns = 0;
        const expected = fill === 'solid' ? 255 : 166;
        function scan(length, point) {
          const hits = Array.from({ length }, (_, i) => i).filter(i => ink(at(...point(i))));
          if (hits.length < 2 || hits.at(-1) - hits[0] < 10) return false;
          for (let i = hits[0] + 2; i < hits.at(-1) - 2; i++) {
            const [r, g, b] = at(...point(i));
            // Ignore ink/antialiasing; uniform grey is the fill over black.
            if (Math.abs(r - g) < 3 && Math.abs(g - b) < 3 && Math.abs(r - expected) > 3) leaks++;
          }
          return true;
        }
        for (let y = 24; y < canvas.height - 24; y++) if (scan(canvas.width, x => [x, y])) rows++;
        for (let x = 24; x < canvas.width - 24; x++) if (scan(canvas.height, y => [x, y])) columns++;
        return { leaks, rows, columns, center: at(Math.floor(canvas.width / 2), Math.floor(canvas.height / 2))[0], outside: at(1, 1) };
      }, { source: `data:image/png;base64,${png.toString('base64')}`, fill });
      const label = `${border}/${width}x${height}/${detail}/${fill}`;
      if (process.env.SCREENSHOT_DIR) await page.screenshot({ clip, path: `${process.env.SCREENSHOT_DIR}/fill-${border}-${width}-${detail}-${fill}.png` });
      assert.equal(result.leaks, 0, `${label}: no canvas gaps or doubled translucent fill between ink edges`);
      assert(result.rows >= height - 16 && result.columns >= width - 16, `${label}: the outline bounds the full surface: ${JSON.stringify(result)}`);
      assert(Math.abs(result.center - (fill === 'solid' ? 255 : 166)) <= 2, `${label}: center uses the selected opacity`);
      assert.deepEqual(result.outside, [0, 0, 0], `${label}: paint stays inside the contour`);
      assert.equal(await page.locator('#sample').evaluate(el => getComputedStyle(el).clipPath), 'none', 'The interactive panel itself is not clipped');
    }
  } finally { await page.close(); }
});

for (const border of ['manga', 'brush']) test(`${border} footer and header bands reach the contour with live content`, async () => {
  const page = await open(`canvas&border=${border}&corners=square&marks=ticks`);
  try {
    // Keep real fields, table, footer and buttons. Empty surfaces cannot catch
    // a band that stops at the original rectangular content box.
    await page.evaluate(() => {
      document.documentElement.style.setProperty('--color-foreground', 'rgb(255,0,255)');
      document.documentElement.style.setProperty('--color-muted', 'rgb(80,80,80)');
      document.querySelector('#sample').style.setProperty('--color-card', 'white');
    });
    async function assertFooter(panel, label) {
      const box = await panel.boundingBox();
      const clip = { x: Math.floor(box.x - 16), y: Math.floor(box.y - 16), width: Math.ceil(box.width + 32), height: Math.ceil(box.height + 32) };
      const png = await page.screenshot({ clip });
      const row = Math.floor(box.y + box.height - 5 - clip.y);
      const result = await page.evaluate(async ({ source, row }) => {
        const image = new Image(); image.src = source; await image.decode();
        const canvas = document.createElement('canvas'); canvas.width = image.width; canvas.height = image.height;
        const ctx = canvas.getContext('2d'); ctx.drawImage(image, 0, 0);
        const data = ctx.getImageData(0, row, canvas.width, 1).data;
        const rgb = x => [...data.slice(x * 4, x * 4 + 3)];
        const ink = ([r, g, b]) => r > g + 60 && b > g + 60;
        const hits = Array.from({ length: canvas.width }, (_, x) => x).filter(x => ink(rgb(x)));
        const gaps = [];
        for (let x = hits[0] + 2; x < hits.at(-1) - 2; x++) {
          const [r, g, b] = rgb(x);
          if (Math.abs(r - g) < 3 && Math.abs(g - b) < 3 && Math.abs(r - 80) > 3) gaps.push([x, r, g, b]);
        }
        return { gaps, inkCount: hits.length };
      }, { source: `data:image/png;base64,${png.toString('base64')}`, row });
      assert(result.inkCount >= 2, `${label}: the row crosses both ink edges`);
      assert.equal(result.gaps.length, 0, `${label}: footer color reaches both edges without a body-colored rim: ${JSON.stringify(result.gaps.slice(0, 8))}`);
      const button = panel.getByRole('button').last(); await button.focus();
      await page.keyboard.press('Tab'); await page.keyboard.press('Shift+Tab');
      const buttonBox = await button.boundingBox();
      const footerBox = await panel.locator('.card-footer, .dialog-footer').boundingBox();
      assert(buttonBox.y - footerBox.y >= 4 && footerBox.y + footerBox.height - buttonBox.y - buttonBox.height >= 4, `${label}: padding contains the full focus ring`);
      assert.equal(await button.evaluate(el => getComputedStyle(el).outlineStyle), 'solid');
      await button.click();
      if (process.env.SCREENSHOT_DIR) await page.screenshot({ clip, path: `${process.env.SCREENSHOT_DIR}/band-${label}.png` });
    }
    for (const theme of ['light', 'dark']) for (const detail of ['small', 'medium', 'large']) for (const fill of ['solid', 'translucent']) {
      await page.evaluate(({ theme, detail, fill }) => Object.assign(document.documentElement.dataset, { theme, frameDetail: detail, panelFill: fill }), { theme, detail, fill });
      await assertFooter(page.locator('#sample'), `${border}-${theme}-${detail}-${fill}`);
    }
    await page.getByRole('button', { name: 'Open dialog', exact: true }).click();
    await page.getByRole('dialog').waitFor();
    await page.evaluate(() => Promise.all(
      document.getAnimations()
        .filter(a => a.timeline instanceof DocumentTimeline && a.effect?.getComputedTiming().iterations !== Infinity)
        .map(a => a.finished.catch(() => {})),
    ));
    await assertFooter(page.getByRole('dialog'), `${border}-dialog`);
    await page.keyboard.press('Escape');
    await page.getByRole('dialog').waitFor({ state: 'hidden' });
    await page.evaluate(border => Object.assign(document.documentElement.dataset, { borderStyle: 'solid', outerBorderStyle: border, panelFill: 'solid' }), border);
    // Distinct header color makes an unpainted strip at either frame edge visible.
    await page.locator('#outer > .topbar').evaluate(el => el.style.setProperty('--color-background', 'rgb(80,80,80)'));
    const header = page.locator('#outer > .topbar'); const headerBox = await header.boundingBox();
    const clip = { x: Math.floor(headerBox.x - 16), y: Math.floor(headerBox.y - 16), width: Math.ceil(headerBox.width + 32), height: Math.ceil(headerBox.height + 32) };
    const png = await page.screenshot({ clip });
    const edges = await page.evaluate(async source => {
      const image = new Image(); image.src = source; await image.decode();
      const canvas = document.createElement('canvas'); canvas.width = image.width; canvas.height = image.height;
      const ctx = canvas.getContext('2d'); ctx.drawImage(image, 0, 0);
      const y = canvas.height - 21;
      const data = ctx.getImageData(0, y, canvas.width, 1).data;
      const rgb = x => [...data.slice(x * 4, x * 4 + 3)];
      const ink = ([r, g, b]) => r > g + 60 && b > g + 60;
      const hits = Array.from({ length: canvas.width }, (_, x) => x).filter(x => ink(rgb(x)));
      return Array.from({ length: hits.at(-1) - hits[0] - 1 }, (_, i) => rgb(hits[0] + i + 1))
        .filter(([r, g, b]) => Math.abs(r - g) < 3 && Math.abs(g - b) < 3);
    }, `data:image/png;base64,${png.toString('base64')}`);
    assert(edges.length > 100, `${border}: the header row contains its fill`);
    for (const edge of edges) assert(edge.every(v => Math.abs(v - 80) <= 3), `${border}: header fill reaches outside the content box, got ${edge}`);
    await page.getByRole('button', { name: 'Header action' }).click();
    await page.locator('#outer > .page').evaluate(el => { el.style.minHeight = '0'; el.firstElementChild.style.marginBottom = '1500px'; el.scrollTop = 200; });
    assert.equal((await header.boundingBox()).y, headerBox.y, 'The header stays fixed while the page scrolls');
    if (process.env.SCREENSHOT_DIR) await page.screenshot({ clip, path: `${process.env.SCREENSHOT_DIR}/band-${border}-header.png` });
  } finally { await page.close(); }
});

for (const theme of ['light', 'dark']) test(`New frames retain the opaque log backing in ${theme}`, async () => {
  const page = await open(`theme=${theme}&corners=square&marks=none`);
  try {
    await page.locator('#log').evaluate(el => {
      el.replaceChildren();
      el.style.cssText = 'position:fixed;left:400px;top:100px;width:240px;height:180px';
    });
    async function center() {
      const png = await page.screenshot({ clip: await page.locator('#log').boundingBox() });
      return page.evaluate(async source => {
        const image = new Image(); image.src = source; await image.decode();
        const canvas = document.createElement('canvas'); canvas.width = image.width; canvas.height = image.height;
        const ctx = canvas.getContext('2d'); ctx.drawImage(image, 0, 0);
        return [...ctx.getImageData(120, 90, 1, 1).data];
      }, `data:image/png;base64,${png.toString('base64')}`);
    }
    const baseline = await center();
    assert(baseline[0] < 40, 'The log has a dark backing before appearance changes');
    for (const frame of ['pixel', 'manga', 'brush']) {
      await page.evaluate(frame => Object.assign(document.documentElement.dataset, {
        borderStyle: frame === 'pixel' ? 'solid' : frame, cornerStyle: frame === 'pixel' ? 'pixel' : 'square',
      }), frame);
      assert.deepEqual(await center(), baseline, `${frame} retains readable log backing`);
    }
  } finally { await page.close(); }
});

// Pixel checkboxes cut one step from each corner; switch tracks use the control
// steps and keep the notched thumb inside. Nothing paints a rectangular shadow.
for (const size of ['off', 'small', 'medium', 'large']) for (const theme of ['light', 'dark']) test(`Pixel checkboxes and switches step their corners at ${size} size in ${theme}`, async () => {
  const page = await browser.newPage({ viewport: { width: 1000, height: 400 } });
  page.setDefaultTimeout(5000); await page.route('https://fonts.googleapis.com/**', route => route.abort());
  await page.goto(`${url}?controls&corners=pixel&frameScope=all&size=${size}&theme=${theme}`); await page.locator('#controls').waitFor();
  const notch = { off: 0, small: 1, medium: 2, large: 3 }[size], radius = { off: 0, small: 3, medium: 6, large: 6 }[size];
  const shape = async (name, role, kind, line, fill) => {
    const control = page.getByRole(role, { name, exact: true });
    const box = await control.boundingBox();
    const clip = { x: Math.round(box.x) - 4, y: Math.round(box.y) - 4, width: Math.round(box.width) + 8, height: Math.round(box.height) + 8 };
    const png = await page.screenshot({ clip });
    return page.evaluate(async ({ source, kind, line, fill, notch, radius }) => {
      const image = new Image(); image.src = source; await image.decode();
      const canvas = document.createElement('canvas'); canvas.width = image.width; canvas.height = image.height;
      const ctx = canvas.getContext('2d'); ctx.drawImage(image, 0, 0);
      const { data, width: w, height: h } = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const probe = document.createElement('span'); document.body.append(probe);
      const token = name => { probe.style.color = `var(${name})`; return getComputedStyle(probe).color.match(/\d+/g).slice(0, 3).map(Number); };
      const colors = { line: token(line), fill: token(fill), thumb: token(kind === 'on' ? '--color-primary-foreground' : '--color-white') }; probe.remove();
      const at = (x, y) => [...data.slice((y * w + x) * 4, (y * w + x) * 4 + 3)];
      const near = (c, t) => Math.abs(c[0] - t[0]) + Math.abs(c[1] - t[1]) + Math.abs(c[2] - t[2]) <= 24;
      const bg = at(0, 0), x0 = 4, y0 = 4, x1 = w - 5, y1 = h - 5;
      // Mirror a point from the top-left corner into all four corners.
      const corners = (x, y) => [[x0 + x, y0 + y], [x1 - x, y0 + y], [x0 + x, y1 - y], [x1 - x, y1 - y]];
      const failures = [];
      const expect = (label, points, color) => { for (const [x, y] of points) if (!near(at(x, y), color)) failures.push(`${label} at ${x},${y}: ${at(x, y)}`); };
      if (kind === 'box') {
        for (let y = 0; y < notch; y++) for (let x = 0; x < notch; x++) expect('notch', corners(x, y), bg);
        expect('edge start', [...corners(notch, 0), ...corners(0, notch)], colors.line);
        expect('edge middle', [[(x0 + x1) >> 1, y0], [x0, (y0 + y1) >> 1]], colors.line);
        expect('fill', [[x0 + notch + 1, y0 + notch + 1]], colors.fill);
      } else {
        const step = radius / 3;
        expect('outer step', [...corners(radius - 1, 0), ...corners(0, radius - 1)], bg);
        expect('inner step', corners(step - 1, step - 1), bg);
        expect('track', [...corners(radius, 0), ...corners(0, radius), ...corners(step, step)], colors.fill);
        // The thumb never touches the background: the track surrounds it.
        let thumb = 0;
        for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) {
          if (!near(at(x, y), colors.thumb)) continue;
          thumb++;
          if ([[x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]].some(([nx, ny]) => near(at(nx, ny), bg))) failures.push(`thumb outside the track at ${x},${y}`);
        }
        if (thumb < 150) failures.push(`thumb has ${thumb} pixels`);
      }
      return failures.slice(0, 6);
    }, { source: `data:image/png;base64,${png.toString('base64')}`, kind, line, fill, notch, radius });
  };
  try {
    for (const [name, line, fill] of [['Unchecked', '--color-input', '--color-card'], ['Checked', '--color-primary', '--color-primary'], ['Mixed', '--color-primary', '--color-primary'], ['Native unchecked', '--color-input', '--color-card'], ['Native checked', '--color-primary', '--color-primary'], ['Native disabled', '--color-border', '--color-disabled-surface']]) {
      assert.deepEqual(await shape(name, 'checkbox', 'box', line, fill), [], `${name}: one step per corner`);
    }
    for (const [name, kind, fill] of [['Switch off', 'off', '--color-border-strong'], ['Switch on', 'on', '--color-primary'], ['Native switch off', 'off', '--color-border-strong'], ['Native switch on', 'on', '--color-primary']]) {
      assert.deepEqual(await shape(name, 'switch', kind, fill, fill), [], `${name}: stepped track around the thumb`);
    }
    const shadows = await page.locator('#controls').evaluate(root => [...root.querySelectorAll('[data-slot="checkbox"], [data-slot="switch-thumb"], .check input')].map(el => getComputedStyle(el).boxShadow));
    assert(shadows.every(shadow => shadow === 'none'), `No rectangular shadow: ${shadows}`);
    const checkbox = page.getByRole('checkbox', { name: 'Unchecked', exact: true });
    await checkbox.focus(); await page.keyboard.press('Tab'); await page.keyboard.press('Shift+Tab');
    assert.deepEqual(await checkbox.evaluate(el => { const s = getComputedStyle(el); return [el.matches(':focus-visible'), s.outlineStyle, s.outlineWidth, s.outlineOffset]; }), [true, 'solid', '2px', '2px'], 'Keyboard focus keeps the offset ring');
  } finally { await page.close(); }
});

test('Forced colors keep the standard checkbox and switch shapes', async () => {
  const page = await browser.newPage({ viewport: { width: 1000, height: 400 }, forcedColors: 'active' });
  page.setDefaultTimeout(5000); await page.route('https://fonts.googleapis.com/**', route => route.abort());
  try {
    await page.goto(`${url}?controls&corners=pixel&frameScope=all&size=large`); await page.locator('#controls').waitFor();
    const paint = await page.locator('#controls').evaluate(root => [...root.querySelectorAll('[data-slot="checkbox"], [data-slot="switch"], .check input, .switch input')].map(el => getComputedStyle(el).backgroundImage));
    assert(paint.every(image => image === 'none'), `No Pixel layers in forced colors: ${paint}`);
    const pills = await page.locator('#controls').evaluate(root => [...root.querySelectorAll('[data-slot="switch"], [data-slot="switch-thumb"], .switch input')].map(el => [getComputedStyle(el).borderTopLeftRadius, getComputedStyle(el).maskImage]));
    assert(pills.every(([radius, mask]) => parseFloat(radius) > 9 && mask === 'none'), `Switches keep their pill shape in forced colors: ${pills}`);
  } finally { await page.close(); }
});

// Opaque test colors, so a corner pixel is unambiguously page, line or fill.
const surfaceColors = '--color-background:rgb(200,200,200);--color-border:rgb(240,0,240);--color-success-border:rgb(240,0,240);--color-info-border:rgb(240,0,240);--color-success-surface:rgb(16,16,16);--color-info-surface:rgb(16,16,16);--color-popover:rgb(16,16,16);--color-card:rgb(16,16,16);--color-primary:rgb(16,16,16);--color-skeleton:rgb(16,16,16)';
async function openSurfaces(query, options = {}) {
  const page = await browser.newPage({ viewport: { width: 1000, height: 600 }, ...options });
  page.setDefaultTimeout(5000); await page.route('https://fonts.googleapis.com/**', route => route.abort());
  await page.goto(`${url}?surfaces&${query}`); await page.locator('#surfaces').waitFor();
  await page.addStyleTag({ content: '*, *::before, *::after { animation: none !important; transition: none !important; }' });
  await page.evaluate(colors => { document.documentElement.style.cssText = colors; }, surfaceColors);
  return page;
}
const surfaceSelectors = ['#brand', '#badge', '#alert', '#lifecycle .cluster-status', '#lifecycle .cluster-verbs', '#skeleton', '#tooltip', '#menu', '#popover', '#toast'];

for (const size of ['off', 'small', 'medium', 'large']) test(`Pixel steps every control-sized surface at ${size} size, in its own colors`, async () => {
  const page = await openSurfaces(`corners=pixel&frameScope=all&size=${size}&theme=dark`);
  try {
    // Badges cap their steps at the medium size, as switch tracks do.
    const radius = selector => ({ off: 0, small: 3, medium: 6, large: selector === '#badge' ? 6 : 9 })[size];
    for (const [selector, bordered] of [['#brand', false], ['#badge', true], ['#alert', true], ['#lifecycle .cluster-verbs', true], ['#tooltip', false], ['#menu', true], ['#popover', true], ['#toast', true]]) {
      const box = await page.locator(selector).boundingBox();
      const clip = { x: Math.round(box.x) - 4, y: Math.round(box.y) - 4, width: Math.round(box.width) + 8, height: Math.round(box.height) + 8 };
      const png = await page.screenshot({ clip });
      const failures = await page.evaluate(async ({ source, r, bordered }) => {
        const image = new Image(); image.src = source; await image.decode();
        const canvas = document.createElement('canvas'); canvas.width = image.width; canvas.height = image.height;
        const ctx = canvas.getContext('2d'); ctx.drawImage(image, 0, 0);
        const { data, width: w, height: h } = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const at = (x, y) => [...data.slice((y * w + x) * 4, (y * w + x) * 4 + 3)];
        const near = (c, t) => Math.abs(c[0] - t[0]) + Math.abs(c[1] - t[1]) + Math.abs(c[2] - t[2]) <= 24;
        const page = [200, 200, 200], line = bordered ? [240, 0, 240] : [16, 16, 16], fill = [16, 16, 16];
        const x0 = 4, y0 = 4, x1 = w - 5, y1 = h - 5, s = r / 3;
        const corners = (x, y) => [[x0 + x, y0 + y], [x1 - x, y0 + y], [x0 + x, y1 - y], [x1 - x, y1 - y]];
        const failures = [];
        const expect = (label, points, color) => { for (const [x, y] of points) if (!near(at(x, y), color)) failures.push(`${label} at ${x},${y}: ${at(x, y)}`); };
        if (r === 0) {
          expect('corner', corners(0, 0), line);
        } else {
          expect('cut corner', [...corners(0, 0), ...corners(r - 1, 0), ...corners(0, r - 1), ...corners(s - 1, s - 1)], page);
          expect('steps', [...corners(r, 0), ...corners(r - 1, s), ...corners(s, s), ...corners(s, r - 1), ...corners(0, r)], line);
          // Diagonal joints, as on Pixel buttons and fields.
          expect('joint', [...corners(r, s), ...corners(s, r)], fill);
        }
        expect('fill', corners(r + 1, s + 1), fill);
        return failures.slice(0, 6);
      }, { source: `data:image/png;base64,${png.toString('base64')}`, r: radius(selector), bordered });
      assert.deepEqual(failures, [], `${selector}/${size}: two steps per corner in the surface's colors`);
    }
  } finally { await page.close(); }
});

test('Control-sized surfaces follow Manga, Brush, Asymmetric and the frame scope, and focus drops the contour', async () => {
  const page = await openSurfaces('corners=pixel&frameScope=all&size=medium&theme=light');
  try {
    const read = () => page.evaluate(selectors => selectors.map(selector => {
      const el = document.querySelector(selector), s = getComputedStyle(el);
      return { selector, clip: s.clipPath, border: s.borderTopWidth, radius: [s.borderTopLeftRadius, s.borderTopRightRadius], steps: getComputedStyle(el, '::after').content };
    }), surfaceSelectors);
    for (const border of ['manga', 'brush']) {
      await page.evaluate(border => Object.assign(document.documentElement.dataset, { borderStyle: border, cornerStyle: 'square' }), border);
      for (const surface of await read()) {
        if (border === 'manga' && surface.selector === '#alert') assert.equal(surface.clip, 'none', 'The info tail extends past the rectangular alert');
        else assert(surface.clip.startsWith('polygon('), `${border} ${surface.selector}: irregular contour, got ${surface.clip}`);
        if (['#badge', '#alert', '#menu', '#popover', '#toast'].includes(surface.selector)) assert.equal(surface.border, '3px', `${border} ${surface.selector}: the border is the ink`);
      }
    }
    await page.evaluate(() => Object.assign(document.documentElement.dataset, { borderStyle: 'solid', cornerStyle: 'asym' }));
    for (const surface of await read()) {
      assert.equal(surface.clip, 'none', `asym ${surface.selector}: no clip`);
      assert(parseFloat(surface.radius[0]) > parseFloat(surface.radius[1]), `asym ${surface.selector}: shortened opposite corners, got ${surface.radius}`);
    }
    await page.evaluate(() => Object.assign(document.documentElement.dataset, { cornerStyle: 'pixel', frameScope: 'panels' }));
    for (const surface of await read()) assert.deepEqual([surface.clip, surface.steps], ['none', 'none'], `panels ${surface.selector}: standard surfaces outside the controls scope`);
    await page.evaluate(() => { document.documentElement.dataset.frameScope = 'all'; });
    for (const id of ['link-badge', 'toast']) {
      const surface = page.locator(`#${id}`);
      await surface.focus(); await page.keyboard.press('Shift+Tab'); await page.keyboard.press('Tab');
      assert.deepEqual(await surface.evaluate(el => { const s = getComputedStyle(el); return [el.matches(':focus-visible'), s.clipPath, getComputedStyle(el, '::after').content, s.outlineStyle]; }), [true, 'none', 'none', 'solid'], `${id}: a focused surface shows the standard ring on its full box`);
    }
    await page.emulateMedia({ forcedColors: 'active' });
    for (const surface of await read()) assert.deepEqual([surface.clip, surface.steps], ['none', 'none'], `forced colors ${surface.selector}: standard shapes`);
  } finally { await page.close(); }
});

test('Manga alert joins use a single coat of translucent info ink', async () => {
  const page = await open('border=solid&outerBorderStyle=manga&corners=square&frameScope=all');
  try {
    await page.evaluate(() => {
      document.body.innerHTML = `<div class="alert alert-info" role="status" tabindex="0" aria-label="Review ready">Review ready</div>`;
    });
    await page.addStyleTag({ content: '.alert { margin: 20px; height: 64px; --color-info-surface: rgba(20,140,240,.25); --color-info-border: rgba(20,140,240,.65); }' });
    const alert = page.getByRole('status', { name: 'Review ready' });
    const update = settings => page.evaluate(settings => Object.assign(document.documentElement.dataset, settings), settings);
    for (const theme of ['light', 'dark']) {
      for (const [frameDetail, border, cornerStyle] of [['large', 1, 'square'], ['large', 1, 'rounded'], ['small', 2, 'square'], ['medium', 3, 'square'], ['large', 4, 'square']]) {
        await update({ theme, frameDetail, cornerStyle, borderStyle: border === 1 ? 'solid' : 'manga' });
        const { data, width } = decodePng(await page.screenshot({ clip: { x: 20, y: 68, width: 80, height: 32 } }));
        const rgb = (x, y) => [...data.slice(4 * (width * y + x), 4 * (width * y + x) + 3)];
        const join = 16 - border, mouth = 24 + border, fill = rgb(60, 0), stroke = rgb(60, 15);
        const matchesStroke = (pixel, label) => assert(pixel.every((c, i) => Math.abs(c - stroke[i]) <= 1), `${theme}/${border}px ${label}: expected ${stroke}, got ${pixel}`);
        const matchesFill = (pixel, label) => assert(pixel.every((c, i) => Math.abs(c - fill[i]) <= 1), `${theme}/${border}px ${label}: expected ${fill}, got ${pixel}`);
        assert.notDeepEqual(fill, stroke);
        assert.notDeepEqual(fill, rgb(60, 24));
        matchesStroke(rgb(0, 15), 'bottom-left outer corner');
        matchesStroke(rgb(border - 1, 15), 'bottom-left inner corner');
        matchesStroke(rgb(border, 15), 'bottom edge beside left border');
        for (let y = join; y <= 16; y++) {
          matchesFill(rgb(mouth + 4, y), `tail matches surface y=${y}`);
          if (y < 16) {
            matchesStroke(rgb(mouth - 1, y), `left mouth wall y=${y}`);
            matchesStroke(rgb(mouth + 12, y), `right mouth wall y=${y}`);
            matchesFill(rgb(mouth + 11, y), `right mouth inside stays filled y=${y}`);
          }
        }
        matchesStroke(rgb(mouth, 16), 'tail stroke left top');
        matchesStroke(rgb(mouth + 11, 16), 'tail stroke right top');
        assert(await alert.evaluate(el => {
          const box = el.getBoundingClientRect();
          return getComputedStyle(el).clipPath === 'none' && document.elementFromPoint(box.left + 30, box.bottom + 2) !== el
            && ['::before', '::after'].every(part => getComputedStyle(el, part).pointerEvents === 'none');
        }));
      }
    }
    await page.keyboard.press('Tab');
    assert(await alert.evaluate(el => el.matches(':focus-visible') && getComputedStyle(el).outlineStyle !== 'none'));
    await page.evaluate(() => document.body.insertAdjacentHTML('beforeend', '<div id="ref-alert" class="alert alert-success">Ref</div>'));
    for (const cornerStyle of ['rounded', 'asym']) {
      await update({ borderStyle: 'solid', outerBorderStyle: 'manga', cornerStyle, frameScope: 'all' });
      for (const media of [{ forcedColors: 'active' }, { forcedColors: 'none', media: 'print' }]) {
        await page.emulateMedia(media);
        assert(await alert.evaluate(el => {
          const s = getComputedStyle(el), r = getComputedStyle(document.querySelector('#ref-alert'));
          return s.marginBlockEnd === '0px' && s.borderBottomColor !== 'rgba(0, 0, 0, 0)'
            && s.borderBottomLeftRadius === r.borderBottomLeftRadius && s.borderBottomRightRadius === r.borderBottomRightRadius
            && ['::before', '::after'].every(part => getComputedStyle(el, part).display === 'none');
        }), `${cornerStyle} ${JSON.stringify(media)}`);
      }
    }
    await page.evaluate(() => document.querySelector('#ref-alert')?.remove());
    await page.emulateMedia({ media: 'screen' });
    const hasTail = () => alert.evaluate(el => !!getComputedStyle(el).getPropertyValue('--alert-tail-border'));
    for (const variant of ['danger', 'warning', 'success', 'info alert-rail', 'info alert-loud', 'info alert-overlay']) {
      await alert.evaluate((el, variant) => el.className = 'alert alert-' + variant, variant);
      assert.equal(await hasTail(), false, variant);
    }
    await alert.evaluate(el => el.className = 'alert alert-info');
    await update({ borderStyle: 'brush', outerBorderStyle: 'inherit' });
    assert.equal(await hasTail(), false);
    await update({ borderStyle: 'brush', outerBorderStyle: 'manga', frameScope: 'all' });
    assert.equal(await hasTail(), false);
    await update({ borderStyle: 'solid', outerBorderStyle: 'manga', cornerStyle: 'pixel' });
    assert.equal(await hasTail(), false);
    await update({ cornerStyle: 'square' });
    await page.evaluate(() => document.body.dataset.cornerStyle = 'pixel');
    assert.equal(await hasTail(), false);
  } finally { await page.close(); }
});

test('Manga dividers keep a one-pixel footprint and decorations disappear on paper and in forced colors', async () => {
  const page = await open('border=manga&frameScope=all&corners=square');
  try {
    await page.evaluate(() => {
      document.body.innerHTML = `<div style="display:grid;gap:24px;padding:24px">
        <hr class="separator"><div class="separator" data-slot="separator"></div><div class="separator-v"></div>
        <div class="empty hatch"></div><div data-slot="empty-state"></div>
        <span class="badge-burst"><span class="badge">Chapter 1</span></span><span class="badge">Ready</span>
      </div>`;
    });
    const divider = page.locator('.separator');
    const properties = () => divider.evaluateAll(nodes => nodes.map(el => {
      const s = getComputedStyle(el);
      return [s.height, s.marginBlock, s.pointerEvents, s.maskImage !== 'none'];
    }));
    assert.deepEqual(await properties(), Array(2).fill(['7px', '-3px', 'none', true]));
    assert.deepEqual(await divider.first().screenshot(), await divider.last().screenshot());
    assert.equal(await page.locator('.separator-v').evaluate(el => getComputedStyle(el).width), '1px');
    const ornaments = page.locator('.empty, [data-slot="empty-state"], .badge-burst');
    assert(await ornaments.evaluateAll(nodes => nodes.every(el => {
      const s = getComputedStyle(el, '::before');
      return s.maskImage !== 'none' && s.pointerEvents === 'none' && getComputedStyle(el).backgroundImage === 'none';
    })));
    assert.equal(await page.locator('.badge').last().evaluate(el => getComputedStyle(el, '::before').content), 'none');
    for (const media of [{ forcedColors: 'active' }, { forcedColors: 'none', media: 'print' }]) {
      await page.emulateMedia(media);
      assert.deepEqual(await properties(), Array(2).fill(['1px', '0px', 'none', false]));
      assert(await ornaments.evaluateAll(nodes => nodes.every(el => getComputedStyle(el, '::before').display === 'none')));
    }
  } finally { await page.close(); }
});

test('Screentone follows placement and strength while diagrams fall back to dots', async () => {
  const page = await open('canvas&backgroundStyle=screentone&corners=square');
  try {
    await page.locator('#outer').evaluate(el => el.insertAdjacentHTML('beforeend', '<div class="diagram"><div class="diagram-canvas"></div></div>'));
    for (const backgroundPlacement of ['inside', 'outside', 'both']) for (const backgroundStrength of ['quiet', 'visible']) {
      const result = await page.evaluate(settings => {
        Object.assign(document.documentElement.dataset, settings);
        const layer = getComputedStyle(document.querySelector('#canvas'), '::before');
        const diagram = getComputedStyle(document.querySelector('.diagram-canvas'), '::before');
        return [layer.opacity, parseFloat(layer.marginTop) > 0, getComputedStyle(document.querySelector('#outer')).backgroundColor === 'rgba(0, 0, 0, 0)',
          diagram.opacity, diagram.maskImage, diagram.backgroundImage.match(/radial-gradient/g)?.length];
      }, { backgroundPlacement, backgroundStrength });
      const opacity = backgroundStrength === 'visible' ? '0.22' : '0.14';
      assert.deepEqual(result, [opacity, backgroundPlacement === 'inside', backgroundPlacement !== 'outside', opacity, 'none', 1]);
    }
    await page.evaluate(() => document.documentElement.dataset.diagramBackgroundStyle = 'grid');
    assert(await page.locator('.diagram-canvas').evaluate(el => getComputedStyle(el, '::before').backgroundImage.includes('linear-gradient')));
    await page.evaluate(() => {
      document.documentElement.dataset.diagramBackgroundStyle = 'inherit';
      document.body.insertAdjacentHTML('beforeend',
        '<div data-background-style="momoi"><div id="nested-momoi" class="app-shell"></div></div>' +
        '<div data-background-style="grid"><div class="diagram"><div id="nested-grid-diagram" class="diagram-canvas"></div></div>' +
        '<div data-background-style="screentone"><div id="nested-tone-shell" class="app-shell" data-background-canvas></div>' +
        '<div class="diagram"><div id="nested-tone-diagram" class="diagram-canvas"></div></div></div></div>');
    });
    assert.deepEqual(await page.evaluate(() => {
      const momoi = getComputedStyle(document.querySelector('#nested-momoi'), '::before');
      const diag = getComputedStyle(document.querySelector('#nested-grid-diagram'), '::before');
      const tone = getComputedStyle(document.querySelector('#nested-tone-shell'), '::before');
      const toneDiag = getComputedStyle(document.querySelector('#nested-tone-diagram'), '::before');
      return [momoi.maskPosition, diag.backgroundImage.includes('linear-gradient'),
        tone.maskRepeat, tone.maskPosition, toneDiag.backgroundImage.includes('radial-gradient')];
    }), ['calc(100% - 8px) calc(100% - 8px)', true, 'no-repeat', '100% 0%', true]);
  } finally { await page.close(); }
});

test('Manga focus lines clear the content and screentone preserves header and empty-state contrast', async () => {
  const page = await open('canvas&outerBorderStyle=manga&backgroundStyle=screentone&backgroundStrength=visible&corners=square&marks=none');
  try {
    await page.evaluate(() => {
      document.documentElement.dataset.primary = 'contrast';
      document.body.innerHTML = `<div class="app-shell" data-variant="inset" data-layout="topbar"><main>
        <header class="topbar" style="justify-content:end"><span class="muted">Page 1</span><button class="btn btn-primary">Export</button></header>
        <div class="page"><div class="card"><div class="empty" role="region" aria-labelledby="title">
          <strong id="title">No comments</strong><p>Start a discussion on this chapter.</p><button class="btn btn-primary">Add comment</button>
        </div></div></div>
      </main></div>`;
    });
    await page.addStyleTag({ content: '.hide-lines .empty::before { display:none } .hide-labels :is(.topbar, .empty) > * { visibility:hidden }' });
    const labels = page.locator('.topbar > *, .empty > *');
    const luminance = rgb => rgb.map(v => v / 255).map(v => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4)
      .reduce((sum, v, i) => sum + v * [.2126, .7152, .0722][i], 0);
    for (const theme of ['light', 'dark']) {
      const minima = [Infinity, Infinity, Infinity, Infinity];
      for (const width of [390, 1280]) for (const panelFill of ['solid', 'translucent', 'glass']) for (const paperTone of ['theme', 'accent']) {
        await page.setViewportSize({ width, height: 600 });
        await page.evaluate(settings => {
          Object.assign(document.documentElement.dataset, settings);
          document.body.className = '';
        }, { theme, panelFill, paperTone });
        const boxes = await labels.evaluateAll(nodes => nodes.map(el => {
          const { x, y, right, bottom } = el.getBoundingClientRect();
          const ctx = document.createElement('canvas').getContext('2d');
          ctx.fillStyle = getComputedStyle(el)[el.matches('button') ? 'backgroundColor' : 'color'];
          ctx.fillRect(0, 0, 1, 1);
          return { x, y, right, bottom, rgb: [...ctx.getImageData(0, 0, 1, 1).data].slice(0, 3) };
        }));
        assert.equal(boxes.length, 5);
        const capture = async className => {
          await page.evaluate(value => document.body.className = value, className);
          return decodePng(await page.screenshot()).data;
        };
        const full = await capture(''), plain = await capture('hide-lines'), paper = await capture('hide-labels');
        assert(!full.every((v, i) => v === plain[i]), 'Focus lines paint outside the text');
        for (const [index, box] of boxes.entries()) {
          const ink = luminance(box.rgb);
          for (let y = Math.ceil(box.y); y < box.bottom; y++) for (let x = Math.ceil(box.x); x < box.right; x++) {
            const i = (y * width + x) * 4;
            const bg = luminance([paper[i], paper[i + 1], paper[i + 2]]);
            const slot = [0, 1, 2, 2, 3][index];
            minima[slot] = Math.min(minima[slot], (Math.max(bg, ink) + .05) / (Math.min(bg, ink) + .05));
            if (index >= 2) assert(full[i] === plain[i] && full[i + 1] === plain[i + 1] && full[i + 2] === plain[i + 2], `Focus lines overlap label ${index} at ${width}px`);
          }
        }
      }
      console.log(theme, 'header text/control, empty text/control', minima);
      assert(minima.every((value, i) => value >= (i % 2 ? 3 : 4.5)));
    }
  } finally { await page.close(); }
});
