import { createElement as h, useState } from "react";
import { createRoot } from "react-dom/client";
import { OutputPanel } from "@momoi-labs/kiso-react";

const tab = value => ({ value, label: value, content: `${value} body` });
const sets = { all: ["A", "B", "C"], dropB: ["A", "C"], reorder: ["C", "A", "B"], none: [] };

function Fixture() {
  const [names, setNames] = useState(sets.all);
  return h("div", null,
    Object.keys(sets).map(key => h("button", { key, type: "button", "data-set": key, onClick: () => setNames(sets[key]) }, key)),
    h(OutputPanel, { tabs: names.map(tab) }, "no tabs"));
}

createRoot(document.getElementById("root")).render(h(Fixture));
