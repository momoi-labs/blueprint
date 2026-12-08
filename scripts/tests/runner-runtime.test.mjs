import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, test } from 'node:test';
import { fileURLToPath, pathToFileURL } from 'node:url';
import {
  computeFixturesInputHash,
  computeFixturesOutputHash,
  fixturesAreFresh,
} from '../build-fixtures.mjs';
import { runTestSuites } from '../lib/suite-runner.mjs';
import { createSharedRuntime } from '../lib/test-runtime.mjs';
import pwShim from '../lib/playwright-shim.mjs';
import { validatePreparedArtifacts } from '../run-all-tests.mjs';

const repoRoot = fileURLToPath(new URL('../../', import.meta.url));
const tempDir = mkdtempSync(join(tmpdir(), 'kiso-runner-runtime-'));

after(() => {
  rmSync(tempDir, { recursive: true, force: true });
});

function createMockBrowser(engine, options = {}) {
  const closed = { value: false };
  const listeners = new Map();
  const browser = {
    engine,
    options,
    closed,
    contexts: () => [],
    isConnected: () => !closed.value,
    version: () => `${engine}-mock`,
    once(event, fn) {
      listeners.set(event, fn);
    },
    async newContext() {
      return {
        once() {},
        async newPage() { return { setDefaultTimeout() {}, context: () => ({ once() {} }) }; },
        async close() {},
      };
    },
    async newPage() {
      const ctx = await this.newContext();
      return { setDefaultTimeout() {}, context: () => ctx };
    },
    async close() {
      closed.value = true;
      listeners.get('disconnected')?.();
    },
  };
  return browser;
}

function createMockRuntime(poolEngine, scales = [1, 2]) {
  const directLaunches = [];
  const directTracked = new Set();
  const poolBrowsers = new Map(scales.map(scale => [scale, createMockBrowser(poolEngine, { pooledScale: scale })]));

  const makeType = engine => ({
    async launch(options) {
      const b = createMockBrowser(engine, options);
      directLaunches.push({ engine, options, browser: b });
      return b;
    },
    executablePath: () => `/mock/${engine}`,
  });

  const runtime = {
    engine: poolEngine,
    playwright: {
      chromium: makeType('chromium'),
      firefox: makeType('firefox'),
      webkit: makeType('webkit'),
      devices: {},
    },
    hasPool: scale => poolBrowsers.has(scale),
    getBrowser: scale => poolBrowsers.get(scale) ?? poolBrowsers.get(1),
    trackDirectBrowser: browser => {
      directTracked.add(browser);
      browser.once('disconnected', () => directTracked.delete(browser));
      return browser;
    },
    directLaunches,
    directTracked,
    closed: false,
    async close() {
      runtime.closed = true;
      for (const b of [...directTracked]) await b.close();
      directTracked.clear();
    },
  };
  return runtime;
}

test('playwright-shim honors non-default launch options and incompatible scales directly', async () => {
  const prev = globalThis.__KISO_RUNTIME__;
  const runtime = createMockRuntime('chromium', [1, 2]);
  globalThis.__KISO_RUNTIME__ = runtime;
  try {
    const pooledDefault = await pwShim.chromium.launch();
    assert.equal(pooledDefault.version(), 'chromium-mock');
    assert.equal(runtime.directLaunches.length, 0);
    await pooledDefault.close();

    const pooledScale2 = await pwShim.chromium.launch({ args: ['--force-device-scale-factor=2'] });
    assert.equal(pooledScale2.version(), 'chromium-mock');
    assert.equal(runtime.directLaunches.length, 0);
    await pooledScale2.close();

    const visibleScrollbars = await pwShim.chromium.launch({ ignoreDefaultArgs: ['--hide-scrollbars'] });
    assert.equal(runtime.directLaunches.length, 1);
    assert.deepEqual(runtime.directLaunches[0].options, { ignoreDefaultArgs: ['--hide-scrollbars'] });
    assert.equal(runtime.directTracked.size, 1);
    await visibleScrollbars.close();
    assert.equal(runtime.directLaunches[0].browser.closed.value, true);
    assert.equal(runtime.directTracked.size, 0);

    const scale3 = await pwShim.chromium.launch({ args: ['--force-device-scale-factor=3'] });
    assert.equal(runtime.directLaunches.length, 2);
    assert.deepEqual(runtime.directLaunches[1].options, { args: ['--force-device-scale-factor=3'] });
    await scale3.close();
    assert.equal(runtime.directLaunches[1].browser.closed.value, true);
  } finally {
    globalThis.__KISO_RUNTIME__ = prev;
  }
});

