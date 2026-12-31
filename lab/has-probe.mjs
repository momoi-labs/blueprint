// What a route change costs the browser, with the stylesheet as built and with parts of it removed.
import { startStaticServer } from '../scripts/lib/test-runtime.mjs';
const { chromium } = await import(process.env.PLAYWRIGHT_MODULE || 'playwright');
const server = await startStaticServer('gallery');
const browser = await chromium.launch();
const variants = {
  'as built': null,
  'no rule with :has()': s => s.includes(':has('),
  'no :has() on .app-shell/.component-gallery/:root': s => /(\.app-shell|\.component-gallery|:root|body|html)[^ ,>]*:has\(/.test(s),
};
for (let round = 0; round < 3; round++) for (const [label, drop] of Object.entries(variants)) {
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  await page.route('https://fonts.googleapis.com/**', r => r.abort());
  const cdp = await page.context().newCDPSession(page); await cdp.send('Performance.enable');
  await page.goto(`${server.galleryUrl}#components`);
  await page.locator('.component-index li > a').first().waitFor({ timeout: 30000 });
  let removed = 0;
  if (drop) removed = await page.evaluate(src => {
    const drop = eval(src); let n = 0;
    const walk = list => { for (let i = list.cssRules.length - 1; i >= 0; i--) { const r = list.cssRules[i]; if (r.selectorText && drop(r.selectorText)) { list.deleteRule(i); n++; } else if (r.cssRules?.length) walk(r); } };
    for (const s of document.styleSheets) try { walk(s); } catch {}
    return n;
  }, `(${drop})`);
  const ids = await page.locator('.component-index li > a').evaluateAll(a => a.map(x => x.hash));
  const read = async () => Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map(m => [m.name, m.value]));
  const a = await read(); const t = Date.now();
  await page.evaluate(async ids => { const f = () => new Promise(r => requestAnimationFrame(r)); for (const h of ids) { location.hash = h; await f(); await f(); await f(); } }, ids);
  const wall = Date.now() - t; const b = await read(); const d = k => Math.round((b[k] - a[k]) * 1000);
  console.log(JSON.stringify({ round, label, removed, routes: ids.length, wall_ms: wall, style_ms: d('RecalcStyleDuration'), layout_ms: d('LayoutDuration'), script_ms: d('ScriptDuration'), task_ms: d('TaskDuration'), recalcs: b.RecalcStyleCount - a.RecalcStyleCount }));
  await page.close();
}
await browser.close(); await server.close();
