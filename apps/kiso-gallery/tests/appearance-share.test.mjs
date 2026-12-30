import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { mkdir } from "node:fs/promises";
import { after, before, test } from "node:test";
import { fileURLToPath } from "node:url";
import { runInNewContext } from "node:vm";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { createServer, preview } from "vite";
import { closeGenerator, openGenerator, tab } from "./settings-tabs.mjs";
import { settingsText, shareCode, shareLink, shareText, readShare } from "../src/appearance-share.ts";
// Load Playwright before any test is registered. An await between the tests
// and the hooks below lets the runner start the tests first, and the after
// hook can then run before the before hook, leaving a browser and a server
// open that keep the process alive.
const { chromium } = await import(process.env.PLAYWRIGHT_MODULE || "playwright");

const source = readFileSync(new URL("../public/appearance-init.js", import.meta.url), "utf8");
const window = { matchMedia: () => ({ matches: false, addEventListener() {} }) };
runInNewContext(source, { window, document: { documentElement: { dataset: {} } }, localStorage: { getItem: () => null, setItem() {} } });
const { defaults, firstVisitDefaults, options } = window.kisoAppearance;
const kit = { defaults, options };
const plain = value => JSON.parse(JSON.stringify(value));

test("all 5,760 appearance tuples preserve shadows through JSON, code and URLs", () => {
  let count = 0;
  for (const theme of ["light", "dark"]) for (const borderStyle of options.borderStyle)
    for (const cornerStyle of options.cornerStyle) for (const cornerSize of options.cornerSize)
      for (const cornerMarks of options.cornerMarks) for (const shadowStyle of ["none", "hard", "soft"]) {
        const look = { ...defaults, theme, borderStyle, cornerStyle, cornerSize, cornerMarks, shadowStyle };
        for (const input of [settingsText(look), shareText(look, kit), shareCode(look, kit), shareLink(look, kit, {}, "https://example.test/#components/diagram")]) {
          const result = readShare(input, kit);
          assert.deepEqual(plain(result.settings), look);
          assert.deepEqual(result.skipped, []);
        }
        count++;
      }
  assert.equal(count, 5760);
});

test("main, outer, phone and Diagram shadow overrides round-trip independently", () => {
  const modes = ["none", "hard", "soft", "auto"];
  const schema = { diagram: { shadowStyle: modes } };
  for (const shadowStyle of modes) for (const outerShadowStyle of ["inherit", ...modes])
    for (const phoneShadowStyle of ["inherit", ...modes]) for (const local of [undefined, ...modes]) {
      const look = { ...defaults, shadowStyle, outerShadowStyle, phoneShadowStyle };
      const demos = local === undefined ? {} : { diagram: { shadowStyle: local } };
      for (const input of [settingsText(look, demos), shareCode(look, kit, demos), shareLink(look, kit, demos, "https://example.test/")]) {
        const result = readShare(input, kit, schema);
        assert.deepEqual(plain(result.settings), look);
        assert.deepEqual(result.demos, demos);
        assert.deepEqual(result.skipped, []);
      }
    }
  assert.equal(readShare('{"v":1,"s":{}}', kit).settings.shadowStyle, "auto");
  assert.equal(readShare('{"v":2,"s":{}}', kit).settings.shadowStyle, "none");
});

test("a share code carries every setting, including frame scope and corner size", () => {
  assert.deepEqual(JSON.parse(shareText(defaults, kit)), { v: 2, s: plain(defaults) });
  assert.deepEqual(JSON.parse(shareText({ ...defaults, accent: "teal" }, kit)), { v: 2, s: { ...plain(defaults), accent: "teal" } });
  assert.match(shareCode({ ...defaults, accent: "teal" }, kit), /^[A-Za-z0-9_-]+$/);
});

