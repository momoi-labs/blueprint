import assert from "node:assert/strict";
import { after } from "node:test";
import { test } from "./shard.mjs";
import { fileURLToPath } from "node:url";
import { preview } from "vite";
import { decodePng } from "../../../scripts/lib/png.mjs";

const { chromium } = await import(process.env.PLAYWRIGHT_MODULE || "playwright");
const fullSweep = process.env.KISO_FULL_SWEEP === "1";
const browsers = new Map();
let server, url;
async function serve() {
  if (server) return;
  server = await preview({ root: fileURLToPath(new URL("../", import.meta.url)), configFile: false, logLevel: "error", preview: { host: "127.0.0.1", port: 0 } });
  url = `http://127.0.0.1:${server.httpServer.address().port}/`;
}
after(async () => {
  for (const browser of browsers.values()) await browser.close();
  if (server) await new Promise(resolve => server.httpServer.close(resolve));
});

async function open(scale, look) {
  await serve();
  if (!browsers.has(scale)) browsers.set(scale, await chromium.launch({ args: [`--force-device-scale-factor=${scale}`] }));
  const context = await browsers.get(scale).newContext({ viewport: null, colorScheme: "dark" });
  const page = await context.newPage();
  page.setDefaultTimeout(15000);
  const session = await context.newCDPSession(page);
  const { windowId } = await session.send("Browser.getWindowForTarget");
  await session.send("Browser.setWindowBounds", { windowId, bounds: { width: 1440, height: 1300 } });
  await page.route("https://fonts.googleapis.com/**", route => route.abort());
  await page.goto(`${url}?frame#example/dashboard`);
  await page.evaluate(look => {
    const appearance = window.kisoAppearance;
    appearance.save({ ...appearance.presetDefaults, theme: "dark", backgroundStyle: "solid", shadowStyle: "none", appShell: "inset", outerCornerMarks: "none", markScope: "panels", ...look });
  }, look);
  await page.reload();
  await page.locator(".layout-stats").first().waitFor();
  await page.addStyleTag({ content: "*, *::before, *::after { animation: none !important; transition: none !important; caret-color: transparent !important; }" });
  return { page, session, offCache: new Map(), close: async () => { await session.detach().catch(() => {}); await context.close(); } };
}

function analyzeMarkDiff(a, b, scale, straight) {
  const w = a.width, h = a.height, n = w * h;
  const a32 = new Uint32Array(a.data.buffer, a.data.byteOffset, n);
  const b32 = new Uint32Array(b.data.buffer, b.data.byteOffset, n);
  const ad = a.data, bd = b.data;
  const ink = new Uint8Array(n);
  let strong = 0;
  for (let i = 0; i < n; i++) {
    if (a32[i] === b32[i]) continue;
    const j = i * 4;
    const d0 = Math.abs(ad[j] - bd[j]), d1 = Math.abs(ad[j + 1] - bd[j + 1]), d2 = Math.abs(ad[j + 2] - bd[j + 2]);
    const v = d0 > d1 ? (d0 > d2 ? d0 : d2) : (d1 > d2 ? d1 : d2);
    ink[i] = v;
    if (v > strong) strong = v;
  }
  const on_ = i => ink[i] * 2 >= strong && strong > 0;
  const range = values => values.length ? Math.max(...values) - Math.min(...values) : 0;
  const tally = values => Object.entries(values.reduce((counts, value) => ({ ...counts, [value.toFixed(2)]: (counts[value.toFixed(2)] ?? 0) + 1 }), {})).map(([value, count]) => `${count} of ${value}`).join(", ");
  if (!straight) {
    const seen = new Uint8Array(n), shapes = [];
    for (let start = 0; start < n; start++) {
      if (!on_(start) || seen[start]) continue;
      const queue = [start];
      let x0 = w, x1 = 0, y0 = h, y1 = 0, area = 0, tone = 0;
      seen[start] = 1;
      while (queue.length) {
        const i = queue.pop(), x = i % w, y = (i - x) / w;
        area++;
        if (ink[i] > tone) tone = ink[i];
        if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
        const yMin = y > 0 ? y - 1 : 0, yMax = y + 1 < h ? y + 1 : h - 1;
        const xMin = x > 0 ? x - 1 : 0, xMax = x + 1 < w ? x + 1 : w - 1;
        for (let ny = yMin; ny <= yMax; ny++) {
          const row = ny * w;
          for (let nx = xMin; nx <= xMax; nx++) {
            const nb = row + nx;
            if (on_(nb) && !seen[nb]) { seen[nb] = 1; queue.push(nb); }
          }
        }
      }
      if (x0 === 0 || y0 === 0 || x1 === w - 1 || y1 === h - 1) continue;
      const reach = Math.max(x1 - x0, y1 - y0) + 1;
      shapes.push({ arm: reach / scale, stroke: area / reach / scale, tone });
    }
    return { marks: shapes.length, stroke: range(shapes.map(s => s.stroke)), arm: range(shapes.map(s => s.arm)), tone: range(shapes.map(s => s.tone)), arms: tally(shapes.map(s => s.arm)) };
  }
  const across = new Uint16Array(n), down = new Uint16Array(n);
  for (let y = 0; y < h; y++) {
    const row = y * w;
    for (let x = 0, from = 0; x <= w; x++) {
      if (x === w || !on_(row + x)) {
        if (x > from && from > 0 && x < w) {
          const len = x - from;
          for (let k = from; k < x; k++) across[row + k] = len;
        }
        from = x + 1;
      }
    }
  }
  for (let x = 0; x < w; x++) {
    for (let y = 0, from = 0; y <= h; y++) {
      if (y === h || !on_(y * w + x)) {
        if (y > from && from > 0 && y < h) {
          const len = y - from;
          for (let k = from; k < y; k++) down[k * w + x] = len;
        }
        from = y + 1;
      }
    }
  }
  const vertex = 1.5 * scale, strokes = [], arms = [], tones = [];
  const arm = (own, other, step, lines, length) => {
    for (let line = 0; line < lines; line++) for (let k = 0, from = -1, tone = 0; k <= length; k++) {
      const i = step === 1 ? line * w + k : k * w + line;
      const part = k < length && own[i] > other[i] && other[i] > 0 && other[i] <= vertex;
      if (part) { if (from < 0) from = k; if (ink[i] > tone) tone = ink[i]; strokes.push(other[i] / scale); }
      else if (from >= 0) { arms.push((k - from) / scale); tones.push(tone); from = -1; tone = 0; }
    }
  };
  arm(across, down, 1, h, w);
  arm(down, across, w, w, h);
  return { marks: arms.length, stroke: range(strokes), arm: range(arms), tone: range(tones), arms: tally(arms) };
}

