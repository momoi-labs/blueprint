import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { after, before } from "node:test";
import { fileURLToPath } from "node:url";
import { preview } from "vite";
import { difference, encode, observe } from "./share-cases.mjs";
import { test } from "./shard.mjs";

const { chromium } = await import(process.env.PLAYWRIGHT_MODULE || "playwright");

const fixture = JSON.parse(readFileSync(new URL("./fixtures/share-cases.json", import.meta.url), "utf8"));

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

const earlierVisit = { "kiso-theme": "system" };

async function observeEarlierVisit(input) {
  const seen = await observe(browser, url, { ...input, saved: earlierVisit });
  if (!seen.storage["kiso-gallery-appearance"]) delete seen.storage["kiso-theme"];
  return seen;
}

test("an earlier visit without a saved look matches the fixture", async () => {
  assert.deepEqual(await observeEarlierVisit({}), fixture.base);
});

for (const { group, name, expected, ...input } of fixture.cases) {
  const applies = [input.look, input.code, input.input].some(value => value !== undefined) && group !== "invalid codes" && !expected.rejected;
  test(`${group}: ${name}`, async () => {
    const seen = input.saved || applies ? await observe(browser, url, input) : await observeEarlierVisit(input);
    assert.deepEqual(difference(fixture.base, seen), expected);
  });
}

const bareProject = { v: 3, appearance: {}, structure: {} };
const saved = { "kiso-gallery-appearance": { theme: "dark", headerWidth: "outset", landingBands: "inside" } };

for (const [visit, entries] of [["a fresh visit", {}], ["a visit with a saved look", saved]]) {
  test(`a bare project gives the same look by share link, import and pasted code on ${visit}`, async () => {
    const link = await observe(browser, url, { look: bareProject, saved: entries });
    const imported = await observe(browser, url, { input: JSON.stringify(bareProject), saved: entries });
    const pasted = await observe(browser, url, { pasted: encode(bareProject), saved: entries });
    for (const seen of [imported, pasted]) {
      assert.deepEqual(seen.settings, link.settings);
      assert.deepEqual(seen.attributes, link.attributes);
      assert.deepEqual(seen.storage, link.storage);
    }
    const { theme, headerWidth, landingBands } = link.settings;
    assert.deepEqual({ theme, headerWidth, landingBands }, entries["kiso-gallery-appearance"] ?? { theme: "system", headerWidth: "page", landingBands: "full" });
  });
}
