import assert from 'node:assert/strict';
import test from 'node:test';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { Slider, Stepper, Kbd, KbdGroup, rangeKeyValue, clampRangeValue, stepRangeValue } from '../dist/index.js';

const bounds = { min: 0, max: 100, step: 5 };

test('slider keys follow the APG slider contract', () => {
  assert.equal(rangeKeyValue('ArrowRight', 50, bounds), 55);
  assert.equal(rangeKeyValue('ArrowUp', 50, bounds), 55);
  assert.equal(rangeKeyValue('ArrowLeft', 50, bounds), 45);
  assert.equal(rangeKeyValue('ArrowDown', 50, bounds), 45);
  assert.equal(rangeKeyValue('PageUp', 50, bounds), 60);
  assert.equal(rangeKeyValue('PageDown', 50, bounds), 40);
  assert.equal(rangeKeyValue('Home', 50, bounds), 0);
  assert.equal(rangeKeyValue('End', 50, bounds), 100);
  assert.equal(rangeKeyValue('Enter', 50, bounds), null);
});

test('spinbutton keys ignore horizontal arrows and clamp at bounds', () => {
  const b = { min: 1, max: 4, step: 1 };
  assert.equal(rangeKeyValue('ArrowUp', 4, b, 'spinbutton'), 4);
  assert.equal(rangeKeyValue('ArrowDown', 1, b, 'spinbutton'), 1);
  assert.equal(rangeKeyValue('ArrowRight', 2, b, 'spinbutton'), null);
  assert.equal(rangeKeyValue('Home', 3, b, 'spinbutton'), 1);
  assert.equal(rangeKeyValue('End', 3, b, 'spinbutton'), 4);
});

test('range endpoints stay reachable when step does not divide the range', () => {
  const b = { min: 0, max: 10, step: 3 };
  assert.equal(rangeKeyValue('End', 0, b), 10);
  assert.equal(rangeKeyValue('ArrowRight', 9, b), 10);
  assert.equal(rangeKeyValue('End', 0, b, 'spinbutton'), 10);
  assert.equal(clampRangeValue(10, b), 10);
});

test('stepping down from an off-grid max lands on the lower grid value', () => {
  const b = { min: 0, max: 10, step: 3 };
  for (const key of ['ArrowDown', 'ArrowLeft', 'PageDown']) {
    const seen = [rangeKeyValue('End', 0, b)];
    while (seen.at(-1) > 0) seen.push(rangeKeyValue(key, seen.at(-1), b));
    assert.deepEqual(seen, [10, 9, 6, 3, 0], key);
  }
  const spin = [rangeKeyValue('End', 0, b, 'spinbutton')];
  while (spin.at(-1) > 0) spin.push(rangeKeyValue('ArrowDown', spin.at(-1), b, 'spinbutton'));
  assert.deepEqual(spin, [10, 9, 6, 3, 0]);
  const button = [10];
  while (button.at(-1) > 0) button.push(stepRangeValue(button.at(-1), -b.step, b));
  assert.deepEqual(button, [10, 9, 6, 3, 0]);
  for (const key of ['ArrowUp', 'ArrowRight', 'PageUp']) {
    const up = [0];
    while (up.at(-1) < 10) up.push(rangeKeyValue(key, up.at(-1), b));
    assert.deepEqual(up, [0, 3, 6, 9, 10], key);
  }
  const buttonUp = [0];
  while (buttonUp.at(-1) < 10) buttonUp.push(stepRangeValue(buttonUp.at(-1), b.step, b));
  assert.deepEqual(buttonUp, [0, 3, 6, 9, 10]);
});