async function getPanelClip(page) {
  return page.evaluate(() => {
    const els = [document.querySelector(".card.layout-stats"), ...document.querySelectorAll("[data-pane-id]")].map(e => e.getBoundingClientRect());
    const x = Math.max(0, Math.floor(Math.min(...els.map(r => r.left)) - 28));
    const y = Math.max(0, Math.floor(Math.min(...els.map(r => r.top)) - 28));
    const right = Math.ceil(Math.max(...els.map(r => r.right)) + 28);
    const bottom = Math.ceil(Math.max(...els.map(r => r.bottom)) + 28);
    return { x, y, width: right - x, height: bottom - y, scale: 1 };
  });
}

async function measure(view, look, scale) {
  const { page, session, offCache } = view;
  await page.evaluate(look => window.kisoAppearance.save({ ...window.kisoAppearance.read(), ...look }), look);
  await page.waitForFunction(look => Object.entries(look).every(([k, v]) => document.documentElement.dataset[k] === v), look);
  await page.evaluate(() => new Promise(resolve => requestAnimationFrame(resolve)));
  const cacheKey = `${look.cornerStyle}|${look.frameScope}|${look.markClearance}`;
  let cached = offCache.get(cacheKey);
  if (!cached) {
    const clip = await getPanelClip(page);
    const hide = await page.addStyleTag({ content: "*, *::after { --color-corner-mark: transparent !important; }" });
    const { data } = await session.send("Page.captureScreenshot", { format: "png", clip, optimizeForSpeed: true });
    await hide.evaluate(node => node.remove());
    cached = { clip, offImg: decodePng(data) };
    offCache.set(cacheKey, cached);
  }
  const { data } = await session.send("Page.captureScreenshot", { format: "png", clip: cached.clip, optimizeForSpeed: true });
  const onImg = decodePng(data);
  return analyzeMarkDiff(onImg, cached.offImg, scale, look.cornerMarks === "ticks" || look.cornerMarks === "brackets");
}

const every = { cornerMarks: ["ticks", "brackets", "arcs", "diagonal", "dots"], markClearance: ["sheet", "normal"], markSize: ["small", "medium", "large"], cornerStyle: ["square", "rounded", "asym", "pixel"], frameScope: ["panels", "outer"] };
const sample = { ...every, markClearance: ["sheet"], markSize: ["medium"], cornerStyle: ["square"], frameScope: ["panels"] };
const combos = axes => Object.entries(axes).reduce((rows, [key, values]) => rows.flatMap(row => values.map(value => ({ ...row, [key]: value }))), [{}]);
const apart = {
  "Curved brackets do not pair with Pixel": look => look.cornerMarks === "arcs" && look.cornerStyle === "pixel",
  "Asymmetric corners give curved brackets two radii": look => look.cornerMarks === "arcs" && look.cornerStyle === "asym",
  "Large marks of frameless neighbours touch across the gutter": look => look.markSize === "large" && look.frameScope === "outer" && (look.cornerMarks === "diagonal" || look.cornerMarks === "ticks" && look.markClearance === "normal"),
  "Curved brackets and diagonals of neighbours meet on the gap center under Drawing sheet": look => (look.cornerMarks === "arcs" || look.cornerMarks === "diagonal") && look.markClearance === "sheet",
  "Original ticks under Drawing sheet join at outer group corners and stand alone at gutters": look => look.cornerMarks === "ticks" && look.markClearance === "sheet",
  "Legacy corner dots overlap at shared corners and blur on asymmetric corners": look => look.cornerMarks === "dots" && (look.markClearance === "sheet" || look.cornerStyle === "asym"),
};
const pairs = look => !Object.values(apart).some(applies => applies(look));
const name = look => Object.values(look).join(" ");
const report = rows => console.log(["marks clearance size corner frames | scale | measured | stroke | arm | tone | arm lengths", ...rows.map(row => `${name(row.look)} | ${row.scale} | ${row.marks} | ${row.stroke.toFixed(2)} | ${row.arm.toFixed(2)} | ${row.tone} | ${row.arms}`)].join("\n"));

for (const scale of [1, 2]) test(`Corner marks of one setting match on every side at ${scale}x`, async () => {
  const looks = combos(fullSweep ? every : sample).filter(pairs);
  const byGroup = new Map();
  for (const look of looks) {
    const key = `${look.cornerStyle}|${look.frameScope}`;
    if (!byGroup.has(key)) byGroup.set(key, []);
    byGroup.get(key).push(look);
  }
  const rows = (await Promise.all([...byGroup.values()].map(async groupLooks => {
    const view = await open(scale, groupLooks[0]);
    const localRows = [];
    try {
      for (const look of groupLooks) localRows.push({ look, scale, ...await measure(view, look, scale) });
    } finally { await view.close(); }
    return localRows;
  }))).flat();
  report(rows);
  assert.deepEqual(rows.filter(row => row.marks < 8).map(row => name(row.look)), [], "Every setting draws marks to measure");
  assert.deepEqual(rows.filter(row => row.stroke > 0.5 || row.arm > 0.5 || row.tone > 8).map(row => name(row.look)), [], "Stroke width and arm length stay within 0.5px, colour within 8 levels");
});

