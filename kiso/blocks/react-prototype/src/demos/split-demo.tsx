import {
  Dot,
  KV,
  KVKey,
  KVValue,
  Pane,
  Split,
  Splitter,
} from "@momoi-labs/kiso-react";
import { useNarrow } from "../use-narrow";

export function SplitDemo() {
  const narrow = useNarrow();
  const list = <>
    <p className="t-caps">Projects</p>
    <nav aria-label="Example split list">
      <a className="nav-item" href="#components/sidebar" aria-current="page">
        <Dot variant="success" />
        Website
      </a>
      <a className="nav-item" href="#components/split">
        <Dot variant="warning" />
        Brand guide
      </a>
    </nav>
  </>;
  const detail = <>
    <p className="t-caps">Detail</p>
    <KV>
      <KVKey>Owner</KVKey>
      <KVValue>Alex Morgan</KVValue>
      <KVKey>Tasks</KVKey>
      <KVValue>18 / 24</KVValue>
    </KV>
  </>;
  // Two panes do not fit a phone; the product shows them one above the other.
  if (narrow) return (
    <div className="stack-sm">
      <div className="gallery-split-preview gallery-split-stacked">
        <div className="gallery-split-pane">{list}</div>
        <div className="gallery-split-pane">{detail}</div>
      </div>
      <p className="muted t-label">Below 700px the panes stack, without a divider.</p>
    </div>
  );
  return (
    <div className="stack-sm">
      <Split className="gallery-split-preview">
        <Pane className="gallery-split-pane">{list}</Pane>
        <Splitter
          defaultSize={42}
          aria-label="Resize the list and detail panes"
        />
        <Pane className="gallery-split-pane grow">{detail}</Pane>
      </Split>
      <p className="muted t-label">
        Drag the divider, or focus it and use the arrow keys.
      </p>
    </div>
  );
}
