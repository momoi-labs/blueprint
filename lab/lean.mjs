// CI lab: run a chosen list of tests, packed into shards by measured time.
// node lab/lean.mjs --list=lab/lean.json --shard=1/8 --concurrency=4
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { basename } from 'node:path';
import { performance } from 'node:perf_hooks';
const opt = Object.fromEntries(process.argv.slice(2).map(a => a.replace(/^--/, '').split('=')));
const [i, n] = opt.shard.split('/').map(Number);
const list = JSON.parse(readFileSync(opt.list, 'utf8')).sort((a, b) => b[2] - a[2]);
const bins = Array.from({ length: n }, () => ({ ms: 0, tests: [] }));
for (const t of list) { const b = bins.reduce((x, y) => (y.ms < x.ms ? y : x)); b.ms += t[2]; b.tests.push(t); }
const mine = new Map();
for (const [file, name] of bins[i - 1].tests) { if (!mine.has(file)) mine.set(file, new Set()); mine.get(file).add(name); }
const path = f => (f.startsWith('check-') ? `scripts/${f}` : `apps/kiso-gallery/tests/${f}`);
const { installFastHooks } = await import('../scripts/lib/fast-hooks.mjs');
const { createSharedRuntime } = await import('../scripts/lib/test-runtime.mjs');
installFastHooks();
const t0 = performance.now();
const runtime = await createSharedRuntime({ kind: 'all', browsers: 3, scale2Browsers: 1, scale16Browsers: 0 });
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
const queue = jobs.flatMap(j => j.tests.map(t => ({ j, t, ms: list.find(x => x[0] === j.file && x[1] === t.name)[2] }))).sort((a, b) => b.ms - a.ms);
let failed = 0;
await Promise.all(Array.from({ length: Number(opt.concurrency ?? 4) }, async () => {
  for (let q; (q = queue.shift());) {
    const s = performance.now();
    try { await q.j.ready; for (const f of q.j.each ?? []) await f(); await q.t.fn(); for (const f of q.j.eachAfter ?? []) await f(); console.log(`T|1|${Math.round(performance.now() - s)}|${q.j.file}|${q.t.name}`); }
    catch (e) { failed++; console.log(`T|0|${Math.round(performance.now() - s)}|${q.j.file}|${q.t.name}`); console.log(`LABFAIL ${String(e?.message ?? e).split('\n')[0]}`); }
  }
}));
console.log(`LEAN shard=${opt.shard} tests=${bins[i - 1].tests.length} launch=${Math.round(t1 - t0)}ms total=${Math.round(performance.now() - t0)}ms failed=${failed}`);
process.exit(0);
