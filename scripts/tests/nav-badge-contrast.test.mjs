import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync } from "node:fs";
import { registerHooks } from "node:module";

registerHooks({
  resolve(specifier, context, next) {
    if (specifier.startsWith("./generated/")) return next(`${specifier}.ts`, context);
    return next(specifier, context);
  },
});

const { contrastRatio, createOmarchyThemeOverrides } = await import("../../packages/kiso-nsh/src/omarchy.ts");
const { KISO_NSH_THEMES } = await import("../../packages/kiso-nsh/src/generated/themes.ts");

const shell = readFileSync(new URL("../../packages/kiso-nsh/src/components/shell.tsx", import.meta.url), "utf8");
const onPrimary = shell.match(/const NAV_BADGE_ON_PRIMARY[^{]*\{([^}]*)\}/)?.[1] ?? "";
const pairs = [...onPrimary.matchAll(/"bg-([a-z-]+) text-([a-z-]+)"/g)].map((m) => [m[2], m[1]]);

function compose(accent, neutral, overrides) {
  const layers = [KISO_NSH_THEMES.base.cssVars, KISO_NSH_THEMES.accents[accent], neutral ? KISO_NSH_THEMES.neutrals[neutral] : null, overrides];
  const merge = (mode) => layers.reduce((acc, layer) => ({ ...acc, ...(layer?.[mode] ?? {}) }), {});
  return { light: merge("light"), dark: merge("dark") };
}

function assertBadges(label, vars) {
  for (const [fg, bg] of pairs) {
    assert.match(vars[bg], /^#[0-9a-f]{6}$/i, `${label}: ${bg} must be opaque`);
    const ratio = contrastRatio(vars[fg], vars[bg]);
    assert.ok(ratio >= 4.5, `${label}: ${fg} on ${bg} ${ratio.toFixed(2)} < 4.5`);
  }
}

test("active Aresta nav badges use opaque card tones", () => {
  assert.equal(pairs.length, 6);
  assert.ok(pairs.every(([, bg]) => bg === "card"));
});

test("active nav badge tones stay AA on every accent and neutral", () => {
  const neutrals = [null, ...Object.keys(KISO_NSH_THEMES.neutrals)];
  let combos = 0;
  for (const accent of Object.keys(KISO_NSH_THEMES.accents)) {
    for (const neutral of neutrals) {
      const composed = compose(accent, neutral);
      assertBadges(`${accent}/${neutral ?? "default"} light`, composed.light);
      assertBadges(`${accent}/${neutral ?? "default"} dark`, composed.dark);
      combos += 1;
    }
  }
  assert.ok(combos > 0);
});

test("active nav badge tones stay AA under Omarchy overrides", () => {
  for (const colors of [
    { background: "#ffffff", foreground: "#272727", accent: "#007aff", mode: "light" },
    { background: "#1e1e1e", foreground: "#dddddd", accent: "#0a84ff", mode: "dark" },
    { background: "#f5f4ee", foreground: "#2d2a26", accent: "#8c6d46" },
    { background: "#444", foreground: "#e0e0e0", accent: "#4a90d9", mode: "dark" },
  ]) {
    const result = createOmarchyThemeOverrides(colors);
    const composed = compose("aresta", "aresta", { light: result.light, dark: result.dark });
    assertBadges(`omarchy ${colors.background} light`, composed.light);
    assertBadges(`omarchy ${colors.background} dark`, composed.dark);
  }
});
