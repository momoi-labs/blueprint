import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";

const prototype = new URL("../../../kiso/blocks/react-prototype/src/", import.meta.url);
const app = new URL("../src/", import.meta.url);
const plain = value => JSON.parse(JSON.stringify(value));

function literal(text, start, end) {
  const from = text.indexOf(start);
  const to = text.indexOf(end, from);
  assert(from >= 0 && to > from, `No ${start} in the source`);
  return plain(runInNewContext(text.slice(from + start.length - 1, to + 2)));
}

const holders = readdirSync(prototype, { recursive: true })
  .filter(file => /\.tsx?$/.test(file))
  .map(file => readFileSync(new URL(file, prototype), "utf8"))
  .filter(text => /^(export )?const catalog = \[$/m.test(text));
assert.equal(holders.length, 1, "One file holds the component catalog");

export const components = literal(holders[0], "const catalog = [", "\n] as const;")
  .map(([id, name, category, description]) => ({ id, name, category, description }));

const templates = readFileSync(new URL("templates/catalog.ts", app), "utf8").split("export const templates = [")[1];
export const layouts = [...templates.matchAll(/^    id: "([^"]+)",\n    label: "([^"]+)",[\s\S]*?^    pattern: "([^"]+)",/gm)]
  .map(([, id, label, pattern]) => ({ id, label, pattern }));

const guides = new URL("../../../kiso/docs/patterns/", import.meta.url);
export const patterns = readdirSync(guides).filter(file => file.endsWith(".md") && file !== "README.md")
  .map(file => ({ id: file.slice(0, -3), title: readFileSync(new URL(file, guides), "utf8").match(/^# (.+)$/m)[1] }));

export const screens = literal(readFileSync(new URL("templates/crud.tsx", app), "utf8"), "export const consoleScreens = [", "\n] as const;")
  .map(([id, label]) => ({ id, label }));

export const terminals = JSON.parse(readFileSync(new URL("generated/tui-gallery.json", app), "utf8")).pages
  .map(({ id, name, states }) => ({ id, name, states: states.map(state => ({ id: state.id, label: state.label })) }));
