import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { after, before } from "node:test";
import { fileURLToPath } from "node:url";
import { preview } from "vite";
import { components } from "./gallery-routes.mjs";
import { closeGenerator, field, openGenerator } from "./settings-tabs.mjs";
import { test } from "./shard.mjs";

const { chromium } = await import(process.env.PLAYWRIGHT_MODULE || "playwright");

const repository = new URL("../../../", import.meta.url);
const axeSource = readFileSync(createRequire(import.meta.url).resolve("axe-core/axe.min.js"), "utf8");
const contractPath = id => `kiso/docs/components/${id}.md`;
const sampleOf = id => readFileSync(new URL(`kiso/blocks/react-prototype/src/samples/${id}.tsx`, repository), "utf8").trimEnd();
const groups = ["Controls", "Forms", "Data", "Feedback", "Overlays", "Navigation", "Structure", "Site", "Presentation"];
const ordered = groups.flatMap(group => components.filter(entry => entry.category === group).sort((a, b) => a.name.localeCompare(b.name)));
const titles = { demo: "Demo", code: "Code", "when-to-use": "When to use", "when-not-to-use": "When not to use", variants: "Variants", accessibility: "Accessibility", keyboard: "Keyboard" };
const siteTitle = readFileSync(new URL("../index.html", import.meta.url), "utf8").match(/<title>([^<]+)<\/title>/)[1];

