import type { Accent } from "@momoi-labs/kiso-react";

export type GalleryLook = {
  theme: string;
  onThemeChange: (theme: string) => void;
  accent: string;
  onAccentChange: (accent: Accent) => void;
};

export type DemoProps = GalleryLook & { usage: boolean };
