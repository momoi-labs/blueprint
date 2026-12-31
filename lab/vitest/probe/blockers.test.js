// What Vitest browser mode can do for each thing today's suite relies on. One test per capability; a failure is an answer.
import { expect, test } from 'vitest';
import { cdp, commands, page, userEvent } from 'vitest/browser';
const media = q => matchMedia(q).matches;
const pageUrl = new URL('./page.html', import.meta.url).pathname;

test('forced colors, reduced motion and print media through a command', async () => {
  await commands.emulateMedia({ forcedColors: 'active', reducedMotion: 'reduce' });
  expect([media('(forced-colors: active)'), media('(prefers-reduced-motion: reduce)')]).toEqual([true, true]);
  await commands.emulateMedia({ media: 'print' });
  expect(media('print')).toBe(true);
});
test('device scale factor 2 from the context options', () => { expect(devicePixelRatio).toBe(2); });
test('clipboard write and read with the permission', async () => {
  document.body.innerHTML = '<button>copy</button>';
  const button = document.querySelector('button');
  button.onclick = () => navigator.clipboard.writeText('kiso');
  await userEvent.click(page.getByRole('button'));
  await expect.poll(() => navigator.clipboard.readText()).toBe('kiso');
});
test('touch gesture through CDP', async () => {
  document.body.innerHTML = '<div style="width:200px;height:200px;touch-action:none"></div>';
  const seen = [], el = document.body.firstChild;
  for (const t of ['pointerdown', 'pointermove', 'pointerup']) el.addEventListener(t, e => seen.push([t, e.pointerType, e.isTrusted]));
  for (const [type, p] of [['touchStart', [{ x: 50, y: 50 }]], ['touchMove', [{ x: 90, y: 90 }]], ['touchEnd', []]]) await cdp().send('Input.dispatchTouchEvent', { type, touchPoints: p });
  await expect.poll(() => seen.at(-1)?.[0]).toBe('pointerup');
  expect(seen.every(s => s[1] === 'touch' && s[2])).toBe(true);
});
test('screenshot pixels of an element', async () => {
  document.body.innerHTML = '<div id="s" style="width:20px;height:20px;background:rgb(10,200,30)"></div>';
  const { base64 } = await page.elementLocator(document.getElementById('s')).screenshot({ base64: true });
  const bitmap = await createImageBitmap(await (await fetch(`data:image/png;base64,${base64}`)).blob());
  const canvas = new OffscreenCanvas(bitmap.width, bitmap.height), g = canvas.getContext('2d');
  g.drawImage(bitmap, 0, 0);
  expect([bitmap.width, ...g.getImageData(5, 5, 1, 1).data]).toEqual([40, 10, 200, 30, 255]);
});
test('hash history back and forward', async () => {
  location.hash = '#a'; location.hash = '#b';
  history.back();
  await expect.poll(() => location.hash).toBe('#a');
  history.forward();
  await expect.poll(() => location.hash).toBe('#b');
});
test('a page of its own in a nested frame: query, real click, reload', async () => {
  localStorage.removeItem('probe-n');
  const frame = document.createElement('iframe');
  frame.src = `${pageUrl}?look=1`; frame.title = 'app'; document.body.replaceChildren(frame);
  const button = () => frame.contentDocument?.getElementById('b');
  await expect.poll(() => button()?.textContent).toBe('load 1 ?look=1');
  await userEvent.click(page.frameLocator(page.getByTitle('app')).getByRole('button'));
  await expect.poll(() => button().dataset.trusted).toBe('true');
  frame.contentWindow.location.reload();
  await expect.poll(() => button()?.textContent).toBe('load 2 ?look=1');
});
test('storage event from a second page of the same context', async () => {
  const seen = [];
  addEventListener('storage', e => seen.push([e.key, e.newValue]));
  await commands.secondPage(new URL(pageUrl, location.href).href, 'other-tab');
  await expect.poll(() => seen).toContainEqual(['from', 'other-tab']);
});
