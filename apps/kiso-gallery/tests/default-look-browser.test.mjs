import assert from "node:assert/strict";
import { after, before } from "node:test";
import { fileURLToPath } from "node:url";
import { preview } from "vite";
import { firstVisitDefaults, legacyDefaults } from "../src/appearance-settings.ts";
import { openGenerator, tab } from "./settings-tabs.mjs";
import { encode, recordToasts, toasted } from "./share-cases.mjs";
import { test } from "./shard.mjs";

const { chromium } = await import(process.env.PLAYWRIGHT_MODULE || "playwright");

let server, browser, url;
before(async () => {
  server = await preview({ root: fileURLToPath(new URL("../", import.meta.url)), configFile: false, logLevel: "error", preview: { host: "127.0.0.1", port: 0 } });
  url = `http://127.0.0.1:${server.httpServer.address().port}/`;
  browser = await chromium.launch();
});
after(async () => {
  await browser?.close();
  if (server) await new Promise(resolve => server.httpServer.close(resolve));
});

const read = page => page.evaluate(() => ({ ...window.kisoAppearance.read() }));
const saved = page => page.evaluate(() => JSON.parse(localStorage.getItem("kiso-gallery-appearance")));
const root = page => page.evaluate(() => ({ ...document.documentElement.dataset }));
const currentLook = page => page.locator(".catalog-generator").getByRole("status").filter({ hasText: "Current look" }).innerText();
const attributes = look => Object.fromEntries(Object.entries(look).filter(([key, value]) => !key.startsWith("phone") && !(key === "theme" && value === "system")));
const shows = async (page, look) => {
  const shown = await root(page);
  assert.deepEqual(Object.fromEntries(Object.keys(attributes(look)).map(key => [key, shown[key]])), attributes(look));
};

async function visit(run, { path = "#theme", storage = {}, colorScheme = "light" } = {}) {
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, colorScheme, reducedMotion: "reduce" });
  const page = await context.newPage();
  page.setDefaultTimeout(10_000);
  try {
    await page.addInitScript(recordToasts);
    await page.route("https://fonts.googleapis.com/**", route => route.abort());
    if (Object.keys(storage).length) {
      await page.goto(`${url}favicon.svg`);
      await page.evaluate(entries => { for (const [key, value] of entries) localStorage.setItem(key, value); }, Object.entries(storage));
    }
    await page.goto(`${url}${path}`, { waitUntil: "commit" });
    await page.locator(".component-gallery").waitFor();
    await run(page);
  } finally { await context.close(); }
}

for (const colorScheme of ["light", "dark"]) test(`nothing saved and no share link shows Kiso classic from the first paint, system ${colorScheme}`, () => visit(async page => {
  await page.addInitScript(() => {
    new MutationObserver((_, observer) => {
      if (!document.body) return;
      window.firstPaintLook = { ...document.documentElement.dataset };
      observer.disconnect();
    }).observe(document, { childList: true, subtree: true });
  });
  await page.reload();
  await page.locator(".component-gallery").waitFor();
  const first = await page.evaluate(() => window.firstPaintLook);
  for (const [key, value] of Object.entries(attributes(firstVisitDefaults))) assert.equal(first[key], value, key);
  assert.equal(first.theme, undefined, "The system decides light or dark");
  assert.deepEqual(await read(page), firstVisitDefaults);
  await shows(page, firstVisitDefaults);
  assert.match(await currentLook(page), /^Current look: Kiso classic/);
  assert.equal(await page.evaluate(() => matchMedia("(prefers-color-scheme: dark)").matches), colorScheme === "dark");
  assert.equal(await saved(page), null, "A visit alone saves nothing");
}, { colorScheme }));

test("a first visit through a share link shows the look of the link", async () => {
  const look = { accent: "gold", cornerStyle: "asym", cornerSize: "small", theme: "dark" };
  for (const [version, shadowStyle] of [[1, "auto"], [2, "none"]]) await visit(async page => {
    await page.waitForFunction(() => document.documentElement.dataset.accent === "gold");
    const expected = { ...legacyDefaults, ...look, shadowStyle };
    assert.deepEqual(await read(page), expected);
    await shows(page, expected);
  }, { path: `?appearance=${encode({ v: version, s: look })}#theme` });
});

