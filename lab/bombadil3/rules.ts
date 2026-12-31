// Component rules of round two. Pure functions over two or three states, so the
// same code runs inside Bombadil and in the counter that says how often each
// rule was reached. `a` is before the action, `b` right after it, `c` any state
// up to a second later (for rules that wait for an animation).
import type { S } from "./snapshot.ts";
export type Rule = { doc: string; when?: (a: S, b: S) => boolean; ok: (a: S, b: S, c: S) => boolean; now?: boolean };

const K = { tab: 9, enter: 13, esc: 27, space: 32, end: 35, home: 36, left: 37, up: 38, right: 39, down: 40, back: 8, del: 46 };
const last = (b: S) => b.last as any;
const key = (b: S, ...codes: number[]) => last(b)?.t === "PressKey" && codes.includes(last(b).c) && !last(b).ctrl;
const plain = (b: S, ...codes: number[]) => key(b, ...codes) && !last(b).shift;
const click = (b: S) => last(b)?.t === "Click";
const inside = (r: number[], p: any, slack = 0) => p.x > r[0] - slack && p.x < r[2] + slack && p.y > r[1] - slack && p.y < r[3] + slack;
const hit = <T extends { rect: number[] }>(list: T[], b: S) => list.filter(x => inside(x.rect, last(b))).sort((p, q) => (p.rect[2] - p.rect[0]) * (p.rect[3] - p.rect[1]) - (q.rect[2] - q.rect[0]) * (q.rect[3] - q.rect[1]))[0];
const by = <T extends { k: string }>(list: T[], k: string | undefined) => list.find(x => x.k === k);
const kept = (x: Record<string, string>, y: Record<string, string>) => Object.keys(x).every(k => y[k] === undefined || y[k] === x[k]);
const same = (x: unknown, y: unknown) => JSON.stringify(x) === JSON.stringify(y);
const layers = (s: S) => s.dlg.length + s.lists.filter(l => l.pop).length;
const btn = (a: S, b: S) => (click(b) ? hit(a.buttons.filter(x => x.top), b) : key(b, K.enter, K.space) ? a.buttons.find(x => x.foc) : undefined);
const quiet = (b: S) => ["Wait", "Hover", "Scroll", "SetViewport"].includes(last(b)?.t);
const num = (s: string | undefined) => (s !== undefined && /^\d+$/.test(s.trim()) ? Number(s) : null);
const list = (s: S) => s.lists.find(l => l.opts.some(o => o.act)) ?? s.lists[0];
const live = (l: S["lists"][number]) => l.opts.filter(o => !o.dis);
const actOf = (s: S) => list(s)?.opts.find(o => o.act)?.t;
const pickedOpt = (a: S, b: S) => list(a).opts.find(o => o.t === last(b).n) ?? list(a).opts.filter(o => String(last(b).n).startsWith(o.t)).sort((p, q) => q.t.length - p.t.length)[0];
const usable = (s: S) => s.lists.length === 1 && !list(s).busy && new Set(list(s).opts.map(o => o.t)).size === list(s).opts.length && list(s).opts.length < 40;
const combo = (s: S) => s.combos.find(c => c.foc);
const strict = (s: S) => s.page.startsWith("combobox") || !(s.combos.find(c => c.foc) ?? s.combos.find(c => c.exp))?.text;
const moved = (a: S, c: S, k: string) => !strict(a) && (by(a.combos, k)?.val !== by(c.combos, k)?.val || !kept(a.outs, c.outs));
const isWait = (b: S) => ["Wait"].includes(last(b)?.t);
const sameView = (a: S, b: S) => a.vw === b.vw;
const field = (s: S) => s.fields.find(f => f.foc);

// Already so on a clean main, seen while tuning: kept out so that only a new
// failure counts.
const known: Record<string, string[]> = { noSidewaysScroll: ["selection-controls.html?pagination"], chipRemoveRemovesIt: ["chip-input.html?mode=layout-long", "chip-input.html?mode=normal", "chip-input.html"], textIsReadable: ["chart-details.html?mode=select"], arrowMovesToNextEnabled: ["media-preview.html"] };
export const clean = (rule: string, s: S) => !!known[rule]?.includes(s.page);

