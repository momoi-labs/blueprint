import { signal } from "nsh";
import { describe, expect, open, test } from "nsh/test";
import {
  composeKisoTheme,
  createAudioPreviewController,
  createToastController,
  isLogAtBottom,
  isPlayPreviewKey,
  rangeKeyValue,
  setKisoRegisteredFonts,
  stepRangeValue,
  validateDroppedFiles,
  type AudioPreviewPlayer,
} from "@momoi-labs/kiso-nsh";

function findNode(root: any, predicate: (node: any) => boolean): any {
  if (!root) return null;
  if (predicate(root)) return root;
  for (const child of root.children ?? []) {
    const hit = findNode(child, predicate);
    if (hit) return hit;
  }
  return null;
}

const HEADLESS_SCREENSHOT = "a screenshot needs a real platform, which draws the app: run the test with `--target`";

async function realTarget(app: { screenshot(): Promise<unknown> }): Promise<boolean> {
  return app.screenshot().then(
    () => true,
    (error) => {
      if (error instanceof Error && error.message === HEADLESS_SCREENSHOT) return false;
      throw error;
    },
  );
}

async function pressTrack(app: any, track: string, thumb: string, ratio: number, inset: number) {
  const b = app.layout(track)!;
  const t = app.layout(thumb)!;
  const x = b.x + inset + ratio * (b.width - 2 * inset);
  await app.press(thumb, { position: { x: x - (t.x - t.width / 2), y: t.height / 2 } });
  return Math.round(ratio * 100);
}

