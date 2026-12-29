import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync } from "node:fs";

const read = (path) => readFileSync(new URL(`../../${path}`, import.meta.url), "utf8");
const tokens = JSON.parse(read("tokens/tokens.json"));
const themes = JSON.parse(read("packages/kiso-nsh/tokens/themes.json"));

test("noren resolves to cedar in light and steel-indigo in dark", () => {
  const expected = {
    primary: ["#514436", "#375a78"],
    "primary-hover": ["#3b3028", "#466d8d"],
    "primary-foreground": ["#ffffff", "#f5f6f8"],
    "accent-surface": ["#e6e0d5", "#27374a"],
    "accent-surface-hover": ["#ddd6c8", "#30445b"],
    selected: ["#d8ccbb", "#304c64"],
    link: ["#584a3c", "#a4c9e7"],
    focus: ["#584a3c", "#a4c9e7"],
    ring: ["#584a3c", "#a4c9e7"],
    "accent-ink": ["#4e4a43", "#d1dce8"],
    danger: ["#ad2f29", "#f57993"],
    "danger-surface": ["rgba(173, 47, 41, 0.1)", "#3a222a"],
    "danger-border": ["rgba(173, 47, 41, 0.3)", "rgba(245, 121, 147, 0.3)"],
    destructive: ["#ad2f29", "#f57993"],
  };
  for (const [index, mode] of ["light", "dark"].entries()) {
    const resolved = { ...themes.base.cssVars[mode], ...themes.accents.noren[mode] };
    for (const [role, values] of Object.entries(expected)) {
      assert.equal(resolved[role], values[index], `${mode} ${role}`);
    }
  }
});

test("the noren ramp never crosses cedar and steel between themes", () => {
  for (const step of ["50", "200", "300", "400", "500", "600", "700", "800", "900", "950"]) {
    assert.equal(tokens.accent.noren.accent[step].$value, `{color.noren.${step}}`);
    assert.deepEqual(tokens.color.noren[step].$extensions.mode, {
      light: `{color.stone.${step}}`,
      dark: `{color.steel.${step}}`,
    });
  }
});

test("plain links are underlined under stone, steel and noren", () => {
  assert.ok(read("kiso/ui.css").includes(
    ':where([data-accent="stone"], [data-accent="steel"], [data-accent="noren"]) :is(a:not([class]), .link) { text-decoration: underline; }',
  ));
});