test("Sheet brackets keep one stroke at a fractional display scale", async () => {
  const scale = 1.6;
  const looks = combos({ ...sample, cornerMarks: ["brackets"], markSize: fullSweep ? every.markSize : sample.markSize });
  const view = await open(scale, looks[0]);
  const rows = [];
  try {
    for (const look of looks) rows.push({ look, scale, ...await measure(view, look, scale) });
  } finally { await view.close(); }
  report(rows);
  assert.deepEqual(rows.filter(row => row.marks < 8).map(row => name(row.look)), [], "Every setting draws marks to measure");
  assert.deepEqual(rows.filter(row => row.stroke > 0.5 || row.tone > 8).map(row => name(row.look)), [], "Stroke width stays within 0.5px, colour within 8 levels");
  assert.deepEqual(rows.filter(row => row.arm > 1 / scale + 0.01).map(row => name(row.look)), [], "Arm length stays within one device pixel");
});

async function corner({ page, session }, look, scale) {
  await page.evaluate(look => window.kisoAppearance.save({ ...window.kisoAppearance.read(), ...look }), look);
  await page.waitForFunction(look => Object.entries(look).every(([key, value]) => document.documentElement.dataset[key] === value), look);
  const panel = await page.evaluate(() => {
    const el = document.querySelector(".card.layout-stats");
    el.dataset.probe = "";
    el.scrollIntoView({ block: "center" });
    const r = el.getBoundingClientRect();
    return { x: r.left, y: r.top, gap: parseFloat(getComputedStyle(el).getPropertyValue("--presentation-grid-gap")) };
  });
  await page.evaluate(() => new Promise(resolve => requestAnimationFrame(resolve)));
  const pad = 24, clip = { x: panel.x - pad, y: panel.y - pad, width: 2 * pad, height: 2 * pad, scale: 1 };
  const on = decodePng((await session.send("Page.captureScreenshot", { format: "png", clip, optimizeForSpeed: true })).data);
  const hide = await page.addStyleTag({ content: "[data-probe]::after { --color-corner-mark: transparent !important; background-color: transparent !important; outline-color: transparent !important; }" });
  const off = decodePng((await session.send("Page.captureScreenshot", { format: "png", clip, optimizeForSpeed: true })).data);
  await hide.evaluate(node => node.remove());
  const w = on.width, h = on.height, edge = pad * scale, slant = look.cornerMarks === "diagonal" ? Math.SQRT2 : 1, gap = panel.gap, ticks = look.cornerMarks === "ticks";
  const ink = new Uint8Array(w * h);
  let strong = 0;
  for (let i = 0; i < w * h; i++) {
    const j = i * 4;
    const v = Math.max(Math.abs(on.data[j] - off.data[j]), Math.abs(on.data[j + 1] - off.data[j + 1]), Math.abs(on.data[j + 2] - off.data[j + 2]));
    ink[i] = v;
    if (v > strong) strong = v;
  }
  const points = [];
  for (let i = 0; i < w * h; i++) {
    if (ink[i] * 3 >= strong && strong > 0) points.push([i % w - edge, Math.floor(i / w) - edge]);
  }
  if (!points.length) return null;
  const xs = points.map(([x]) => x), ys = points.map(([, y]) => y);
  const run = (key, other) => {
    const counts = new Map();
    for (const p of points) counts.set(p[other], (counts.get(p[other]) ?? 0) + 1);
    const [at, length] = [...counts].sort((p, q) => q[1] - p[1])[0];
    const along = points.filter(p => p[other] === at).map(p => p[key]);
    return { length: length / scale, at: at / scale, to: (Math.max(...along) + 1) / scale };
  };
  return {
    outer: [-Math.min(...xs) / scale, -Math.min(...ys) / scale],
    box: [(Math.max(...xs) - Math.min(...xs) + 1) / scale, (Math.max(...ys) - Math.min(...ys) + 1) / scale],
    gap: Math.min(...points.map(([x, y]) => Math.max(-x - 1, -y - 1))) / scale,
    past: points.filter(([x, y]) => (ticks ? x < -(gap / 2 + 1) * scale && y < -(gap / 2 + 1) * scale : x < -(gap / 2 + 1) * scale || y < -(gap / 2 + 1) * scale) || x < -gap * scale || y < -gap * scale).length,
    strong,
    across: run(0, 1),
    down: run(1, 0),
    stroke: Math.min(...[0, 1].flatMap(axis => {
      const sums = new Map();
      for (let i = 0; i < w * h; i++) {
        const value = ink[i];
        if (value) { const at = axis ? Math.floor(i / w) : i % w; sums.set(at, (sums.get(at) ?? 0) + value / strong); }
      }
      const keys = [...sums.keys()];
      const minK = Math.min(...keys), maxK = Math.max(...keys);
      return [...sums].filter(([at]) => at !== minK && at !== maxK).map(([, sum]) => sum);
    })) / slant / scale,
  };
}

