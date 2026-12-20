import { describe, expect, open, test } from "nsh/test";

function findNode(root: any, predicate: (node: any) => boolean): any {
  if (!root) return null;
  if (predicate(root)) return root;
  for (const child of root.children ?? []) {
    const hit = findNode(child, predicate);
    if (hit) return hit;
  }
  return null;
}

describe("@momoi-labs/kiso-nsh full parity contract", () => {
  test("boots bundled Kiso fonts and toggles Switch, Checkbox, and Toast", async () => {
    const app = await open("App.tsx", { width: 1280, height: 800, platform: "web" });
    await app.waitFor("text:Kiso NSH Controls");
    expect(app.shows("PostgreSQL 19 · Local")).toBe(true);
    // Bundled Inter font registered before mount
    expect(app.texts().some((t) => t.includes("Fonts: Inter"))).toBe(true);

    const swBefore = findNode(app.accessibility(), (n) => n.role === "switch" && n.name === "Follow instructor");
    expect(swBefore?.checked).toBe("true");
    await app.press("role:switch[Follow instructor]");
    const swAfter = findNode(app.accessibility(), (n) => n.role === "switch" && n.name === "Follow instructor");
    expect(swAfter?.checked).toBe("false");

    await app.press("role:checkbox[Confirm deployment]");
    const cbAfter = findNode(app.accessibility(), (n) => n.role === "checkbox" && n.name === "Confirm deployment");
    expect(cbAfter?.checked).toBe("true");

    await app.press("role:button[Notify]");
    await app.waitFor("text:Saved settings");
  });

  test("switches accents, OKLCH tinted neutral, corners, manga borders, and dark mode live", async () => {
    const app = await open("App.tsx", { width: 1280, height: 800, platform: "web" });
    await app.waitFor("text:Kiso NSH Controls");
    await app.press("role:radio[cobalt]");
    await app.press("role:radio[Tinted]");
    await app.press("role:radio[Bracket]");
    await app.press("role:radio[Manga]");
    await app.press("role:radio[Dark]");

    expect(findNode(app.accessibility(), (n) => n.role === "radio" && n.name === "cobalt")?.checked).toBe("true");
    expect(findNode(app.accessibility(), (n) => n.role === "radio" && n.name === "Tinted")?.checked).toBe("true");
    expect(findNode(app.accessibility(), (n) => n.role === "radio" && n.name === "Bracket")?.checked).toBe("true");
    expect(findNode(app.accessibility(), (n) => n.role === "radio" && n.name === "Dark")?.checked).toBe("true");
  });

  test("renders Data, Charts, Diagram, Sparklines, DashboardGrid, and EmptyState", async () => {
    const app = await open("App.tsx", { width: 1280, height: 800, platform: "web" });
    await app.waitFor("text:Kiso NSH Controls");
    await app.press("role:button[Data & Charts]");
    await app.waitFor("text:Data, Charts & Diagrams");
    expect(app.shows("Query Throughput")).toBe(true);
    expect(app.shows("NSH Client")).toBe(true);
    expect(app.shows("Functions in PostgreSQL")).toBe(true);
    await app.press("role:button[Toggle Reads series]");
    await app.press("role:button[Toggle Reads series]");

    await app.press("role:tab[Metrics]");
    await app.waitFor("text:Storage & Compute");
    expect(app.shows("Storage quota")).toBe(true);

    await app.press("role:tab[Empty]");
    await app.waitFor("text:No snapshots yet");
  });

  test("renders CodeEditor, MarkdownEditor, TestRunner, OutputPanel, and floating DockWorkspace", async () => {
    const app = await open("App.tsx", { width: 1280, height: 800, platform: "linux" });
    await app.waitFor("text:Kiso NSH Controls");
    await app.press("role:button[Code & Lab]");
    await app.waitFor("text:Code, Markdown & Lab");
    expect(app.shows("pgTAP Assertions")).toBe(true);
    expect(app.shows("DIAGNOSTICS")).toBe(true);

    await app.press("role:button[Float SQL Lab]");
    expect(Boolean(findNode(app.accessibility(), (n) => n.name === "Floating SQL Lab"))).toBe(true);
  });

  test("renders Pages, Settings, PresenterView, Loud Alerts, Dialog, and phone layout", async () => {
    const app = await open("App.tsx", { width: 1280, height: 800, platform: "web" });
    await app.waitFor("text:Kiso NSH Controls");

    await app.press("role:button[Pages & Deck]");
    await app.waitFor("text:Pages, Settings & Presentation");
    expect(app.shows("Kiso on Native Shell")).toBe(true);
    await app.press("role:button[Next slide]");
    await app.waitFor("text:Zero raw colors");

    await app.press("role:button[Overlays]");
    await app.waitFor("text:Scheduled maintenance");
    await app.press("role:button[Open Dialog]");
    await app.waitFor("text:Confirm release");
    await app.press("role:button[Confirm]");
    await app.waitFor("text:Release confirmed");

    const phoneApp = await open("App.tsx", { width: 390, height: 844, platform: "web" });
    await phoneApp.waitFor("text:Kiso NSH Controls");
    await phoneApp.press("role:tab[Pages & Deck]");
    await phoneApp.waitFor("text:Pages, Settings & Presentation");
  });
});