function sectionsOf(id) {
  const headings = readFileSync(new URL(contractPath(id), repository), "utf8")
    .replace(/^(`{3,}).*\n[\s\S]*?^\1$/gm, "")
    .match(/^#{2,3} .+$/gm);
  const has = pattern => headings.some(heading => pattern.test(heading));
  return ["demo", "code", "when-to-use", "when-not-to-use",
    ...has(/^## .*\bvariants?\b/i) ? ["variants"] : [],
    "accessibility",
    ...has(/^## (keyboard|shortcuts)\b(?!.*accessibility)|^### keyboard$/i) ? ["keyboard"] : []];
}

let server, browser, url, classic;

before(async () => {
  server = await preview({ root: fileURLToPath(new URL("../", import.meta.url)), configFile: false, logLevel: "error", preview: { host: "127.0.0.1", port: 0 } });
  url = `http://127.0.0.1:${server.httpServer.address().port}/`;
  browser = await chromium.launch({ ignoreDefaultArgs: ["--disable-dev-shm-usage"] });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await page.route("https://fonts.googleapis.com/**", route => route.fulfill({ contentType: "text/css", body: "" }));
  await page.goto(`${url}#appearance`);
  await page.getByRole("button", { name: "Kiso classic", exact: true }).first().click();
  classic = await page.evaluate(() => window.kisoAppearance.read());
  await page.close();
});

after(async () => {
  await browser?.close();
  if (server) await new Promise(resolve => server.httpServer.close(resolve));
});

async function visit(run, { width = 1280, height = 900, theme = "light", reducedMotion = "reduce", look = {} } = {}) {
  const context = await browser.newContext({ viewport: { width, height }, hasTouch: width < 700, reducedMotion });
  const problems = [];
  try {
    await context.addInitScript(look => {
      localStorage.setItem("kiso-gallery-appearance", look);
      Object.defineProperty(navigator, "clipboard", { value: { writeText: async text => { window.copiedText = text; } } });
    }, JSON.stringify({ ...classic, theme, ...look }));
    const page = await context.newPage();
    page.setDefaultTimeout(15_000);
    page.on("pageerror", error => problems.push(error.message));
    page.on("console", message => { if (message.type() === "error") problems.push(message.text()); });
    await page.route("https://fonts.googleapis.com/**", route => route.fulfill({ contentType: "text/css", body: "" }));
    await run(page, problems);
    assert.deepEqual(problems, []);
  } finally {
    await context.close();
  }
}

async function settled(page) {
  await page.locator(".component-page .catalog-sections[aria-busy='false']").waitFor();
  await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
}
async function openComponent(page, id) {
  await page.evaluate(() => { location.hash = "#intro"; }).catch(() => {});
  await page.goto(`${url}#components/${id}`);
  await page.locator(`[id="${id}"] > .catalog-preview`).waitFor();
  await settled(page);
}
const hash = page => page.evaluate(() => location.hash);
const inView = (page, address) => page.waitForFunction(id => {
  const heading = document.getElementById(id);
  if (!heading || document.activeElement !== heading) return false;
  const { top, bottom } = heading.getBoundingClientRect();
  return top >= document.querySelector(".catalog-header").getBoundingClientRect().bottom - 1 && bottom <= innerHeight;
}, address);

async function checkPage(page, entry, width) {
  const { id, name, category, description } = entry;
  const place = `${id} at ${width}`;
  assert.equal(await page.title(), `${name} | ${siteTitle}`);
  assert.deepEqual(await page.locator(".catalog-heading [aria-label='Component location'] :is(a, [aria-current='page'])").allTextContents(), ["Components", name], place);
  assert.equal(await page.locator(".catalog-heading h1").textContent(), name);
  assert.equal(await page.locator(".catalog-heading [data-slot='page-header-description']").textContent(), description);
  assert.equal(await page.locator(".component-facts .badge").textContent(), category);
  const contract = page.locator(".component-facts").getByRole("link");
  assert.equal(await contract.getAttribute("href"), `https://github.com/momoi-labs/blueprint/blob/main/${contractPath(id)}`);
  assert(existsSync(new URL(contractPath(id), repository)), place);

  const sample = sampleOf(id);
  assert.match(sample, /from "@momoi-labs\/kiso-react"/, place);
  const code = page.locator(".catalog-section").filter({ has: page.locator(`[id="components/${id}/code"]`) }).locator(".code-block");
  assert.equal((await code.locator("pre code").textContent()).trimEnd(), sample, `${place} shows the complete sample`);
  await code.getByRole("button", { name: /^Copy/ }).click();
  assert.equal((await page.evaluate(() => window.copiedText)).trimEnd(), sample, `${place} copies the complete sample`);

  const sections = sectionsOf(id);
  assert.deepEqual(await page.locator(".catalog-section > h2").allTextContents(), sections.map(section => titles[section]), place);
  assert.deepEqual(await page.locator(".catalog-section").evaluateAll(list => list.filter(section => ![...section.querySelectorAll(":scope > h2 ~ *")].some(part => part.textContent.trim() || part.querySelector("svg"))).length), 0, `${place} has no empty section`);

  const contents = page.getByRole("navigation", { name: "On this page" });
  assert.deepEqual(await contents.getByRole("link").allTextContents(), sections.map(section => titles[section]), place);
  for (const section of sections) {
    await contents.getByRole("link", { name: titles[section], exact: true }).click();
    assert.equal(await hash(page), `#components/${id}/${section}`);
    await inView(page, `components/${id}/${section}`);
  }
  await page.reload();
  await settled(page);
  assert.equal(await hash(page), `#components/${id}/${sections.at(-1)}`);
  await inView(page, `components/${id}/${sections.at(-1)}`);
  await page.goBack();
  assert.equal(await hash(page), `#components/${id}/${sections.at(-2)}`);
  await inView(page, `components/${id}/${sections.at(-2)}`);

  const index = ordered.findIndex(other => other.id === id);
  const neighbours = page.getByRole("navigation", { name: "Previous and next component" });
  const expected = [["prev", ordered[index - 1]], ["next", ordered[index + 1]]].filter(([, other]) => other);
  assert.deepEqual(await neighbours.getByRole("link").evaluateAll(links => links.map(link => [link.rel, link.getAttribute("href")])),
    expected.map(([rel, other]) => [rel, `#components/${other.id}`]), place);
  assert.deepEqual(await neighbours.locator(".truncate").evaluateAll(labels => labels.map(label => {
    const range = document.createRange();
    range.selectNodeContents(label);
    const letters = range.getBoundingClientRect();
    const { top, bottom } = label.getBoundingClientRect();
    return { name: label.textContent, whole: letters.top >= top && letters.bottom <= bottom };
  })), expected.map(([, other]) => ({ name: other.name, whole: true })), `${place} shows whole letters in Previous and Next`);

  const layout = await page.evaluate(() => {
    const shown = element => element.checkVisibility({ visibilityProperty: true });
    const scrolls = element => {
      for (let box = element; box && !box.classList.contains("component-page"); box = box.parentElement) {
        if (["auto", "scroll"].includes(getComputedStyle(box).overflowX)) return true;
      }
      return false;
    };
    const guide = [...document.querySelectorAll(".catalog-section")].slice(1);
    const find = selector => guide.flatMap(section => [...section.querySelectorAll(selector)]).filter(shown);
    return {
      page: document.documentElement.scrollWidth - innerWidth,
      broken: find("pre, pre code").filter(element => getComputedStyle(element).whiteSpaceCollapse !== "preserve" || getComputedStyle(element).textWrapMode !== "nowrap").length,
      loose: find("pre code, table").filter(element => !scrolls(element)).length,
    };
  });
  assert.deepEqual(layout, { page: 0, broken: 0, loose: 0 }, place);

  if (width === 1280) {
    const sidebar = page.getByRole("navigation", { name: "All components" });
    assert.deepEqual(await sidebar.locator("a[aria-current='page']").allTextContents(), [name]);
    assert.deepEqual(await sidebar.locator("[data-component-group]").evaluateAll(list => list.map(group => [group.dataset.componentGroup, [...group.querySelectorAll("a")].map(link => link.getAttribute("href"))])),
      groups.map(group => [group, ordered.filter(other => other.category === group).map(other => `#components/${other.id}`)]));
  }

  const [rel, neighbour] = expected.at(-1);
  await neighbours.locator(`[rel="${rel}"]`).click();
  await page.waitForFunction(title => document.querySelector(".catalog-heading h1")?.textContent === title, neighbour.name);
  assert.equal(await hash(page), `#components/${neighbour.id}`);
  assert.equal(await page.evaluate(() => document.activeElement.textContent), neighbour.name);
  await page.goBack();
  await settled(page);
  assert.equal(await page.locator(".catalog-heading h1").textContent(), name);
}

const needs = {
  alert: {
    Tape: { Appearance: "loud" }, "Animated tape": { Appearance: "loud", Tape: "top" }, "Icon pulse": { Appearance: "loud" },
    Position: { Placement: "overlay" },
  },
  toast: { "Icon pulse": { Appearance: "loud" } },
  diagram: { "Node corner size": { "Node corners": "rounded" }, Strength: { Background: "grid" } },
};
const needsOnPhone = { steps: { Orientation: { "Compact in narrow containers": false } } };
const tabs = {
  diagram: {
    Groups: {},
    Basic: { off: ["Crossings"], needs: { "Edge labels": { Layout: "down" } } },
    Interactive: { off: ["Crossings", "Edge labels"] },
  },
};
const defers = {
  alert: { Tape: ["default", "none"] },
  diagram: {
    "Node border": ["inherit", "solid"], "Node shadow": ["inherit", "soft"], "Node corners": ["inherit", "square"], "Node corner size": ["inherit", "medium"],
    "Node corner marks": ["inherit", "ticks"], Background: ["inherit", "solid"], Strength: ["inherit", "quiet"], Arrowhead: ["inherit", "triangle"],
  },
};
const show = {
  toast: async page => {
    await page.getByRole("button", { name: "Show toast" }).click();
    await page.locator(".toast").first().waitFor();
    assert.equal(await page.locator(".toast-region").evaluate(region => {
      const { left, width, bottom } = region.getBoundingClientRect();
      return region.contains(document.elementFromPoint(left + width / 2, bottom - 4));
    }), true, "the toast paints above the page");
  },
  "scope-switcher": async page => {
    const compact = page.locator(".catalog-preview .scope-compact");
    if (await compact.count()) await compact.click();
    await page.locator(".scope-trigger").last().click();
    await page.locator(".scope-popover").last().waitFor();
  },
  alert: async () => {},
  "site-header": async page => {
    const frame = page.locator(".catalog-preview .site-demo-frame").first();
    await frame.hover();
    await page.mouse.wheel(0, 200 - await frame.evaluate(element => element.scrollTop));
    await page.waitForFunction(() => document.querySelector(".catalog-preview .site-demo-frame").scrollTop === 200);
    await page.mouse.move(1, 1);
  },
};
const hide = {
  toast: async page => {
    await page.locator(".toast").getByRole("button").first().click();
    await page.locator(".toast").waitFor({ state: "detached" });
  },
  "scope-switcher": async page => {
    while (await page.locator(".scope-popover").count()) {
      await page.keyboard.press("Escape");
      await page.waitForTimeout(200);
    }
  },
};
const offOnPhone = {
  "app-shell": { "Sidebar toggle placement": page => page.locator(".gallery-shell-preview .sidebar").isHidden() },
  "pane-grid": Object.fromEntries(["Row wider than twelve columns", "Free columns on a line", "Order within a row"]
    .map(label => [label, async page => await page.locator(".catalog-preview .pane-grid-body").getAttribute("data-columns") === "1"])),
};

const reveal = {
  chart: page => page.locator(".catalog-preview .chart-table-scroll").evaluateAll(list => list.forEach(table => { table.scrollLeft = table.scrollWidth; })),
  diagram: page => page.locator(".catalog-preview .diagram-scroll:visible").evaluate(async diagram => {
    const frame = () => new Promise(resolve => requestAnimationFrame(resolve));
    const tab = document.querySelector(".catalog-preview [role='tab'][aria-selected='true']").textContent;
    diagram.scrollLeft = 0;
    const { left, width } = diagram.getBoundingClientRect();
    if (tab === "Basic") diagram.scrollLeft = Math.round((diagram.scrollWidth - width) / 2);
    if (tab === "Interactive") diagram.scrollLeft = Math.round(diagram.querySelector(".diagram-node").getBoundingClientRect().right - left - width / 2);
    diagram.style.visibility = "hidden";
    await frame();
    await frame();
    diagram.style.visibility = "";
  }),
};
const stage = ".demo-control-bar, .catalog-preview details.catalog-code { display: none !important } .catalog-header { visibility: hidden !important }";
const freeze = `
  *, *::before, *::after { animation: none !important; transition: none !important }
  :is(.table-scroll, .chart-table-scroll, .diagram-scroll, .steps-list) { mask-image: none !important }
  .diagram-group-title { translate: 0 round(-50%, 1px) }
`;

async function drawn(page, id) {
  const curtain = await page.addStyleTag({ content: stage });
  await page.mouse.move(1, 1);
  await page.evaluate(() => document.activeElement?.blur());
  await show[id]?.(page);
  const endless = await page.evaluate(async () => {
    const frame = () => new Promise(resolve => requestAnimationFrame(resolve));
    await frame();
    await frame();
    return document.getAnimations().filter(animation => animation.effect.getTiming().iterations === Infinity)
      .map(animation => `${animation.animationName} ${animation.effect.pseudoElement ?? ""}`).sort().join();
  });
  const still = await page.addStyleTag({ content: freeze });
  await reveal[id]?.(page);
  await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  const options = { animations: "disabled" };
  const take = async () => {
    const picture = await (show[id] ? page.screenshot(options) : page.locator(".catalog-preview").screenshot(options));
    return { picture: picture.toString("base64"), endless };
  };
  let look = await take();
  for (let settled = false, tries = 0; !settled && tries < 20; tries++) {
    const next = await take();
    settled = await alike(page, look, next);
    look = next;
  }
  await hide[id]?.(page);
  await still.evaluate(element => element.remove());
  await curtain.evaluate(element => element.remove());
  return look;
}

async function alike(page, one, other) {
  if (one.endless !== other.endless) return false;
  if (one.picture === other.picture) return true;
  return page.evaluate(async pictures => {
    const [a, b] = await Promise.all(pictures.map(async picture => {
      const bytes = Uint8Array.from(atob(picture), letter => letter.charCodeAt(0));
      const image = await createImageBitmap(new Blob([bytes], { type: "image/png" }));
      const context = new OffscreenCanvas(image.width, image.height).getContext("2d");
      context.drawImage(image, 0, 0);
      return context.getImageData(0, 0, image.width, image.height);
    }));
    if (a.width !== b.width || a.height !== b.height) return false;
    let changed = 0;
    for (let at = 0; at < a.data.length; at += 4) {
      if ([0, 1, 2].some(channel => Math.abs(a.data[at + channel] - b.data[at + channel]) > 2)) changed++;
    }
    return changed < 12;
  }, [one.picture, other.picture]);
}

async function controlsOf(bar) {
  const controls = bar.locator("select, [role='combobox'], [role='switch'], [role='checkbox']");
  const names = await controls.evaluateAll(list => list.map(control => {
    const written = element => [...element.childNodes].filter(node => !node.contains(control)).map(node => node.textContent).join("").trim();
    const labels = control.labels?.length ? [control.labels[0]] : control.getAttribute("aria-labelledby").split(" ").map(id => document.getElementById(id));
    return labels.map(written).join(" ");
  }));
  return names.map((name, index) => ({ name, control: controls.nth(index) }));
}

async function choose(page, control, value) {
  const kind = await control.evaluate(element => element.localName === "select" ? "select" : element.getAttribute("role"));
  if (kind === "select") {
    assert(await control.evaluate((select, value) => !select.disabled && ![...select.options].find(option => option.value === value).disabled, value), `${value} can be chosen`);
    return control.selectOption(value);
  }
  if (kind === "combobox") {
    await control.click();
    return page.getByRole("option", { name: value, exact: true }).click();
  }
  if ((await control.getAttribute("aria-checked") === "true") !== value) await control.click();
}

async function valuesOf(page, control) {
  const kind = await control.evaluate(element => element.localName === "select" ? "select" : element.getAttribute("role"));
  if (kind === "select") {
    return { first: await control.inputValue(), values: await control.locator("option").evaluateAll(list => list.map(option => option.value)) };
  }
  if (kind === "combobox") {
    const first = (await control.textContent()).trim();
    await control.click();
    const values = await page.getByRole("option").allTextContents();
    await page.keyboard.press("Escape");
    return { first, values };
  }
  return { first: await control.getAttribute("aria-checked") === "true", values: [true, false] };
}

async function checkOptions(page, id, width, tab) {
  const bar = page.locator(".catalog-preview .demo-control-bar");
  if (await bar.count() === 0) return 0;
  const controls = await controlsOf(bar);
  assert(controls.length > 0 && controls.every(({ name }) => name), `${id} names every option`);
  const example = tabs[id]?.[tab];
  if (tab) await page.locator(".catalog-preview").getByRole("tab", { name: tab, exact: true }).click();
  let count = 0;
  for (const { name, control } of controls) {
    const place = `${[id, tab, name].filter(Boolean).join(", ")} at ${width}`;
    if (example?.off?.includes(name)) {
      assert(await control.isDisabled(), `${place} does nothing, so it cannot be chosen`);
      continue;
    }
    const off = width === 390 && offOnPhone[id]?.[name];
    if (off) {
      assert(await off(page), `${place} has the phone layout its contract describes`);
      assert(await control.isDisabled(), `${place} does nothing, so it cannot be chosen`);
      continue;
    }
    const needed = [];
    for (const [other, value] of Object.entries(example?.needs?.[name] ?? needs[id]?.[name] ?? (width === 390 && needsOnPhone[id]?.[name]) ?? {})) {
      const target = controls.find(option => option.name === other).control;
      assert(await control.isDisabled(), `${place} cannot be chosen before ${other} is ${value}`);
      needed.push([target, (await valuesOf(page, target)).first]);
      await choose(page, target, value);
    }
    assert(await control.isEnabled(), `${place} can be chosen`);
    const { first, values } = await valuesOf(page, control);
    const looks = new Map();
    for (const value of values) {
      await choose(page, control, value);
      looks.set(value, await drawn(page, id));
      count++;
    }
    await choose(page, control, first);
    assert(await alike(page, await drawn(page, id), looks.get(first)), `${place} draws ${first} the same again`);
    const [inherited, effective] = defers[id]?.[name] ?? [];
    assert(!values.includes("inherit") || inherited === "inherit", `${place} has a known default`);
    const explicit = values.filter(value => value !== inherited);
    for (const [index, value] of explicit.entries()) {
      for (const other of explicit.slice(index + 1)) {
        assert(!await alike(page, looks.get(value), looks.get(other)), `${place}: ${value} and ${other} draw the same`);
      }
    }
    if (inherited) assert(await alike(page, looks.get(inherited), looks.get(effective)), `${place}: ${inherited} draws ${effective}`);
    for (const [target, value] of needed.reverse()) await choose(page, target, value);
  }
  return count;
}

async function unavailableOf(page) {
  const found = [];
  for (const { name, control } of await controlsOf(page.locator(".catalog-preview .demo-control-bar"))) {
    if (await control.isDisabled()) found.push(name);
    else found.push(...await control.locator("option:disabled").evaluateAll((list, name) => list.map(option => `${name}: ${option.value}`), name));
  }
  return found;
}

const chunk = (items, size) => Array.from({ length: Math.ceil(items.length / size) }, (_, index) => items.slice(index * size, (index + 1) * size));
for (const width of [1280, 390]) {
  for (const entries of chunk(components, 13)) {
    const range = `${entries[0].id} to ${entries.at(-1).id} at ${width}px`;
    test(`component pages are complete, ${range}`, () => visit(async (page, problems) => {
      for (const entry of entries) {
        await openComponent(page, entry.id);
        await checkPage(page, entry, width);
        assert.deepEqual(problems, [], entry.id);
      }
    }, { width }));
    test(`every demo option changes its demo, ${range}`, () => visit(async (page, problems) => {
      for (const { id } of entries) {
        if (tabs[id]) continue;
        await openComponent(page, id);
        await checkOptions(page, id, width);
        assert.deepEqual(problems, [], id);
        assert.equal(await page.evaluate(() => matchMedia("(pointer: coarse)").matches), width === 390, `${id} keeps the pointer of its device`);
      }
    }, { width, height: 2400, reducedMotion: "no-preference" }));
  }
  for (const [id, examples] of Object.entries(tabs)) {
    for (const tab of Object.keys(examples)) {
      test(`every demo option changes its demo, ${id} ${tab} at ${width}px`, () => visit(async page => {
        await openComponent(page, id);
        assert.deepEqual((await page.locator(".catalog-preview").getByRole("tab").allTextContents()).sort(), Object.keys(examples).sort(), `${id} covers every example`);
        await checkOptions(page, id, width, tab);
      }, { width, height: 2400, reducedMotion: "no-preference" }));
    }
  }
}

for (const [name, width, look, own, enabled] of [
  ["a plain page", 1280, {}, {}, { size: false, strength: false }],
  ["a rounded page with dots", 1280, { cornerStyle: "rounded", backgroundStyle: "dots" }, {}, { size: true, strength: true }],
  ["its own square corners and solid background", 1280, { cornerStyle: "rounded", backgroundStyle: "dots" }, { "Node corners": "square", Background: "solid" }, { size: false, strength: false }],
  ["a solid diagram background over a page with dots", 1280, { backgroundStyle: "dots", diagramBackgroundStyle: "solid" }, {}, { size: false, strength: false }],
  ["a diagram background over a solid page", 1280, { diagramBackgroundStyle: "grid" }, {}, { size: false, strength: true }],
  ["pixel corners with a manga border", 1280, { cornerStyle: "pixel", borderStyle: "manga" }, {}, { size: false, strength: false }],
  ["phone values at a desktop width", 1280, { cornerStyle: "rounded", backgroundStyle: "dots", phoneCornerStyle: "square", phoneBackgroundStyle: "solid" }, {}, { size: true, strength: true }],
  ["plain phone values", 390, { cornerStyle: "rounded", backgroundStyle: "dots", phoneCornerStyle: "square", phoneBackgroundStyle: "solid" }, {}, { size: false, strength: false }],
  ["phone values over a plain page", 390, { phoneCornerStyle: "rounded", phoneBackgroundStyle: "dots" }, {}, { size: true, strength: true }],
]) {
  test(`Diagram offers corner size and strength only when they show, ${name} at ${width}px`, () => visit(async page => {
    await openComponent(page, "diagram");
    const option = label => page.locator(".demo-control-bar").getByRole("combobox", { name: label, exact: true });
    for (const [label, value] of Object.entries(own)) await option(label).selectOption(value);
    for (const [label, shows, values] of [["Node corner size", enabled.size, ["off", "large"]], ["Strength", enabled.strength, ["quiet", "visible"]]]) {
      assert.equal(await option(label).isEnabled(), shows, label);
      if (!shows) continue;
      const looks = [];
      for (const value of values) {
        await option(label).selectOption(value);
        looks.push(await drawn(page, "diagram"));
      }
      assert(!await alike(page, ...looks), `${label} changes the diagram`);
      await option(label).selectOption("inherit");
    }
  }, { width, look }));
}

test("an option that another choice cancels cannot be chosen until that choice changes", () => visit(async page => {
  for (const [id, other, value, canceled, tab, own = {}] of [
    ["diagram", "Node border", "none", ["Node corner marks"]],
    ["diagram", "Node border", "brush", ["Node corners: pixel", "Node corner marks: brackets", "Node corner marks: arcs"]],
    ["diagram", "Node corner marks", "none", ["Node border: offset"]],
    ["diagram", "Edge shape", "curve", ["Crossings: hop"]],
    ["diagram", "Layout", "down", ["Edge labels"], "Groups", { "Edge shape": "straight" }],
    ["diagram", "Layout", "down", ["Edge shape: curve", "Edge shape: straight"], "Interactive"],
    ["pane-grid", "Row wider than twelve columns", "scroll", ["Pane heights", "Order within a row"]],
    ["pane-grid", "Pane heights", "masonry", ["Free columns on a line"]],
    ["site-header", "Overlay", "on", ["Sticky"]],
    ["site-section", "Variant", "inset", ["Size"]],
    ["site-section", "Tone", "accent", ["Glow"]],
  ]) {
    await openComponent(page, id);
    if (tab) await page.locator(".catalog-preview").getByRole("tab", { name: tab, exact: true }).click();
    const option = name => page.locator(".demo-control-bar").getByRole("combobox", { name, exact: true });
    for (const [name, set] of Object.entries(own)) await option(name).selectOption(set);
    const off = () => unavailableOf(page);
    const before = await off();
    const choice = option(other);
    const first = await choice.inputValue();
    await choice.selectOption(value);
    assert.deepEqual((await off()).filter(name => !before.includes(name)), canceled, `${id}, ${other} ${value}`);
    await choice.selectOption(first);
    assert.deepEqual(await off(), before, `${id}, ${other} ${first}`);
  }
}));

const legendColumns = ["min", "max", "avg", "current", "p50", "p75", "p90", "p95", "p99"];
for (const [id, look, canceled] of [
  ["chart", { chartLegend: "inline" }, legendColumns],
  ["chart", { chartLegend: "sidebar" }, legendColumns],
  ["diagram", { cornerMarks: "none" }, ["Node border: offset"]],
  ["diagram", { markClearance: "sheet" }, ["Node border: offset"]],
  ["diagram", { markScope: "outer" }, ["Node border: offset", "Node corner marks"]],
  ["diagram", { shadowScope: "first" }, ["Node shadow"]],
  ["diagram", { shadowScope: "outer" }, ["Node shadow"]],
  ["diagram", { shadowScope: "outer", shadowStyle: "auto" }, []],
  ["diagram", { cornerMarks: "none", shadowStyle: "auto" }, []],
  ["diagram", { frameScope: "outer" }, ["Node shadow"]],
  ["diagram", { frameScope: "outer", markScope: "outer" }, ["Node border: offset", "Node shadow", "Node corner marks"]],
]) {
  test(`an option that the look cancels cannot be chosen, ${id} with ${JSON.stringify(look)}`, () => visit(async page => {
    await openComponent(page, id);
    const usual = id === "diagram" ? ["Node corner size", "Strength"] : [];
    assert.deepEqual((await unavailableOf(page)).filter(name => !usual.includes(name)), canceled);
  }, { look }));
}

const diagramOption = (page, name) => page.locator(".demo-control-bar").getByRole("combobox", { name, exact: true });
async function drawsEach(page, name, values) {
  const looks = [];
  for (const value of values) {
    await choose(page, diagramOption(page, name), value);
    looks.push(await drawn(page, "diagram"));
  }
  for (const [index, look] of looks.entries()) {
    for (const [after, other] of looks.slice(index + 1).entries()) {
      assert(!await alike(page, look, other), `${name}: ${values[index]} and ${values[index + 1 + after]} differ`);
    }
  }
}

for (const width of [1280, 390]) {
  test(`Diagram choices can be undone after the look cancels them at ${width}px`, () => visit(async page => {
    await openComponent(page, "diagram");
    const [border, marks, shadow] = ["Node border", "Node corner marks", "Node shadow"].map(name => diagramOption(page, name));
    await choose(page, marks, "none");
    await choose(page, border, "none");
    await choose(page, shadow, "hard");
    const panel = await openGenerator(page);
    await (await field(panel, "Apply frames to")).getByRole("radio", { name: "Outer only" }).click();
    await closeGenerator(page);
    await page.waitForFunction(() => document.documentElement.dataset.frameScope === "outer");
    await choose(page, shadow, "inherit");
    assert(await shadow.isDisabled());
    await choose(page, marks, "inherit");
    await choose(page, border, "solid");
    await choose(page, marks, "ticks");
    await choose(page, border, "inherit");
    await choose(page, marks, "inherit");
    assert.deepEqual([await border.inputValue(), await marks.inputValue(), await shadow.inputValue()], ["inherit", "inherit", "inherit"]);
  }, { width }));

  test(`Diagram borders still show with frames on the outer panel only at ${width}px`, () => visit(async page => {
    await openComponent(page, "diagram");
    await drawsEach(page, "Node border", ["solid", "offset", "manga"]);
  }, { width, look: { frameScope: "outer" } }));

  test(`Diagram borders still show with frames and marks on the outer panel only at ${width}px`, () => visit(async page => {
    await openComponent(page, "diagram");
    await drawsEach(page, "Node border", ["solid", "manga"]);
  }, { width, look: { frameScope: "outer", markScope: "outer", cornerStyle: "rounded" } }));

  test(`the Diagram offset border shows under an old share without a shadow at ${width}px`, () => visit(async page => {
    const { shadowStyle, ...look } = { ...classic, theme: "light", cornerMarks: "none" };
    const code = Buffer.from(JSON.stringify({ v: 1, s: look })).toString("base64url");
    await page.goto(`${url}?appearance=${code}#components/diagram`);
    await settled(page);
    await hide.toast(page);
    assert.equal(await page.evaluate(() => window.kisoAppearance.read().shadowStyle), "auto");
    await drawsEach(page, "Node border", ["solid", "offset"]);
  }, { width }));

  test(`the failed Basic node shows its marks while Node border is none at ${width}px`, () => visit(async page => {
    await openComponent(page, "diagram");
    await page.locator(".catalog-preview").getByRole("tab", { name: "Basic", exact: true }).click();
    await choose(page, diagramOption(page, "Node border"), "none");
    const values = ["none", "ticks", "brackets", "arcs"];
    if (width === 1280) await drawsEach(page, "Node corner marks", values);
    else for (const value of values) await choose(page, diagramOption(page, "Node corner marks"), value);
  }, { width }));
}

test("a stored scrolling row leaves Pane heights usable while the grid is stacked", () => visit(async page => {
  await openComponent(page, "pane-grid");
  const option = name => page.locator(".demo-control-bar").getByRole("combobox", { name, exact: true });
  const columns = count => page.waitForFunction(count => (document.querySelector(".catalog-preview .pane-grid-body").dataset.columns === "1") === (count === 1), count);
  const [heights, row] = [option("Pane heights"), option("Row wider than twelve columns")];
  const wide = await drawn(page, "pane-grid");
  await row.selectOption("scroll");
  assert(await heights.isDisabled());
  const resize = width => page.setViewportSize({ width, height: 900 });
  const scrolling = { 1280: await drawn(page, "pane-grid") };
  assert(!await alike(page, wide, scrolling[1280]));
  await resize(1440);
  await columns(2);
  scrolling[1440] = await drawn(page, "pane-grid");
  for (const [stacked, widened] of [[390, 1280], [640, 1440], [640, 1280]]) {
    await resize(stacked);
    await columns(1);
    assert.equal(await row.inputValue(), "scroll");
    assert(await heights.isEnabled());
    const looks = [];
    for (const value of ["rows", "masonry"]) {
      await heights.selectOption(value);
      looks.push(await drawn(page, "pane-grid"));
    }
    assert(!await alike(page, ...looks), "Pane heights changes the stacked grid");
    await heights.selectOption("rows");
    await resize(widened);
    await columns(2);
    assert.equal(await row.inputValue(), "scroll");
    assert(await alike(page, await drawn(page, "pane-grid"), scrolling[widened]), "the row scrolls again");
  }
}));

test("a focused PaneGrid option cannot change once the grid is stacked", () => visit(async page => {
  await openComponent(page, "pane-grid");
  const row = page.locator(".demo-control-bar").getByRole("combobox", { name: "Row wider than twelve columns", exact: true });
  const columns = count => page.waitForFunction(count => (document.querySelector(".catalog-preview .pane-grid-body").dataset.columns === "1") === (count === 1), count);
  const wide = await drawn(page, "pane-grid");
  await row.focus();
  await page.setViewportSize({ width: 390, height: 900 });
  await columns(1);
  await settled(page);
  assert(await focused(row), "the option keeps focus when the grid stacks");
  await page.keyboard.press("ArrowDown");
  await settled(page);
  assert.equal(await row.inputValue(), "wrap");
  await page.keyboard.press("Tab");
  assert(await row.isDisabled());
  assert.equal(await row.inputValue(), "wrap");
  await page.setViewportSize({ width: 1280, height: 900 });
  await columns(2);
  assert(await row.isEnabled());
  assert.equal(await row.inputValue(), "wrap");
  assert(await alike(page, await drawn(page, "pane-grid"), wide), "the row still wraps");
}));

test("Diagram corners show again when chosen after their size was off", () => visit(async page => {
  await openComponent(page, "diagram");
  const option = name => page.locator(".demo-control-bar").getByRole("combobox", { name, exact: true });
  const [corners, size] = [option("Node corners"), option("Node corner size")];
  for (const corner of ["rounded", "asym", "pixel"]) {
    await corners.selectOption("rounded");
    await size.selectOption("off");
    assert.deepEqual([await corners.inputValue(), await size.inputValue()], ["rounded", "off"]);
    await corners.selectOption("square");
    assert.equal(await size.inputValue(), "off");
    const square = await drawn(page, "diagram");
    await corners.selectOption(corner);
    assert.equal(await size.inputValue(), "medium");
    assert(!await alike(page, square, await drawn(page, "diagram")), `${corner} differs from square`);
  }
}));

test("demo switches outside the option bar change their demo", () => visit(async page => {
  for (const id of ["step-list", "step-bar"]) {
    await openComponent(page, id);
    const demo = page.locator(".catalog-preview");
    const fail = demo.getByRole("checkbox", { name: "Fail at System packages" });
    await fail.click();
    await demo.getByRole("button", { name: "Start", exact: true }).click();
    await demo.getByText("Failed", { exact: true }).first().waitFor({ timeout: 40_000 });
    await fail.click();
    await demo.getByRole("button", { name: "Run again", exact: true }).click();
    await demo.getByText(/^(Step )?([5-9]|1\d) of 11$/).first().waitFor({ timeout: 60_000 });
  }
  await openComponent(page, "log-view");
  const demo = page.locator(".catalog-preview");
  const log = demo.locator("[aria-label='Example project log']");
  const place = () => log.evaluate(element => {
    const scroller = [element, ...element.querySelectorAll("*")].find(part => part.scrollHeight > part.clientHeight + 1 && getComputedStyle(part).overflowY !== "visible") ?? element;
    return { top: scroller.scrollTop, end: scroller.scrollHeight - scroller.clientHeight };
  });
  const append = demo.getByRole("button", { name: "Append line" });
  for (let line = 0; line < 12; line++) await append.click();
  await log.getByText("health check 12 passed").waitFor();
  const followed = await place();
  assert(followed.end > 0 && Math.abs(followed.top - followed.end) <= 1, JSON.stringify(followed));
  await demo.getByRole("checkbox", { name: "Follow" }).click();
  await append.click();
  await log.getByText("health check 13 passed").waitFor();
  const left = await place();
  assert(left.end > left.top + 1, JSON.stringify(left));
}));

async function tabTo(page, target, key = "Tab") {
  for (let presses = 0; presses < 60; presses++) {
    if (await target.evaluate(element => element === document.activeElement)) {
      assert(await target.evaluate(element => element.matches(":focus-visible")), "The focus is visible");
      return;
    }
    await page.keyboard.press(key);
  }
  assert.fail(`${key} never reaches ${target}`);
}
const focused = target => target.evaluate(element => element === document.activeElement);
async function takesFocus(target) {
  await target.page().waitForFunction(element => element === document.activeElement, await target.elementHandle());
}
async function reads(target, text) {
  await target.page().waitForFunction(([element, expected]) => element.textContent === expected, [await target.elementHandle(), text]);
}

async function walkList(page, scope, presses) {
  const covered = [];
  let links = 0;
  for (const key of ["Tab", "Shift+Tab"]) {
    for (let press = 0; press < presses; press++) {
      await page.keyboard.press(key);
      const place = await page.evaluate(selector => {
        const link = document.activeElement;
        if (!link.closest(`${selector} [data-component-group]`)) return;
        const { outlineWidth, outlineOffset } = getComputedStyle(link);
        const ring = Math.max(0, parseFloat(outlineWidth) + parseFloat(outlineOffset));
        const { top, bottom } = link.getBoundingClientRect();
        const filter = document.querySelector(`${selector} .component-filter`).getBoundingClientRect();
        const view = link.closest(".sidebar-body, [data-slot='dialog-body']").getBoundingClientRect();
        return { name: link.textContent, whole: top - ring >= filter.bottom - .5 && bottom <= view.bottom + .5 };
      }, scope);
      if (!place) continue;
      links++;
      if (!place.whole) covered.push(`${key} ${place.name}`);
    }
  }
  assert(links > presses, `the walk passes ${links} links`);
  assert.deepEqual(covered, [], "the filter leaves every focused link whole");
}

for (const height of [800, 900]) {
  test(`the sidebar filter never covers the focused link at 1280x${height}`, () => visit(async page => {
    await openComponent(page, "table");
    await page.keyboard.press("/");
    await takesFocus(page.locator(".catalog-sidebar [data-component-filter]"));
    await walkList(page, ".catalog-sidebar", 60);
  }, { height }));
}

test("a group in the collapsed sidebar opens its list without the last filter", () => visit(async page => {
  await openComponent(page, "table");
  const filter = page.locator(".catalog-sidebar [data-component-filter]");
  const list = page.getByRole("navigation", { name: "All components" });
  await filter.fill("zzzz");
  await list.getByText("No component matches “zzzz”.").waitFor();
  await page.locator(".catalog-sidebar").getByRole("button", { name: /collapse/i }).click();
  await page.getByRole("button", { name: "Show Forms components" }).click();
  await list.waitFor();
  assert.equal(await filter.inputValue(), "");
  assert.equal(await list.getByRole("link").count(), 91);
  const first = list.locator("[data-component-group='Forms'] a").first();
  await takesFocus(first);
  assert.equal(await first.evaluate(link => {
    const { top, bottom } = link.getBoundingClientRect();
    return top >= document.querySelector(".catalog-sidebar .component-filter").getBoundingClientRect().bottom
      && bottom <= link.closest(".sidebar-body").getBoundingClientRect().bottom;
  }), true);
}));

test("the sidebar filter opens a component from another one", () => visit(async page => {
  await openComponent(page, "button");
  const list = page.getByRole("navigation", { name: "All components" });
  const filter = page.locator(".catalog-sidebar [data-component-filter]");
  const count = page.locator(".catalog-sidebar .component-filter [role='status']");
  await page.keyboard.press("/");
  await takesFocus(filter);
  assert.equal(await filter.inputValue(), "");
  await page.keyboard.type("pagin");
  assert.deepEqual(await list.getByRole("link").allTextContents(), components.filter(({ name, description }) => /pagin/i.test(name + " " + description)).map(({ name }) => name).sort());
  await page.waitForFunction(element => /^\d+ of 91 components$/.test(element.textContent), await count.elementHandle());
  await filter.fill("alternating");
  const byPurpose = await list.getByRole("link").allTextContents();
  assert.deepEqual(byPurpose, ordered.filter(({ name, description }) => /alternating/i.test(name + " " + description)).map(({ name }) => name));
  await filter.fill("a/b");
  await page.keyboard.type("/");
  assert.equal(await filter.inputValue(), "a/b/");
  await list.getByText("No component matches “a/b/”.").waitFor();
  await reads(count, "0 of 91 components");
  await tabTo(page, list.getByRole("button", { name: "Clear filter" }));
  await page.keyboard.press("Enter");
  await takesFocus(filter);
  assert.equal(await list.getByRole("link").count(), 91);
  await page.keyboard.type("tabs");
  await tabTo(page, list.getByRole("link", { name: "Tabs", exact: true }));
  await page.keyboard.press("Enter");
  await page.waitForFunction(() => document.querySelector(".catalog-heading h1")?.textContent === "Tabs");
  assert.equal(await hash(page), "#components/tabs");
  assert.equal(await list.locator("[aria-current='page']").textContent(), "Tabs");
  assert.equal(await filter.inputValue(), "");
  assert.equal(await list.getByRole("link").count(), 91);
}));

test("“/” types in a field and focuses the filter elsewhere", () => visit(async page => {
  await openComponent(page, "textarea");
  const field = page.locator(".catalog-preview textarea:not([readonly], [disabled])").first();
  await field.focus();
  const written = await field.inputValue();
  await page.keyboard.press("Control+End");
  await page.keyboard.type("/");
  assert.equal(await field.inputValue(), `${written}/`);
  assert(await focused(field));
  await page.goto(`${url}#example`);
  await page.locator(".catalog-layouts").waitFor();
  await page.keyboard.press("/");
  assert.equal(await page.locator("[data-component-filter]").count(), 0);
  await openComponent(page, "modal-dialog");
  await page.locator(".catalog-preview").getByRole("button").first().click();
  const dialog = page.locator("[role='dialog'][data-state='open']");
  await dialog.waitFor();
  const button = dialog.getByRole("button").first();
  await button.focus();
  await page.keyboard.press("/");
  assert(await focused(button));
}));

for (const width of [1280, 390]) {
  test(`the index lists and filters all components at ${width}px`, () => visit(async page => {
    await page.goto(`${url}#components`);
    const index = page.locator(".component-index");
    const filter = page.locator("[data-index-filter]");
    const status = index.getByRole("status");
    await index.waitFor();
    assert.equal(await page.title(), `Components | ${siteTitle}`);
    assert.deepEqual(await index.locator(".component-group").evaluateAll(list => list.map(group => [group.querySelector("h2").textContent, [...group.querySelectorAll("li > a")].map(link => [link.hash, ...[...link.children].map(part => part.textContent)])])),
      groups.map(group => [group, ordered.filter(({ category }) => category === group).map(({ id, name, description }) => [`#components/${id}`, name, description])]));
    await reads(status.first(), "91 of 91");
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), 0);
    if (width === 390) {
      await page.keyboard.press("/");
      await takesFocus(filter);
    } else await filter.focus();
    await page.keyboard.type("time range");
    const found = ordered.filter(({ name, description }) => /time range/i.test(name + " " + description)).map(({ name }) => name);
    assert.deepEqual(await index.locator(".component-name").allTextContents(), found);
    await reads(status.first(), `${found.length} of 91`);
    await filter.fill("no such thing");
    await index.getByText("No component matches “no such thing”").waitFor();
    await reads(status.first(), "0 of 91");
    await filter.fill("x".repeat(60));
    await index.getByText(`No component matches “${"x".repeat(60)}”`).waitFor();
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), 0);
    await index.getByRole("button", { name: "Clear filter" }).click();
    await takesFocus(filter);
    assert.equal(await index.locator(".component-name").count(), 91);
    await index.getByRole("link", { name: /^Table\b/ }).first().click();
    await settled(page);
    assert.equal(await hash(page), "#components/table");
  }, { width }));
}

