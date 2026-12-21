import { cp, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';

const root = fileURLToPath(new URL('../', import.meta.url));
const pkg = path.join(root, 'packages/kiso-nsh');

execFileSync(process.execPath, [path.join(root, 'scripts/generate-nsh-assets.mjs')], { stdio: 'inherit' });

await mkdir(path.join(pkg, 'tokens'), { recursive: true });
await cp(path.join(root, 'tokens/build/nsh/theme.json'), path.join(pkg, 'tokens/theme.json'));
await cp(path.join(root, 'tokens/build/nsh/themes.json'), path.join(pkg, 'tokens/themes.json'));
await cp(path.join(root, 'LICENSE'), path.join(pkg, 'LICENSE'));
