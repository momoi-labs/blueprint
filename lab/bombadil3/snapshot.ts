// What the rules look at, read from the page in every state. Observes only.
export type Opt = { t: string; sel: boolean; dis: boolean; act: boolean };
export function snapshot({ document, window, lastAction }: any) {
  const w = window as any, d = document as Document, root = d.documentElement;
  const cut = (s: string | null | undefined, n = 60) => (s ?? "").replace(/\s+/g, " ").trim().slice(0, n);
  const shown = (e: Element | null) => !!e && (e as any).checkVisibility({ visibilityProperty: true, opacityProperty: true });
  const all = (sel: string, from: ParentNode = d) => [...from.querySelectorAll(sel)] as HTMLElement[];
  const byIds = (ids: string | null) => (ids ?? "").split(" ").map(id => d.getElementById(id)?.textContent ?? "").join(" ");
  const name = (e: Element | null): string => {
    if (!e) return "";
    const labels = (e as HTMLInputElement).labels;
    if (e.tagName === "INPUT" && ["button", "submit", "reset"].includes((e as any).type)) return cut((e as any).value);
    return cut(e.getAttribute("aria-label") || (e.getAttribute("aria-labelledby") && byIds(e.getAttribute("aria-labelledby"))) || (labels?.length ? [...labels].map(l => l.textContent).join(" ") : "")
      || (["INPUT", "TEXTAREA"].includes(e.tagName) ? e.getAttribute("placeholder") : e.textContent) || e.getAttribute("title"));
  };
  const role = (e: Element) => e.getAttribute("role") || ({ A: "link", BUTTON: "button", TEXTAREA: "textbox", SELECT: "combobox", SUMMARY: "button" } as any)[e.tagName]
    || (e.tagName === "INPUT" ? ({ checkbox: "checkbox", radio: "radio", range: "slider", file: "file" } as any)[(e as HTMLInputElement).type] || "textbox" : e.tagName.toLowerCase());
  const seen = new Map<string, number>();
  const keys = new Map<Element, string>();
  // A key that survives rerenders: role, name of the control and its order among equals.
  for (const e of all("button, a[href], input, textarea, select, [role], [tabindex]")) {
    const base = `${role(e)}:${role(e) === "textbox" || role(e) === "combobox" ? name(e) : e.id && !/^(radix|:|«|_r)/.test(e.id) ? "#" + e.id : name(e)}`;
    const n = seen.get(base) ?? 0; seen.set(base, n + 1); keys.set(e, n ? `${base}~${n}` : base);
  }
  const key = (e: Element | null) => (e ? keys.get(e) ?? e.tagName : "");
  const rect = (e: Element) => { const r = e.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom].map(Math.round); };
  const disabled = (e: Element) => (e as any).disabled === true || e.getAttribute("aria-disabled") === "true" || e.hasAttribute("data-disabled") || !!e.closest("fieldset:disabled, [inert]");
  const active = d.activeElement as HTMLElement | null;
  const adId = active?.getAttribute("aria-activedescendant");
  const dialogs = all('[role="dialog"], [role="alertdialog"]').filter(e => shown(e) && e.dataset.state !== "closed");
  const optLabel = (o: Element) => cut(o.querySelector('[class*="option-label"], [class*="-title"], .combobox-option-label')?.textContent || o.getAttribute("aria-label") || (o.getAttribute("aria-labelledby") && byIds(o.getAttribute("aria-labelledby"))) || o.textContent);
  const opts = (l: Element): Opt[] => all('[role="option"], [role="menuitem"], [role="menuitemradio"], [role="menuitemcheckbox"]', l).filter(shown).slice(0, 40).map(o => ({
    t: optLabel(o), sel: (o.getAttribute("aria-selected") ?? o.getAttribute("aria-checked")) === "true", dis: disabled(o),
    act: adId ? o.id === adId : o === active || o.contains(active) || o.hasAttribute("data-highlighted") || (o.dataset.active !== undefined && o.dataset.active !== "false") }));
  const lists = all('[role="listbox"], [role="menu"]').filter(e => shown(e) && e.dataset.state !== "closed").map(l => ({ k: key(l), n: name(l), rect: rect(l.closest("[data-radix-popper-content-wrapper]") ?? l), pop: (wr => getComputedStyle(wr ?? l).position !== "static" && !(wr && l.closest('[role="dialog"]') && wr.contains(l.closest('[role="dialog"]'))))(l.closest("[data-radix-popper-content-wrapper]")),
    foc: l === active || l.contains(active), busy: l.getAttribute("aria-busy") === "true", opts: opts(l), id: l.id }));
  const combos = all('[role="combobox"], [aria-haspopup="listbox"]').filter(shown).map(c => ({ k: key(c), n: name(c), val: c.tagName !== "BUTTON" && "value" in c ? String((c as any).value) : cut(c.textContent), exp: c.getAttribute("aria-expanded") === "true" || (c.getAttribute("aria-expanded") === null && !!c.getAttribute("aria-controls")), text: ["INPUT", "TEXTAREA"].includes(c.tagName),
    list: c.getAttribute("aria-controls"), foc: c === active, dis: disabled(c), inv: c.getAttribute("aria-invalid") === "true", ro: (c as any).readOnly === true }));
  const outs: Record<string, string> = {};
  for (const o of all('output[aria-label], [role="status"][aria-label]')) outs[o.getAttribute("aria-label")!] = cut(o.textContent, 2000);
  for (const g of ["changes", "selections", "zones", "artifactChanges"]) if (w[g] !== undefined) outs[`window.${g}`] = JSON.stringify(w[g]);
  const checks = all('input[type="checkbox"], input[type="radio"], [role="checkbox"], [role="radio"], [role="switch"]').filter(e => shown(e) || e.tagName === "INPUT").map(c => ({ k: key(c), n: name(c), r: role(c), g: key(c.closest('[role="radiogroup"], fieldset, form')),
    gn: (c as any).name ?? "", on: c.tagName === "INPUT" ? (c as any).checked : c.getAttribute("aria-checked") === "true", dis: disabled(c), foc: c === active, rect: rect(c) }));
  const tabs = all('[role="tab"]').filter(shown).map(t => ({ k: key(t), n: name(t), g: key(t.closest('[role="tablist"]')), sel: t.getAttribute("aria-selected") === "true", dis: disabled(t), foc: t === active,
    panel: (p => (p ? shown(p) : null))(d.getElementById(t.getAttribute("aria-controls") ?? "")) }));
  const seps = all('[role="separator"][aria-valuenow]').filter(shown).map(s => ({ k: key(s), n: name(s), now: Number(s.getAttribute("aria-valuenow")), min: Number(s.getAttribute("aria-valuemin")), max: Number(s.getAttribute("aria-valuemax")), dis: disabled(s), foc: s === active, rect: rect(s),
    v: s.getAttribute("aria-orientation") }));
  const buttons = all('button, [role="button"], a[href], summary').filter(shown).slice(0, 120).map(b => ({ k: key(b), n: name(b), dis: disabled(b), exp: b.getAttribute("aria-expanded"), pop: b.getAttribute("aria-haspopup"), ctl: (id => (id ? !!d.getElementById(id) : null))(b.getAttribute("aria-controls")), pr: b.getAttribute("aria-pressed"),
    cur: b.getAttribute("aria-current"), sub: (b as any).type === "submit" && !!(b as any).form, foc: b === active, a: b.tagName === "A", rect: rect(b), top: ((r) => { const e = d.elementFromPoint((r[0] + r[2]) / 2, (r[1] + r[3]) / 2); return !!e && (b.contains(e) || e.contains(b)); })(rect(b)) }));
  const fields = all('input:not([type="checkbox"]):not([type="radio"]):not([type="file"]), textarea').filter(shown).map(f => ({ k: key(f), n: name(f), type: (f as any).type, val: (f as any).value as string, dis: disabled(f), ro: (f as any).readOnly, inv: f.getAttribute("aria-invalid") === "true", foc: f === active,
    s: (f as any).type === "number" ? 0 : (f as any).selectionStart, e: (f as any).type === "number" ? 0 : (f as any).selectionEnd, form: !!(f as any).form }));
  const ids = [...d.querySelectorAll("[id]")].filter(e => !e.closest("svg")).map(e => e.id).filter(Boolean);
  // Lowest text contrast on plain backgrounds.
  const cv = (w.__c ??= d.createElement("canvas").getContext("2d", { willReadFrequently: true }));
  const rgb = (c: string) => { cv.clearRect(0, 0, 1, 1); cv.fillStyle = "#000"; cv.fillStyle = c; cv.fillRect(0, 0, 1, 1); return cv.getImageData(0, 0, 1, 1).data; };
  const lum = (c: any) => { const f = (v: number) => (v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]); };
  const memo = (w.__m ??= new Map());
  const faint: string[] = [];
  const walk = d.createTreeWalker(d.body, NodeFilter.SHOW_TEXT);
  for (let n, i = 0; (n = walk.nextNode()) && i < 260;) {
    const e = n.parentElement!; if (!n.textContent!.trim() || !shown(e) || (e as any).disabled || e.closest("[aria-disabled=true], fieldset:disabled") || e.closest("svg, canvas, [aria-hidden=true], [data-disabled], :disabled, .sr-only")) continue; i++;
    let bg = "", p: Element | null = e, plain = true, op = 1;
    for (; p; p = p.parentElement) { const s = getComputedStyle(p); if (s.backgroundColor === "rgba(0, 0, 0, 0)" || Number(s.opacity) < 1) op *= Number(s.opacity); if (s.backgroundImage !== "none" || s.mixBlendMode !== "normal") { plain = false; break; } if (s.backgroundColor !== "rgba(0, 0, 0, 0)") { bg = s.backgroundColor; if (!/\/ 0?\.|rgba\(.*, 0?\./.test(bg)) break; plain = false; break; } }
    if (!plain || !p) continue;
    const color = getComputedStyle(e).color, m = `${color}|${bg}|${op}`;
    if (!memo.has(m)) { const f = rgb(color), g = rgb(bg), a = lum([0, 1, 2].map(i => f[i] * op + g[i] * (1 - op))), b = lum(g); memo.set(m, (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)); }
    if (memo.get(m) < 4.5 && !(parseFloat(getComputedStyle(e).fontSize) >= 24 && memo.get(m) >= 3)) faint.push(`${cut(n.textContent, 24)} ${memo.get(m).toFixed(1)}`);
  }
  const side = d.querySelector<HTMLElement>('[data-slot="sidebar"]');
  const log = d.querySelector<HTMLElement>('[data-slot="log-view"] , .log-view, .log');
  const scroller = log && ([log, ...all("*", log)] as HTMLElement[]).find(e => /auto|scroll/.test(getComputedStyle(e).overflowY));
  // Drags over a range chart since the last one that selected something.
  const picked = JSON.stringify(w.selections ?? "");
  if (w.__p !== picked) { w.__p = picked; w.__d = 0; } else if (lastAction && typeof lastAction === "object" && "MouseDrag" in lastAction && all(".chart-plot[data-range-select]").some(p => { const r = p.getBoundingClientRect(), f = lastAction.MouseDrag.from; return f.x > r.left && f.x < r.right && f.y > r.top && f.y < r.bottom; })) w.__d++;
  // What came before: the last action that was not a wait, the control that opened each dialog, and what was typed in a dialog.
  const kind = !lastAction ? "" : typeof lastAction === "string" ? lastAction : Object.keys(lastAction)[0];
  const hist = (w.__h ??= { prev: "", cur: "", open: [] as string[], act: "", draft: {} as Record<string, string> });
  if (kind !== "Wait") { hist.prev = hist.cur; hist.cur = kind; }
  // A click opens a dialog from the button it hit; a key opens it from the focused control.
  const fp = kind === "Click" ? lastAction.Click.fingerprint : null;
  const clicked = fp ? [...keys].find(([e]) => ["button", "link"].includes(role(e)) && fp.accessibleName && name(e) === cut(fp.accessibleName))?.[1] : undefined;
  while (hist.open.length < dialogs.length) hist.open.push(clicked ?? (kind === "Click" ? "" : hist.act));
  const opener = hist.open.at(-1) ?? hist.back ?? ""; hist.back = hist.open.length > dialogs.length ? hist.open[dialogs.length] : "";
  hist.open.length = dialogs.length;
  if (active && active !== d.body) hist.act = key(active);
  if (dialogs.length === 0) hist.draft = {};
  const draft = { ...hist.draft }; for (const f of fields) if (dialogs.length) hist.draft[f.k] = f.val;
  return {
    busy: d.getAnimations().some(a => a.playState === "running" && Number.isFinite(Number(a.effect?.getComputedTiming().endTime))) as boolean,
    prev: hist.prev as string, back: hist.back as string, draft, vh: w.innerHeight as number, page2: opener,
    tops: all("[data-pane-id]").map(p => [p.dataset.paneId!, Math.round(p.getBoundingClientRect().top + w.scrollY)] as [string, number]),
    fileErr: !!d.querySelector('input[type="file"][aria-invalid="true"], .file-dropzone[data-invalid]:not([data-invalid="false"]), .file-dropzone [aria-invalid="true"]'),
    deadLinks: all('a[aria-disabled="true"][href]').length, media2: all("button").filter(b => shown(b) && /^Pause /.test(name(b))).length,
    page: (w.location.pathname.split("/").pop() + w.location.search) as string, drags: (w.__d ?? 0) as number,
    vw: w.innerWidth as number, over: Math.round(root.scrollWidth - w.innerWidth), hash: w.location.hash as string,
    act: active && active !== d.body ? { k: key(active), n: name(active), r: role(active), hid: !!active.closest('[inert], [aria-hidden="true"]') || !shown(active) && active.tagName !== "INPUT", dis: disabled(active), dlg: dialogs.findIndex(x => x.contains(active)), ed: (active as any).isContentEditable || ["textbox", "combobox", "searchbox", "spinbutton"].includes(role(active)) && "value" in active, ad: adId ? !!d.getElementById(adId) : null } : null,
    portal: !!active?.closest('[role="listbox"], [role="menu"], [data-radix-popper-content-wrapper]'),
    dlg: dialogs.map(x => ({ k: key(x), n: name(x), modal: x.getAttribute("aria-modal") === "true" || !!d.querySelector('[data-aria-hidden="true"], .kiso-react-overlay'), rect: rect(x), role: x.getAttribute("role") })),
    lists, combos, outs, checks, tabs, seps, buttons, fields, faint: faint.slice(0, 3),
    dup: [...new Set(ids.filter((id, i) => ids.indexOf(id) !== i))].slice(0, 3),
    unnamed: all('button, a[href], select, textarea, [role="combobox"], [role="switch"], [role="dialog"], input:not([type="hidden"])').filter(e => shown(e) && !e.closest('[aria-hidden="true"], [inert]') && (!name(e) || e.getAttribute("role") === "combobox" && e.tagName === "BUTTON" && !e.getAttribute("aria-label") && !e.getAttribute("aria-labelledby") && !(e as any).labels?.length) && !e.querySelector("[aria-label], title, img[alt]:not([alt=''])")).map(e => cut(e.outerHTML, 100)).slice(0, 2),
    refs: all('[aria-controls], [aria-describedby], [aria-labelledby]').filter(e => shown(e)).flatMap(e => ["aria-describedby", "aria-labelledby", ...(e.getAttribute("aria-expanded") === "true" ? ["aria-controls"] : [])].flatMap(a => (e.getAttribute(a) ?? "").split(" ").filter(id => id && !d.getElementById(id)).map(id => `${a} ${key(e)}`))).slice(0, 3),
    side: side ? { coll: side.dataset.collapsed === "true", w: Math.round(side.getBoundingClientRect().width), vis: shown(side) } : null,
    log: scroller ? { top: Math.round(scroller.scrollTop), max: Math.round(scroller.scrollHeight - scroller.clientHeight) } : null,
    charts: all(".chart-plot").slice(0, 4).map(p => { const c = p.closest("[id]") ?? p.parentElement!; return { id: c.id, rect: rect(p), pin: c.querySelectorAll(".chart-pin-readout").length, mark: c.querySelectorAll(".chart-sync-marker line").length, band: p.querySelectorAll(".chart-range-band:not([hidden])").length, pinText: cut(c.querySelector(".chart-pin-readout strong")?.textContent), sel: p.hasAttribute("data-range-select") }; }),
    began: (w.__none ||= !dialogs.length) as boolean, media: !!w.audios,
    playing: w.audios ? w.audios.filter((a: any) => a.dataset.playing === "true").map((a: any) => w.sources[a.src]) : [],
    files: all('input[type="file"]').map(f => ({ id: f.id, dis: disabled(f), mul: (f as any).multiple })),
    chips: all(".chip").filter(shown).map(c => cut(c.textContent)),
    toasts: all(".toast, [data-slot='toast']").filter(shown).length,
    panes: all("[data-pane-id]").map(p => p.dataset.paneId!),
    last: act(lastAction),
  };
}
function act(a: any) {
  if (!a) return null;
  if (typeof a === "string") return { t: a };
  const t = Object.keys(a)[0], v = a[t], f = v.fingerprint;
  return { t, ...(f ? { role: f.role, n: f.accessibleName ?? f.textContent ?? f.placeholder ?? "", id: f.id, tag: f.tag, x: v.point.x, y: v.point.y } : {}),
    ...(t === "PressKey" ? { c: v.code, shift: !!v.shift, ctrl: !!v.ctrl } : {}), ...(t === "TypeText" ? { text: v.text } : {}), ...(t === "SetFileInputFiles" ? { files: v.files } : {}), ...(t === "MouseDrag" ? { from: v.from, to: v.to } : {}) };
}
export type S = ReturnType<typeof snapshot>;
