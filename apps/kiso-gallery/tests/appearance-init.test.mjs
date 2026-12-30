import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { runInNewContext } from "node:vm";
import { firstVisitDefaults, legacyDefaults, presetDefaults, randomAppearance } from "../src/appearance-settings.ts";

const source = readFileSync(new URL("../public/appearance-init.js", import.meta.url), "utf8");
function boot(values = {}, blocked = false, phone = false) {
  const storage = new Map(Object.entries(values));
  const dataset = {};
  const listeners = [];
  const query = { matches: phone, addEventListener: (_, listener) => listeners.push(listener) };
  const window = { matchMedia: () => query };
  runInNewContext(source, {
    window,
    document: { documentElement: { dataset } },
    localStorage: {
      getItem(key) { if (blocked) throw Error("Storage blocked"); return storage.get(key) ?? null; },
      setItem(key, value) { if (blocked) throw Error("Storage blocked"); storage.set(key, value); },
    },
  });
  const resize = matches => { query.matches = matches; for (const listener of listeners) listener(); };
  return { api: window.kisoAppearance, dataset, storage, resize };
}

test("shadow migration preserves legacy elevation without rerunning Pixel size migration", () => {
  for (const version of [undefined, 1, 2]) {
    const saved = { version, borderStyle: "solid", cornerStyle: "pixel", cornerSize: "large", frameDetail: "small" };
    const first = boot({ "kiso-gallery-appearance": JSON.stringify(saved) });
    assert.equal(first.dataset.shadowStyle, "auto");
    if (version === 2) assert.equal(first.dataset.cornerSize, "large");
    first.api.save({ ...first.api.read(), shadowStyle: "soft", cornerSize: "large", frameDetail: "small", outerShadowStyle: "hard", phoneShadowStyle: "none" });
    const second = boot(Object.fromEntries(first.storage));
    assert.equal(second.dataset.shadowStyle, "soft");
    assert.equal(second.dataset.outerShadowStyle, "hard");
    assert.equal(second.dataset.cornerSize, "large");
    assert.equal(second.dataset.frameDetail, "small");
    assert.equal(JSON.parse(second.storage.get("kiso-gallery-appearance")).version, 3);
    second.resize(true);
    assert.equal(second.dataset.shadowStyle, "none");
    second.resize(false);
    assert.equal(second.dataset.shadowStyle, "soft");
    second.api.save(second.api.defaults);
    assert.equal(second.dataset.shadowStyle, "soft");
  }
  for (const value of ["{", "null", "[]", "{}", '{"shadowStyle":"invalid"}']) {
    assert.equal(boot({ "kiso-gallery-appearance": value }).dataset.shadowStyle, "soft");
  }
});

const initialLook = { theme: "system", accent: "violet", neutral: "snes", primary: "accent", typeface: "inter", technicalText: "sans", controlStyle: "flat", progressStyle: "continuous", panelLabels: "none", chartPalette: "series", chartLine: "straight", chartFill: "none", chartLayout: "standard", chartLegend: "table", shadowStyle: "soft", borderStyle: "solid", cornerStyle: "rounded", cornerMarks: "none", cornerSize: "large", markSize: "medium", visualStyle: "default", appShell: "inset", headerVariant: "floating", headerSize: "default", headerWidth: "page", appShellOuter: "full", shellBottom: "default", shellBottomStyle: "none", shellRight: "default", brandBar: "separate", brandStripe: "accent", pageWidth: "contained", pageAlign: "center", frameScope: "all", markScope: "panels", shadowScope: "all", markClearance: "normal", backgroundStyle: "glow", backgroundStrength: "quiet", backgroundPlacement: "both", diagramBackgroundStyle: "inherit", diagramBackgroundStrength: "inherit", frameDetail: "medium", paperTone: "theme", chromeTone: "surface", panelFill: "glass", outerBorderStyle: "none", outerCornerStyle: "square", outerCornerMarks: "none", outerShadowStyle: "none", phoneBackgroundStyle: "inherit", phoneBorderStyle: "inherit", phoneCornerStyle: "inherit", phoneCornerMarks: "inherit", phonePanelFill: "inherit", phoneShadowStyle: "inherit", landingBands: "full" };

