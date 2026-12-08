// Lightweight test registration shim.
// Standalone runs use node:test directly; the unified parallel runner sets
// globalThis.__KISO_COLLECTOR__ to collect each file's isolated hooks and tests
// without cross-file before/beforeEach collisions.
import {
  test as nodeTest,
  before as nodeBefore,
  after as nodeAfter,
  beforeEach as nodeBeforeEach,
  afterEach as nodeAfterEach,
} from 'node:test';

export function test(name, optsOrFn, maybeFn) {
  const collector = globalThis.__KISO_COLLECTOR__;
  if (!collector) return maybeFn ? nodeTest(name, optsOrFn, maybeFn) : nodeTest(name, optsOrFn);
  const fn = typeof optsOrFn === 'function' ? optsOrFn : maybeFn;
  const opts = typeof optsOrFn === 'function' ? {} : (optsOrFn || {});
  collector.tests.push({ name, opts, fn });
}

export function before(fn) {
  const collector = globalThis.__KISO_COLLECTOR__;
  if (!collector) return nodeBefore(fn);
  collector.befores.push(fn);
}

export function after(fn) {
  const collector = globalThis.__KISO_COLLECTOR__;
  if (!collector) return nodeAfter(fn);
  collector.afters.push(fn);
}

export function beforeEach(fn) {
  const collector = globalThis.__KISO_COLLECTOR__;
  if (!collector) return nodeBeforeEach(fn);
  collector.beforeEaches.push(fn);
}

export function afterEach(fn) {
  const collector = globalThis.__KISO_COLLECTOR__;
  if (!collector) return nodeAfterEach(fn);
  collector.afterEaches.push(fn);
}
