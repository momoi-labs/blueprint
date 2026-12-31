// CI lab: the real test, with its comparison made to say what differed. Same threshold, same steps.
import { readFileSync, writeFileSync } from 'node:fs';
const file = 'apps/kiso-gallery/tests/components-browser.test.mjs';
let s = readFileSync(file, 'utf8');
const swap = (a, b) => { if (!s.includes(a)) throw new Error('not found: ' + a); s = s.replace(a, b); };
swap('return changed < 12;', `if (changed >= 12) { const at = []; for (let i = 0; i < a.data.length; i += 4) if ([0, 1, 2].some(c => Math.abs(a.data[i + c] - b.data[i + c]) > 2)) at.push([i / 4 % a.width, Math.floor(i / 4 / a.width), [...a.data.slice(i, i + 3)].join(), [...b.data.slice(i, i + 3)].join()]);
      window.__diff = { n: changed, of: [a.width, a.height], x: [Math.min(...at.map(p => p[0])), Math.max(...at.map(p => p[0]))], y: [Math.min(...at.map(p => p[1])), Math.max(...at.map(p => p[1]))], max: Math.max(...at.map(p => Math.max(...[0, 1, 2].map(c => Math.abs(p[2].split(',')[c] - p[3].split(',')[c]))))), at: at.filter((_, i) => i % Math.ceil(at.length / 60) === 0) }; } else window.__diff = { n: changed };
    return changed < 12;`);
swap('if (one.picture === other.picture) return true;', 'if (one.picture === other.picture) { await page.evaluate(() => { window.__diff = { n: 0 }; }); return true; }');
swap('assert(await alike(page, await drawn(page, id), looks.get(first)), `${place} draws ${first} the same again`);', `const again = await drawn(page, id); const same = await alike(page, again, looks.get(first)); const d = await page.evaluate(() => window.__diff);
    console.log('BACK ' + name + ' n=' + d.n);
    if (!same) { console.log('DIFF ' + JSON.stringify(d)); for (const [k, l] of [['A', looks.get(first)], ['B', again]]) for (let i = 0; i < l.picture.length; i += 4000) console.log('IMG ' + k + ' ' + l.picture.slice(i, i + 4000)); }
    assert(same, \`\${place} draws \${first} the same again\`);`);
if (process.env.LAB_K === 'repaint') swap('  await reveal[id]?.(page);', `  await page.evaluate(async () => { const e = document.querySelector('.catalog-preview'), at = [...e.querySelectorAll('*')].map(x => [x, x.scrollLeft, x.scrollTop]); e.style.display = 'none'; const f = () => new Promise(r => requestAnimationFrame(r)); await f(); await f(); e.style.display = ''; for (const [x, l, t] of at) { x.scrollLeft = l; x.scrollTop = t; } await f(); await f(); });
  await reveal[id]?.(page);`);
if (process.env.LAB_FLAGS) swap('ignoreDefaultArgs: ["--disable-dev-shm-usage"]', `ignoreDefaultArgs: ["--disable-dev-shm-usage"], args: ${JSON.stringify(process.env.LAB_FLAGS.split(' '))}`);
writeFileSync('apps/kiso-gallery/tests/lab-components-browser.test.mjs', s);
