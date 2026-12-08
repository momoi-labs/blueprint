// Runs scripts/check-*-browser.mjs in parallel on a shared static server and
// fresh Chromium pool, printing a duration summary.
// Usage: node scripts/run-browser-checks.mjs [--shard=i/n] [script ...]
// KISO_BROWSER_CONCURRENCY overrides the default concurrency.
import { execFileSync } from 'node:child_process';
import { glob } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { basename, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { lockBrowser } from './lock.mjs';
import { runTestSuites } from './lib/suite-runner.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const args = process.argv.slice(2);
const shard = args.find(arg => arg.startsWith('--shard='))?.slice(8);
const named = args.filter(arg => !arg.startsWith('--'));

let scripts = named;
if (!named.length) {
  scripts = [];
  for await (const file of glob('scripts/check-*-browser.mjs', { cwd: root })) scripts.push(file);
  scripts.sort();
}
if (shard) {
  const [index, total] = shard.split('/').map(Number);
  if (!(index >= 1 && index <= total)) throw new Error(`Invalid --shard=${shard}, expected i/n with 1 <= i <= n`);
  scripts = scripts.filter((_, position) => position % total === index - 1);
}
if (!scripts.length) { console.log('No browser checks to run.'); process.exit(0); }

if (!existsSync(resolve(root, 'scripts/fixtures/dist'))) {
  execFileSync(process.execPath, [resolve(root, 'scripts/build-fixtures.mjs')], { cwd: root, stdio: 'inherit' });
}

const limit = Math.max(1, Number(process.env.KISO_BROWSER_CONCURRENCY) || 12);
const browsers = Math.min(8, Math.max(2, limit));
const label = file => basename(file).replace(/^check-|-browser\.mjs$/g, '');
const width = Math.max(...scripts.map(file => label(file).length));
const started = Date.now();

await lockBrowser();
console.log(`Running ${scripts.length} browser checks (${limit} concurrent workers, ${browsers} browsers)`);

const res = await runTestSuites({
  files: scripts,
  kind: 'fixtures',
  browsers,
  scale2Browsers: 2,
  scale16Browsers: 0,
  concurrency: limit,
});

const byFile = new Map();
for (const file of scripts) byFile.set(basename(file), { name: label(file), failed: 0, ms: 0 });
for (const t of res.testDurations) {
  const entry = byFile.get(t.file);
  if (!entry) continue;
  entry.ms += t.ms;
  if (!t.ok) entry.failed++;
}

console.log('\nBrowser check durations (cumulative test time per file)');
for (const entry of [...byFile.values()].sort((a, b) => b.ms - a.ms)) {
  console.log(`${entry.failed === 0 ? 'ok  ' : 'FAIL'} ${entry.name.padEnd(width)} ${(entry.ms / 1000).toFixed(1)}s`);
}
const failedFiles = [...byFile.values()].filter(entry => entry.failed > 0);
console.log(`\n${byFile.size - failedFiles.length}/${byFile.size} files (${res.passed} tests) passed in ${((Date.now() - started) / 1000).toFixed(1)}s`);
if (res.failed > 0) {
  console.error(`Failed: ${failedFiles.map(entry => entry.name).join(', ')}`);
  process.exit(1);
}
