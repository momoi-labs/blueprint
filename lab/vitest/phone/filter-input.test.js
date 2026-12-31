// Port of the phone half of scripts/check-filter-input-browser.mjs: a touch context, 320 and 390px, light and dark.
import { createElement as h } from 'react';
import { expect, test } from 'vitest';
import { commands, page } from 'vitest/browser';
import { attr, count, fill, mount, named, pressOn, role, soon, tap, typeIn } from '../kit.js';
import { Fixture, enabledButtons, input, root, state } from '../filter-input.fixture.js';

const button = name => named('button', name);
const luminance = color => color.match(/[\d.]+/g).slice(0, 3).map(Number)
  .map(channel => channel / 255)
  .map(channel => channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4)
  .reduce((sum, channel, index) => sum + channel * [0.2126, 0.7152, 0.0722][index], 0);

for (const width of [320, 390]) for (const colorScheme of ['light', 'dark']) test(`FilterInput by touch at ${width}px in ${colorScheme}`, async () => {
  await page.viewport(width, 844);
  await commands.emulateMedia({ colorScheme });
  mount(h(Fixture), { padding: '--spacing-lg' });
  expect([innerWidth, matchMedia('(pointer: coarse)').matches, matchMedia('(prefers-color-scheme: dark)').matches]).toEqual([width, true, colorScheme === 'dark']);
  await tap(input);
  await typeIn(input, 'reg');
  const suggestion = role('option').filter({ hasText: 'region' });
  await soon(() => count(suggestion)).toBe(1);
  const foreground = luminance(getComputedStyle(suggestion.element().lastElementChild).color), background = luminance(getComputedStyle(suggestion.element()).backgroundColor);
  expect((Math.max(foreground, background) + 0.05) / (Math.min(foreground, background) + 0.05), 'selected description contrast').toBeGreaterThanOrEqual(4.5);
  await tap(suggestion);
  await soon(() => input.element().value).toBe('region ');
  await typeIn(input, 'IN (eu, us,)');
  await soon(() => state()[0]?.value).toEqual(['eu', 'us']);
  await tap(button('Edit expression'));
  await fill(input, '(status=active OR (status=paused AND region IN (eu, us,))) AND lag>=100');
  await pressOn(input, 'Enter');
  await soon(() => count(page.elementLocator(root()).getByRole('group'))).toBe(2);
  expect(document.documentElement.scrollWidth, 'page must not overflow').toBeLessThanOrEqual(width);
  for (const target of enabledButtons()) {
    const at = target.getBoundingClientRect();
    expect(at.height, 'touch target height').toBeGreaterThanOrEqual(44);
    expect(at.width, 'touch target width').toBeGreaterThanOrEqual(44);
    if (at.top >= 0 && at.bottom <= innerHeight) expect(target.contains(document.elementFromPoint(at.x + at.width / 2, at.bottom - 2)), 'Touch target must not be clipped').toBe(true);
  }
  await tap(button('Edit value in lag >= 100'));
  const editor = named('textbox', 'Edit value in lag >= 100');
  await fill(editor, 'invalid');
  await tap(button('Save'));
  await soon(() => attr(editor, 'aria-invalid')).toBe('true');
  expect(state()[1].value).toBe(100);
  await fill(editor, '250');
  await tap(button('Save'));
  await soon(() => state()[1].value).toBe(250);
  await soon(() => document.activeElement.getAttribute('data-filter-control')).toBe('1-value');
  await tap(button('Toggle disabled'));
  await soon(() => input.element().disabled).toBe(true);
  expect(enabledButtons().length).toBe(0);
  await tap(button('Toggle disabled'));
  await tap(button('Clear filters'));
  await fill(input, `owner=${'long'.repeat(30)}`);
  await pressOn(input, 'Enter');
  await soon(() => state()[0]?.value).toBe('long'.repeat(30));
  expect(document.documentElement.scrollWidth, 'Long values must wrap on mobile').toBeLessThanOrEqual(width);
});