// Rules about one state; they may take a second to settle.
export const state: Record<string, (s: S) => boolean> = {
  noSidewaysScroll: s => s.over <= 1,
  uniqueIds: s => !s.dup.length,
  controlsAreNamed: s => !s.unnamed.length,
  referencesExist: s => !s.refs.length,
  focusNeverHidden: s => !s.act || !s.act.hid,
  focusNeverOnDisabled: s => !s.act || !s.act.dis || s.act.r === "option" || s.act.r === "tab",
  modalHoldsFocus: s => !s.dlg.some(d => d.modal) || (!!s.act && (s.act.dlg >= 0 || s.portal)),
  focusInTopDialog: s => s.dlg.filter(d => d.modal).length < 2 || !s.act || s.act.dlg === s.dlg.length - 1 || s.portal,
  dialogInsideScreen: s => s.dlg.filter(d => d.modal).every(d => d.rect[0] >= -1 && d.rect[2] <= s.vw + 1 && d.rect[1] >= -1),
  popupInsideScreen: s => s.lists.filter(l => l.pop).every(l => l.rect[0] >= -1 && l.rect[2] <= s.vw + 1 && l.rect[1] >= -1),
  textIsReadable: s => !s.faint.length,
  activeOptionExists: s => s.act?.ad !== false,
  disabledOptionNeverActive: s => s.lists.every(l => !l.opts.some(o => o.act && o.dis)),
  expandedMatchesList: s => s.combos.every(c => !c.text || !c.foc || !c.exp || s.lists.length > 0),
  oneChoicePerSelect: s => s.lists.every(l => !/listbox/.test(l.k) || l.opts.filter(o => o.sel).length <= 1),
  oneTabSelected: s => [...new Set(s.tabs.map(t => t.g))].every(g => s.tabs.filter(t => t.g === g && t.sel).length === 1),
  selectedTabShowsPanel: s => s.tabs.every(t => t.panel === null || t.panel === t.sel),
  splitterInRange: s => s.seps.every(p => p.now >= p.min && p.now <= p.max),
  oneRadioPerGroup: s => [...new Set(s.checks.filter(c => c.r === "radio").map(c => c.g + c.gn))].every(g => s.checks.filter(c => c.r === "radio" && c.g + c.gn === g && c.on).length <= 1),
  oneCurrentPage: s => s.outs["Current page"] === undefined || (cur => cur.length === 1 && cur[0].n.endsWith(` ${s.outs["Current page"]}`) || (cur.length === 0 && !s.buttons.some(b => b.n.endsWith(` ${s.outs["Current page"]}`))))(s.buttons.filter(b => b.cur === "page")),
  oneCurrentStep: s => s.buttons.filter(b => b.cur === "step").length <= 1,
  onePlayer: s => s.playing.length <= 1,
  chartMarksFollowPins: s => s.charts.every(c => !c.pin || !c.pinText || s.charts.every(o => !o.pinText || o.pinText === c.pinText || o.id.replace(/\d+$/, "") !== c.id.replace(/\d+$/, ""))),
  chartDragSelects: s => s.drags < 4,
  rangesAreOrdered: s => s.outs["window.selections"] === undefined || JSON.parse(s.outs["window.selections"]).every((r: any) => r.from <= r.to),
  popupBottomInsideScreen: s => s.lists.filter(l => l.pop).every(l => l.rect[3] <= s.vh + 1),
  dialogBottomInsideScreen: s => s.dlg.filter(d => d.modal).every(d => d.rect[3] <= s.vh + 1 && d.rect[1] >= -1),
  chosenIsNeverDisabled: s => !s.page.startsWith("chart-details") || !s.buttons.some(b => b.dis && b.n === `Option ${s.outs.Selected}`),
  sidebarSaysWhatItIs: s => !s.side || s.vw < 1024 || !s.side.vis || s.buttons.filter(b => /sidebar|navigation/i.test(b.n) && b.exp !== null && !b.pop).every(b => (b.exp === "true") === !s.side!.coll),
  pauseMeansPlaying: s => !s.media || s.media2 === s.playing.length,
  disabledLinksHaveNoAddress: s => !s.deadLinks,
  phonePagesFit: s => s.vw < 390 || s.over <= 1,
  uniqueChips: s => new Set(s.chips).size === s.chips.length,
};

