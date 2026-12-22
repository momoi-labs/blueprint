import "@momoi-labs/kiso-react/styles.css";
import { createElement as h, useState } from "react";
import { createRoot } from "react-dom/client";
import { Slider, Stepper } from "@momoi-labs/kiso-react";

function RangeSlider({ name }) {
  const [value, setValue] = useState(50);
  return h(Slider, { value, min: 0, max: 100, unit: "%", accessibilityLabel: name, onValueChange: setValue, style: { width: 240 } });
}

function FractionSlider({ name }) {
  const [value, setValue] = useState(0);
  return h(Slider, { value, min: -1, max: 0.2, step: 1, accessibilityLabel: name, onValueChange: setValue, style: { width: 240 } });
}

function OffGridStepper({ name, start }) {
  const [value, setValue] = useState(start);
  return h(Stepper, { value, min: 0, max: 10, step: 3, accessibilityLabel: name, onValueChange: setValue });
}

function Fixture() {
  return h("div", { style: { display: "grid", gap: 24, padding: 24 } },
    h("div", null, h(RangeSlider, { name: "Default slider" })),
    h("div", { "data-visual-style": "aresta" }, h(RangeSlider, { name: "Aresta slider" })),
    h("div", null, h(FractionSlider, { name: "Default fraction slider" })),
    h("div", { "data-visual-style": "aresta" }, h(FractionSlider, { name: "Aresta fraction slider" })),
    h(OffGridStepper, { name: "Down stepper", start: 10 }),
    h(OffGridStepper, { name: "Up stepper", start: 0 }));
}

createRoot(document.getElementById("root")).render(h(Fixture));
