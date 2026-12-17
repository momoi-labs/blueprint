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

const selected = locator => locator.evaluate(el => el.value.slice(el.selectionStart, el.selectionEnd));
async function reset(page, value) {
 const editor = page.getByLabel('Lesson body');
 await editor.fill(value);
 await page.evaluate(() => { window.changes.blocks = 0; });
 return editor;
}
const press = (page, name) => frame(page, 'blocks').getByRole('button', { name, exact: true }).click();

test('Code block fences the selection or a placeholder on its own lines', async () => {
 const page = await open();
 try {
  let editor = await reset(page, '');
  await setCaret(editor, 0);
  await press(page, 'Code block');
  assert.equal(await editor.inputValue(), '```\nCode block\n```');
  assert.equal(await selected(editor), 'Code block');
  assert.equal(await changes(page, 'blocks'), 1);
  await page.keyboard.type('npm test');
  assert.equal(await editor.inputValue(), '```\nnpm test\n```');
  editor = await reset(page, 'ab');
  await setCaret(editor, 1);
  await press(page, 'Code block');
  assert.equal(await editor.inputValue(), 'a\n```\nCode block\n```\nb');
  assert.equal(await selected(editor), 'Code block');
  editor = await reset(page, 'x\none\ntwo\ny');
  await setCaret(editor, 2, 9);
  await press(page, 'Code block');
  assert.equal(await editor.inputValue(), 'x\n```\none\ntwo\n```\ny');
  assert.equal(await selected(editor), 'one\ntwo');
  assert.equal(await changes(page, 'blocks'), 1);
 } finally { await page.close(); }
});

test('Bullet list prefixes the spanned lines, toggles off and replaces numbers', async () => {
 const page = await open();
 try {
  let editor = await reset(page, 'alpha');
  await setCaret(editor, 2);
  await press(page, 'Bullet list');
  assert.equal(await editor.inputValue(), '- alpha');
  assert.deepEqual(await caret(editor), [4, 4]);
  await press(page, 'Bullet list');
  assert.equal(await editor.inputValue(), 'alpha');
  assert.deepEqual(await caret(editor), [2, 2]);
  editor = await reset(page, 'x\n');
  await setCaret(editor, 2);
  await press(page, 'Bullet list');
  assert.equal(await editor.inputValue(), 'x\n- ');
  assert.deepEqual(await caret(editor), [4, 4]);
  editor = await reset(page, 'a\nb\n\nc');
  await setCaret(editor, 0, 6);
  await press(page, 'Bullet list');
  assert.equal(await editor.inputValue(), '- a\n- b\n\n- c');
  assert.equal(await selected(editor), '- a\n- b\n\n- c');
  await press(page, 'Bullet list');
  assert.equal(await editor.inputValue(), 'a\nb\n\nc');
  assert.equal(await changes(page, 'blocks'), 2);
  editor = await reset(page, 'top\n1. a\n2. b');
  await setCaret(editor, 5, 13);
  await press(page, 'Bullet list');
  assert.equal(await editor.inputValue(), 'top\n- a\n- b');
  assert.equal(await selected(editor), '- a\n- b');
 } finally { await page.close(); }
});

test('Numbered list counts the spanned lines, toggles off and replaces bullets', async () => {
 const page = await open();
 try {
  let editor = await reset(page, 'one');
  await setCaret(editor, 3);
  await press(page, 'Numbered list');
  assert.equal(await editor.inputValue(), '1. one');
  assert.deepEqual(await caret(editor), [6, 6]);
  editor = await reset(page, 'a\nb\nc');
  await setCaret(editor, 0, 5);
  await press(page, 'Numbered list');
  assert.equal(await editor.inputValue(), '1. a\n2. b\n3. c');
  assert.equal(await selected(editor), '1. a\n2. b\n3. c');
  await press(page, 'Numbered list');
  assert.equal(await editor.inputValue(), 'a\nb\nc');
  editor = await reset(page, '- a\n- b');
  await setCaret(editor, 0, 7);
  await press(page, 'Numbered list');
  assert.equal(await editor.inputValue(), '1. a\n2. b');
  assert.equal(await changes(page, 'blocks'), 1);
 } finally { await page.close(); }
});

test('List features keep a leading empty line and switch only the existing marker', async () => {
 const page = await open();
 try {
  for (const [name, marker] of [['Bullet list', '- '], ['Numbered list', '1. ']]) {
   let editor = await reset(page, '\nabc');
   await setCaret(editor, 0);
   await press(page, name);
   assert.equal(await editor.inputValue(), `${marker}\nabc`);
   assert.deepEqual(await caret(editor), [marker.length, marker.length]);
   editor = await reset(page, '\nabc');
   await setCaret(editor, 0, 1);
   await press(page, name);
   assert.equal(await editor.inputValue(), `${marker}\nabc`);
  }
  const editor = await reset(page, '- 1. foo');
  await setCaret(editor, 8);
  await press(page, 'Numbered list');
  assert.equal(await editor.inputValue(), '1. 1. foo');
 } finally { await page.close(); }
});