// Rules about what one action does.
export const step: Record<string, Rule> = {
  // Dialogs and layers
  escapeClosesTheTopLayer: { doc: "Escape closes one layer: the list first, then the dialog", when: (a, b) => plain(b, K.esc) && layers(a) > 0 && !!a.act && (a.act.dlg >= 0 || a.portal || !!combo(a)?.exp), ok: (a, b, c) => layers(c) < layers(a) },
  escapeClosesOnlyOne: { doc: "Escape in a list or nested dialog keeps the dialog under it", now: true, when: (a, b) => plain(b, K.esc) && a.dlg.length > 0 && layers(a) > 1 && !a.dlg.some(d => /command/i.test(d.n)), ok: (a, b) => b.dlg.length >= a.dlg.length - (a.lists.some(l => l.pop) ? 0 : 1) },
  closingKeepsFocus: { doc: "When a dialog closes, focus goes back to a control", when: (a, b) => a.began && a.dlg.length > b.dlg.length && (key(b, K.esc, K.enter, K.space) || click(b)), ok: (a, b, c) => !!c.act },
  keysNeverDropFocus: { doc: "A key that acts on a control leaves focus on some control", when: (a, b) => key(b, K.enter, K.space, K.del, K.back, K.esc, K.up, K.down, K.home, K.end, K.left, K.right) && !!a.act && a.hash === b.hash && a.began, ok: (a, b, c) => !!c.act },
  dialogOpensWithFocus: { doc: "A dialog that opens takes focus", when: (a, b) => b.dlg.length > a.dlg.length, ok: (a, b, c) => c.dlg.length <= a.dlg.length || (!!c.act && (c.act.dlg >= 0 || c.portal)) },
  // Lists: combobox, select, menu
  arrowMovesToNextEnabled: { doc: "Arrow keys go to the next enabled option", when: (a, b) => plain(b, K.down, K.up) && usable(a) && /option|combobox|listbox|menu/.test(a.act?.r ?? "") && !!actOf(a) && usable(b) && same(list(a).opts.map(o => o.t), list(b).opts.map(o => o.t)), ok: (a, b, c) => {
    const o = live(list(a)), at = o.findIndex(x => x.act), to = at + (last(b).c === K.down ? 1 : -1), now = actOf(c); return now === o[to]?.t || (to < 0 || to >= o.length) && (now === o[(to + o.length) % o.length]?.t || now === o[at].t || now === undefined); } },
  arrowOpensOrActivates: { doc: "Arrow down in a combobox opens its list with an option active", when: (a, b) => plain(b, K.down) && !!combo(a) && strict(a) && !combo(a)!.dis && !combo(a)!.ro && !a.lists.length, ok: (a, b, c) => c.lists.length > 0 },
  enterPicksTheActive: { doc: "Enter picks the active option and closes the list", when: (a, b) => plain(b, K.enter) && usable(a) && !!combo(a) && !!combo(a)!.exp && list(a).opts.some(o => o.act && !o.dis), ok: (a, b, c) => { const v = by(c.combos, combo(a)!.k)?.val, t = actOf(a)!; return v === undefined || moved(a, c, combo(a)!.k) || v === t || v.includes(t) || t.includes(v) && v !== combo(a)!.val || JSON.stringify(c.outs).includes(t) || !same(a.chips, c.chips); } },
  enterClosesTheList: { doc: "Picking an option closes the list", when: (a, b) => plain(b, K.enter) && usable(a) && !!list(a).pop && list(a).opts.some(o => o.act && !o.dis), ok: (a, b, c) => !c.lists.some(l => l.k === list(a).k) || !same(list(a).opts.map(o => o.t), list(c)?.opts.map(o => o.t)) },
  clickPicksThatOption: { doc: "A click on an option picks that option", when: (a, b) => click(b) && last(b).role === "option" && usable(a) && a.combos.filter(c => c.exp).length === 1, ok: (a, b, c) => { const t = pickedOpt(a, b); const v = by(c.combos, a.combos.find(x => x.exp)!.k)?.val; return !t || moved(a, c, a.combos.find(x => x.exp)!.k) || t.dis || v === undefined || v.includes(t.t) || JSON.stringify(c.outs).includes(t.t) || !same(a.chips, c.chips); } },
  disabledOptionPicksNothing: { doc: "A disabled option can not be picked", now: true, when: (a, b) => click(b) && usable(a) && !!pickedOpt(a, b)?.dis && last(b).role === "option", ok: (a, b) => kept(a.outs, b.outs) },
  escapeCommitsNothing: { doc: "Escape changes no value", now: true, when: (a, b) => plain(b, K.esc) && !!a.act, ok: (a, b) => kept(a.outs, b.outs) && same(a.checks.map(c => c.on), b.checks.length === a.checks.length ? b.checks.map(c => c.on) : a.checks.map(c => c.on)) },
  filterKeepsOnlyMatches: { doc: "Typing shows only options that hold the text", when: (a, b) => last(b)?.t === "TypeText" && !!combo(b)?.text && !!combo(b)?.exp && usable(b) && /^[a-z_ ]{2,}$/i.test(combo(b)!.val), ok: (a, b, c) => { const v = combo(c)?.val.toLowerCase(); return !v || !c.lists.length || list(c).opts.length < 8 || list(c).opts.some(o => o.t.toLowerCase().includes(v)); } },
  typingKeepsTheText: { doc: "Typed text lands in the focused field", when: (a, b) => last(b)?.t === "TypeText" && !!field(a) && !field(a)!.dis && !field(a)!.ro && field(a)!.type !== "number" && field(a)!.s === field(a)!.val.length && last(b).text.length < 20, ok: (a, b, c) => { const v = by(c.fields, field(a)!.k)?.val; return v === undefined || v.replace(/\s/g, "").includes(String(last(b).text).replace(/\s/g, "")) || !same(a.outs, c.outs) || !same(a.chips, c.chips); } },
  // Written after round two, one for each bug it let through
  reopenShowsThePicked: { doc: "Reopening a list starts on the picked option", when: (a, b) => strict(a) && !a.lists.length && usable(b) && !!combo(b) && list(b).opts.some(o => o.t === combo(b)!.val), ok: (a, b, c) => { const l = list(c), v = combo(c)?.val; return !l || !v || !l.opts.some(o => o.t === v) || actOf(c) === v; } },
  shiftTabPicksNothing: { doc: "Shift+Tab leaves the list and picks nothing", when: (a, b) => last(b)?.t === "PressKey" && last(b).c === K.tab && last(b).shift && a.lists.length > 0, ok: (a, b, c) => kept(a.outs, c.outs) && same(a.chips, c.chips) },
  escapeLeavesNoDraft: { doc: "Escape out of the expression editor empties the field", when: (a, b) => a.page.startsWith("filter-input") && plain(b, K.esc) && b.chips.length > a.chips.length, ok: (a, b, c) => !combo(c) || combo(c)!.val === "" },
  focusReturnsToTheOpener: { doc: "Closing a dialog gives focus back to what opened it", when: (a, b) => a.began && a.dlg.length === b.dlg.length + 1 && !!b.back && !b.lists.length && (plain(b, K.esc) || /close|restore|cancel/i.test(btn(a, b)?.n ?? "")), ok: (a, b, c) => !by(c.buttons, b.back) || c.act?.k === b.back },
  resizingKeepsTheRows: { doc: "Resizing a pane pushes no neighbour to another line", when: (a, b) => a.tops.length > 0 && a.vw === b.vw && (last(b)?.t === "MouseDrag" && a.seps.some(s => inside(s.rect, last(b).from, 4)) || key(b, K.left, K.right, K.home, K.end) && a.seps.some(s => s.foc)), ok: (a, b, c) => { const rows = (s: S) => JSON.stringify(s.tops.map(([id, t]) => [id, s.tops.filter(x => Math.abs(x[1] - t) < 4).map(x => x[0]).sort()])); return rows(a) === rows(c); } },
  paneActionsWork: { doc: "A button in a pane header answers the mouse", when: (a, b) => a.tops.length > 0 && click(b) && !!btn(a, b) && !btn(a, b)!.dis && /menu|more|open|action/i.test(btn(a, b)!.n), ok: (a, b, c) => !kept(a.outs, c.outs) || layers(c) !== layers(a) || c.act?.k === btn(a, b)!.k },
  searchStartsEmpty: { doc: "A list that opens again has an empty search", when: (a, b) => b.combos.concat().some(c => /^(filter|search)/i.test(c.n) && c.text && !by(a.combos, c.k)), ok: (a, b, c) => b.combos.filter(x => /^(filter|search)/i.test(x.n) && x.text && !by(a.combos, x.k)).every(x => x.val === "") },
  phonePickClosesEverything: { doc: "On a phone, choosing a value closes the switcher", when: (a, b) => a.page.startsWith("scope-switcher") && a.vw < 640 && a.dlg.length > 0 && a.lists.length > 0 && (click(b) && last(b).role === "option" || plain(b, K.enter) && !!list(a).opts.some(o => o.act)), ok: (a, b, c) => c.dlg.length === 0 },
  escapeResetsTheEditFirst: { doc: "Escape right after typing keeps the popover open", when: (a, b) => a.page.startsWith("time-range") && plain(b, K.esc) && b.prev === "TypeText" && a.act?.dlg === 0 && !!field(a), ok: (a, b, c) => c.dlg.length === a.dlg.length },
  draftsSurviveTheZoneView: { doc: "Going to the time zones and back keeps what was typed", when: (a, b) => a.page.startsWith("time-range") && a.dlg.length > 0 && b.dlg.length === a.dlg.length && b.outs["window.zones"] === a.outs["window.zones"] && b.fields.some(f => !by(a.fields, f.k) && b.draft[f.k] !== undefined), ok: (a, b) => b.fields.filter(f => !by(a.fields, f.k) && b.draft[f.k] !== undefined).every(f => f.val === b.draft[f.k]) },
  goodFileClearsTheError: { doc: "An accepted file clears the old error", when: (a, b) => last(b)?.t === "SetFileInputFiles" && a.outs.Files !== undefined && last(b).files.every((f: string) => /\.(txt|png)$/.test(f)) && last(b).files.length === 1, ok: (a, b, c) => !c.fileErr },
  onlySubmitButtonsSubmit: { doc: "No other button submits the form", when: (a, b) => a.outs.Submissions !== undefined && !!btn(a, b) && !/submit|save|search|check/i.test(btn(a, b)!.n) && !a.lists.length, ok: (a, b, c) => a.outs.Submissions === c.outs.Submissions },
  submitHidesThePassword: { doc: "Submitting hides a revealed password", when: (a, b) => a.page.startsWith("password") && !!btn(a, b)?.sub, ok: (a, b, c) => !c.buttons.some(x => /^hide/i.test(x.n) && x.pr !== null || /^hide/i.test(x.n)) },
  logStaysAtTheEnd: { doc: "A log at its end follows new lines", when: (a, b) => !!a.log && a.log.max - a.log.top < 8 && /^append/i.test(btn(a, b)?.n ?? ""), ok: (a, b, c) => !c.log || c.log.max - c.log.top < 8 || c.checks.some(x => x.n === "Follow" && !x.on) },
  sheetClosesOnNavigation: { doc: "Choosing a destination closes the sheet", when: (a, b) => a.page.startsWith("app-shell") && a.dlg.length > 0 && click(b) && !!hit(a.buttons.filter(x => x.a && x.top), b), ok: (a, b, c) => c.dlg.length < a.dlg.length },
  leavingClearsTheMarker: { doc: "Moving off a chart clears its marker line", when: (a, b) => a.charts.length > 0 && last(b)?.t === "Hover" && !a.charts.some(c => inside(c.rect, last(b))) && !a.charts.some(c => c.pin) && !/application|img/.test(a.act?.r ?? ""), ok: (a, b, c) => c.charts.every(x => x.mark === 0) },
  splitterLetsGo: { doc: "A splitter moves only while it is dragged", when: (a, b) => a.vw === b.vw && a.seps.length > 0 && ["Hover", "Wait", "Click"].includes(last(b)?.t), ok: (a, b, c) => a.seps.every(s => !by(c.seps, s.k) || by(c.seps, s.k)!.now === s.now) },
  // Values
  countersStepByOne: { doc: "One action raises a counter by one at most, and never lowers it", now: true, when: (a, b) => Object.keys(a.outs).some(k => num(a.outs[k]) !== null) && (click(b) || last(b)?.t === "PressKey"), ok: (a, b) => Object.keys(a.outs).every(k => { const x = num(a.outs[k]), y = num(b.outs[k]); return x === null || y === null || k === "Current page" || /container|value|format|^selected|scope/i.test(k) || (y - x <= 1 && y >= x); }) },
  jsonCountersStepByOne: { doc: "One action is one change event", now: true, when: (a, b) => a.outs["window.changes"]?.startsWith("{") === true && (click(b) || last(b)?.t === "PressKey"), ok: (a, b) => { const x = JSON.parse(a.outs["window.changes"]), y = JSON.parse(b.outs["window.changes"] ?? "{}"); return Object.keys(x).every(k => typeof x[k] !== "number" || (y[k] - x[k] <= 1 && y[k] >= x[k])); } },
  idleChangesNothing: { doc: "Waiting, hovering, scrolling and resizing change no value", now: true, when: (a, b) => quiet(b) && Object.keys(a.outs).length > 0, ok: (a, b) => Object.keys(a.outs).every(k => b.outs[k] === undefined || a.outs[k] === b.outs[k] || /tick|time|clock|live|log|hover|visible/i.test(k)) },
  disabledDoesNothing: { doc: "A disabled control does nothing", now: true, when: (a, b) => click(b) && !!hit([...a.buttons.filter(x => x.top), ...a.checks], b)?.dis, ok: (a, b) => kept(a.outs, b.outs) && same(a.checks.map(c => c.on), b.checks.map(c => c.on)) && a.dlg.length === b.dlg.length },
  disabledFieldsNeverChange: { doc: "Disabled and read-only fields keep their value", now: true, when: a => a.fields.some(f => f.dis || f.ro), ok: (a, b) => a.fields.filter(f => f.dis || f.ro).every(f => { const g = by(b.fields, f.k); return !g || g.val === f.val || !(g.dis || g.ro); }) },
  // Choices
  checkTogglesItself: { doc: "A click or Space flips that box and no other", when: (a, b) => { const t = click(b) ? hit(a.checks.filter(c => c.r !== "radio"), b) : plain(b, K.space) ? a.checks.find(c => c.foc && c.r !== "radio") : undefined; return !!t && !t.dis && a.dlg.length === b.dlg.length && !a.lists.length; }, ok: (a, b, c) => { const t = (click(b) ? hit(a.checks.filter(x => x.r !== "radio"), b) : a.checks.find(x => x.foc))!; const n = by(c.checks, t.k); return !n || n.on !== t.on; } },
  switchHidesItsControls: { doc: "A row that is switched off disables what is in it", when: (a, b) => { const t = click(b) ? hit(a.checks.filter(c => c.r === "switch"), b) : undefined; return !!t && t.on && a.outs["window.changes"] === undefined && /watermark/i.test(t.n); }, ok: (a, b, c) => c.buttons.filter(x => /^(Reset|Save)$/.test(x.n)).every(x => x.dis || a.checks.filter(k => /watermark/i.test(k.n) && k.on).length > 1) },
  radioArrowMoves: { doc: "Arrow keys in a radio group go to the next enabled radio", when: (a, b) => plain(b, K.down, K.up, K.left, K.right) && a.checks.some(c => c.foc && c.r === "radio" && !c.dis) && (() => { const f = a.checks.find(c => c.foc)!; return a.checks.filter(c => c.r === "radio" && c.g === f.g && c.gn === f.gn && !c.dis).length > 1; })(), ok: (a, b, c) => { const f = a.checks.find(x => x.foc)!, n = c.checks.find(x => x.foc); return !!n && n.r === "radio" && n.g === f.g && !n.dis && n.k !== f.k; } },
  radioClickChooses: { doc: "A click chooses that radio", when: (a, b) => click(b) && (t => !!t && !t.dis)(hit(a.checks.filter(c => c.r === "radio"), b)), ok: (a, b, c) => by(c.checks, hit(a.checks.filter(x => x.r === "radio"), b)!.k)?.on !== false },
  tabClickSelects: { doc: "A click selects that tab", when: (a, b) => click(b) && last(b).role === "tab" && a.tabs.some(t => t.n === last(b).n && !t.dis), ok: (a, b, c) => c.tabs.some(t => t.n === last(b).n && t.sel) || !c.tabs.length },
  tabArrowMoves: { doc: "Arrow keys move between tabs and skip disabled ones", when: (a, b) => plain(b, K.left, K.right) && a.tabs.some(t => t.foc) && a.tabs.filter(t => t.g === a.tabs.find(x => x.foc)!.g && !t.dis).length > 1, ok: (a, b, c) => { const f = a.tabs.find(t => t.foc)!, n = c.tabs.find(t => t.foc); return !!n && n.g === f.g && !n.dis && n.k !== f.k; } },
  // Buttons
  disclosureToggles: { doc: "A disclosure button flips aria-expanded", when: (a, b) => { const x = btn(a, b); return !!x && !x.dis && (x.exp === "true" || x.exp === "false") && !x.pop && a.dlg.length === b.dlg.length; }, ok: (a, b, c) => { const x = btn(a, b)!, n = by(c.buttons, x.k); return !n || n.exp !== x.exp; } },
  popupButtonOpens: { doc: "A menu or dialog button opens its layer", when: (a, b) => { const x = btn(a, b); return !!x && !x.dis && !!x.pop && x.exp !== "true" && (layers(a) === 0 || a.dlg.length === 1 && a.dlg[0].modal && a.act?.dlg === 0 && layers(a) === 1 && !a.lists.length); }, ok: (a, b, c) => layers(c) > layers(a) },
  pressedToggles: { doc: "A pressed button changes state", when: (a, b) => { const x = btn(a, b); return !!x && !x.dis && x.pr !== null; }, ok: (a, b, c) => { const x = btn(a, b)!, n = by(c.buttons, x.k); return !n || n.pr !== x.pr || a.buttons.filter(y => y.pr === "true").length <= 1; } },
  closeButtonCloses: { doc: "A Close or Cancel button in a dialog closes it", when: (a, b) => { const x = btn(a, b); return !!x && !x.dis && /^(close|cancel)\b/i.test(x.n) && a.dlg.length > 0 && a.act !== null; }, ok: (a, b, c) => c.dlg.length < a.dlg.length || layers(c) < layers(a) || !by(c.buttons, btn(a, b)!.k) },
  pageButtonGoes: { doc: "A page button goes to that page", when: (a, b) => a.outs["Current page"] !== undefined && /page (\d+)$/i.test(btn(a, b)?.n ?? ""), ok: (a, b, c) => c.outs["Current page"] === /(\d+)$/.exec(btn(a, b)!.n)![1] },
  previousAndNextPage: { doc: "Previous and next move one page", when: (a, b) => a.outs["Current page"] !== undefined && /^(go to )?(previous|next)/i.test(btn(a, b)?.n ?? "") && !btn(a, b)!.dis, ok: (a, b, c) => Number(c.outs["Current page"]) - Number(a.outs["Current page"]) === (/next/i.test(btn(a, b)!.n) ? 1 : -1) },
  plainButtonsDoNotSubmit: { doc: "Only a submit button or Enter in a form submits", now: true, when: (a, b) => a.outs.Submissions !== undefined && click(b) && !hit(a.buttons.filter(x => x.top), b)?.sub, ok: (a, b) => a.outs.Submissions === b.outs.Submissions },
  submitSubmitsOnce: { doc: "The submit button submits once", when: (a, b) => a.outs.Submissions !== undefined && !!btn(a, b)?.sub && !btn(a, b)!.dis && !a.lists.length && !a.fields.some(f => f.inv), ok: (a, b, c) => Number(c.outs.Submissions) === Number(a.outs.Submissions) + 1 },
  listEnterDoesNotSubmit: { doc: "Enter that picks an option does not submit the form", now: true, when: (a, b) => a.outs.Submissions !== undefined && plain(b, K.enter) && !!list(a)?.opts.some(o => o.act), ok: (a, b) => a.outs.Submissions === b.outs.Submissions },
  // Splitters and sidebars
  splitterArrows: { doc: "Arrow keys move a focused splitter the right way", when: (a, b) => plain(b, K.left, K.right) && a.seps.some(s => s.foc && !s.dis && s.v !== "horizontal"), ok: (a, b, c) => { const s = a.seps.find(x => x.foc)!, n = by(c.seps, s.k); return !n || n.now !== s.now || (s.now <= s.min || s.now >= s.max); } },
  splitterLeftAndRight: { doc: "Left and right move a splitter opposite ways, Home and End go to its ends", now: true, when: (a, b) => plain(b, K.home, K.end) && a.seps.some(s => s.foc && !s.dis), ok: (a, b) => { const s = a.seps.find(x => x.foc)!, n = by(b.seps, s.k); return !n || n.now === s.min || n.now === s.max || n.now !== s.now; } },
  splitterDrags: { doc: "Dragging a splitter changes its size", when: (a, b) => last(b)?.t === "MouseDrag" && Math.abs(last(b).to.x - last(b).from.x) > 100 && a.seps.some(s => !s.dis && s.v !== "horizontal" && inside(s.rect, last(b).from, 4)), ok: (a, b, c) => { const s = a.seps.find((x: any) => inside(x.rect, last(b).from, 4))!, n = by(c.seps, s.k); return !n || n.now !== s.now || s.now <= s.min || s.now >= s.max; } },
  sidebarToggles: { doc: "The sidebar button collapses and opens the sidebar", when: (a, b) => { const x = btn(a, b); return !!a.side && !!x && !x.dis && /(collapse|expand|toggle|hide|show|open|close).*(sidebar|navigation)/i.test(x.n); }, ok: (a, b, c) => a.side!.coll !== c.side?.coll || a.side!.vis !== c.side?.vis || a.side!.w !== c.side?.w || a.dlg.length !== c.dlg.length },
  // Fields
  passwordRevealKeepsValue: { doc: "Showing a password keeps the value and flips the type", when: (a, b) => /password|secret|token|key/i.test(btn(a, b)?.n ?? "") && /^(show|hide|reveal)/i.test(btn(a, b)!.n) && !btn(a, b)!.dis, ok: (a, b, c) => { const pick = (s: S) => s.fields.filter(f => f.type === "password" || f.type === "text"); return a.fields.length !== c.fields.length || (same(pick(a).map(f => f.val), pick(c).map(f => f.val)) && !same(a.fields.map(f => f.type), c.fields.map(f => f.type))); } },
  chipRemoveRemovesIt: { doc: "Remove takes that chip away", when: (a, b) => /^remove /i.test(btn(a, b)?.n ?? "") && a.chips.length > 0 && !btn(a, b)!.dis, ok: (a, b, c) => c.chips.length === a.chips.length - 1 },
  clearEmpties: { doc: "A Clear button empties its field", when: (a, b) => /^clear/i.test(btn(a, b)?.n ?? "") && !btn(a, b)!.dis && (a.fields.some(f => f.val) || a.chips.length > 0), ok: (a, b, c) => JSON.stringify(c.fields.map(f => f.val)).length < JSON.stringify(a.fields.map(f => f.val)).length || c.chips.length < a.chips.length || !same(a.outs, c.outs) },
  toolbarEditsTheText: { doc: "A formatting button changes the text", when: (a, b) => /^(bold|italic|code|link|heading|list|bulleted|numbered|quote)/i.test(btn(a, b)?.n ?? "") && !btn(a, b)!.dis && a.fields.length > 0, ok: (a, b, c) => !same(a.fields.map(f => f.val), c.fields.map(f => f.val)) },
  filesGoThroughTheFilter: { doc: "Accepted files arrive once, others are rejected once", when: (a, b) => last(b)?.t === "SetFileInputFiles" && a.outs.Files !== undefined, ok: (a, b, c) => { const good = last(b).files.filter((f: string) => /\.(txt|png)$/.test(f)); return good.length ? Number(c.outs["File calls"]) === Number(a.outs["File calls"]) + 1 : Number(c.outs.Rejections) === Number(a.outs.Rejections) + 1; } },
  // Charts, logs, media
  chartClickPins: { doc: "A click on a chart pins that point, in every chart of the group", when: (a, b) => click(b) && a.dlg.length === 0 && a.charts.some(c => !c.sel && c.pin === 0 && inside(c.rect, last(b), -12)), ok: (a, b, c) => c.charts.some(x => x.pin > 0) || c.dlg.length > 0 },
  chartEscapeUnpins: { doc: "Escape clears a pinned point", when: (a, b) => plain(b, K.esc) && a.charts.some(c => c.pin) && /chart|application|img|group/i.test(a.act?.r ?? ""), ok: (a, b, c) => !c.charts.some(x => x.pin) },
  logKeepsYourPlace: { doc: "A log you scrolled back in stays where you left it", now: true, when: (a, b) => isWait(b) && !!a.log && !!b.log && a.log.max - a.log.top > 60 && sameView(a, b), ok: (a, b) => Math.abs(a.log!.top - b.log!.top) < 4 || b.log!.max < a.log!.max },
  logFollowsTheEnd: { doc: "A log at its end follows new lines", when: (a, b) => isWait(b) && !!a.log && a.log.max > 0 && a.log.max - a.log.top < 4 && sameView(a, b), ok: (a, b, c) => !c.log || c.log.max - c.log.top < 60 },
  playPlays: { doc: "Play starts that sound and pause stops it", when: (a, b) => a.media && /^(play|pause)\b/i.test(btn(a, b)?.n ?? "") && !btn(a, b)!.dis, ok: (a, b, c) => !same(a.playing, c.playing) },
  closingStopsTheSound: { doc: "Closing the preview stops the sound", when: (a, b) => a.dlg.length > b.dlg.length && a.playing.some(p => a.dlg.some(d => d.n.toLowerCase().includes(String(p).toLowerCase()))), ok: (a, b, c) => c.playing.length === 0 },
  expandShowsOnePane: { doc: "Expand opens the panel and closing brings every panel back", when: (a, b) => /^(expand|restore|exit|minimi)/i.test(btn(a, b)?.n ?? "") && a.panes.length > 0, ok: (a, b, c) => !same(a.dlg.length, c.dlg.length) || !same(a.panes, c.panes) || !same(a.buttons.map(x => x.n), c.buttons.map(x => x.n)) },
  resizeKeepsState: { doc: "Changing the width keeps fields, checks and tabs", now: true, when: (a, b) => last(b)?.t === "SetViewport", ok: (a, b) => a.fields.every(f => { const g = by(b.fields, f.k); return !g || g.val === f.val; }) && a.checks.every(f => { const g = by(b.checks, f.k); return !g || g.on === f.on; }) },
};
