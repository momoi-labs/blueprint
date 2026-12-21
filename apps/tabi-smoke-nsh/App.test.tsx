import { describe, expect, open, test } from "nsh/test";

describe("Tabi & Smoke NSH back-office demo", () => {
  test("renders Overview dashboard with KPI stats, charts, and restock attention table", async () => {
    const app = await open("App.tsx", { width: 1280, height: 820, platform: "web" });
    await app.waitFor("text:Tabi & Smoke");
    expect(app.shows("Overview")).toBe(true);
    expect(app.shows("$18,420")).toBe(true);
    expect(app.shows("Orders per day")).toBe(true);
    expect(app.shows("Smoke bomb, grey")).toBe(true);
    expect(app.shows("Shop open")).toBe(true);

    await app.press("role:button[Refresh]");
    await app.waitFor("text:Metrics refreshed");
  });

  test("fits mobile 390x844 cleanly with no text overflow and responsive table", async () => {
    const app = await open("App.tsx", { width: 390, height: 844, platform: "web" });
    await app.waitFor("text:Sales and orders this month, and the products to restock.");
    const shellWidth = app.layout("label:Tabi & Smoke back office")?.width ?? 390;
    const subtitleLayout = app.layout("text:Sales and orders this month, and the products to restock.");
    expect(subtitleLayout !== null && subtitleLayout.width >= 200 && subtitleLayout.x + subtitleLayout.width <= shellWidth).toBe(true);

    const productsNav = app.shows("role:tab[Products]") ? "role:tab[Products]" : "role:button[Products]";
    await app.press(productsNav);
    await app.waitFor("text:Shuriken, four point");
    expect(app.shows("7 of 7 products")).toBe(true);

    await app.press("role:link[Kunai, classic]");
    await app.waitFor("text:KUN-0101");
    const noteLayout = app.layout("text:Digs, pries and opens tins. The pocket knife of the trade.");
    expect(noteLayout !== null && noteLayout.x + noteLayout.width <= shellWidth).toBe(true);
  });

  test("navigates Products list, search, detail tabs, edit, and create flows", async () => {
    const app = await open("App.tsx", { width: 1280, height: 820, platform: "web" });
    await app.waitFor("text:Tabi & Smoke");

    await app.press("role:button[Products]");
    await app.waitFor("text:Shuriken, four point");
    expect(app.shows("7 of 7 products")).toBe(true);

    await app.type("label:Search products", "Tabi");
    await app.waitFor("text:1 of 7 products");
    expect(app.shows("Tabi boots, split toe")).toBe(true);

    await app.press("role:link[Tabi boots, split toe]");
    await app.waitFor("text:TAB-0042");

    await app.press("role:tab[Stock]");
    await app.waitFor("text:Delivery from the supplier");

    await app.press("role:tab[Orders]");
    await app.waitFor("text:Rin Quietstep");

    await app.press("role:button[Edit product]");
    await app.waitFor("text:Edit Tabi boots, split toe");
    await app.clear("label:Stock");
    await app.type("label:Stock", "45");
    await app.waitFor("text:Unsaved changes. Save them before you leave.");
    await app.press("role:button[Save]");
    await app.waitFor("text:Product saved");

    await app.press("role:button[Products]");
    await app.waitFor("text:Create product");
    await app.press("role:button[Create product]");
    await app.waitFor("text:New product");

    await app.press("role:button[Create product]");
    await app.waitFor("text:Enter a product name.");

    await app.type("label:Name", "Kusarigama, practice");
    await app.type("label:SKU", "KUS-0901");
    await app.type("label:Price (USD)", "75.00");
    await app.press("role:button[Create product]");
    await app.waitFor("text:Product created");
    expect(app.shows("KUS-0901")).toBe(true);
  });

  test("renders Charts, Shop systems diagram, Reports, and Monthly report", async () => {
    const app = await open("App.tsx", { width: 1280, height: 820, platform: "web" });
    await app.waitFor("text:Tabi & Smoke");

    await app.press("role:button[Charts]");
    await app.waitFor("text:Stock by category");
    expect(app.shows("best-gear.ninja")).toBe(true);
    expect(app.shows("shop-cache")).toBe(true);

    await app.press("role:button[Reports]");
    await app.waitFor("text:September 2026");
    await app.press("role:link[September 2026]");
    await app.waitFor("text:Tabi & Smoke, September 2026");
    expect(app.shows("Products by units sold")).toBe(true);

    await app.press("role:button[Method]");
    await app.waitFor("text:Counts come from the order system at midnight UTC each day. An order counts as on time when it ships within two working days.");

    await app.press("role:button[Print report]");
    await app.waitFor("text:Report ready to print");
  });

  test("signs out to Login screen and signs back into Overview", async () => {
    const app = await open("App.tsx", { width: 1280, height: 820, platform: "web" });
    await app.waitFor("text:Tabi & Smoke");

    await app.press("role:button[Account]");
    await app.waitFor("text:Aki Morino");
    await app.press("role:button[Sign out]");
    await app.waitFor("text:Sign in to the back office");

    await app.press("role:button[Sign in]");
    await app.waitFor("text:Sales and orders this month, and the products to restock.");
  });
});
