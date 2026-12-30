import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { after, before } from "node:test";
import { fileURLToPath } from "node:url";
import { preview } from "vite";
import { shareCode } from "../src/appearance-share.ts";
import { legacyDefaults } from "../src/appearance-settings.ts";
import { components, layouts, patterns, screens, terminals } from "./gallery-routes.mjs";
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

async function visit(run, { width = 1280, search = "" } = {}) {
  const context = await browser.newContext({ viewport: { width, height: 900 }, reducedMotion: "reduce" });
  const page = await context.newPage();
  page.setDefaultTimeout(15_000);
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.route("https://fonts.googleapis.com/**", route => route.abort());
  let visits = 0;
  try {
    await run(async hash => {
      await page.goto(`${url}?visit=${++visits}${search}${hash}`);
      await page.locator(".component-gallery").waitFor();
      return page;
    });
    assert.deepEqual(errors, []);
  } finally {
    await context.close();
  }
}

const read = page => page.evaluate(() => {
  const main = document.querySelector(".catalog-main");
  const shown = element => element.checkVisibility({ visibilityProperty: true });
  const text = element => element?.textContent.trim() ?? null;
  const heading = [...main.querySelectorAll(".catalog-heading")].find(shown);
  const top = document.querySelector(".catalog-header nav[aria-label='Pages']");
  const side = document.querySelector("#component-navigation");
  return {
    hash: location.hash,
    kind: main.className.replace("catalog-main ", ""),
    title: text(heading?.querySelector("h1")),
    description: text(heading?.querySelector("[data-slot='page-header-description']")),
    breadcrumb: [...heading?.querySelectorAll(":is([aria-label='Component location'], [aria-label='Guide location']) :is(a, [aria-current='page'])") ?? []].map(text),
    pages: top ? [...top.querySelectorAll("a")].map(link => link.getAttribute("href")) : [],
    top: top ? [...top.querySelectorAll("[aria-current='page']")].map(link => link.getAttribute("href")) : [],
    side: side && shown(side) ? {
      label: side.querySelector("nav").getAttribute("aria-label"),
      count: side.querySelectorAll("nav a").length,
      current: [...side.querySelectorAll("nav [aria-current='page']")].map(text),
    } : null,
    entries: [...main.querySelectorAll(".component-index li > a, .catalog-section:has(> .catalog-preview)")].filter(shown).map(entry => entry.id || entry.getAttribute("href").replace("#components/", "")),
    empty: [...main.querySelectorAll(":scope > .empty-state, :scope > [data-slot='empty-state']")].map(text),
  };
});

const topPages = ["#intro", "#start", "#components", "#example", "#theme", "#tui"];

const chunk = (items, size) => Array.from({ length: Math.ceil(items.length / size) }, (_, index) => items.slice(index * size, (index + 1) * size));

for (const entries of chunk(components, 13)) {
  test(`component links open their page, ${entries[0].id} to ${entries.at(-1).id}`, () => visit(async open => {
    for (const { id, name, description } of entries) {
      const page = await open(`#components/${id}`);
      const seen = await read(page);
      assert.equal(seen.hash, `#components/${id}`);
      assert.equal(seen.kind, "catalog-detail", id);
      assert.equal(seen.title, name);
      assert(seen.description.startsWith(description), `${id}: ${seen.description}`);
      assert.deepEqual(seen.breadcrumb, ["Components", name]);
      assert.deepEqual(seen.top, ["#components"]);
      assert.deepEqual(seen.side, { label: "All components", count: components.length, current: [name] });
      assert.deepEqual(seen.entries, [id]);
      assert.deepEqual(seen.empty, []);
      const demo = page.locator(`[id="${id}"] > .catalog-preview > *`);
      const drawn = await demo.evaluateAll(elements => elements.filter(element => {
        const { width, height } = element.getBoundingClientRect();
        return element.checkVisibility({ visibilityProperty: true }) && width > 0 && height > 0;
      }).length);
      assert(drawn > 0, `${id} draws its demo`);
    }
  }));
}

test("the index link opens every component", () => visit(async open => {
  const seen = await read(await open("#components"));
  assert.equal(seen.kind, "catalog-browse");
  assert.equal(seen.title, "Components");
  assert.deepEqual(seen.side, { label: "All components", count: components.length, current: [] });
  assert.deepEqual([...seen.entries].sort(), components.map(entry => entry.id).sort());
}));