test('Ctrl+Shift+E, 8 and 7 run block features; inline-only editors keep them native', async () => {
 const page = await open();
 try {
  let editor = await reset(page, 'a\nb');
  await setCaret(editor, 0, 3);
  await page.keyboard.press('Control+Shift+8');
  assert.equal(await editor.inputValue(), '- a\n- b');
  await page.keyboard.press('Control+Shift+7');
  assert.equal(await editor.inputValue(), '1. a\n2. b');
  editor = await reset(page, 'run');
  await setCaret(editor, 0, 3);
  await page.keyboard.press('Control+Shift+E');
  assert.equal(await editor.inputValue(), '```\nrun\n```');
  await setCaret(editor, 4, 7);
  await page.keyboard.press('Control+e');
  assert.equal(await editor.inputValue(), '```\n`run`\n```', 'Ctrl+E without Shift stays inline code');
  assert.equal(await changes(page, 'blocks'), 2);
  for (const init of [{ key: 'E', code: 'KeyE' }, { key: '*', code: 'Digit8' }, { key: '&', code: 'Digit7' }]) {
   assert.equal(await prevented(page, 'inline', { ...init, ctrlKey: true, shiftKey: true }), false, `${init.code} stays native without the feature`);
   assert.equal(await prevented(page, 'blocks', { ...init, ctrlKey: true, shiftKey: true, isComposing: true }), false, 'IME composition is left alone');
  }
  assert.equal(await page.getByLabel('Inline only').inputValue(), 'a');
  assert.equal(await frame(page, 'inline').locator('.markdown-editor-action').count(), 4);
 } finally { await page.close(); }
});

