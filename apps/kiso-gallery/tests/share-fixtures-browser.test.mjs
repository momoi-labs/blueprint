import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { after, before } from "node:test";
import { fileURLToPath } from "node:url";
import { preview } from "vite";
import { difference, observe } from "./share-cases.mjs";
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

test("the default look matches the fixture", async () => {
  assert.deepEqual(await observe(browser, url, {}), fixture.base);
});

for (const { group, name, expected, ...input } of fixture.cases) {
  test(`${group}: ${name}`, async () => assert.deepEqual(difference(fixture.base, await observe(browser, url, input)), expected));
}
