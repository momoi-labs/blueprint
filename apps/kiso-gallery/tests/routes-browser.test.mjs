import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { after, before } from "node:test";
import { fileURLToPath } from "node:url";
import { preview } from "vite";
import { shareCode } from "../src/appearance-share.ts";
import { appearanceDefaults } from "../src/appearance-settings.ts";
import { components, layouts, screens, terminals } from "./gallery-routes.mjs";
import { test } from "./shard.mjs";

const { chromium } = await import(process.env.PLAYWRIGHT_MODULE || "playwright");

const groups = [...new Set(components.map(entry => entry.category))];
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
  const catalog = main.querySelector(":scope > [aria-label='Components']");
  const top = document.querySelector(".catalog-header [aria-label='Preview pages']");
  const side = document.querySelector("#component-navigation");
  return {
    hash: location.hash,
    kind: main.className.replace("catalog-main ", ""),
    title: text(main.querySelector(":scope > .catalog-heading h1")),
    description: text(main.querySelector(":scope > .catalog-heading [data-slot='page-header-description']")),
    breadcrumb: [...main.querySelectorAll(":scope > .catalog-heading [aria-label='Component location'] :is(a, [aria-current='page'])")].map(text),
    top: top ? [...top.querySelectorAll("[aria-current='page']")].map(link => link.getAttribute("href")) : [],
    side: side && shown(side) ? {
      label: side.querySelector("nav").getAttribute("aria-label"),
      count: side.querySelectorAll("nav a").length,
      current: [...side.querySelectorAll("nav [aria-current='page']")].map(link => link.querySelector(".sidebar-link-label").textContent),
    } : null,
    entries: [...catalog.querySelectorAll(".catalog-pane, .catalog-section")].filter(shown).map(entry => entry.id || entry.querySelector(".catalog-open").getAttribute("href").replace("#components/", "")),
    empty: [...main.querySelectorAll(":scope > .empty-state, :scope > [data-slot='empty-state']")].map(text),
  };
});

const chunk = (items, size) => Array.from({ length: Math.ceil(items.length / size) }, (_, index) => items.slice(index * size, (index + 1) * size));

for (const entries of chunk(components, 13)) {
  test(`component links open their page, ${entries[0].id} to ${entries.at(-1).id}`, () => visit(async open => {
    for (const { id, name, category, description } of entries) {
      const page = await open(`#components/${id}`);
      const seen = await read(page);
      assert.equal(seen.hash, `#components/${id}`);
      assert.equal(seen.kind, "catalog-detail", id);
      assert.equal(seen.title, name);
      assert(seen.description.startsWith(description), `${id}: ${seen.description}`);
      assert.deepEqual(seen.breadcrumb, ["Components", category, name]);
      assert.deepEqual(seen.top, ["#components"]);
      assert.deepEqual(seen.side, { label: "Component categories", count: groups.length + 1, current: [] });
      assert.deepEqual(seen.entries, [id]);
      assert.deepEqual(seen.empty, []);
      const demo = page.locator(`[id="${id}"] > .catalog-preview > :not(.catalog-code, .catalog-shortcuts)`);
      const drawn = await demo.evaluateAll(elements => elements.filter(element => {
        const { width, height } = element.getBoundingClientRect();
        return element.checkVisibility() && width > 0 && height > 0;
      }).length);
      assert(drawn > 0, `${id} draws its demo`);
    }
  }));
}

test("the index link opens every component", () => visit(async open => {
  const seen = await read(await open("#components"));
  assert.equal(seen.kind, "catalog-browse");
  assert.equal(seen.title, "Component gallery");
  assert.deepEqual(seen.side, { label: "Component categories", count: groups.length + 1, current: ["All components"] });
  assert.deepEqual([...seen.entries].sort(), components.map(entry => entry.id).sort());
}));

test("the introduction, accents and theme links open their page", () => visit(async open => {
  for (const hash of ["#intro", ""]) {
    const page = await open(hash);
    const seen = await read(page);
    assert.equal(seen.hash, hash);
    assert.equal(seen.kind, "catalog-intro");
    assert.equal(seen.side, null);
    assert.deepEqual(seen.top, []);
    assert(await page.locator(".studio-landing").isVisible());
  }
  let page = await open("#accents");
  let seen = await read(page);
  assert.equal(seen.kind, "catalog-accents");
  assert.equal(seen.title, "Accents");
  assert.deepEqual(seen.top, ["#accents"]);
  assert.equal(seen.side.label, "Accents");
  assert.equal(seen.side.count, await page.locator(".accents-section").count());
  for (const hash of ["#theme", "#appearance"]) {
    page = await open(hash);
    await page.waitForFunction(() => location.hash === "#theme");
    seen = await read(page);
    assert.equal(seen.kind, "catalog-generator");
    assert.equal(seen.title, "Theme generator");
    assert.equal(seen.side, null);
    assert.deepEqual(seen.top, ["#theme"]);
    assert(await page.locator(".gen-workspace").isVisible());
  }
}));

