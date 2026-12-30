import { openGenerator, tab } from "./settings-tabs.mjs";

const demoRoutes = {
  alert: "alert", applicationShell: "app-shell", diagram: "diagram", inlineFields: "form-field", paneGrid: "pane-grid",
  scopeSwitcher: "scope-switcher", table: "table", toast: "toast", siteSection: "site-section", siteHeader: "site-header", siteHeading: "site-heading",
};

export const encode = look => Buffer.from(JSON.stringify(look)).toString("base64url");

const isPlain = value => value !== null && typeof value === "object" && !Array.isArray(value);

export function difference(base, value) {
  const result = {};
  for (const key of new Set([...Object.keys(base), ...Object.keys(value)])) {
    if (!Object.hasOwn(value, key)) result[key] = null;
    else if (isPlain(base[key]) && isPlain(value[key])) {
      const nested = difference(base[key], value[key]);
      if (Object.keys(nested).length) result[key] = nested;
    } else if (JSON.stringify(base[key]) !== JSON.stringify(value[key])) result[key] = value[key];
  }
  return result;
}

const readLook = page => page.evaluate(() => {
  const parse = text => { try { return JSON.parse(text); } catch { return text; } };
  return {
    search: location.search,
    hash: location.hash,
    settings: { ...window.kisoAppearance.read() },
    attributes: { ...document.documentElement.dataset },
    storage: Object.fromEntries(Object.keys(localStorage).sort().map(key => [key, parse(localStorage.getItem(key))])),
    toasts: window.galleryTestToasts,
  };
});

export function recordToasts() {
  window.galleryTestToasts = [];
  const seen = new WeakSet();
  new MutationObserver(records => {
    for (const node of records.flatMap(record => [...record.addedNodes])) {
      if (!(node instanceof Element)) continue;
      const toasts = node.matches("[data-slot='toast']") ? [node] : [...node.querySelectorAll("[data-slot='toast']")];
      for (const toast of toasts) {
        if (seen.has(toast)) continue;
        seen.add(toast);
        window.galleryTestToasts.push([...toast.querySelectorAll("[data-slot='toast-title'], [data-slot='toast-description']")].map(part => part.textContent));
      }
    }
  }).observe(document, { childList: true, subtree: true });
}
export const toasted = page => page.waitForFunction(() => window.galleryTestToasts.length > 0);

async function readExports(page) {
  const panel = await openGenerator(page);
  const status = panel.locator(".gen-project-bar");
  const project = await status.count() ? (await status.innerText()).split("\n").filter(Boolean) : null;
  await tab(panel, "Code");
  const code = async name => {
    const block = panel.locator(`.${name} [data-slot='code-block'] code`);
    return await block.count() ? (await block.innerText()).trim().split("\n") : null;
  };
  return {
    project,
    html: await code("gen-export"),
    json: await code("gen-export-json"),
    rust: await code("gen-export-rust"),
    warnings: await panel.locator(".gen-warnings li").allInnerTexts(),
  };
}

async function readControls(page, id) {
  await page.evaluate(hash => { location.hash = hash; }, `#components/${id}`);
  const preview = page.locator(`.catalog-detail [id="${id}"] > .catalog-preview`);
  await preview.waitFor();
  const section = preview.locator(".demo-control-bar");
  await section.locator("select, fieldset").first().waitFor();
  return section.evaluateAll(sections => Object.fromEntries(sections.flatMap(section => [
    ...[...section.querySelectorAll("select")].map(select => [
      select.getAttribute("aria-label") ?? [...select.labels].map(label => label.firstChild.textContent.trim()).join(" "), select.value,
    ]),
    ...[...section.querySelectorAll("fieldset")].map(group => [
      group.querySelector("legend")?.textContent.trim() ?? group.getAttribute("aria-label"), group.querySelector("input:checked")?.value ?? null,
    ]),
  ])));
}

async function importProject(page, input) {
  const panel = await openGenerator(page);
  await panel.getByRole("button", { name: "Import", exact: true }).click();
  const dialog = page.getByRole("dialog", { name: "Import project config" });
  await dialog.waitFor();
  await dialog.getByRole("textbox").fill(input);
  await dialog.getByRole("button", { name: "Import", exact: true }).click();
  const invalid = dialog.locator('[data-slot="validation-message"]');
  await Promise.race([invalid.waitFor(), dialog.waitFor({ state: "detached" })]);
  if (!await invalid.count()) {
    await toasted(page);
    return null;
  }
  const message = (await invalid.innerText()).trim();
  await page.keyboard.press("Escape");
  await dialog.waitFor({ state: "detached" });
  return message;
}

async function pasteCode(page, code) {
  await page.evaluate(code => Object.defineProperty(navigator, "clipboard", { value: { readText: async () => code } }), code);
  const panel = await openGenerator(page);
  await panel.getByRole("button", { name: "Share", exact: true }).click();
  await page.getByRole("menuitem", { name: "Paste settings", exact: true }).click();
  await toasted(page);
}

export async function observe(browser, url, { look, code, saved = {}, hash = "#theme", demos, exports, input, pasted }) {
  const context = await browser.newContext({ viewport: { width: 1280, height: 900 }, colorScheme: "light", reducedMotion: "reduce" });
  const page = await context.newPage();
  page.setDefaultTimeout(15_000);
  try {
    await page.addInitScript(recordToasts);
    await page.route("https://fonts.googleapis.com/**", route => route.abort());
    if (Object.keys(saved).length) {
      await page.goto(`${url}favicon.svg`);
      await page.evaluate(entries => {
        for (const [key, value] of entries) localStorage.setItem(key, typeof value === "string" ? value : JSON.stringify(value));
      }, Object.entries(saved));
    }
    const shared = look === undefined ? code : encode(look);
    await page.goto(`${url}?keep=1${shared === undefined ? "" : `&appearance=${shared}`}${hash}`);
    await page.locator(".component-gallery").waitFor();
    if (shared !== undefined) await toasted(page);
    const rejected = input === undefined ? undefined : await importProject(page, input);
    if (pasted !== undefined) await pasteCode(page, pasted);
    const seen = await readLook(page);
    const stored = seen.storage["kiso-gallery-appearance"];
    if (isPlain(stored)) seen.storage["kiso-gallery-appearance"] = { overSettings: difference(seen.settings, stored) };
    if (rejected) seen.rejected = rejected;
    if (exports) seen.exports = await readExports(page);
    if (demos) {
      seen.demos = {};
      for (const scope of demos) seen.demos[scope] = await readControls(page, demoRoutes[scope]);
    }
    return seen;
  } finally {
    await context.close();
  }
}
