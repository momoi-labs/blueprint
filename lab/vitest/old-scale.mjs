// The seven single-test originals, each run <times> times in one process, as lab/lean.mjs runs a shard.
import { readFileSync } from 'node:fs';
import { performance } from 'node:perf_hooks';
const [times, concurrency] = process.argv.slice(2).map(Number);
const list = JSON.parse(readFileSync('lab/vitest/old.json', 'utf8')).filter(t => t[0].startsWith('check-') && !t[1].startsWith('(') && t[0].includes(process.env.LAB_ONLY ?? ''));
const { installFastHooks } = await import('../../scripts/lib/fast-hooks.mjs');
const { createSharedRuntime } = await import('../../scripts/lib/test-runtime.mjs');
installFastHooks();
const t0 = performance.now();
globalThis.__KISO_RUNTIME__ = await createSharedRuntime({ kind: 'fixtures', browsers: 2, scale2Browsers: 0, scale16Browsers: 0 });
const queue = [];
let id = 0;
for (const [file, name] of list) {
  const c = globalThis.__KISO_COLLECTOR__ = { id: ++id, tests: [], befores: [], afters: [], beforeEaches: [], afterEaches: [] };
  await import(new URL(`../../scripts/${file}?run=${id}`, import.meta.url));
  globalThis.__KISO_COLLECTOR__ = null;
  for (const b of c.befores) await b();
  const t = c.tests.find(t => t.name === name);
  for (let i = 0; i < times; i++) queue.push({ file, name, fn: t.fn });
}
const t1 = performance.now();
await Promise.all(Array.from({ length: concurrency }, async () => {
  for (let q; (q = queue.shift());) {
    const s = performance.now();
    try { await q.fn(); console.log(`T|1|${Math.round(performance.now() - s)}|${q.file}|${q.name}`); }
    catch (e) { console.log(`T|0|${Math.round(performance.now() - s)}|${q.file}|${q.name}`); console.log(`LABFAIL ${String(e?.message ?? e).split('\n').slice(0, 5).join(' / ')} ${String(e?.stack).match(/browser\.mjs[^)\s]*/)?.[0] ?? ''}`); }
  }
}));
console.log(`PHASES start=${Math.round(t1 - t0)} tests=${Math.round(performance.now() - t1)}`);
process.exit(0);
