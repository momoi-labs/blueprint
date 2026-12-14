import assert from 'node:assert/strict';
import test from 'node:test';
import { createElement as h } from 'react';
import { renderToStaticMarkup as render } from 'react-dom/server';
import { CodeEditor, ErrorDetail, OutputMessages, OutputPanel, ResultGrid, TestRunner } from '../dist/index.js';

test('CodeEditor marks the error and active lines in the gutter and the code', () => {
  const html = render(h(CodeEditor, { defaultValue: 'select 1;\nselect 2;\nselect 3;', errorLine: 3, activeLine: 2 }));
  assert.match(html, /<span data-active="true">2<\/span>/);
  assert.match(html, /<span data-error="true">3<\/span>/);
  assert.match(html, /class="code-editor-marks" aria-hidden="true"/);
  assert.match(html, /data-kind="active" style="--code-editor-line:2"/);
  assert.match(html, /data-kind="error" style="--code-editor-line:3"/);
});

test('CodeEditor ignores marks outside the value and keeps its old markup without them', () => {
  assert.doesNotMatch(render(h(CodeEditor, { defaultValue: 'a', errorLine: 4, activeLine: 0 })), /code-editor-marks|data-error|data-active/);
  assert.doesNotMatch(render(h(CodeEditor, { defaultValue: 'a\nb' })), /code-editor-marks/);
  const same = render(h(CodeEditor, { defaultValue: 'a', errorLine: 1, activeLine: 1 }));
  assert.match(same, /data-kind="error"/);
  assert.doesNotMatch(same, /data-kind="active"/);
});

test('OutputPanel renders tabs with counts, the running state and the idle empty state', () => {
  const tabs = [{ value: 'messages', label: 'Mensagens', count: 2, content: 'm' },
    { value: 'result', label: 'Resultado', content: 'r' }];
  const html = render(h(OutputPanel, { title: 'Saída', meta: 'live', tabs, defaultValue: 'messages' }));
  assert.match(html, /data-slot="output-panel"/);
  assert.match(html, /role="tab"[^>]*>Mensagens<span class="output-panel-count">2<\/span>/);
  assert.match(html, />Resultado</);
  assert.match(html, /class="output-panel-meta">live</);
  const running = render(h(OutputPanel, { state: 'running', labels: { running: 'Executando…' } }, 'x'));
  assert.match(running, /aria-busy="true"/);
  assert.match(running, /Executando…/);
  assert.match(render(h(OutputPanel, { state: 'idle' }, 'x')), /Run the code to see its output\./);
});

test('OutputMessages maps each kind to a badge and shows context and notes', () => {
  const html = render(h(OutputMessages, { messages: [
    { kind: 'ok', text: 'CREATE TABLE' },
    { kind: 'notice', text: 'relation exists', context: 'PL/pgSQL', note: 'skipping' },
    { kind: 'warning', text: 'w' }, { kind: 'info', text: 'i' }], labels: { notice: 'AVISO' } }));
  for (const part of ['badge-success', '>OK<', 'badge-info', '>AVISO<', 'badge-warning', 'badge-neutral',
    'output-message-context">PL/pgSQL', 'output-message-note">skipping']) assert.ok(html.includes(part), part);
});

test('ErrorDetail renders the code, fields, line and a jump action', () => {
  const html = render(h(ErrorDetail, { code: '42P01', message: 'relation "alunos" does not exist', detail: 'd',
    hint: 'Check the name.', context: 'SQL statement', line: 3, onJump() {} }));
  assert.match(html, /role="alert"/);
  assert.match(html, /class="error-detail-code">42P01</);
  for (const part of ['<dt>Detail</dt>', '<dt>Hint</dt>', '<dt>Context</dt>', 'Line 3', 'Go to line 3'])
    assert.ok(html.includes(part), part);
  assert.match(render(h(ErrorDetail, { message: 'm', line: 2, jumpLabel: 'Ir para linha 2', onJump() {} })), /Ir para linha 2/);
  assert.doesNotMatch(render(h(ErrorDetail, { message: 'm' })), /error-detail-fields|error-detail-foot/);
});

