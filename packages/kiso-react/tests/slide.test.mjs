import assert from 'node:assert/strict';
import test from 'node:test';
import { createElement as h } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { PresenterView, Slide } from '../dist/index.js';

test('Slide renders the plain HTML contract', () => {
  const html = renderToStaticMarkup(h(Slide, {
    layout: 'bullets', step: 2, 'aria-label': 'Why', eyebrow: '02 · Functions', title: 'Why', subline: 'Next to the data',
    deck: 'P01 · Functions', number: 5, total: 17,
  }, h('ul', { className: 'feature-list' }, h('li', { 'data-step': 1 }, 'One'))));
  assert.equal(html,
    '<section data-slot="slide" aria-roledescription="slide" data-layout="bullets" data-step-current="2" class="slide" aria-label="Why">'
    + '<div class="slide-canvas"><div class="site-heading"><p class="site-heading-eyebrow">02 · Functions</p>'
    + '<h2 class="site-heading-title">Why</h2><p class="site-heading-description">Next to the data</p></div>'
    + '<div class="slide-body"><ul class="feature-list"><li data-step="1">One</li></ul></div>'
    + '<footer class="slide-footer"><span>P01 · Functions</span><span>05 / 17</span></footer></div></section>');
});

test('PresenterView disables a control without a handler and marks the end of the deck', () => {
  const html = renderToStaticMarkup(h(PresenterView, { current: 'now', endsAt: 0, onNext: () => {} }));
  assert.match(html, /<button[^>]*disabled=""[^>]*>.*Previous<\/button>/);
  assert.doesNotMatch(html, /<button[^>]*disabled=""[^>]*>Next/);
  assert.match(html, /class="presenter-view-end">End of deck</);
  assert.match(html, /class="presenter-view-clock" role="timer"[^>]*>--:--</);
});
