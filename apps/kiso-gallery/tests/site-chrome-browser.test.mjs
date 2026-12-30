import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { after, before } from "node:test";
import { fileURLToPath } from "node:url";
import { preview } from "vite";
import { expectedPresetLabels } from "./combination-fixtures.mjs";
import { components } from "./gallery-routes.mjs";
import { test } from "./shard.mjs";

const { chromium } = await import(process.env.PLAYWRIGHT_MODULE || "playwright");
const axe = await readFile(new URL("../../../node_modules/axe-core/axe.min.js", import.meta.url), "utf8");
const { version } = JSON.parse(await readFile(new URL("../../../packages/kiso-react/package.json", import.meta.url), "utf8"));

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

const pages = [["Home", "#intro"], ["Start", "#start"], ["Components", "#components"], ["Layouts", "#example"], ["Theme", "#theme"], ["Terminal", "#tui"]];
const phone = { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true };
const hash = (page, expected) => page.waitForFunction(expected => location.hash === expected, expected);
const focused = async (page, locator) => page.waitForFunction(el => el === document.activeElement, await locator.elementHandle());
const headingFocused = page => page.waitForFunction(() => document.activeElement?.matches(".catalog-main h1"));
const theme = page => page.evaluate(() => document.documentElement.dataset.theme);
const serious = async page => {
  if (!await page.evaluate(() => "axe" in window)) await page.evaluate(axe);
  return page.evaluate(async () => (await window.axe.run(document, { resultTypes: ["violations"] })).violations
    .filter(({ impact }) => impact === "serious" || impact === "critical")
    .map(({ id, nodes }) => `${id}: ${nodes.map(({ target }) => target.join(" ")).join(", ")}`));
};

async function visit(run, options = {}, path = "#intro") {
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, reducedMotion: "reduce", ...options });
  const page = await context.newPage();
  page.setDefaultTimeout(10_000);
  const problems = [];
  page.on("pageerror", error => problems.push(error.message));
  page.on("console", message => { if (message.type() === "error") problems.push(message.text()); });
  try {
    await page.route("https://fonts.g*/**", route => route.fulfill({ status: 200, contentType: "text/css", body: "" }));
    await page.goto(url + path);
    await page.locator(".catalog-header").waitFor();
    await run(page);
    assert.deepEqual(problems, []);
  } finally { await context.close(); }
}

test("The top bar offers the same six pages everywhere and moves focus to each heading", () => visit(async page => {
  const bar = page.locator(".catalog-header").getByRole("navigation", { name: "Pages", exact: true });
  for (const [name, target] of [...pages.slice(1), pages[0]]) {
    await bar.getByRole("link", { name, exact: true }).click();
    await hash(page, target);
    assert.deepEqual(await bar.getByRole("link").evaluateAll(links => links.map(link => [link.textContent, link.getAttribute("href")])), pages);
    await page.waitForFunction(name => document.querySelector(".catalog-header nav [aria-current='page']")?.textContent === name, name);
    assert.equal(await bar.locator("[aria-current='page']").count(), 1);
    if (name === "Terminal") await focused(page, page.locator(".tui-screen"));
    else await headingFocused(page);
    assert.equal(await page.locator(".catalog-sidebar").count(), name === "Components" ? 1 : 0, `${name}: the component list stays inside Components`);
  }
  await page.goBack();
  await hash(page, "#tui");
  await page.goForward();
  await hash(page, "#intro");
  await bar.getByRole("link", { name: "Theme", exact: true }).click();
  await headingFocused(page);
  await page.locator(".catalog-header .catalog-brand").click();
  await hash(page, "#intro");
  await headingFocused(page);
}));

test("The skip link is the first stop and moves past the top bar", () => visit(async page => {
  await page.keyboard.press("Tab");
  const skip = page.getByRole("link", { name: "Skip to content" });
  await focused(page, skip);
  assert(await skip.evaluate(el => el.getBoundingClientRect().top >= 0), "The focused skip link is on the screen");
  await page.keyboard.press("Enter");
  assert.equal(await page.evaluate(() => location.hash), "#start", "Skipping keeps the page");
  assert(await page.evaluate(() => Boolean(document.activeElement?.closest(".catalog-main"))));
  await page.keyboard.press("Tab");
  assert(await page.evaluate(() => Boolean(document.activeElement?.closest(".catalog-main"))), "The next stop is in the content");
}, {}, "#start"));

