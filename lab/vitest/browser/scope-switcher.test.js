// Port of scripts/check-scope-switcher-browser.mjs, "Keyboard: Tab order, open keys, active option, typeahead, choose and Escape return focus".
import { createElement as h, useState } from 'react';
import { expect, test } from 'vitest';
import { ApplicationShell, Button, ScopeDestination, ScopeSegment, ScopeSwitcher } from '@momoi-labs/kiso-react';
import '@momoi-labs/kiso-react/styles.css';
import { attr, count, focused, mount, named, press, role, soon } from '../kit.js';

const orgs = [{ value: 'acme', label: 'Acme' }, { value: 'umbrella', label: 'Umbrella' }];
const projects = [{ value: 'checkout', label: 'Checkout' }, { value: 'billing', label: 'Billing' }, { value: 'analytics', label: 'Analytics' }];
const servers = ['db-prod-01', 'db-prod-02', 'db-replica-01', 'cache-01'].map((label, i) => ({ value: `s${i}`, label, group: i % 2 ? 'Billing' : 'Checkout' }));

function Fixture() {
  const [org, setOrg] = useState('acme');
  const [project, setProject] = useState('checkout');
  const [server, setServer] = useState('s0');
  const switcher = h(ScopeSwitcher, null,
    h(ScopeSegment, { level: 'Organization', value: org, options: orgs, onValueChange: setOrg, destinations: h(ScopeDestination, { href: '#settings' }, 'Organization settings') }),
    h(ScopeSegment, { level: 'Project', value: project, options: projects, all: { value: 'all', label: 'All projects' },
      onValueChange: value => { setProject(value); setServer('all'); }, labels: { list: 'Projects' }, destinations: h(ScopeDestination, { href: '#projects' }, 'Manage projects') }),
    h(ScopeSegment, { level: 'Server', value: server, options: servers, all: { value: 'all', label: 'All servers' }, searchable: true, status: 'ready',
      onValueChange: setServer, labels: { list: 'Servers' }, destinations: h(ScopeDestination, { href: '#server' }, 'Open server details') }));
  return h(ApplicationShell, { layout: 'topbar', brand: h('a', { href: '#home', className: 'btn btn-ghost' }, 'pg-yard'),
    header: h('div', { style: { display: 'flex', alignItems: 'center', gap: 'var(--spacing-md)', flex: 1, minWidth: 0 } },
      switcher, h('span', { style: { flex: 1 } }), h(Button, { size: 'sm', id: 'account' }, 'Account')) },
    h('div', { className: 'page' }, h('h1', null, 'Metrics'),
      h('output', { 'aria-label': 'Scope' }, `${org}/${project}/${server}`),
      h('button', { className: 'btn', id: 'after' }, 'Page action')));
}

const focusName = () => { const el = document.activeElement; return el?.getAttribute('aria-label') || el?.textContent?.trim() || el?.tagName; };
const activeLabel = () => document.getElementById(document.activeElement.getAttribute('aria-activedescendant'))?.textContent;
const scope = () => document.querySelector('output[aria-label="Scope"]').textContent;

test('ScopeSwitcher by keyboard: Tab order, open keys, active option, typeahead, choose and Escape return focus', async () => {
  document.documentElement.dataset.theme = 'light';
  mount(h(Fixture));
  role('link', { name: 'pg-yard' }).element().focus();
  for (const name of ['Organization Acme', 'Project Checkout', 'Server db-prod-01', 'Account']) {
    await press('Tab');
    await soon(focusName).toBe(name);
  }
  await press('Shift+Tab'); await press('Shift+Tab');
  await soon(focusName).toBe('Project Checkout');
  await press('ArrowDown');
  const list = named('listbox', 'Projects');
  await soon(() => focused(list), 'listbox takes focus').toBe(true);
  expect(attr(list, 'tabindex')).toBe('0');
  await soon(activeLabel).toBe('Checkout');
  await press('ArrowDown'); await soon(activeLabel).toBe('Billing');
  await press('End'); await soon(activeLabel).toBe('Analytics');
  await press('ArrowDown'); await soon(activeLabel, 'wraps').toBe('All projects');
  await press('Home'); await soon(activeLabel).toBe('All projects');
  await press('b'); await soon(activeLabel, 'typeahead').toBe('Billing');
  await press('Escape');
  await soon(focusName).toBe('Project Checkout');
  expect(scope(), 'Escape does not choose').toBe('acme/checkout/s0');
  await press('Enter');
  await press('a'); await press('n');
  await soon(activeLabel).toBe('Analytics');
  await press('Enter');
  await soon(scope).toBe('acme/analytics/all');
  await soon(focusName).toBe('Project Analytics');
  await press('Space');
  await soon(() => count(list)).toBe(1);
  await press('Tab');
  await soon(focusName).toBe('Manage projects');
  await press('Tab');
  await soon(() => count(role('dialog')), 'Tab past the last control closes').toBe(0);
  await soon(focusName, 'and moves on from the trigger').toBe('Server All servers');
  await press('Shift+Tab');
  await press('ArrowUp');
  await press('Shift+Tab');
  await soon(() => count(role('dialog')), 'Shift+Tab before the first control closes').toBe(0);
  await soon(focusName).toBe('Project Analytics');
});
