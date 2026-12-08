import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, test } from 'node:test';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { runTestSuites } from '../lib/suite-runner.mjs';

const repoRoot = fileURLToPath(new URL('../../', import.meta.url));
const shardImportUrl = pathToFileURL(join(repoRoot, 'apps/kiso-gallery/tests/shard.mjs')).href;
const tempDir = mkdtempSync(join(tmpdir(), 'kiso-gallery-sharding-'));

const fileA = join(tempDir, 'alpha.test.mjs');
const fileB = join(tempDir, 'beta.test.mjs');
const filePlain = join(tempDir, 'plain.test.mjs');
const fileFailing = join(tempDir, 'failing.test.mjs');

writeFileSync(fileA, `
import { test } from ${JSON.stringify(shardImportUrl)};
test('alpha-0', () => {});
test('alpha-1', () => {});
test('alpha-2', () => {});
`);

writeFileSync(fileB, `
import { test } from ${JSON.stringify(shardImportUrl)};
test('beta-0', () => {});
test('beta-1', () => {});
test('beta-2', () => {});
test('beta-3', () => {});
`);

writeFileSync(filePlain, `
import { test } from 'node:test';
test('plain-0', () => {});
test('plain-1', () => {});
`);

writeFileSync(fileFailing, `
import assert from 'node:assert/strict';
import { test } from ${JSON.stringify(shardImportUrl)};
test('target-0', () => {});
test('target-1-fails-on-shard-2', () => { assert.fail('seeded shard 2 failure'); });
test('target-2', () => {});
test('target-3', () => {});
`);

const mockRuntime = { close: async () => {} };

async function runWithShard(files, shard) {
  const previous = process.env.KISO_TEST_SHARD;
  if (shard === undefined) delete process.env.KISO_TEST_SHARD;
  else process.env.KISO_TEST_SHARD = shard;
  try {
    return await runTestSuites({
      files,
      concurrency: 2,
      quiet: true,
      runtime: mockRuntime,
    });
  } finally {
    if (previous === undefined) delete process.env.KISO_TEST_SHARD;
    else process.env.KISO_TEST_SHARD = previous;
  }
}

after(() => {
  rmSync(tempDir, { recursive: true, force: true });
});

test('gallery shard helper state is isolated per file and 4-shard union matches unsharded inventory', async () => {
  const files = [fileA, fileB, filePlain];
  const unsharded = await runWithShard(files, undefined);
  assert.equal(unsharded.failed, 0);
  assert.equal(unsharded.skipped, 0);
  const unshardedIds = new Set(unsharded.testDurations.map(t => `${t.file}::${t.name}`));
  assert.equal(unshardedIds.size, 9);

  const expectedByShard = {
    '1/4': ['alpha.test.mjs::alpha-0', 'beta.test.mjs::beta-0', 'plain.test.mjs::plain-0', 'plain.test.mjs::plain-1'],
    '2/4': ['alpha.test.mjs::alpha-1', 'beta.test.mjs::beta-1', 'plain.test.mjs::plain-0', 'plain.test.mjs::plain-1'],
    '3/4': ['alpha.test.mjs::alpha-2', 'beta.test.mjs::beta-2', 'plain.test.mjs::plain-0', 'plain.test.mjs::plain-1'],
    '4/4': ['beta.test.mjs::beta-3', 'plain.test.mjs::plain-0', 'plain.test.mjs::plain-1'],
  };

  const union = new Set();
  for (const [shard, expected] of Object.entries(expectedByShard)) {
    const res = await runWithShard(files, shard);
    assert.equal(res.failed, 0, shard);
    const actual = res.testDurations.map(t => `${t.file}::${t.name}`).sort();
    assert.deepEqual(actual, [...expected].sort(), shard);
    for (const id of actual) union.add(id);

    const skipped = res.skippedTests.map(s => `${s.file}::${s.name}`).sort();
    assert.deepEqual(skipped, [
      `alpha.test.mjs::tests of other shards than ${shard}`,
      `beta.test.mjs::tests of other shards than ${shard}`,
    ], shard);
  }

  assert.deepEqual([...union].sort(), [...unshardedIds].sort());
});