for (const [name, options] of [["desktop", {}], ["phone", phone]]) test(`Search finds every page and component on ${name}`, () => visit(async page => {
  const trigger = page.getByRole("button", { name: "Search Ctrl K", exact: true });
  const input = page.getByRole("combobox", { name: "Search pages and components" });
  const option = name => page.getByRole("option", { name });
  await trigger.click();
  await input.waitFor();
  assert.equal(await page.getByRole("option").count(), pages.length + components.length);
  await page.keyboard.press("Escape");
  await input.waitFor({ state: "detached" });
  await focused(page, trigger);
  for (const key of ["Control+k", "Meta+k"]) {
    await page.keyboard.press(key);
    await input.waitFor();
    await page.keyboard.press("Escape");
    await input.waitFor({ state: "detached" });
  }
  await trigger.click();
  await input.fill("spark");
  await page.getByRole("status").filter({ hasText: /^\d+ results?$/ }).waitFor();
  await option(/^Sparkline/).waitFor();
  await page.keyboard.press("Enter");
  await hash(page, "#components/sparkline");
  await headingFocused(page);
  await trigger.click();
  await input.fill("layouts");
  await option("Layouts").first().click();
  await hash(page, "#example");
  await headingFocused(page);
  await trigger.click();
  await input.fill("zzzz");
  await page.getByText(/No page or component matches “zzzz”/).waitFor();
}, options));

test("The heading keeps focus after the search closes with motion on", () => visit(async page => {
  const input = page.getByRole("combobox", { name: "Search pages and components" });
  for (const choose of [() => page.keyboard.press("Enter"), () => page.getByRole("option", { name: /^Sparkline/ }).click()]) {
    await page.goto(`${url}#intro`);
    await page.getByRole("button", { name: "Search Ctrl K", exact: true }).click();
    await input.fill("spark");
    await page.getByRole("option", { name: /^Sparkline/ }).waitFor();
    await choose();
    await hash(page, "#components/sparkline");
    await input.waitFor({ state: "detached" });
    await headingFocused(page);
    await page.waitForTimeout(300);
    assert.equal(await page.evaluate(() => document.activeElement.tagName), "H1");
  }
}, { reducedMotion: "no-preference" }));

test("Search matches what a component is for", () => visit(async page => {
  const input = page.getByRole("combobox", { name: "Search pages and components" });
  for (const { id, name, description } of components.filter((_, index) => index % 9 === 0)) {
    await page.keyboard.press("Control+k");
    await input.fill(description);
    await page.getByRole("option", { name: new RegExp(`^${name}`) }).click();
    await hash(page, `#components/${id}`);
    await input.waitFor({ state: "detached" });
  }
}));

for (const [name, options] of [["desktop", {}], ["phone", phone]]) test(`The preset menu changes the whole site and survives a reload on ${name}`, () => visit(async page => {
  const trigger = page.getByRole("button", { name: /^Preset: / });
  const looks = new Set();
  for (const preset of expectedPresetLabels) {
    await trigger.click();
    const items = page.getByRole("menuitemradio");
    assert.deepEqual(await items.allTextContents(), expectedPresetLabels);
    await page.getByRole("menuitemradio", { name: preset, exact: true }).click();
    await page.getByRole("button", { name: `Preset: ${preset}`, exact: true }).waitFor();
    looks.add(await page.evaluate(() => JSON.stringify({ ...document.documentElement.dataset })));
  }
  assert.equal(looks.size, expectedPresetLabels.length);
  const last = expectedPresetLabels.at(-1);
  await page.goto(`${url}#components/table`);
  await page.reload();
  await page.getByRole("button", { name: `Preset: ${last}`, exact: true }).waitFor();
  await trigger.focus();
  await page.keyboard.press("Enter");
  assert.equal(await page.locator("[role='menuitemradio'][aria-checked='true']").innerText(), last);
  await page.keyboard.press("Escape");
  await focused(page, trigger);
}, options, "#start"));