test("layout links open the list, each layout and each products screen", () => visit(async open => {
  const listed = async (hash, current) => {
    const page = await open(hash);
    const seen = await read(page);
    assert.equal(seen.hash, hash);
    assert.equal(seen.kind, "catalog-layouts", hash);
    assert.equal(seen.title, "Layouts");
    assert.deepEqual(seen.top, ["#example"]);
    assert.deepEqual(seen.side, { label: "Example layouts", count: layouts.length, current });
    assert.deepEqual(seen.entries, []);
    return page;
  };
  for (const hash of ["#example", "#examples"]) {
    const page = await listed(hash, []);
    assert(await page.locator(".layout-list").isVisible());
    assert.equal(await page.getByRole("dialog").count(), 0);
  }
  for (const { id, label } of layouts) {
    const page = await listed(`#example/${id}`, [label]);
    const dialog = page.getByRole("dialog");
    await dialog.waitFor();
    assert((await dialog.innerText()).includes(label), id);
  }
  const products = layouts.find(layout => layout.id === "crud").label;
  const shownScreen = async page => {
    const dialog = page.getByRole("dialog");
    await dialog.waitFor();
    return (await dialog.getByRole("combobox", { name: "Screen", exact: true }).innerText()).trim();
  };
  for (const { id, label } of screens) {
    assert.equal(await shownScreen(await listed(`#example/crud/${id}`, [products])), label, `#example/crud/${id}`);
  }
  assert.equal(await shownScreen(await listed("#example/products", [])), screens.find(({ id }) => id === "list").label, "#example/products");
}));

for (const pages of chunk(terminals, 22)) {
  test(`terminal links open their page, ${pages[0].id} to ${pages.at(-1).id}`, () => visit(async open => {
    for (const { id, name, states } of pages) {
      const page = await open(`#tui/${id}`);
      const screen = page.locator(".catalog-tui .tui-screen");
      await screen.waitFor();
      const seen = await read(page);
      assert.equal(seen.kind, "catalog-tui");
      assert.equal(seen.title, "TUI gallery");
      assert.deepEqual(seen.top, ["#tui"]);
      assert.deepEqual(seen.side, { label: "Terminal components", count: terminals.length, current: [name] });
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
    assert.deepEqual((await read(page)).side.current, hash === "#tui" ? [terminals[0].name] : []);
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
  assert.deepEqual(seen.side.current, []);
  assert(await page.locator(".layout-list").isVisible());
  assert.equal(await page.getByRole("dialog").count(), 0);
}));

const kinds = [
  ["#intro", "catalog-intro"], ["#components", "catalog-browse"], ["#components/button", "catalog-detail"],
  ["#example", "catalog-layouts"], ["#example/login", "catalog-layouts"], ["#tui", "catalog-tui"], ["#tui/card", "catalog-tui"],
  ["#accents", "catalog-accents"], ["#theme", "catalog-generator"], ["#appearance", "catalog-generator", "#theme"],
  ["#components/no-such-component", "catalog-detail"], ["#no-such-page", "catalog-browse"],
];

test("an appearance code applies on every type of route", () => {
  const look = { ...appearanceDefaults, theme: "dark", accent: "teal", borderStyle: "manga" };
  return visit(async open => {
    for (const [hash, kind, landed = hash] of kinds) {
      const page = await open(hash);
      await page.waitForFunction(expected => location.hash === expected, landed);
      assert.equal(new URL(page.url()).searchParams.has("appearance"), false, hash);
      assert.equal(new URL(page.url()).searchParams.has("visit"), true, hash);
      assert.equal((await read(page)).kind, kind);
      assert.deepEqual(await page.evaluate(() => window.kisoAppearance.read()), look);
      const { theme, accent, borderStyle } = await page.evaluate(() => ({ ...document.documentElement.dataset }));
      assert.deepEqual({ theme, accent, borderStyle }, { theme: "dark", accent: "teal", borderStyle: "manga" });
      await page.getByText("Appearance applied", { exact: true }).first().waitFor();
      await page.evaluate(() => localStorage.clear());
    }
  }, { search: `&appearance=${shareCode(look)}` });
});

test("every type of route opens on a phone", () => visit(async open => {
  for (const [hash, kind, landed = hash] of kinds) {
    const page = await open(hash);
    await page.waitForFunction(expected => location.hash === expected, landed);
    const seen = await read(page);
    assert.equal(seen.kind, kind, hash);
    assert.equal(seen.side, null);
    const current = await page.locator(".component-gallery nav.bottom-nav[aria-label='Preview pages'] [aria-current='page']").allInnerTexts();
    const expected = kind === "catalog-intro" ? ["Intro"] : kind === "catalog-layouts" ? ["Layouts"] : ["catalog-browse", "catalog-detail"].includes(kind) ? ["Components"] : [];
    assert.deepEqual(current.map(label => label.trim()), expected, hash);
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