test("appearance and preset defaults match the complete 6e814f70 settings", () => {
  assert.deepEqual(legacyDefaults, initialLook);
  assert.deepEqual(presetDefaults, {
    ...initialLook,
    neutral: "warm", shadowStyle: "none", cornerStyle: "pixel", cornerMarks: "ticks", cornerSize: "small",
    visualStyle: "editorial", headerVariant: "default", appShellOuter: "auto", pageWidth: "full", pageAlign: "start",
    backgroundStyle: "fibers", panelFill: "solid", landingBands: "inside", outerBorderStyle: "inherit",
    outerCornerStyle: "inherit", outerCornerMarks: "inherit", outerShadowStyle: "inherit",
  });
});

const plain = value => JSON.parse(JSON.stringify(value));
const shownAttributes = look => {
  const { theme, ...rest } = look;
  return { ...Object.fromEntries(Object.entries(rest).filter(([key]) => !key.startsWith("phone"))), ...(theme === "system" ? {} : { theme }) };
};

test("the first-visit look is Kiso classic, violet and system", () => {
  assert.deepEqual(firstVisitDefaults, {
    ...presetDefaults,
    theme: "system", accent: "violet", neutral: "warm", technicalText: "sans",
    shadowStyle: "soft", borderStyle: "solid", cornerStyle: "square", cornerSize: "medium",
    visualStyle: "default", appShell: "default", frameScope: "panels", backgroundStyle: "solid", panelFill: "solid",
  });
});

test("new visits use Kiso classic before React starts", () => {
  const { api, dataset, storage } = boot();
  assert.deepEqual(plain(api.read()), firstVisitDefaults);
  assert.deepEqual(plain(api.firstVisitDefaults), firstVisitDefaults);
  assert.deepEqual(dataset, shownAttributes(firstVisitDefaults));
  assert.equal(storage.size, 0, "Reading the first look saves nothing");
});

test("a first visit then one change keeps the rest of Kiso classic after a reload", () => {
  for (const change of [{ theme: "dark" }, { accent: "teal" }, { cornerStyle: "rounded" }]) {
    const { api, storage } = boot();
    const next = { ...firstVisitDefaults, ...change };
    api.save({ ...api.read(), ...change });
    const reloaded = boot(Object.fromEntries(storage));
    assert.deepEqual(plain(reloaded.api.read()), next);
    assert.deepEqual(reloaded.dataset, shownAttributes(next));
  }
});

test("a complete saved look keeps every value", () => {
  const look = { ...legacyDefaults, theme: "light", accent: "gold", cornerStyle: "asym", backgroundStyle: "grid", shadowStyle: "hard" };
  for (const saved of [look, legacyDefaults, firstVisitDefaults]) {
    const { api, dataset } = boot({ "kiso-theme": saved.theme, "kiso-accent": saved.accent, "kiso-gallery-appearance": JSON.stringify({ ...saved, version: 3 }) });
    assert.deepEqual(plain(api.read()), saved);
    assert.deepEqual(dataset, shownAttributes(saved));
  }
});

test("any earlier saved value fills the rest from the frozen SNES settings", () => {
  for (const [values, expected] of [
    [{ "kiso-theme": "dark" }, { theme: "dark" }],
    [{ "kiso-accent": "teal" }, { accent: "teal" }],
    [{ "kiso-theme": "no-such-theme" }, {}],
    [{ "kiso-gallery-appearance": JSON.stringify({ version: 3, accent: "gold" }) }, { accent: "gold" }],
    [{ "kiso-gallery-appearance": JSON.stringify({ version: 3, accent: "gold", cornerStyle: "no-such-corner" }) }, { accent: "gold" }],
    [{ "kiso-gallery-appearance": JSON.stringify({ accent: "gold" }) }, { accent: "gold", shadowStyle: "auto" }],
    [{ "kiso-gallery-appearance": "{broken" }, {}],
    [{ "kiso-gallery-project-config": "{}" }, {}],
  ]) {
    const { api, dataset } = boot(values);
    const look = { ...legacyDefaults, ...expected };
    assert.deepEqual(plain(api.read()), look, JSON.stringify(values));
    assert.deepEqual(dataset, shownAttributes(look));
  }
});

