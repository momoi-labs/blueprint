import assert from "node:assert/strict";
import { before, after, test } from "node:test";
import { fileURLToPath } from "node:url";
import { preview } from "vite";
import { chromium } from "playwright";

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

for (const width of [390, 1440]) for (const theme of ["light", "dark"]) {
  test(`landing example is the Tabi & Smoke storefront at ${width}px, ${theme}`, async () => {
    const page = await browser.newPage({ viewport: { width, height: 900 }, colorScheme: theme });
    try {
      await page.addInitScript(theme => localStorage.setItem("kiso-gallery-appearance", JSON.stringify({ theme })), theme);
      await page.goto(`${url}?phone-frame#example/landing`);
      await page.locator(".intro-contrast").waitFor();
      assert.equal(await page.locator(".intro-contrast").evaluate(el => getComputedStyle(el).colorScheme), theme === "light" ? "dark" : "light");
      assert(await page.locator(".intro-cta").isVisible());
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
      assert.equal(await page.locator(".intro-page h1").count(), 1);
      assert(await page.locator(".studio-hero h1").innerText().then(text => text.includes("Tools for a quiet job.")));
      assert.equal(await page.locator(".hero-panel").count(), 0, "The Kiso introduction stays on the gallery home");
      assert.equal(await page.locator('table[aria-label="Products on the shelf this week"]').count(), 1);
      assert.equal(await page.locator(".studio-showcase-grid > section").count(), 3);
      const routes = await page.locator(".intro-page a").evaluateAll(links => [...new Set(links.map(link => link.getAttribute("href")))]);
      assert.deepEqual(routes, ["#example/login"]);
      await page.getByRole("link", { name: "Sign in", exact: true }).click();
      await page.locator(".layout-login").waitFor();
    } finally { await page.close(); }
  });
}

test("landing catalog exposes source and only web devices", async () => {
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
  try {
    await page.goto(`${url}#example`);
    const row = page.locator(".layout-row").filter({ has: page.getByRole("heading", { name: "Landing page", exact: true }) });
    await row.getByRole("link", { name: "Open", exact: true }).click();
    const dialog = page.getByRole("dialog");
    await dialog.getByRole("tab", { name: "Code", exact: true }).click();
    assert(await dialog.getByRole("radio", { name: "storefront.tsx", exact: true }).isVisible());
    assert(await dialog.getByRole("radio", { name: "landing.css", exact: true }).isVisible());
    await dialog.getByRole("tab", { name: "Preview", exact: true }).click();
    assert.equal(await dialog.getByRole("radio", { name: "TUI", exact: true }).count(), 0);
    assert(await dialog.locator("iframe").isVisible());
  } finally { await page.close(); }
});

test("the storefront follows Full and Contained without a second width limit", async () => {
  const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
  try {
    const widths = {};
    for (const pageWidth of ["full", "contained"]) {
      await page.goto(`${url}?phone-frame#example/landing`);
      await page.evaluate(pageWidth => localStorage.setItem("kiso-gallery-appearance", JSON.stringify({ pageWidth, pageAlign: "center", appShell: "default" })), pageWidth);
      await page.reload();
      await page.locator(".studio-landing").waitFor();
      const geometry = await page.locator(".studio-landing").evaluate(root => ({
        width: root.getBoundingClientRect().width,
        contentWidth: (() => { const el = root.querySelector(".studio-wrap"), style = getComputedStyle(el); return el.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight); })(),
        wraps: [...root.querySelectorAll(".studio-wrap")].map(el => el.getBoundingClientRect().width),
        bands: [...root.querySelectorAll(".intro-contrast, .intro-cta")].map(el => el.getBoundingClientRect().width),
        radius: getComputedStyle(root).borderRadius,
      }));
      for (const width of [...geometry.wraps, ...geometry.bands]) assert(Math.abs(width - geometry.width) <= 1, `${pageWidth}: section fills the landing`);
      assert.equal(geometry.radius, "0px", "The landing is a page, not a nested card");
      assert.equal(geometry.width, 1920, "Both modes keep backgrounds edge to edge");
      widths[pageWidth] = geometry.contentWidth;
    }
    assert(widths.full > widths.contained + 200, JSON.stringify(widths));
    assert(widths.full > 1280, "Full does not retain the prototype's content cap");
  } finally { await page.close(); }
});

for (const headerVariant of ["default", "floating", "plain"]) test(`Home keeps the ${headerVariant} header of the other pages`, async () => {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  try {
    await page.addInitScript(headerVariant => localStorage.setItem("kiso-gallery-appearance", JSON.stringify({ pageWidth: "full", appShell: "default", headerVariant })), headerVariant);
    const header = async route => {
      await page.goto(`${url}#${route}`);
      await page.locator(route === "intro" ? ".home-window" : ".catalog-heading").first().waitFor();
      return page.locator(".catalog-header").evaluate(el => {
        const { left, right, top, bottom } = el.getBoundingClientRect(), style = getComputedStyle(el);
        const brand = [...document.querySelectorAll(".component-gallery .kiso-brand")].map(el => el.getBoundingClientRect()).find(box => box.width);
        return { left, right, top, bottom, background: style.backgroundColor, radius: style.borderRadius, shadow: style.boxShadow, brand: [brand.x, brand.y].map(Math.round) };
      });
    };
    const home = await header("intro");
    assert.equal(await page.locator(".component-gallery > .catalog-sidebar").count(), 0, "Home has no component list");
    assert.deepEqual(home, await header("components"));
  } finally { await page.close(); }
});