test("the home, start, accents and theme links open their page", () => visit(async open => {
  for (const hash of ["#intro", ""]) {
    const page = await open(hash);
    const seen = await read(page);
    assert.equal(seen.hash, hash);
    assert.equal(seen.kind, "catalog-intro");
    assert.equal(seen.side, null);
    assert.deepEqual(seen.pages, topPages);
    assert.deepEqual(seen.top, ["#intro"]);
    assert(await page.locator(".home-page").isVisible());
  }
  for (const [hash, tab] of [["#start", "React"], ["#start/agent", "Coding agent"]]) {
    const page = await open(hash);
    const seen = await read(page);
    assert.equal(seen.kind, "catalog-start", hash);
    assert.equal(seen.title, "Start");
    assert.equal(seen.side, null);
    assert.deepEqual(seen.pages, topPages);
    assert.deepEqual(seen.top, ["#start"]);
    assert.equal(await page.getByRole("tab", { name: tab, exact: true }).getAttribute("aria-selected"), "true");
  }
  for (const [hash, tab, landed = hash] of [["#accents", "Accents"], ["#theme", "Generator"], ["#appearance", "Generator", "#theme"]]) {
    const page = await open(hash);
    await page.waitForFunction(expected => location.hash === expected, landed);
    const seen = await read(page);
    assert.equal(seen.kind, "catalog-generator", hash);
    assert.equal(seen.title, "Theme");
    assert.equal(seen.side, null);
    assert.deepEqual(seen.pages, topPages);
    assert.deepEqual(seen.top, ["#theme"]);
    const sections = page.getByRole("tablist", { name: "Theme sections" });
    assert.equal(await sections.getByRole("tab", { name: tab, exact: true }).getAttribute("aria-selected"), "true");
    assert.equal(await page.locator(".gen-workspace").isVisible(), tab === "Generator");
    assert.equal(await page.locator(".accents-section").first().isVisible(), tab === "Accents");
  }
}));

test("layout links open the list, each layout and each products screen", () => visit(async open => {
  const listed = async hash => {
    const page = await open(hash);
    const seen = await read(page);
    assert.equal(seen.hash, hash);
    assert.equal(seen.kind, "catalog-layouts", hash);
    assert.equal(seen.title, "Layouts");
    assert.deepEqual(seen.top, ["#example"]);
    assert.equal(seen.side, null);
    assert.deepEqual(seen.pages, topPages);
    assert.equal(await page.locator(".layout-list tbody tr, .layout-list [aria-labelledby='layout-landing']").count(), layouts.length);
    assert.deepEqual(seen.entries, []);
    return page;
  };
  for (const hash of ["#example", "#examples"]) {
    const page = await listed(hash);
    assert(await page.locator(".layout-list").isVisible());
    assert.equal(await page.getByRole("dialog").count(), 0);
  }
  for (const { id, label } of layouts) {
    const page = await listed(`#example/${id}`);
    const dialog = page.getByRole("dialog");
    await dialog.waitFor();
    assert((await dialog.innerText()).includes(label), id);
  }
  const shownScreen = async page => {
    const dialog = page.getByRole("dialog");
    await dialog.waitFor();
    return (await dialog.getByRole("combobox", { name: "Screen", exact: true }).innerText()).trim();
  };
  for (const { id, label } of screens) {
    assert.equal(await shownScreen(await listed(`#example/crud/${id}`)), label, `#example/crud/${id}`);
  }
  assert.equal(await shownScreen(await listed("#example/products")), screens.find(({ id }) => id === "list").label, "#example/products");
}));

const chosenTerminal = async page => (await page.getByRole("combobox", { name: "Screen", exact: true }).innerText()).trim();

test("the terminal page switches between every screen", () => visit(async open => {
  const page = await open("#tui");
  const screen = page.locator(".catalog-tui .tui-screen");
  await screen.waitFor();
  const choice = page.getByRole("combobox", { name: "Screen", exact: true });
  await choice.click();
  assert.deepEqual(await page.getByRole("option").allInnerTexts(), terminals.map(({ name }) => name));
  const last = terminals.at(-1);
  await page.getByRole("option", { name: last.name, exact: true }).click();
  await page.waitForFunction(expected => location.hash === expected, `#tui/${last.id}`);
  assert.equal(await chosenTerminal(page), last.name);
  await page.waitForFunction(name => document.querySelector(".catalog-tui .tui-screen")?.getAttribute("aria-label")?.startsWith(name), `${last.name}, `);
  await page.waitForFunction(() => document.activeElement?.matches(".catalog-tui .tui-screen"));
  await page.goBack();
  await page.waitForFunction(() => location.hash === "#tui");
  assert.equal(await chosenTerminal(page), terminals[0].name);
}));