test("the phone drawer lists, filters and opens components", () => visit(async page => {
  await openComponent(page, "button");
  const browse = page.getByRole("button", { name: "All components", exact: true });
  const drawer = page.getByRole("dialog", { name: "Components", exact: true });
  const list = drawer.getByRole("navigation", { name: "All components" });
  await browse.tap();
  await drawer.waitFor();
  assert.equal(await list.getByRole("link").count(), 91);
  assert.equal(await list.locator("[aria-current='page']").textContent(), "Button");
  for (let presses = 0; presses < 6; presses++) {
    await page.keyboard.press("Shift+Tab");
    assert(await drawer.evaluate(element => element.contains(document.activeElement)));
  }
  await page.keyboard.press("Escape");
  await drawer.waitFor({ state: "detached" });
  await takesFocus(browse);
  await page.keyboard.press("Enter");
  await drawer.waitFor();
  await drawer.getByRole("button", { name: "Close component list" }).tap();
  await drawer.waitFor({ state: "detached" });
  await takesFocus(browse);
  await page.evaluate(() => document.activeElement.blur());
  await page.keyboard.press("/");
  await drawer.waitFor();
  const filter = drawer.locator("[data-component-filter]");
  await page.waitForFunction(() => document.activeElement?.matches("[data-component-filter]"));
  await filter.fill("no such thing");
  await drawer.getByText("No component matches “no such thing”.").waitFor();
  await filter.fill("x".repeat(60));
  const message = drawer.getByText(`No component matches “${"x".repeat(60)}”.`);
  await message.waitFor();
  assert.equal(await message.evaluate(element => {
    const body = element.closest("[data-slot='dialog-body']");
    return body.scrollWidth <= body.clientWidth && element.getBoundingClientRect().right <= body.getBoundingClientRect().right;
  }), true);
  await drawer.getByRole("button", { name: "Clear filter" }).tap();
  assert.equal(await list.getByRole("link").count(), 91);
  await takesFocus(filter);
  await walkList(page, "#component-navigation-drawer", 60);
  await filter.fill("tabs");
  await list.getByRole("link", { name: "Tabs", exact: true }).tap();
  await drawer.waitFor({ state: "detached" });
  await settled(page);
  assert.equal(await hash(page), "#components/tabs");
  await page.waitForFunction(() => document.activeElement?.matches(".catalog-heading h1"));
}, { width: 390 }));

