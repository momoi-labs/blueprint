// Prints one machine-readable line per test and one per run: where the time went.
import { performance } from 'node:perf_hooks';
// Vite inlines this file into each config it loads, so the list lives on the process.
const spans = globalThis.__labSpans ??= [];
const at = () => performance.timeOrigin + performance.now();
/** Time in which at least one module request was open on the Vite server. */
const union = list => { let sum = 0, end = 0; for (const [a, b] of [...list].sort((x, y) => x[0] - y[0])) { if (b <= end) continue; sum += b - Math.max(a, end); end = b; } return sum; };
export const requests = () => ({ name: 'lab-clock', configureServer(server) {
  server.middlewares.use((req, res, next) => { const start = at(); res.once('close', () => spans.push([start, at()])); next(); });
} });
export class Clock {
  start = Number(process.env.LAB_T0 ?? performance.timeOrigin);
  onTestCaseReady(test) { this.first ??= at(); if (test.project.name.includes('chromium')) this.firstBrowser ??= at(); }
  onTestCaseResult(test) {
    const d = test.diagnostic(), r = test.result();
    console.log(`T|${r.state === 'passed' ? 1 : 0}|${Math.round(d?.duration ?? 0)}|${test.project.name}:${test.module.relativeModuleId}|${test.name}`);
    for (const error of r.errors ?? []) console.log(`LABFAIL ${test.name} :: ${String(error.message).split('\n')[0].slice(0, 300)} @${error.stacks?.[0]?.line ?? '?'}`);
  }
  onTestRunEnd(modules, errors) {
    const sum = key => Math.round(modules.reduce((x, m) => x + (m.diagnostic()[key] ?? 0), 0));
    for (const m of modules) for (const error of m.errors()) console.log(`LABFAIL ${m.relativeModuleId} :: ${String(error.message).split('\n')[0].slice(0, 300)}`);
    for (const error of errors) console.log(`LABFAIL unhandled :: ${String(error.message).split('\n')[0].slice(0, 300)}`);
    const before = spans.filter(s => s[0] < (this.firstBrowser ?? 0));
    console.log(`V|first=${Math.round((this.first ?? at()) - this.start)}|firstBrowser=${this.firstBrowser ? Math.round(this.firstBrowser - this.start) : '-'}|total=${Math.round(at() - this.start)}|serve=${Math.round(union(spans))}|serveBeforeFirst=${Math.round(union(before))}|requests=${spans.length}|prepare=${sum('prepareDuration')}|env=${sum('environmentSetupDuration')}|setup=${sum('setupDuration')}|collect=${sum('collectDuration')}|tests=${sum('duration')}|errors=${errors.length}`);
  }
}