for (const colorScheme of ["light", "dark"]) test(`Dark mode starts from a ${colorScheme} system and survives a reload`, () => visit(async page => {
  const other = colorScheme === "light" ? "dark" : "light";
  const toggle = page.getByRole("button", { name: "Dark mode", exact: true });
  assert.equal(await toggle.getAttribute("aria-pressed"), String(colorScheme === "dark"));
  const canvas = () => page.evaluate(() => getComputedStyle(document.body).backgroundColor);
  const before = await canvas();
  await toggle.click();
  assert.equal(await theme(page), other);
  assert.equal(await toggle.getAttribute("aria-pressed"), String(other === "dark"));
  assert.notEqual(await canvas(), before);
  await page.reload();
  await toggle.waitFor();
  assert.equal(await theme(page), other);
}, { colorScheme }));

test("The project links name the repository and the published version", () => visit(async page => {
  const repository = page.locator(".catalog-header").getByRole("link", { name: /^GitHub/ });
  assert.equal(await repository.getAttribute("href"), "https://github.com/momoi-labs/blueprint");
  const release = page.locator(".catalog-header").getByRole("link", { name: new RegExp(`@momoi-labs/kiso-react ${version.replaceAll(".", "\\.")}`) });
  assert.equal(await release.getAttribute("href"), `https://github.com/momoi-labs/blueprint/releases/tag/%40momoi-labs%2Fkiso-react%40${version}`);
  for (const link of [repository, release]) assert.deepEqual(await link.evaluate(el => [el.target, el.rel]), ["_blank", "noreferrer"]);
}));

test("The phone menu reaches every page, holds the focus and gives it back", () => visit(async page => {
  const trigger = page.getByRole("button", { name: "Open menu", exact: true });
  const drawer = page.getByRole("dialog", { name: "Navigation", exact: true });
  for (const [name, target] of [...pages.slice(1), pages[0]]) {
    await trigger.tap();
    await drawer.waitFor();
    assert.deepEqual(await drawer.getByRole("navigation", { name: "Pages" }).getByRole("link").allTextContents(), pages.map(([name]) => name));
    await drawer.getByRole("link", { name, exact: true }).tap();
    await drawer.waitFor({ state: "detached" });
    await hash(page, target);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true, name);
  }
  await headingFocused(page);
  await trigger.focus();
  await page.keyboard.press("Enter");
  await drawer.waitFor();
  assert.equal(await drawer.locator("[aria-current='page']").innerText(), "Home");
  for (let step = 0; step < 12; step++) {
    await page.keyboard.press("Tab");
    assert(await drawer.evaluate(el => el.contains(document.activeElement)), `Tab ${step + 1} stays in the menu`);
  }
  await page.keyboard.press("Escape");
  await drawer.waitFor({ state: "detached" });
  await focused(page, trigger);
}, phone));

test("The phone component list opens, filters and gives the focus back", () => visit(async page => {
  const trigger = page.getByRole("button", { name: "All components", exact: true });
  const drawer = page.getByRole("dialog", { name: "Components", exact: true });
  await trigger.tap();
  await drawer.waitFor();
  assert.equal(await drawer.getByRole("navigation", { name: "All components" }).getByRole("link").count(), components.length);
  await drawer.getByRole("button", { name: "Close component list" }).tap();
  await drawer.waitFor({ state: "detached" });
  await focused(page, trigger);
  await page.keyboard.press("Enter");
  await drawer.waitFor();
  await page.keyboard.press("Escape");
  await drawer.waitFor({ state: "detached" });
  await focused(page, trigger);
  await trigger.tap();
  await drawer.getByRole("link", { name: "Badge", exact: true }).tap();
  await hash(page, "#components/badge");
  await headingFocused(page);
}, phone, "#components/table"));

