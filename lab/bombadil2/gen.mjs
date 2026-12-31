// One export per rule: Bombadil reads the module's exports.
import { appendFileSync, readFileSync } from 'node:fs';
const src = readFileSync('rules.ts', 'utf8');
const [, a, b] = src.split(/^export const (?:state|step): .*$/m);
const names = t => [...t.matchAll(/^  (\w+): /gm)].map(m => m[1]);
appendFileSync('spec.ts', names(a).map(n => `export const ${n} = settles(() => clean("${n}", S.current) || state.${n}(S.current));`).concat(names(b).map(n => `export const ${n} = steps("${n}");`)).join('\n') + '\n');
console.log(names(a).length, names(b).length);