test('playwright-shim preserves requested engine when pool engine differs', async () => {
  const prev = globalThis.__KISO_RUNTIME__;
  const runtime = createMockRuntime('firefox', [1]);
  globalThis.__KISO_RUNTIME__ = runtime;
  try {
    const ff = await pwShim.firefox.launch();
    assert.equal(ff.version(), 'firefox-mock');
    assert.equal(runtime.directLaunches.length, 0);
    await ff.close();

    const chrome = await pwShim.chromium.launch();
    assert.equal(runtime.directLaunches.length, 1);
    assert.equal(runtime.directLaunches[0].engine, 'chromium');
    assert.equal(chrome.version(), 'chromium-mock');
    await chrome.close();
    assert.equal(runtime.directLaunches[0].browser.closed.value, true);

    const wk = await pwShim.webkit.launch();
    assert.equal(runtime.directLaunches.length, 2);
    assert.equal(runtime.directLaunches[1].engine, 'webkit');
    assert.equal(wk.version(), 'webkit-mock');
    await wk.close();
    assert.equal(runtime.directLaunches[1].browser.closed.value, true);
  } finally {
    globalThis.__KISO_RUNTIME__ = prev;
  }
});

test('suite-runner validates namePatterns before startup and closes owned runtime on import failure', async () => {
  const validFile = join(tempDir, 'valid.test.mjs');
  const failingImportFile = join(tempDir, 'bad-import.test.mjs');
  writeFileSync(validFile, `import { test } from 'node:test'; test('ok', () => {});`);
  writeFileSync(failingImportFile, `throw new Error('boom during module import');`);

  let created = 0;
  let closed = 0;
  const factory = async () => {
    created++;
    return {
      close: async () => { closed++; },
    };
  };

  await assert.rejects(
    () => runTestSuites({
      files: [validFile],
      namePatterns: ['['],
      quiet: true,
      createRuntime: factory,
    }),
    SyntaxError,
  );
  assert.equal(created, 0, 'invalid regex must fail before runtime startup');
  assert.equal(closed, 0);
  assert.equal(globalThis.__KISO_RUNTIME__ ?? null, null);

  await assert.rejects(
    () => runTestSuites({
      files: [failingImportFile],
      quiet: true,
      createRuntime: factory,
    }),
    /boom during module import/,
  );
  assert.equal(created, 1);
  assert.equal(closed, 1, 'owned runtime must close in finally on import failure');
  assert.equal(globalThis.__KISO_RUNTIME__ ?? null, null);

  const cliBadPattern = spawnSync(
    process.execPath,
    ['scripts/run-gallery-tests.mjs', '--test-name-pattern=[', validFile],
    { cwd: repoRoot, encoding: 'utf8' },
  );
  assert.notEqual(cliBadPattern.status, 0);
  assert.match(cliBadPattern.stderr, /Invalid regular expression/);
});

