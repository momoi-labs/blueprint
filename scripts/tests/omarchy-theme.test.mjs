import assert from "node:assert/strict";
import { test } from "node:test";
import { registerHooks } from "node:module";

registerHooks({
  resolve(specifier, context, next) {
    if (specifier.startsWith("./generated/")) return next(`${specifier}.ts`, context);
    return next(specifier, context);
  },
});

const { contrastRatio, createOmarchyThemeOverrides, hasOmarchyOverrides, withoutOmarchyOverrides } = await import("../../packages/kiso-nsh/src/omarchy.ts");
const { KISO_NSH_THEMES } = await import("../../packages/kiso-nsh/src/generated/themes.ts");

function compose(overrides) {
  const layers = [KISO_NSH_THEMES.base.cssVars, KISO_NSH_THEMES.accents.aresta, KISO_NSH_THEMES.neutrals.aresta, overrides];
  const merge = (mode) =>
    layers.reduce((acc, layer) => {
      const patch = layer?.[mode];
      if (!patch) return acc;
      return { ...acc, ...patch, syntax: { ...(acc.syntax ?? {}), ...(patch.syntax ?? {}) } };
    }, {});
  return { light: merge("light"), dark: merge("dark") };
}

const palettes = {
  "Aresta Light": { background: "#ffffff", foreground: "#272727", accent: "#007aff", mode: "light" },
  "Aresta Dark": { background: "#1e1e1e", foreground: "#dddddd", accent: "#0a84ff", mode: "dark" },
  "Nosferatu Light": { background: "#f5f4ee", foreground: "#2d2a26", accent: "#8c6d46" },
  "Mid gray": { background: "#aaa", foreground: "#aaa", accent: "#aaa" },
  "Gray with white ink": { background: "#666", foreground: "#ffffff", accent: "#ffffff" },
  "Charcoal": { background: "#444", foreground: "#e0e0e0", accent: "#4a90d9", mode: "dark" },
};

const surfaces = ["background", "surface", "elevated-surface", "sidebar", "card", "popover", "muted"];
const textPairs = [
  ["foreground", 4.5],
  ["muted-foreground", 4.5],
  ["link", 4.5],
  ["accent-ink", 4.5],
  ["success", 4.5],
  ["warning", 4.5],
  ["danger", 4.5],
  ["info", 4.5],
  ["code-comment", 4.5],
  ["code-keyword", 4.5],
  ["code-string", 4.5],
  ["code-constant", 4.5],
  ["code-name", 4.5],
  ["subtle-foreground", 3],
  ["border-strong", 3],
  ["chart-1", 3],
  ["chart-2", 3],
  ["chart-3", 3],
  ["chart-4", 3],
  ["chart-5", 3],
];
const fillPairs = [
  ["primary-foreground", "primary", 4.5],
  ["primary-foreground", "primary-hover", 4.5],
  ["selected-foreground", "selected", 4.5],
  ["secondary-foreground", "secondary", 4.5],
  ["card-foreground", "card", 4.5],
  ["popover-foreground", "popover", 4.5],
  ["sidebar-primary-foreground", "sidebar-primary", 4.5],
  ["accent-foreground", "accent", 4.5],
  ["accent-foreground", "accent-surface-hover", 4.5],
  ["sidebar-accent-foreground", "sidebar-accent", 4.5],
  ["foreground", "secondary-hover", 4.5],
  ["link", "accent-surface", 4.5],
  ["link", "accent-surface-hover", 4.5],
  ["muted-foreground", "accent-surface", 4.5],
  ["muted-foreground", "accent-surface-hover", 4.5],
  ["success", "success-surface", 4.5],
  ["warning", "warning-surface", 4.5],
  ["danger", "danger-surface", 4.5],
  ["info", "info-surface", 4.5],
  ["danger-foreground", "danger", 4.5],
];