for (const address of ["components/table", "components"]) {
  test(`“/” in the open phone drawer goes to its filter, #${address}`, () => visit(async page => {
    await page.goto(`${url}#${address}`);
    await page.getByRole("button", { name: "All components", exact: true }).tap();
    const drawer = page.locator("#component-navigation-drawer");
    await drawer.getByRole("link", { name: "Button", exact: true }).focus();
    await page.keyboard.press("/");
    const filter = drawer.locator("[data-component-filter]");
    await takesFocus(filter);
    assert.equal(await filter.inputValue(), "");
    await page.keyboard.type("/");
    assert.equal(await filter.inputValue(), "/");
  }, { width: 390 }));
}

test("Table filters, sorts, selects and pages by keyboard", () => visit(async page => {
  await openComponent(page, "table");
  const demo = page.locator(".catalog-preview");
  const table = demo.getByRole("table", { name: "Memory comparison" });
  const filter = demo.getByRole("searchbox", { name: "Filter parameters" });
  const range = demo.locator(".table-footer [role='status']");
  const picked = demo.locator(".table-toolbar [role='status']");
  const names = () => table.locator("tbody tr:not(.table-detail)").evaluateAll(rows => rows.map(row => row.cells[1].querySelector(".mono")?.textContent ?? row.cells[1].textContent));
  const page2 = demo.getByRole("button", { name: "Page 2" });
  const header = name => table.getByRole("columnheader", { name });

  await filter.focus();
  await tabTo(page, page2);
  await page.keyboard.press("Enter");
  await reads(range, "5 to 8 of 9 parameters");
  assert.equal(await page2.getAttribute("aria-current"), "page");
  const [previous, next] = ["Previous", "Next"].map(name => demo.getByRole("button", { name, exact: true }));
  for (const [button, key, presses, text] of [[previous, "Shift+Tab", 1, "1 to 4 of 9 parameters"], [next, "Tab", 2, "9 to 9 of 9 parameters"]]) {
    await tabTo(page, button, key);
    for (let press = 0; press < presses; press++) await page.keyboard.press("Enter");
    await reads(range, text);
    assert(await focused(button), `the button keeps focus at ${text}`);
    assert.equal(await button.getAttribute("aria-disabled"), "true");
    await page.keyboard.press("Enter");
    assert.equal(await range.textContent(), text);
  }
  await tabTo(page, filter, "Shift+Tab");
  await page.keyboard.type("wal");
  assert.deepEqual(await names(), ["wal_buffers", "max_wal_size", "min_wal_size"]);
  await reads(range, "1 to 3 of 3 parameters");
  assert.equal(await page2.count(), 0);

  const sort = header("Default").getByRole("button");
  await tabTo(page, sort);
  await page.keyboard.press("Enter");
  assert.equal(await header("Default").getAttribute("aria-sort"), "ascending");
  assert.deepEqual(await names(), ["wal_buffers", "min_wal_size", "max_wal_size"]);
  await page.keyboard.press("Space");
  assert.equal(await header("Default").getAttribute("aria-sort"), "descending");
  assert.deepEqual(await names(), ["max_wal_size", "min_wal_size", "wal_buffers"]);

  const row = table.getByRole("checkbox", { name: "Select min_wal_size" });
  await tabTo(page, row);
  await page.keyboard.press("Space");
  await reads(picked, "1 selected");
  assert.equal(await table.locator("tr[aria-selected='true']").count(), 1);
  const all = table.getByRole("checkbox", { name: "Select all rows on this page" });
  assert.equal(await all.getAttribute("aria-checked"), "mixed");
  await tabTo(page, all, "Shift+Tab");
  await page.keyboard.press("Space");
  await reads(picked, "3 selected");
  await tabTo(page, filter, "Shift+Tab");
  await page.keyboard.press("Control+a");
  await page.keyboard.type("nothing");
  await table.getByText("No parameter matches “nothing”").waitFor();
  await reads(range, "0 parameters");
  await reads(picked, "3 selected");
  await tabTo(page, table.getByRole("button", { name: "Clear filter" }));
  await page.keyboard.press("Enter");
  await takesFocus(filter);
  await reads(range, "1 to 4 of 9 parameters");
  await tabTo(page, demo.getByRole("button", { name: "Clear selection" }));
  await page.keyboard.press("Enter");
  await takesFocus(filter);
  await reads(picked, "0 selected");
}));

