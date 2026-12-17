import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { before, after, test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
const { chromium } = await import(process.env.PLAYWRIGHT_MODULE || 'playwright');
const axeSource = await readFile(createRequire(import.meta.url).resolve('axe-core/axe.min.js'), 'utf8');
const server = await createServer({ root: fileURLToPath(new URL('../', import.meta.url)), configFile: false, logLevel: 'error', server: { host: '127.0.0.1', port: 0 } });
let browser, url;
before(async () => { await server.listen(); url = `http://127.0.0.1:${server.httpServer.address().port}/scripts/fixtures/markdown-editor.html`; browser = await chromium.launch(); });
after(async () => { await browser?.close(); await server.close(); });
async function open(query = '', options = {}) {
 const page = await browser.newPage({ viewport: { width: 1280, height: 900 }, ...options });
 page.setDefaultTimeout(5000); await page.route('https://fonts.googleapis.com/**', route => route.abort());
 await page.goto(`${url}?${query}`); await page.getByLabel('Read-only').waitFor();
 return page;
}
async function axe(page, label) {
 if (!await page.evaluate(() => 'axe' in window)) await page.addScriptTag({ content: axeSource });
 const result = await page.evaluate(() => window.axe.run(document, { resultTypes: ['violations'] }));
 assert.deepEqual(result.violations.map(v => `${v.id}: ${v.nodes.map(n => n.target.join(' ')).join(', ')}`), [], `axe violations (${label})`);
}
const changes = (page, key) => page.evaluate(key => window.changes[key], key);
const caret = locator => locator.evaluate(el => [el.selectionStart, el.selectionEnd]);
const setCaret = (locator, start, end = start) => locator.evaluate((el, [s, e]) => { el.focus(); el.setSelectionRange(s, e); }, [start, end]);
const frame = (page, id) => page.locator(`.markdown-editor:has(#${id})`);
const prevented = (page, id, init) => page.evaluate(([id, init]) => {
 let seen; const listen = e => { seen = e.defaultPrevented; };
 window.addEventListener('keydown', listen);
 document.getElementById(id).dispatchEvent(new KeyboardEvent('keydown', { bubbles: true, cancelable: true, ...init }));
 window.removeEventListener('keydown', listen);
 return seen;
}, [id, init]);

test('FormField wires one native textarea, the toolbar and the line counter', async () => {
 const page = await open();
 try {
  const editor = page.getByLabel('PDF footer strip');
  assert.equal(await editor.evaluate(el => el.tagName), 'TEXTAREA');
  assert.equal(await editor.getAttribute('role'), null);
  assert.equal(await editor.getAttribute('aria-expanded'), null);
  assert.equal(await editor.getAttribute('aria-controls'), null);
  assert.equal(await editor.getAttribute('aria-activedescendant'), null);
  assert.equal(await editor.getAttribute('aria-haspopup'), 'listbox');
  assert.equal(await editor.getAttribute('aria-autocomplete'), 'list');
  const counter = frame(page, 'footer').locator('.markdown-editor-count');
  const described = (await editor.getAttribute('aria-describedby')).split(' ');
  assert(described.includes('footer-help'));
  assert(described.includes(await counter.getAttribute('id')));
  assert.equal(await counter.locator('[aria-hidden="true"]').textContent(), '2/3');
  assert.equal(await frame(page, 'footer').getByRole('toolbar', { name: 'Formatting' }).count(), 1);
  assert.equal(await frame(page, 'notice').locator('.markdown-editor-action').count(), 2);
  assert.equal(await frame(page, 'plain').locator('.markdown-editor-variable').count(), 0);
  assert.equal(await page.getByLabel('Without variables').getAttribute('aria-haspopup'), null);
  assert.equal(await page.locator('.markdown-editor').first().evaluate(el => el.classList.contains('field-control')), true);
  await axe(page, 'closed');
 } finally { await page.close(); }
});

test('Toolbar buttons and shortcuts wrap the selection with one change event', async () => {
 const page = await open();
 try {
  const editor = page.getByLabel('PDF footer strip');
  const start = (await editor.inputValue()).indexOf('Turma');
  await setCaret(editor, start, start + 5);
  await frame(page, 'footer').getByRole('button', { name: 'Bold' }).click();
  assert.equal(await editor.inputValue(), 'Guia de estudo para **{nome}**\n**Turma** {turma}');
  assert.equal(await changes(page, 'controlled'), 1);
  assert.deepEqual(await caret(editor), [start + 2, start + 7]);
  assert.equal(await editor.evaluate(el => document.activeElement === el), true);
  await page.keyboard.press('Control+i');
  assert.match(await editor.inputValue(), /\*\*\*Turma\*\*\*/);
  assert.equal(await changes(page, 'controlled'), 2);
  await setCaret(editor, 0, 4);
  await page.keyboard.press('Control+e');
  assert.match(await editor.inputValue(), /^`Guia`/);
  await setCaret(editor, 1, 5);
  await page.keyboard.press('Control+k');
  assert.match(await editor.inputValue(), /^`\[Guia\]\(url\)`/);
  assert.equal(await editor.evaluate(el => el.value.slice(el.selectionStart, el.selectionEnd)), 'url');
  assert.equal(await changes(page, 'controlled'), 4);
  const notice = page.getByLabel('Lesson notice');
  await setCaret(notice, 17);
  await page.keyboard.press('Control+b');
  assert.equal(await notice.inputValue(), 'Read the *slides***Bold**');
  assert.equal(await notice.evaluate(el => el.value.slice(el.selectionStart, el.selectionEnd)), 'Bold');
  assert.equal(await changes(page, 'uncontrolled'), 1);
  assert.equal(await prevented(page, 'notice', { key: 'e', ctrlKey: true }), false, 'a disabled feature keeps the native shortcut');
  assert.equal(await prevented(page, 'notice', { key: 'b', ctrlKey: true, isComposing: true }), false, 'IME composition is left alone');
  assert.equal(await notice.inputValue(), 'Read the *slides***Bold**');
  assert.equal(await prevented(page, 'readonly', { key: 'b', ctrlKey: true }), false);
  assert.equal(await page.getByLabel('Read-only').inputValue(), 'Read only {nome}');
 } finally { await page.close(); }
});

test('Typing { filters variables; arrows, Enter and Tab pick one without duplicate braces', async () => {
 const page = await open();
 try {
  const editor = page.getByLabel('PDF footer strip');
  await editor.fill('');
  await page.keyboard.type('Oi {');
  const list = page.getByRole('listbox', { name: 'Variables' });
  await list.waitFor();
  assert.equal(await list.getByRole('option').count(), 7);
  assert.equal(await editor.getAttribute('aria-controls'), await list.getAttribute('id'));
  assert.equal(await editor.getAttribute('aria-activedescendant'), await list.getByRole('option').first().getAttribute('id'));
  assert.match(await page.locator('#footer ~ [aria-live="polite"]').textContent(), /^7 suggestions, Student name selected$/);
  await axe(page, 'autocomplete open');
  await page.keyboard.type('dd');
  assert.equal(await list.getByRole('option').count(), 2);
  await page.keyboard.press('ArrowDown');
  assert.equal(await list.getByRole('option', { selected: true }).textContent(), '{dd/mm/aaaa}Date with slashes');
  await page.keyboard.press('ArrowDown');
  assert.equal(await list.getByRole('option', { selected: true }).textContent(), '{dd-mm-aaaa}Date with dashes');
  await page.keyboard.press('ArrowUp');
  const before = await changes(page, 'controlled');
  await page.keyboard.press('Enter');
  assert.equal(await editor.inputValue(), 'Oi {dd/mm/aaaa}');
  assert.equal(await changes(page, 'controlled') - before, 1);
  assert.deepEqual(await caret(editor), [15, 15]);
  assert.equal(await list.count(), 0);
  assert.equal(await editor.getAttribute('aria-controls'), null);
  await page.keyboard.type(' {Class');
  assert.equal(await list.getByRole('option').count(), 1, 'the label filters too');
  await page.keyboard.press('Tab');
  assert.equal(await editor.inputValue(), 'Oi {dd/mm/aaaa} {turma}');
  assert.equal(await editor.evaluate(el => document.activeElement === el), true);
  await page.keyboard.type(' {var.d');
  assert.equal(await list.getByRole('option').count(), 1);
  await page.keyboard.press('Enter');
  assert.equal(await editor.inputValue(), 'Oi {dd/mm/aaaa} {turma} {var.docs_url}');
  const notice = page.getByLabel('Lesson notice');
  await notice.fill('Hi {}');
  await setCaret(notice, 4);
  await page.keyboard.type('no');
  await list.waitFor();
  await page.keyboard.press('Tab');
  assert.equal(await notice.inputValue(), 'Hi {nome}');
  assert.deepEqual(await caret(notice), [9, 9]);
 } finally { await page.close(); }
});

test('No match closes the list so Enter and Tab stay native; Shift+Tab leaves', async () => {
 const page = await open();
 try {
  const editor = page.getByLabel('PDF footer strip');
  await editor.fill('');
  await page.keyboard.type('{zz');
  assert.equal(await page.getByRole('listbox').count(), 0);
  await page.keyboard.press('Enter');
  assert.equal(await editor.inputValue(), '{zz\n');
  await page.keyboard.type('{');
  await page.getByRole('listbox').waitFor();
  await page.keyboard.press('Shift+Tab');
  assert.equal(await page.getByRole('listbox').count(), 0);
  assert.equal(await editor.evaluate(el => document.activeElement === el), false);
  await setCaret(editor, 5);
  await page.keyboard.type('zz');
  await page.keyboard.press('Tab');
  assert.equal(await editor.evaluate(el => document.activeElement === el), false, 'Tab moves focus when nothing matches');
 } finally { await page.close(); }
});

test('Escape closes only the list inside a Kiso Dialog', async () => {
 const page = await open();
 try {
  await page.getByRole('button', { name: 'Open dialog' }).click();
  const dialog = page.getByRole('dialog', { name: 'Edit notice' });
  await dialog.waitFor();
  await page.getByLabel('Dialog notice').focus();
  await page.keyboard.type('{');
  await dialog.getByRole('listbox').waitFor();
  await axe(page, 'autocomplete open in dialog');
  await page.keyboard.press('Escape');
  assert.equal(await dialog.getByRole('listbox').count(), 0);
  assert.equal(await dialog.isVisible(), true, 'the dialog stays open');
  assert.equal(await page.getByLabel('Dialog notice').inputValue(), '{');
  await page.keyboard.press('Escape');
  await dialog.waitFor({ state: 'detached' });
 } finally { await page.close(); }
});

test('The Variable menu inserts at the saved caret with one change event', async () => {
 const page = await open();
 try {
  const editor = page.getByLabel('PDF footer strip');
  await setCaret(editor, 4);
  await frame(page, 'footer').getByRole('button', { name: 'Variable' }).click();
  const menu = page.getByRole('dialog', { name: 'Variables' });
  await menu.waitFor();
  await axe(page, 'variable menu open');
  await menu.getByRole('button', { name: /\{email\}/ }).click();
  await menu.waitFor({ state: 'detached' });
  assert.equal(await editor.inputValue(), 'Guia{email} de estudo para **{nome}**\nTurma {turma}');
  assert.equal(await changes(page, 'controlled'), 1);
  await page.waitForFunction(() => document.activeElement?.id === 'footer');
  assert.deepEqual(await caret(editor), [11, 11]);
  assert.equal(await editor.evaluate(el => document.activeElement === el), true);
 } finally { await page.close(); }
});

test('Preview follows every keystroke and the counter flags extra lines', async () => {
 const page = await open();
 try {
  const editor = page.getByLabel('PDF footer strip');
  const strip = frame(page, 'footer').locator('.markdown-editor-preview');
  assert.equal(await strip.locator('.markdown-editor-preview-header').textContent(), 'PreviewAna Souza · PG-2026.2');
  await editor.fill('');
  await page.keyboard.type('**a**');
  assert.equal(await strip.locator('strong').textContent(), 'a');
  const counter = frame(page, 'footer').locator('.markdown-editor-count');
  assert.equal(await counter.locator('[aria-hidden]').textContent(), '1/3');
  await editor.fill('');
  assert.equal(await counter.locator('[aria-hidden]').textContent(), '0/3');
  await editor.fill('a\r\nb\rc\n');
  assert.equal(await counter.locator('[aria-hidden]').textContent(), '4/3');
  assert.equal(await counter.getAttribute('data-over-limit'), 'true');
  assert.equal(await frame(page, 'footer').getAttribute('data-over-limit'), 'true');
  assert.equal(await editor.getAttribute('aria-invalid'), 'true');
  assert.equal(await counter.locator('.markdown-editor-sr').textContent(), '4 of 3 lines');
  await axe(page, 'over limit');
 } finally { await page.close(); }
});

test('Disabled and read-only editors keep the toolbar and autocomplete inert', async () => {
 const page = await open();
 try {
  for (const id of ['disabled', 'readonly']) {
   const buttons = frame(page, id).locator('.markdown-editor-toolbar button');
   assert.equal(await buttons.count(), 5);
   for (const button of await buttons.all()) assert.equal(await button.isDisabled(), true, `${id} button`);
  }
  const readonly = page.getByLabel('Read-only');
  await setCaret(readonly, 10, 10);
  await page.keyboard.type('{');
  assert.equal(await page.getByRole('listbox').count(), 0);
  assert.equal(await readonly.inputValue(), 'Read only {nome}');
  assert.equal(await page.getByLabel('Disabled').isDisabled(), true);
 } finally { await page.close(); }
});

for (const theme of ['light', 'dark'])
 for (const width of [390, 1000, 1280, 1440])
  test(`Measure at ${width}px ${theme}: no overflow, one frame, list inside the viewport`, async () => {
   const page = await open(`theme=${theme}`, { viewport: { width, height: 900 } });
   try {
    const editor = page.getByLabel('PDF footer strip');
    await setCaret(editor, (await editor.inputValue()).length);
    await page.keyboard.type(' {');
    await page.getByRole('listbox').waitFor();
    const m = await page.evaluate(() => {
     const frame = document.querySelector('.markdown-editor:has(#footer)').getBoundingClientRect();
     const parts = ['.markdown-editor-toolbar', '.markdown-editor-body', '.markdown-editor-preview']
      .map(s => document.querySelector(`.markdown-editor:has(#footer) ${s}`).getBoundingClientRect());
     const list = document.querySelector('[role="listbox"]').getBoundingClientRect();
     const items = [...document.querySelectorAll('.markdown-editor:has(#footer) .markdown-editor-toolbar > *')].map(el => el.getBoundingClientRect());
     let overlap = false;
     for (let i = 0; i < items.length; i++) for (let j = i + 1; j < items.length; j++) {
      const a = items[i], b = items[j];
      if (a.left < b.right - 0.5 && b.left < a.right - 0.5 && a.top < b.bottom - 0.5 && b.top < a.bottom - 0.5) overlap = true;
     }
     return { scroll: document.documentElement.scrollWidth, inner: innerWidth, frame: [frame.left, frame.right],
      parts: parts.map(p => [p.left, p.right]), list: [list.left, list.right, list.top, list.bottom], overlap, height: innerHeight };
    });
    assert(m.scroll <= m.inner, `page scrolls sideways: ${m.scroll} > ${m.inner}`);
    for (const [left, right] of m.parts) {
     assert(Math.abs(left - m.frame[0] - 1) <= 1 && Math.abs(m.frame[1] - right - 1) <= 1, `part ${left}-${right} is not inside frame ${m.frame}`);
    }
    assert(m.list[0] >= 0 && m.list[1] <= m.inner && m.list[2] >= 0 && m.list[3] <= m.height, `listbox ${m.list} leaves the viewport`);
    assert(m.list[0] >= m.frame[0] && m.list[1] <= m.frame[1], 'listbox stays within the frame width');
    assert.equal(m.overlap, false, 'toolbar items overlap');
   } finally { await page.close(); }
  });
