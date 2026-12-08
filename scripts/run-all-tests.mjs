import { spawn } from 'node:child_process';
import { existsSync, globSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { performance } from 'node:perf_hooks';
import { fileURLToPath } from 'node:url';
import { fixturesAreFresh } from './build-fixtures.mjs';
import { lockBrowser } from './lock.mjs';
import { runTestSuites } from './lib/suite-runner.mjs';

const root = fileURLToPath(new URL('../', import.meta.url));

export function validatePreparedArtifacts(targetRoot = root) {
  if (!existsSync(resolve(targetRoot, 'scripts/fixtures/dist'))) {
    return 'Missing prebuilt browser fixtures. Run `npm run build:fixtures` first.';
  }
  if (!fixturesAreFresh(targetRoot)) {
    return 'Stale or unverifiable prebuilt browser fixtures. Run `npm run build:fixtures` (or `npm run build:packages && npm run build:fixtures` after package changes) first.';
  }
  if (!existsSync(resolve(targetRoot, 'apps/kiso-gallery/dist/index.html'))) {
    return 'Missing built gallery. Run `npm run build:gallery` first.';
  }
  return null;
}

function execCapture(cmd, args, cwd) {
  const t0 = performance.now();
  return new Promise(resolvePromise => {
    const child = spawn(cmd, args, { cwd, stdio: ['ignore', 'pipe', 'pipe'] });
    let stdout = '';
    let stderr = '';
    child.stdout.setEncoding('utf8');
    child.stderr.setEncoding('utf8');
    child.stdout.on('data', chunk => { stdout += chunk; });
    child.stderr.on('data', chunk => { stderr += chunk; });
    child.on('error', err => resolvePromise({ code: 1, stdout, stderr: `${stderr}\n${err.message}`, ms: performance.now() - t0 }));
    child.on('close', code => resolvePromise({ code: code ?? 1, stdout, stderr, ms: performance.now() - t0 }));
  });
}

async function runReactTests() {
  const packageFiles = globSync('packages/kiso-react/tests/*.test.mjs', { cwd: root }).sort();
  const scriptFiles = globSync('scripts/tests/*.test.mjs', { cwd: root }).sort();
  const files = [...packageFiles, ...scriptFiles];
  const res = await execCapture(process.execPath, ['--test', '--test-concurrency=12', '--test-reporter=tap', ...files], root);
  const pass = Number(res.stdout.match(/(?:#|ℹ) pass (\d+)/)?.[1] ?? 0);
  const fail = Number(res.stdout.match(/(?:#|ℹ) fail (\d+)/)?.[1] ?? 0);
  const skipped = Number(res.stdout.match(/(?:#|ℹ) skipped (\d+)/)?.[1] ?? 0);
  return {
    name: 'react',
    packageFiles: packageFiles.length,
    scriptFiles: scriptFiles.length,
    passed: pass,
    failed: fail || (res.code ? 1 : 0),
    skipped,
    ms: +res.ms.toFixed(1),
    code: res.code,
    stdout: res.stdout,
    stderr: res.stderr,
  };
}

async function runRustCrate(dir, label) {
  const res = await execCapture('cargo', ['test', '--quiet'], resolve(root, dir));
  let passed = 0;
  let failed = 0;
  let skipped = 0;
  for (const m of res.stdout.matchAll(/test result: \w+\. (\d+) passed; (\d+) failed; (\d+) ignored;/g)) {
    passed += Number(m[1]);
    failed += Number(m[2]);
    skipped += Number(m[3]);
  }
  return { name: label, passed, failed: failed || (res.code ? 1 : 0), skipped, ms: +res.ms.toFixed(1), code: res.code, stdout: res.stdout, stderr: res.stderr };
}

async function main() {
  const argv = process.argv.slice(2);
  const jsonOut = argv.includes('--json');
  const jsonFileArg = argv.find(a => a.startsWith('--json-out='));
  const jsonFilePath = jsonFileArg ? jsonFileArg.slice(11) : null;
  const topArg = argv.find(a => a.startsWith('--top='));
  const topN = topArg ? Number(topArg.slice(6)) : 0;

  const tWall0 = performance.now();
  await lockBrowser();
  const tLock = performance.now();

  const artifactError = validatePreparedArtifacts(root);
  if (artifactError) {
    console.error(artifactError);
    process.exit(2);
  }

  const browserFiles = globSync('scripts/check-*-browser.mjs', { cwd: root }).sort();
  const galleryFiles = globSync('apps/kiso-gallery/tests/*.test.mjs', { cwd: root }).sort();

  const browsers = Math.max(2, Number(process.env.KISO_POOL_BROWSERS) || 10);
  const scale2Browsers = Math.max(1, Number(process.env.KISO_POOL_SCALE2) || 4);
  const scale16Browsers = Math.max(1, Number(process.env.KISO_POOL_SCALE16) || 1);
  const concurrency = Math.max(4, Number(process.env.KISO_TEST_CONCURRENCY) || 14);

  const [reactRes, rustTokens, rustCore, rustTui, browserRes] = await Promise.all([
    runReactTests(),
    runRustCrate('crates/kiso-tokens', 'rust:kiso-tokens'),
    runRustCrate('crates/kiso-core', 'rust:kiso-core'),
    runRustCrate('crates/tui-kiso', 'rust:tui-kiso'),
    runTestSuites({
      files: [...browserFiles, ...galleryFiles],
      kind: 'all',
      browsers,
      scale2Browsers,
      scale16Browsers,
      concurrency,
      quiet: jsonOut,
    }),
  ]);

  const totalWallMs = +(performance.now() - tWall0).toFixed(1);
  const rustPassed = rustTokens.passed + rustCore.passed + rustTui.passed;
  const rustFailed = rustTokens.failed + rustCore.failed + rustTui.failed;
  const rustSkipped = rustTokens.skipped + rustCore.skipped + rustTui.skipped;
  const rustWallMs = +Math.max(rustTokens.ms, rustCore.ms, rustTui.ms).toFixed(1);

  const browserSet = new Set(browserFiles.map(f => f.split('/').pop()));
  let standalonePassed = 0, standaloneFailed = 0, galleryPassed = 0, galleryFailed = 0;
  for (const d of browserRes.testDurations) {
    if (browserSet.has(d.file)) {
      if (d.ok) standalonePassed++;
      else standaloneFailed++;
    } else {
      if (d.ok) galleryPassed++;
      else galleryFailed++;
    }
  }

  const totalPassed = reactRes.passed + rustPassed + browserRes.passed;
  const totalFailed = reactRes.failed + rustFailed + browserRes.failed;
  const totalSkipped = reactRes.skipped + rustSkipped + browserRes.skipped;

  const summary = {
    fullSweep: process.env.KISO_FULL_SWEEP === '1',
    wall_ms: totalWallMs,
    lock_ms: +(tLock - tWall0).toFixed(1),
    totals: { passed: totalPassed, failed: totalFailed, skipped: totalSkipped },
    streams: {
      react: {
        package_files: reactRes.packageFiles,
        script_files: reactRes.scriptFiles,
        passed: reactRes.passed,
        failed: reactRes.failed,
        skipped: reactRes.skipped,
        ms: reactRes.ms,
      },
      rust: {
        passed: rustPassed,
        failed: rustFailed,
        skipped: rustSkipped,
        ms: rustWallMs,
        crates: {
          'kiso-tokens': { passed: rustTokens.passed, failed: rustTokens.failed, ms: rustTokens.ms },
          'kiso-core': { passed: rustCore.passed, failed: rustCore.failed, ms: rustCore.ms },
          'tui-kiso': { passed: rustTui.passed, failed: rustTui.failed, ms: rustTui.ms },
        },
      },
      browser: {
        standalone_files: browserFiles.length,
        gallery_files: galleryFiles.length,
        standalone_passed: standalonePassed,
        standalone_failed: standaloneFailed,
        gallery_passed: galleryPassed,
        gallery_failed: galleryFailed,
        passed: browserRes.passed,
        failed: browserRes.failed,
        skipped: browserRes.skipped,
        phases: browserRes.phases,
      },
    },
  };

  if (jsonFilePath) {
    writeFileSync(jsonFilePath, JSON.stringify(summary, null, 2));
  }
  if (jsonOut) {
    console.log(JSON.stringify(summary, null, 2));
  } else {
    console.log(`\nFull suite (${summary.fullSweep ? 'KISO_FULL_SWEEP=1' : 'PR matrix'}): ${totalPassed} passed, ${totalFailed} failed, ${totalSkipped} skipped in ${(totalWallMs / 1000).toFixed(2)}s (${totalWallMs}ms)`);
    console.log(`  react:      ${reactRes.passed} pass, ${reactRes.failed} fail (${reactRes.ms}ms; ${reactRes.packageFiles} package + ${reactRes.scriptFiles} script files)`);
    console.log(`  rust:       ${rustPassed} pass, ${rustFailed} fail (${rustWallMs}ms; tokens=${rustTokens.passed}/${rustTokens.ms}ms, core=${rustCore.passed}/${rustCore.ms}ms, tui=${rustTui.passed}/${rustTui.ms}ms)`);
    console.log(`  standalone: ${standalonePassed} pass, ${standaloneFailed} fail (${browserFiles.length} files)`);
    console.log(`  gallery:    ${galleryPassed} pass, ${galleryFailed} fail (${galleryFiles.length} files)`);
    console.log(`  browser pool phases:`, browserRes.phases);
    if (topN > 0) {
      console.log(`\nTop ${topN} slowest browser/gallery tests:`);
      for (const t of [...browserRes.testDurations].sort((a, b) => b.ms - a.ms).slice(0, topN)) {
        console.log(`  ${t.ms.toFixed(0).padStart(6)}ms  [${t.file}] ${t.name}`);
      }
    }
  }

  if (reactRes.code) console.error('React test stderr:\n', reactRes.stderr || reactRes.stdout);
  for (const r of [rustTokens, rustCore, rustTui]) {
    if (r.code) console.error(`${r.name} failed:\n`, r.stderr || r.stdout);
  }
  if (totalFailed > 0) process.exit(1);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  await main();
}