for (const theme of ['light', 'dark'])
 for (const width of [390, 1280])
  test(`Block toolbar at ${width}px ${theme}: wraps inside the frame with no axe violations`, async () => {
   const page = await open(`theme=${theme}`, { viewport: { width, height: 900 } });
   try {
    const editor = await reset(page, 'Intro\nstep one\nstep two');
    await setCaret(editor, 6, 23);
    await press(page, 'Numbered list');
    await setCaret(editor, 0, 5);
    await press(page, 'Code block');
    await setCaret(editor, (await editor.inputValue()).length);
    await press(page, 'Bullet list');
    const m = await page.evaluate(() => {
     const bar = document.querySelector('.markdown-editor:has(#blocks) .markdown-editor-toolbar').getBoundingClientRect();
     const items = [...document.querySelectorAll('.markdown-editor:has(#blocks) .markdown-editor-toolbar > *')].map(el => el.getBoundingClientRect());
     return { scroll: document.documentElement.scrollWidth, inner: innerWidth, bar: [bar.left, bar.right],
      items: items.map(r => [r.left, r.right]), rows: new Set(items.map(r => Math.round(r.top))).size,
      icons: [...document.querySelectorAll('.markdown-editor:has(#blocks) .markdown-editor-action svg')].map(el => el.getBoundingClientRect().width) };
    });
    assert(m.scroll <= m.inner, `page scrolls sideways: ${m.scroll} > ${m.inner}`);
    for (const [left, right] of m.items) assert(left >= m.bar[0] && right <= m.bar[1], `toolbar item ${left}-${right} leaves ${m.bar}`);
    assert.equal(m.items.length, 7);
    assert.equal(m.rows, 1, 'seven actions fit on one row');
    assert.deepEqual(m.icons.length, 3);
    for (const size of m.icons) assert(size > 0 && size <= 16, `icon width ${size}`);
    await axe(page, `blocks ${theme} ${width}`);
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
   assert.equal(await buttons.count(), 8);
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

test('A moved caret or a wide selection drops the list so Enter and Tab stay native', async () => {
 const page = await open();
 try {
  const notice = page.getByLabel('Lesson notice');
  const list = page.getByRole('listbox');
  await notice.fill('');
  await page.keyboard.type('Hi {');
  await list.waitFor();
  assert.deepEqual(await page.evaluate(() => {
   const el = document.getElementById('notice');
   el.setSelectionRange(0, el.value.length);
   const event = new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true });
   el.dispatchEvent(event);
   return [event.defaultPrevented, el.value];
  }), [false, 'Hi {'], 'a live wide selection is not replaced by a token');
  await notice.fill('');
  await page.keyboard.type('Hi {');
  await list.waitFor();
  const before = await changes(page, 'uncontrolled');
  await page.keyboard.press('Control+a');
  await list.waitFor({ state: 'detached' });
  await page.keyboard.press('Tab');
  assert.equal(await notice.inputValue(), 'Hi {');
  assert.equal(await notice.evaluate(el => document.activeElement === el), false, 'Tab moves focus');
  assert.equal(await changes(page, 'uncontrolled'), before);
  await notice.focus();
  await page.keyboard.press('End');
  await page.keyboard.type(' {');
  await list.waitFor();
  await page.keyboard.press('Control+a');
  await page.keyboard.press('Enter');
  assert.equal(await notice.inputValue(), '\n', 'Enter replaces the selection natively');
  await notice.fill('Olá  resto\nlinha 2');
  await setCaret(notice, 4);
  await page.keyboard.type('{');
  await list.waitFor();
  await page.keyboard.press('PageDown');
  await page.keyboard.press('Enter');
  assert.equal(await notice.inputValue(), 'Olá { resto\nlinha 2\n');
  assert.equal(await list.count(), 0);
  await notice.fill('Hi {');
  await list.waitFor();
  assert.equal(await prevented(page, 'notice', { key: 'Enter', ctrlKey: true }), false, 'Ctrl+Enter stays with the form');
  assert.equal(await prevented(page, 'notice', { key: 'Enter', metaKey: true }), false, 'Cmd+Enter stays with the form');
  assert.equal(await notice.inputValue(), 'Hi {');
 } finally { await page.close(); }
});

test('IME composition closes the list and keeps Escape, the toolbar and the menu inert', async () => {
 const page = await open();
 try {
  const editor = page.getByLabel('PDF footer strip');
  const list = page.getByRole('listbox');
  const toolbar = frame(page, 'footer').locator('.markdown-editor-toolbar button');
  await editor.fill('');
  await page.keyboard.type('Oi {');
  await list.waitFor();
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Input.imeSetComposition', { text: 'n', selectionStart: 1, selectionEnd: 1 });
  await list.waitFor({ state: 'detached' });
  for (const button of await toolbar.all()) assert.equal(await button.isDisabled(), true, 'toolbar waits for the IME');
  assert.equal(await page.evaluate(() => {
   let seen; const listen = e => { seen = e.defaultPrevented; };
   window.addEventListener('keydown', listen);
   document.getElementById('footer').dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', isComposing: true, bubbles: true, cancelable: true }));
   window.removeEventListener('keydown', listen);
   return seen;
  }), false, 'Escape goes to the IME');
  assert.equal(await prevented(page, 'footer', { key: 'b', ctrlKey: true, isComposing: true }), false);
  await cdp.send('Input.insertText', { text: 'n' });
  await list.waitFor();
  assert.equal(await editor.inputValue(), 'Oi {n');
  for (const button of await toolbar.all()) assert.equal(await button.isDisabled(), false, 'toolbar returns after composition');
  await page.keyboard.press('Enter');
  assert.equal(await editor.inputValue(), 'Oi {nome}');
 } finally { await page.close(); }
});

test('An option click and the Variable menu each replace with one change event', async () => {
 const page = await open();
 try {
  const editor = page.getByLabel('PDF footer strip');
  await editor.fill('');
  await page.keyboard.type('Oi {em');
  const list = page.getByRole('listbox');
  await list.waitFor();
  let before = await changes(page, 'controlled');
  await list.getByRole('option', { name: /\{email\}/ }).click();
  assert.equal(await editor.inputValue(), 'Oi {email}');
  assert.equal(await changes(page, 'controlled') - before, 1);
  assert.deepEqual(await caret(editor), [10, 10]);
  await setCaret(editor, 3, 10);
  before = await changes(page, 'controlled');
  await frame(page, 'footer').getByRole('button', { name: 'Variable' }).click();
  const menu = page.getByRole('dialog', { name: 'Variables' });
  await menu.waitFor();
  await menu.getByRole('button', { name: /\{turma\}/ }).click();
  await menu.waitFor({ state: 'detached' });
  assert.equal(await editor.inputValue(), 'Oi {turma}');
  assert.equal(await changes(page, 'controlled') - before, 1);
 } finally { await page.close(); }
});

test('Dark theme has no axe violations closed or with the list open', async () => {
 const page = await open('theme=dark');
 try {
  await axe(page, 'dark closed');
  const editor = page.getByLabel('PDF footer strip');
  await setCaret(editor, (await editor.inputValue()).length);
  await page.keyboard.type(' {');
  await page.getByRole('listbox').waitFor();
  await axe(page, 'dark list open');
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