for (const colorScheme of ["light", "dark"]) test(`axe finds nothing serious in the open menus in ${colorScheme}`, () => visit(async page => {
  const found = {};
  await page.getByRole("button", { name: "Search Ctrl K", exact: true }).click();
  await page.getByRole("combobox", { name: "Search pages and components" }).waitFor();
  found.search = await serious(page);
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: /^Preset: / }).click();
  await page.getByRole("menuitemradio").first().waitFor();
  found.presets = await serious(page);
  await page.keyboard.press("Escape");
  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByRole("button", { name: "Open menu", exact: true }).click();
  await page.getByRole("dialog", { name: "Navigation" }).waitFor();
  found.menu = await serious(page);
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "All components", exact: true }).click();
  await page.getByRole("dialog", { name: "Components" }).waitFor();
  found.list = await serious(page);
  assert.deepEqual(found, { search: [], presets: [], menu: [], list: [] });
}, { colorScheme }, "#components/table"));

for (const [name, options] of [["desktop", {}], ["phone", phone]]) test(`Leaving and opening Terminal places the focus on ${name}`, () => visit(async page => {
  const input = page.getByRole("combobox", { name: "Search pages and components" });
  const screen = page.locator(".tui-screen");
  const openTerminal = async () => {
    await page.keyboard.press("Control+k");
    await input.fill("terminal");
    await page.getByRole("option", { name: "Terminal", exact: true }).click();
    await input.waitFor({ state: "detached" });
    await hash(page, "#tui");
  };
  await openTerminal();
  await focused(page, screen);
  await page.goBack();
  await hash(page, "#start");
  await headingFocused(page);
  assert(await page.evaluate(() => document.activeElement.checkVisibility()), "Back focuses the visible heading");
  await openTerminal();
  await page.waitForTimeout(300);
  await focused(page, screen);
  await page.keyboard.press("ArrowDown");
  await page.waitForFunction(() => location.hash.startsWith("#tui/"));
}, options, "#start"));

test("Components clears the filter on a plain click and leaves the page alone on a modified one", () => visit(async page => {
  const filter = page.locator(".catalog-main [data-index-filter]");
  const link = page.locator(".catalog-header").getByRole("navigation", { name: "Pages" }).getByRole("link", { name: "Components", exact: true });
  await filter.fill("spark");
  await page.locator(".component-index").getByRole("link", { name: /Sparkline/ }).click();
  await hash(page, "#components/sparkline");
  await page.evaluate(() => {
    window.left = [];
    window.addEventListener("click", event => {
      if (!event.ctrlKey && !event.metaKey && !event.shiftKey) return;
      window.left.push(!event.defaultPrevented);
      event.preventDefault();
    });
  });
  for (const modifier of ["Control", "Meta", "Shift"]) await link.click({ modifiers: [modifier] });
  assert.deepEqual(await page.evaluate(() => window.left), [true, true, true], "the browser handles the modified clicks");
  assert.equal(await page.evaluate(() => location.hash), "#components/sparkline");
  await page.goBack();
  await hash(page, "#components");
  assert.equal(await filter.inputValue(), "spark");
  await link.click();
  await hash(page, "#components");
  await headingFocused(page);
  assert.equal(await filter.inputValue(), "");
  await page.evaluate(() => { location.hash = "#components/no-such-component"; });
  await page.getByRole("link", { name: "Show all components", exact: true }).click();
  await hash(page, "#components");
  await headingFocused(page);
}, {}, "#components"));

for (const width of [390, 800, 1280]) test(`Every preset keeps the top bar above the page at ${width}px`, () => visit(async page => {
  for (const name of expectedPresetLabels) {
    await page.getByRole("button", { name: /^Preset: / }).click();
    await page.getByRole("menuitemradio", { name, exact: true }).click();
    await page.getByRole("button", { name: `Preset: ${name}`, exact: true }).waitFor();
    const { bar, content, wide } = await page.evaluate(() => {
      scrollTo(0, 0);
      const box = selector => document.querySelector(selector).getBoundingClientRect();
      return {
        bar: box(".catalog-header").toJSON(),
        content: box('.component-gallery > [data-slot="app-shell-main"]').toJSON(),
        wide: document.documentElement.scrollWidth > innerWidth,
      };
    });
    assert(bar.top >= 0 && bar.top <= 16, `${name}: the bar starts at ${bar.top}`);
    assert(bar.bottom <= content.top + 1, `${name}: the page starts at ${content.top}, under the bar that ends at ${bar.bottom}`);
    assert.equal(wide, false, name);
  }
}, { viewport: { width, height: 844 } }));
