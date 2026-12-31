// Port of apps/kiso-gallery/tests/appearance-browser.test.mjs, "Every gallery sample survives appearance transitions at 390px in light".
// It mounts the whole gallery in the test frame, one file per pair of presets where the original opens one page per pair.
import { expect, test } from 'vitest';
import { commands, page } from 'vitest/browser';
import { $, click, soon } from '../kit.js';

const scopeName = { outer: 'Outer only', panels: 'With panels', all: 'With controls' };
const tabs = {
  Look: ['Presets', 'Visual style'],
  Frame: ['Where it applies', 'Border style', 'Border detail', 'Panel fill', 'Apply frames to', 'Apply marks to', 'Mark clearance'],
};
const frame = () => new Promise(resolve => requestAnimationFrame(resolve));
const visible = selector => $(selector)?.checkVisibility() ?? false;
const panel = () => page.elementLocator($('.catalog-generator'));
const radio = (scope, name) => click(scope.getByRole('radio', { name, exact: true }));

async function tab(name) {
  const label = tabs[name] ? name : Object.keys(tabs).find(key => tabs[key].includes(name));
  const trigger = panel().getByRole('tab', { name: label, exact: true });
  if (trigger.element().getAttribute('aria-selected') !== 'true') await click(trigger);
}
async function field(name) {
  await tab(name);
  return panel().getByRole('group', { name, exact: true }).or(panel().getByRole('radiogroup', { name, exact: true }));
}
const pick = async (name, option) => radio(await field(name), option);
let back;
async function open() {
  if (visible('.catalog-generator')) return;
  back = ['#theme', '#appearance'].includes(location.hash) ? '#intro' : location.hash;
  location.hash = '#theme';
  await soon(() => visible('.catalog-generator')).toBe(true);
}
async function close() {
  if (!visible('.gen-workspace')) return;
  location.hash = back || '#intro';
  await soon(() => $('.gen-workspace')).toBe(null);
}

async function inspect(ids) {
  const samples = [];
  for (const id of ids) {
    location.hash = `#components/${id}`;
    let preview;
    for (let wait = 0; !(preview = document.querySelector(`[id="${id}"] > .catalog-preview`)) && wait < 300; wait++) await frame();
    await frame();
    await frame();
    const box = preview.parentElement.getBoundingClientRect();
    const paintRight = preview.getBoundingClientRect().right + preview.scrollWidth - preview.clientWidth;
    samples.push({ id, width: box.width, height: box.height, overflow: Math.max(0, paintRight - box.right), documentOverflow: document.documentElement.scrollWidth > innerWidth });
  }
  return samples;
}

export const sweep = presets => test(`Every gallery sample survives ${presets.join(' and ')} at 390px in light`, async () => {
  await page.viewport(390, 900);
  await commands.emulateMedia({ colorScheme: 'light' });
  await import('../../../apps/kiso-gallery/public/appearance-init.js');
  const root = document.createElement('div');
  root.id = 'root';
  document.body.append(root);
  location.hash = '#components';
  await import('../../../apps/kiso-gallery/src/gallery-app.tsx');
  await soon(() => document.querySelectorAll('.component-index li > a').length).toBeGreaterThan(0);
  const ids = [...document.querySelectorAll('.component-index li > a')].map(link => link.hash.split('/')[1]);
  const initial = await inspect(ids);
  expect(initial.length, 'The sweep covers every current catalog sample').toBe(91);
  const baseline = Object.fromEntries(initial.map(item => [item.id, item.overflow]));
  const failures = [];
  for (const preset of presets) {
    await open();
    await tab('Presets');
    await click(panel().getByLabelText('Presets').getByRole('button', { name: preset.endsWith('panels') ? 'Blueprint' : preset, exact: true }));
    if (preset.endsWith('panels')) {
      await field('Border style');
      await click(page.elementLocator($(`.catalog-generator input[value="${preset.startsWith('Manga') ? 'manga' : 'brush'}"]`)));
    }
    for (const scope of ['all', 'panels', 'outer']) {
      await pick('Apply frames to', scopeName[scope]);
      await pick('Apply marks to', scopeName[scope]);
      await pick('Panel fill', scope === 'panels' ? 'Solid' : 'Translucent');
      await pick('Visual style', scope === 'panels' ? 'Editorial' : 'Default');
      await pick('Mark clearance', scope === 'all' ? 'Drawing sheet' : 'Normal');
      await tab('Where it applies');
      const detail = await field('Border detail');
      if (detail.elements().length) await radio(detail, scope === 'all' ? 'Large' : 'Small');
      await close();
      await frame(); await frame();
      for (const item of await inspect(ids)) {
        if (item.width <= 0 || item.height <= 0 || item.overflow > Math.max(1, baseline[item.id]) || item.documentOverflow) failures.push({ state: `${preset}/${scope}`, ...item, baseline: baseline[item.id] });
      }
      await open();
    }
  }
  expect(failures, 'Appearance does not collapse samples or introduce horizontal overflow').toEqual([]);
});