test("Table code follows the demo options", () => visit(async page => {
  await openComponent(page, "table");
  const code = page.locator(".component-page .code-block").first();
  const shown = async () => (await code.locator("pre code").textContent()).trimEnd();
  for (const [label, name, values] of [["Density", "density", ["compact", "spacious", "comfortable"]], ["Frame", "frame", ["none", "default"]], ["Header", "header", ["plain", "tinted"]]]) {
    for (const value of values) {
      await page.locator(".demo-control-bar").getByRole("combobox", { name: label, exact: true }).selectOption(value);
      const expected = sampleOf("table").replace(new RegExp(`^(  ${name} = )"[^"]*"`, "m"), `$1"${value}"`);
      assert.match(expected, new RegExp(`^  ${name} = "${value}"`, "m"));
      assert.equal(await shown(), expected);
      await code.getByRole("button", { name: /^Copy/ }).click();
      assert.equal((await page.evaluate(() => window.copiedText)).trimEnd(), expected);
    }
  }
}));

test("the skip link reaches the content and every page has its title", () => visit(async page => {
  for (const [address, title] of [["#components/button", "Button"], ["#components", "Components"], ["#example/login", "Login"], ["#start", "Start"], ["#example", "Layouts"], ["#patterns/dashboard", "Dashboard"], ["#tui", "Terminal"], ["#tui/form", "Form"], ["#example/crud", "Products"], ["#theme", "Theme"], ["#accents", "Accents"], ["#intro", ""]]) {
    await page.goto(`${url}${address}`);
    await page.waitForFunction(expected => document.title === expected, title ? `${title} | ${siteTitle}` : siteTitle);
  }
  await openComponent(page, "button");
  await page.reload();
  await settled(page);
  const skip = page.getByRole("link", { name: "Skip to content" });
  await page.evaluate(() => document.activeElement?.blur());
  await tabTo(page, skip);
  assert.notEqual(await skip.evaluate(node => getComputedStyle(node).backgroundColor), "rgba(0, 0, 0, 0)");
  await page.keyboard.press("Enter");
  assert.equal(await page.evaluate(() => document.activeElement.matches(".catalog-heading h1")), true);
  assert.equal(await hash(page), "#components/button");
}));

