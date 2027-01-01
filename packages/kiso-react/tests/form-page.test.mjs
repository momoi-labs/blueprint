import assert from 'node:assert/strict';
import test from 'node:test';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { FormPage } from '../dist/index.js';

const render = extra => renderToStaticMarkup(createElement(FormPage, {
  title: 'New cluster',
  mode: 'create',
  submitLabel: 'Create cluster',
  onSubmit: () => {},
  ...extra,
}, 'Fields'));

const formTag = html => html.match(/<form[^>]*>/)[0];

test('FormPage keeps native validation by default', () => {
  assert.doesNotMatch(formTag(render({})), /novalidate/i);
});

test('FormPage forwards noValidate to the form', () => {
  assert.match(formTag(render({ noValidate: true })), /novalidate=""/i);
});
