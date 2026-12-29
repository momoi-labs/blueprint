import assert from "node:assert/strict";
import { test } from "node:test";
import { readFileSync } from "node:fs";

const read = (path) => readFileSync(new URL(`../../${path}`, import.meta.url), "utf8");
const css = read("kiso/ui.css");
const patterns = {
  hatch: "auto",
  masu: "40px 40px",
  koshi: "32px 48px",
  ajiro: "20px 40px",
  weave: "32px 32px",
};

for (const [name, size] of Object.entries(patterns)) {
  test(`${name} draws in the border ink on pages and diagrams`, () => {
    const start = css.indexOf(
      `[data-background-style="${name}"],\n:where([data-diagram-background-style="${name}"]) :where(.diagram:not([data-background-style])) .diagram-canvas {`,
    );
    assert.notEqual(start, -1);
    const rule = css.slice(start, css.indexOf("\n}", start));
    assert.ok(rule.includes(`--canvas-size: ${size};`));
    assert.ok(rule.includes("var(--color-border-strong)"));
    assert.ok(!rule.includes("--canvas-opacity"));
    if (name === "hatch") return;
    const [width, height] = size.match(/\d+/g);
    assert.ok(rule.includes(`width='${width}' height='${height}' viewBox='0 0 ${width} ${height}'`));
  });

  test(`${name} is offered by React, nsh and the gallery`, () => {
    const union = read("packages/kiso-react/src/diagram.tsx").match(/export type DiagramBackground = .*/)[0];
    assert.ok(union.includes(`"${name}"`));
    assert.ok(read("packages/kiso-nsh/src/components/appearance.tsx").includes(`  | "${name}"\n`));
    assert.ok(read("packages/kiso-nsh/src/components/radio-group.tsx").includes(`{ value: "${name}", label:`));
    const init = read("apps/kiso-gallery/public/appearance-init.js");
    for (const key of ["backgroundStyle", "diagramBackgroundStyle", "phoneBackgroundStyle"]) {
      assert.ok(init.match(new RegExp(`"${key}": \\[.*`))[0].includes(`"${name}"`), key);
    }
  });
}