test("copied settings carry every value, defaults included", () => {
  const copied = JSON.parse(settingsText(defaults));
  assert.equal(copied.s.cornerSize, defaults.cornerSize);
  assert.deepEqual(Object.keys(copied.s).sort(), Object.keys(defaults).sort());
});

test("a look round-trips through a link, a code and copied JSON, phone overrides included", () => {
  const look = { ...defaults, theme: "dark", accent: "gold", borderStyle: "manga", phoneBackgroundStyle: "grid", phoneCornerStyle: "rounded", phonePanelFill: "translucent" };
  const link = shareLink(look, kit, {}, "https://example.test/gallery/?x=1#components/button");
  assert.equal(new URL(link).hash, "#components/button");
  for (const input of [link, shareCode(look, kit), shareText(look, kit), settingsText(look)]) {
    const result = readShare(input, kit);
    assert.deepEqual(plain(result.settings), look);
    assert.deepEqual(result.skipped, []);
  }
});

test("an invalid value is skipped and the rest applies", () => {
  const result = readShare(JSON.stringify({ v: 1, s: { accent: "teal", borderStyle: "wavy", phoneCornerStyle: 3 } }), kit);
  assert.equal(result.settings.accent, "teal");
  assert.equal(result.settings.borderStyle, defaults.borderStyle);
  assert.equal(result.settings.phoneCornerStyle, "inherit");
  assert.deepEqual(result.skipped, ["borderStyle (invalid value)", "phoneCornerStyle (invalid value)"]);
});

test("an unknown key is skipped and the rest applies", () => {
  const result = readShare('{"v":1,"s":{"accent":"red","sparkle":"max","toString":"y"}}', kit);
  assert.equal(result.settings.accent, "red");
  assert.deepEqual(result.skipped, ["sparkle (unknown setting)", "toString (unknown setting)"]);
});

test("a link from before the chart split keeps its look", () => {
  const result = readShare(JSON.stringify({ v: 1, s: { chartStyle: "halftone", chartLine: "curved" } }), kit);
  assert.equal(result.settings.chartLine, "curved");
  assert.equal(result.settings.chartFill, "dots");
  assert.deepEqual(result.skipped, []);
});

test("a newer version still applies what is valid and says so", () => {
  const result = readShare(JSON.stringify({ v: 9, s: { accent: "lime" } }), kit);
  assert.equal(result.settings.accent, "lime");
  assert.equal(result.skipped.length, 1);
});

test("a malformed code never throws and applies nothing", () => {
  for (const input of ["", "   ", "%%%", "not base64!", "e30", "W10", "bnVsbA", "{", '{"v":1}', '{"v":1,"s":[]}', "?appearance=%E0%A4%A", "https://x.test/?appearance=@@"]) {
    const result = readShare(input, kit);
    assert.equal(result.settings, null, input);
    assert(result.error, input);
  }
});

const schema = { diagram: { edges: ["orthogonal", "curve"], direction: ["right", "down", "grid"] } };

test("demo options travel in their own key, through a link, a code and copied JSON", () => {
  const diagram = { edges: "curve", direction: "down" };
  assert.deepEqual(JSON.parse(shareText(defaults, kit, { diagram, table: {} })), { v: 2, s: plain(defaults), diagram });
  assert.deepEqual(JSON.parse(settingsText(defaults, { diagram })).diagram, diagram);
  for (const input of [shareLink(defaults, kit, { diagram }, "https://example.test/"), shareCode(defaults, kit, { diagram }), settingsText(defaults, { diagram })]) {
    const result = readShare(input, kit, schema);
    assert.deepEqual(plain(result.demos), { diagram });
    assert.deepEqual(result.skipped, []);
  }
});

test("a bad demo option is skipped and the rest applies", () => {
  const result = readShare(JSON.stringify({ v: 1, s: {}, diagram: { edges: "zigzag", direction: "grid", glow: "on" }, sparkle: {} }), kit, schema);
  assert.deepEqual(plain(result.demos), { diagram: { direction: "grid" } });
  assert.deepEqual(result.skipped, ["diagram.edges (invalid value)", "diagram.glow (unknown setting)", "sparkle (unknown setting)"]);
});