function contrast(a: string, b: string): number {
  const lum = (hex: string) => {
    const [r, g, bl] = [1, 3, 5].map((i) => {
      const c = parseInt(hex.slice(i, i + 2), 16) / 255;
      return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * bl;
  };
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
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
    await app.press("role:radio[Dark theme]");
    expect(findNode(app.accessibility(), (n) => n.role === "radio" && n.name === "Dark theme")?.checked).toBe("true");

    await app.press("role:button[Cobalt]");
    expect(findNode(app.accessibility(), (n) => n.role === "button" && n.name === "Cobalt")?.selected).toBe(true);

    // Open Look drawer and verify presets, Frame tab, and Canvas tab all toggle live
    await app.press("role:button[Look: Custom]");
    await app.waitFor("text:PRESETS");
    await app.press("role:button[Preset: Keiko (Pine)]");
    expect(findNode(app.accessibility(), (n) => n.role === "button" && n.name === "Preset: Keiko (Pine)")?.selected).toBe(true);
    await app.press("role:button[Preset: Aresta]");
    expect(findNode(app.accessibility(), (n) => n.role === "button" && n.name === "Preset: Aresta")?.selected).toBe(true);
    expect(findNode(app.accessibility(), (n) => n.role === "button" && n.name === "Neutral: Aresta")?.selected).toBe(true);
    await app.press("role:button[Neutral: Tinted]");
    expect(findNode(app.accessibility(), (n) => n.role === "button" && n.name === "Neutral: Tinted")?.selected).toBe(true);

    await app.press("role:tab[Frame]");
    await app.press("role:button[Corner type: Pixel classic]");
    expect(findNode(app.accessibility(), (n) => n.role === "button" && n.name === "Corner type: Pixel classic")?.selected).toBe(true);
    await app.press("role:button[Corner marks: Outer brackets]");
    expect(findNode(app.accessibility(), (n) => n.role === "button" && n.name === "Corner marks: Outer brackets")?.selected).toBe(true);
    await app.press("role:button[Border style: Manga panel]");
    expect(findNode(app.accessibility(), (n) => n.role === "button" && n.name === "Border style: Manga panel")?.selected).toBe(true);

    await app.press("role:tab[Canvas]");
    await app.press("role:button[Canvas background: Fine grid]");
    expect(findNode(app.accessibility(), (n) => n.role === "button" && n.name === "Canvas background: Fine grid")?.selected).toBe(true);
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

  test("resets toast controller pause state after clear and last dismiss", async () => {
    const controller = createToastController(500);
    controller.show({ title: "First", durationMs: 200 });
    controller.setPaused(true);
    controller.clear();

    controller.show({ title: "After clear", durationMs: 20 });
    await new Promise((resolve) => setTimeout(resolve, 80));
    expect(controller.items().length).toBe(0);

    const id = controller.show({ title: "Second", durationMs: 200 });
    controller.setPaused(true);
    controller.dismiss(id);

    controller.show({ title: "After last dismiss", durationMs: 20 });
    await new Promise((resolve) => setTimeout(resolve, 80));
    expect(controller.items().length).toBe(0);
  });

  test("preserves registered font families across accent and typeface changes", () => {
    setKisoRegisteredFonts({ sans: "Inter", heading: "Inter", mono: "Kiso Mono" });
    const pine = composeKisoTheme({ accent: "pine", neutral: "tinted" });
    expect(pine.cssVars.theme["font-sans"]).toBe("Inter");
    expect(pine.cssVars.theme["font-mono"]).toBe("Kiso Mono");

    const dmSans = composeKisoTheme({ accent: "violet", typeface: "dm-sans" });
    expect(String(dmSans.cssVars.theme["font-sans"])).toContain("DM Sans");
    expect(dmSans.cssVars.theme["font-mono"]).toBe("Kiso Mono");
  });

  test("composes noren as cedar in light and steel-indigo in dark over snes", () => {
    const noren = composeKisoTheme({ accent: "noren", neutral: "snes" });
    expect(noren.cssVars.light.primary).toBe("#514436");
    expect(noren.cssVars.light["accent-surface"]).toBe("#e6e0d5");
    expect(noren.cssVars.light.background).toBe("#e8e5db");
    expect(noren.cssVars.dark.primary).toBe("#375a78");
    expect(noren.cssVars.dark["accent-surface"]).toBe("#27374a");
    expect(noren.cssVars.dark.background).toBe("#292824");
  });

  test("validates FileDropzone selections as a whole batch and LogView 8px follow threshold", () => {
    const png = { name: "cover.png", type: "image/png", size: 120, file: {} as File };
    const pdf = { name: "doc.pdf", type: "application/pdf", size: 240, file: {} as File };

    const multiReject = validateDroppedFiles([png, png], { accept: "image/*", multiple: false });
    expect(multiReject.accepted.length).toBe(0);
    expect(multiReject.rejected.length).toBe(2);
    expect(multiReject.rejected[0].reason).toBe("multiple");

    const typeReject = validateDroppedFiles([png, pdf], { accept: ".png,image/jpeg", multiple: true });
    expect(typeReject.accepted.length).toBe(0);
    expect(typeReject.rejected.length).toBe(1);
    expect(typeReject.rejected[0].reason).toBe("type");

    const valid = validateDroppedFiles([png], { accept: ["png"], multiple: false });
    expect(valid.accepted.length).toBe(1);
    expect(valid.rejected.length).toBe(0);

    expect(isLogAtBottom(292, 500, 200)).toBe(true);
    expect(isLogAtBottom(291, 500, 200)).toBe(false);
    expect(isPlayPreviewKey({ key: "Enter", ctrlKey: true })).toBe(true);
    expect(isPlayPreviewKey({ key: "Enter", shiftKey: true, ctrlKey: true })).toBe(false);
  });

  test("AudioPreview stops and disposes immediately when src changes during playback", () => {
    const events: string[] = [];
    const makePlayer = (src: string): AudioPreviewPlayer => ({
      on: () => () => undefined,
      play: () => {
        events.push(`play:${src}`);
        return Promise.resolve();
      },
      pause: () => {
        events.push(`pause:${src}`);
      },
      seek: () => undefined,
      dispose: () => {
        events.push(`dispose:${src}`);
      },
    });

    const src = signal("chime-a.wav");
    const states: boolean[] = [];
    const first = createAudioPreviewController(() => src(), {
      createPlayer: (s) => {
        events.push(`create:${s}`);
        return makePlayer(s);
      },
      onPlayStateChange: (playing) => states.push(playing),
    });

    // Lazy: nothing created until pressed.
    expect(events.length).toBe(0);

    first.toggle();
    expect(first.playing()).toBe(true);
    expect(events).toEqual(["create:chime-a.wav", "play:chime-a.wav"]);

    // Changing src while playing stops and disposes without another press.
    src.set("chime-b.wav");
    expect(first.playing()).toBe(false);
    expect(states).toEqual([true, false]);
    expect(events.includes("pause:chime-a.wav")).toBe(true);
    expect(events.includes("dispose:chime-a.wav")).toBe(true);

    // Single-active playback: starting a second preview pauses the first.
    const second = createAudioPreviewController(() => "chime-c.wav", {
      createPlayer: (s) => makePlayer(s),
    });
    first.toggle();
    expect(first.playing()).toBe(true);
    second.toggle();
    expect(first.playing()).toBe(false);
    expect(second.playing()).toBe(true);
    second.dispose();
    first.dispose();
  });
  test("steps through an off-grid max on the step grid", () => {
    const b = { min: 0, max: 10, step: 3 };
    for (const key of ["ArrowDown", "ArrowLeft", "PageDown"]) {
      const seen = [rangeKeyValue("End", 0, b) as number];
      while (seen[seen.length - 1] > 0) seen.push(rangeKeyValue(key, seen[seen.length - 1], b) as number);
      expect(seen).toEqual([10, 9, 6, 3, 0]);
    }
    for (const key of ["ArrowUp", "ArrowRight", "PageUp"]) {
      const seen = [0];
      while (seen[seen.length - 1] < 10) seen.push(rangeKeyValue(key, seen[seen.length - 1], b) as number);
      expect(seen).toEqual([0, 3, 6, 9, 10]);
    }
    expect(rangeKeyValue("ArrowDown", 10, b, "spinbutton")).toBe(9);
    expect(stepRangeValue(10, -3, b)).toBe(9);
    expect(stepRangeValue(9, 3, b)).toBe(10);
    const half = { min: 0.5, max: 5, step: 1 };
    expect(rangeKeyValue("End", 0.5, half)).toBe(5);
    expect(rangeKeyValue("ArrowDown", 5, half)).toBe(4.5);
    expect(rangeKeyValue("ArrowLeft", 4.5, half)).toBe(3.5);
    expect(rangeKeyValue("ArrowDown", 5, half, "spinbutton")).toBe(4.5);
    expect(stepRangeValue(5, -1, half)).toBe(4.5);
    expect(stepRangeValue(4.5, 1, half)).toBe(5);
  });

  test("Stepper buttons and keys walk the step grid from an off-grid max", async () => {
    const app = await open("RangeFixture.tsx", { width: 640, height: 480, platform: "web" });
    await app.waitFor("role:spinbutton[Down stepper]");
    const value = (name: string) => findNode(app.accessibility(), (n) => n.role === "spinbutton" && n.name === name)?.value;
    const down = [value("Down stepper")];
    for (let i = 0; i < 4; i++) {
      await app.press("down-decrement");
      down.push(value("Down stepper"));
    }
    expect(down).toEqual(["10", "9", "6", "3", "0"]);
    expect(app.enabled("down-decrement")).toBe(false);
    const up = [value("Up stepper")];
    for (let i = 0; i < 4; i++) {
      await app.press("up-increment");
      up.push(value("Up stepper"));
    }
    expect(up).toEqual(["0", "3", "6", "9", "10"]);
    expect(app.enabled("up-increment")).toBe(false);
    await app.press("down-increment");
    expect(value("Down stepper")).toBe("3");
    for (let i = 0; i < 4; i++) await app.keyboard.press("tab");
    if (await realTarget(app)) return;
    for (const key of ["arrowdown", "pagedown"]) {
      await app.keyboard.press("end");
      const seen = [value("Up stepper")];
      for (let i = 0; i < 4; i++) {
        await app.keyboard.press(key);
        seen.push(value("Up stepper"));
      }
      expect(seen).toEqual(["10", "9", "6", "3", "0"]);
    }
  });

  test("Slider keeps min and max at the thumb ends", async () => {
    const app = await open("RangeFixture.tsx", { width: 640, height: 640, platform: "web" });
    const slider = "role:adjustable[Level]";
    await app.waitFor(slider);
    const value = () => findNode(app.accessibility(), (n) => n.role === "adjustable" && n.name === "Level")?.value;
    for (const thumb of [14, 22]) {
      if (thumb === 22) await app.press("role:button[Aresta style]");
      expect(app.layout(slider)!.width).toBe(thumb);
      for (const [by, expected] of [[400, "100"], [-400, "0"], [400, "100"]] as const) {
        await app.drag(slider, { x: by, y: 0 });
        expect(value()).toBe(expected);
        await app.press(slider);
        expect(value()).toBe(expected);
      }
    }
  });

  test("Slider keeps fractional bounds at the thumb ends", async () => {
    const app = await open("RangeFixture.tsx", { width: 640, height: 640, platform: "web" });
    const slider = "role:adjustable[Fraction]";
    await app.waitFor(slider);
    const value = () => findNode(app.accessibility(), (n) => n.role === "adjustable" && n.name === "Fraction")?.value;
    for (const thumb of [14, 22]) {
      if (thumb === 22) await app.press("role:button[Aresta style]");
      for (const [by, expected] of [[400, "0.2"], [-400, "-1"], [400, "0.2"]] as const) {
        await app.drag(slider, { x: by, y: 0 });
        expect(value()).toBe(expected);
        await app.press(slider);
        expect(value()).toBe(expected);
      }
    }
  });

  test("Slider follows clicks and drags along the track and ignores a disabled one", async () => {
    const app = await open("RangeFixture.tsx", { width: 640, height: 640, platform: "web" });
    await app.waitFor("role:adjustable[Drag]");
    const value = (name: string) => Number(findNode(app.accessibility(), (n) => n.role === "adjustable" && n.name === name)?.value);
    expect(value("Drag")).toBe(70);
    await app.drag("role:adjustable[Drag]", { x: -60, y: 0 });
    const left = value("Drag");
    expect(left).toBeGreaterThan(30);
    expect(left).toBeLessThan(70);
    await app.drag("role:adjustable[Drag]", { x: 30, y: 0 });
    const right = value("Drag");
    expect(right).toBeGreaterThan(left);
    expect(right).toBeLessThan(90);
    await app.drag("role:adjustable[Drag]", { x: -15, y: 0 });
    expect(value("Drag")).toBeLessThan(right);
    expect(value("Drag")).toBeGreaterThan(left);

    expect(app.enabled("role:adjustable[Locked]")).toBe(false);
    await app.drag("role:adjustable[Locked]", { x: 60, y: 0 });
    expect(value("Locked")).toBe(40);
    await app.drag("role:adjustable[Locked]", { x: -60, y: 0 });
    expect(value("Locked")).toBe(40);

    if (!(await realTarget(app))) {
      await app.keyboard.press("tab");
      await app.keyboard.press("tab");
      for (const [key, expected] of [["arrowright", 51], ["arrowup", 52], ["arrowleft", 51], ["arrowdown", 50], ["pageup", 60], ["pagedown", 50], ["end", 100], ["arrowright", 100], ["home", 0], ["arrowleft", 0]] as const) {
        await app.keyboard.press(key);
        expect(value("Level")).toBe(expected);
      }
      return;
    }
    for (const [thumb, inset] of [[14, 7], [22, 11]] as const) {
      if (thumb === 22) await app.press("role:button[Aresta style]");
      const seen: number[] = [];
      for (const ratio of [0.25, 0.75, 0.1, 0.9, 0.5]) {
        const expected = await pressTrack(app, "level", "role:adjustable[Level]", ratio, inset);
        const got = value("Level");
        expect(Math.abs(got - expected)).toBeLessThanOrEqual(2);
        seen.push(got);
      }
      expect(seen.every((v) => v > 0 && v < 100)).toBe(true);
    }
  });

  test("drives Slider, Stepper, Kbd, disabled SettingsRow and NavItem badge tones", async () => {
    const app = await open("App.tsx", { width: 1280, height: 900, platform: "web" });
    await app.waitFor("text:Kiso NSH Controls");
    await app.press("role:button[Pages & Deck]");
    await app.waitFor("text:Runtime Preferences");
    const node = (role: string, name: string) => findNode(app.accessibility(), (n) => n.role === role && n.name === name);

    expect(node("adjustable", "Window opacity")?.value).toBe("90");
    expect(node("adjustable", "Window opacity")?.description).toBe("90%");
    expect(app.shows("90%")).toBe(true);
    await app.drag("role:adjustable[Window opacity]", { x: -40, y: 0 });
    const dragged = Number(node("adjustable", "Window opacity")?.value);
    expect(dragged).toBeGreaterThan(50);
    expect(dragged).toBeLessThan(90);
    expect(app.shows(`${dragged}%`)).toBe(true);
    expect(node("adjustable", "Window opacity")?.description).toBe(`${dragged}%`);
    const headless = !(await realTarget(app));
    if (headless) {
      for (const [key, value] of [["arrowright", dragged + 1], ["arrowleft", dragged], ["arrowup", dragged + 1], ["arrowdown", dragged], ["pageup", dragged + 5], ["pagedown", dragged], ["end", 100], ["home", 50]] as const) {
        await app.keyboard.press(key);
        expect(Number(node("adjustable", "Window opacity")?.value)).toBe(value);
        expect(node("adjustable", "Window opacity")?.description).toBe(`${value}%`);
      }
    }
    const sliderBounds = { min: 50, max: 100, step: 1 };
    expect(rangeKeyValue("ArrowRight", 88, sliderBounds)).toBe(89);
    expect(rangeKeyValue("ArrowUp", 88, sliderBounds)).toBe(89);
    expect(rangeKeyValue("ArrowLeft", 88, sliderBounds)).toBe(87);
    expect(rangeKeyValue("PageUp", 88, sliderBounds)).toBe(93);
    expect(rangeKeyValue("PageDown", 88, sliderBounds)).toBe(83);
    expect(rangeKeyValue("Home", 88, sliderBounds)).toBe(50);
    expect(rangeKeyValue("End", 88, sliderBounds)).toBe(100);
    expect(rangeKeyValue("ArrowRight", 100, sliderBounds)).toBe(100);
    expect(rangeKeyValue("ArrowRight", 2, { min: 0, max: 4, step: 1 }, "spinbutton")).toBe(null);
    expect(rangeKeyValue("ArrowDown", 0, { min: 0, max: 4, step: 1 }, "spinbutton")).toBe(0);
    expect(rangeKeyValue("End", 0, { min: 0, max: 10, step: 3 })).toBe(10);
    expect(rangeKeyValue("End", 0, { min: 0, max: 10, step: 3 }, "spinbutton")).toBe(10);
    const half = { min: 0.5, max: 5.5, step: 1 };
    expect(rangeKeyValue("Home", 3.5, half)).toBe(0.5);
    expect(rangeKeyValue("ArrowRight", 0.5, half)).toBe(1.5);
    expect(rangeKeyValue("ArrowUp", 0.5, half, "spinbutton")).toBe(1.5);
    expect(rangeKeyValue("End", 0.5, half)).toBe(5.5);

    expect(node("spinbutton", "Border width")?.value).toBe("2px");
    if (headless) {
      await app.keyboard.press("tab");
      await app.keyboard.press("tab");
      for (const [key, value] of [["arrowup", "3px"], ["arrowdown", "2px"], ["end", "4px"], ["pagedown", "3px"], ["home", "0px"], ["pageup", "1px"], ["arrowleft", "1px"], ["arrowdown", "0px"], ["arrowup", "1px"], ["arrowup", "2px"]]) {
        await app.keyboard.press(key);
        expect(node("spinbutton", "Border width")?.value).toBe(value);
      }
    }
    await app.press("role:button[Increase]");
    await app.press("role:button[Increase]");
    expect(node("spinbutton", "Border width")?.value).toBe("4px");
    expect(node("button", "Increase")?.disabled).toBe(true);
    await app.press("role:button[Decrease]");
    await app.press("role:button[Decrease]");
    await app.press("role:button[Decrease]");
    await app.press("role:button[Decrease]");
    expect(node("spinbutton", "Border width")?.value).toBe("0px");
    expect(node("button", "Decrease")?.disabled).toBe(true);

    expect(findNode(app.accessibility(), (n) => n.name === "Super + W")).toBeTruthy();
    expect(app.shows("Esc")).toBe(true);
    const texts = app.texts();
    expect(texts[texts.indexOf("Code & Lab") + 1]).toBe("2");
    expect(texts[texts.indexOf("Overlays") + 1]).toBe("1");
    expect(app.enabled("role:switch[Blur behind windows]")).toBe(false);
    await expect(app.press("role:switch[Blur behind windows]")).rejects.toMatchObject({ code: "ERR_NSH_TEST_DISABLED" });
    expect(app.enabled("role:button[Increase]")).toBe(true);
    expect(node("switch", "Blur behind windows")?.checked).toBe("false");

    const badge = "role:button[Code & Lab] >> text:2";
    expect(app.viewStyle(badge)?.backgroundColor?.endsWith("ff")).toBe(false);
    await app.press("role:button[Look: Custom]");
    await app.waitFor("text:PRESETS");
    await app.press("role:button[Preset: Aresta]");
    await app.keyboard.press("escape");
    await app.press("role:button[Code & Lab]");
    for (const scheme of ["light", "dark"] as const) {
      await app.setColorScheme(scheme);
      const bg = app.viewStyle(badge)?.backgroundColor ?? "";
      expect(bg.endsWith("ff")).toBe(true);
      expect(contrast(app.spanStyle(badge).color, bg)).toBeGreaterThanOrEqual(4.5);
      await app.hover(badge);
      expect(contrast(app.spanStyle(badge).color, app.viewStyle(badge)?.backgroundColor ?? "")).toBeGreaterThanOrEqual(4.5);
    }
  });
});
