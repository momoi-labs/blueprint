import { useContext, useState } from "react";
import { SquareArrowOutUpRight } from "lucide-react";
import { GridPane, PaneGrid } from "@momoi-labs/kiso-react";
import { catalogSize, type CatalogEntry } from "../catalog";
import { DemoSettingsContext } from "../demo-settings";
import type { GalleryLook } from "../demos/demo-props";
import type { usePaneLayout } from "../use-pane-layout";
import { IndexPreview } from "./component-preview";
import { NoComponents } from "./no-components";

export function ComponentIndex({ entries, look, paneLayout, onShowAll }: {
  entries: readonly CatalogEntry[];
  look: GalleryLook;
  paneLayout: ReturnType<typeof usePaneLayout>;
  onShowAll: () => void;
}) {
  const settings = useContext(DemoSettingsContext);
  const [optionsLinkTarget, setOptionsLinkTarget] = useState<HTMLSpanElement | null>(null);
  return <>
    <PaneGrid {...paneLayout} pack flow="masonry" className="catalog-pane-grid" aria-label="Components">
      {entries.map(([id, name, , description]) => (
        <GridPane
          id={id}
          title={name}
          size={catalogSize[id] === "full" ? 12 : catalogSize[id] === "wide" ? 6 : 3}
          min={catalogSize[id] ? 4 : 3}
          actions={<a className="link t-label catalog-open" href={`#components/${id}`} target="_blank" rel="noopener noreferrer" aria-label={`Open ${name} in a new tab`}>
            Open<SquareArrowOutUpRight className="icon icon-sm" aria-hidden="true" />
          </a>}
          className="catalog-pane"
          key={id}
          data-size={catalogSize[id]}
        >
          <p className="muted t-label">{description}{id === "pane-grid" && settings && <>{" "}<span ref={setOptionsLinkTarget} /></>}</p>
          <div className="catalog-preview">
            <IndexPreview id={id} look={look} optionsLinkTarget={optionsLinkTarget} />
          </div>
        </GridPane>
      ))}
    </PaneGrid>
    {entries.length === 0 && <NoComponents title="No matching components" onShowAll={onShowAll} />}
  </>;
}