test("every demo with options keeps them where Share can read them", () => {
  const folder = new URL("../../../kiso/blocks/react-prototype/src/", import.meta.url);
  const demos = readdirSync(folder, { recursive: true }).filter(file => file.endsWith(".tsx") && readFileSync(new URL(file, folder), "utf8").includes("<DemoSettings "));
  assert(demos.length >= 7);
  for (const file of demos) assert.match(readFileSync(new URL(file, folder), "utf8"), /useDemoOptions</, `${file} keeps options in local state`);
});

const scopes = [["diagram", "diagram"], ["alert", "alert"], ["toast", "toast"], ["table", "table"], ["pane-grid", "paneGrid"],
  ["scope-switcher", "scopeSwitcher"], ["form-field", "inlineFields"], ["app-shell", "applicationShell"],
  ["site-section", "siteSection"], ["site-header", "siteHeader"], ["site-heading", "siteHeading"]];
const renamed = { alert: { content: { short: "simple", long: "detailed", rich: "full" } } };

test("every demo value a share accepts is the chosen option of its control", async () => {
  const root = fileURLToPath(new URL("../../../", import.meta.url));
  const vite = await createServer({ root, configFile: false, logLevel: "error", appType: "custom", optimizeDeps: { noDiscovery: true }, server: { middlewareMode: true, watch: null, ws: false } });
  globalThis.matchMedia = () => ({ matches: true });
  try {
    const { demoSchema } = await vite.ssrLoadModule("/apps/kiso-gallery/src/appearance-share-ui.tsx");
    const { DemoOptionsContext } = await vite.ssrLoadModule("/kiso/blocks/react-prototype/src/demo-settings.tsx");
    const { Demo } = await vite.ssrLoadModule("/kiso/blocks/react-prototype/src/demos/index.tsx");
    const { Toasts } = await vite.ssrLoadModule("@momoi-labs/kiso-react");
    const chosen = (id, demos) => {
      const context = { options: demos, setOptions() {} };
      const html = renderToStaticMarkup(createElement(Toasts, null, createElement(DemoOptionsContext.Provider, { value: context }, createElement(Demo, { id }))));
      return [...html.matchAll(/<select[\s\S]*?<\/select>/g)].map(([select]) => /<option(?=[^>]* selected="")[^>]* value="([^"]*)"/.exec(select)?.[1]);
    };
    assert.deepEqual(scopes.map(([, scope]) => scope).sort(), Object.keys(demoSchema).sort());
    const schema = { ...demoSchema, header: { variant: options.headerVariant, size: options.headerSize } };
    const missing = [];
    for (const [id, scope] of [...scopes, ["header", "header"]]) {
      for (const [key, values] of Object.entries(schema[scope])) {
        const drawn = values.map(value => chosen(id, { [scope]: { [key]: value } }));
        const unmatched = drawn[0].map((_, control) => values.filter((value, index) => drawn[index][control] !== (renamed[scope]?.[key]?.[value] ?? value)));
        const [fewest] = unmatched.sort((a, b) => a.length - b.length);
        if (fewest.length) missing.push(`${scope}.${key}: ${fewest.join(", ")}`);
      }
    }
    assert.deepEqual(missing, []);
  } finally {
    delete globalThis.matchMedia;
    await vite.close();
  }
});

