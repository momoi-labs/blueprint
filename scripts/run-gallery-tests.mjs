// Runs the gallery tests under the machine's browser lock (see lock.mjs) using
// a shared in-memory static server and fresh Chromium pool.
// Usage: node scripts/run-gallery-tests.mjs [--test-name-pattern=regex ...] [test file ...]
// --test-name-pattern needs at least one test file. KISO_FULL_SWEEP and
// KISO_TEST_SHARD pass through. KISO_TEST_CONCURRENCY overrides concurrency.
import { existsSync, globSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { lockBrowser } from './lock.mjs';
import { runTestSuites } from './lib/suite-runner.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));
const files = [];
const patterns = [];
const argv = process.argv.slice(2);
for (let index = 0; index < argv.length; index++) {
  const arg = argv[index];
  if (arg === '--test-name-pattern') patterns.push(argv[++index] ?? '');
  else if (arg.startsWith('--test-name-pattern=')) patterns.push(arg.slice(20));
  else files.push(arg);
}
if (patterns.length && !files.length) {
  console.error('--test-name-pattern needs a test file, for example:\n  node scripts/run-gallery-tests.mjs --test-name-pattern="name" apps/kiso-gallery/tests/search-browser.test.mjs');
  process.exit(2);
}
if (!files.length) files.push(...globSync('apps/kiso-gallery/tests/*.test.mjs', { cwd: root }).sort());

const shard = process.env.KISO_TEST_SHARD;
if (shard) {
  const parts = shard.split('/');
  const [index, total] = parts.map(Number);
  if (parts.length !== 2 || !Number.isInteger(index) || !Number.isInteger(total) || !(index >= 1 && index <= total)) {
    throw new Error(`Invalid KISO_TEST_SHARD=${shard}, expected i/n with 1 <= i <= n`);
  }
}
if (!files.length) { console.log('No gallery tests to run.'); process.exit(0); }

if (!existsSync(resolve(root, 'apps/kiso-gallery/dist/index.html'))) {
  console.error('Built gallery missing. Run `npm run build:gallery` first.');
  process.exit(2);
}

const hasCornerMarks = files.some(f => f.includes('corner-marks'));
const concurrency = Math.max(1, Number(process.env.KISO_TEST_CONCURRENCY) || 12);
const browsers = Math.min(8, Math.max(1, Math.min(concurrency, Math.max(2, files.length))));

await lockBrowser();
const started = Date.now();
const res = await runTestSuites({
  files,
  kind: 'gallery',
  browsers,
  scale2Browsers: hasCornerMarks ? Math.min(4, concurrency) : 0,
  scale16Browsers: hasCornerMarks ? 1 : 0,
  concurrency,
  namePatterns: patterns,
});

for (const t of res.testDurations) {
  if (t.ok) console.log(`✔ [${t.file}] ${t.name} (${t.ms.toFixed(0)}ms)`);
}
for (const s of res.skippedTests) {
  console.log(`﹣ [${s.file}] ${s.name} # SKIP`);
}
console.log(`\nGallery tests: ${res.passed} passed, ${res.failed} failed, ${res.skipped} skipped in ${((Date.now() - started) / 1000).toFixed(1)}s`);
await new Promise(resolve => process.stdout.write('', resolve));
await new Promise(resolve => process.stderr.write('', resolve));
process.exit(res.failed > 0 ? 1 : 0);
