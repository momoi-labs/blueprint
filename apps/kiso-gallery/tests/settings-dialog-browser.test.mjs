import assert from "node:assert/strict";
import { after, before } from "node:test";
import { test } from "./shard.mjs";
import { fileURLToPath } from "node:url";
import { preview } from "vite";

const engines = await import(process.env.PLAYWRIGHT_MODULE || "playwright");
let server;
let browser;
let url;
before(async () => {
  server = await preview({ root: fileURLToPath(new URL("../", import.meta.url)), configFile: false, logLevel: "error", preview: { host: "127.0.0.1", port: 0 } });
  url = `http://127.0.0.1:${server.httpServer.address().port}/#components/settings`;
  browser = await engines[process.env.BROWSER || "chromium"].launch();
});
after(async () => {
  await browser?.close();
  if (server) await new Promise(resolve => server.httpServer.close(resolve));
});

for (const width of [390, 1280]) {
  test(`The settings dialog filters, restores and closes by keyboard at ${width}`, async () => {
    const page = await browser.newPage({ viewport: { width, height: 800 } });
    page.setDefaultTimeout(5000);
    await page.route("https://fonts.googleapis.com/**", route => route.abort());
    try {
      await page.goto(url);
      await page.getByRole("button", { name: "Open project settings" }).click();
      const dialog = page.getByRole("dialog", { name: "Project settings" });
      const search = dialog.getByRole("searchbox", { name: "Filter settings" });
      const focused = locator => locator.evaluate(element => element === document.activeElement);
      await search.waitFor();
      await page.evaluate(() => Promise.all(
        document.getAnimations()
          .filter(a => a.timeline instanceof DocumentTimeline && a.effect?.getComputedTiming().iterations !== Infinity)
          .map(a => a.finished.catch(() => {})),
      ));
      const height = (await dialog.boundingBox()).height;
      await dialog.getByRole("button", { name: "Restore Guest link lifetime" }).focus();
      await page.keyboard.press("Enter");
      const days = dialog.getByRole("spinbutton", { name: "Guest link lifetime" });
      assert.equal(await days.inputValue(), "3");
      assert.equal(await focused(days), true, "focus moves to the restored control");
      await dialog.getByRole("button", { name: "Changed 2" }).click();
      assert.equal(await dialog.locator(".settings-row").count(), 2);
      await search.fill("nothing like this");
      await dialog.getByText("No settings found").waitFor();
      assert.equal(await dialog.getByRole("status").textContent(), "0 of 11 settings");
      assert(Math.abs((await dialog.boundingBox()).height - height) < 0.5, "the dialog keeps its height");
      await dialog.getByRole("button", { name: "Clear filter" }).click();
      assert.equal(await dialog.locator(".settings-row").count(), 11);
      assert.equal(await focused(search), true, "focus returns to the filter");
      await page.keyboard.press("Escape");
      await dialog.waitFor({ state: "hidden" });
      await page.waitForFunction(() => document.activeElement?.textContent === "Open project settings");
    } finally { await page.close(); }
  });
}

test("Under Changed, focus moves to the next row and then to the filter", async () => {
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  page.setDefaultTimeout(5000);
  await page.route("https://fonts.googleapis.com/**", route => route.abort());
  try {
    await page.goto(url);
    await page.getByRole("button", { name: "Open project settings" }).click();
    const dialog = page.getByRole("dialog", { name: "Project settings" });
    await dialog.getByRole("button", { name: "Changed 3" }).click();
    const focused = locator => locator.evaluate(element => element === document.activeElement);
    const restore = async (name, left) => {
      await dialog.getByRole("button", { name: `Restore ${name}` }).focus();
      await page.keyboard.press("Enter");
      await dialog.getByRole("button", { name: `Changed ${left}` }).waitFor();
    };
    await restore("Guest link lifetime", 2);
    const extend = dialog.getByRole("switch", { name: "Extend a link" });
    assert.equal(await focused(extend), true, "next row");
    await page.keyboard.press("Space");
    await dialog.getByRole("button", { name: "Changed 1" }).waitFor();
    assert.equal(await focused(dialog.getByRole("switch", { name: "Require approval" })), true, "a Switch set back to the default");
    await restore("Require approval", 0);
    assert.equal(await focused(dialog.getByRole("searchbox", { name: "Filter settings" })), true, "no row left");
  } finally { await page.close(); }
});

test("Under Changed, restoring the last row focuses the row before it", async () => {
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  page.setDefaultTimeout(5000);
  await page.route("https://fonts.googleapis.com/**", route => route.abort());
  try {
    await page.goto(url);
    await page.getByRole("button", { name: "Open project settings" }).click();
    const dialog = page.getByRole("dialog", { name: "Project settings" });
    await dialog.getByRole("button", { name: "Changed 3" }).click();
    await dialog.getByRole("button", { name: "Restore Require approval" }).click();
    await dialog.getByRole("button", { name: "Changed 2" }).waitFor();
    assert.equal(await dialog.getByRole("switch", { name: "Extend a link" }).evaluate(element => element === document.activeElement), true);
  } finally { await page.close(); }
});

test("Under Changed, the focused control is in view after each restore on a short screen", async () => {
  await Promise.all([[812, 375], [667, 320], [390, 480], [320, 320]].map(async ([width, height]) => {
    const page = await browser.newPage({ viewport: { width, height } });
    page.setDefaultTimeout(5000);
    await page.route("https://fonts.googleapis.com/**", route => route.abort());
    try {
      await page.goto(url);
      await page.getByRole("button", { name: "Open project settings" }).click();
      const dialog = page.getByRole("dialog", { name: "Project settings" });
      await dialog.getByRole("button", { name: "Changed 3" }).click();
      const focused = async part => {
        await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
        return page.evaluate(part => {
          const element = document.activeElement;
          const box = element.getBoundingClientRect();
          const area = element.closest(part)?.getBoundingClientRect();
          const hit = document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2);
          return { row: element.closest("[data-setting]")?.dataset.setting ?? element.getAttribute("aria-label"), inside: Boolean(area) && box.top >= area.top - 0.5 && box.bottom <= area.bottom + 0.5, uncovered: element === hit || element.contains(hit) };
        }, part);
      };
      for (const [name, row, part] of [["Guest link lifetime", "extend", ".dialog-body"], ["Extend a link", "approval", ".dialog-body"], ["Require approval", "Filter settings", ".dialog-header"]]) {
        await dialog.getByRole("button", { name: `Restore ${name}` }).focus();
        await page.keyboard.press("Enter");
        assert.deepEqual(await focused(part), { row, inside: true, uncovered: true }, `${width}x${height} after ${name}`);
      }
    } finally { await page.close(); }
  }));
});