const screenshots = process.env.SCREENSHOT_DIR;
let server, browser, url;
before(async () => {
  if (screenshots) await mkdir(screenshots, { recursive: true });
  server = await preview({ root: fileURLToPath(new URL("../", import.meta.url)), configFile: false, logLevel: "error", preview: { host: "127.0.0.1", port: 0 } });
  url = `http://127.0.0.1:${server.httpServer.address().port}/`;
  browser = await chromium.launch();
});
after(async () => {
  await browser?.close();
  if (server) await new Promise(resolve => server.httpServer.close(resolve));
});
async function open(path, width = 1440, colorScheme = "dark") {
  const context = await browser.newContext({ viewport: { width, height: 900 }, colorScheme, permissions: ["clipboard-read", "clipboard-write"] });
  const page = await context.newPage();
  page.setDefaultTimeout(5000);
  await page.route("https://fonts.googleapis.com/**", route => route.abort());
  await page.goto(`${url}${path}`);
  return page;
}

test("opening a share link applies and saves the look, then cleans the URL", async () => {
  const look = { ...defaults, accent: "teal", borderStyle: "dash", phoneBackgroundStyle: "grid" };
  const page = await open(`?appearance=${shareCode(look, kit)}&keep=1#components/button`);
  try {
    await page.waitForFunction(() => document.documentElement.dataset.accent === "teal");
    assert.equal(await page.evaluate(() => document.documentElement.dataset.borderStyle), "dash");
    assert.deepEqual(await page.evaluate(() => window.kisoAppearance.read()), look);
    assert.equal(new URL(page.url()).search, "?keep=1");
    assert.equal(new URL(page.url()).hash, "#components/button");
    await page.getByText("Appearance applied", { exact: true }).waitFor();
    await page.reload();
    assert.equal(await page.evaluate(() => document.documentElement.dataset.accent), "teal");
  } finally { await page.context().close(); }
});

test("a share link with bad parts applies the rest and names what it skipped", async () => {
  const code = Buffer.from(JSON.stringify({ v: 1, s: { accent: "gold", borderStyle: "wavy", sparkle: 1 } })).toString("base64url");
  const page = await open(`?appearance=${code}`);
  try {
    await page.waitForFunction(() => document.documentElement.dataset.accent === "gold");
    await page.getByText("Appearance applied, 2 skipped", { exact: true }).waitFor();
    await page.getByText("Skipped: borderStyle (invalid value), sparkle (unknown setting).", { exact: true }).waitFor();
  } finally { await page.context().close(); }
});

test("a malformed share link leaves the gallery working", async () => {
  const page = await open("?appearance=%%%garbage#components/button");
  try {
    await page.getByText("Appearance not applied", { exact: true }).waitFor();
    assert.equal(await page.evaluate(() => document.documentElement.dataset.accent), defaults.accent);
    assert.equal(new URL(page.url()).search, "");
    await page.locator('.catalog-header a[href="#theme"]').first().waitFor();
  } finally { await page.context().close(); }
});

for (const [width, colorScheme] of [[1440, "light"], [1440, "dark"], [390, "light"], [390, "dark"]]) {
  test(`Share actions copy a link, copy settings and paste them at ${width}px ${colorScheme}`, async () => {
    const page = await open("#components/button", width, colorScheme);
    try {
      const menu = (await openGenerator(page)).getByRole("button", { name: "Share", exact: true });
      await menu.click();
      if (screenshots) await page.screenshot({ path: `${screenshots}/share-menu-${width}-${colorScheme}.png` });
      await page.getByRole("menuitem", { name: "Copy link" }).click();
      await page.getByText("Link copied", { exact: true }).waitFor();
      const link = await page.evaluate(() => navigator.clipboard.readText());
      assert(new URL(link).searchParams.get("appearance") !== null);
      assert.equal(new URL(link).hash, "#theme");
      await menu.click();
      await page.getByRole("menuitem", { name: "Copy settings" }).click();
      await page.getByText("Settings copied", { exact: true }).waitFor();
      assert.deepEqual(JSON.parse(await page.evaluate(() => navigator.clipboard.readText())).s, { ...firstVisitDefaults }, "Copied settings include values equal to the defaults");
      await page.evaluate(() => navigator.clipboard.writeText('{"v":1,"s":{"accent":"red","bogus":"x"}}'));
      await menu.click();
      await page.getByRole("menuitem", { name: "Paste settings" }).click();
      await page.getByText("Appearance applied, 1 skipped", { exact: true }).waitFor();
      assert.equal(await page.evaluate(() => document.documentElement.dataset.accent), "red");
      if (screenshots) await page.screenshot({ path: `${screenshots}/share-pasted-${width}-${colorScheme}.png` });
    } finally { await page.context().close(); }
  });
}

