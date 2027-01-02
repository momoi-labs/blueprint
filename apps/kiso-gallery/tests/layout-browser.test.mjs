import assert from "node:assert/strict";
import { before, after } from "node:test";
import { components, patterns } from "./gallery-routes.mjs";
import { test } from "./shard.mjs";
import { field, tab } from "./settings-tabs.mjs";
import { fileURLToPath } from "node:url";
import { preview } from "vite";
import { decodePng } from "../../../scripts/lib/png.mjs";

const { chromium, devices } = await import(process.env.PLAYWRIGHT_MODULE || "playwright");
// Pull requests run one representative case per sweep; main and nightly set KISO_FULL_SWEEP=1.
const fullSweep = process.env.KISO_FULL_SWEEP === "1";
let server, browser, url, routes, titles;
before(async () => {
  server = await preview({ root: fileURLToPath(new URL("../", import.meta.url)), configFile: false, logLevel: "error", preview: { host: "127.0.0.1", port: 0 } });
  url = `http://127.0.0.1:${server.httpServer.address().port}/`;
  browser = await chromium.launch();
  const page = await open(1440);
  await page.goto(`${url}#components`);
  await page.locator(".component-index li > a").first().waitFor({ timeout: 30_000 });
  titles = await page.locator(".component-index li > a").evaluateAll(links => Object.fromEntries(links.map(link => [link.hash.slice(1), link.querySelector(".component-name").textContent.trim()])));
  routes = Object.keys(titles);
  assert.deepEqual(routes.toSorted(), components.map(({ id }) => `components/${id}`).toSorted(), "Discover the entire rendered catalog, not a fixed subset");
  await page.close();
});
after(async () => {
  await browser?.close();
  if (server) await new Promise(resolve => server.httpServer.close(resolve));
});

async function open(width, frame = "default", theme = "dark", hasTouch = false, saved = {}) {
  const page = await browser.newPage({ viewport: { width, height: 900 }, colorScheme: theme, hasTouch });
  page.setDefaultTimeout(15000);
  await page.route("https://fonts.googleapis.com/**", route => route.abort());
  // Only the page sets the appearance; the preview frames inside it share
  // its storage and follow what the test saves later.
  await page.addInitScript(({ frame, theme, saved }) => { if (window === window.top) localStorage.setItem("kiso-gallery-appearance", JSON.stringify({ appShell: frame, theme, ...saved })); }, { frame, theme, saved });
  return page;
}
async function layoutIssues(page, selector) {
  return page.locator(selector).evaluateAll(roots => {
    const issues = [];
    if (document.documentElement.scrollWidth > innerWidth + 1) issues.push("document overflows horizontally");
    const header = document.querySelector(".catalog-header");
    const headerBox = header.getBoundingClientRect();
    for (const control of header.querySelectorAll("button, input, a")) {
      if (control.closest('[data-placement="floating"]')) continue;
      const box = control.getBoundingClientRect();
      if (box.width && box.height && (box.left < headerBox.left - 1 || box.right > headerBox.right + 1 || box.top < headerBox.top - 1 || box.bottom > headerBox.bottom + 1)) {
        issues.push(`Control outside header: ${control.getAttribute("aria-label") || control.textContent}`);
      }
    }
    for (const root of roots) {
      const bounds = root.getBoundingClientRect();
      const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
      while (walker.nextNode()) {
        const node = walker.currentNode, el = node.parentElement;
        if (!node.textContent.trim() || el.closest("[hidden],script,style,svg")) continue;
        if (getComputedStyle(el).visibility === "hidden") continue;
        const range = document.createRange();
        range.selectNodeContents(node);
        const rect = range.getBoundingClientRect();
        if (!rect.width || !rect.height || (rect.left >= bounds.left - 2 && rect.right <= bounds.right + 2)) continue;
        // Wide code/tables own their scroll range. Ellipsized labels and
        // visually hidden accessible names also stay inside their owners.
        let contained = false;
        for (let parent = el; parent && parent !== root.parentElement; parent = parent.parentElement) {
          const style = getComputedStyle(parent);
          if (["auto", "scroll", "hidden", "clip"].includes(style.overflowX) || style.position === "fixed") { contained = true; break; }
        }
        if (!contained) issues.push(`Text outside preview: ${node.textContent.trim().slice(0, 70)}`);
      }
    }
    return issues;
  });
}
async function assertChrome(page, route, width) {
  assert.equal(await page.locator(".component-gallery > .app-shell-panel").count(), 0, `${route}: no settings panel beside the page`);
  assert.equal(await page.locator(".component-gallery > .catalog-sidebar").count(), width >= 1024 && route.startsWith("components") ? 1 : 0, `${route}: the component list stays inside Components`);
}

const widths = [320, 390, 768, 1024, 1199, 1200, 1440, 1920];
for (const [index, width] of widths.entries()) test(`Every catalog detail and layout fits at ${width}px`, async () => {
  const pages = { intro: ".catalog-intro", start: ".catalog-start", "start/agent": ".catalog-start", example: ".catalog-layouts", "example/login": ".layout-dialog", "example/crud": ".layout-dialog", "example/dashboard": ".layout-dialog", "example/charts": ".layout-dialog",
    ...Object.fromEntries(patterns.map(({ id }) => [`patterns/${id}`, ".catalog-guide"])), theme: ".gen-workspace", accents: ".accents-section", tui: ".tui-screen" };
  const allRoutes = [...routes, ...Object.keys(pages)];
  const mid = Math.ceil(allRoutes.length / 2);
  const batches = [allRoutes.slice(0, mid), allRoutes.slice(mid)];
  const outcomes = await Promise.all(batches.map(async (batch, bIdx) => {
    const page = await open(width, index % 2 ? "inset" : "default", index % 2 ? "light" : "dark", width < 1024);
    const failures = [], errors = [];
    page.on("pageerror", error => errors.push(error.message));
    try {
      for (const route of batch) {
        if (page.url().startsWith(url)) {
          await page.evaluate(r => { window.location.hash = `#${r}`; }, route);
        } else {
          await page.goto(`${url}#${route}`);
        }
        if (titles[route]) await page.locator('.catalog-heading [data-slot="page-header-title"]').filter({ hasText: titles[route] }).waitFor();
        else await page.locator(pages[route]).first().waitFor();
        await page.evaluate(() => new Promise(resolve => requestAnimationFrame(resolve)));
        await assertChrome(page, route, width);
        const issues = await layoutIssues(page, route.startsWith("components/") ? ".catalog-preview" : ".catalog-main");
        if (issues.length) failures.push({ route, issues });
      }
      // Alone in a tab, below 1024px the example's sidebar is a drawer, so its
      // main area takes the whole shell.
      if (bIdx === 0 && width < 1024) for (const example of ["crud", "dashboard", "charts"]) {
        await page.goto(`${url}?frame#example/${example}`);
        const shell = await page.locator(".app-shell").evaluate(el => {
          const main = el.querySelector(":scope > main");
          const css = getComputedStyle(main);
          return { shell: el.clientWidth, main: main.getBoundingClientRect().width + parseFloat(css.marginLeft) + parseFloat(css.marginRight) };
        });
        if (shell.main < shell.shell - 2) failures.push({ route: `?frame#example/${example}`, issues: [`example main is ${shell.main}px of a ${shell.shell}px shell`] });
      }
      return { errors, failures };
    } finally { await page.close(); }
  }));
  const errors = outcomes.flatMap(o => o.errors);
  const failures = outcomes.flatMap(o => o.failures);
  assert.deepEqual(errors, [], "No render or lifecycle exceptions");
  assert.deepEqual(failures, [], JSON.stringify(failures, null, 2));
});

for (const frame of fullSweep ? ["default", "inset"] : ["inset"]) test(`Catalog uses available space and every component link stays reachable in ${frame}`, async () => {
  const page = await open(1920, frame);
  const drawn = () => page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  try {
    await page.goto(`${url}#components`);
    for (const width of [1920, 1200, 1440, 390]) {
      await page.setViewportSize({ width, height: 900 });
      await drawn();
      await assertChrome(page, "components", width);
      for (const collapsed of width >= 1200 ? [false, true] : [false]) {
        if (width >= 1200) {
          const button = page.getByRole("button", { name: collapsed ? "Collapse component list" : "Expand component list", exact: true });
          if (await button.isVisible()) await button.click();
        }
        await drawn();
        const list = await page.locator(".component-index").evaluate(index => {
          const boxes = [...index.querySelectorAll("li > a")].map(link => ({ name: link.hash, box: link.getBoundingClientRect() }));
          const overlap = boxes.flatMap((a, i) => boxes.slice(i + 1).filter(b => a.box.left < b.box.right - 1 && a.box.right > b.box.left + 1 && a.box.top < b.box.bottom - 1 && a.box.bottom > b.box.top + 1).map(b => [a.name, b.name]));
          const bounds = index.getBoundingClientRect();
          return { count: boxes.length, overlap, unused: Math.max(...boxes.map(({ box }) => bounds.right - box.right)) };
        });
        assert.equal(list.count, routes.length);
        assert.deepEqual(list.overlap, [], "Component links must not overlap after rail changes");
        assert(list.unused <= 1, `${width}px, collapsed=${collapsed}: the rows leave ${list.unused}px unused`);
        assert.deepEqual(await layoutIssues(page, ".component-index"), [], `${width}px, collapsed=${collapsed}`);
      }
    }
    for (const width of [1440, 390]) {
      await page.setViewportSize({ width, height: 900 });
      await drawn();
      const unreachable = await page.locator(".component-index li > a").evaluateAll(links => {
        const bad = [];
        for (const el of links) {
          el.scrollIntoView({ block: "center" });
          const box = el.getBoundingClientRect();
          if (!el.contains(document.elementFromPoint(box.right - 4, box.y + box.height / 2))) bad.push(el.textContent?.trim());
        }
        return bad;
      });
      assert.deepEqual(unreachable, [], `Component links must receive pointer input at ${width}px: ${unreachable.join(", ")}`);
    }
  } finally { await page.close(); }
});

