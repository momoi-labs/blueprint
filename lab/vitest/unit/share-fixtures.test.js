// Port of two tests of apps/kiso-gallery/tests/share-fixtures-browser.test.mjs that only check parsing, settings and storage.
import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { difference, observe } from './share.js';

const fixture = JSON.parse(readFileSync(new URL('../../../apps/kiso-gallery/tests/fixtures/share-cases.json', import.meta.url), 'utf8'));
// The code block renders each line as its own block, so the browser fixture holds a blank line between lines.
const lines = html => html.split('\n').flatMap((line, index) => (index ? ['', line] : [line]));
const { settings, attributes, storage, toasts } = fixture.base;
const base = { settings, attributes, storage, toasts };

for (const [group, name] of [
  ['invalid codes', 'version 3, bad value, wrong section and unknown setting'],
  ['generator import and export', 'import of a tag with bad attributes'],
]) test(`${group}: ${name}`, () => {
  const { expected, exports, ...input } = fixture.cases.find(item => item.group === group && item.name === name);
  const { html, ...seen } = observe(input);
  const { exports: exported, search: _search, hash: _hash, ...wanted } = expected;
  expect(difference(base, seen)).toEqual(wanted);
  if (exports) expect(lines(html)).toEqual(exported.html);
});