test('fixturesAreFresh detects source edits and stale dist outputs', () => {
  const fakeRoot = join(tempDir, 'fake-repo');
  mkdirSync(join(fakeRoot, 'scripts/fixtures/dist/scripts/fixtures'), { recursive: true });
  mkdirSync(join(fakeRoot, 'packages/kiso-react/dist'), { recursive: true });
  mkdirSync(join(fakeRoot, 'packages/kiso/kiso'), { recursive: true });
  mkdirSync(join(fakeRoot, 'kiso'), { recursive: true });
  mkdirSync(join(fakeRoot, 'tokens/build'), { recursive: true });

  writeFileSync(join(fakeRoot, 'scripts/build-fixtures.mjs'), 'export const v = 1;\n');
  writeFileSync(join(fakeRoot, 'package.json'), '{"name":"fake"}\n');
  writeFileSync(join(fakeRoot, 'package-lock.json'), '{"lockfileVersion":3}\n');
  writeFileSync(join(fakeRoot, 'kiso/ui.css'), '.a{}\n');
  writeFileSync(join(fakeRoot, 'tokens/build/tokens.css'), ':root{}\n');
  writeFileSync(join(fakeRoot, 'packages/kiso/package.json'), '{"name":"kiso"}\n');
  writeFileSync(join(fakeRoot, 'packages/kiso/kiso/ui.css'), '.a{}\n');
  writeFileSync(join(fakeRoot, 'packages/kiso-react/package.json'), '{"name":"kiso-react"}\n');
  writeFileSync(join(fakeRoot, 'packages/kiso-react/dist/index.js'), 'export const x = 1;\n');
  writeFileSync(join(fakeRoot, 'scripts/fixtures/sample.html'), '<html><body>v1</body></html>\n');
  writeFileSync(join(fakeRoot, 'scripts/fixtures/dist/scripts/fixtures/sample.html'), '<html><body>v1</body></html>\n');

  assert.equal(fixturesAreFresh(fakeRoot), false, 'missing fingerprint is stale');

  const fpPath = join(fakeRoot, 'scripts/fixtures/dist/.fingerprint.json');
  writeFileSync(fpPath, JSON.stringify({
    inputs: computeFixturesInputHash(fakeRoot),
    outputs: computeFixturesOutputHash(fakeRoot),
  }));
  assert.equal(fixturesAreFresh(fakeRoot), true, 'matching inputs and outputs are fresh');

  writeFileSync(join(fakeRoot, 'packages/kiso-react/dist/index.js'), 'export const x = 2;\n');
  assert.equal(fixturesAreFresh(fakeRoot), false, 'rebuilt package dist invalidates fixtures');

  writeFileSync(fpPath, JSON.stringify({
    inputs: computeFixturesInputHash(fakeRoot),
    outputs: computeFixturesOutputHash(fakeRoot),
  }));
  assert.equal(fixturesAreFresh(fakeRoot), true);

  writeFileSync(join(fakeRoot, 'scripts/fixtures/dist/scripts/fixtures/sample.html'), '<html><body>STALE</body></html>\n');
  assert.equal(fixturesAreFresh(fakeRoot), false, 'tampered dist file invalidates fixtures');
});

test('run-all-tests includes both kiso-react and scripts/tests aligned with check:react', () => {
  const pkg = JSON.parse(readFileSync(join(repoRoot, 'package.json'), 'utf8'));
  const runAll = readFileSync(join(repoRoot, 'scripts/run-all-tests.mjs'), 'utf8');
  assert.match(pkg.scripts['check:react'], /packages\/kiso-react\/tests\/\*\.test\.mjs/);
  assert.match(pkg.scripts['check:react'], /scripts\/tests\/\*\.test\.mjs/);
  assert.match(runAll, /packages\/kiso-react\/tests\/\*\.test\.mjs/);
  assert.match(runAll, /scripts\/tests\/\*\.test\.mjs/);
});

test('createSharedRuntime settles startup launches and closes HTTP server and browsers even if cleanup throws', async () => {
  const mockPwPath = join(tempDir, 'mock-pw-startup-fault.mjs');
  writeFileSync(mockPwPath, `
    export const state = { launched: [], closed: [] };
    let seq = 0;
    export const chromium = {
      async launch() {
        const id = ++seq;
        if (id === 1) {
          state.launched.push(id);
          return {
            id,
            contexts: () => [],
            close() {
              state.closed.push(id);
              throw new Error('sync close failure on browser 1');
            },
          };
        }
        if (id === 2) {
          await new Promise(r => setTimeout(r, 15));
          throw new Error('launch-2 startup fault');
        }
        await new Promise(r => setTimeout(r, 70));
        state.launched.push(id);
        return {
          id,
          contexts: () => [],
          async close() {
            state.closed.push(id);
          },
        };
      },
    };
    export default { chromium };
  `);

  const serversBefore = new Set(process._getActiveHandles().filter(h => h?.constructor?.name === 'Server' && h.listening));
  const prevMod = process.env.PLAYWRIGHT_MODULE;
  process.env.PLAYWRIGHT_MODULE = pathToFileURL(mockPwPath).href;
  try {
    await assert.rejects(
      () => createSharedRuntime({ kind: 'fixtures', browsers: 3, scale2Browsers: 0, scale16Browsers: 0 }),
      /launch-2 startup fault/,
    );
  } finally {
    if (prevMod === undefined) delete process.env.PLAYWRIGHT_MODULE;
    else process.env.PLAYWRIGHT_MODULE = prevMod;
  }

  await new Promise(r => setTimeout(r, 100));
  const mockPw = await import(pathToFileURL(mockPwPath).href);
  assert.deepEqual(mockPw.state.launched, [1, 3]);
  assert.deepEqual(mockPw.state.closed.sort((a, b) => a - b), [1, 3]);
  const leakedServers = process._getActiveHandles().filter(
    h => h?.constructor?.name === 'Server' && h.listening && !serversBefore.has(h),
  );
  assert.equal(leakedServers.length, 0, 'HTTP server must be closed after failed startup');

  const mockPwClosePath = join(tempDir, 'mock-pw-close-fault.mjs');
  writeFileSync(mockPwClosePath, `
    export const closed = [];
    let seq = 0;
    export const chromium = {
      async launch() {
        const id = ++seq;
        return {
          id,
          contexts: () => [],
          async close() {
            closed.push(id);
            if (id === 1) throw new Error('browser-1 close fault');
          },
        };
      },
    };
    export default { chromium };
  `);

  let serverClosed = false;
  process.env.PLAYWRIGHT_MODULE = pathToFileURL(mockPwClosePath).href;
  try {
    const rt = await createSharedRuntime({
      kind: 'fixtures',
      browsers: 2,
      scale2Browsers: 0,
      scale16Browsers: 0,
      startServer: async () => ({
        fixturesUrl: 'http://127.0.0.1:0',
        galleryUrl: null,
        fixturesPort: 0,
        galleryPort: null,
        async close() { serverClosed = true; },
      }),
    });
    await assert.rejects(() => rt.close(), /browser-1 close fault/);
  } finally {
    if (prevMod === undefined) delete process.env.PLAYWRIGHT_MODULE;
    else process.env.PLAYWRIGHT_MODULE = prevMod;
  }
  const mockClosePw = await import(pathToFileURL(mockPwClosePath).href);
  assert.deepEqual(mockClosePw.closed.sort((a, b) => a - b), [1, 2]);
  assert.equal(serverClosed, true, 'server must still close when a browser close throws');
});

