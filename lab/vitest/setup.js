// Files of one worker share an origin and a mouse, so start every test from the same page state.
import { afterEach, beforeEach } from 'vitest';
import { commands, page } from 'vitest/browser';
import { cleanup } from './kit.js';

const base = document.documentElement.getAttributeNames().map(name => [name, document.documentElement.getAttribute(name)]);
beforeEach(async () => {
  localStorage.clear();
  sessionStorage.clear();
  await commands.mouse([['move', 0, 0]]);
  await commands.emulateMedia({ colorScheme: 'light', media: null, forcedColors: null, reducedMotion: null });
  await page.viewport(1280, 900);
});
afterEach(() => {
  cleanup();
  const root = document.documentElement;
  for (const name of root.getAttributeNames()) root.removeAttribute(name);
  for (const [name, value] of base) root.setAttribute(name, value);
  document.body.removeAttribute('style');
});