test("Resizing between sidebar and drawer retains values, focus and page scrolling", async () => {
  const page = await open(1440, "inset");
  try {
    await page.goto(`${url}#components/table`);
    const density = page.locator(".catalog-preview .demo-control-bar label", { hasText: "Density" }).locator("select");
    await density.selectOption("spacious");
    await page.getByRole("button", { name: /work_mem/ }).first().click();
    const trigger = page.getByRole("button", { name: "All components", exact: true });
    const drawer = page.getByRole("dialog", { name: "Components", exact: true });
    const sidebar = page.locator(".component-gallery > .catalog-sidebar");
    for (const width of [1023, 1024, 390, 1440, 900]) {
      await page.setViewportSize({ width, height: 900 });
      await (width < 1024 ? trigger : sidebar).waitFor();
      assert.equal(await density.inputValue(), "spacious");
      if (width < 1024) {
        await trigger.click();
        await drawer.waitFor();
        assert(await drawer.evaluate(el => el.contains(document.activeElement)), "The drawer receives focus after resizing");
        await page.keyboard.press("Escape");
        await drawer.waitFor({ state: "detached" });
        await page.waitForFunction(el => el === document.activeElement, await trigger.elementHandle());
      } else assert.equal(await trigger.count(), 0);
      assert.equal(await page.getByRole("button", { name: /work_mem/ }).first().getAttribute("aria-expanded"), "true");
      assert.notEqual(await page.locator("body").evaluate(el => getComputedStyle(el).overflow), "hidden");
    }
  } finally { await page.close(); }
});

for (const width of fullSweep ? [320, 1200, 1920] : [1200]) test(`Settings choices and code remain reachable at ${width}px`, async () => {
  const page = await open(width, "inset", width === 1200 ? "light" : "dark", width === 320);
  try {
    await page.goto(`${url}#theme`);
    const panel = page.locator(".gen-workspace");
    await panel.waitFor();
    await page.evaluate(() => Object.defineProperty(navigator, "clipboard", { value: { writeText: async text => { window.copiedText = text; } } }));
    if (width === 320) {
      for (const button of await (await field(panel, "Accent")).getByRole("button").all()) {
        assert((await button.boundingBox()).height >= 44, "Compact accent options retain their touch targets");
      }
    }
    for (const style of ["Default", "Editorial"]) {
      await (await field(panel, "Visual style")).getByRole("radio", { name: style, exact: true }).check();
      for (const groupName of ["Border style", "Corner type", "Corner size", "Corner marks", "Mark size"]) {
        const group = await field(panel, groupName);
        const choices = await group.getByRole("radio").all();
        if (!choices.length && ["Corner type", "Corner size", "Mark size"].includes(groupName)) continue;
        assert(choices.length > 0, `${groupName} must expose its choices`);
        for (const radio of choices) {
          if (await radio.isDisabled()) continue;
          await radio.check();
          assert(await radio.isChecked());
          const issues = await layoutIssues(page, ".gen-scroll:not([hidden])");
          assert.deepEqual(issues, [], `${style}/${groupName}/${await radio.getAttribute("value")}`);
        }
      }
      const region = panel.locator(".gen-scroll:not([hidden])");
      assert(await region.evaluate(el => el.scrollWidth <= el.clientWidth + 1), "Settings never need sideways scrolling");
      await tab(panel, "Code");
      for (const code of await panel.locator("pre > code").all()) {
        await code.scrollIntoViewIfNeeded();
        assert(await code.evaluate(el => el.scrollWidth <= el.clientWidth + 1), "Code wraps within its panel");
      }
      const copy = panel.getByRole("button", { name: "Copy JavaScript", exact: true });
      await copy.click();
      assert((await page.evaluate(() => window.copiedText)).includes("Object.assign(root.dataset, attributes)"));
      await page.locator(".catalog-generator").getByRole("button", { name: "Reset", exact: true }).click();
      assert.equal(await page.evaluate(() => document.documentElement.dataset.visualStyle), "default");
    }
  } finally { await page.close(); }
});

test("The StepBar table keeps its last column reachable on a narrow preview", async () => {
  const page = await open(320);
  try {
    await page.goto(`${url}#components/step-bar`);
    const scroll = page.locator('.catalog-preview [data-slot="table-container"]');
    await scroll.scrollIntoViewIfNeeded();
    await scroll.evaluate(el => el.scrollLeft = el.scrollWidth);
    const box = await scroll.boundingBox();
    const cell = await scroll.getByRole("cell", { name: "192.168.5.22", exact: true }).boundingBox();
    assert(cell.x >= box.x && cell.x + cell.width <= box.x + box.width + 1);
    assert.equal(await scroll.evaluate(el => el.scrollWidth - el.clientWidth - el.scrollLeft), 0,
      "The last column is reachable whether the table fits or needs scrolling");
  } finally { await page.close(); }
});

test("The workspace remains usable at an equivalent 200% layout zoom", async () => {
  // A 1920x1080 display at 200% has a 960x540 CSS viewport and DPR 2.
  // This checks layout magnification, not native browser or text-only zoom.
  const page = await browser.newPage({ viewport: { width: 960, height: 540 }, deviceScaleFactor: 2 });
  try {
    await page.route("https://fonts.googleapis.com/**", route => route.abort());
    await page.goto(`${url}#components/table`);
    const density = page.locator(".catalog-preview .demo-control-bar label", { hasText: "Density" }).locator("select");
    await density.selectOption("spacious");
    await assertChrome(page, "components/table", 960);
    await page.getByRole("button", { name: /work_mem/ }).first().click();
    assert.equal(await page.getByRole("button", { name: /work_mem/ }).first().getAttribute("aria-expanded"), "true");
    assert.deepEqual(await layoutIssues(page, ".catalog-preview"), []);
    for (const [name, drawer] of [["All components", "Components"], ["Open menu", "Navigation"]]) {
      const trigger = page.getByRole("button", { name, exact: true });
      await trigger.click();
      await page.getByRole("dialog", { name: drawer, exact: true }).waitFor();
      assert.deepEqual(await layoutIssues(page, "[role='dialog']"), []);
      await page.keyboard.press("Escape");
      await page.waitForFunction(el => el === document.activeElement, await trigger.elementHandle());
      assert.equal(await density.inputValue(), "spacious");
    }
  } finally { await page.close(); }
});

// The phone preview must draw what the desktop preview draws for the same
// appearance. Only the documented phone changes may differ (Momoi size and
// corner inset), so compare what is painted, not where.
for (const background of ["momoi", "momoi-repeat", "grid", "fibers", "hatch", "masu", "koshi", "ajiro", "weave", "solid"]) test(`Desktop and phone previews draw the same ${background} background`, async () => {
  const appearance = { version: 2, theme: "dark", accent: "tangerine", paperTone: "accent", backgroundStyle: background };
  const layer = selector => {
    const element = document.querySelector(selector);
    const style = getComputedStyle(element, "::before");
    return { drawn: style.content !== "none", mask: style.maskImage, image: style.backgroundImage, repeat: style.maskRepeat, color: style.backgroundColor, opacity: style.opacity,
      paper: getComputedStyle(element).backgroundColor };
  };
  for (const [example, selector] of [["login", ".layout-login"], ["dashboard", ".app-shell"]]) {
    const desktop = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    const phone = await browser.newPage({ viewport: { width: 390, height: 844 } });
    try {
      for (const page of [desktop, phone]) await page.addInitScript(value => {
        localStorage.setItem("kiso-gallery-appearance", JSON.stringify(value));
        localStorage.setItem("kiso-gallery-layout-device", "desktop");
      }, appearance);
      await desktop.goto(`${url}?frame#example/${example}`);
      await phone.goto(`${url}?phone-frame#example/${example}`);
      for (const page of [desktop, phone]) await page.locator(selector).waitFor();
      const drawn = await desktop.evaluate(layer, selector);
      // The static dashboard preview skips the Momoi signature, which its panels would clip.
      if (background === "momoi" && example === "dashboard") assert.equal(drawn.drawn, false, "The static dashboard preview draws no signature");
      else assert.deepEqual(await phone.evaluate(layer, selector), drawn, `${example} on a phone`);
    } finally { await desktop.close(); await phone.close(); }
  }
});