test("random appearances preserve theme and produce supported frame combinations", () => {
  const { api } = boot();
  let seed = 42;
  const random = () => ((seed = (1664525 * seed + 1013904223) >>> 0) / 2 ** 32);
  const backgrounds = new Set(), borders = new Set(), corners = new Set();
  for (let i = 0; i < 128; i++) {
    const theme = ["system", "light", "dark"][i % 3];
    const next = randomAppearance({ ...api.defaults, theme }, random);
    assert.equal(next.theme, theme);
    assert.deepEqual(JSON.parse(JSON.stringify(api.save(next))), next, "No sampled value needs validation fallback");
    assert.notEqual(next.cornerSize, "off");
    for (const [border, corner, mark] of [
      [next.borderStyle, next.cornerStyle, next.cornerMarks],
      [next.outerBorderStyle === "inherit" ? next.borderStyle : next.outerBorderStyle,
        next.outerCornerStyle === "inherit" ? next.cornerStyle : next.outerCornerStyle,
        next.outerCornerMarks === "inherit" ? next.cornerMarks : next.outerCornerMarks],
    ]) {
      if (corner === "pixel") assert(["solid", "none"].includes(border));
      if (corner === "pixel" || ["manga", "brush"].includes(border)) assert.notEqual(mark, "arcs");
      if (border === "brush") assert.notEqual(mark, "brackets");
      borders.add(border); corners.add(corner);
    }
    backgrounds.add(next.backgroundStyle);
  }
  assert.equal(backgrounds.size, 20);
  assert.equal(borders.size, 9);
  assert.equal(corners.size, 4);
});

test("existing grid saves keep the grid", () => {
  const { dataset } = boot({ "kiso-gallery-appearance": JSON.stringify({ version: 3, backgroundStyle: "grid" }) });
  assert.equal(dataset.backgroundStyle, "grid");
});

test("restores the complete appearance before React starts", () => {
  const saved = { theme: "dark", accent: "teal", borderStyle: "solid", cornerStyle: "asym", cornerMarks: "arcs", cornerSize: "large", markSize: "small", visualStyle: "editorial", appShell: "inset" };
  const { api, dataset } = boot({ "kiso-gallery-appearance": JSON.stringify(saved) });
  const attributes = Object.fromEntries(Object.entries(api.defaults).filter(([key]) => !key.startsWith("phone")));
  assert.deepEqual(dataset, { ...attributes, ...saved, shadowStyle: "auto" });
});

test("phone overrides replace main choices only below 700px", () => {
  const saved = { backgroundStyle: "fibers", cornerMarks: "ticks", phoneBackgroundStyle: "solid", phoneCornerMarks: "inherit" };
  const { dataset, resize } = boot({ "kiso-gallery-appearance": JSON.stringify(saved) }, false, true);
  assert.equal(dataset.backgroundStyle, "solid");
  assert.equal(dataset.cornerMarks, "ticks", "Inherit keeps the main choice");
  assert.equal(dataset.phoneBackgroundStyle, undefined, "Overrides are not attributes");
  resize(false);
  assert.equal(dataset.backgroundStyle, "fibers");
});

test("saves the look after its theme and accent copies", () => {
  const { api, storage } = boot();
  api.save({ ...api.defaults, accent: "red" });
  assert.deepEqual([...storage.keys()], ["kiso-theme", "kiso-accent", "kiso-gallery-appearance"]);
});

test("retains the existing theme and accent storage keys", () => {
  const { dataset } = boot({ "kiso-theme": "light", "kiso-accent": "nocturne" });
  assert.equal(dataset.theme, "light");
  assert.equal(dataset.accent, "nocturne");
  assert.equal(dataset.borderStyle, "solid");
  assert.equal(dataset.visualStyle, "default");
  assert.equal(dataset.appShell, "inset");
});

test("migrates the heading preference without overriding a saved visual style", () => {
  for (const value of ["default", "editorial"]) {
    const { api, dataset, storage } = boot({ "kiso-gallery-appearance": JSON.stringify({ pageHeader: value }) });
    assert.equal(dataset.visualStyle, value);
    assert.equal(dataset.pageHeader, undefined);
    api.save(api.read());
    assert.equal(JSON.parse(storage.get("kiso-gallery-appearance")).pageHeader, undefined);
  }
  const { dataset } = boot({ "kiso-gallery-appearance": JSON.stringify({ pageHeader: "editorial", visualStyle: "default" }) });
  assert.equal(dataset.visualStyle, "default");
});

