import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { fileURLToPath } from "node:url";
import { preview } from "vite";
import { expectedPresetLabels } from "./combination-fixtures.mjs";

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

test("the 11 preset labels stay stable and each look is distinct without its accent or theme", async () => {
  const page = await browser.newPage({ reducedMotion: "reduce" });
  try {
    await page.goto(url + "#theme");
    const presets = page.getByRole("region", { name: "Presets" });
    await presets.waitFor();
    const labels = await presets.locator("button[aria-pressed]").allTextContents();
    assert.equal(labels.length, 11);
    assert.deepEqual(labels, expectedPresetLabels);
    const looks = new Set();
    for (const name of labels) {
      const preset = presets.getByRole("button", { name, exact: true });
      await preset.click();
      assert.equal(await preset.getAttribute("aria-pressed"), "true", name);
      const { accent, theme, ...look } = await page.evaluate(() => window.kisoAppearance.read());
      looks.add(JSON.stringify(look));
    }
    assert.equal(looks.size, labels.length);
  } finally { await page.close(); }
});

for (const width of [390, 1280]) test(`preview, compare and edit a project at ${width}px`, async () => {
  const page = await browser.newPage({
    viewport: { width, height: 844 }, hasTouch: width === 390, reducedMotion: "reduce",
    permissions: ["clipboard-read", "clipboard-write"],
  });
  page.setDefaultTimeout(10000);
  const role = (type, name) => page.getByRole(type, { name, exact: true });
  const button = name => role("button", name);
  const tab = name => role("tab", name);
  const stored = () => page.evaluate(() => ({ ...localStorage }));
  const data = () => page.evaluate(() => ({ ...document.documentElement.dataset }));
  const presets = role("region", "Presets");
  const compare = role("switch", "Compare");
  const frame = page.frameLocator(".gen-frame iframe");
  const importConfig = async text => {
    await button("Import").click();
    const dialog = role("dialog", "Import project config");
    await dialog.getByRole("textbox").fill(text);
    await dialog.getByRole("button", { name: "Import", exact: true }).click();
    await dialog.waitFor({ state: "detached" });
  };
  try {
    await page.goto(url + "#intro");
    await button("Preview").click();
    assert.equal((await data()).neutral, "warm");
    assert.deepEqual(await stored(), {});
    await page.reload();
    await button("Preview").waitFor();
    assert.equal((await data()).neutral, "snes");
    await role("combobox", "Preset").click();
    await role("option", "Blueprint").click();
    assert.equal((await data()).accent, "cobalt");
    const band = role("region", "Make it yours.");
    const background = el => getComputedStyle(el).backgroundColor;
    assert.equal(await band.evaluate(background), await role("link", "Browse components").evaluate(background));
    await role("link", "Compare & customize").click();
    await frame.locator('html[data-accent="cobalt"]').waitFor();
    assert.equal(await compare.isChecked(), true);
    await button("Hide details").click();
    assert.doesNotMatch(await presets.innerText(), /Blueprint|cobalt|SNES/);
    await role("radio", "A").click();
    await frame.locator('html[data-neutral="snes"]').waitFor();
    await page.keyboard.down("ArrowRight");
    await frame.locator('html[data-accent="cobalt"]').waitFor();
    await page.keyboard.up("ArrowRight");
    assert.deepEqual(await stored(), {});
    await page.reload();
    await presets.waitFor();
    assert.equal((await data()).neutral, "snes");
    assert.deepEqual(await stored(), {});
    for (const name of expectedPresetLabels) assert(await presets.getByRole("button", { name, exact: true }).isVisible());
    await compare.click();
    await button("Hide details").press("Escape");
    assert.equal(await compare.isChecked(), false);
    assert(await compare.evaluate(el => el === document.activeElement));
    await page.goto(url + "#intro");
    await button("Apply").click();
    await page.reload();
    await button("Preview").waitFor();
    assert.equal((await data()).neutral, "warm");
    const saved = await stored();
    await button("Preview").click();
    assert.equal((await data()).neutral, "snes");
    await page.reload();
    await button("Preview").waitFor();
    assert.deepEqual(await stored(), saved);
    await page.goto(url + "#theme");
    await presets.waitFor();

    for (const device of ["Phone", "TUI", "Desktop"]) {
      const radio = role("radiogroup", "Preview device").getByRole("radio", { name: device, exact: true });
      await radio.click();
      assert(await radio.isChecked());
      if (device === "TUI") await page.getByRole("group", { name: /in a terminal/ }).waitFor();
      else await frame.locator(".layout-stats").waitFor();
    }
    for (const name of ["Layout", "Frame", "Phone", "Code", "Look", "Canvas", "Gallery"]) {
      await tab(name).click();
      await role("tabpanel", name).waitFor();
      if (name === "Look") await role("group", "Accent").getByRole("button", { name: "Teal" }).click();
      if (name === "Canvas") await role("radio", "Accent paper").click();
      if (name === "Gallery") await role("radio", "Dark theme").click();
    }
    const edited = await data();
    assert.deepEqual([edited.accent, edited.paperTone, edited.theme], ["teal", "accent", "dark"]);
    await button("Share").click();
    await role("menuitem", "Copy link").click();
    await page.getByText("Link copied", { exact: true }).waitFor();
    const link = await page.evaluate(() => navigator.clipboard.readText());
    await button("Reset").click();
    assert.equal((await data()).neutral, "snes");
    await page.goto(link);
    await presets.waitFor();
    assert.deepEqual(await data(), edited);

    await importConfig('<html lang="en" data-accent="cobalt" data-corner-style="rounded" data-shell-right="fill">');
    const before = await stored();
    await compare.click();
    await role("combobox", "Preset B").click();
    await role("option", "Drafting sheet").click();
    assert.equal((await data()).backgroundStyle, "dots");
    assert.deepEqual(await stored(), before);
    await button("Apply B").click();
    await button("Export").click();
    const json = await page.locator(".gen-export-json code").innerText();
    const project = JSON.parse(json);
    assert.deepEqual(project.appearance, {
      accent: "cobalt", cornerStyle: "rounded", backgroundStyle: "dots", cornerMarks: "none",
      outerCornerMarks: "ticks", markScope: "outer", shadowStyle: "none",
      typeface: "dm-sans", neutral: "zinc", markSize: "small", backgroundStrength: "quiet",
    });
    assert.deepEqual(project.structure, {
      shellRight: "fill", headerVariant: "plain", headerSize: "compact", appShellOuter: "compact",
    });
    await importConfig(json);
    const html = await page.locator(".gen-export code").first().innerText();
    assert.match(html, /data-corner-style="rounded"/);
    assert.match(html, /data-accent="cobalt"/);
    assert.match(html, /data-background-style="dots"/);
    assert.doesNotMatch(html, /data-panel-fill/);
    await tab("Look").click();
    for (const name of expectedPresetLabels) {
      await presets.getByRole("button", { name, exact: true }).click();
      assert.equal((await data()).shellRight, "fill", name);
    }
    await button("Export").click();
    assert.equal(JSON.parse(await page.locator(".gen-export-json code").innerText()).structure.shellRight, "fill");
  } finally { await page.close(); }
});
