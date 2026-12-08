import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { basename, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from 'vite';

const defaultRoot = fileURLToPath(new URL('../', import.meta.url));
const FINGERPRINT_FILE = '.fingerprint.json';

function collectFiles(rootDir, targetPath, out, skipDir = null) {
  if (!existsSync(targetPath)) return;
  const st = statSync(targetPath);
  if (st.isFile()) {
    out.push(targetPath);
    return;
  }
  if (!st.isDirectory()) return;
  for (const entry of readdirSync(targetPath, { withFileTypes: true })) {
    const full = join(targetPath, entry.name);
    if (skipDir && full === skipDir) continue;
    if (entry.isDirectory()) collectFiles(rootDir, full, out, skipDir);
    else if (entry.isFile()) out.push(full);
  }
}

function hashFileList(baseDir, files) {
  const hash = createHash('sha256');
  const sorted = [...new Set(files)].sort((a, b) => relative(baseDir, a).localeCompare(relative(baseDir, b)));
  for (const file of sorted) {
    hash.update(relative(baseDir, file));
    hash.update('\0');
    hash.update(readFileSync(file));
    hash.update('\0');
  }
  return hash.digest('hex');
}

export function computeFixturesInputHash(root = defaultRoot) {
  const fixturesDir = resolve(root, 'scripts/fixtures');
  const outDir = resolve(root, 'scripts/fixtures/dist');
  const files = [];
  const targets = [
    resolve(root, 'scripts/build-fixtures.mjs'),
    resolve(root, 'package.json'),
    resolve(root, 'package-lock.json'),
    resolve(root, 'kiso/ui.css'),
    resolve(root, 'tokens/build/tokens.css'),
    resolve(root, 'packages/kiso'),
    resolve(root, 'packages/kiso-react/package.json'),
    resolve(root, 'packages/kiso-react/dist'),
    fixturesDir,
  ];
  for (const target of targets) {
    collectFiles(root, target, files, target === fixturesDir ? outDir : null);
  }
  return hashFileList(root, files);
}

export function computeFixturesOutputHash(root = defaultRoot) {
  const outDir = resolve(root, 'scripts/fixtures/dist');
  if (!existsSync(outDir)) return null;
  const files = [];
  collectFiles(outDir, outDir, files);
  const filtered = files.filter(file => basename(file) !== FINGERPRINT_FILE);
  if (!filtered.length) return null;
  return hashFileList(outDir, filtered);
}

export function fixturesAreFresh(root = defaultRoot) {
  const outDir = resolve(root, 'scripts/fixtures/dist');
  const fpPath = join(outDir, FINGERPRINT_FILE);
  if (!existsSync(fpPath)) return false;
  try {
    const recorded = JSON.parse(readFileSync(fpPath, 'utf8'));
    if (!recorded?.inputs || !recorded?.outputs) return false;
    return computeFixturesInputHash(root) === recorded.inputs
      && computeFixturesOutputHash(root) === recorded.outputs;
  } catch {
    return false;
  }
}

export async function buildFixtures(root = defaultRoot) {
  const fixturesDir = resolve(root, 'scripts/fixtures');
  const outDir = resolve(root, 'scripts/fixtures/dist');

  const htmlFiles = readdirSync(fixturesDir)
    .filter(name => name.endsWith('.html'))
    .sort();

  const input = Object.fromEntries(
    htmlFiles.map(name => [basename(name, '.html'), resolve(fixturesDir, name)]),
  );

  rmSync(outDir, { recursive: true, force: true });

  await build({
    root,
    configFile: false,
    logLevel: 'warn',
    base: '/',
    build: {
      outDir,
      emptyOutDir: true,
      minify: false,
      sourcemap: false,
      rollupOptions: { input },
    },
  });

  const fingerprint = {
    inputs: computeFixturesInputHash(root),
    outputs: computeFixturesOutputHash(root),
  };
  writeFileSync(join(outDir, FINGERPRINT_FILE), JSON.stringify(fingerprint, null, 2) + '\n');
  console.log(`Built ${htmlFiles.length} browser fixtures into scripts/fixtures/dist/`);
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  await buildFixtures();
}