for (const [name, colors] of Object.entries(palettes)) {
  test(`${name} derives AA-safe Kiso overrides`, () => {
    const result = createOmarchyThemeOverrides(colors);
    const composed = compose({ light: result.light, dark: result.dark });
    for (const vars of [composed.light, composed.dark]) {
      for (const [role, min] of textPairs) {
        for (const surface of surfaces) {
          const value = contrastRatio(vars[role], vars[surface]);
          assert.ok(value >= min, `${role} on ${surface}: ${value.toFixed(2)} < ${min}`);
        }
      }
      for (const [fg, bg, min] of fillPairs) {
        const value = contrastRatio(vars[fg], vars[bg]);
        assert.ok(value >= min, `${fg} on ${bg}: ${value.toFixed(2)} < ${min}`);
      }
      for (const [token, value] of Object.entries(vars.syntax ?? {})) {
        for (const surface of surfaces) {
          const ratio = contrastRatio(value.color, vars[surface]);
          assert.ok(ratio >= 4.5, `syntax ${token} on ${surface}: ${ratio.toFixed(2)} < 4.5`);
        }
      }
      assert.equal(vars.accent, vars["accent-surface"]);
      assert.equal(vars["accent-foreground"], vars.foreground);
      assert.equal(vars["accent-ink"], vars.link);
    }
    for (const vars of [result.light, result.dark]) {
      for (const [key, value] of Object.entries(vars)) {
        if (key !== "syntax") assert.match(value, /^#[0-9a-f]{6}$/, key);
      }
    }
  });
}

test("mode follows the background when not given", () => {
  assert.equal(createOmarchyThemeOverrides(palettes["Nosferatu Light"]).mode, "light");
  assert.equal(createOmarchyThemeOverrides({ background: "#1e1e1e", foreground: "#dddddd", accent: "#0a84ff" }).mode, "dark");
});

test("Aresta palettes keep their window, sidebar and foreground colors", () => {
  const light = createOmarchyThemeOverrides(palettes["Aresta Light"]).light;
  assert.equal(light.foreground, "#272727");
  assert.notEqual(light.sidebar, light.background);
  const dark = createOmarchyThemeOverrides(palettes["Aresta Dark"]).dark;
  assert.equal(dark.foreground, "#dddddd");
  assert.equal(dark["primary-foreground"], "#ffffff");
});

test("keeps the window color for full palettes", () => {
  for (const name of ["Aresta Light", "Aresta Dark", "Nosferatu Light"]) {
    const colors = palettes[name];
    assert.equal(createOmarchyThemeOverrides(colors).light.background, colors.background);
  }
});

test("rejects malformed colors", () => {
  assert.throws(() => createOmarchyThemeOverrides({ background: "nope", foreground: "#000000", accent: "#0000ff" }));
  assert.throws(() => createOmarchyThemeOverrides({ background: "#123456zz", foreground: "#000000", accent: "#0000ff" }));
});

test("parses 8-digit hex by dropping alpha", () => {
  const result = createOmarchyThemeOverrides({ background: "#ffffffff", foreground: "#272727", accent: "#007affff" });
  assert.equal(result.light.background, "#ffffff");
  assert.equal(result.light.link, createOmarchyThemeOverrides(palettes["Aresta Light"]).light.link);
});

test("leaving an Omarchy palette keeps consumer theme overrides", () => {
  const { light, dark } = createOmarchyThemeOverrides(palettes["Nosferatu Light"]);
  const consumerLight = { foreground: "#000000" };
  const active = { theme: { "font-sans": "Custom Sans" }, light, dark };
  assert.equal(hasOmarchyOverrides(active), true);
  const afterPreset = withoutOmarchyOverrides(active);
  assert.deepEqual(afterPreset, { theme: { "font-sans": "Custom Sans" } });
  assert.equal(hasOmarchyOverrides(afterPreset), false);
  assert.deepEqual(withoutOmarchyOverrides({ light: consumerLight }), { light: consumerLight });
  assert.equal(withoutOmarchyOverrides({ light, dark }), undefined);
  assert.equal(withoutOmarchyOverrides(undefined), undefined);
});