test('suite-runner restores previous global runtime when close throws and preserves primary failure', async () => {
  const okFile = join(tempDir, 'f8-ok.test.mjs');
  const badImportFile = join(tempDir, 'f8-bad-import.test.mjs');
  writeFileSync(okFile, `import { test } from 'node:test'; test('ok', () => {});`);
  writeFileSync(badImportFile, `throw new Error('primary import failure');`);

  const hadPrev = Object.prototype.hasOwnProperty.call(globalThis, '__KISO_RUNTIME__');
  const originalGlobal = globalThis.__KISO_RUNTIME__;
  const sentinel = { id: 'sentinel-prev-runtime' };

  try {
    globalThis.__KISO_RUNTIME__ = sentinel;
    await assert.rejects(
      () => runTestSuites({
        files: [okFile],
        quiet: true,
        createRuntime: async () => ({
          id: 'closing-session',
          async close() { throw new Error('shutdown close failure'); },
        }),
      }),
      /shutdown close failure/,
    );
    assert.equal(globalThis.__KISO_RUNTIME__, sentinel);

    delete globalThis.__KISO_RUNTIME__;
    await assert.rejects(
      () => runTestSuites({
        files: [okFile],
        quiet: true,
        createRuntime: async () => ({
          id: 'closing-session-absent',
          async close() { throw new Error('shutdown close failure 2'); },
        }),
      }),
      /shutdown close failure 2/,
    );
    assert.equal(Object.prototype.hasOwnProperty.call(globalThis, '__KISO_RUNTIME__'), false);

    globalThis.__KISO_RUNTIME__ = sentinel;
    await assert.rejects(
      () => runTestSuites({
        files: [badImportFile],
        quiet: true,
        createRuntime: async () => ({
          id: 'closing-session-primary',
          async close() { throw new Error('secondary close failure'); },
        }),
      }),
      /primary import failure/,
    );
    assert.equal(globalThis.__KISO_RUNTIME__, sentinel);
  } finally {
    if (hadPrev) globalThis.__KISO_RUNTIME__ = originalGlobal;
    else delete globalThis.__KISO_RUNTIME__;
  }
});

test('suite-runner retains recorded test failures when cleanup fails', async t => {
  const file = join(tempDir, 'f8-bad-test.test.mjs');
  writeFileSync(file, `import { test } from 'node:test'; test('failed assertion', () => { throw new Error('primary test failure'); });`);
  const closeError = new Error('secondary browser close failure');
  const diagnostics = t.mock.method(console, 'error', () => {});
  const result = await runTestSuites({
    files: [file],
    quiet: true,
    createRuntime: async () => ({
      async close() { throw closeError; },
    }),
  });

  assert.equal(result.failed, 1);
  assert.equal(result.failures[0].name, 'failed assertion');
  assert.equal(result.failures[0].error.message, 'primary test failure');
  assert.equal(result.testDurations[0].ok, false);
  assert.equal(diagnostics.mock.calls[0].arguments[1], closeError);
});

