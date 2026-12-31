// Port of scripts/check-media-preview-browser.mjs, "Nothing plays until asked, and Ctrl+Enter plays the focused option without choosing it".
import { createElement as h, useState } from 'react';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { AudioPreview, DetailSelect, ImagePreview } from '@momoi-labs/kiso-react';
import '@momoi-labs/kiso-react/styles.css';
import { click, mount, press, role, soon } from '../kit.js';
import { page } from 'vitest/browser';

// Playback is recorded instead of heard, so the test does not depend on audio output.
let audios;
beforeEach(() => {
  audios = [];
  vi.spyOn(HTMLMediaElement.prototype, 'play').mockImplementation(function () {
    if (!audios.includes(this)) audios.push(this);
    this.dataset.playing = 'true';
    return Promise.resolve();
  });
  vi.spyOn(HTMLMediaElement.prototype, 'pause').mockImplementation(function () { this.dataset.playing = 'false'; });
});
afterEach(() => vi.restoreAllMocks());

// Silent WAV files of different lengths, so each voice has its own source and nothing fails to load.
const wav = samples => {
  const bytes = new Uint8Array(44 + samples).fill(128), view = new DataView(bytes.buffer);
  [...'RIFF'].forEach((c, i) => bytes[i] = c.charCodeAt(0)); view.setUint32(4, 36 + samples, true);
  [...'WAVEfmt '].forEach((c, i) => bytes[8 + i] = c.charCodeAt(0));
  view.setUint32(16, 16, true); view.setUint16(20, 1, true); view.setUint16(22, 1, true);
  view.setUint32(24, 8000, true); view.setUint32(28, 8000, true); view.setUint16(32, 1, true); view.setUint16(34, 8, true);
  [...'data'].forEach((c, i) => bytes[36 + i] = c.charCodeAt(0)); view.setUint32(40, samples, true);
  return `data:audio/wav;base64,${btoa(String.fromCharCode(...bytes))}`;
};
const sources = {};
const source = (name, index) => { const src = wav(800 + index); sources[src] = name; return src; };
const pixel = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 4 3"><rect width="4" height="3" fill="teal"/></svg>');
const voices = ['Aiko', 'Ren', 'Sora'].map((name, index) => ({ value: name.toLowerCase(), label: name,
  description: h('p', null, `${name} reads the script.`),
  illustration: h(AudioPreview, { src: source(`${name.toLowerCase()}.wav`, index), label: name }) }));
voices.push({ value: 'mute', label: 'Mute', description: h('p', null, 'No sound.'), illustration: h(ImagePreview, { src: pixel, alt: '' }) });

function Fixture() {
  const [value, setValue] = useState('aiko');
  const [changes, setChanges] = useState(0);
  return h('main', { className: 'stack', style: { maxWidth: 800 } },
    h(DetailSelect, { label: 'Voice', value, options: voices, onValueChange: next => { setValue(next); setChanges(n => n + 1); } }),
    h('output', { 'aria-label': 'Selected' }, value), h('output', { 'aria-label': 'Changes' }, changes));
}
const playing = () => audios.filter(audio => audio.dataset.playing === 'true').map(audio => sources[audio.src]);
const output = name => page.getByLabelText(name, { exact: true }).element().textContent;
const visible = locator => locator.query()?.checkVisibility() ?? false;

test('DetailSelect plays nothing until asked, and Ctrl+Enter plays the focused option without choosing it', async () => {
  Object.assign(document.documentElement.dataset, { theme: 'dark', accent: 'violet' });
  mount(h(Fixture), { padding: '--spacing-lg' });
  await click(role('button', { name: /Voice/ }));
  const panel = role('dialog', { name: 'Voice: options' });
  const button = name => role('button', { name }, panel);
  await soon(() => visible(button('Play Aiko'))).toBe(true);
  expect(audios.length, 'opening the list loads no sound').toBe(0);
  await soon(() => document.activeElement.textContent).toBe('Aiko');
  await press('ArrowDown');
  await soon(() => output('Selected')).toBe('ren');
  await press('Control+Enter');
  await soon(playing).toEqual(['ren.wav']);
  await soon(() => visible(button('Pause Ren'))).toBe(true);
  expect(document.activeElement.textContent, 'focus stays on the selection').toBe('Ren');
  expect(output('Changes')).toBe('1');
  expect(visible(panel), 'the panel stays open').toBe(true);
  await press('Meta+Enter');
  await soon(playing).toEqual([]);
  await soon(() => visible(button('Play Ren'))).toBe(true);
  // On an option without audio the key does nothing.
  await press('End');
  await press('Control+Enter');
  await soon(() => output('Selected')).toBe('mute');
  expect(visible(panel)).toBe(true);
  expect(playing()).toEqual([]);
});
