import { basename, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { performance } from 'node:perf_hooks';
import { installFastHooks } from './fast-hooks.mjs';
import { createSharedRuntime, repoRoot } from './test-runtime.mjs';

const VALID_ENGINES = new Set(['chromium', 'firefox', 'webkit']);
let suiteSeq = 0;

const DIRECT_SCRIPTS = new Set([
  'check-filter-input-browser.mjs',
  'check-lifecycle-browser.mjs',
  'check-tabs-sections-browser.mjs',
  'check-touch-browser.mjs',
]);

const SERIAL_FILES = new Set([
  'check-chart-range-browser.mjs',
  'check-phone-components-browser.mjs',
  'check-time-range-live-browser.mjs',
  'appearance-share.test.mjs',
]);

const CLIPBOARD_FILES = new Set([
  'appearance-share.test.mjs',
  'diagram-browser.test.mjs',
  'site-browser.test.mjs',
  'check-code-block-browser.mjs',
]);

const PRIORITY = new Map([
  ['corner-marks-browser.test.mjs', 100],
  ['appearance-browser.test.mjs', 95],
  ['generator-browser.test.mjs', 90],
  ['check-appearance-frames-browser.mjs', 85],
  ['check-panel-shadows-browser.mjs', 80],
  ['layout-browser.test.mjs', 75],
  ['combinations-browser.test.mjs', 70],
  ['check-chip-input-browser.mjs', 65],
  ['check-guided-inputs-browser.mjs', 60],
  ['check-metric-labels-browser.mjs', 55],
  ['check-inline-fields-browser.mjs', 50],
  ['check-dialog-spacing-browser.mjs', 45],
]);

export function sanitizeBrowserEnv() {
  if (process.env.BROWSER && !VALID_ENGINES.has(process.env.BROWSER)) {
    delete process.env.BROWSER;
  }
}

export async function runTestSuites({
  files,
  kind = 'all',
  browsers = 8,
  scale2Browsers = 2,
  scale16Browsers = 1,
  concurrency = 24,
  namePatterns = [],
  quiet = false,
  runtime: externalRuntime = null,
  createRuntime = createSharedRuntime,
}) {
  const nameRegexes = namePatterns.map(p => new RegExp(p));
  sanitizeBrowserEnv();
  installFastHooks();

  const tStart = performance.now();
  const ownsRuntime = !externalRuntime;
  const runtime = externalRuntime || await createRuntime({
    kind,
    browsers,
    scale2Browsers,
    scale16Browsers,
  });
  const hasPrevRuntime = Object.prototype.hasOwnProperty.call(globalThis, '__KISO_RUNTIME__');
  const prevRuntime = globalThis.__KISO_RUNTIME__;
  globalThis.__KISO_RUNTIME__ = runtime;
  const tRuntimeReady = performance.now();

  let tLoaded = tRuntimeReady;
  let tBefores = tRuntimeReady;
  let tTestsDone = tRuntimeReady;
  const suites = [];
  const failures = [];
  const testDurations = [];
  const skippedTests = [];
  let directPassed = 0;
  let directFailed = 0;
  let runError = null;
  let hasRunError = false;

  try {
    const directFiles = [];
    const suiteFiles = [];
    for (const file of files) {
      const abs = resolve(repoRoot, file);
      if (DIRECT_SCRIPTS.has(basename(abs))) directFiles.push(abs);
      else suiteFiles.push(abs);
    }

    for (const abs of suiteFiles) {
      const base = basename(abs);
      const suiteId = ++suiteSeq;
      const collector = {
        id: suiteId,
        file: abs,
        name: base,
        priority: PRIORITY.get(base) || 10,
        serial: SERIAL_FILES.has(base),
        befores: [],
        afters: [],
        beforeEaches: [],
        afterEaches: [],
        tests: [],
        passed: 0,
        failed: 0,
        skipped: 0,
        durationMs: 0,
        remaining: 0,
        afterDone: false,
      };
      globalThis.__KISO_COLLECTOR__ = collector;
      try {
        await import(`${pathToFileURL(abs).href}?run=${suiteId}`);
      } finally {
        globalThis.__KISO_COLLECTOR__ = null;
      }
      if (collector.beforeEaches.length || collector.afterEaches.length) {
        collector.serial = true;
      }
      if (nameRegexes.length) {
        collector.tests = collector.tests.filter(t => nameRegexes.some(r => r.test(t.name)));
      }
      suites.push(collector);
    }
    tLoaded = performance.now();

    let clipboardChain = Promise.resolve();
    const withClipboardLock = async (useLock, fn) => {
      if (!useLock) return fn();
      const prev = clipboardChain;
      let release;
      clipboardChain = new Promise(resolve => { release = resolve; });
      await prev;
      try {
        return await fn();
      } finally {
        release();
      }
    };

    await Promise.all(suites.map(async suite => {
      if (!suite.tests.length) return;
      const b0 = performance.now();
      try {
        for (const fn of suite.befores) await fn();
      } catch (err) {
        suite.beforeError = err;
      }
      suite.durationMs += performance.now() - b0;
    }));
    tBefores = performance.now();

    const queue = [];

    for (const abs of directFiles) {
      const base = basename(abs);
      const directId = ++suiteSeq;
      queue.push({
        priority: PRIORITY.get(base) || 30,
        run: async () => {
          const t0 = performance.now();
          try {
            await import(`${pathToFileURL(abs).href}?run=${directId}`);
            const dt = performance.now() - t0;
            testDurations.push({ file: base, name: base, ms: dt, ok: true });
            return { file: base, passed: 1, failed: 0, skipped: 0, ms: dt };
          } catch (err) {
            const dt = performance.now() - t0;
            failures.push({ file: base, name: base, error: err });
            testDurations.push({ file: base, name: base, ms: dt, ok: false });
            return { file: base, passed: 0, failed: 1, skipped: 0, ms: dt };
          }
        },
      });
    }

    async function finishSuite(suite) {
      if (suite.afterDone) return;
      suite.afterDone = true;
      const a0 = performance.now();
      for (const fn of suite.afters) {
        try { await fn(); } catch (err) { failures.push({ file: suite.name, name: 'after()', error: err }); suite.failed++; }
      }
      suite.durationMs += performance.now() - a0;
    }

    for (const suite of suites) {
      if (suite.beforeError) {
        for (const t of suite.tests) {
          suite.failed++;
          failures.push({ file: suite.name, name: t.name, error: suite.beforeError });
        }
        await finishSuite(suite);
        continue;
      }
      if (!suite.tests.length) {
        continue;
      }

      const needsClipboard = CLIPBOARD_FILES.has(suite.name);
      if (suite.serial) {
        queue.push({
          priority: suite.priority,
          run: async () => {
            for (const t of suite.tests) {
              if (t.opts?.skip) {
                suite.skipped++;
                skippedTests.push({ file: suite.name, name: t.name });
                continue;
              }
              const t0 = performance.now();
              try {
                await withClipboardLock(needsClipboard, async () => {
                  for (const fn of suite.beforeEaches) await fn();
                  await t.fn();
                  for (const fn of suite.afterEaches) await fn();
                });
                const dt = performance.now() - t0;
                suite.passed++;
                suite.durationMs += dt;
                testDurations.push({ file: suite.name, name: t.name, ms: dt, ok: true });
              } catch (err) {
                const dt = performance.now() - t0;
                suite.failed++;
                suite.durationMs += dt;
                failures.push({ file: suite.name, name: t.name, error: err });
                testDurations.push({ file: suite.name, name: t.name, ms: dt, ok: false });
              }
            }
            await finishSuite(suite);
          },
        });
      } else {
        suite.remaining = suite.tests.length;
        for (const t of suite.tests) {
          queue.push({
            priority: suite.priority,
            run: async () => {
              if (t.opts?.skip) {
                suite.skipped++;
                skippedTests.push({ file: suite.name, name: t.name });
              } else {
                const t0 = performance.now();
                try {
                  await withClipboardLock(needsClipboard, () => t.fn());
                  const dt = performance.now() - t0;
                  suite.passed++;
                  suite.durationMs += dt;
                  testDurations.push({ file: suite.name, name: t.name, ms: dt, ok: true });
                } catch (err) {
                  const dt = performance.now() - t0;
                  suite.failed++;
                  suite.durationMs += dt;
                  failures.push({ file: suite.name, name: t.name, error: err });
                  testDurations.push({ file: suite.name, name: t.name, ms: dt, ok: false });
                }
              }
              suite.remaining--;
              if (suite.remaining === 0) await finishSuite(suite);
            },
          });
        }
      }
    }

    queue.sort((a, b) => b.priority - a.priority);
    let cursor = 0;

    const workers = Array.from({ length: Math.min(concurrency, queue.length) }, async () => {
      while (cursor < queue.length) {
        const item = queue[cursor++];
        const res = await item.run();
        if (res) {
          directPassed += res.passed;
          directFailed += res.failed;
        }
      }
    });
    await Promise.all(workers);
    tTestsDone = performance.now();
  } catch (err) {
    runError = err;
    hasRunError = true;
  } finally {
    let closeError = null;
    let hasCloseError = false;
    try {
      if (ownsRuntime) {
        await runtime.close();
      }
    } catch (err) {
      closeError = err;
      hasCloseError = true;
    } finally {
      if (hasPrevRuntime) globalThis.__KISO_RUNTIME__ = prevRuntime;
      else delete globalThis.__KISO_RUNTIME__;
    }
    if (hasRunError) throw runError;
    if (hasCloseError) {
      if (!quiet && failures.length) {
        for (const f of failures) {
          console.error(`FAIL [${f.file}] ${f.name}\n  ${f.error?.stack || f.error}`);
        }
      }
      throw closeError;
    }
  }

  const tEnd = performance.now();

  let passed = directPassed;
  let failed = directFailed;
  let skipped = 0;
  for (const s of suites) {
    passed += s.passed;
    failed += s.failed;
    skipped += s.skipped;
  }

  if (!quiet && failures.length) {
    for (const f of failures) {
      console.error(`FAIL [${f.file}] ${f.name}\n  ${f.error?.stack || f.error}`);
    }
  }

  return {
    passed,
    failed,
    skipped,
    total: passed + failed + skipped,
    failures,
    testDurations,
    skippedTests,
    phases: {
      runtimeReady_ms: +(tRuntimeReady - tStart).toFixed(1),
      loadModules_ms: +(tLoaded - tRuntimeReady).toFixed(1),
      befores_ms: +(tBefores - tLoaded).toFixed(1),
      tests_ms: +(tTestsDone - tBefores).toFixed(1),
      cleanup_ms: +(tEnd - tTestsDone).toFixed(1),
      total_ms: +(tEnd - tStart).toFixed(1),
    },
  };
}
