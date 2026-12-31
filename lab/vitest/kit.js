import { flushSync } from 'react-dom';
import { createRoot } from 'react-dom/client';
import { expect } from 'vitest';
import { commands, page, userEvent } from 'vitest/browser';

let root, host;
/** Mounts one element in an empty page. `padding` is the body padding the original fixture page sets. */
export function mount(element, { padding } = {}) {
  cleanup();
  if (padding) document.body.style.padding = `var(${padding})`;
  host = document.createElement('div');
  host.id = 'root';
  document.body.prepend(host);
  root = createRoot(host);
  flushSync(() => root.render(element));
}
export function cleanup() {
  root?.unmount();
  host?.remove();
  root = host = undefined;
}

export const role = (name, options, scope = page) => scope.getByRole(name, options);
export const named = (r, name, scope = page) => scope.getByRole(r, { name, exact: true });
export const count = locator => locator.elements().length;
export const text = locator => locator.element().textContent;
export const attr = (locator, name) => locator.element().getAttribute(name);
export const $ = selector => document.querySelector(selector);
export const $$ = selector => [...document.querySelectorAll(selector)];
export const focused = locator => locator.query() === document.activeElement && document.activeElement !== null;
export const box = target => { const r = (target.element?.() ?? target).getBoundingClientRect(); return { x: r.x, y: r.y, width: r.width, height: r.height }; };
/** Retries until the value matches, as Playwright's waits do. */
export const soon = (read, message) => expect.poll(read, { message });
export const frames = () => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));

// Playwright key names ("Control+Enter") in user-event syntax ("{Control>}{Enter}{/Control}").
const keys = combo => {
  const parts = combo.split('+');
  const key = parts.pop();
  const last = key === 'Space' ? '[Space]' : `{${key}}`;
  return parts.map(p => `{${p}>}`).join('') + last + parts.reverse().map(p => `{/${p}}`).join('');
};
const escape = value => value.replace(/[[{]/g, '$&$&');
export const press = combo => userEvent.keyboard(keys(combo));
export const pressOn = (locator, combo) => userEvent.type(locator, keys(combo));
export const type = value => userEvent.keyboard(escape(value));
export const typeIn = (locator, value) => userEvent.type(locator, escape(value));
export const fill = (locator, value) => userEvent.fill(locator, value);
export const click = locator => userEvent.click(locator);
export const tap = locator => commands.tap(locator.selector);
export const mouse = (...steps) => commands.mouse(steps);