test("ignores malformed storage and unsupported values", () => {
  for (const stored of ["{broken", "null", "42", '"text"', '{"borderStyle":"cut","cornerSize":"huge","theme":"invalid"}']) {
    const { dataset } = boot({ "kiso-gallery-appearance": stored });
    assert.equal(dataset.borderStyle, "solid");
    assert.equal(dataset.cornerSize, "large");
    assert.equal(dataset.theme, undefined);
  }
});

test("persists changes, restores them on reload, and resets system mode", () => {
  const { api, dataset, storage } = boot();
  api.save({ ...api.defaults, theme: "dark", borderStyle: "dash", cornerMarks: "none", visualStyle: "editorial", appShell: "inset" });
  assert.equal(storage.get("kiso-theme"), "dark");
  assert.equal(boot(Object.fromEntries(storage)).dataset.borderStyle, "dash");
  assert.equal(boot(Object.fromEntries(storage)).dataset.visualStyle, "editorial");
  assert.equal(boot(Object.fromEntries(storage)).dataset.appShell, "inset");
  api.save(api.defaults);
  assert.equal(dataset.theme, undefined);
  assert.equal(dataset.cornerMarks, "none");
  assert.equal(dataset.visualStyle, "default");
  assert.equal(dataset.appShell, "inset");
  assert.equal(boot(Object.fromEntries(storage)).dataset.theme, undefined);
});

test("blocked storage still allows live changes and defaults on reload", () => {
  const { api, dataset, resize } = boot({}, true);
  assert.equal(dataset.borderStyle, "solid");
  assert.doesNotThrow(() => api.save({ ...api.defaults, theme: "light", accent: "gold", borderStyle: "round", phoneBorderStyle: "rail" }));
  assert.equal(dataset.borderStyle, "solid");
  assert.equal(dataset.theme, "light");
  assert.equal(dataset.accent, "gold");
  resize(true);
  assert.equal(dataset.accent, "gold");
  assert.equal(dataset.borderStyle, "rail");
  resize(false);
  assert.equal(dataset.accent, "gold");
  assert.equal(dataset.borderStyle, "solid");
  assert.equal(boot({}, true).dataset.borderStyle, "solid");
});

test("legacy Off mark size migrates to None without enabling marks", () => {
  const { api, storage } = boot();
  api.save({ ...api.defaults, borderStyle: "round", cornerStyle: "square", cornerMarks: "arcs", cornerSize: "off", markSize: "off" });
  const { dataset } = boot(Object.fromEntries(storage));
  assert.equal(dataset.cornerSize, "off");
  assert.equal(dataset.markSize, "medium");
  assert.equal(dataset.borderStyle, "solid");
  assert.equal(dataset.cornerMarks, "none");
});

for (const cornerStyle of ["square", "soft", "round", "asym"]) test(`migrates the ${cornerStyle} border preset into an independent corner choice`, () => {
  const { dataset } = boot({ "kiso-gallery-appearance": JSON.stringify({ borderStyle: cornerStyle, cornerSize: "large" }) });
  assert.equal(dataset.borderStyle, "solid");
  assert.equal(dataset.cornerStyle, ["soft", "round"].includes(cornerStyle) ? "rounded" : cornerStyle);
  assert.equal(dataset.cornerSize, cornerStyle === "soft" ? "medium" : "large");
});

test("frameless borders retain the saved corner and mark choices", () => {
  const { api, storage } = boot();
  api.save({ ...api.defaults, borderStyle: "none", cornerStyle: "rounded", cornerMarks: "arcs" });
  const { dataset } = boot(Object.fromEntries(storage));
  assert.equal(dataset.borderStyle, "none");
  assert.equal(dataset.cornerStyle, "rounded");
  assert.equal(dataset.cornerMarks, "arcs");
});

for (const source of ["borderStyle", "cornerStyle"]) test(`normalizes saved rounded presets from ${source}`, () => {
  for (const [preset, size, expected] of [["soft", "medium", "small"], ["soft", "off", "large"], ["round", "large", "large"]]) {
    const { api, dataset, storage } = boot({ "kiso-gallery-appearance": JSON.stringify({ [source]: preset, cornerSize: size }) });
    assert.equal(dataset.cornerStyle, "rounded");
    assert.equal(dataset.cornerSize, expected);
    api.save(api.read());
    assert.deepEqual(boot(Object.fromEntries(storage)).dataset, dataset);
  }
});

