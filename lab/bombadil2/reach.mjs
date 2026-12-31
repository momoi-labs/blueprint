// Counts, from recorded traces, how often each rule was reached, and checks the
// rules again outside Bombadil. Usage: node reach.mjs PAGE trace.bin...
import { execFileSync } from 'node:child_process';
import { clean, state as raw, step } from './rules.ts';
const state = Object.fromEntries(Object.entries(raw).map(([k, f]) => [k, s => clean(k, s) || f(s)]));
const [page, ...files] = process.argv.slice(2);
const find = o => { if (!o || typeof o !== 'object') return null; if ('vw' in o && 'dlg' in o && 'combos' in o) return o; for (const v of Object.values(o)) { const f = find(v); if (f) return f; } return null; };
const time = o => { for (const [k, v] of Object.entries(o ?? {})) { if (/^time(stamp)?/.test(k) && typeof v === 'number') return v; if (v && typeof v === 'object' && !Array.isArray(v)) { const t = time(v); if (t) return t; } } return null; };
const reach = {}, bad = {}, own = {}; let states = 0, start = Infinity, sample = '';
for (const f of files) {
  let out; try { out = execFileSync('npx', ['bombadil', 'trace', '--json', f], { maxBuffer: 1 << 30, encoding: 'utf8' }); } catch (e) { console.log('TRACE-ERROR', String(e).slice(0, 300)); continue; }
  const rows = out.split('\n').filter(Boolean).map(l => JSON.parse(l));
  sample ||= JSON.stringify(rows[1] ?? rows[0]).slice(0, 1500);
  const s = rows.map(r => ({ s: find(r), t: time(r) })).filter(r => r.s);
  states += s.length;
  for (const x of rows) { const v = (x.metadata?.violations ?? x.violations ?? x.metadata?.state?.violations); if (v?.length) for (const y of v) { const n = y.property ?? y.name ?? y; own[n] ??= []; own[n].push(f.replace(/.*-(\d+)\.bin$/, '$1') + '#' + x.index); } }
  start = Math.min(start, s[0]?.t ?? Infinity);
  const t0 = s[0]?.t ?? 0, sec = t => ((t - t0) / (t0 > 1e14 ? 1e6 : t0 > 1e11 ? 1e3 : 1));
  const note = (rule, i, why) => { (bad[rule] ??= []).push({ f: f.replace(/.*-(\d+)\.bin$/, '$1'), i, at: +sec(s[i].t).toFixed(1), t: s[i].t, why }); };
  for (const [rule, ok] of Object.entries(state)) for (let i = 0; i < s.length; i++) {
    let good; try { good = ok(s[i].s); } catch (e) { note(rule, i, 'throws ' + e.message); break; }
    if (good) continue;
    let j = i; while (j < s.length && sec(s[j].t) - sec(s[i].t) <= 1 && !ok(s[j].s)) j++;
    if (j < s.length && !ok(s[j].s)) { note(rule, i, JSON.stringify({ last: s[i].s.last, act: s[i].s.act?.k, over: s[i].s.over, faint: s[i].s.faint, refs: s[i].s.refs, unnamed: s[i].s.unnamed, dup: s[i].s.dup, dlg: s[i].s.dlg.map(d => d.n), lists: s[i].s.lists.map(l => l.n + l.rect) }).slice(0, 500)); }
    i = j;
  }
  for (const [rule, r] of Object.entries(step)) for (let i = 1; i < s.length; i++) {
    const a = s[i - 1].s, b = s[i].s; let j = i;
    try { if (clean(rule, a) || r.when && !r.when(a, b)) continue; reach[rule] = (reach[rule] ?? 0) + 1; if (r.ok(a, b, b)) continue;
      if (!r.now) { while (j < s.length && sec(s[j].t) - sec(s[i].t) <= 1 && !r.ok(a, b, s[j].s)) j++; if (j >= s.length || r.ok(a, b, s[j].s)) continue; }
    } catch (e) { note(rule, i, 'throws ' + e.message); continue; }
    note(rule, i, JSON.stringify({ last: b.last, was: a.act?.k, now: b.act?.k, then: s[j].s.act?.k, outs: [a.outs, b.outs], lists: [a.lists.map(l => l.opts.map(o => (o.act ? '>' : '') + o.t).slice(0, 9)), b.lists.map(l => l.opts.map(o => (o.act ? '>' : '') + o.t).slice(0, 9))], dlg: [a.dlg.length, b.dlg.length, s[j].s.dlg.length], checks: s[j].s.checks.filter(c => c.r === "radio").map(c => (c.foc ? ">" : "") + c.n.slice(0, 12) + (c.on ? "*" : "") + (c.dis ? "!" : "") + c.g), combos: [a.combos.map(c => c.val), s[j].s.combos.map(c => c.val)] }).slice(0, 900));
  }
}
if (process.env.SAMPLE) console.log('SAMPLE', sample);
console.log(`PAGE ${page} runs=${files.length} states=${states}`);
for (const [n, l] of Object.entries(own)) console.log(`OWN ${page} ${n} n=${l.length} ${l.slice(0, 4)}`);
console.log(`REACH ${page} ` + JSON.stringify(reach));
for (const [rule, l] of Object.entries(bad)) { console.log(`BAD ${page} ${rule} n=${l.length} runs=${new Set(l.map(x => x.f)).size} first=${Math.min(...l.map(x => x.at))} wall=${((Math.min(...l.map(x => x.t)) - start) / 1e6).toFixed(1)}`); for (const x of l.slice(0, Number(process.env.SHOW ?? 2))) console.log(`  @run${x.f}#${x.i} ${x.at}s ${x.why}`); }
