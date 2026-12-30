import assert from "node:assert/strict";
import test from "node:test";
import { readdirSync } from "node:fs";
import { catalogIds, checkContracts, patternIds, patternTitle, readContract, readPattern } from "../../kiso/blocks/react-prototype/component-contracts.ts";

const complete = "# Button\n\n## When to use\n\nSave.\n\n## When NOT to use\n\nLinks.\n\n## Accessibility\n\nNames.\n";
const only = markdown => checkContracts(id => id === "button" ? markdown : complete);

test("every catalog component has a complete contract", () => {
  assert.equal(catalogIds.length, 91);
  assert.deepEqual(checkContracts(), []);
});

test("a missing contract or required section is a problem", () => {
  assert.deepEqual(only(complete), []);
  assert.deepEqual(only(undefined), ["button: no contract at kiso/docs/components/button.md"]);
  assert.deepEqual(only(complete.replace("## When to use", "## Purpose")), ['button: kiso/docs/components/button.md has no "When to use" section']);
  assert.deepEqual(only(complete.replace("## When NOT to use\n\nLinks.", "## When NOT to use")), ['button: kiso/docs/components/button.md has no "When not to use" section']);
  assert.deepEqual(only(complete.replace("## Accessibility", "## Access")), ['button: kiso/docs/components/button.md has no "Accessibility" section']);
});

test("a keyboard heading inside accessibility becomes its own section", () => {
  const sections = readContract("button", `${complete}\n### Keyboard\n\n| Key | Result |\n| --- | --- |\n| Enter | Saves |\n\n## Properties\n\nMore.\n`);
  assert.deepEqual(sections.map(section => section.id), ["when-to-use", "when-not-to-use", "accessibility", "keyboard"]);
  assert.deepEqual(sections[2].blocks, [{ type: "paragraph", content: ["Names."] }]);
  assert.deepEqual(sections[3].blocks, [{ type: "table", head: [["Key"], ["Result"]], rows: [[["Enter"], ["Saves"]]] }]);
});

test("links to components stay in the gallery and the rest go to GitHub", () => {
  const links = readContract("button", complete.replace("Links.", "[A](link.md), [B](../patterns/list-detail.md), [C](slider.md), [D](#loading)"))[1].blocks[0].content.filter(part => part.href).map(part => part.href);
  const docs = "https://github.com/momoi-labs/blueprint/blob/main/kiso/docs";
  assert.deepEqual(links, ["#components/link", `${docs}/patterns/list-detail.md`, `${docs}/components/slider.md`, `${docs}/components/button.md#loading`]);
});

test("every pattern guide can be read on the site", () => {
  const files = readdirSync(new URL("../../kiso/docs/patterns/", import.meta.url)).filter(name => name.endsWith(".md") && name !== "README.md");
  assert.deepEqual([...patternIds].sort(), files.map(name => name.slice(0, -3)).sort());
  for (const id of patternIds) {
    const { sections } = readPattern(id);
    assert.notEqual(patternTitle(id), "", id);
    assert.notEqual(sections.length, 0, id);
    assert.equal(new Set(sections.map(section => section.id)).size, sections.length, id);
  }
});

test("a pattern guide keeps its order and links to pages on the site", () => {
  const { lead, sections } = readPattern("crud", [
    "# CRUD", "", "Edit [rows](../components/table.md).", "", "## Purpose", "", "> Keep it short.", "",
    "## When NOT to use", "", "- [Report](report.md)", "- [States](report.md#states)", "- [Gone](report.md#gone)", "- [Rules](../../AGENTS.md)", "",
  ].join("\n"));
  assert.deepEqual(lead, [{ type: "paragraph", content: ["Edit ", { type: "link", href: "#components/table", content: ["rows"] }, "."] }]);
  assert.deepEqual(sections.map(({ id, title }) => [id, title]), [["purpose", "Purpose"], ["when-not-to-use", "When NOT to use"]]);
  assert.deepEqual(sections[0].blocks, [{ type: "quote", blocks: [{ type: "paragraph", content: ["Keep it short."] }] }]);
  const links = sections[1].blocks[0].items.map(([block]) => block.content[0].href);
  assert.deepEqual(links, ["#patterns/report", "#patterns/report/states", "#patterns/report", "https://github.com/momoi-labs/blueprint/blob/main/kiso/AGENTS.md"]);
});