for (const pages of chunk(terminals, 22)) {
  test(`terminal links open their page, ${pages[0].id} to ${pages.at(-1).id}`, () => visit(async open => {
    for (const { id, name, states } of pages) {
      const page = await open(`#tui/${id}`);
      const screen = page.locator(".catalog-tui .tui-screen");
      await screen.waitFor();
      const seen = await read(page);
      assert.equal(seen.kind, "catalog-tui");
      assert.equal(seen.title, "Terminal");
      assert.deepEqual(seen.top, ["#tui"]);
      assert.equal(seen.side, null);
      assert.deepEqual(seen.pages, topPages);
      assert.equal(await chosenTerminal(page), name);
      assert.deepEqual(seen.entries, []);
      assert.match(await screen.getAttribute("aria-label"), new RegExp(`^${RegExp.escape(`${name}, ${states[0].label}:`)}`));
    }
  }));
}

test("the terminal link opens the first page and a state link opens its state", () => visit(async open => {
  for (const hash of ["#tui", "#tui/no-such-page"]) {
    const page = await open(hash);
    const screen = page.locator(".catalog-tui .tui-screen");
    await screen.waitFor();
    assert((await screen.getAttribute("aria-label")).startsWith(`${terminals[0].name}, `));
    assert.equal(await chosenTerminal(page), terminals[0].name);
  }
  const { id, name, states } = terminals.find(page => page.states.length > 1);
  const page = await open(`#tui/${id}/${states[1].id}`);
  const screen = page.locator(".catalog-tui .tui-screen");
  await screen.waitFor();
  assert((await screen.getAttribute("aria-label")).startsWith(`${name}, ${states[1].label}:`));
}));

test("unknown links keep today's result", () => visit(async open => {
  let seen = await read(await open("#components/no-such-component"));
  assert.equal(seen.kind, "catalog-detail");
  assert.equal(seen.title, "Component not found");
  assert.deepEqual(seen.breadcrumb, ["Components", "Not found"]);
  assert.deepEqual(seen.entries, []);
  assert.equal(seen.empty.length, 1);
  assert.match(seen.empty[0], /Component not found.*Show all components/s);

  seen = await read(await open("#no-such-page"));
  assert.equal(seen.hash, "#no-such-page");
  assert.equal(seen.kind, "catalog-browse");
  assert.equal(seen.entries.length, components.length);

  for (const hash of ["#no-such-page/button", "#theme/button", "#accents/button", "#intro/button"]) {
    seen = await read(await open(hash));
    assert.equal(seen.kind, "catalog-detail", hash);
    assert.equal(seen.title, "Button");
    assert.deepEqual(seen.entries, ["button"]);
  }

  const page = await open("#example/no-such-layout");
  seen = await read(page);
  assert.equal(seen.kind, "catalog-layouts");
  assert.equal(seen.side, null);
  assert(await page.locator(".layout-list").isVisible());
  assert.equal(await page.getByRole("dialog").count(), 0);
}));

test("each pattern guide opens, reloads and links to its layouts and source", () => visit(async open => {
  for (const { id, title } of patterns) {
    const page = await open(`#patterns/${id}`);
    await page.locator(".catalog-guide .catalog-section").first().waitFor();
    const seen = await read(page);
    assert.equal(seen.kind, "catalog-guide", id);
    assert.equal(seen.title, title);
    assert.deepEqual(seen.breadcrumb, ["Layouts", title]);
    assert.equal(seen.side, null);
    assert.deepEqual(seen.top, ["#example"]);
    assert((await page.title()).startsWith(`${title} | `), id);
    assert.equal(await page.getByRole("dialog").count(), 0);
    const source = page.getByRole("link", { name: `kiso/docs/patterns/${id}.md` });
    assert.equal(await source.getAttribute("href"), `https://github.com/momoi-labs/blueprint/blob/main/kiso/docs/patterns/${id}.md`);
  }
  const page = await open("#patterns/no-such-guide");
  const seen = await read(page);
  assert.equal(seen.kind, "catalog-guide");
  assert.equal(seen.title, "Pattern guide not found");
  assert.deepEqual(seen.breadcrumb, ["Layouts", "Not found"]);
}));

