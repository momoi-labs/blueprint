import { cp, mkdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';

const root = fileURLToPath(new URL('../', import.meta.url));
const pkg = path.join(root, 'packages/kiso-nsh');
const checkOnly = process.argv.includes('--check');

const copies = [
  [path.join(root, 'tokens/build/nsh/theme.json'), path.join(pkg, 'tokens/theme.json')],
  [path.join(root, 'tokens/build/nsh/themes.json'), path.join(pkg, 'tokens/themes.json')],
  [path.join(root, 'LICENSE'), path.join(pkg, 'LICENSE')],
];

execFileSync(
  process.execPath,
  [path.join(root, 'scripts/generate-nsh-assets.mjs'), ...(checkOnly ? ['--check'] : [])],
  { stdio: 'inherit' },
);

if (checkOnly) {
  const stale = [];
  for (const [src, dest] of copies) {
    let destBuf;
    try {
      destBuf = await readFile(dest);
    } catch {
      stale.push(path.relative(root, dest));
      continue;
    }
    const srcBuf = await readFile(src);
    if (!srcBuf.equals(destBuf)) stale.push(path.relative(root, dest));
  }
  if (stale.length) {
    console.error(`Stale kiso-nsh package files: ${stale.join(', ')}. Run npm run build --workspace=@momoi-labs/kiso-nsh.`);
    process.exit(1);
  }
} else {
  await mkdir(path.join(pkg, 'tokens'), { recursive: true });
  for (const [src, dest] of copies) {
    await cp(src, dest);
  }
}