// The phone header is one row, so the page starts on the first screen, and
// every control in the chrome keeps a touch target.
for (const width of [390, 320]) test(`The phone chrome is compact and touchable at ${width}px`, async () => {
  const page = await browser.newPage({ ...devices["iPhone 13"], viewport: { width, height: 844 } });
  page.setDefaultTimeout(5000);
  await page.route("https://fonts.googleapis.com/**", route => route.abort());
  const small = () => page.evaluate(() => [...document.querySelectorAll(".catalog-header :is(a, button, input, summary), .catalog-list-trigger, .catalog-heading :is(a, button, summary), .catalog-code summary, [role=dialog] :is(a, button, summary, input)")]
    .filter(el => el.getBoundingClientRect().width && getComputedStyle(el).visibility !== "hidden" && getComputedStyle(el).opacity !== "0" && el.getBoundingClientRect().height < 44)
    .map(el => `${el.className} ${(el.getAttribute("aria-label") || el.textContent).trim()}`));
  try {
    for (const route of ["intro", "start", "components", "components/button", "example", "theme", "tui"]) {
      await page.goto(`${url}#${route}`);
      await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
      await page.locator("h1:visible").first().waitFor();
      const header = await page.locator(".catalog-header").boundingBox();
      const trailRoom = await page.evaluate(() => {
        const css = getComputedStyle(document.documentElement);
        return parseFloat(css.getPropertyValue("--size-touch-min")) + parseFloat(css.getPropertyValue("--spacing-sm"));
      });
      const list = page.locator(".catalog-list-trigger");
      const listRoom = route.startsWith("components") ? await list.evaluate(el => el.getBoundingClientRect().height + parseFloat(getComputedStyle(el).marginBlockEnd)) : 0;
      assert((await page.locator("h1:visible").first().boundingBox()).y <= header.y + header.height + trailRoom + listRoom,
        `${route}: the heading follows the header with room for one touchable breadcrumb row and the component list button`);
      assert.deepEqual(await small(), [], `${route}: chrome targets`);
    }
    await page.goto(`${url}#components/table`);
    await page.getByRole("button", { name: "All components", exact: true }).click();
    await page.getByRole("navigation", { name: "All components" }).waitFor();
    assert.deepEqual(await small(), [], "Component list targets");
    await page.keyboard.press("Escape");
    await page.getByRole("button", { name: "Open menu", exact: true }).click();
    await page.getByRole("dialog", { name: "Navigation" }).getByRole("link", { name: "Terminal", exact: true }).waitFor();
    assert.deepEqual(await small(), [], "Menu targets");
  } finally { await page.close(); }
});

// A frame's corner marks sit outside its border. On a phone the page padding is
// the only space between them and the screen edge, so it must keep one mark
// length (--corner-mark-tick) clear. Checks the gallery page and the phone frame.
const markPresets = {
  "Default": { appShell: "default" },
  "Pixel everywhere": { cornerStyle: "pixel", cornerSize: "small", backgroundStyle: "fibers", visualStyle: "editorial", frameScope: "all", markScope: "panels" },
  "All frames": { frameScope: "all", markScope: "all" },
};
for (const width of [390, 320]) for (const theme of fullSweep ? ["light", "dark"] : ["light"]) test(`Corner marks keep their clearance from the screen edge at ${width}px in ${theme}`, async () => {
  const page = await browser.newPage({ viewport: { width, height: 900 }, colorScheme: theme, hasTouch: true });
  page.setDefaultTimeout(5000);
  await page.route("https://fonts.googleapis.com/**", route => route.abort());
  const failures = [];
  try {
    for (const [preset, settings] of Object.entries(markPresets)) for (const path of ["", "?phone-frame"]) for (const route of ["login", "dashboard"]) {
      await page.goto(`${url}${path}#example/${route}`);
      await page.evaluate(settings => window.kisoAppearance.save({ ...window.kisoAppearance.defaults, theme: "system", cornerStyle: "square", cornerSize: "medium", backgroundStyle: "solid", visualStyle: "default", appShell: "inset", frameScope: "panels", ...settings }), settings);
      await page.reload();
      await page.locator(path ? ".layout-phone-document" : ".catalog-layouts").waitFor();
      await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
      const close = await page.evaluate(() => {
        const found = [];
        for (const el of document.querySelectorAll("*")) {
          const marks = getComputedStyle(el, "::after");
          // Only marks that reach outside their frame matter; internal guides stay inside it.
          if (marks.content === "none" || marks.position !== "absolute" || Number(marks.opacity) === 0 || !(parseFloat(marks.left) < 0 || parseFloat(marks.right) < 0)) continue;
          const box = el.getBoundingClientRect();
          if (!box.width) continue;
          const clearance = parseFloat(getComputedStyle(el).getPropertyValue("--corner-mark-tick"));
          const left = box.left + parseFloat(marks.left), right = document.documentElement.clientWidth - (box.right - parseFloat(marks.right));
          if (Math.min(left, right) < clearance - 0.5) found.push(`${el.className} marks ${left.toFixed(1)}px left, ${right.toFixed(1)}px right, need ${clearance}px`);
        }
        return found;
      });
      if (close.length) failures.push({ preset, path: path || "gallery", route, close });
    }
    assert.deepEqual(failures, [], JSON.stringify(failures, null, 2));
  } finally { await page.close(); }
});

// Panels cover the corner of a nested preview, and previews cover the page's
// corner, so the Momoi signature must not show as a fragment behind either.
for (const width of [1440, 390]) for (const theme of ["light", "dark"]) test(`Layout previews draw no partial Momoi glyph at ${width}px in ${theme}`, async () => {
  const page = await open(width, "default", theme);
  try {
    // Saved before the page loads, so the preview frame reads it on its own
    // load instead of racing a storage event.
    await page.addInitScript(() => { if (window === window.top) { const key = "kiso-gallery-appearance"; localStorage.setItem(key, JSON.stringify({ ...JSON.parse(localStorage.getItem(key)), backgroundStyle: "momoi", cornerStyle: "rounded", outerCornerStyle: "asym", cornerMarks: "none", panelFill: "translucent", markScope: "outer" })); } });
    await page.goto(`${url}#example/dashboard`);
    await page.waitForFunction(() => document.documentElement.dataset.backgroundStyle === "momoi");
    // The dialog draws the example in a frame of its own.
    const frame = page.frameLocator(".layout-dialog iframe");
    await frame.locator('html[data-background-style="momoi"] .app-shell').waitFor();
    const shells = root => [...root.ownerDocument.querySelectorAll(".app-shell")].map(el => [el.className, getComputedStyle(el, "::before").content]);
    const layers = [...await page.locator("html").evaluate(shells), ...await frame.locator("html").evaluate(shells)];
    assert(layers.length >= 2, "The preview shell is drawn beside the page shell");
    assert.deepEqual(layers.filter(([, content]) => content !== "none"), [], "No shell behind the preview draws the signature");
  } finally { await page.close(); }
});

for (const width of [390, 900]) test(`Navigation overlays the page from the left at ${width}px`, async () => {
  const page = await open(width, "inset");
  try {
    await page.goto(`${url}#components`);
    const trigger = page.getByRole("button", { name: "All components", exact: true });
    await trigger.waitFor();
    const main = page.locator(".component-gallery > main");
    const before = await main.boundingBox();
    await trigger.click();
    const drawer = page.getByRole("dialog", { name: "Components", exact: true });
    await drawer.waitFor();
    const settle = () => page.evaluate(() => Promise.all(
      document.getAnimations()
        .filter(a => a.timeline instanceof DocumentTimeline && a.effect?.getComputedTiming().iterations !== Infinity)
        .map(a => a.finished.catch(() => {})),
    ));
    await settle();
    const drawerStyle = el => {
      const s = getComputedStyle(el);
      const header = getComputedStyle(el.querySelector('[data-slot="dialog-header"]'));
      return { width: s.width, background: s.backgroundColor, headerPadding: header.padding };
    };
    const navigationStyle = await drawer.evaluate(drawerStyle);
    assert.deepEqual(await main.boundingBox(), before, "Navigation does not move the page");
    assert.equal((await drawer.boundingBox()).x, 0, "Navigation opens at the left edge");
    assert(await drawer.evaluate(el => el.contains(document.activeElement)), "Focus enters the drawer");
    await page.keyboard.press("Escape");
    await drawer.waitFor({ state: "hidden" });
    await page.waitForFunction(el => el === document.activeElement, await trigger.elementHandle());
    await trigger.click();
    await page.getByRole("dialog", { name: "Components", exact: true }).getByRole("link", { name: "Form", exact: true }).click();
    await drawer.waitFor({ state: "hidden" });
    assert(page.url().endsWith("#components/form"), "Choosing a component navigates and closes the drawer");
    await page.goto(`${url}#intro`);
    const menu = page.getByRole("button", { name: "Open menu", exact: true });
    await menu.click();
    const pagesDrawer = page.getByRole("dialog", { name: "Navigation", exact: true });
    await pagesDrawer.waitFor();
    await settle();
    assert.deepEqual(await pagesDrawer.evaluate(drawerStyle), navigationStyle, "Both drawers share width, paper and header spacing");
    assert.equal((await pagesDrawer.boundingBox()).x, 0, "The menu opens at the left edge");
    await page.keyboard.press("Escape");
    await pagesDrawer.waitFor({ state: "hidden" });
    await page.waitForFunction(el => el === document.activeElement, await menu.elementHandle());
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  } finally { await page.close(); }
});