test("Drawing sheet moves each mark out and joins tick arms at the corner", async () => {
  const scale = 2, pixel = 1 / scale + 0.01;
  const looks = combos({ markSize: every.markSize, cornerMarks: ["ticks", "brackets", "arcs", "diagonal"], markClearance: ["normal", "sheet"], cornerStyle: ["square"], frameScope: ["panels"] });
  const byStyle = ["ticks", "brackets", "arcs", "diagonal"].map(s => looks.filter(l => l.cornerMarks === s));
  const marks = {};
  await Promise.all(byStyle.map(async group => {
    const view = await open(scale, group[0]);
    try {
      for (const look of group) marks[name(look)] = await corner(view, look, scale);
    } finally { await view.close(); }
  }));
  const at = (look, markClearance) => marks[name({ ...look, markClearance })];
  const arm = (look, mark) => look.cornerMarks === "ticks" ? Math.max(mark.across.length, mark.down.length) : Math.max(...mark.box) - 1;
  const rows = looks.filter(look => look.markClearance === "normal").map(look => {
    const normal = at(look, "normal"), sheet = at(look, "sheet"), model = at({ ...look, cornerMarks: "brackets" }, "sheet");
    const shift = normal && sheet ? [sheet.outer[0] - normal.outer[0], sheet.outer[1] - normal.outer[1]] : [0, 0];
    const modelShift = [model.outer[0] - at({ ...look, cornerMarks: "brackets" }, "normal").outer[0], model.outer[1] - at({ ...look, cornerMarks: "brackets" }, "normal").outer[1]];
    const tick = { small: 2, medium: 4, large: 8 }[look.markSize], ticks = look.cornerMarks === "ticks", diagonal = look.cornerMarks === "diagonal";
    const apart = mark => mark.down.at - mark.across.to >= 2 - pixel && mark.across.at - mark.down.to >= 2 - pixel;
    const joined = mark => Math.abs(mark.across.to - mark.down.at - 1) <= 0.5 / scale && Math.abs(mark.down.to - mark.across.at - 1) <= 0.5 / scale;
    return { look, normal, sheet, shift, arm: normal && arm(look, normal), problems: [
      !normal || !sheet ? "no mark" : null,
      sheet && normal && !ticks && (Math.abs(sheet.box[0] - normal.box[0]) > pixel || Math.abs(sheet.box[1] - normal.box[1]) > pixel) ? `sheet box ${sheet.box} differs from normal ${normal.box}` : null,
      sheet && ticks && (Math.abs(sheet.box[0] - tick) > pixel || Math.abs(sheet.box[1] - tick) > pixel) ? `sheet tick box ${sheet.box} is not ${tick}px square` : null,
      sheet && diagonal && sheet.outer.some((value, axis) => Math.abs(value - model.outer[axis]) > pixel) ? `sheet diagonal starts at ${sheet.outer}, not at the gap center crossing ${model.outer}` : null,
      !diagonal && shift.some((value, axis) => value < modelShift[axis] - pixel) ? `sheet shift ${shift} is less than the brackets shift ${modelShift}` : null,
      normal && sheet && !diagonal && sheet.gap - normal.gap < Math.min(...modelShift) - 1 ? `sheet adds ${sheet.gap - normal.gap}px of clearance, brackets move ${modelShift}` : null,
      normal && ticks && !apart(normal) ? "normal tick arms lose the gap at the corner" : null,
      sheet && sheet.past ? `${sheet.past} sheet ink pixels pass the gap center or enter another panel` : null,
      sheet && ticks && !joined(sheet) ? `sheet tick arms do not meet at the corner (across ${JSON.stringify(sheet.across)}, down ${JSON.stringify(sheet.down)})` : null,
    ].filter(Boolean) };
  });
  console.log(["marks size | normal gap | arm | sheet shift | problems", ...rows.map(row => `${row.look.cornerMarks} ${row.look.markSize} | ${row.normal?.gap} | ${row.arm} | ${row.shift.join("/")} | ${row.problems.join("; ")}`)].join("\n"));
  assert.deepEqual(rows.filter(row => row.problems.length).map(row => `${name(row.look)}: ${row.problems.join("; ")}`), [], "Under sheet every mark keeps its normal shape and stays inside the gap, diagonals start where brackets do, others move out at least as far, and ticks join at the corner");
  const spread = values => Math.max(...values) - Math.min(...values);
  for (const style of ["ticks", "brackets", "arcs", "diagonal"]) assert.ok(spread(rows.filter(row => row.look.cornerMarks === style).map(row => row.normal.gap)) <= 1 + pixel, `${style}: mark size changes only the length, not the distance from the corner`);
  for (const size of every.markSize) assert.ok(spread(rows.filter(row => row.look.markSize === size).map(row => row.arm)) <= 1 + pixel, `${size}: every mark style has one arm length`);
});

test("Every mark style draws one stroke width at each size", async () => {
  const scale = 2;
  const looks = [
    ...combos({ markSize: every.markSize, cornerMarks: ["ticks", "brackets", "arcs", "diagonal"], markClearance: ["normal"], cornerStyle: ["square"], frameScope: ["panels"] }),
    ...combos({ markSize: every.markSize, cornerMarks: ["arcs"], markClearance: ["normal"], cornerStyle: ["rounded"], frameScope: ["panels"] }),
  ];
  const groups = every.markSize.map(sz => looks.filter(l => l.markSize === sz));
  const rows = (await Promise.all(groups.map(async group => {
    const view = await open(scale, group[0]);
    const local = [];
    try {
      for (const look of group) local.push({ look, ...await corner(view, look, scale) });
    } finally { await view.close(); }
    return local;
  }))).flat();
  for (const row of rows) row.stroke *= row.strong / rows.find(other => other.look.cornerMarks === "ticks" && other.look.markSize === row.look.markSize).strong;
  console.log(["marks size corner | stroke", ...rows.map(row => `${row.look.cornerMarks} ${row.look.markSize} ${row.look.cornerStyle} | ${row.stroke?.toFixed(2)}`)].join("\n"));
  for (const size of every.markSize) {
    const strokes = rows.filter(row => row.look.markSize === size).map(row => row.stroke);
    assert.ok(strokes.every(Number.isFinite) && Math.max(...strokes) - Math.min(...strokes) <= 0.5 / scale, `${size}: every mark style keeps the 1px line`);
  }
});

