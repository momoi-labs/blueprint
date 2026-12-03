import assert from "node:assert/strict";
import { before, after } from "node:test";
import { test } from "./shard.mjs";
import { fileURLToPath } from "node:url";
import { preview } from "vite";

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

async function open(hash, width) {
  const page = await browser.newPage({ viewport: { width, height: 900 }, reducedMotion: "reduce" });
  page.setDefaultTimeout(5000);
  await page.route("https://fonts.googleapis.com/**", route => route.abort());
  await page.goto(`${url}#${hash}`);
  await page.locator(".slide").first().waitFor({ timeout: 30_000 });
  return page;
}

const canvasBoxes = () => [...document.querySelectorAll(".slide")].map(slide => {
  const canvas = slide.querySelector(".slide-canvas").getBoundingClientRect();
  const scale = canvas.width / 1920;
  const outer = slide.getBoundingClientRect();
  return {
    layout: slide.dataset.layout,
    aspect: outer.width / outer.height,
    boxes: [...slide.querySelectorAll(".slide-canvas *")].filter(el => el.getClientRects().length)
      .map(el => { const r = el.getBoundingClientRect(); return [r.left - canvas.left, r.top - canvas.top, r.width, r.height].map(v => v / scale); }),
  };
});

test("slides keep one 16:9 layout from 390 to 1280 wide", async () => {
  const narrow = await open("components/slide", 390);
  const wide = await open("components/slide", 1280);
  const [a, b] = await Promise.all([narrow.evaluate(canvasBoxes), wide.evaluate(canvasBoxes)]);
  assert.equal(a.length, 26);
  assert.deepEqual(new Set(a.map(slide => slide.layout)), new Set(["title", "section", "statement", "bullets", "code", "terminal", "split", "cards", "steps", "stats", "lab", "recap"]));
  a.forEach((slide, i) => {
    assert(Math.abs(slide.aspect - 16 / 9) < 0.01, `${slide.layout} is ${slide.aspect}`);
    assert.equal(slide.boxes.length, b[i].boxes.length, slide.layout);
    const drift = Math.max(...slide.boxes.flatMap((box, j) => box.map((v, k) => Math.abs(v - b[i].boxes[j][k]))));
    assert(drift < 1.5, `${slide.layout} drifts ${drift} canvas px between 390 and 1280`);
  });
  await Promise.all([narrow.close(), wide.close()]);
});

test("stepped reveal hides later steps in place and print shows them", async () => {
  const page = await open("components/slide", 1280);
  const reveal = page.locator("[data-demo=reveal]");
  const steps = () => reveal.locator(".slide [data-step]").evaluateAll(items => items.map(el => {
    const style = getComputedStyle(el);
    return [style.visibility, style.opacity, el.getBoundingClientRect().height > 0];
  }));
  assert.deepEqual(await steps(), [["visible", "1", true], ["hidden", "0", true], ["hidden", "0", true], ["hidden", "0", true]]);
  await page.emulateMedia({ media: "print" });
  assert((await steps()).every(([visibility]) => visibility === "visible"));
  await page.emulateMedia({ media: "screen" });
  await reveal.getByRole("button", { name: "Show all" }).click();
  assert.equal(await reveal.locator(".slide").getAttribute("data-step-current"), "all");
  assert((await steps()).every(([visibility, opacity]) => visibility === "visible" && opacity === "1"));
  await page.close();
});

test("stepped code highlight dims the other lines and print keeps them crisp", async () => {
  const page = await open("components/slide", 1280);
  const demo = page.locator("[data-demo=highlight]");
  const lines = () => demo.locator(".code-block-line").evaluateAll(items => items.map(el => [el.dataset.highlight ?? "", getComputedStyle(el).opacity]));
  const dimmed = step => (lines().then(all => all.filter(([marks, opacity]) => marks.split(" ").includes(step) === (opacity === "1")).length === all.length));
  assert(await dimmed("1"));
  await demo.getByRole("button", { name: "Next step" }).click();
  assert(await dimmed("2"));
  await page.emulateMedia({ media: "print" });
  assert((await lines()).every(([, opacity]) => opacity === "1"));
  await page.emulateMedia({ media: "screen" });
  await demo.getByRole("button", { name: "Show all" }).click();
  assert((await lines()).every(([, opacity]) => opacity === "1"));
  await page.close();
});

test("presenter view stacks its regions in a narrow container", async () => {
  for (const [width, stacked] of [[1280, false], [390, true]]) {
    const page = await open("components/presenter-view", width);
    const boxes = await page.locator(".presenter-view").evaluate(view => Object.fromEntries(["bar", "current", "next", "notes"]
      .map(name => { const r = view.querySelector(`.presenter-view-${name}`).getBoundingClientRect(); return [name, { left: r.left, top: r.top, right: r.right, bottom: r.bottom }]; })));
    const names = Object.keys(boxes);
    for (const a of names) for (const b of names) {
      if (a >= b) continue;
      const p = boxes[a], q = boxes[b];
      assert(!(p.left < q.right - 1 && q.left < p.right - 1 && p.top < q.bottom - 1 && q.top < p.bottom - 1), `${a} overlaps ${b} at ${width}`);
    }
    if (stacked) assert(boxes.current.bottom <= boxes.bar.top && boxes.bar.bottom <= boxes.notes.top && boxes.notes.bottom <= boxes.next.top, `stacked order at ${width}`);
    else assert(boxes.next.left >= boxes.current.right && boxes.notes.left >= boxes.current.right, `side column at ${width}`);
    await page.close();
  }
});
