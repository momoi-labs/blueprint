import { startStaticServer } from '../scripts/lib/test-runtime.mjs';
const { chromium } = await import(process.env.PLAYWRIGHT_MODULE || 'playwright');
const server = await startStaticServer('gallery');
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 320, height: 900 }, hasTouch: true });
await page.goto(`${server.galleryUrl}#example`); await page.locator('.catalog-layouts').waitFor(); await page.waitForTimeout(500);
const show = async label => console.log('OVER ' + label, JSON.stringify(await page.evaluate(() => ({ doc: document.documentElement.scrollWidth, wide: [...document.querySelectorAll('.catalog-layouts, .catalog-layouts *')].filter(e => e.getBoundingClientRect().right > innerWidth + 1 && getComputedStyle(e).position !== 'absolute').slice(0, 40).map(e => { const s = getComputedStyle(e), r = e.getBoundingClientRect(); return `${e.tagName.toLowerCase()}.${String(e.className?.baseVal ?? e.className).split(' ').slice(0, 3).join('.')} ${Math.round(r.left)}-${Math.round(r.right)} ${s.display} ox=${s.overflowX} ws=${s.whiteSpace} "${(e.children.length ? '' : e.textContent).slice(0, 30)}"`; }) })), null, 1));
await show('now');
for (const [label, css] of [['article min-width 0', '.catalog-layouts article, .catalog-layouts article > *, .catalog-layouts .stack > * { min-width: 0 }'], ['table col hidden', '.catalog-layouts td:nth-child(3), .catalog-layouts th:nth-child(3) { display: none }'], ['row wraps', '.catalog-layouts .row { flex-wrap: wrap }']]) {
  const s = await page.addStyleTag({ content: css }); console.log('TRY', label, await page.evaluate(() => document.documentElement.scrollWidth)); await s.evaluate(e => e.remove());
}
for (const w of [320, 330, 360, 390]) {
  await page.setViewportSize({ width: w, height: 900 }); await page.waitForTimeout(200);
  const before = await page.evaluate(() => document.documentElement.scrollWidth);
  const after = await page.evaluate(() => { const th = [...document.querySelectorAll('.catalog-layouts th')].find(t => /guide/i.test(t.textContent)), old = th.textContent; th.textContent = 'Guide'; const v = document.documentElement.scrollWidth, t = Math.round(document.querySelector('.catalog-layouts table').getBoundingClientRect().right); th.textContent = old; return [v, t]; });
  console.log('GUIDE', w, 'today', before, 'with a short heading', after[0], 'table ends at', after[1]);
}
process.exit(0);
