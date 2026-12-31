// Not part of the ten ports: every case of share-cases.json through the same harness, to see how much of that suite is logic.
import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { difference, observe } from '../unit/share.js';

const fixture = JSON.parse(readFileSync(new URL('../../../apps/kiso-gallery/tests/fixtures/share-cases.json', import.meta.url), 'utf8'));
// The code block renders each line as its own block, so the browser fixture holds a blank line between lines.
const lines = html => html.split('\n').flatMap((line, index) => (index ? ['', line] : [line]));
const { settings, attributes, storage, toasts } = fixture.base;
const base = { settings, attributes, storage, toasts };

for (const { group, name, expected, exports, demos, ...input } of fixture.cases) test(`${group}: ${name}`, () => {
  const applies = [input.look, input.code, input.input].some(v => v !== undefined) && group !== 'invalid codes' && !expected.rejected;
  const early = !input.saved && !applies;
  const { html, ...seen } = observe(early ? { ...input, saved: { 'kiso-theme': 'system' } } : input);
  if (early && !seen.storage['kiso-gallery-appearance']) delete seen.storage['kiso-theme'];
  const { exports: exported, search: _s, hash: _h, demos: _d, ...wanted } = expected;
  const got = difference(base, seen); 
  expect(got).toEqual(wanted);
  if (exports) expect(lines(html)).toEqual(exported.html);
});