for (const cornerStyle of ["rounded", "asym"]) test(`restores and saves ${cornerStyle} with an enabled size`, () => {
  const { api, dataset, storage } = boot({ "kiso-gallery-appearance": JSON.stringify({ cornerStyle, cornerSize: "off" }) });
  assert.equal(dataset.cornerSize, "large");
  const next = api.save({ ...api.read(), cornerStyle, cornerSize: "off" });
  assert.equal(next.cornerSize, "large");
  assert.equal(JSON.parse(storage.get("kiso-gallery-appearance")).cornerSize, "large");
  assert.equal(api.save({ ...next, cornerStyle: "square", cornerSize: "off" }).cornerSize, "off");
});


test("restores backgrounds, independent scopes, outer overrides and legacy values", () => {
  const saved = { theme: "dark", borderStyle: "bevel", cornerStyle: "pixel", cornerMarks: "dots", outerBorderStyle: "brush", outerCornerStyle: "rounded", outerCornerMarks: "diagonal", frameScope: "outer", markScope: "all", markClearance: "sheet", backgroundStyle: "guides", backgroundStrength: "visible", panelFill: "translucent", paperTone: "accent", backgroundPlacement: "inside", frameDetail: "large" };
  const { api, dataset, storage } = boot({ "kiso-gallery-appearance": JSON.stringify(saved) });
  for (const [key, value] of Object.entries(saved)) assert.equal(dataset[key], value, key);
  api.save(api.read());
  const restored = boot(Object.fromEntries(storage));
  assert.deepEqual(restored.dataset, dataset);
  api.save(api.defaults);
  assert.equal(dataset.backgroundStyle, "glow");
  assert.equal(dataset.outerBorderStyle, "none");
  assert.equal(dataset.markScope, "panels");
});

test("Pixel migrates its old detail size once and keeps later corner and ink changes independent", () => {
  for (const corner of ["cornerStyle", "outerCornerStyle"]) {
    const { api, dataset, storage } = boot({ "kiso-gallery-appearance": JSON.stringify({ [corner]: "pixel", cornerSize: "small", frameDetail: "large" }) });
    assert.equal(dataset.cornerSize, "large");
    api.save({ ...api.read(), cornerSize: "small", frameDetail: "medium" });
    const restored = boot(Object.fromEntries(storage));
    assert.equal(restored.dataset.cornerSize, "small");
    assert.equal(restored.dataset.frameDetail, "medium");
    assert.equal(restored.dataset.version, undefined, "Storage migration metadata is not a theme setting");
  }
});

test("restores bright and red accents in both themes before React starts", () => {
  for (const theme of ["light", "dark"]) for (const accent of ["tangerine", "red", "gold", "lime"]) {
    const { api, dataset } = boot({ "kiso-gallery-appearance": JSON.stringify({ theme, accent }) });
    assert.equal(dataset.accent, accent);
    assert.equal(dataset.theme, theme);
    assert.equal(api.read().accent, accent);
  }
});

for (const [chartLine, chartFill] of [["straight", "none"], ["stepped", "squares"], ["curved", "dots"], ["curved", "scanlines"], ["straight", "tint"]]) test(`persists ${chartLine} ${chartFill} charts independently of borders`, () => {
  const { api, storage } = boot();
  api.save({ ...api.defaults, chartLine, chartFill, cornerStyle: "square", borderStyle: "brush" });
  const { dataset } = boot(Object.fromEntries(storage));
  assert.equal(dataset.chartLine, chartLine);
  assert.equal(dataset.chartFill, chartFill);
  assert.equal(dataset.borderStyle, "brush");
  assert.equal(dataset.cornerStyle, "square");
});

test("unknown chart treatments fall back to a straight line without fill", () => {
  const { dataset } = boot({ "kiso-gallery-appearance": JSON.stringify({ chartStyle: "unknown", chartFill: "unknown" }) });
  assert.equal(dataset.chartLine, "straight");
  assert.equal(dataset.chartFill, "none");
});

test("a saved chart style becomes its line and fill", () => {
  const { dataset } = boot({ "kiso-gallery-appearance": JSON.stringify({ chartStyle: "halftone" }) });
  assert.equal(dataset.chartLine, "straight");
  assert.equal(dataset.chartFill, "dots");
  assert.equal(dataset.chartStyle, undefined);
});