test("every preset retains its shadow through actual clipboard and fresh-context URLs", async () => {
  const presets = [["Kiso classic", "soft"], ["Blueprint", "none"], ["Drawing plate", "hard"],
    ["Drafting sheet", "none"], ["Pixel workshop", "hard"], ["Manga board", "hard"],
    ["Brush study", "soft"], ["Momoi signature", "soft"], ["Pixel everywhere", "hard"]];
  const page = await open("#components/card");
  try {
    const panel = await openGenerator(page);
    await tab(panel, "Look");
    const copy = async action => {
      await panel.getByRole("button", { name: "Share", exact: true }).click();
      await page.getByRole("menuitem", { name: action, exact: true }).click();
      await page.getByText(action === "Copy link" ? "Link copied" : "Settings copied", { exact: true }).last().waitFor();
      return page.evaluate(() => navigator.clipboard.readText());
    };
    for (const [name, shadow] of presets) {
      // Repeated export notifications can cover lower presets. Activate them
      // through the keyboard rather than bypassing pointer hit testing.
      await panel.getByLabel("Presets").getByRole("button", { name, exact: true }).focus();
      await panel.getByLabel("Presets").getByRole("button", { name, exact: true }).press("Enter");
      const expected = await page.evaluate(() => window.kisoAppearance.read());
      assert.equal(expected.shadowStyle, shadow, name);
      const copied = await copy("Copy settings");
      assert.deepEqual(JSON.parse(copied).s, expected, name);
      const link = await copy("Copy link");
      const fresh = await open(link.slice(url.length));
      try {
        await fresh.waitForFunction(shadow => window.kisoAppearance?.read().shadowStyle === shadow, shadow);
        assert.deepEqual(await fresh.evaluate(() => window.kisoAppearance.read()), expected, name);
        await fresh.reload();
        assert.deepEqual(await fresh.evaluate(() => window.kisoAppearance.read()), expected, `${name} reload`);
      } finally { await fresh.context().close(); }
      await panel.getByRole("button", { name: "Reset", exact: true }).click();
      assert.equal(await page.evaluate(() => window.kisoAppearance.read().shadowStyle), "soft");
      await page.evaluate(text => navigator.clipboard.writeText(text), copied);
      await panel.getByRole("button", { name: "Share", exact: true }).click();
      await page.getByRole("menuitem", { name: "Paste settings", exact: true }).click();
      await page.getByText("Appearance applied", { exact: true }).last().waitFor();
      await page.waitForFunction(expected => {
        const read = window.kisoAppearance.read();
        return Object.keys(read).length === Object.keys(expected).length && Object.keys(expected).every(key => read[key] === expected[key]);
      }, expected).catch(() => {});
      assert.deepEqual(await page.evaluate(() => window.kisoAppearance.read()), expected, `${name} paste`);
    }
  } finally { await page.context().close(); }
});