async function sheetGroup({ page, session }, look, scale) {
  await page.evaluate(look => window.kisoAppearance.save({ ...window.kisoAppearance.read(), ...look }), look);
  await page.waitForFunction(look => Object.entries(look).every(([key, value]) => document.documentElement.dataset[key] === value), look);
  await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  const geo = await page.evaluate(() => {
    const rect = element => { const r = element.getBoundingClientRect(); return { left: r.left, top: r.top, right: r.right, bottom: r.bottom }; };
    const stats = document.querySelector(".card.layout-stats");
    const blocks = [stats, ...document.querySelectorAll("[data-pane-id]")].map(rect);
    const box = { left: Math.min(...blocks.map(b => b.left)), top: Math.min(...blocks.map(b => b.top)), right: Math.max(...blocks.map(b => b.right)), bottom: Math.max(...blocks.map(b => b.bottom)) };
    const style = getComputedStyle(stats);
    return {
      blocks, box,
      attention: rect(document.querySelector("[data-pane-id='attention']")),
      table: rect(document.querySelector("[data-pane-id='attention'] .table-wrap")),
      gap: parseFloat(style.getPropertyValue("--presentation-grid-gap")),
      tick: parseFloat(style.getPropertyValue("--corner-mark-tick")),
      styled: [...document.querySelectorAll("*")].filter(element => [...element.style].some(name => /^--mark-(edge|end|gutter|shift)-/.test(name))).length,
    };
  });
  return { ...geo, shapes: await sheetShapes({ page, session }, scale) };
}

async function sheetShapes({ page, session }, scale) {
  const a = decodePng((await session.send("Page.captureScreenshot", { format: "png", optimizeForSpeed: true })).data);
  const hide = await page.addStyleTag({ content: "*, *::after { --color-corner-mark: transparent !important; }" });
  const b = decodePng((await session.send("Page.captureScreenshot", { format: "png", optimizeForSpeed: true })).data);
  await hide.evaluate(node => node.remove());
  const w = a.width, h = a.height, n = w * h;
  const a32 = new Uint32Array(a.data.buffer, a.data.byteOffset, n);
  const b32 = new Uint32Array(b.data.buffer, b.data.byteOffset, n);
  const ink = new Uint8Array(n);
  let strong = 0;
  for (let i = 0; i < n; i++) {
    if (a32[i] === b32[i]) continue;
    const j = i * 4;
    const v = Math.max(Math.abs(a.data[j] - b.data[j]), Math.abs(a.data[j + 1] - b.data[j + 1]), Math.abs(a.data[j + 2] - b.data[j + 2]));
    ink[i] = v;
    if (v > strong) strong = v;
  }
  const lit = i => strong > 0 && ink[i] * 2 >= strong;
  const seen = new Uint8Array(n), shapes = [];
  for (let start = 0; start < n; start++) {
    if (!lit(start) || seen[start]) continue;
    const queue = [start];
    let x0 = w, x1 = 0, y0 = h, y1 = 0, area = 0;
    seen[start] = 1;
    while (queue.length) {
      const i = queue.pop(), x = i % w, y = (i - x) / w;
      area++;
      if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
      const yMin = y > 0 ? y - 1 : 0, yMax = y + 1 < h ? y + 1 : h - 1;
      const xMin = x > 0 ? x - 1 : 0, xMax = x + 1 < w ? x + 1 : w - 1;
      for (let ny = yMin; ny <= yMax; ny++) {
        const row = ny * w;
        for (let nx = xMin; nx <= xMax; nx++) {
          const nb = row + nx;
          if (lit(nb) && !seen[nb]) { seen[nb] = 1; queue.push(nb); }
        }
      }
    }
    shapes.push({ left: x0 / scale, top: y0 / scale, right: (x1 + 1) / scale, bottom: (y1 + 1) / scale, area });
  }
  return shapes;
}

function checkTick(shapes, scale, x, y, width, height) {
  const distance = s => Math.max(Math.abs((s.left + s.right) / 2 - x), Math.abs((s.top + s.bottom) / 2 - y));
  const hits = shapes.filter(s => distance(s) < 4);
  const w = Math.round(width * scale), h = Math.round(height * scale), stroke = Math.round(scale);
  const area = width === height ? (w + h - stroke) * stroke : w * h;
  const sizes = hits.map(s => [Math.round((s.right - s.left) * scale), Math.round((s.bottom - s.top) * scale), s.area]);
  assert.deepEqual(sizes, [[w, h, area]], `one tick at ${x}, ${y} at ${scale}x`);
  const [mark] = hits;
  assert.ok(distance(mark) <= 1.5, `Expected tick near ${x}, ${y} at ${scale}x, got ${JSON.stringify(mark)}`);
}

const sheetTicks = { cornerMarks: "ticks", markClearance: "sheet", markSize: "medium", cornerStyle: "square", frameScope: "panels" };

test("Drawing sheet keeps corner and gutter ticks the same size at fractional scales", async () => {
  for (const scale of [1.6, 1.9]) {
    const view = await open(scale, { ...sheetTicks, visualStyle: "default" });
    try {
      for (const markSize of every.markSize) {
        const { blocks, box, gap, tick, shapes } = await sheetGroup(view, { markSize }, scale);
        const [stats, orders] = blocks;
        const stroke = Math.round(scale) / scale;
        for (const x of [box.left - gap / 2 - tick / 2, box.right + gap / 2 + tick / 2 - stroke]) {
          checkTick(shapes, scale, x, box.top - gap / 2 - tick / 2, tick, tick);
          checkTick(shapes, scale, x, (stats.bottom + orders.top) / 2, tick, 1);
          checkTick(shapes, scale, x, (orders.bottom + blocks.at(-1).top) / 2, tick, 1);
          checkTick(shapes, scale, x, box.bottom + gap / 2 + tick / 2 - stroke, tick, tick);
        }
      }
    } finally { await view.close(); }
  }
});

