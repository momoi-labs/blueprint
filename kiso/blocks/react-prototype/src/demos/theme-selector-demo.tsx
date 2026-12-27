import { ThemeSelector } from "@momoi-labs/kiso-react";
import type { GalleryLook } from "./demo-props";

export function ThemeSelectorDemo({ theme, onThemeChange }: GalleryLook) {
  return (
    <div className="gallery-theme-preview">
      <ThemeSelector theme={theme} onChange={onThemeChange} />
      <ThemeSelector variant="cards" theme={theme} onChange={onThemeChange} />
      <p className="muted t-label">
        This control updates the whole gallery.
      </p>
    </div>
  );
}