const audited = ["input", "form-field", "table", "alert", "modal-dialog", "tabs", "app-shell", "site-header", "presenter-view"];
const tileFinding = "button label-content-name-mismatch: .choice-tile Text inside the element is not included in the accessible name";
assert.deepEqual(audited.map(id => components.find(entry => entry.id === id).category), groups);
const pages = [["intro", ".home-window"], ["start", ".start-steps"], ["start/agent", ".start-steps"], ["example", ".catalog-layouts h1"], ["patterns/dashboard", ".catalog-guide h1"],
  ["theme", ".gen-workspace"], ["accents", ".accents-section"], ["tui", ".tui-screen"]];
for (const theme of ["light", "dark"]) {
  for (const width of [1280, 390]) {
    test(`axe finds nothing serious on any page and one component per group, ${theme} at ${width}px`, () => visit(async page => {
      const audit = async place => {
        if (!await page.evaluate(() => "axe" in window)) await page.addScriptTag({ content: axeSource });
        const found = await page.evaluate(async () => (await window.axe.run(document, { resultTypes: ["violations"] })).violations
          .filter(({ impact }) => ["serious", "critical"].includes(impact))
          .map(({ id, nodes }) => `${id}: ${nodes.map(({ target, any }) => `${target.join(" ")} ${any[0]?.message ?? ""}`).join(" | ")}`));
        return found.map(problem => `${place} ${problem}`);
      };
      const found = [];
      await page.goto(`${url}#components`);
      await page.locator(".component-index").waitFor();
      found.push(...await audit("index"));
      if (width === 390) {
        await page.getByRole("button", { name: "All components", exact: true }).click();
        await page.getByRole("dialog", { name: "Components" }).waitFor();
        found.push(...await audit("drawer"));
        await page.keyboard.press("Escape");
      }
      for (const [address, ready] of pages) {
        await page.goto(`${url}#${address}`);
        await page.locator(ready).first().waitFor();
        await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
        found.push(...await audit(address));
      }
      for (const id of [...audited, "button"]) {
        await openComponent(page, id);
        found.push(...await audit(id));
      }
      assert.deepEqual(found, [tileFinding]);
    }, { width, theme }));
  }
}