test('ResultGrid aligns numbers, shows NULL and counts rows inside a scroll region', () => {
  const html = render(h(ResultGrid, { columns: [{ name: 'id', type: 'int4' }, { name: 'nome', type: 'text' }, { name: 'nota' }],
    rows: [[1, 'Ana', 9.5], [2, null, null]], durationLabel: '3 ms' }));
  assert.match(html, /class="result-grid-scroll" role="region" aria-label="Result" tabindex="0"/);
  assert.match(html, /<th scope="col" data-align="end"><span class="result-grid-name">id<\/span><span class="result-grid-type">int4/);
  assert.match(html, /<th scope="col" data-align="start"><span class="result-grid-name">nome/);
  assert.match(html, /<td data-align="end">9.5<\/td>/);
  assert.equal(html.match(/result-grid-null">NULL</g).length, 2);
  assert.match(html, /<span>2 rows<\/span><span>3 ms<\/span>/);
  assert.match(render(h(ResultGrid, { columns: [{ name: 'a' }], rows: [], rowCount: 1 })), />1 row</);
});

const tests = [
  { id: 't1', index: 1, name: 'table exists', status: 'pass', durationMs: 2, group: 'Ex 1' },
  { id: 't2', index: 2, name: 'row count', status: 'fail', group: 'Ex 2', detail: 'Failed test 2',
    have: '3', want: '4', location: 'tests.sql', line: 12 },
  { id: 't3', index: 3, name: 'later', status: 'skip', group: 'Ex 2' },
];

test('TestRunner summarizes, filters and expands failing rows', () => {
  const html = render(h(TestRunner, { tests, planCount: 4, durationLabel: '18 ms', onRerun() {}, onRerunFailed() {},
    onJump() {}, defaultExpanded: ['t2'] }));
  for (const part of ['1/4 passed', '1 failed', '1 skipped', '18 ms', 'Rerun failed', '>Rerun<', 'aria-label="Filter tests"',
    'aria-label="Group"', '>All groups<', '>Ex 1<', 'aria-expanded="true"', '<dt>have</dt><dd>3</dd>',
    '<dt>want</dt><dd>4</dd>', 'Go to line 12', 'tests.sql', 'aria-label="Failed"', 'aria-label="Passed"'])
    assert.ok(html.includes(part), part);
  assert.match(html, /data-status="pass" style="--test-runner-share:0.25"/);
  const failedOnly = render(h(TestRunner, { tests, defaultFilter: 'failed' }));
  assert.match(failedOnly, /row count/);
  assert.doesNotMatch(failedOnly, /table exists|later/);
  assert.doesNotMatch(failedOnly, /test-runner-detail/);
});

test('TestRunner shows an aborted run, empty runs and localized labels', () => {
  const aborted = render(h(TestRunner, { tests: [], error: { code: 'XX000', message: 'plan aborted' } }));
  assert.match(aborted, /data-state="aborted"/);
  assert.match(aborted, />Aborted</);
  assert.match(aborted, /role="alert"/);
  assert.match(render(h(TestRunner, { tests: [] })), /No tests ran\./);
  const pt = render(h(TestRunner, { tests, labels: { summary: (p, t) => `${p}/${t} passaram`, all: 'Todos',
    failed: n => `${n} falhou`, status: { fail: 'Falhou' } } }));
  for (const part of ['1/3 passaram', '1 falhou', '>Todos<', 'aria-label="Falhou"', 'aria-label="Passed"'])
    assert.ok(pt.includes(part), part);
});

test('OutputPanel keeps every tab mounted and falls back to the first tab when its value is gone', () => {
  const tabs = [{ value: 'a', label: 'A', content: 'first body' }, { value: 'b', label: 'B', content: 'second body' }];
  const html = render(h(OutputPanel, { tabs, defaultValue: 'gone' }));
  assert.match(html, /aria-selected="true"[^>]*>A</);
  assert.match(html, /data-state="active"[^>]*>first body</);
  assert.match(html, /data-state="inactive"[^>]*>second body</);
});

test('OutputPanel announces a run from a live region outside the busy body', () => {
  const running = render(h(OutputPanel, { state: 'running', tabs: [{ value: 'a', label: 'A', content: 'old' }] }));
  assert.match(running, /<div class="output-panel-status" role="status"><span data-slot="spinner"[^>]*aria-hidden="true"[^>]*><\/span><span>Running…<\/span><\/div>/);
  assert.doesNotMatch(running, /aria-busy="true"[^>]*>[^]*role="status"/);
  assert.match(running, /aria-busy="true"[^>]*class="output-panel-body"|class="output-panel-body"[^>]*aria-busy="true"/);
  assert.doesNotMatch(running, /data-slot="spinner"[^>]*role="status"/);
  const done = render(h(OutputPanel, {}, 'x'));
  assert.match(done, /<div class="output-panel-status" role="status"><\/div>/);
  assert.doesNotMatch(done, /aria-busy/);
});

test('TestRunner shows false, true and null diff values and leaves undefined out', () => {
  const html = render(h(TestRunner, { defaultExpanded: ['b', 'n'], tests: [
    { id: 'b', name: 'bool', status: 'fail', have: false, want: true },
    { id: 'n', name: 'null', status: 'fail', have: null },
    { id: 'u', name: 'none', status: 'fail' }] }));
  assert.ok(html.includes('<dt>have</dt><dd>false</dd>'));
  assert.ok(html.includes('<dt>want</dt><dd>true</dd>'));
  assert.ok(html.includes('<dt>have</dt><dd>null</dd></div></dl>'));
  assert.equal(html.match(/test-runner-diff/g).length, 2);
  const lone = render(h(TestRunner, { defaultExpanded: ['f', 'w'], tests: [
    { id: 'f', name: 'false only', status: 'fail', have: false },
    { id: 'w', name: 'null want', status: 'fail', want: null }] }));
  const [falseOnly, nullWant] = [...lone.matchAll(/<dl class="test-runner-diff">.*?<\/dl>/g)].map(match => match[0]);
  assert.equal(falseOnly, '<dl class="test-runner-diff"><div data-side="have"><dt>have</dt><dd>false</dd></div></dl>');
  assert.equal(nullWant, '<dl class="test-runner-diff"><div data-side="want"><dt>want</dt><dd>null</dd></div></dl>');
  assert.equal(html.match(/<button[^>]*test-runner-head/g).length, 2);
});

test('TestRunner points aria-controls at a valid id only while the panel is open', () => {
  const html = render(h(TestRunner, { defaultExpanded: ['has space'], tests: [
    { id: 'has space', name: 'open', status: 'fail', detail: 'd' },
    { id: 'closed one', name: 'closed', status: 'fail', detail: 'e' }] }));
  const controls = [...html.matchAll(/aria-controls="([^"]*)"/g)].map(match => match[1]);
  assert.equal(controls.length, 1);
  assert.doesNotMatch(controls[0], /\s/);
  assert.match(controls[0], /-row-0$/);
  assert.ok(html.includes(`id="${controls[0]}"`));
  assert.match(html, /aria-expanded="false"(?![^>]*aria-controls)/);
});
