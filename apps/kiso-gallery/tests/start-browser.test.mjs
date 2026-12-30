import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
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

async function start(path, run, width = 1280) {
  const context = await browser.newContext({ viewport: { width, height: 900 }, reducedMotion: "reduce" });
  const page = await context.newPage();
  page.setDefaultTimeout(10_000);
  try {
    await context.addInitScript(() => {
      Object.defineProperty(navigator, "clipboard", { value: { writeText: async text => { window.copiedText = text; } } });
    });
    await page.goto(`${url}#${path}`);
    await page.locator(".start-steps:visible").waitFor();
    await run(page);
  } finally { await context.close(); }
}

async function copies(page) {
  const blocks = page.locator(".start-steps:visible .code-block");
  const texts = [];
  for (let index = 0; index < await blocks.count(); index++) {
    const block = blocks.nth(index);
    await page.evaluate(() => { window.copiedText = ""; });
    await block.getByRole("button", { name: /^Copy / }).click();
    await block.getByRole("button", { name: /copied/i }).waitFor();
    texts.push(await page.evaluate(() => window.copiedText));
  }
  return texts;
}

for (const width of [1280, 390]) {
  test(`Start copies every React step at ${width}px`, () => start("start", async page => {
    const texts = await copies(page);
    assert.equal(texts.length, 6);
    assert.match(texts[0], /^npm create vite@latest my-app -- --template react-ts --no-interactive\ncd my-app$/);
    assert.equal(texts[1], "npm install @momoi-labs/kiso-react");
    assert.match(texts[2], /import "@momoi-labs\/kiso-react\/styles\.css";/);
    assert.equal(texts[3], (await readFile(new URL("../src/start/first-screen.tsx", import.meta.url), "utf8")).trimEnd());
    assert(texts[3].includes('<main className="page">'), "The copied screen is a whole page");
    assert.equal(await page.locator("main").count(), 1, "The preview adds no second main");
    assert.equal(await page.locator(".start-result .page").getByText("Products", { exact: true }).count(), 1);
    assert.equal(texts[4], "npm run dev");
    assert.match(texts[5], /family=Inter.*JetBrains\+Mono/s);
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  }, width));

  test(`Start gives a coding agent its prompt, rule and contracts at ${width}px`, () => start("start/agent", async page => {
    const contracts = `${url}llms-full.txt`;
    const texts = await copies(page);
    assert.equal(texts.length, 2);
    for (const text of texts) assert(text.includes(contracts), text);
    const link = page.getByRole("link", { name: "Open llms-full.txt" });
    assert.equal(await link.getAttribute("href"), "/llms-full.txt");
    const response = await page.request.get(contracts);
    assert.equal(response.status(), 200);
    assert.match(await response.text(), /@momoi-labs\/kiso-react/);
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  }, width));
}

test("Start keeps each path in the address through the keyboard, Back and reload", () => start("start", async page => {
  const tab = name => page.getByRole("tab", { name, exact: true });
  await tab("React").focus();
  await page.keyboard.press("ArrowRight");
  await page.waitForFunction(() => location.hash === "#start/agent");
  assert.equal(await tab("Coding agent").getAttribute("aria-selected"), "true");
  assert(await tab("Coding agent").evaluate(el => el === document.activeElement), "Changing path keeps the focus on the tabs");
  await page.reload();
  await page.getByRole("link", { name: "Open llms-full.txt" }).waitFor();
  await page.goBack();
  await page.waitForFunction(() => location.hash === "#start");
  assert.equal(await tab("React").getAttribute("aria-selected"), "true");
}));