test('targeted sharded file executes and fails in its assigned shard', async () => {
  const shard2 = await runWithShard([fileFailing], '2/4');
  assert.equal(shard2.passed, 0);
  assert.equal(shard2.failed, 1);
  assert.equal(shard2.skipped, 1);
  assert.equal(shard2.failures[0].name, 'target-1-fails-on-shard-2');
  assert.deepEqual(shard2.skippedTests, [{ file: 'failing.test.mjs', name: 'tests of other shards than 2/4' }]);

  const shard1 = await runWithShard([fileFailing], '1/4');
  assert.equal(shard1.passed, 1);
  assert.equal(shard1.failed, 0);
  assert.equal(shard1.skipped, 1);
  assert.equal(shard1.testDurations[0].name, 'target-0');
});

test('run-gallery-tests rejects invalid KISO_TEST_SHARD values and pattern without file', () => {
  for (const bad of ['0/4', '5/4', 'abc', '1/0', '1/2/3', '1.5/4']) {
    const res = spawnSync(process.execPath, ['scripts/run-gallery-tests.mjs', fileA], {
      cwd: repoRoot,
      env: { ...process.env, KISO_TEST_SHARD: bad },
      encoding: 'utf8',
    });
    assert.notEqual(res.status, 0, `expected non-zero exit for KISO_TEST_SHARD=${bad}`);
    assert.match(res.stderr, /Invalid KISO_TEST_SHARD/, bad);
  }

  const missingFile = spawnSync(process.execPath, ['scripts/run-gallery-tests.mjs', '--test-name-pattern=alpha'], {
    cwd: repoRoot,
    encoding: 'utf8',
  });
  assert.equal(missingFile.status, 2);
});

test('namePatterns filter active cases within an assigned shard', async () => {
  const previous = process.env.KISO_TEST_SHARD;
  process.env.KISO_TEST_SHARD = '2/4';
  try {
    const res = await runTestSuites({
      files: [fileA, fileB],
      concurrency: 2,
      quiet: true,
      runtime: mockRuntime,
      namePatterns: ['^beta-1$'],
    });
    assert.equal(res.passed, 1);
    assert.equal(res.failed, 0);
    assert.equal(res.skipped, 0);
    assert.deepEqual(res.testDurations.map(t => `${t.file}::${t.name}`), ['beta.test.mjs::beta-1']);
  } finally {
    if (previous === undefined) delete process.env.KISO_TEST_SHARD;
    else process.env.KISO_TEST_SHARD = previous;
  }
});

test('clipboard-using suites serialize across files without overlapping', async () => {
  const clipA = join(tempDir, 'appearance-share.test.mjs');
  const clipB = join(tempDir, 'diagram-browser.test.mjs');
  writeFileSync(clipA, `
import { test } from 'node:test';
test('clip-a', async () => {
  globalThis.__CLIP_ACTIVE__ = (globalThis.__CLIP_ACTIVE__ || 0) + 1;
  globalThis.__CLIP_MAX__ = Math.max(globalThis.__CLIP_MAX__ || 0, globalThis.__CLIP_ACTIVE__);
  await new Promise(r => setTimeout(r, 40));
  globalThis.__CLIP_ACTIVE__--;
});
`);
  writeFileSync(clipB, `
import { test } from 'node:test';
test('clip-b', async () => {
  globalThis.__CLIP_ACTIVE__ = (globalThis.__CLIP_ACTIVE__ || 0) + 1;
  globalThis.__CLIP_MAX__ = Math.max(globalThis.__CLIP_MAX__ || 0, globalThis.__CLIP_ACTIVE__);
  await new Promise(r => setTimeout(r, 40));
  globalThis.__CLIP_ACTIVE__--;
});
`);
  globalThis.__CLIP_ACTIVE__ = 0;
  globalThis.__CLIP_MAX__ = 0;
  try {
    const res = await runTestSuites({
      files: [clipA, clipB],
      concurrency: 4,
      quiet: true,
      runtime: mockRuntime,
    });
    assert.equal(res.passed, 2);
    assert.equal(res.failed, 0);
    assert.equal(globalThis.__CLIP_MAX__, 1);
  } finally {
    delete globalThis.__CLIP_ACTIVE__;
    delete globalThis.__CLIP_MAX__;
  }
});
