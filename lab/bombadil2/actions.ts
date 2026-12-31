// What Bombadil may do: its own clicks, scrolls and hovers, plus the keyboard
// and pointer moves today's interaction tests use.
import { actions, extract, weighted, registerCustomAction } from "@antithesishq/bombadil/browser";
import { clicks, hovers, scroll, waitOnce } from "@antithesishq/bombadil/browser/defaults/actions";

const at = extract(({ document }) => {
  const seen = (e: Element) => (e as any).checkVisibility({ visibilityProperty: true, opacityProperty: true });
  const box = (e: Element) => { const r = e.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height }; };
  const inView = (b: any) => b.w > 0 && b.y >= 0 && b.y + b.h / 2 < window.innerHeight && b.x >= 0;
  const a = document.activeElement as HTMLElement | null;
  const role = a?.getAttribute("role") ?? "";
  return {
    typing: !!a && (["INPUT", "TEXTAREA"].includes(a.tagName) && !["checkbox", "radio", "range", "file"].includes((a as any).type)), any: !!a && a !== document.body,
    list: !!document.querySelector('[role="listbox"], [role="menu"]'), layer: !!document.querySelector('[role="dialog"], [role="listbox"], [role="menu"]'),
    arrows: ["separator", "radio", "tab", "option", "menuitem", "combobox", "slider", "menuitemradio"].includes(role) || (a as any)?.type === "radio",
    words: [...new Set([...document.querySelectorAll('[role="option"], .chip, datalist option')].slice(0, 12).map(o => (o.textContent ?? "").trim().toLowerCase().slice(0, 4)).filter(Boolean))].slice(0, 6),
    seps: [...document.querySelectorAll('[role="separator"][aria-valuenow]')].filter(seen).map(box).filter(inView).slice(0, 4),
    charts: [...document.querySelectorAll(".chart-plot")].filter(seen).map(box).filter(inView).slice(0, 3),
    files: [...document.querySelectorAll('input[type="file"]')].filter(f => !(f as any).disabled).length > 0,
  };
});
const press = (code: number, shift = false) => ({ PressKey: { code, shift } });
const keys = actions(() => {
  const s = at.current;
  const out: any[] = [press(9), press(9), press(9, true)];
  if (s.any) out.push(press(13), press(27), ...(s.typing ? [] : [press(32)]));
  if (s.layer) out.push(press(27));
  if (s.any && (s.arrows || s.list)) out.push(press(40), press(40), press(38), press(36), press(35), press(37), press(39));
  else if (s.any) out.push(press(40), press(39));
  if (s.typing) out.push(press(8), press(46));
  return out;
});
const words = actions(() => at.current.typing ? [...at.current.words, "mem", "node", "status:", "lag > 5", "1h", "12"].map(w => ({ TypeText: { text: { CharSet: [{ Literal: w }] } } })).concat([{ TypeText: { text: { Regexp: "[a-zé]{1,6}( [a-z*`]{1,5})?" } } } as any]) : []);
const drags = actions(() => [
  ...at.current.seps.flatMap(b => [-160, -40, 60, 200].map(d => ({ MouseDrag: { from: { x: b.x + b.w / 2, y: b.y + b.h / 2 }, to: { x: b.x + b.w / 2 + d, y: b.y + b.h / 2 }, steps: 6, delayMillis: 8 } }))),
  ...at.current.charts.flatMap(b => [[0.25, 0.6], [0.7, 0.3]].map(([p, q]) => ({ MouseDrag: { from: { x: b.x + b.w * p, y: b.y + b.h / 2 }, to: { x: b.x + b.w * q, y: b.y + b.h / 2 }, steps: 6, delayMillis: 8 } }))),
]);
const chartPoints = actions(() => at.current.charts.flatMap(b => [0.3, 0.55, 0.8].map(p => clickAt(Math.round(b.x + b.w * p), Math.round(b.y + b.h / 2)))));
const clickAt = registerCustomAction("clickAt", async (document, window, x: number, y: number) => {
  const e = document.elementFromPoint(x, y); if (!e) return;
  const o = { bubbles: true, cancelable: true, clientX: x, clientY: y, pointerId: 1, pointerType: "mouse", isPrimary: true, button: 0, view: window } as any;
  for (const [K, t, buttons] of [[PointerEvent, "pointermove", 0], [PointerEvent, "pointerdown", 1], [PointerEvent, "pointerup", 0], [MouseEvent, "click", 0]] as any) e.dispatchEvent(new K(t, { ...o, buttons }));
});
const viewports = actions(() => [320, 390, 800, 1280].map(width => ({ SetViewport: { width, height: 900 } })));
const files = actions(() => at.current.files ? [["/tmp/kiso/a.txt"], ["/tmp/kiso/b.png"], ["/tmp/kiso/c.zip"], ["/tmp/kiso/a.txt", "/tmp/kiso/b.png"]].map(f => ({ SetFileInputFiles: { selector: 'input[type="file"]:not([disabled])', files: f } })) : []);
export const play = weighted([[10, clicks], [12, keys], [5, words], [2, hovers], [2, scroll], [2, waitOnce], [2, drags], [2, chartPoints], [1, viewports], [1, files]]);