test("Drawing sheet closes exposed corners on short PaneGrid rows and leaves the inside clear", async () => {
  const scale = 1.6;
  const view = await open(scale, { ...sheetTicks, visualStyle: "default" });
  const { page } = view;
  try {
    await page.goto(`${url}#components/pane-grid`);
    const routes = page.locator('[data-pane-id="routes"]');
    await routes.evaluate(el => el.scrollIntoView({ block: "center" }));
    await page.evaluate(() => document.fonts.ready);
    await page.waitForFunction(() => document.querySelector('[data-pane-id="routes"]')?.style.getPropertyValue("--mark-edge-bottom") === "1");
    const { listener, start, variables, health, routes: last, gap, tick } = await routes.evaluate(el => {
      const pane = id => el.parentElement.querySelector(`[data-pane-id="${id}"]`).getBoundingClientRect().toJSON();
      const style = getComputedStyle(el);
      return {
        listener: pane("listener"), start: pane("start"), variables: pane("variables"), health: pane("health"), routes: pane("routes"),
        gap: parseFloat(style.getPropertyValue("--presentation-grid-gap")),
        tick: parseFloat(style.getPropertyValue("--corner-mark-tick")),
      };
    });
    assert.ok(last.right < variables.right - gap && listener.right < start.right - gap);
    const shapes = await sheetShapes(view, scale);
    const far = gap / 2 + tick / 2 - Math.round(scale) / scale;
    for (const pane of [last, variables]) checkTick(shapes, scale, pane.right + far, pane.bottom + far, tick, tick);
    for (const pane of [listener, start]) checkTick(shapes, scale, pane.right + far, pane.top - gap / 2 - tick / 2, tick, tick);
    checkTick(shapes, scale, (health.right + last.left) / 2, last.bottom + far, 1, tick);
    const inside = shapes.filter(s => s.left > health.left && s.right < variables.right && s.top > variables.bottom && s.bottom < last.top);
    assert.deepEqual(inside, [], "No marks in the gap above Health and Routes");
  } finally { await view.close(); }
});

test("The gallery paints one tick in each gap beside Breadcrumb", async () => {
  const scale = 1.6;
  const view = await open(scale, { ...sheetTicks, visualStyle: "default" });
  const { page } = view;
  try {
    await page.goto(`${url}#components`);
    await page.locator('.catalog-sidebar [title="Navigation"]').click();
    await page.getByRole("heading", { name: "Navigation", level: 1 }).waitFor();
    await page.locator('[data-pane-id="breadcrumb"] .breadcrumb').waitFor();
    await page.waitForFunction(() => document.querySelector('[data-pane-id="tabs"]')?.style.getPropertyValue("--mark-edge-left") === "1");
    const { steps, breadcrumb, tabs, gap, tick } = await page.evaluate(() => {
      const pane = id => document.querySelector(`[data-pane-id="${id}"]`);
      const rect = id => pane(id).getBoundingClientRect().toJSON();
      const style = getComputedStyle(pane("breadcrumb"));
      return {
        steps: rect("steps"), breadcrumb: rect("breadcrumb"), tabs: rect("tabs"),
        gap: parseFloat(style.getPropertyValue("--presentation-grid-gap")),
        tick: parseFloat(style.getPropertyValue("--corner-mark-tick")),
      };
    });
    const shapes = await sheetShapes(view, scale);
    const x = breadcrumb.left - gap / 2 - tick / 2;
    checkTick(shapes, scale, x, (steps.bottom + breadcrumb.top) / 2, tick, 1);
    checkTick(shapes, scale, x, (breadcrumb.bottom + tabs.top) / 2, tick, 1);
  } finally { await view.close(); }
});

test("A tall masonry panel leaves room for one tick on each side of PresenterView", async () => {
  const scale = 1.6;
  const view = await open(scale, { ...sheetTicks, visualStyle: "default" });
  const { page } = view;
  try {
    await page.goto(`${url}#components`);
    await page.locator('.catalog-sidebar [title="Presentation"]').click();
    await page.getByRole("heading", { name: "Presentation", level: 1 }).waitFor();
    const presenter = page.locator('[data-pane-id="presenter-view"]');
    await presenter.evaluate(el => el.scrollIntoView({ block: "center", behavior: "instant" }));
    await page.evaluate(() => document.fonts.ready);
    await page.waitForFunction(() => document.querySelector('[data-pane-id="slide"]')?.style.getPropertyValue("--mark-edge-top") === "1");
    const { slide, panel, gap, tick } = await presenter.evaluate(el => {
      const style = getComputedStyle(el);
      return {
        slide: document.querySelector('[data-pane-id="slide"]').getBoundingClientRect().toJSON(),
        panel: el.getBoundingClientRect().toJSON(),
        gap: parseFloat(style.getPropertyValue("--presentation-grid-gap")),
        tick: parseFloat(style.getPropertyValue("--corner-mark-tick")),
      };
    });
    assert.ok(Math.abs(panel.top - slide.bottom - gap) <= 1, `Expected a ${gap}px gap, got ${panel.top - slide.bottom}px`);
    const shapes = await sheetShapes(view, scale);
    const y = (slide.bottom + panel.top) / 2;
    checkTick(shapes, scale, panel.left - gap / 2 - tick / 2, y, tick, 1);
    checkTick(shapes, scale, panel.right + gap / 2 + tick / 2 - Math.round(scale) / scale, y, tick, 1);
  } finally { await view.close(); }
});

function outerEdge(problems, label, { box, blocks, attention, table, gap, tick, shapes }) {
  const reach = gap / 2 + tick + 4, near = 1.5, center = s => [(s.left + s.right) / 2, (s.top + s.bottom) / 2];
  const inside = shapes.filter(s => s.right > box.left + 0.5 && s.left < box.right - 0.5 && s.bottom > box.top + 0.5 && s.top < box.bottom - 0.5);
  if (inside.length) problems.push(`${label}: ${inside.length} marks inside the group`);
  for (const [x, y, name] of [[box.left, box.top, "top left"], [box.right, box.top, "top right"], [box.left, box.bottom, "bottom left"], [box.right, box.bottom, "bottom right"]]) {
    const found = shapes.filter(s => Math.abs(center(s)[0] - x) <= reach && Math.abs(center(s)[1] - y) <= reach);
    if (found.length !== 1 || found[0].right - found[0].left < tick || found[0].bottom - found[0].top < tick) problems.push(`${label}: ${name} group corner draws ${found.length} shapes, not one corner tick`);
  }
  if (!attention) return;
  for (const side of ["left", "right"]) {
    const touching = blocks.filter(b => Math.abs(b[side] - box[side]) <= 2).sort((a, b) => a.top - b.top);
    const expected = touching.slice(1).flatMap((block, i) => {
      const previous = touching[i];
      if (block.top - previous.bottom <= gap + near) return [{ y: (previous.bottom + block.top) / 2, height: 1 }];
      return [
        { y: previous.bottom + gap / 2 + tick / 2 - 1, height: tick },
        { y: block.top - gap / 2 - tick / 2, height: tick },
      ];
    });
    const found = shapes.filter(s => (side === "left" ? s.right <= box.left : s.left >= box.right) && s.top > box.top + 1 && s.bottom < box.bottom - 1);
    if (found.length !== expected.length || !expected.every(({ y, height }) => found.some(s => Math.abs(center(s)[1] - y) <= near && Math.abs(s.bottom - s.top - height) <= 0.5 && Math.abs(s.right - s.left - tick) <= 1.01)))
      problems.push(`${label}: ${side} edge needs one tick per gutter and an L at each exposed corner, got ${JSON.stringify(found)}`);
    const previous = blocks.filter(b => b.bottom <= attention.top + 1).sort((a, b) => b.bottom - a.bottom)[0];
    const between = found.filter(s => s.top >= previous.bottom && s.bottom <= table.top);
    if (between.length !== 1 || Math.abs(between[0].bottom - (previous.bottom + attention.top) / 2) > near) problems.push(`${label}: ${side} of Needs attention has ${between.length} ticks, expected one above the heading`);
  }
}