// A floating bar spans both columns, so the surface behind it is one color.
for (const frame of ["inset", "default"]) for (const theme of ["light", "dark"]) test(`The floating bar sits on one surface over both columns in ${frame}/${theme}`, async () => {
  const page = await open(1440, frame, theme, false, { headerVariant: "floating" });
  try {
    await page.goto(`${url}#components`);
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    await page.locator(".catalog-header .catalog-brand").waitFor();
    const x = await page.evaluate(() => {
      const sidebar = document.querySelector(".component-gallery > .catalog-sidebar").getBoundingClientRect();
      return { sidebar: Math.round(sidebar.right - 4), main: Math.round(sidebar.right + 4) };
    });
    const shot = (await page.screenshot({ clip: { x: 0, y: 0, width: 1440, height: 8 } })).toString("base64");
    const [sidebar, main] = await page.evaluate(async ({ shot, x }) => {
      const image = new Image();
      image.src = `data:image/png;base64,${shot}`;
      await image.decode();
      const canvas = Object.assign(document.createElement("canvas"), { width: image.width, height: image.height });
      const context = canvas.getContext("2d");
      context.drawImage(image, 0, 0);
      return [x.sidebar, x.main].map(left => [...context.getImageData(left, 4, 1, 1).data.slice(0, 3)]);
    }, { shot, x });
    assert(main.every((channel, at) => Math.abs(channel - sidebar[at]) <= 2), `${frame}/${theme}: the top over main ${main} continues the top over the sidebar ${sidebar}`);
  } finally { await page.close(); }
});

test("the top bar keeps one compact lockup in the accent", async () => {
  const page = await open(1440);
  try {
    await page.goto(`${url}#components`);
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    const sidebar = page.locator(".catalog-sidebar");
    const brand = page.locator(".catalog-header .catalog-brand .kiso-brand");
    for (const headerVariant of ["default", "plain", "floating"]) for (const theme of ["light", "dark"]) for (const accent of ["snes", "gold"]) {
      await page.evaluate(look => window.kisoAppearance.save({ ...window.kisoAppearance.read(), ...look }), { headerVariant, theme, accent });
      await brand.waitFor();
      const actual = await brand.evaluate(el => ({
        height: el.getBoundingClientRect().height,
        symbol: getComputedStyle(el.querySelector(".kiso-brand-symbol path")).fill,
        ink: getComputedStyle(el).color,
      }));
      assert.equal(actual.height, 24, `${headerVariant}/${theme}/${accent}`);
      assert.notEqual(actual.symbol, actual.ink, `${theme}/${accent}: the symbol retains the accent`);
    }
    assert.equal(await sidebar.locator(".kiso-brand").count(), 0, "The top bar owns the brand");
    await page.getByRole("button", { name: "Collapse component list", exact: true }).click();
    await page.locator(".component-gallery .catalog-sidebar[data-collapsed='true']").waitFor();
    assert.equal(await page.locator(".component-gallery .kiso-brand").count(), 1);
    for (const width of [768, 390]) {
      await page.setViewportSize({ width, height: 900 });
      await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
      await brand.waitFor();
      assert.equal(await sidebar.isVisible(), false);
    }
  } finally { await page.close(); }
});

test("The shop app runs from sign in to sign out in one shell", async () => {
  const page = await open(1440, "default", "light");
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  const shell = page.locator(".app-shell[data-shell-layout]");
  const at = async (hash, heading) => {
    await page.getByRole("heading", { level: 1, name: heading, exact: true }).waitFor();
    assert.equal(await page.evaluate(() => window.location.hash), hash);
  };
  try {
    await page.goto(`${url}?phone-frame#example/login`);
    await page.getByRole("button", { name: "Sign in", exact: true }).click();
    await at("#example/dashboard", "Overview");
    for (const [link, hash, heading] of [["Charts", "#example/charts", "Charts"], ["Reports", "#example/reports", "Reports"], ["Products", "#example/crud/list", "Products"]]) {
      await shell.locator(".sidebar").getByRole("link", { name: link, exact: true }).click();
      await at(hash, heading);
      assert.equal((await shell.locator(".topbar [aria-current=page]").innerText()).trim(), heading, "The breadcrumb follows the page");
    }
    await page.getByRole("button", { name: "Create product", exact: true }).click();
    await at("#example/crud/create", "New product");
    await page.getByLabel("Name", { exact: true }).fill("Caltrops, pocket tin");
    await page.getByLabel("SKU", { exact: true }).fill("CAL-0050");
    await page.getByLabel("Price (USD)", { exact: true }).fill("9.50");
    await page.getByRole("button", { name: "Create product", exact: true }).click();
    await at("#example/crud/detail", "Caltrops, pocket tin");
    await page.getByRole("tab", { name: "Orders", exact: true }).click();
    await page.getByText("No orders yet").first().waitFor();
    assert.equal(await page.evaluate(() => window.location.hash), "#example/crud/detail/full/orders");
    await page.getByRole("button", { name: "Edit product", exact: true }).click();
    await at("#example/crud/edit", "Edit Caltrops, pocket tin");
    await shell.locator(".topbar").getByRole("link", { name: "Products", exact: true }).click();
    await at("#example/crud/list", "Products");
    await page.getByRole("link", { name: "Caltrops, pocket tin", exact: true }).waitFor();
    await shell.locator(".sidebar").getByRole("link", { name: "Reports", exact: true }).click();
    await page.getByRole("link", { name: "September 2026", exact: true }).click();
    await at("#example/report/2026-09", "Tabi & Smoke, September 2026");
    await page.emulateMedia({ media: "print" });
    assert.equal(await shell.locator(".sidebar, .topbar").evaluateAll(parts => parts.filter(part => part.getClientRects().length).length), 0, "The printed report drops the shell");
    await page.emulateMedia({ media: "screen" });
    await shell.getByRole("button", { name: "Account", exact: true }).click();
    await page.getByRole("button", { name: "Sign out", exact: true }).click();
    await page.locator(".layout-login").waitFor();
    assert.equal(await page.evaluate(() => window.location.hash), "#example/login");
    for (const [route, heading] of [["dashboard", "Overview"], ["crud", "Products"], ["crud/detail/full/nodes", "Shuriken, four point"], ["charts", "Charts"], ["report", "Tabi & Smoke, September 2026"]]) {
      await page.goto(`${url}?phone-frame#example/${route}`);
      await page.getByRole("heading", { level: 1, name: heading, exact: true }).waitFor();
    }
    assert.deepEqual(errors, []);
  } finally { await page.close(); }
});

test("The examples dialog follows the app and shows the code of the page in view", async () => {
  const page = await open(1440, "default", "light");
  try {
    await page.goto(`${url}#example`);
    await page.locator(".layout-row").first().getByRole("link", { name: "Open app", exact: true }).click();
    const dialog = page.getByRole("dialog", { name: "Tabi & Smoke", exact: true });
    const frame = page.frameLocator(".layout-dialog iframe");
    await frame.getByRole("button", { name: "Sign in", exact: true }).click();
    await page.waitForFunction(() => window.location.hash === "#example/dashboard");
    await frame.locator(".app-shell .sidebar").getByRole("link", { name: "Reports", exact: true }).click();
    await page.waitForFunction(() => window.location.hash === "#example/reports");
    await dialog.getByRole("tab", { name: "Code", exact: true }).click();
    assert(await dialog.getByRole("radio", { name: "reports.tsx", exact: true }).isChecked());
    assert(await dialog.getByRole("radio", { name: /^Terminal/ }).isVisible(), "Reports has its terminal code");
    await dialog.getByRole("combobox", { name: /^Page/ }).click();
    await page.getByRole("option", { name: "Products", exact: true }).click();
    await dialog.getByRole("radio", { name: "crud.tsx", exact: true }).waitFor();
    assert(await dialog.getByRole("radio", { name: /^Terminal/ }).isVisible(), "Products keeps its terminal code");
    await dialog.getByRole("tab", { name: "Preview", exact: true }).click();
    await frame.getByRole("heading", { level: 1, name: "Products", exact: true }).waitFor();
    await frame.getByRole("link", { name: "Kunai, classic", exact: true }).click();
    await dialog.getByRole("tab", { name: "Code", exact: true }).click();
    await dialog.getByRole("tab", { name: "Preview", exact: true }).click();
    assert(await frame.getByRole("heading", { level: 1, name: "Kunai, classic", exact: true }).isVisible(), "The preview keeps its state behind the Code tab");
    await dialog.getByRole("radio", { name: "TUI", exact: true }).check();
    await dialog.locator('.layout-terminal-viewport img[src*="crud-detail-wide"]').waitFor();
  } finally { await page.close(); }
});

