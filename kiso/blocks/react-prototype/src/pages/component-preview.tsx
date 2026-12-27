import { useContext } from "react";
import type { CatalogId } from "../catalog";
import { DemoSettingsContext } from "../demo-settings";
import { Demo } from "../demos";
import type { GalleryLook } from "../demos/demo-props";
import { DeferredPreview } from "./deferred-preview";

export function IndexPreview({ id, look, optionsLinkTarget }: { id: CatalogId; look: GalleryLook; optionsLinkTarget: HTMLElement | null }) {
  const settings = useContext(DemoSettingsContext);
  return (
    <DemoSettingsContext.Provider value={id !== "pane-grid" ? null : settings && { ...settings, linkTarget: optionsLinkTarget }}>
      <DeferredPreview enabled>
        <Demo id={id} {...look} usage={false} />
      </DeferredPreview>
    </DemoSettingsContext.Provider>
  );
}

export function PagePreview({ id, look, optionsLinkTarget }: { id: CatalogId; look: GalleryLook; optionsLinkTarget: HTMLElement | null }) {
  const settings = useContext(DemoSettingsContext);
  return (
    <DemoSettingsContext.Provider value={settings && { ...settings, linkTarget: optionsLinkTarget }}>
      <Demo id={id} {...look} usage />
    </DemoSettingsContext.Provider>
  );
}
