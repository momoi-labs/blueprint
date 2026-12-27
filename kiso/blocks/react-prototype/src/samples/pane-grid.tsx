import { useState } from "react";
import {
  GridPane,
  PaneGrid,
  type PaneGridLayout,
} from "@momoi-labs/kiso-react";

export function ApplicationSummary() {
  const [layout, setLayout] = useState<PaneGridLayout>();

  return (
    <PaneGrid title="Summary" layout={layout} onLayoutChange={setLayout}>
      <GridPane id="url" title="Public URL" min={3} size={6}>
        <a href="https://shop.example.com">shop.example.com</a>
      </GridPane>
      <GridPane id="image" title="Image" min={3} size={6}>
        <code>storefront:2.4.1</code>
      </GridPane>
      <GridPane id="command" title="Start command" min={4} size={12} newRow>
        <code>npm run start -- --port 8000</code>
      </GridPane>
    </PaneGrid>
  );
}
