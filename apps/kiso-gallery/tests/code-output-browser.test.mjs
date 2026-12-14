import assert from "node:assert/strict";
import { after, before } from "node:test";
import { test } from "./shard.mjs";
import { fileURLToPath } from "node:url";
import { createServer, preview } from "vite";

const engines = await import(process.env.PLAYWRIGHT_MODULE || "playwright");
const engine = process.env.BROWSER || "chromium";
let server;
let browser;
let base;
before(async () => {
  server = await preview({ root: fileURLToPath(new URL("../", import.meta.url)), configFile: false, logLevel: "error", preview: { host: "127.0.0.1", port: 0 } });
  base = `http://127.0.0.1:${server.httpServer.address().port}/`;
  browser = await engines[engine].launch();
});
after(async () => {
  await browser?.close();
  if (server) await new Promise(resolve => server.httpServer.close(resolve));
});

async function open(id, width = 1280) {
  const page = await browser.newPage({ viewport: { width, height: 900 } });
  page.setDefaultTimeout(5000);
  await page.route("https://fonts.googleapis.com/**", route => route.abort());
  await page.goto(`${base}#components/${id}`);
  await page.locator(`[data-slot="${id}"]`).first().waitFor();
  return page;
}

test("TestRunner rows without an index and with a long group fit a 390px viewport", async () => {
  const page = await open("test-runner", 390);
  try {
    const report = await page.evaluate(() => {
      const list = document.querySelector('[data-slot="test-runner"] .test-runner-list');
      const row = list.querySelector('.test-runner-row[data-status="pass"]').cloneNode(true);
      row.querySelector(".test-runner-index").remove();
      row.querySelector(".test-runner-group").textContent = "Exercise group with a very long label that names the whole chapter".repeat(2);
      row.querySelector(".test-runner-time").textContent = "1 ms";
      list.append(row);
      const filter = document.querySelector('[data-slot="test-runner"] [aria-label="Group"] button:last-child');
      filter.textContent = "AnotherVeryLongGroupLabelWithoutSpacesThatMustWrapInsideTheButton";
      const name = row.querySelector(".test-runner-name").getBoundingClientRect();
      const runner = document.querySelector('[data-slot="test-runner"]').getBoundingClientRect();
      return { page: document.documentElement.scrollWidth, view: innerWidth, name: name.width, right: Math.max(name.right,
        row.getBoundingClientRect().right, filter.getBoundingClientRect().right), edge: runner.right,
        column: getComputedStyle(row.querySelector(".test-runner-name")).gridColumnStart };
    });
    assert.ok(report.page <= report.view, `page ${report.page} > ${report.view}`);
    assert.ok(report.right <= report.edge + 1, `content ${report.right} > runner ${report.edge}`);
    assert.equal(report.column, "4");
    assert.ok(report.name > 40, `name width ${report.name}`);
  } finally { await page.close(); }
});

test("TestRunner falls back to all groups when a rerun drops the chosen group", async () => {
  const page = await open("test-runner");
  try {
    const runner = page.locator('[data-slot="test-runner"]');
    await runner.locator('[aria-label="Group"] button', { hasText: "Exercise 1" }).click();
    assert.equal(await runner.locator(".test-runner-row").count(), 2);
    await runner.getByRole("button", { name: "Rerun failed" }).click();
    assert.equal(await runner.locator(".test-runner-row").count(), 2);
    assert.equal(await runner.locator('.test-runner-row[data-status="fail"]').count(), 2);
    assert.equal(await runner.locator('[aria-label="Group"] button', { hasText: "All groups" }).getAttribute("aria-pressed"), "true");
    await runner.getByRole("button", { name: "Rerun", exact: true }).click();
    assert.equal(await runner.locator('[aria-label="Group"] button', { hasText: "All groups" }).getAttribute("aria-pressed"), "true");
    assert.equal(await runner.locator('[aria-label="Group"] button', { hasText: "Exercise 1" }).getAttribute("aria-pressed"), "false");
    assert.equal(await runner.locator(".test-runner-row").count(), 5);
  } finally { await page.close(); }
});

test("OutputPanel without defaultValue keeps its tab when tabs reorder, drop and come back, and resets after all tabs clear", async () => {
  const server = await createServer({ root: fileURLToPath(new URL("./fixtures/", import.meta.url)), configFile: false,
    logLevel: "error", server: { host: "127.0.0.1", port: 0 } });
  await server.listen();
  const page = await browser.newPage();
  try {
    page.setDefaultTimeout(5000);
    await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/output-panel-tabs.html`);
    const selected = () => page.locator('[role="tab"][aria-selected="true"]').textContent();
    const set = name => page.locator(`[data-set="${name}"]`).click();
    assert.equal(await selected(), "A");
    await set("reorder");
    assert.equal(await selected(), "A");
    await set("all");
    await page.getByRole("tab", { name: "B" }).click();
    assert.equal(await selected(), "B");
    await set("dropB");
    assert.equal(await selected(), "A");
    await set("all");
    assert.equal(await selected(), "A");
    await set("none");
    assert.equal(await page.locator('[role="tab"]').count(), 0);
    await set("reorder");
    assert.equal(await selected(), "C");
    assert.equal(await page.locator('[role="tabpanel"][data-state="active"]').textContent(), "C body");
    await set("all");
    await page.getByRole("tab", { name: "B" }).click();
    assert.equal(await selected(), "B");
    await set("none");
    assert.equal(await page.locator('[role="tab"]').count(), 0);
    await set("all");
    assert.equal(await selected(), "A");
    assert.equal(await page.locator('[role="tabpanel"][data-state="active"]').textContent(), "A body");
  } finally {
    await page.close();
    await server.close();
  }
});

test("OutputPanel keeps a tab's state across tab switches and preserves cell whitespace", async () => {
  const page = await open("output-panel");
  try {
    const panel = page.locator('[data-slot="output-panel"]');
    await panel.getByRole("tab", { name: /Tests/ }).click();
    const runner = panel.locator('[data-slot="test-runner"]');
    await runner.locator('[aria-label="Filter tests"] button', { hasText: "Failed" }).click();
    await runner.locator("button.test-runner-head").first().click();
    await panel.getByRole("tab", { name: /Result/ }).click();
    assert.equal(await runner.isVisible(), false);
    assert.equal(await page.locator('[role="tabpanel"]:visible').count(), 1);
    assert.equal(await panel.locator(".result-grid-table td").first().evaluate(cell => getComputedStyle(cell).whiteSpace), "pre");
    await panel.getByRole("tab", { name: /Tests/ }).click();
    assert.equal(await runner.locator(".test-runner-row").count(), 2);
    assert.equal(await runner.locator("button.test-runner-head").first().getAttribute("aria-expanded"), "true");
  } finally { await page.close(); }
});
