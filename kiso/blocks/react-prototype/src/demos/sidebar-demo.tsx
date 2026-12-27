import { ApplicationShell, BrandMark, TerminalIcon, ThemeSelector } from "@momoi-labs/kiso-react";
import type { GalleryLook } from "./demo-props";

export function SidebarDemo({ theme, onThemeChange }: GalleryLook) {
  return (
    <ApplicationShell
      collapsible
      className="gallery-shell-preview"
      brand={<div className="brand"><BrandMark><TerminalIcon /></BrandMark><span className="t-label">Kiso 基礎</span></div>}
      navigationLabel="Example sidebar"
      navigation={[{
        destinations: [{ href: "#components/sidebar", active: true, label: "Overview", leading: <TerminalIcon /> }],
      }, {
        label: "Projects",
        destinations: ["Website", "Brand guide"].map(label => ({ href: "#components/sidebar", label, leading: <TerminalIcon /> })),
      }]}
      footer={<ThemeSelector theme={theme} onChange={onThemeChange} />}
    >
      <div className="gallery-shell-page">
        <h3 className="t-h3">Workspace</h3>
        <p className="muted t-label">Collapse the sidebar to make room for the page.</p>
      </div>
    </ApplicationShell>
  );
}