test("An app page opens with the preview in place and no scroller moved", async () => {
  const page = await open(1440, "default", "light");
  try {
    await page.goto(`${url}#example/charts`);
    const frame = page.frameLocator(".layout-dialog iframe");
    const place = async heading => {
      await frame.getByRole("heading", { level: 1, name: heading, exact: true }).waitFor();
      await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
      return page.evaluate(() => {
        const preview = document.querySelector(".layout-dialog iframe");
        const scrolled = root => [...root.querySelectorAll("*")].filter(element => element.scrollTop > 0).length;
        return { top: Math.round(preview.getBoundingClientRect().top), scrolled: scrolled(document) + scrolled(preview.contentDocument) };
      });
    };
    const first = await place("Charts");
    assert.equal(first.scrolled, 0, "Charts opens at the top");
    for (const name of ["Products", "Reports", "Overview", "Charts"]) {
      await frame.locator(".app-shell .sidebar").getByRole("link", { name, exact: true }).click();
      assert.deepEqual(await place(name), first, `${name} keeps the preview where Charts had it`);
    }
    await page.getByRole("dialog").getByRole("radio", { name: "TUI", exact: true }).check();
    await page.locator('.layout-dialog .layout-terminal-viewport img[src*="charts-default-wide"]').waitFor();
  } finally { await page.close(); }
});

test("The terminal switch shows Reports and each monthly report", async () => {
  const page = await open(1440, "default", "light");
  try {
    for (const [route, asset, text] of [["reports", "reports-default", "September 2026"], ["report/2026-08", "report-2026-08", "Tabi & Smoke, August 2026"]]) {
      await page.goto(`${url}#example/${route}`);
      await page.reload();
      const dialog = page.getByRole("dialog");
      await dialog.getByRole("radio", { name: "TUI", exact: true }).check();
      await dialog.locator(`.layout-terminal-viewport img[src*="${asset}-wide"]`).waitFor();
      await dialog.getByRole("radio", { name: "Text", exact: true }).check();
      await dialog.locator(".tui-screen").filter({ hasText: text }).waitFor();
    }
  } finally { await page.close(); }
});

test("TUI keeps the Rust report and React comparison in place when changing display", async () => {
  const page = await open(1280, "default", "light");
  try {
    await page.goto(`${url}#example/report/2026-08`);
    const dialog = page.getByRole("dialog");
    const devices = dialog.getByRole("radiogroup", { name: "Preview device" });
    assert.equal(await devices.getByRole("radio").count(), 3);
    await devices.getByRole("radio", { name: "TUI", exact: true }).click();
    const display = dialog.getByRole("radiogroup", { name: "Terminal display" });
    assert(await display.getByRole("radio", { name: "Pixels" }).isChecked());
    const preview = dialog.getByRole("region", { name: "Rust terminal preview of Monthly report" });
    await preview.locator('img[src*="report-2026-08-wide-light"]').waitFor();
    await dialog.getByRole("radio", { name: "Compact", exact: true }).click();
    await dialog.getByRole("radio", { name: "Dark", exact: true }).click();
    await preview.locator('img[src*="report-2026-08-compact-dark"]').evaluate(image => image.decode());
    await dialog.getByRole("button", { name: "Compare with React" }).click();
    const web = page.frameLocator('.layout-terminal-react iframe');
    await web.getByText("$57.31", { exact: true }).waitFor();
    assert.equal(await web.locator("html").getAttribute("data-theme"), "dark");
    const bounds = await preview.boundingBox();
    await display.getByRole("radio", { name: "Pixels" }).focus();
    await page.keyboard.down("ArrowRight");
    await display.getByRole("radio", { name: "Text", checked: true }).waitFor();
    await page.keyboard.up("ArrowRight");
    assert.match(await preview.locator(".tui-text").textContent(), /\$57\.31/);
    assert.match(await preview.locator(".tui-text").textContent(), /Method/);
    assert.deepEqual(await preview.boundingBox(), bounds);
    assert(await dialog.getByRole("radio", { name: "Compact", exact: true }).isChecked());
    assert(await dialog.getByRole("radio", { name: "Dark", exact: true }).isChecked());
    assert.equal(await dialog.getByRole("button", { name: "Compare with React" }).getAttribute("aria-pressed"), "true");
    assert(await web.getByText("$57.31", { exact: true }).isVisible());
    await page.keyboard.down("ArrowLeft");
    await display.getByRole("radio", { name: "Pixels", checked: true }).waitFor();
    await page.keyboard.up("ArrowLeft");
    await preview.locator('img[src*="report-2026-08-compact-dark"]').waitFor();
    await dialog.getByText("Read the terminal text", { exact: true }).click();
    assert.match(await dialog.locator(".layout-terminal-transcript").textContent(), /\$57\.31/);
  } finally { await page.close(); }
});

test("A saved Pixels device migrates to TUI and keeps the text-only login", async () => {
  const page = await open(390, "default", "light");
  try {
    await page.addInitScript(() => {
      if (window === window.top) localStorage.setItem("kiso-gallery-layout-device", "pixels");
    });
    await page.goto(`${url}?frame#example/login`);
    assert(await page.getByRole("radio", { name: "TUI", exact: true }).isChecked());
    await page.locator(".tui-screen").filter({ hasText: "Sign in" }).waitFor();
    assert.equal(await page.getByRole("radiogroup", { name: "Terminal display" }).count(), 0);
    assert.equal(await page.evaluate(() => localStorage.getItem("kiso-gallery-layout-device")), "tui");
    await page.getByRole("combobox", { name: /^Page/ }).click();
    await page.getByRole("option", { name: "Products", exact: true }).click();
    await page.locator('.layout-terminal-viewport img[src*="crud-list-compact"]').waitFor();
    await page.getByRole("combobox", { name: /^Screen/ }).click();
    await page.getByRole("option", { name: "Edit with changes", exact: true }).click();
    await page.locator('.layout-terminal-viewport img[src*="crud-edit-dirty-compact"]').waitFor();
    await page.getByRole("radio", { name: "Text", exact: true }).click();
    assert.match(await page.locator(".tui-screen .tui-text").textContent(), /Unsaved changes/);
  } finally { await page.close(); }
});

const terminalComparisonLook = {
  accent: "stone", neutral: "snes", primary: "accent", typeface: "inter", technicalText: "mono",
  controlStyle: "flat", progressStyle: "segmented", panelLabels: "none",
  chartPalette: "mono", chartLine: "straight", chartFill: "none",
  borderStyle: "solid", shadowStyle: "none", cornerStyle: "square", cornerMarks: "ticks",
  cornerSize: "small", markSize: "medium", visualStyle: "default",
  outerShadowStyle: "inherit", outerBorderStyle: "solid", outerCornerStyle: "inherit",
  outerCornerMarks: "inherit", frameScope: "all", markScope: "panels", shadowScope: "first",
  markClearance: "sheet", backgroundStyle: "guides", backgroundStrength: "visible",
  backgroundPlacement: "inside", diagramBackgroundStyle: "inherit",
  diagramBackgroundStrength: "inherit", frameDetail: "medium", paperTone: "theme",
  chromeTone: "surface", panelFill: "glass", brandStripe: "none", chartLayout: "standard",
  chartLegend: "table", appShell: "default", appShellOuter: "auto", shellBottom: "default",
  shellBottomStyle: "none", shellRight: "default", brandBar: "separate", headerVariant: "default",
  headerSize: "default", pageWidth: "contained", pageAlign: "center",
};

for (const [width, theme] of [[390, "dark"], [1280, "light"]]) {
  test(`TUI uses the comparison preset and matches the React viewport at ${width}px`, async () => {
    const saved = { accent: "gold", cornerStyle: "rounded" };
    const page = await open(width, "default", theme, false, saved);
    try {
      await page.goto(`${url}#example/dashboard`);
      const dialog = page.getByRole("dialog");
      await dialog.getByRole("radio", { name: "TUI", exact: true }).click();
      const rust = dialog.getByRole("region", { name: "Rust terminal preview of Overview" });
      await rust.locator("img").evaluate(img => img.decode());
      const stored = () => page.evaluate(() => localStorage.getItem("kiso-gallery-appearance"));
      const before = await stored();
      await dialog.getByRole("button", { name: "Compare with React" }).click();
      const react = dialog.locator(".layout-terminal-react");
      const web = react.frameLocator("iframe");
      await web.getByRole("heading", { name: "Overview", level: 1 }).waitFor();
      const expected = { ...terminalComparisonLook, theme };
      assert.deepEqual(await web.locator("html").evaluate((html, keys) =>
        Object.fromEntries(keys.map(key => [key, html.dataset[key]])), Object.keys(expected)), expected);
      assert.equal(await stored(), before);
      assert.equal(await page.locator("html").getAttribute("data-accent"), saved.accent);

      const imageWidth = await rust.locator("img").evaluate(img => img.getBoundingClientRect().width);
      const client = await rust.evaluate(el => [el.clientWidth, el.clientHeight]);
      const screen = await react.locator("iframe").boundingBox();
      assert(screen && Math.abs(screen.width - imageWidth) <= 1, "Both renderers use the same scale");
      assert(Math.abs(screen.width - client[0]) <= 1 && Math.abs(screen.height - client[1]) <= 1,
        "The iframe fills the same viewport as the Rust preview");
      const boxes = await Promise.all([rust.boundingBox(), react.boundingBox()]);
      assert.equal(boxes[0].width, boxes[1].width);
      assert.equal(boxes[0].height, boxes[1].height);
      if (width === 390) assert(boxes[1].y >= boxes[0].y + boxes[0].height);

      await rust.focus();
      await page.keyboard.press("PageDown");
      await page.waitForFunction(() => document.querySelector(".layout-terminal-viewport").scrollTop > 0);
      await web.getByRole("link", { name: "View all products" }).click();
      await web.getByRole("heading", { name: "Products", level: 1 }).waitFor();
      await dialog.getByRole("radio", { name: "Text", exact: true }).click();
      await dialog.getByRole("region", { name: "Rust terminal preview of Products" }).locator(".tui-screen").waitFor();
      assert(await web.getByRole("heading", { name: "Products", level: 1 }).isVisible());
    } finally { await page.close(); }
  });
}

