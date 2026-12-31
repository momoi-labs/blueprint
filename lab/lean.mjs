// CI lab: run a chosen list of tests, packed into shards by measured time.
// node lab/lean.mjs --list=lab/lean.json --shard=1/8 --concurrency=4
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { basename } from 'node:path';
import { performance } from 'node:perf_hooks';
const opt = Object.fromEntries(process.argv.slice(2).map(a => a.replace(/^--/, '').split('=')));
const [i, n] = opt.shard.split('/').map(Number);
const SERIAL = new Set(['check-chart-range-browser.mjs', 'check-phone-components-browser.mjs', 'check-time-range-live-browser.mjs', 'appearance-share.test.mjs']);
const list = JSON.parse(readFileSync(opt.list, 'utf8'));
// Keep the tests of one file together, cut the line in n equal pieces; a serial file never splits.
const cost = u => u.reduce((x, t) => x + t[2] + 120, 0);
const fixture = f => f.startsWith('check-');
// Fixture shards and gallery shards stay apart, so each one builds only its own site.
const chunks = ts => ts.reduce((a, t) => { const l = a.at(-1); if (l && cost(l) + t[2] < 8000) l.push(t); else a.push([t]); return a; }, []);
const unitsOf = list => [...Map.groupBy(list, t => t[0])].sort((a, b) => cost(b[1]) - cost(a[1]))
  .flatMap(([f, ts]) => (SERIAL.has(f) ? chunks(ts) : ts.map(t => [t])));
const groups = [list.filter(t => fixture(t[0])), list.filter(t => !fixture(t[0]))];
const nf = Math.max(1, Math.min(n - 1, Math.round(n * cost(groups[0]) / cost(list))));
const pack = (units, n) => {
  const bins = Array.from({ length: n }, () => ({ ms: 0, tests: [] }));
  const share = units.reduce((x, u) => x + cost(u), 0) / n;
  const big = units.filter(u => cost(u) > share / 3 || (u.length > 2)).sort((a, b) => cost(b) - cost(a));
  const min = () => bins.indexOf(bins.reduce((x, y) => (y.ms < x.ms ? y : x)));
  const put = (i, u) => { bins[i].ms += cost(u); bins[i].tests.push(...u); };
  for (const u of big) put(min(), u);
  let cur = min();
  for (const u of units.filter(u => !big.includes(u))) { if (bins[cur].ms + cost(u) > share * 1.02) cur = min(); put(cur, u); }
  return bins;
};
const bins = [...pack(unitsOf(groups[0]), nf), ...pack(unitsOf(groups[1]), n - nf)];
const kind = i <= nf ? 'fixtures' : 'gallery';
if (opt.plan) { console.log(opt.plan === 'kind' ? kind : bins.map((b, i) => `${i + 1} ${b.ms} ${b.tests.length} ${new Set(b.tests.map(t => t[0])).size}`).join('\n')); process.exit(0); }
const mine = new Map();
for (const [file, name] of bins[i - 1].tests) { if (!mine.has(file)) mine.set(file, new Set()); mine.get(file).add(name); }
const path = f => (f.startsWith('check-') ? `scripts/${f}` : `apps/kiso-gallery/tests/${f}`);
const { installFastHooks } = await import('../scripts/lib/fast-hooks.mjs');
const { createSharedRuntime } = await import('../scripts/lib/test-runtime.mjs');
installFastHooks();
const t0 = performance.now();
const runtime = await createSharedRuntime({ kind, browsers: Number(opt.browsers ?? 2), scale2Browsers: mine.has('check-appearance-frames-browser.mjs') ? 1 : 0, scale16Browsers: 0 });
globalThis.__KISO_RUNTIME__ = runtime;
const t1 = performance.now();
const jobs = [];
let id = 0;
for (const [file, names] of mine) {
  const c = globalThis.__KISO_COLLECTOR__ = { id: ++id, tests: [], befores: [], afters: [], beforeEaches: [], afterEaches: [] };
  if (names.has('(direct script)')) { globalThis.__KISO_COLLECTOR__ = null; jobs.push({ file, tests: [{ name: '(direct script)', fn: () => import(new URL(`../${path(file)}`, import.meta.url)) }], ready: Promise.resolve() }); continue; }
  await import(new URL(`../${path(file)}?run=${id}`, import.meta.url));
  globalThis.__KISO_COLLECTOR__ = null;
  const tests = c.tests.filter(t => names.has(t.name));
  if (tests.length !== names.size) console.log(`MISSING ${file} ${[...names].filter(x => !tests.some(t => t.name === x)).join(' | ')}`);
  jobs.push({ file, tests, ready: (async () => { for (const b of c.befores) await b(); })(), each: c.beforeEaches, eachAfter: c.afterEaches });
}
const t2 = performance.now();
await Promise.all(jobs.map(j => j.ready.catch(() => {})));
const t3 = performance.now();
const ms = new Map(list.map(t => [`${t[0]}|${t[1]}`, t[2]]));
const w = j => t => ({ j, tests: [t], ms: ms.get(`${j.file}|${t.name}`) });
const queue = jobs.flatMap(j => (SERIAL.has(j.file) ? [{ j, tests: j.tests, ms: 1e6 }] : j.tests.map(w(j)))).sort((a, b) => b.ms - a.ms);
let failed = 0;
await Promise.all(Array.from({ length: Number(opt.concurrency ?? 4) }, async () => {
  for (let q; (q = queue.shift());) for (const t of q.tests) {
    const s = performance.now();
    try { await q.j.ready; for (const f of q.j.each ?? []) await f(); await t.fn(); for (const f of q.j.eachAfter ?? []) await f(); console.log(`T|1|${Math.round(performance.now() - s)}|${q.j.file}|${t.name}`); }
    catch (e) { failed++; console.log(`T|0|${Math.round(performance.now() - s)}|${q.j.file}|${t.name}`); console.log(`LABFAIL ${String(e?.message ?? e).split('\n')[0]}`); }
  }
}));
console.log(`PHASES launch=${Math.round(t1 - t0)} import=${Math.round(t2 - t1)} before=${Math.round(t3 - t2)} tests=${Math.round(performance.now() - t3)}`);
console.log(`LEAN shard=${opt.shard} tests=${bins[i - 1].tests.length} launch=${Math.round(t1 - t0)}ms total=${Math.round(performance.now() - t0)}ms failed=${failed}`);
process.exit(0);
