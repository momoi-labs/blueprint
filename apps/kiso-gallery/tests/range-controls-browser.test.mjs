import assert from "node:assert/strict";
import { after, before } from "node:test";
import { test } from "./shard.mjs";
import { fileURLToPath } from "node:url";
import { createServer, preview } from "vite";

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

async function openPreview(options = {}) {
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, reducedMotion: "reduce", ...options });
  try {
    const page = await context.newPage();
    await page.route("https://fonts.googleapis.com/**", route => route.abort());
    await page.goto(url + "#accents");
    await page.locator(".aresta-preview-main").first().waitFor();
    return { page, close: () => context.close() };
  } catch (error) {
    await context.close();
    throw error;
  }
}

test("Stepper keeps keyboard focus after a button press", async () => {
  const { page, close } = await openPreview();
  try {
    const spin = page.getByRole("spinbutton", { name: "Border width" }).first();
    const scope = page.locator(".kiso-stepper").first();
    const start = Number(await spin.getAttribute("aria-valuenow"));
    await scope.getByRole("button", { name: "Increase" }).click();
    assert.equal(Number(await spin.getAttribute("aria-valuenow")), start + 1);
    assert.equal(await spin.evaluate(el => el === document.activeElement), true);
    await page.keyboard.press("ArrowDown");
    assert.equal(Number(await spin.getAttribute("aria-valuenow")), start);
  } finally { await close(); }
});

test("Slider thumb stays inside the control at min and max", async () => {
  const { page, close } = await openPreview();
  try {
    const slider = page.getByRole("slider", { name: "Window opacity" }).first();
    await slider.focus();
    for (const key of ["Home", "End"]) {
      await page.keyboard.press(key);
      const box = await slider.evaluate(el => {
        const c = el.getBoundingClientRect(), t = el.querySelector(".kiso-slider-thumb").getBoundingClientRect();
        return { cl: c.left, cr: c.right, tl: t.left, tr: t.right };
      });
      assert.ok(box.tl >= box.cl - 0.5 && box.tr <= box.cr + 0.5, `${key}: ${JSON.stringify(box)}`);
      if (key === "Home") assert.ok(Math.abs(box.tl - box.cl) <= 0.5, JSON.stringify(box));
      else assert.ok(Math.abs(box.tr - box.cr) <= 0.5, JSON.stringify(box));
    }
    const y = await page.evaluate(() => window.scrollY);
    await page.keyboard.press("PageDown");
    assert.equal(await page.evaluate(() => window.scrollY), y);
  } finally { await close(); }
});

test("Slider and Stepper reach 44px targets on a coarse pointer", async () => {
  const { page, close } = await openPreview({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 900 } });
  try {
    assert.equal(await page.evaluate(() => matchMedia("(pointer: coarse)").matches), true);
    const control = await page.locator(".kiso-slider-control").first().boundingBox();
    assert.ok(control.height >= 44, JSON.stringify(control));
    const stepper = page.locator(".kiso-stepper").first();
    const dec = await stepper.getByRole("button", { name: "Decrease" }).boundingBox();
    const val = await stepper.getByRole("spinbutton").boundingBox();
    const inc = await stepper.getByRole("button", { name: "Increase" }).boundingBox();
    for (const box of [dec, inc]) assert.ok(box.width >= 44 && box.height >= 44, JSON.stringify(box));
    assert.ok(dec.x + dec.width <= val.x + 0.5 && val.x + val.width <= inc.x + 0.5, JSON.stringify({ dec, val, inc }));
  } finally { await close(); }
});

test("Slider squares off under square and pixel frames outside Aresta", async () => {
  const { page, close } = await openPreview();
  try {
    const radii = await page.evaluate(() => {
      const preview = document.querySelector(".aresta-preview");
      const read = () => [...preview.querySelectorAll(".kiso-slider-track, .kiso-slider-thumb")].map(el => getComputedStyle(el).borderTopLeftRadius);
      const aresta = read();
      document.documentElement.dataset.frameScope = "all";
      const out = { aresta };
      for (const corner of ["square", "pixel"]) {
        document.documentElement.dataset.cornerStyle = corner;
        out[`${corner}-aresta`] = read();
        preview.dataset.visualStyle = "default";
        out[corner] = read();
        preview.dataset.visualStyle = "aresta";
      }
      return out;
    });
    assert.ok(radii.square.length >= 2);
    assert.ok(radii.square.every(r => r === "0px"), JSON.stringify(radii));
    assert.ok(radii.pixel.every(r => r === "0px"), JSON.stringify(radii));
    assert.ok(radii["square-aresta"].every(r => r !== "0px"), JSON.stringify(radii));
  } finally { await close(); }
});