for (const [name, path, saved] of [
  ["auto spacing", "?phone-frame#example/crud", {}],
  ["compact spacing", "?phone-frame#example/crud", { appShellOuter: "compact" }],
  ["no borders", "?phone-frame#example/crud", { borderStyle: "none", outerBorderStyle: "inherit" }],
  ["dialog preview", "#example/dashboard", {}],
  ["SNES full fill", "#example/dashboard", { accent: "snes", backgroundStyle: "glow", outerBorderStyle: "none", panelFill: "glass", appShellOuter: "full", shellBottom: "fill", shellRight: "fill" }],
  ["solid canvas", "?frame#example/dashboard", { backgroundStyle: "solid" }],
  ["no brand stripe", "?frame#example/dashboard", { brandStripe: "none" }],
]) test(`The full brand bar covers from the sidebar header top and aligns with the top bar, ${name}`, async () => {
  const page = await open(1440, "inset", "light", false, { brandBar: "full", backgroundStyle: "construction", outerBorderStyle: "solid", ...saved });
  try {
    await page.goto(`${url}${path}`);
    const root = path.startsWith("?") ? page : page.frameLocator(".layout-dialog iframe");
    const shell = root.locator('html[data-brand-bar="full"] .app-shell[data-shell-layout]');
    await shell.locator(".topbar").waitFor();
    const metrics = await shell.evaluate(el => {
      const header = el.querySelector(":scope > .sidebar > .sidebar-header");
      const after = getComputedStyle(header, "::after");
      const shellRect = el.getBoundingClientRect();
      const headerRect = header.getBoundingClientRect();
      const topbarRect = el.querySelector(":scope > main > .topbar").getBoundingClientRect();
      return {
        shellTop: shellRect.top,
        headerTop: headerRect.top,
        fillTop: headerRect.top + parseFloat(after.top),
        fillBottom: headerRect.bottom - parseFloat(after.bottom),
        topbarBottom: topbarRect.bottom,
        fillLine: after.boxShadow,
        topbarLine: getComputedStyle(el.querySelector(":scope > main > .topbar")).boxShadow,
      };
    });
    assert(Math.abs(metrics.fillTop - metrics.headerTop) <= 0.5, `The brand fill starts at the sidebar header top (${JSON.stringify(metrics)})`);
    if (saved.backgroundStyle !== "solid") {
      assert(Math.abs(metrics.fillTop - metrics.shellTop) <= 0.5, `The brand fill reaches the shell top on a patterned canvas (${JSON.stringify(metrics)})`);
    }
    assert(Math.abs(metrics.fillBottom - metrics.topbarBottom) <= 0.5, `The brand fill bottom aligns with the top bar (${JSON.stringify(metrics)})`);
    if (saved.brandStripe === "none") {
      const line = metrics.fillLine.match(/^(rgba?\([^)]*\)) 0px -1px 0px 0px inset$/);
      assert(line, `The brand fill keeps a 1px line instead of the stripe (${JSON.stringify(metrics)})`);
      assert(metrics.topbarLine.startsWith(`${line[1]} 0px -1px 0px 0px inset`), `The top bar line matches the brand line (${JSON.stringify(metrics)})`);
    } else {
      const line = metrics.fillLine.match(/^(rgba?\([^)]*\)) 0px -2px 0px 0px inset$/);
      assert(line, `The brand fill draws a 2px accent stripe (${JSON.stringify(metrics)})`);
      assert(metrics.topbarLine.startsWith(`${line[1]} 0px -2px 0px 0px inset`), `The top bar continues the same 2px accent stripe (${JSON.stringify(metrics)})`);
    }
  } finally { await page.close(); }
});

test("Sidebar icons keep their position when collapsing and expanding", async () => {
  const settle = page => page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  const measure = (page, rootSelector, expandedMark, collapsedMark) => page.evaluate(({ rootSelector, expandedMark, collapsedMark }) => {
    const sidebar = document.querySelector(`${rootSelector} > .sidebar`);
    const collapsed = sidebar.getAttribute("data-collapsed") === "true";
    const icons = [...sidebar.querySelectorAll(".nav-item .sidebar-link-icon")].map((el, index) => {
      const box = (el.querySelector("svg") || el).getBoundingClientRect();
      const label = el.closest(".nav-item")?.querySelector(".sidebar-link-label")?.textContent?.trim() || String(index);
      return { label, x: box.x, y: box.y };
    });
    const markEl = sidebar.querySelector(collapsed ? collapsedMark : expandedMark);
    const markBox = markEl ? markEl.getBoundingClientRect() : null;
    return { collapsed, icons, mark: markBox ? { x: markBox.x, y: markBox.y } : null };
  }, { rootSelector, expandedMark, collapsedMark });

  const page = await open(1440, "default", "light");
  try {
    await page.goto(`${url}?frame#example/dashboard`);
    await page.locator(".app-shell[data-shell-layout] .sidebar .sidebar-link-icon").first().waitFor();
    for (const appShell of ["default", "inset"]) {
      for (const backgroundStyle of ["solid", "construction"]) {
        for (const brandBar of ["separate", "full"]) {
          await page.evaluate(cfg => window.kisoAppearance.save({ ...window.kisoAppearance.defaults, theme: "light", ...cfg }), { appShell, backgroundStyle, brandBar });
          if (await page.locator(".app-shell[data-shell-layout] > .sidebar").getAttribute("data-collapsed") === "true") {
            await page.locator(".topbar .sidebar-toggle").first().click();
          }
          await settle(page);
          const before = await measure(page, ".app-shell[data-shell-layout]", ".sidebar-header .sidebar-expanded-content .shop-mark", ".sidebar-rail-mark .shop-mark");
          assert(before.icons.length >= 4, "ConsoleShell renders its navigation icons");
          await page.locator(".topbar .sidebar-toggle").first().click();
          await settle(page);
          const after = await measure(page, ".app-shell[data-shell-layout]", ".sidebar-header .sidebar-expanded-content .shop-mark", ".sidebar-rail-mark .shop-mark");
          assert.equal(after.collapsed, true);
          const tag = `ConsoleShell ${appShell}/${backgroundStyle}/${brandBar}`;
          assert(Math.abs(after.mark.x - before.mark.x) <= 0.5 && Math.abs(after.mark.y - before.mark.y) <= 0.5, `${tag} brand mark shifted`);
          for (let i = 0; i < before.icons.length; i++) {
            const dx = after.icons[i].x - before.icons[i].x;
            const dy = after.icons[i].y - before.icons[i].y;
            assert(Math.abs(dx) <= 0.5 && Math.abs(dy) <= 0.5, `${tag} ${before.icons[i].label} shifted (${dx.toFixed(2)}, ${dy.toFixed(2)})`);
          }
          await page.locator(".topbar .sidebar-toggle").first().click();
          await settle(page);
          const reopened = await measure(page, ".app-shell[data-shell-layout]", ".sidebar-header .sidebar-expanded-content .shop-mark", ".sidebar-rail-mark .shop-mark");
          for (let i = 0; i < before.icons.length; i++) {
            const dx = reopened.icons[i].x - before.icons[i].x;
            const dy = reopened.icons[i].y - before.icons[i].y;
            assert(Math.abs(dx) <= 0.5 && Math.abs(dy) <= 0.5, `${tag} reopen ${before.icons[i].label} shifted (${dx.toFixed(2)}, ${dy.toFixed(2)})`);
          }
        }
      }
    }
  } finally { await page.close(); }
});

