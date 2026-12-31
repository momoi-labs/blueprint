// Port of the desktop half of scripts/check-filter-input-browser.mjs, one script there and four tests here.
import { createElement as h } from 'react';
import { beforeEach, expect, test } from 'vitest';
import { page } from 'vitest/browser';
import { attr, click, count, fill, focused, mount, named, pressOn, role, soon, text, typeIn } from '../kit.js';
import { Fixture, enabledButtons, input, root, state, submissions } from '../filter-input.fixture.js';

const button = name => named('button', name);
const clear = async () => { await click(button('Clear filters')); await soon(state).toEqual([]); };
const value = () => input.element().value;
const invalid = () => attr(input, 'aria-invalid');
beforeEach(() => mount(h(Fixture), { padding: '--spacing-lg' }));

test('FilterInput: continuous typing, IN completion, segment, group and expression editing, disabled state, quotes and IME', async () => {
  await click(input);
  await typeIn(input, 'status=active ');
  await soon(() => state()[0]?.value).toBe('active');
  expect(value()).toBe('');
  expect(focused(input)).toBe(true);
  await typeIn(input, 'AND region IN (u');
  await pressOn(input, 'Tab');
  await typeIn(input, 'e');
  await pressOn(input, 'Tab');
  await typeIn(input, ')');
  await soon(() => state()[1]?.value).toEqual(['us', 'eu']);
  expect(submissions()).toBe('0');

  await click(button('Edit value in region IN (us, eu)'));
  const editValue = named('textbox', 'Edit value in region IN (us, eu)');
  await fill(editValue, 'us, ap,');
  await pressOn(editValue, 'Enter');
  await soon(() => state()[1].value).toEqual(['us', 'ap']);
  await soon(() => document.activeElement.getAttribute('data-filter-control')).toBe('1-value');

  await click(button('Edit expression'));
  await fill(input, '(status=active OR status=paused) AND (region=eu OR lag>=100)');
  await pressOn(input, 'Enter');
  await soon(() => state()[0].kind).toBe('group');
  const saved = state();
  expect(saved[1].children[1].value).toBe(100);
  const scoped = () => count(page.elementLocator(root()).getByRole('group'));
  expect(scoped()).toBe(2);
  await click(button('Edit expression'));
  await fill(input, '(status=failed');
  await pressOn(input, 'Enter');
  await soon(invalid).toBe('true');
  expect(state()).toEqual(saved);
  await pressOn(input, 'Escape');
  await soon(value).toBe('');
  expect(state()).toEqual(saved);

  await click(button('Edit group (status = active OR status = paused)'));
  const groupEdit = named('textbox', 'Edit group in (status = active OR status = paused)');
  await fill(groupEdit, 'status=active OR (status=failed AND lag>=500)');
  await pressOn(groupEdit, 'Enter');
  await soon(() => state()[0].children[1].kind).toBe('group');
  expect(scoped()).toBe(3);

  await click(input);
  await pressOn(input, 'Backspace');
  await soon(() => state().length).toBe(1);
  expect(value()).toMatch(/^AND \(region = eu OR lag >= 100\)$/);
  await pressOn(input, 'Enter');
  await soon(() => state().length).toBe(2);

  await click(button('Toggle disabled'));
  await soon(() => input.element().disabled).toBe(true);
  expect(enabledButtons().length).toBe(0);
  await click(button('Toggle disabled'));
  await clear();
  await fill(input, 'owner="Ana Silva"');
  await pressOn(input, 'Enter');
  await soon(() => state()[0]?.value).toBe('Ana Silva');
  await click(button('Edit operator in owner = "Ana Silva"'));
  const operator = named('textbox', 'Edit operator in owner = "Ana Silva"');
  await fill(operator, 'IN');
  await pressOn(operator, 'Enter');
  await soon(() => state()[0].value).toEqual(['Ana Silva']);

  await clear();
  await fill(input, 'status=active');
  input.element().dispatchEvent(new CompositionEvent('compositionstart', { bubbles: true }));
  await pressOn(input, 'Space');
  await soon(value).toBe('status=active ');
  expect(state().length).toBe(0);
  input.element().dispatchEvent(new CompositionEvent('compositionend', { bubbles: true }));
  await soon(() => state().length).toBe(1);
  expect(submissions()).toBe('0');
});

