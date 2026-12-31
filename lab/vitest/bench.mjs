// node lab/vitest/bench.mjs --name=x --mode=new|old --n=3 [--cold] [--burn=4] [--workers=4] [--args="--project unit"] [--list=file --shard=1/2]
// Repeats one suite in a fresh process each time and prints every run and a summary.
import { spawn } from 'node:child_process';
import { rmSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const opt = Object.fromEntries(process.argv.slice(2).map(a => { const [k, ...v] = a.replace(/^--/, '').split('='); return [k, v.length ? v.join('=') : '1']; }));
const repo = fileURLToPath(new URL('../../', import.meta.url)), here = fileURLToPath(new URL('.', import.meta.url));
const workers = opt.workers ?? '4';
const burn = opt.burn ? spawn(process.execPath, [`${here}burn.mjs`, opt.burn], { stdio: 'ignore' }) : null;
const runs = [], perTest = new Map(), fails = [];
for (let i = 1; i <= Number(opt.n ?? 3); i++) {
  if (opt.cold) rmSync(`${here}node_modules/.vite`, { recursive: true, force: true });
  const t0 = Date.now();
  const [cmd, args, cwd] = opt.mode === 'scale' ? [process.execPath, ['lab/vitest/old-scale.mjs', opt.times, workers], repo] : opt.mode === 'old'
    ? [process.execPath, ['lab/lean.mjs', `--list=${opt.list}`, `--shard=${opt.shard}`, `--concurrency=${workers}`], repo]
    : [process.execPath, ['node_modules/vitest/vitest.mjs', 'run', ...(opt.args ?? '').split(' ').filter(Boolean)], here];
  const out = await new Promise(resolve => {
    const child = spawn(cmd, args, { cwd, env: { ...process.env, LAB_T0: String(t0), LAB_WORKERS: workers } });
    let text = '';
    for (const s of [child.stdout, child.stderr]) s.on('data', d => { text += d; });
    const timer = setTimeout(() => { text += '\nLABFAIL run timed out'; child.kill('SIGKILL'); }, Number(opt.limit ?? 600) * 1000);
    child.on('close', code => { clearTimeout(timer); resolve(`${text}\nEXIT ${code}`); });
  });
  const wall = Date.now() - t0, lines = out.split('\n');
  const tests = lines.filter(l => l.startsWith('T|')).map(l => l.split('|'));
  for (const [, ok, ms, file, ...name] of tests) { const key = `${file}|${name.join('|')}`; if (!perTest.has(key)) perTest.set(key, []); perTest.get(key).push([Number(ms), ok === '1']); }
  const bad = lines.filter(l => l.startsWith('LABFAIL') || l.startsWith('MISSING'));
  fails.push(...bad.map(b => `${i} ${b}`));
  const phases = lines.filter(l => l.startsWith('V|') || l.startsWith('PHASES')).join(' ');
  runs.push({ wall, failed: tests.filter(t => t[1] === '0').length, tests: tests.length });
  console.log(`B|${opt.name}|${i}|wall=${wall}|tests=${tests.length}|failed=${runs.at(-1).failed}|${phases}|${lines.at(-1)}`);
  if (!tests.length || opt.show) console.log(out.slice(-4000));
}
burn?.kill('SIGKILL');
const med = list => [...list].sort((a, b) => a - b)[Math.floor(list.length / 2)];
for (const [key, list] of perTest) console.log(`P|${opt.name}|${med(list.map(x => x[0]))}|max=${Math.max(...list.map(x => x[0]))}|fail=${list.filter(x => !x[1]).length}/${list.length}|${key}`);
for (const f of fails) console.log(`F|${opt.name}|${f}`);
console.log(`S|${opt.name}|runs=${runs.length}|medianWall=${med(runs.map(r => r.wall))}|min=${Math.min(...runs.map(r => r.wall))}|max=${Math.max(...runs.map(r => r.wall))}|badRuns=${runs.filter(r => r.failed || !r.tests).length}|failedTests=${runs.reduce((x, r) => x + r.failed, 0)}|allTests=${runs.reduce((x, r) => x + r.tests, 0)}`);
process.exit(0);
