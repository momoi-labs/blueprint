import { Pane, Split, Splitter } from "@momoi-labs/kiso-react";

export function MessagePanes() {
  return (
    <Split>
      <Pane>
        <ul>
          <li>Backup finished</li>
          <li>New member joined</li>
        </ul>
      </Pane>
      <Splitter defaultSize={36} aria-label="Resize the message list" />
      <Pane className="grow">
        <h2>Backup finished</h2>
        <p>storefront-db was saved at 02:00. The backup uses 1.2 GB.</p>
      </Pane>
    </Split>
  );
}