test('run-all-tests rejects missing, unverifiable, and stale prepared fixtures under the browser lock', () => {
  const fakeRoot = join(tempDir, 'fake-run-all-repo');
  mkdirSync(join(fakeRoot, 'packages/kiso-react/dist'), { recursive: true });
  mkdirSync(join(fakeRoot, 'packages/kiso/kiso'), { recursive: true });
  mkdirSync(join(fakeRoot, 'kiso'), { recursive: true });
  mkdirSync(join(fakeRoot, 'tokens/build'), { recursive: true });
  mkdirSync(join(fakeRoot, 'scripts/fixtures'), { recursive: true });
  mkdirSync(join(fakeRoot, 'apps/kiso-gallery/dist'), { recursive: true });

  writeFileSync(join(fakeRoot, 'scripts/build-fixtures.mjs'), 'export const v = 1;\n');
  writeFileSync(join(fakeRoot, 'package.json'), '{"name":"fake"}\n');
  writeFileSync(join(fakeRoot, 'package-lock.json'), '{"lockfileVersion":3}\n');
  writeFileSync(join(fakeRoot, 'kiso/ui.css'), '.a{}\n');
  writeFileSync(join(fakeRoot, 'tokens/build/tokens.css'), ':root{}\n');
  writeFileSync(join(fakeRoot, 'packages/kiso/package.json'), '{"name":"kiso"}\n');
  writeFileSync(join(fakeRoot, 'packages/kiso/kiso/ui.css'), '.a{}\n');
  writeFileSync(join(fakeRoot, 'packages/kiso-react/package.json'), '{"name":"kiso-react"}\n');
  writeFileSync(join(fakeRoot, 'packages/kiso-react/dist/index.js'), 'export const x = 1;\n');
  writeFileSync(join(fakeRoot, 'scripts/fixtures/sample.html'), '<html><body>v1</body></html>\n');
  writeFileSync(join(fakeRoot, 'apps/kiso-gallery/dist/index.html'), '<!doctype html>\n');

  assert.match(validatePreparedArtifacts(fakeRoot) ?? '', /npm run build:fixtures/);

  mkdirSync(join(fakeRoot, 'scripts/fixtures/dist/scripts/fixtures'), { recursive: true });
  writeFileSync(join(fakeRoot, 'scripts/fixtures/dist/scripts/fixtures/sample.html'), '<html><body>v1</body></html>\n');
  assert.match(validatePreparedArtifacts(fakeRoot) ?? '', /Stale or unverifiable.*npm run build:fixtures/);

  const fpPath = join(fakeRoot, 'scripts/fixtures/dist/.fingerprint.json');
  const writeFp = () => writeFileSync(fpPath, JSON.stringify({
    inputs: computeFixturesInputHash(fakeRoot),
    outputs: computeFixturesOutputHash(fakeRoot),
  }));
  writeFp();
  assert.equal(validatePreparedArtifacts(fakeRoot), null);

  writeFileSync(join(fakeRoot, 'scripts/fixtures/sample.html'), '<html><body>v2</body></html>\n');
  assert.match(validatePreparedArtifacts(fakeRoot) ?? '', /Stale or unverifiable.*npm run build:fixtures/);

  writeFp();
  assert.equal(validatePreparedArtifacts(fakeRoot), null);

  writeFileSync(join(fakeRoot, 'scripts/fixtures/dist/scripts/fixtures/sample.html'), '<html><body>tampered</body></html>\n');
  assert.match(validatePreparedArtifacts(fakeRoot) ?? '', /Stale or unverifiable.*npm run build:fixtures/);

  writeFp();
  rmSync(join(fakeRoot, 'apps/kiso-gallery/dist/index.html'));
  assert.match(validatePreparedArtifacts(fakeRoot) ?? '', /npm run build:gallery/);

  const runAllSource = readFileSync(join(repoRoot, 'scripts/run-all-tests.mjs'), 'utf8');
  const lockIndex = runAllSource.indexOf('await lockBrowser();');
  const validateIndex = runAllSource.indexOf('validatePreparedArtifacts(root)');
  const suitesIndex = runAllSource.indexOf('runTestSuites(');
  assert.ok(lockIndex > 0 && validateIndex > lockIndex && suitesIndex > validateIndex);
  assert.equal(runAllSource.includes('buildFixtures('), false);
});
