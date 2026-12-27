import { AccentSelector } from "@momoi-labs/kiso-react";
import type { GalleryLook } from "./demo-props";

export function AccentSelectorDemo({ accent, onAccentChange }: GalleryLook) {
  return (
    <div className="gallery-theme-preview">
      <AccentSelector accent={accent} onChange={onAccentChange} />
      <p className="muted t-label">
        This control updates the whole gallery, layouts included.
      </p>
    </div>
  );
}