test("Background canvas stays visible across narrow and tall scrolling pages", async () => {
  const settle = page => page.evaluate(() => new Promise(resolve => requestAnimationFrame(resolve)));
  const diffPixels = (first, second) => {
    const a = decodePng(first), b = decodePng(second);
    const n = a.width * a.height;
    const a32 = new Uint32Array(a.data.buffer, a.data.byteOffset, n);
    const b32 = new Uint32Array(b.data.buffer, b.data.byteOffset, n);
    let changed = 0;
    for (let i = 0; i < n; i++) {
      if (a32[i] === b32[i]) continue;
      const j = i * 4;
      if (Math.abs(a.data[j] - b.data[j]) + Math.abs(a.data[j + 1] - b.data[j + 1]) + Math.abs(a.data[j + 2] - b.data[j + 2]) >= 6) changed++;
    }
    return changed;
  };
  const scrollPage = async (page, y) => {
    await page.evaluate(offset => {
      const scroller = document.querySelector('.component-gallery > [data-slot="app-shell-main"] > .catalog-main');
      if (scroller && getComputedStyle(scroller).overflowY !== "visible" && scroller.scrollHeight > scroller.clientHeight + 50) scroller.scrollTop = offset;
      else window.scrollTo(0, offset);
    }, y);
    await settle(page);
  };
  const cases = [
    [390, "inset", { accent: "snes", backgroundStyle: "glow", headerVariant: "floating", panelFill: "glass", appShellOuter: "full" }, 10000],
    [800, "inset", { accent: "snes", backgroundStyle: "glow", headerVariant: "floating", panelFill: "glass", appShellOuter: "full" }, 20000],
    [800, "default", { accent: "snes", backgroundStyle: "glow", headerVariant: "default", panelFill: "glass" }, 20000],
    [1280, "default", { accent: "snes", backgroundStyle: "glow", headerVariant: "default", panelFill: "glass" }, 20000],
    [800, "inset", { accent: "snes", backgroundStyle: "enso", headerVariant: "floating", panelFill: "glass", appShellOuter: "full" }, 500],
    [800, "inset", { accent: "snes", backgroundStyle: "momoi", headerVariant: "default", panelFill: "glass", appShellOuter: "full" }, 200],
    [800, "inset", { accent: "snes", backgroundStyle: "momoi", backgroundPlacement: "inside", headerVariant: "default", panelFill: "glass", appShellOuter: "full" }, 200],
  ];
  await Promise.all([
    ...cases.map(async ([width, frame, saved, minPixels]) => {
      const page = await open(width, frame, "light", width < 1024, { ...saved, backgroundStrength: "quiet" });
      const cdp = await page.context().newCDPSession(page);
      try {
        await page.goto(`${url}#components`);
        await page.locator(".component-index").waitFor({ timeout: 30_000 });
        await settle(page);
        assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${saved.backgroundStyle}/${frame}/${width}: horizontal overflow`);
        if (saved.backgroundPlacement === "inside") {
          const insideBounds = await page.evaluate(() => {
            const shell = document.querySelector(".component-gallery");
            const layer = getComputedStyle(shell, "::before");
            const top = parseFloat(layer.marginTop);
            const height = parseFloat(layer.height);
            const bottom = parseFloat(layer.marginBottom);
            return { top, height, bottom, viewport: innerHeight };
          });
          assert(insideBounds.top > 0, `inside placement keeps frame margin (${insideBounds.top}px)`);
          assert(insideBounds.top + insideBounds.height + insideBounds.bottom <= insideBounds.viewport + 1, `inside canvas fits initial viewport (${insideBounds.top + insideBounds.height + insideBounds.bottom}px > ${insideBounds.viewport}px)`);
        }
        for (const offset of [0, 2000]) {
          await scrollPage(page, offset);
          await page.evaluate(() => { document.documentElement.dataset.backgroundStrength = "quiet"; });
          await settle(page);
          const quiet = (await cdp.send("Page.captureScreenshot", { format: "png", optimizeForSpeed: true })).data;
          await page.evaluate(() => { document.documentElement.dataset.backgroundStrength = "visible"; });
          await settle(page);
          const visible = (await cdp.send("Page.captureScreenshot", { format: "png", optimizeForSpeed: true })).data;
          const changed = diffPixels(quiet, visible);
          assert(changed >= minPixels, `${saved.backgroundStyle}/${frame}/${width}@${offset}: expected >= ${minPixels} painted pixels, got ${changed}`);
        }
      } finally { await cdp.detach().catch(() => {}); await page.close(); }
    }),
    (async () => {
      const nested = await open(1280, "inset", "light", false, { accent: "snes", backgroundStyle: "glow", backgroundStrength: "visible", headerVariant: "floating", panelFill: "glass" });
      try {
        await nested.goto(`${url}#components/app-shell`);
        await nested.locator(".gallery-shell-preview").first().waitFor({ timeout: 30_000 });
        await settle(nested);
        const bounds = await nested.evaluate(() => {
          const preview = document.querySelector(".gallery-shell-preview");
          preview.setAttribute("data-background-canvas", "");
          const rect = preview.getBoundingClientRect();
          const layer = getComputedStyle(preview, "::before");
          return { shellHeight: rect.height, layerHeight: parseFloat(layer.height), position: layer.position };
        });
        assert(bounds.shellHeight <= 420, `nested shell kept its preview height (${bounds.shellHeight}px)`);
        assert(bounds.layerHeight <= bounds.shellHeight + 1, `nested canvas stayed inside its frame (${bounds.layerHeight}px > ${bounds.shellHeight}px)`);
        assert.notEqual(bounds.position, "fixed");
      } finally { await nested.close(); }
    })(),
  ]);
});

test("Product routes keep the SKU, a clean edit ignores the shortcut, and shop settings apply", async () => {
  const page = await open(1440, "default", "light");
  const shell = page.locator(".app-shell[data-shell-layout]");
  const at = async (hash, heading) => {
    await page.getByRole("heading", { level: 1, name: heading, exact: true }).waitFor();
    assert.equal(await page.evaluate(() => window.location.hash), hash);
  };
  try {
    await page.goto(`${url}?frame#example/crud/edit?sku=GRP-0015`);
    await at("#example/crud/edit?sku=GRP-0015", "Edit Grappling hook, 15 m");
    await page.getByLabel("Name", { exact: true }).focus();
    await page.keyboard.press("ControlOrMeta+Enter");
    await page.waitForTimeout(150);
    assert.equal(await page.getByText("Saved.", { exact: true }).count(), 0, "A clean edit form does not report a save");
    await shell.locator(".topbar").getByRole("link", { name: "Grappling hook, 15 m", exact: true }).click();
    await at("#example/crud/detail?sku=GRP-0015", "Grappling hook, 15 m");
    await page.getByRole("tab", { name: "Orders", exact: true }).click();
    await page.getByRole("tab", { name: "Orders", selected: true }).waitFor();
    assert.equal(await page.evaluate(() => window.location.hash), "#example/crud/detail/full/orders?sku=GRP-0015");
    await page.getByRole("button", { name: "Edit product", exact: true }).click();
    await at("#example/crud/edit?sku=GRP-0015", "Edit Grappling hook, 15 m");

    await shell.locator(".sidebar").getByRole("link", { name: "Settings", exact: true }).click();
    await at("#example/settings", "Settings");
    const row = title => page.locator('[data-slot="settings-row"]', { has: page.getByText(title, { exact: true }) });
    const theme = row("Theme");
    await theme.getByText("Default: System", { exact: true }).waitFor();
    await theme.getByRole("button", { name: "Reset to default", exact: true }).click();
    assert.equal(await theme.getByText("Changed", { exact: true }).count(), 0, "System theme is the default");
    await page.getByRole("button", { name: "Changed 0" }).waitFor();
    await theme.getByRole("radio", { name: "Dark", exact: true }).click({ force: true });
    await theme.getByText("Changed", { exact: true }).waitFor();
    await theme.getByRole("button", { name: "Reset to default", exact: true }).waitFor();
    await page.getByRole("button", { name: "Changed 1" }).waitFor();

    const pageWidth = () => shell.locator(":scope > main > .page").evaluate(node => {
      const style = getComputedStyle(node);
      return node.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
    });
    const auto = await pageWidth();
    await row("Console width").getByRole("radio", { name: "50%", exact: true }).click({ force: true });
    await page.waitForTimeout(100);
    const half = await pageWidth();
    assert.ok(half < auto * 0.7, `50% console width narrows the page (${half} of ${auto})`);
    await row("Console width").getByRole("radio", { name: "75%", exact: true }).click({ force: true });
    await page.waitForTimeout(100);
    const threeQuarters = await pageWidth();
    assert.ok(threeQuarters > half && threeQuarters < auto, `75% sits between 50% and auto (${threeQuarters})`);
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), "Narrower console widths do not overflow");

    const reorder = row("Default reorder threshold");
    await reorder.getByRole("textbox").fill("35");
    await reorder.getByRole("button", { name: "Save", exact: true }).click();
    await reorder.getByText("Changed", { exact: true }).waitFor();
    await shell.locator(".sidebar").getByRole("link", { name: "Products", exact: true }).click();
    await page.getByRole("button", { name: "Create product", exact: true }).click();
    await at("#example/crud/create", "New product");
    await page.getByLabel("Name", { exact: true }).fill("Smoke pellets, dozen");
    await page.getByLabel("SKU", { exact: true }).fill("SMK-0012");
    await page.getByLabel("Price (USD)", { exact: true }).fill("12.00");
    await page.getByRole("button", { name: "Create product", exact: true }).click();
    await at("#example/crud/detail", "Smoke pellets, dozen");
    await page.getByText("0 units · reorder at 35", { exact: true }).waitFor();
  } finally { await page.close(); }
});

test("The layout picker keeps the product SKU", async () => {
  const page = await open(1440, "default", "light");
  try {
    await page.goto(`${url}#example/crud/detail?sku=GRP-0015`);
    await page.getByRole("radio", { name: "Center", exact: true }).click({ force: true });
    await page.waitForFunction(() => window.location.hash === "#example/crud/detail/center?sku=GRP-0015");
  } finally { await page.close(); }
});

