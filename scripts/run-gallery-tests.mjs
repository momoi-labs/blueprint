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
  const [index, total] = shard.split('/').map(Number);
  if (!(index >= 1 && index <= total)) throw new Error(`Invalid KISO_TEST_SHARD=${shard}, expected i/n with 1 <= i <= n`);
  const sharded = files.filter((_, position) => position % total === index - 1);
  files.splice(0, files.length, ...sharded);
}
if (!files.length) { console.log('No gallery tests to run.'); process.exit(0); }

if (!existsSync(resolve(root, 'apps/kiso-gallery/dist/index.html'))) {
  console.error('Built gallery missing. Run `npm run build:gallery` first.');
  process.exit(2);
}

const concurrency = Math.max(1, Number(process.env.KISO_TEST_CONCURRENCY) || 12);
const browsers = Math.min(8, Math.max(2, files.length));

await lockBrowser();
const started = Date.now();
const res = await runTestSuites({
  files,
  kind: 'gallery',
  browsers,
  scale2Browsers: files.some(f => f.includes('corner-marks')) ? 4 : 1,
  scale16Browsers: files.some(f => f.includes('corner-marks')) ? 1 : 0,
  concurrency,
  namePatterns: patterns,
});

console.log(`\nGallery tests: ${res.passed} passed, ${res.failed} failed, ${res.skipped} skipped in ${((Date.now() - started) / 1000).toFixed(1)}s`);
process.exit(res.failed > 0 ? 1 : 0);