for (const [width, colorScheme] of [[1440, "light"], [1440, "dark"], [390, "light"], [390, "dark"]]) {
  test(`all shadow scopes survive clipboard and a clean URL at ${width}px ${colorScheme}`, async () => {
    const page = await open("#components/diagram", width, colorScheme);
    try {
      await page.getByRole("group", { name: "Diagram options" }).getByRole("combobox", { name: "Node shadow", exact: true }).selectOption("soft");
      const panel = await openGenerator(page);
      const choose = (label, value) => panel.getByRole("radiogroup", { name: label, exact: true }).getByRole("radio", { name: new RegExp(`^${value}$`, "i") }).check();
      await tab(panel, "Frame");
      await choose("Panel shadow", "hard");
      const outer = panel.locator("details").filter({ has: page.locator("summary", { hasText: "Outer frame style" }) });
      if (await outer.count() && await outer.getAttribute("open") === null) await outer.locator("summary").click();
      await choose("Outer shadow", "soft");
      await tab(panel, "Phone");
      await panel.getByRole("radiogroup", { name: "Same as desktop", exact: true }).getByRole("radio", { name: "Override", exact: true }).check();
      await choose("Phone shadow", "none");
      const expected = await page.evaluate(() => window.kisoAppearance.read());
      assert.equal(expected.shadowStyle, "hard");
      assert.equal(expected.outerShadowStyle, "soft");
      assert.equal(expected.phoneShadowStyle, "none");
      const copy = async action => {
        await panel.getByRole("button", { name: "Share", exact: true }).click();
        await page.getByRole("menuitem", { name: action, exact: true }).click();
        await page.getByText(action === "Copy link" ? "Link copied" : "Settings copied", { exact: true }).last().waitFor();
        return page.evaluate(() => navigator.clipboard.readText());
      };
      const copied = await copy("Copy settings");
      assert.deepEqual(JSON.parse(copied).s, expected);
      assert.equal(JSON.parse(copied).diagram.shadowStyle, "soft");
      const link = await copy("Copy link");
      const fresh = await open(link.slice(url.length).replace("#theme", "#components/diagram"), width, colorScheme);
      try {
        await fresh.locator('.diagram-lanes[data-shadow-style="soft"]').first().waitFor();
        assert.deepEqual(await fresh.evaluate(() => window.kisoAppearance.read()), expected);
        assert.equal(await fresh.evaluate(() => document.documentElement.dataset.shadowStyle), width < 700 ? "none" : "hard");
        await fresh.reload();
        // Demo options retain their existing in-memory lifetime. The global,
        // outer and phone appearance settings persist after the URL is cleaned.
        await fresh.locator('.diagram-lanes').first().waitFor();
        assert.deepEqual(await fresh.evaluate(() => window.kisoAppearance.read()), expected);
      } finally { await fresh.context().close(); }
      await panel.getByRole("button", { name: "Reset", exact: true }).click();
      await page.evaluate(text => navigator.clipboard.writeText(text), copied);
      await panel.getByRole("button", { name: "Share", exact: true }).click();
      await page.getByRole("menuitem", { name: "Paste settings", exact: true }).click();
      await page.getByText("Appearance applied", { exact: true }).last().waitFor();
      assert.deepEqual(await page.evaluate(() => window.kisoAppearance.read()), expected);
      await closeGenerator(page);
      assert.equal(await page.locator(".diagram-lanes").first().getAttribute("data-shadow-style"), "soft");
    } finally { await page.context().close(); }
  });
}

test("Share copies the Diagram options and Paste sets them", async () => {
  const page = await open("#components/diagram");
  try {
    const options = page.getByRole("group", { name: "Diagram options" });
    const pick = (label, name) => options.getByRole("combobox", { name: label, exact: true }).selectOption({ label: name });
    await pick("Node corners", "Rounded");
    await pick("Node shadow", "Hard");
    await pick("Edge shape", "Curve");
    await pick("Layout", "Top to bottom");
    const menu = (await openGenerator(page)).getByRole("button", { name: "Share", exact: true });
    await menu.click();
    await page.getByRole("menuitem", { name: "Copy settings" }).click();
    await page.getByText("Settings copied", { exact: true }).waitFor();
    assert.deepEqual(JSON.parse(await page.evaluate(() => navigator.clipboard.readText())).diagram, { cornerStyle: "rounded", shadowStyle: "hard", edges: "curve", direction: "down" });
    await page.evaluate(() => navigator.clipboard.writeText('{"v":1,"s":{},"diagram":{"edges":"straight","arrow":"dot"}}'));
    await menu.click();
    await page.getByRole("menuitem", { name: "Paste settings" }).click();
    await page.getByText("Appearance applied", { exact: true }).waitFor();
    await closeGenerator(page);
    assert.equal(await options.getByRole("combobox", { name: "Edge shape", exact: true }).inputValue(), "straight");
    assert.equal(await options.getByRole("combobox", { name: "Arrowhead", exact: true }).inputValue(), "dot");
    assert.equal(await page.locator(".diagram").first().getAttribute("data-direction"), "right", "A pasted look replaces the earlier options");
  } finally { await page.context().close(); }
});