test('off-grid max keeps a fractional min grid', () => {
  const b = { min: 0.5, max: 5, step: 1 };
  assert.equal(rangeKeyValue('End', 0.5, b), 5);
  assert.equal(rangeKeyValue('ArrowDown', 5, b), 4.5);
  assert.equal(rangeKeyValue('ArrowLeft', 4.5, b), 3.5);
  assert.equal(rangeKeyValue('ArrowDown', 5, b, 'spinbutton'), 4.5);
  assert.equal(stepRangeValue(5, -1, b), 4.5);
  assert.equal(stepRangeValue(4.5, -1, b), 3.5);
  assert.equal(stepRangeValue(4.5, 1, b), 5);
  assert.equal(rangeKeyValue('ArrowUp', 4.5, b), 5);
});

test('fractional bounds keep their precision', () => {
  const b = { min: 0.5, max: 5.5, step: 1 };
  assert.equal(rangeKeyValue('Home', 3.5, b), 0.5);
  assert.equal(rangeKeyValue('ArrowRight', 0.5, b), 1.5);
  assert.equal(rangeKeyValue('ArrowUp', 0.5, b, 'spinbutton'), 1.5);
  assert.equal(rangeKeyValue('End', 0.5, b), 5.5);
  assert.equal(clampRangeValue(2.4, b), 2.5);
});

test('clampRangeValue snaps to step without float drift', () => {
  assert.equal(clampRangeValue(0.30000000000000004, { min: 0, max: 1, step: 0.1 }), 0.3);
  assert.equal(clampRangeValue(-4, bounds), 0);
  assert.equal(clampRangeValue(103, bounds), 100);
  assert.equal(clampRangeValue(52, bounds), 50);
});

test('Slider exposes role, range values, unit text and the fill percentage', () => {
  const html = renderToStaticMarkup(h(Slider, { value: 40, unit: '%', label: 'Opacity', showValue: true }));
  assert.match(html, /role="slider"/);
  assert.match(html, /tabindex="0"/);
  assert.match(html, /aria-valuemin="0" aria-valuemax="100" aria-valuenow="40" aria-valuetext="40%"/);
  assert.match(html, /aria-labelledby="[^"]+-label"/);
  assert.match(html, /class="kiso-slider-value" aria-hidden="true">40%</);
  assert.match(html, /--kiso-slider-pct:40%/);
});

test('Slider disabled leaves the tab order and marks aria-disabled', () => {
  const html = renderToStaticMarkup(h(Slider, { value: 10, disabled: true, accessibilityLabel: 'Gap' }));
  assert.match(html, /data-disabled="true"/);
  assert.match(html, /tabindex="-1"/);
  assert.match(html, /aria-label="Gap"/);
  assert.match(html, /aria-disabled="true"/);
});

test('Stepper exposes a spinbutton and disables the boundary button', () => {
  const html = renderToStaticMarkup(h(Stepper, { value: 4, min: 0, max: 4, unit: 'px', accessibilityLabel: 'Border' }));
  assert.match(html, /role="spinbutton"/);
  assert.match(html, /aria-label="Border" aria-valuemin="0" aria-valuemax="4" aria-valuenow="4" aria-valuetext="4px"/);
  assert.match(html, />4px</);
  assert.match(html, /aria-label="Increase" disabled=""/);
  assert.doesNotMatch(html, /aria-label="Decrease" disabled=""/);
});

test('Stepper disabled disables both buttons', () => {
  const html = renderToStaticMarkup(h(Stepper, { value: 2, min: 0, max: 4, disabled: true }));
  assert.equal(html.match(/disabled=""/g).length, 2);
  assert.match(html, /tabindex="-1"/);
});

test('Kbd and KbdGroup render keycaps with separators', () => {
  assert.equal(renderToStaticMarkup(h(Kbd, null, 'W')), '<kbd data-slot="kbd" class="kbd">W</kbd>');
  const html = renderToStaticMarkup(h(KbdGroup, { keys: ['Super', 'W'] }));
  assert.equal(html, '<span data-slot="kbd-group" class="kbd-group"><kbd data-slot="kbd" class="kbd">Super</kbd><span class="kbd-group-separator" aria-hidden="true">+</span><kbd data-slot="kbd" class="kbd">W</kbd></span>');
});
