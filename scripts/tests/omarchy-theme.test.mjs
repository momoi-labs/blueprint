import assert from "node:assert/strict";
import { test } from "node:test";
import { contrastRatio, createOmarchyThemeOverrides } from "../../packages/kiso-nsh/src/omarchy.ts";

const palettes = {
  "Aresta Light": { background: "#ffffff", foreground: "#272727", accent: "#007aff", mode: "light" },
  "Aresta Dark": { background: "#1e1e1e", foreground: "#dddddd", accent: "#0a84ff", mode: "dark" },
  "Nosferatu Light": { background: "#f5f4ee", foreground: "#2d2a26", accent: "#8c6d46" },
};

const surfaces = ["background", "surface", "elevated-surface", "sidebar", "card", "popover", "muted"];
const textPairs = [
  ["foreground", 4.5],
  ["muted-foreground", 4.5],
  ["link", 4.5],
  ["accent", 4.5],
  ["subtle-foreground", 3],
  ["border-strong", 3],
];
const fillPairs = [
  ["primary-foreground", "primary", 4.5],
  ["primary-foreground", "primary-hover", 4.5],
  ["selected-foreground", "selected", 4.5],
  ["secondary-foreground", "secondary", 4.5],
  ["card-foreground", "card", 4.5],
  ["popover-foreground", "popover", 4.5],
  ["sidebar-primary-foreground", "sidebar-primary", 4.5],
];

for (const [name, colors] of Object.entries(palettes)) {
  test(`${name} derives AA-safe Kiso overrides`, () => {
    const result = createOmarchyThemeOverrides(colors);
    for (const vars of [result.light, result.dark]) {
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
      assert.equal(vars.background, colors.background);
      for (const value of Object.values(vars)) assert.match(value, /^#[0-9a-f]{6}$/);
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

test("rejects malformed colors", () => {
  assert.throws(() => createOmarchyThemeOverrides({ background: "nope", foreground: "#000000", accent: "#0000ff" }));
});