for (const panelFill of ["glass", "translucent"]) test(`Inset Home reveals the canvas with ${panelFill} panels`, async () => {
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 }, colorScheme: "dark" });
  try {
    await page.addInitScript(panelFill => localStorage.setItem("kiso-gallery-appearance", JSON.stringify({
      theme: "dark", accent: "snes", appShell: "inset", appShellOuter: "full", pageWidth: "full", pageAlign: "center",
      headerVariant: "floating", panelFill, backgroundStyle: "glow", backgroundPlacement: "both",
      outerBorderStyle: "none", outerCornerStyle: "square", outerCornerMarks: "none", outerShadowStyle: "none",
    })), panelFill);
    await page.goto(`${url}#intro`);
    await page.locator(".home-window").waitFor();
    const surfaces = await page.evaluate(() => [
      document.querySelector('.component-gallery > [data-slot="app-shell-main"]'),
      document.querySelector(".home-page"),
    ].map(el => ({ background: getComputedStyle(el).backgroundColor, x: el.getBoundingClientRect().x, y: el.getBoundingClientRect().y })));
    for (const surface of surfaces) assert.equal(surface.background, "rgba(0, 0, 0, 0)", JSON.stringify(surfaces));
    assert(await page.locator(".home-window > .card").evaluate(el => [getComputedStyle(el), getComputedStyle(el, "::before")].some(({ backgroundColor, backgroundImage }) => backgroundColor !== "rgba(0, 0, 0, 0)" || backgroundImage !== "none")), "The store window keeps its own surface");
  } finally { await page.close(); }
});

for (const panelFill of ["solid", "glass"]) test(`Home preserves canvas choices with ${panelFill} cards`, async () => {
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
  try {
    await page.goto(url);
    for (const backgroundStyle of ["rings", "grid", "glow", "momoi"]) {
      await page.evaluate(settings => window.kisoAppearance.save({ ...window.kisoAppearance.read(), ...settings }), { panelFill, backgroundStyle, backgroundPlacement: "both", appShell: "inset", pageWidth: "full" });
      await page.reload();
      await page.locator(".home-window").waitFor();
      const paint = await page.evaluate(() => {
        const shell = document.querySelector(".component-gallery");
        return { canvas: getComputedStyle(shell, "::before").backgroundImage, mask: getComputedStyle(shell, "::before").maskImage, surfaces: [shell.querySelector('main'), shell.querySelector('.home-page')].map(el => getComputedStyle(el).backgroundColor) };
      });
      assert(paint.canvas !== "none" || paint.mask !== "none", `${backgroundStyle}: canvas paints`);
      assert(paint.surfaces.every(color => color === "rgba(0, 0, 0, 0)"), `${backgroundStyle}/${panelFill}: ${JSON.stringify(paint)}`);
    }
  } finally { await page.close(); }
});

for (const width of [390, 1440]) for (const theme of ["light", "dark"]) test(`Home fits ${width}px in ${theme} with one heading`, async () => {
  const page = await browser.newPage({ viewport: { width, height: 900 }, colorScheme: theme });
  try {
    await page.addInitScript(theme => localStorage.setItem("kiso-gallery-appearance", JSON.stringify({ theme })), theme);
    await page.goto(`${url}#intro`);
    await page.locator(".home-window").waitFor();
    assert.equal(await page.locator("html").getAttribute("data-theme"), theme);
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
    assert.equal(await page.locator("h1:visible").count(), 1);
  } finally { await page.close(); }
});

const homeWithBands = async (landingBands, look, width = 1440) => {
  const page = await browser.newPage({ viewport: { width, height: 900 } });
  try {
    await page.addInitScript(look => localStorage.setItem("kiso-gallery-appearance", JSON.stringify(look)), { ...look, landingBands });
    await page.goto(`${url}#intro`);
    await page.locator(".home-window").waitFor();
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${landingBands} fits ${width}px`);
    return await page.evaluate(() => {
      const main = document.querySelector('.component-gallery > [data-slot="app-shell-main"]');
      const style = getComputedStyle(main), box = main.getBoundingClientRect();
      const edges = selector => { const { left, right } = document.querySelector(selector).getBoundingClientRect(); return { left, right }; };
      return {
        band: edges(".catalog-intro"), page: edges(".home-page"),
        frame: { left: box.left + parseFloat(style.borderLeftWidth), right: box.right - parseFloat(style.borderRightWidth) },
      };
    });
  } finally { await page.close(); }
};

for (const width of [1024, 1440, 1920]) test(`landing bands move Home past a framed shell at ${width}px`, async () => {
  const look = { appShell: "inset", appShellOuter: "auto", outerBorderStyle: "brush", shadowStyle: "soft" };
  const inside = await homeWithBands("inside", look, width);
  const full = await homeWithBands("full", look, width);
  assert(inside.band.left >= inside.frame.left && inside.band.right <= inside.frame.right, `Inside stays in the frame: ${JSON.stringify(inside)}`);
  assert(full.band.left < full.frame.left && full.band.right > full.frame.right, `Full crosses the frame: ${JSON.stringify(full)}`);
  assert(full.page.left <= inside.page.left - 8 && full.page.right >= inside.page.right + 8, `Full widens the content: ${JSON.stringify({ inside, full })}`);
});

for (const width of [390, 1440]) test(`landing bands leave the default shell alone at ${width}px`, async () => {
  const look = { appShell: "default" };
  assert.deepEqual(await homeWithBands("full", look, width), await homeWithBands("inside", look, width));
});
