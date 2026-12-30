import assert from "node:assert/strict";
import { after, before } from "node:test";
import { fileURLToPath } from "node:url";
import { preview } from "vite";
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

const hash = page => page.evaluate(() => location.hash);
const look = page => page.evaluate(() => ({ ...document.documentElement.dataset }));
const store = page => page.locator(".home-window").evaluate(el => ({
  title: el.querySelector("h2").textContent,
  figures: el.querySelector(".home-orders").textContent,
  chart: el.querySelector("[aria-label^='Orders per day']").getAttribute("aria-label"),
  rows: [...el.querySelectorAll("tbody tr")].map(row => [...row.cells].map(cell => cell.textContent)),
}));

async function home(run, options = {}) {
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, reducedMotion: "reduce", ...options });
  const page = await context.newPage();
  page.setDefaultTimeout(10_000);
  const problems = [];
  page.on("pageerror", error => problems.push(error.message));
  page.on("console", message => { if (message.type() === "error") problems.push(message.text()); });
  try {
    await context.addInitScript(() => {
      Object.defineProperty(navigator, "clipboard", { value: { writeText: async text => { window.copiedText = text; } } });
    });
    await page.route("https://fonts.g*/**", route => route.fulfill({ status: 200, contentType: "text/css", body: "" }));
    await page.goto(url);
    await page.locator(".home-window").waitFor();
    await run(page);
    assert.deepEqual(problems, []);
  } finally { await context.close(); }
}

for (const width of [1280, 390]) {
  test(`Home says what Kiso is and copies the install command at ${width}px`, () => home(async page => {
    assert.equal(await page.locator("h1:visible").count(), 1);
    assert.match(await page.locator(".home-copy").innerText(), /Kiso is a React component library\./);
    const copy = page.getByRole("button", { name: "Copy command", exact: true });
    await copy.focus();
    await page.keyboard.press("Enter");
    await page.getByRole("button", { name: /copied/i }).waitFor();
    assert.equal(await page.evaluate(() => window.copiedText), "npm install @momoi-labs/kiso-react");
    await page.locator(":is([role='status'], [aria-live])").filter({ hasText: "Command copied" }).first().waitFor();
  }, { viewport: { width, height: 900 } }));

  test(`Home changes the whole site between three presets and keeps the store at ${width}px`, () => home(async page => {
    const presets = page.getByRole("radiogroup", { name: "Preset", exact: true });
    assert.deepEqual(await presets.getByRole("radio").allTextContents(), ["Kiso classic", "Manga board", "pg-probe"]);
    assert(await presets.getByRole("radio", { name: "Kiso classic" }).isChecked());
    const before = await store(page);
    const seen = new Set([JSON.stringify(await look(page))]);
    for (const name of ["Manga board", "pg-probe"]) {
      await presets.getByRole("radio", { name, exact: true }).click();
      await page.getByRole("button", { name: `Preset: ${name}`, exact: true }).waitFor();
      const chosen = await look(page);
      seen.add(JSON.stringify(chosen));
      assert.deepEqual(await store(page), before, `${name} keeps the same store`);
      await page.reload();
      await page.locator(".home-window").waitFor();
      assert(await presets.getByRole("radio", { name, exact: true }).isChecked(), `${name} survives a reload`);
      assert.deepEqual(await look(page), chosen);
    }
    assert.equal(seen.size, 3);
    await presets.getByRole("radio", { name: "pg-probe" }).focus();
    await page.keyboard.down("ArrowLeft");
    await page.getByRole("button", { name: "Preset: Manga board", exact: true }).waitFor();
    await page.keyboard.up("ArrowLeft");
  }, { viewport: { width, height: 900 } }));
}

test("Home shows the same store as the approved screen", () => home(async page => {
  const shown = await store(page);
  assert.equal(shown.title, "Store overview");
  assert.match(shown.figures, /Orders.*315.*Last 30 days/);
  assert.equal(shown.chart, "Orders per day, last 30 days, 315 in total");
  assert.deepEqual(shown.rows, [["Shuriken", "182", "In stock"], ["Grappling hook", "9", "Low stock"], ["Smoke bomb", "0", "Out of stock"]]);
  assert.equal(await page.getByRole("table", { name: "Stock levels" }).count(), 1);
  assert.equal(await page.locator(".home-window .badge").count(), 3);
}));

test("Home names a preset that the switch does not list", () => home(async page => {
  await page.getByRole("button", { name: /^Preset: / }).click();
  await page.getByRole("menuitemradio", { name: "Blueprint", exact: true }).click();
  await page.getByText("Now on Blueprint.").waitFor();
  assert.equal(await page.getByRole("radiogroup", { name: "Preset" }).locator("[aria-checked='true'], :checked").count(), 0);
}));

test("Home links reach the components, Start and every part of its screen", () => home(async page => {
  const parts = page.getByRole("navigation", { name: "On this screen" });
  for (const [link, target] of [
    [page.getByRole("link", { name: "Browse components", exact: true }), "#components"],
    [page.getByRole("link", { name: "Get started", exact: true }), "#start"],
    [parts.getByRole("link", { name: /Table/ }), "#components/table"],
    [parts.getByRole("link", { name: "Sparkline" }), "#components/sparkline"],
    [parts.getByRole("link", { name: "Badge" }), "#components/badge"],
    [parts.getByRole("link", { name: "WindowFrame" }), "#components/window-frame"],
  ]) {
    await link.click();
    await page.locator(".home-window").waitFor({ state: "detached" });
    assert.equal(await hash(page), target);
    await page.waitForFunction(() => document.activeElement?.matches("h1"));
    await page.goBack();
    await page.locator(".home-window").waitFor();
  }
}));
