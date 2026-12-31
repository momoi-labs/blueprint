// CI lab: why does "every demo option changes its demo, diagram Groups at 1280px" differ from run to run?
import { startStaticServer } from '../scripts/lib/test-runtime.mjs';
import { createHash } from 'node:crypto';
const { chromium } = await import(process.env.PLAYWRIGHT_MODULE || 'playwright');
const server = await startStaticServer('gallery');
const browser = await chromium.launch();
const context = await browser.newContext({ viewport: { width: 1280, height: 2400 }, reducedMotion: 'no-preference', colorScheme: 'light' });
const page = await context.newPage();
await page.route(u => /fonts\.g/.test(u.href), r => r.abort());
await page.goto(`${server.galleryUrl}#components/diagram`);
await page.locator('.catalog-preview').getByRole('tab', { name: 'Groups', exact: true }).click();
await page.waitForTimeout(500);
await page.addStyleTag({ content: '*, *::before, *::after { animation: none !important; transition: none !important }' });
const frames = () => page.evaluate(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))));
const h = s => createHash('sha1').update(s).digest('hex').slice(0, 8);
const read = async () => {
  await frames(); await frames();
  const s = await page.evaluate(() => {
    const root = document.querySelector('.catalog-preview .diagram-canvas');
    return { entry: [...root.querySelectorAll('.diagram-group')].map(g => g.getAttribute('data-entry') ?? '-').join('|'), over: root.hasAttribute('data-overflow'),
      size: [root.offsetWidth, root.offsetHeight].join('x'), paths: [...root.querySelectorAll('.diagram-edges path[d]')].map(p => p.getAttribute('d')).join('\n'),
      nodes: [...root.querySelectorAll('.diagram-node')].map(n => { const r = n.getBoundingClientRect(); return [r.x, r.y, r.width, r.height].map(v => +v.toFixed(2)).join(','); }).join(' ') };
  });
  const png = await page.locator('.catalog-preview .diagram').first().screenshot({ animations: 'disabled' });
  return { ...s, png };
};
const line = (t, s) => console.log(`${t.padEnd(34)} entry=${s.entry} over=${s.over} size=${s.size} paths=${h(s.paths)} nodes=${h(s.nodes)} png=${h(s.png)}`);
let base = await read(); line('start', base);
let odd = null;
console.log('-- nothing but more measuring (one resize event per line)');
for (let i = 0; i < 10; i++) {
  await page.evaluate(() => { const r = document.querySelector('.catalog-preview .diagram-scroll'); r.style.width = 'calc(100% - 1px)'; });
  await frames();
  await page.evaluate(() => { document.querySelector('.catalog-preview .diagram-scroll').style.width = ''; });
  const s = await read(); line(`measured again ${i}`, s); if (h(s.png) !== h(base.png)) odd ??= s;
}
console.log('-- toggling an option and back');
const select = page.locator('.demo-control-bar').getByRole('combobox', { name: 'Node border', exact: true });
const values = await select.locator('option').evaluateAll(l => l.map(o => o.value));
const first = await select.inputValue();
for (let i = 0; i < 12; i++) {
  await select.selectOption(values[1 + (i % (values.length - 1))]); await frames();
  await select.selectOption(first);
  const s = await read(); line(`${values[1 + (i % (values.length - 1))]} and back`, s); if (h(s.png) !== h(base.png)) odd ??= s;
}
if (odd) {
  const d = await page.evaluate(async pics => {
    const [a, b] = await Promise.all(pics.map(async p => { const i = await createImageBitmap(new Blob([Uint8Array.from(atob(p), c => c.charCodeAt(0))])); const c = new OffscreenCanvas(i.width, i.height).getContext('2d'); c.drawImage(i, 0, 0); return c.getImageData(0, 0, i.width, i.height); }));
    if (a.width !== b.width || a.height !== b.height) return { sizes: [a.width, a.height, b.width, b.height] };
    let x0 = 1e9, y0 = 1e9, x1 = 0, y1 = 0, n = 0;
    for (let i = 0; i < a.data.length; i += 4) if ([0, 1, 2].some(k => Math.abs(a.data[i + k] - b.data[i + k]) > 2)) { n++; const x = i / 4 % a.width, y = Math.floor(i / 4 / a.width); x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    return { n, box: [x0, y0, x1, y1], of: [a.width, a.height] };
  }, [base.png.toString('base64'), odd.png.toString('base64')]);
  console.log('DIFF', JSON.stringify(d));
  const A = base.paths.split('\n'), B = odd.paths.split('\n');
  A.forEach((p, i) => { if (p !== B[i]) console.log(`PATH ${i}\n  a ${p}\n  b ${B[i]}`); });
  const nA = base.nodes.split(' '), nB = odd.nodes.split(' '); nA.forEach((p, i) => { if (p !== nB[i]) console.log(`NODE ${i} a ${p} b ${nB[i]}`); });
  for (const [k, v] of [['BASE', base.png], ['ODD', odd.png]]) { const t = v.toString('base64'); for (let i = 0; i < t.length; i += 4000) console.log(`IMG ${k} ${t.slice(i, i + 4000)}`); }
}
process.exit(0);