test("Phone preview keeps route-specific named region semantics across routes and navigation", async () => {
  const page = await open(1440, "default", "light");
  try {
    const routes = [
      ["login", "Login", ".layout-login"],
      ["dashboard", "Overview", '[data-slot="chart"]'],
      ["crud", "Products", "table tbody tr"],
      ["crud/create", "Products", 'h1:has-text("New product")'],
      ["charts", "Charts", '[data-slot="chart"]'],
      ["reports", "Reports", "table tbody tr"],
      ["report/2026-09", "Monthly report", "h1"],
      ["settings", "Settings", 'h1:has-text("Settings")'],
      ["landing", "Landing page", "h1"],
    ];
    const topLevelMains = () => page.evaluate(() => [...document.querySelectorAll('main, [role="main"]')]
      .filter(node => !node.parentElement?.closest('main, [role="main"], article, aside, nav, section[aria-label], section[aria-labelledby]')).length);
    for (const [slug, label, waitSel] of routes) {
      await page.goto(`${url}?phone-frame#example/${slug}`);
      await page.locator(waitSel).first().waitFor();
      const phoneCount = await page.getByRole("region", { name: label, exact: true }).count();
      const phoneShell = slug === "landing" ? await page.locator(".layout-phone-document section").first().getAttribute("aria-label") : await page.locator(".layout-phone-document .layout-example-shell").count();
      assert.equal(await page.getByRole("main").count(), 1, `phone-frame ${slug} keeps one main`);
      assert.equal(await topLevelMains(), 1, `phone-frame ${slug} main is top-level`);

      await page.goto(`${url}?frame#example/${slug}`);
      await page.locator(waitSel).first().waitFor();
      const standaloneCount = await page.getByRole("region", { name: label, exact: true }).count();
      const standaloneShell = slug === "landing" ? await page.locator(".layout-standalone section").first().getAttribute("aria-label") : await page.locator(".layout-standalone .layout-example-shell").count();
      assert.equal(await page.getByRole("main").count(), 1, `standalone ${slug} keeps one main`);
      assert.equal(await topLevelMains(), 1, `standalone ${slug} main is top-level`);

      assert.equal(phoneShell, slug === "landing" ? label : 1, `phone-frame ${slug} outer wrapper`);
      assert.equal(phoneShell, standaloneShell, `phone-frame ${slug} wrapper matches standalone`);
      assert.equal(phoneCount, standaloneCount, `phone-frame ${slug} named region count matches standalone`);
    }

    const shell = page.locator(".app-shell[data-shell-layout]");
    const assertRegion = async (name, expectedCount = 0) => {
      await page.locator(".layout-phone-document .layout-example-shell").first().waitFor();
      assert.equal(await page.getByRole("region", { name, exact: true }).count(), expectedCount);
    };

    await page.goto(`${url}?phone-frame#example/login`);
    await assertRegion("Login");
    await page.getByRole("button", { name: "Sign in", exact: true }).click();
    await page.getByRole("heading", { level: 1, name: "Overview", exact: true }).waitFor();
    await assertRegion("Overview");

    await shell.locator(".sidebar").getByRole("link", { name: "Charts", exact: true }).click();
    await page.getByRole("heading", { level: 1, name: "Charts", exact: true }).waitFor();
    await assertRegion("Charts");

    await shell.locator(".sidebar").getByRole("link", { name: "Reports", exact: true }).click();
    await page.getByRole("heading", { level: 1, name: "Reports", exact: true }).waitFor();
    await assertRegion("Reports");

    await page.getByRole("link", { name: "September 2026", exact: true }).click();
    await page.getByRole("heading", { level: 1, name: "Tabi & Smoke, September 2026", exact: true }).waitFor();
    await assertRegion("Monthly report");

    await shell.locator(".sidebar").getByRole("link", { name: "Products", exact: true }).click();
    await page.getByRole("heading", { level: 1, name: "Products", exact: true }).waitFor();
    await assertRegion("Products");

    await page.getByRole("button", { name: "Create product", exact: true }).click();
    await page.getByRole("heading", { level: 1, name: "New product", exact: true }).waitFor();
    await assertRegion("Products");

    await shell.getByRole("button", { name: "Account", exact: true }).click();
    await page.getByRole("button", { name: "Sign out", exact: true }).click();
    await page.locator(".layout-login").waitFor();
    await assertRegion("Login");
  } finally { await page.close(); }
});

test("Settings opens inside the examples dialog from the app sidebar", async () => {
  const page = await open(1440, "default", "light");
  try {
    await page.goto(`${url}#example/dashboard`);
    const dialog = page.locator(".layout-dialog");
    const frame = page.frameLocator(".layout-dialog iframe");
    await frame.getByRole("heading", { level: 1, name: "Overview", exact: true }).waitFor();
    await frame.locator(".app-shell .sidebar").getByRole("link", { name: "Settings", exact: true }).click();
    await page.waitForFunction(() => window.location.hash === "#example/settings");
    await frame.getByRole("heading", { level: 1, name: "Settings", exact: true }).waitFor();
    await page.waitForTimeout(200);
    assert(await dialog.isVisible(), "The dialog stays open on Settings");
    assert.equal(await page.evaluate(() => window.location.hash), "#example/settings");
    assert(await frame.getByRole("heading", { level: 1, name: "Settings", exact: true }).isVisible(), "The preview shows Settings, not the Layouts index");
  } finally { await page.close(); }
});

test("Shop settings reach Overview, Charts, the monthly report and new products", async () => {
  const page = await open(1440, "default", "light");
  const shell = page.locator(".app-shell[data-shell-layout]");
  const go = async (hash, heading) => {
    await page.evaluate(hash => { window.location.hash = hash; }, hash);
    await page.getByRole("heading", { level: 1, name: heading, exact: true }).waitFor();
  };
  const row = title => page.locator('[data-slot="settings-row"]', { has: page.getByText(title, { exact: true }) });
  try {
    await page.goto(`${url}?frame#example/dashboard`);
    await page.getByText("Above the 95% target", { exact: true }).waitFor();
    await go("example/charts", "Charts");
    const systems = page.locator(".shop-systems");
    await systems.getByText("best-gear.ninja", { exact: true }).waitFor();
    await page.getByText("1 degraded: shop-cache (redis:7)", { exact: true }).waitFor();
    const onTime = page.getByRole("meter", { name: "Orders shipped on time", exact: true });
    assert.equal(await onTime.getAttribute("aria-valuetext"), "96%", "The default target keeps the plain Charts reading");
    await go("example/report", "Tabi & Smoke, September 2026");

    await go("example/settings", "Settings");
    await row("On-time shipping target").getByRole("radio", { name: "98%", exact: true }).click({ force: true });
    await row("Working days window").getByRole("combobox").click();
    await page.getByRole("option", { name: "3 working days", exact: true }).click();
    await row("Report cutoff timezone").getByRole("combobox").click();
    await page.getByRole("option", { name: "Asia/Tokyo", exact: true }).click();
    const domain = row("Storefront domain");
    await domain.getByRole("textbox").fill("http://tabi.example.com");
    await domain.getByRole("button", { name: "Save", exact: true }).click();
    await domain.getByText("Changed", { exact: true }).waitFor();
    await row("Degraded service alerts").getByRole("switch").click();
    const reorder = row("Default reorder threshold");
    await reorder.getByRole("textbox").fill("0");
    await reorder.getByRole("button", { name: "Save", exact: true }).click();
    await reorder.getByText("Changed", { exact: true }).waitFor();
    assert.equal(await reorder.getByRole("textbox").inputValue(), "0", "A zero threshold is kept");

    await shell.locator(".sidebar").getByRole("link", { name: "Overview", exact: true }).click();
    await page.getByText("Below the 98% target", { exact: true }).waitFor();
    await go("example/charts", "Charts");
    await systems.getByText("tabi.example.com", { exact: true }).waitFor();
    await systems.getByText("http://", { exact: true }).waitFor();
    await page.getByText("96% · below 98% target", { exact: true }).waitFor();
    assert.equal(await onTime.getAttribute("aria-valuetext"), "96% · below 98% target", "Charts compares shipping against the Settings target");
    assert.equal(await page.getByText("1 degraded: shop-cache (redis:7)", { exact: true }).count(), 0, "Alerts off hides the degraded notice");
    assert.equal(await systems.locator('[data-status="failed"]').count(), 0, "Alerts off clears the failed status");
    await go("example/report", "Tabi & Smoke, September 2026");
    await page.getByText(/prepared on .* · tabi\.example\.com$/).waitFor();
    await page.getByText("The target is 98%", { exact: true }).waitFor();
    await page.getByText(/98% target/).first().waitFor();
    const method = await page.locator(".report details p", { hasText: "midnight" }).textContent();
    assert.match(method.replace(/\s+/g, " "), /midnight Asia\/Tokyo each day\. An order counts as on time when it ships within three working days\./);

    await shell.locator(".sidebar").getByRole("link", { name: "Products", exact: true }).click();
    await page.getByRole("button", { name: "Create product", exact: true }).click();
    await page.getByRole("heading", { level: 1, name: "New product", exact: true }).waitFor();
    await page.getByLabel("Name", { exact: true }).fill("Smoke pellets, dozen");
    await page.getByLabel("SKU", { exact: true }).fill("SMK-0012");
    await page.getByLabel("Price (USD)", { exact: true }).fill("12.00");
    await page.getByRole("button", { name: "Create product", exact: true }).click();
    await page.getByRole("heading", { level: 1, name: "Smoke pellets, dozen", exact: true }).waitFor();
    await page.getByText("0 units · reorder at 0", { exact: true }).waitFor();
  } finally { await page.close(); }
});
