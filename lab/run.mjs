// CI lab: run suites and write per-test results plus machine load as JSON.
// node lab/run.mjs --out=f.json --kind=gallery|fixtures --concurrency=2 [--shard=1/4] [file ...]
import { globSync, readFileSync, writeFileSync } from 'node:fs';
import { basename } from 'node:path';
import { runTestSuites } from '../scripts/lib/suite-runner.mjs';
const opt = Object.fromEntries(process.argv.slice(2).filter(a => a.startsWith('--')).map(a => a.slice(2).split('=')));
let files = process.argv.slice(2).filter(a => !a.startsWith('--'));
const kind = opt.kind ?? 'gallery';
const concurrency = Number(opt.concurrency ?? 2);
if (!files.length) files = globSync(kind === 'gallery' ? 'apps/kiso-gallery/tests/*.test.mjs' : 'scripts/check-*-browser.mjs').sort();
if (opt.shard && kind === 'fixtures') { const [i, n] = opt.shard.split('/').map(Number); files = files.filter((_, p) => p % n === i - 1); }
const cpu = () => { const v = readFileSync('/proc/stat', 'utf8').split('\n')[0].trim().split(/\s+/).slice(1).map(Number); return { idle: v[3] + v[4], total: v.reduce((a, b) => a + b, 0) }; };
const mem = () => Number(/MemAvailable:\s+(\d+)/.exec(readFileSync('/proc/meminfo', 'utf8'))[1]) / 1024;
const c0 = cpu(); let minMem = mem(), maxLoad = 0;
const timer = setInterval(() => { minMem = Math.min(minMem, mem()); maxLoad = Math.max(maxLoad, Number(readFileSync('/proc/loadavg', 'utf8').split(' ')[0])); }, 500);
const t0 = Date.now();
const res = await runTestSuites({ files, kind, concurrency, browsers: Number(opt.browsers ?? Math.min(8, Math.max(2, concurrency))), scale2Browsers: 2, scale16Browsers: kind === 'gallery' ? 1 : 0 });
clearInterval(timer);
const c1 = cpu();
const busy = 1 - (c1.idle - c0.idle) / (c1.total - c0.total);
const out = { opt, wall: (Date.now() - t0) / 1000, busy: +busy.toFixed(3), minMemMB: Math.round(minMem), maxLoad, passed: res.passed, failed: res.failed, phases: res.phases,
  tests: res.testDurations.map(t => [t.file, t.name, Math.round(t.ms), t.ok ? 1 : 0]),
  failures: res.failures.map(f => ({ file: basename(f.file), name: f.name, error: String(f.error?.stack ?? f.error).slice(0, 600) })) };
writeFileSync(opt.out ?? 'lab-result.json', JSON.stringify(out));
const { tests, failures, ...summary } = out;
console.log(JSON.stringify(summary));
if (opt.list) for (const [file, name, ms, ok] of tests) console.log(`T|${ok}|${ms}|${file}|${name}`);
for (const f of failures) console.log(`LABFAIL [${f.file}] ${f.name} :: ${f.error.split('\n')[0]}`);
process.exit(0);