for (const width of [1440, 390]) {
  test(`a shared legacy Diagram shadow shows as chosen, and Pane defaults clears it and keeps focus at ${width}px`, async () => {
    const code = shareCode({ ...defaults, frameScope: "outer", shadowStyle: "soft" }, kit, { diagram: { shadowStyle: "auto" } });
    const page = await open(`?appearance=${code}#components/diagram`, width);
    try {
      const shadow = page.getByRole("group", { name: "Diagram options" }).getByRole("combobox", { name: "Node shadow", exact: true });
      const copied = async () => {
        await (await openGenerator(page)).getByRole("button", { name: "Share", exact: true }).click();
        await page.getByRole("menuitem", { name: "Copy settings" }).click();
        await page.getByText("Settings copied", { exact: true }).last().waitFor();
        const { diagram } = JSON.parse(await page.evaluate(() => navigator.clipboard.readText()));
        await closeGenerator(page);
        return diagram;
      };
      const drawn = page.locator(".catalog-preview .diagram-lanes").first();
      assert.equal(await shadow.locator("option:checked").textContent(), "Legacy elevation");
      assert.equal(await drawn.getAttribute("data-shadow-style"), "auto");
      assert.deepEqual(await copied(), { shadowStyle: "auto" });
      await shadow.focus();
      await page.keyboard.press("Home");
      await page.waitForFunction(() => !document.querySelector(".catalog-preview .diagram-lanes").hasAttribute("data-shadow-style"));
      assert.deepEqual(await shadow.locator("option").allTextContents(), ["Pane defaults", "None", "Hard", "Soft"]);
      assert.equal(await shadow.inputValue(), "inherit");
      await page.evaluate(() => new Promise(done => requestAnimationFrame(() => setTimeout(done, 0))));
      assert(await shadow.evaluate(element => element === document.activeElement), "Node shadow keeps focus after Home");
      await page.keyboard.press("Tab");
      assert(await page.evaluate(() => document.activeElement !== document.body), "Tab reaches the next control");
      assert(await shadow.isDisabled(), "Node shadow is disabled after Tab");
      assert.equal(await copied(), undefined, "The copied settings no longer hold the override");
    } finally { await page.context().close(); }
  });
}

for (const [route, scope] of scopes) {
  test(`every ${route} option in the preview is shared and reset`, async () => {
    const page = await open(`#components/${route}`);
    try {
      const section = page.locator(".catalog-preview .demo-control-bar");
      await section.locator("select, fieldset").first().waitFor();
      let controls = 0;
      for (const select of await section.locator("select").all()) {
        if (await select.isDisabled()) continue;
        const current = await select.inputValue();
        const values = await select.locator("option:not(:disabled)").evaluateAll(options => options.map(option => option.value));
        await select.selectOption(values.filter(value => value !== "inherit" && value !== current).at(-1));
        controls++;
      }
      for (const group of await section.getByRole("group").all()) {
        const radio = group.locator("input[type=radio]:not(:checked):not(:disabled):not([value=inherit])").last();
        await radio.check({ force: true });
        controls++;
      }
      const copied = async () => {
        await (await openGenerator(page)).getByRole("button", { name: "Share", exact: true }).click();
        await page.getByRole("menuitem", { name: "Copy settings" }).click();
        await page.getByText("Settings copied", { exact: true }).last().waitFor();
        return JSON.parse(await page.evaluate(() => navigator.clipboard.readText()));
      };
      assert(controls > 0);
      assert.equal(Object.keys((await copied())[scope] ?? {}).length, controls, "Each changed control is in the copied settings");
      await page.locator(".catalog-heading").getByRole("button", { name: "Reset", exact: true }).click();
      assert.deepEqual(Object.keys(await copied()), ["v", "s"], "Reset clears every demo option");
    } finally { await page.context().close(); }
  });
}