test("Drawing sheet with Original ticks marks only the outer edge of a panel group", async () => {
  const scale = 2;
  const view = await open(scale, sheetTicks);
  const problems = [];
  try {
    const session = await view.page.context().newCDPSession(view.page);
    const { windowId } = await session.send("Browser.getWindowForTarget");
    const fit = async () => {
      const height = await view.page.evaluate(() => Math.ceil(Math.max(...[...document.querySelectorAll("main")].map(main => main.getBoundingClientRect().top + main.scrollHeight + 80))));
      await session.send("Browser.setWindowBounds", { windowId, bounds: { width: 1440, height: Math.max(1300, height) } });
    };
    await fit();
    for (const markSize of every.markSize) outerEdge(problems, markSize, await sheetGroup(view, { ...sheetTicks, markSize }, scale));
    for (const look of [{ ...sheetTicks, markClearance: "normal" }, { ...sheetTicks, cornerMarks: "brackets" }, { ...sheetTicks, cornerMarks: "arcs" }, { ...sheetTicks, cornerMarks: "diagonal" }]) {
      const { blocks, gap, tick, styled, shapes } = await sheetGroup(view, look, scale);
      const reach = gap / 2 + tick + 4;
      const bare = blocks.flatMap(b => [[b.left, b.top], [b.right, b.top], [b.left, b.bottom], [b.right, b.bottom]]).filter(([x, y]) => !shapes.some(s => s.left - reach <= x && x <= s.right + reach && s.top - reach <= y && y <= s.bottom + reach));
      if (styled) problems.push(`${name(look)}: ${styled} elements keep outer edge variables`);
      if (bare.length) problems.push(`${name(look)}: ${bare.length} panel corners lost their mark`);
    }
    const width = () => view.page.evaluate(() => document.querySelector("[data-pane-id='activity']").getBoundingClientRect().width);
    const wide = await width();
    await view.page.getByRole("separator", { name: "Resize Orders per day" }).press("Home");
    await view.page.waitForFunction(wide => document.querySelector("[data-pane-id='activity']").getBoundingClientRect().width < wide - 10, wide);
    await fit();
    const resized = await sheetGroup(view, sheetTicks, scale);
    if (Math.max(...resized.blocks.slice(1, -1).map(b => b.right)) > resized.box.right - 10) problems.push("resized: the Orders row still reaches the right edge");
    outerEdge(problems, "resized", resized);
    await view.page.evaluate(() => {
      const card = '<div class="card" style="height: 80px"></div>';
      const block = document.createElement("div");
      block.style.cssText = "margin-top: calc(2 * var(--presentation-grid-gap))";
      block.innerHTML = `<div data-test-group="above" style="display: grid; grid-template-columns: 1fr 1fr; gap: var(--presentation-grid-gap)">${card}${card}</div>`
        + '<h2 style="margin: 0; height: var(--presentation-grid-gap); font-size: 12px; line-height: 1; overflow: hidden">Archive</h2>'
        + `<div data-test-group="below" style="display: grid; grid-template-columns: 1fr 1fr; gap: var(--presentation-grid-gap); width: 30%">${card}${card}</div>`;
      document.querySelector("[data-slot='dashboard-grid']").after(block);
    });
    await fit();
    const split = await sheetGroup(view, sheetTicks, scale);
    const grids = await view.page.evaluate(() => {
      const box = group => {
        const cards = [...document.querySelectorAll(`[data-test-group='${group}'] .card`)].map(card => card.getBoundingClientRect());
        return { left: Math.min(...cards.map(r => r.left)), top: Math.min(...cards.map(r => r.top)), right: Math.max(...cards.map(r => r.right)), bottom: Math.max(...cards.map(r => r.bottom)) };
      };
      const above = box("above"), below = box("below");
      return { above, below, gap: parseFloat(getComputedStyle(document.querySelector("[data-test-group]")).getPropertyValue("--presentation-grid-gap")) };
    });
    if (Math.abs(grids.below.top - grids.above.bottom - grids.gap) > 0.5) problems.push(`two groups: grids sit ${grids.below.top - grids.above.bottom}px apart, expected one grid gap of ${grids.gap}px`);
    for (const grid of [grids.above, grids.below]) {
      const x = (grid.left + grid.right) / 2;
      checkTick(split.shapes, scale, x, grid.top - grids.gap / 2 - split.tick / 2, 1, split.tick);
      checkTick(split.shapes, scale, x, grid.bottom + grids.gap / 2 + split.tick / 2 - 1, 1, split.tick);
    }
    outerEdge(problems, "dashboard before two groups", split);
    outerEdge(problems, "grid above the heading", { ...split, box: grids.above, attention: null });
    outerEdge(problems, "grid below the heading", { ...split, box: grids.below, attention: null });
  } finally { await view.close(); }
  assert.deepEqual(problems, [], "Group corners draw one tick, each gutter one short tick on the outer edge, nothing inside, and one tick above an unframed block; other styles keep every mark");
});