for (const whole of [false, true]) test(`FilterInput completes adjacent conditions ${whole ? 'in the whole expression' : 'after confirmed ones'}`, async () => {
  for (const prefix of ['status=active ', '(status=active OR status=paused) ']) {
    if (state().length) await clear();
    await fill(input, 'lag=10');
    await pressOn(input, 'Enter');
    await soon(() => state().length).toBe(1);
    const confirmed = state();
    if (whole) await click(button('Edit expression'));
    await fill(input, `${prefix}region=unknown`);
    await pressOn(input, 'Enter');
    await soon(invalid).toBe('true');
    expect(value()).toBe(`${prefix}region=unknown`);
    expect(root().querySelector('[role="alert"]').textContent).toMatch(/listed value for region/);
    expect(state()).toEqual(confirmed);
    await fill(input, `${prefix}region=e`);
    await soon(() => count(role('option'))).toBe(1);
    expect(text(role('option'))).toMatch(/^eu/);
    await pressOn(input, 'Tab');
    if (whole) {
      await soon(value).toBe(`${prefix}region = eu`);
      expect(state()).toEqual(confirmed);
      await pressOn(input, 'Enter');
    }
    await soon(() => state().length).toBe(whole ? 2 : 3);
    const completed = state(), preceding = completed.at(-2);
    expect(completed.at(-1).field).toBe('region');
    expect(completed.at(-1).value).toBe('eu');
    if (prefix.startsWith('(')) {
      expect(preceding.kind).toBe('group');
      expect(preceding.children.map(node => node.value)).toEqual(['active', 'paused']);
    } else expect(preceding.value).toBe('active');
    expect(value()).toBe('');
  }
  expect(submissions()).toBe('0');
});

const malformed = ['status=active!', 'status=active! region=unknown', 'region IN (eu us', 'region IN (eu, us ap',
  'region IN (eu OR status=paused', '(status=active! region=unknown', 'region IN (e) status=active', 'region IN (eu, u) status=act'];
for (const whole of [false, true]) test(`FilterInput keeps malformed drafts ${whole ? 'of the whole expression' : 'after confirmed filters'} through Enter and Tab`, async () => {
  for (const source of malformed) {
    if (state().length) await clear();
    await fill(input, 'lag=10');
    await pressOn(input, 'Enter');
    await soon(() => state().length).toBe(1);
    const confirmed = state();
    if (whole) await click(button('Edit expression'));
    await fill(input, source);
    // No option exists to click, and Tab has nothing to accept.
    expect(count(role('option')), source).toBe(0);
    await pressOn(input, 'Tab');
    input.element().focus();
    expect(value()).toBe(source);
    await pressOn(input, 'Enter');
    await soon(invalid, source).toBe('true');
    expect(value()).toBe(source);
    expect(state(), source).toEqual(confirmed);
    await typeIn(input, ')');
    await pressOn(input, 'Enter');
    expect(value()).toBe(`${source})`);
    expect(state(), source).toEqual(confirmed);
    if (whole) await pressOn(input, 'Escape');
  }
  expect(submissions()).toBe('0');
});

test('FilterInput completes inside a group, announces each change, leaves by Tab, and ChipValue still edits', async () => {
  await fill(input, '(status=active region=e');
  await pressOn(input, 'Tab');
  await soon(value).toBe('(status=active region = eu');
  expect(state()).toEqual([]);
  await typeIn(input, ')');
  await soon(() => state()[0]?.children.map(node => node.value)).toEqual(['active', 'eu']);

  await clear();
  const announced = [], status = root().querySelector('.filter-status');
  const observer = new MutationObserver(() => { if (status.textContent) announced.push(status.textContent); });
  observer.observe(status, { childList: true, characterData: true, subtree: true });
  const announces = async (action, expected) => {
    const before = announced.length;
    await action();
    await soon(() => announced.length, `Expected a new announcement: ${expected}`).toBeGreaterThan(before);
    expect(announced.at(-1)).toMatch(expected);
  };
  for (const next of ['active', 'paused']) await announces(async () => { await fill(input, `status=${next}`); await pressOn(input, 'Enter'); }, /Filters updated/);
  for (const next of ['paused', 'active']) await announces(async () => {
    await click(button(`Edit value in status = ${next}`));
    const editor = named('textbox', `Edit value in status = ${next}`);
    await fill(editor, 'failed');
    await pressOn(editor, 'Enter');
  }, /Filter updated/);
  for (let index = 0; index < 2; index++) await announces(() => click(button('Remove status = failed').first()), /Filter removed/);
  observer.disconnect();

  await click(input);
  await pressOn(input, 'Escape');
  await soon(() => attr(input, 'aria-expanded')).toBe('false');
  await pressOn(input, 'Tab');
  expect(focused(button('Search')), 'Tab leaves the filter when suggestions are dismissed').toBe(true);
  await click(button('Edit value, currently latest'));
  const legacy = named('textbox', 'Edit value, currently latest');
  await fill(legacy, '22');
  await pressOn(legacy, 'Enter');
  await soon(() => count(button('Edit value, currently 22'))).toBe(1);
});