test("the Table page keeps its inline options with Share and Reset", async () => {
  const page = await open("#components/table");
  try {
    const density = page.getByRole("group", { name: "Table options" }).getByRole("combobox", { name: "Density", exact: true });
    await density.selectOption("compact");
    const menu = (await openGenerator(page)).getByRole("button", { name: "Share", exact: true });
    await menu.click();
    await page.getByRole("menuitem", { name: "Copy settings" }).click();
    await page.getByText("Settings copied", { exact: true }).waitFor();
    assert.deepEqual(JSON.parse(await page.evaluate(() => navigator.clipboard.readText())).table, { density: "compact" });
    await page.locator(".catalog-heading").getByRole("button", { name: "Reset", exact: true }).click();
    await closeGenerator(page);
    assert.equal(await density.inputValue(), "comfortable", "Reset clears the page's option");
    await page.evaluate(() => navigator.clipboard.writeText('{"v":1,"s":{},"table":{"density":"spacious"}}'));
    await openGenerator(page);
    await menu.click();
    await page.getByRole("menuitem", { name: "Paste settings" }).click();
    await page.getByText("Appearance applied", { exact: true }).waitFor();
    await closeGenerator(page);
    assert.equal(await density.inputValue(), "spacious", "A pasted look sets the page's option");
  } finally { await page.context().close(); }
});

test("Copy settings and Paste settings restore large corners on controls", async () => {
  const page = await open("#components/form-field");
  try {
    await openGenerator(page);
    await page.locator(".appearance-composition").filter({ hasText: "SNES" }).click();
    await closeGenerator(page);
    const inspect = () => page.evaluate(() => ({
      cornerSize: window.kisoAppearance.read().cornerSize,
      frameScope: window.kisoAppearance.read().frameScope,
      controlRadius: getComputedStyle(document.querySelector('.catalog-preview input')).borderRadius,
    }));
    const before = await inspect();
    assert.equal(before.cornerSize, "large");
    assert.equal(before.frameScope, "all");
    await openGenerator(page);
    await page.getByRole("button", { name: "Share", exact: true }).click();
    await page.getByRole("menuitem", { name: "Copy settings", exact: true }).click();
    const copied = JSON.parse(await page.evaluate(() => navigator.clipboard.readText()));
    assert.equal(copied.s.cornerSize, "large");
    assert.equal(copied.s.frameScope, "all");
    // The "Settings copied" toast can sit over the presets; close it first.
    await page.getByRole("region", { name: /Notifications/ }).getByRole("button", { name: /close|dismiss/i }).first().click().catch(() => {});
    await page.locator(".toast").first().waitFor({ state: "detached", timeout: 3000 }).catch(() => {});
    await page.locator(".gen-workspace").getByRole("button", { name: "Pixel everywhere", exact: true }).click();
    await closeGenerator(page);
    assert.notDeepEqual(await inspect(), before);
    await openGenerator(page);
    await page.getByRole("button", { name: "Share", exact: true }).click();
    await page.getByRole("menuitem", { name: "Paste settings", exact: true }).click();
    await page.waitForFunction(() => document.documentElement.dataset.cornerSize === "large");
    await closeGenerator(page);
    assert.deepEqual(await inspect(), before);
    await page.reload();
    assert.deepEqual(await inspect(), before);
  } finally { await page.context().close(); }
});