test("a layout opens its guide, whose section link survives a reload and Back", () => visit(async open => {
  const page = await open("#example");
  for (const { label, pattern } of layouts) {
    const row = page.locator(".layout-list tbody tr").filter({ has: page.getByRole("link", { name: label, exact: true }) })
      .or(page.getByRole("article", { name: label, exact: true }));
    const title = patterns.find(({ id }) => id === pattern).title;
    const guide = row.getByRole("link", { name: title }).last();
    assert.equal(await guide.getAttribute("href"), `#patterns/${pattern}`, label);
  }
  await page.locator(".layout-list a[href='#patterns/crud']").first().click();
  const contents = page.getByRole("navigation", { name: "On this page" });
  await contents.waitFor();
  assert.equal(await page.evaluate(() => document.activeElement.tagName), "H1");
  const link = contents.getByRole("link").last();
  const href = await link.getAttribute("href");
  const settled = () => page.waitForFunction(id => {
    const heading = document.getElementById(id);
    return location.hash === `#${id}` && heading === document.activeElement;
  }, href.slice(1));
  await link.click();
  await settled();
  await page.reload();
  await settled();
  await page.goBack();
  await page.waitForFunction(() => location.hash === "#patterns/crud");
  await page.goBack();
  await page.locator(".layout-list").waitFor();
  assert.equal((await read(page)).kind, "catalog-layouts");
}));

const kinds = [
  ["#start", "catalog-start"], ["#start/agent", "catalog-start"], ["#patterns/crud", "catalog-guide"], ["#intro", "catalog-intro"], ["#components", "catalog-browse"], ["#components/button", "catalog-detail"],
  ["#example", "catalog-layouts"], ["#example/login", "catalog-layouts"], ["#tui", "catalog-tui"], ["#tui/card", "catalog-tui"],
  ["#accents", "catalog-generator"], ["#theme", "catalog-generator"], ["#appearance", "catalog-generator", "#theme"],
  ["#components/no-such-component", "catalog-detail"], ["#no-such-page", "catalog-browse"],
];

test("an appearance code applies on every type of route", () => {
  const look = { ...legacyDefaults, theme: "dark", accent: "teal", borderStyle: "manga" };
  return visit(async open => {
    for (const [hash, kind, landed = hash] of kinds) {
      const page = await open(hash);
      await page.getByText("Appearance applied", { exact: true }).first().waitFor();
      await page.waitForFunction(expected => location.hash === expected, landed);
      assert.equal(new URL(page.url()).searchParams.has("appearance"), false, hash);
      assert.equal(new URL(page.url()).searchParams.has("visit"), true, hash);
      assert.equal((await read(page)).kind, kind);
      assert.deepEqual(await page.evaluate(() => window.kisoAppearance.read()), look);
      const { theme, accent, borderStyle } = await page.evaluate(() => ({ ...document.documentElement.dataset }));
      assert.deepEqual({ theme, accent, borderStyle }, { theme: "dark", accent: "teal", borderStyle: "manga" });
      await page.evaluate(() => localStorage.clear());
    }
  }, { search: `&appearance=${shareCode(look)}` });
});

const topPageOf = {
  "catalog-intro": "#intro", "catalog-start": "#start", "catalog-browse": "#components", "catalog-detail": "#components",
  "catalog-layouts": "#example", "catalog-guide": "#example", "catalog-generator": "#theme", "catalog-tui": "#tui",
};

test("every type of route opens on a phone", () => visit(async open => {
  for (const [hash, kind, landed = hash] of kinds) {
    const page = await open(hash);
    await page.waitForFunction(expected => location.hash === expected, landed);
    const seen = await read(page);
    assert.equal(seen.kind, kind, hash);
    assert.equal(seen.side, null);
    if (hash.startsWith("#example/")) {
      await page.getByRole("dialog").getByRole("button", { name: "Close", exact: true }).click();
      await page.getByRole("dialog").waitFor({ state: "detached" });
    }
    const trigger = page.getByRole("button", { name: "Open menu", exact: true });
    await trigger.click();
    const menu = page.getByRole("dialog").getByRole("navigation", { name: "Pages" });
    await menu.waitFor();
    assert.deepEqual(await menu.getByRole("link").evaluateAll(links => links.map(link => link.getAttribute("href"))), topPages);
    assert.deepEqual(await menu.locator("[aria-current='page']").evaluateAll(links => links.map(link => link.getAttribute("href"))), [topPageOf[kind]], hash);
  }
}, { width: 390 }));

test("the built contracts file holds every component contract", () => {
  const built = readFileSync(new URL("../dist/llms-full.txt", import.meta.url), "utf8");
  const folder = new URL("../../../kiso/docs/components/", import.meta.url);
  const contracts = readdirSync(folder).filter(file => file.endsWith(".md"));
  assert(contracts.length > 0);
  for (const file of contracts) {
    const source = `Source: https://github.com/momoi-labs/blueprint/blob/main/kiso/docs/components/${file}\n\n`;
    assert(built.includes(source + readFileSync(new URL(file, folder), "utf8").trim()), file);
  }
});
