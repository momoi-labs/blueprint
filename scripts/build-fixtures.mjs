// Prebuilds scripts/fixtures/*.html into scripts/fixtures/dist/ so browser checks
// can serve static bundles without starting 39 Vite dev servers on every run.
import { build } from 'vite';
import { readdirSync, rmSync } from 'node:fs';
import { basename, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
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

console.log(`Built ${htmlFiles.length} browser fixtures into scripts/fixtures/dist/`);
