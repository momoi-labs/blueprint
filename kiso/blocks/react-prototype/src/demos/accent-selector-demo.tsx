import { AccentSelector } from "@momoi-labs/kiso-react";
import type { DemoProps } from "./demo-props";

export function AccentSelectorDemo({ accent, onAccentChange }: DemoProps) {
  return (
    <div className="gallery-theme-preview">
      <AccentSelector accent={accent} onChange={onAccentChange} />
      <p className="muted t-label">
        This control updates the whole gallery, layouts included.
      </p>
    </div>
  );
}