async function injected(view, html) {
  const { page } = view;
  await page.evaluate(html => {
    const block = document.createElement("div");
    block.dataset.testInjected = "";
    block.style.cssText = "margin-top: calc(2 * var(--presentation-grid-gap)); width: 480px";
    block.innerHTML = html;
    document.querySelector("[data-slot='dashboard-grid']").after(block);
    block.scrollIntoView({ block: "center", behavior: "instant" });
  }, html);
  await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  return page.evaluate(() => {
    const rects = Object.fromEntries([...document.querySelectorAll("[data-test-injected] [data-test]")].map(el => [el.dataset.test, el.getBoundingClientRect().toJSON()]));
    const style = getComputedStyle(document.querySelector("[data-test-injected] .card"));
    return { ...rects, gap: parseFloat(style.getPropertyValue("--presentation-grid-gap")), tick: parseFloat(style.getPropertyValue("--corner-mark-tick")) };
  });
}

test("Drawing sheet treats a frameless block of two panels as one panel", async () => {
  const scale = 2, stroke = 1;
  const view = await open(scale, sheetTicks);
  try {
    const { block, side, gap, tick } = await injected(view,
      '<div style="display: grid; grid-template-columns: 1fr 1fr; gap: var(--presentation-grid-gap)">'
      + '<div data-test="block" data-frame="none" style="grid-column: 1 / -1; display: grid; gap: var(--presentation-grid-gap)"><div class="card" style="height: 60px"></div><div class="card" style="height: 60px"></div></div>'
      + '<div data-test="side" class="card" style="height: 80px"></div></div>');
    const shapes = await sheetShapes(view, scale);
    const out = gap / 2 + tick / 2, far = out - stroke;
    checkTick(shapes, scale, block.left - out, block.top - out, tick, tick);
    checkTick(shapes, scale, block.right + far, block.top - out, tick, tick);
    checkTick(shapes, scale, block.right + far, block.bottom + far, tick, tick);
    checkTick(shapes, scale, side.left - out, (block.bottom + side.top) / 2, tick, 1);
    checkTick(shapes, scale, side.left - out, side.bottom + far, tick, tick);
    checkTick(shapes, scale, side.right + far, side.bottom + far, tick, tick);
    const inside = shapes.filter(s => s.right > block.left && s.left < block.right && s.bottom > block.top && s.top < block.bottom);
    assert.deepEqual(inside, [], "No marks between the panels of the frameless block");
  } finally { await view.close(); }
});

test("Drawing sheet keeps the L on a corner set back by less than one grid gap", async () => {
  const scale = 2, stroke = 1;
  const view = await open(scale, sheetTicks);
  try {
    const { wide, short, gap, tick } = await injected(view,
      '<div style="display: grid; gap: var(--presentation-grid-gap); width: 200px">'
      + '<div data-test="wide" class="card" style="height: 60px"></div>'
      + '<div data-test="short" class="card" style="height: 60px; width: calc(100% - var(--presentation-grid-gap) / 2)"></div></div>');
    assert.ok(wide.right - short.right > 2 && wide.right - short.right < gap, `Expected a setback under ${gap}px, got ${wide.right - short.right}px`);
    const shapes = await sheetShapes(view, scale);
    const out = gap / 2 + tick / 2, far = out - stroke;
    checkTick(shapes, scale, wide.right + far, wide.bottom + far, tick, tick);
    checkTick(shapes, scale, short.right + far, short.bottom + far, tick, tick);
    checkTick(shapes, scale, wide.left - out, (wide.bottom + short.top) / 2, tick, 1);
  } finally { await view.close(); }
});

test("Drawing sheet keeps the L on panels that meet only at a corner", async () => {
  const scale = 2, stroke = 1;
  const view = await open(scale, sheetTicks);
  try {
    const { first, second, gap, tick } = await injected(view,
      '<div style="display: grid; grid-template-columns: 1fr 1fr; gap: var(--presentation-grid-gap)">'
      + '<div data-test="first" class="card" style="height: 60px"></div>'
      + '<div data-test="second" class="card" style="grid-column: 2; grid-row: 2; height: 60px"></div></div>');
    assert.ok(Math.abs(second.left - first.right - gap) <= 0.5 && Math.abs(second.top - first.bottom - gap) <= 0.5, "The panels sit one grid gap apart on both axes");
    const shapes = await sheetShapes(view, scale);
    const x = (first.right + second.left) / 2, y = (first.bottom + second.top) / 2;
    const hits = shapes.filter(s => Math.max(Math.abs((s.left + s.right) / 2 - x), Math.abs((s.top + s.bottom) / 2 - y)) < tick);
    const side = 2 * tick * scale - stroke * scale, area = 2 * side * stroke * scale - (stroke * scale) ** 2;
    assert.deepEqual(hits.map(s => [Math.round((s.right - s.left) * scale), Math.round((s.bottom - s.top) * scale), s.area]), [[side, side, area]], "Both exposed corners draw an L, back to back at the gap center");
  } finally { await view.close(); }
});

test("Forced colors hide every sheet mark instead of drawing its border", async () => {
  const view = await open(1, sheetTicks);
  try {
    await view.page.emulateMedia({ forcedColors: "active" });
    const drawn = await view.page.evaluate(() => [...document.querySelectorAll(".card, .table-wrap, main")]
      .map(el => ({ el, after: getComputedStyle(el, "::after") }))
      .filter(({ after }) => after.display !== "none" && after.content !== "none" && parseFloat(after.borderTopWidth) > 0)
      .map(({ el }) => `${el.tagName}.${[...el.classList].join(".")}`));
    assert.deepEqual(drawn, [], "No panel draws its mark border in forced colors");
  } finally { await view.close(); }
});
