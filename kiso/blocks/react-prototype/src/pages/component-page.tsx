import { Fragment } from "react";
import { CodeBlock } from "@momoi-labs/kiso-react";
import { shortcuts, type CatalogEntry } from "../catalog";
import { tsx } from "../code-highlight";
import type { GalleryLook } from "../demos/demo-props";
import { snippets } from "../snippets";
import { PagePreview } from "./component-preview";
import { NoComponents } from "./no-components";

function Shortcuts({ id }: { id: string }) {
  if (!shortcuts[id]) return null;
  return (
    <section className="catalog-shortcuts" aria-labelledby={`${id}-shortcuts`}>
      <h2 id={`${id}-shortcuts`} className="t-h3">Shortcuts</h2>
      <dl className="kv">
        {shortcuts[id].map(([keys, action]) => <Fragment key={action}>
          <dt>{keys.map((key, index) => <Fragment key={key}>{index > 0 && " or "}<kbd className="kbd">{key}</kbd></Fragment>)}</dt>
          <dd>{action}</dd>
        </Fragment>)}
      </dl>
    </section>
  );
}

function UsageExample({ id }: { id: string }) {
  if (!snippets[id]) return null;
  return (
    <details className="catalog-code">
      <summary>Usage example</summary>
      <CodeBlock code={snippets[id]} highlight={tsx} title="React / TSX" copy="example" />
    </details>
  );
}

export function ComponentPage({ entry, hidden, look, optionsLinkTarget, onShowAll }: {
  entry: CatalogEntry | undefined;
  hidden: boolean;
  look: GalleryLook;
  optionsLinkTarget: HTMLElement | null;
  onShowAll: () => void;
}) {
  return <>
    <div className="catalog-sections" aria-label="Components" hidden={hidden}>
      {entry && (
        <section id={entry[0]} title={entry[1]} className="catalog-section" key={entry[0]} aria-label={entry[1]}>
          <div className="catalog-preview">
            <PagePreview id={entry[0]} look={look} optionsLinkTarget={optionsLinkTarget} />
            <Shortcuts id={entry[0]} />
            <UsageExample id={entry[0]} />
          </div>
        </section>
      )}
    </div>
    {!hidden && !entry && <NoComponents title="Component not found" onShowAll={onShowAll} />}
  </>;
}