test("a first visit through an invalid code keeps Kiso classic", () => visit(async page => {
  await toasted(page);
  assert.equal((await page.evaluate(() => window.galleryTestToasts))[0][0], "Appearance not applied");
  assert.deepEqual(await read(page), firstVisitDefaults);
}, { path: "?appearance=not-a-code#theme" }));

test("Reset restores Kiso classic, violet and system, also after a reload", () => visit(async page => {
  const panel = await openGenerator(page);
  assert.equal((await read(page)).accent, "gold");
  await panel.getByRole("button", { name: "Reset", exact: true }).click();
  assert.deepEqual(await read(page), firstVisitDefaults);
  await shows(page, firstVisitDefaults);
  await page.reload();
  await page.locator(".component-gallery").waitFor();
  assert.deepEqual(await read(page), firstVisitDefaults);
  await shows(page, firstVisitDefaults);
  assert.match(await currentLook(page), /^Current look: Kiso classic/);
}, { storage: { "kiso-gallery-appearance": JSON.stringify({ ...legacyDefaults, version: 3, theme: "dark", accent: "gold" }), "kiso-theme": "dark", "kiso-accent": "gold" } }));

test("a first visit then dark keeps Kiso classic with dark after a reload", () => visit(async page => {
  const expected = { ...firstVisitDefaults, theme: "dark" };
  const panel = await openGenerator(page);
  await tab(panel, "Theme");
  await panel.getByRole("radio", { name: "Dark theme", exact: true }).check();
  await page.waitForFunction(() => document.documentElement.dataset.theme === "dark");
  assert.deepEqual(await read(page), expected);
  assert.deepEqual(await saved(page), { ...expected, version: 3 }, "One change saves the whole look");
  await page.reload();
  await page.locator(".component-gallery").waitFor();
  assert.deepEqual(await read(page), expected);
  await shows(page, expected);
  assert.match(await currentLook(page), /^Current look: Kiso classic/);
}));

test("a complete saved look does not change", async () => {
  const look = { ...legacyDefaults, theme: "light", accent: "teal", borderStyle: "dash", backgroundStyle: "rings" };
  await visit(async page => {
    assert.deepEqual(await read(page), look);
    await shows(page, look);
    await page.reload();
    await page.locator(".component-gallery").waitFor();
    assert.deepEqual(await read(page), look);
  }, { storage: { "kiso-gallery-appearance": JSON.stringify({ ...look, version: 3 }), "kiso-theme": "light", "kiso-accent": "teal" } });
});

for (const [name, options, expected] of [
  ["a lone theme", { storage: { "kiso-theme": "dark" } }, { theme: "dark" }],
  ["a lone accent", { storage: { "kiso-accent": "teal" } }, { accent: "teal" }],
  ["an old saved look with an invalid value", { storage: { "kiso-gallery-appearance": JSON.stringify({ version: 3, accent: "gold", cornerStyle: "no-such-corner" }) } }, { accent: "gold" }],
  ["a version 1 code", { path: `?appearance=${encode({ v: 1, s: { accent: "gold", cornerStyle: "no-such-corner" } })}#theme` }, { accent: "gold", shadowStyle: "auto" }],
  ["a version 2 code", { path: `?appearance=${encode({ v: 2, s: { accent: "gold" } })}#theme` }, { accent: "gold", shadowStyle: "none" }],
]) test(`${name} keeps the frozen SNES settings for the rest`, () => visit(async page => {
  const look = { ...legacyDefaults, ...expected };
  await page.waitForFunction(accent => document.documentElement.dataset.accent === accent, look.accent);
  assert.deepEqual(await read(page), look);
  await shows(page, look);
}, options));

test("a project code shows the same look on a first visit and over the frozen SNES settings", async () => {
  const path = `?appearance=${encode({ v: 3, appearance: { accent: "gold", cornerStyle: "no-such-corner" }, structure: { pageWidth: "contained" } })}#theme`;
  const looks = [];
  for (const storage of [{}, { "kiso-theme": "system" }]) await visit(async page => {
    await page.waitForFunction(() => document.documentElement.dataset.accent === "gold");
    looks.push(await root(page));
  }, { path, storage });
  assert.deepEqual(looks[0], looks[1]);
});