async function openFixture() {
  const server = await createServer({ root: fileURLToPath(new URL("./fixtures/", import.meta.url)), configFile: false,
    logLevel: "error", server: { host: "127.0.0.1", port: 0 } });
  let page;
  const close = async () => { try { await page?.close(); } finally { await server.close(); } };
  try {
    await server.listen();
    page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
    page.setDefaultTimeout(10000);
    await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/range-controls.html`);
    await page.getByRole("spinbutton", { name: "Up stepper" }).waitFor();
    return { page, close };
  } catch (error) {
    await close();
    throw error;
  }
}

test("Slider keeps min and max when the thumb center is clicked", async () => {
  const { page, close } = await openFixture();
  try {
    for (const [name, width] of [["Default slider", 14], ["Aresta slider", 22]]) {
      const slider = page.getByRole("slider", { name });
      await slider.focus();
      for (const [key, value] of [["End", "100"], ["Home", "0"]]) {
        await page.keyboard.press(key);
        const box = await slider.locator(".kiso-slider-thumb").boundingBox();
        assert.equal(Math.round(box.width), width, name);
        await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
        assert.equal(await slider.getAttribute("aria-valuenow"), value, `${name} ${key}`);
      }
      const control = await slider.boundingBox();
      await page.mouse.click(control.x + control.width / 2, control.y + control.height / 2);
      assert.equal(await slider.getAttribute("aria-valuenow"), "50", name);
    }
  } finally { await close(); }
});

test("Slider keeps fractional bounds when the thumb center is clicked", async () => {
  const { page, close } = await openFixture();
  try {
    for (const [name, width] of [["Default fraction slider", 14], ["Aresta fraction slider", 22]]) {
      const slider = page.getByRole("slider", { name });
      await slider.focus();
      for (const [key, value] of [["End", "0.2"], ["Home", "-1"], ["End", "0.2"]]) {
        await page.keyboard.press(key);
        assert.equal(await slider.getAttribute("aria-valuenow"), value, `${name} ${key} key`);
        const box = await slider.locator(".kiso-slider-thumb").boundingBox();
        assert.equal(Math.round(box.width), width, name);
        await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
        assert.equal(await slider.getAttribute("aria-valuenow"), value, `${name} ${key} click`);
      }
    }
  } finally { await close(); }
});

test("Stepper buttons and keys step through an off-grid max on the step grid", async () => {
  const { page, close } = await openFixture();
  try {
    const down = page.getByRole("spinbutton", { name: "Down stepper" });
    const dec = page.locator(".kiso-stepper", { has: down }).getByRole("button", { name: "Decrease" });
    const seen = [await down.getAttribute("aria-valuenow")];
    for (let i = 0; i < 4; i++) { await dec.click(); seen.push(await down.getAttribute("aria-valuenow")); }
    assert.deepEqual(seen, ["10", "9", "6", "3", "0"]);
    assert.equal(await dec.isDisabled(), true);

    const up = page.getByRole("spinbutton", { name: "Up stepper" });
    const inc = page.locator(".kiso-stepper", { has: up }).getByRole("button", { name: "Increase" });
    const rise = [await up.getAttribute("aria-valuenow")];
    for (let i = 0; i < 4; i++) { await inc.click(); rise.push(await up.getAttribute("aria-valuenow")); }
    assert.deepEqual(rise, ["0", "3", "6", "9", "10"]);
    assert.equal(await inc.isDisabled(), true);

    for (const key of ["ArrowDown", "PageDown"]) {
      await up.focus();
      await page.keyboard.press("End");
      const keys = [await up.getAttribute("aria-valuenow")];
      for (let i = 0; i < 4; i++) { await page.keyboard.press(key); keys.push(await up.getAttribute("aria-valuenow")); }
      assert.deepEqual(keys, ["10", "9", "6", "3", "0"], key);
    }
  } finally { await close(); }
});
