import assert from "node:assert/strict";
import test from "node:test";
import { catalogIds, checkContracts, readContract } from "../../kiso/blocks/react-prototype/component-contracts.ts";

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
