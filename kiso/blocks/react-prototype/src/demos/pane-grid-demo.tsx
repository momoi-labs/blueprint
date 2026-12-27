import { useEffect, useId, useRef, useState } from "react";
import { PanelShadow, Badge, Button, GridPane, Label, PaneGrid, Switch, type PaneGridLayout, type PaneGridOverflow } from "@momoi-labs/kiso-react";

import { DemoChoice, DemoSettings, useDemoOptions } from "../demo-settings";

type PaneGridOptions = { flow: "rows" | "masonry"; overflow: PaneGridOverflow; fill: "off" | "on"; pack: "off" | "on" };
export const paneGridShareOptions: Record<keyof PaneGridOptions, readonly string[]> = { flow: ["rows", "masonry"], overflow: ["wrap", "scroll"], fill: ["off", "on"], pack: ["off", "on"] };

function useStacked() {
  const demo = useRef<HTMLDivElement>(null);
  const [stacked, setStacked] = useState(false);
  useEffect(() => {
    const body = demo.current!.querySelector<HTMLElement>(".pane-grid-body")!;
    const read = () => setStacked(body.dataset.columns === "1");
    const observer = new MutationObserver(read);
    observer.observe(body, { attributeFilter: ["data-columns"] });
    read();
    return () => observer.disconnect();
  }, []);
  return [demo, stacked] as const;
}

export function PaneGridDemo() {
  const [{ flow, overflow, fill, pack }, setOptions] = useDemoOptions<PaneGridOptions>("paneGrid", { flow: "rows", overflow: "wrap", fill: "off", pack: "off" });
  const [debug, setDebug] = useState(false);
  const [layout, setLayout] = useState<PaneGridLayout>();
  const [demo, stacked] = useStacked();
  const debugId = useId();
  return <div ref={demo} className="stack">
    <DemoSettings title="PaneGrid">
      <DemoChoice label="Pane heights" value={flow} disabled={overflow === "scroll"} options={[["rows", "Aligned rows"], ["masonry", "Masonry"]]}
        onChange={value => setOptions({ flow: value as PaneGridOptions["flow"] })} />
      <DemoChoice label="Row wider than twelve columns" value={overflow} disabled={stacked && flow === "rows"} options={[["wrap", "Wrap onto lines"], ["scroll", "Scroll the row"]]}
        onChange={value => setOptions({ overflow: value as PaneGridOverflow })} />
      <DemoChoice label="Free columns on a line" value={fill} disabled={stacked || (flow === "masonry" && overflow === "wrap")} options={[["off", "Leave free"], ["on", "Fill lines"]]}
        onChange={value => setOptions({ fill: value as PaneGridOptions["fill"] })} />
      <DemoChoice label="Order within a row" value={pack} disabled={stacked || overflow === "scroll"} options={[["off", "As arranged"], ["on", "Pack by size"]]}
        onChange={value => setOptions({ pack: value as PaneGridOptions["pack"] })} />
      <div className="row"><Switch id={debugId} checked={debug} onCheckedChange={setDebug} /><Label htmlFor={debugId}>Debug: row columns, free columns and each pane's size bounds</Label></div>
    </DemoSettings>
    <PaneGrid title="Summary" aria-label="Application summary" flow={flow} overflow={overflow} fill={fill === "on"} pack={pack === "on"} debug={debug} onLayoutChange={setLayout}>
      <GridPane id="url" title="Public URL" min={3} size={6}>
        <dl className="kv"><dt>URL</dt><dd><a className="link t-mono" href="#components/pane-grid">https://laya.example.internal</a></dd><dt>TLS</dt><dd><Badge>auto</Badge></dd></dl>
      </GridPane>
      <GridPane id="listener" title="Listener" min={2} size={4}>
        <code>listens on 127.0.0.1:4310</code>
      </GridPane>
      <GridPane id="start" title="Start command" min={4} size={12} newRow actions={<><Button size="sm" variant="ghost">Copy</Button><Button size="sm" variant="ghost">Edit</Button></>}>
        <pre><PanelShadow /><code>uv run laya serve --port 4310</code></pre>
        <p className="t-metadata">Runs as <code>sf-app-7e983w7ecdpd</code> in the application home</p>
      </GridPane>
      <GridPane id="packages" title="Packages" min={3} size={6} newRow>
        <dl className="kv"><dt><code>python</code></dt><dd>3.12</dd><dt><code>uv</code></dt><dd>latest</dd><dt><code>pypi:laya-apple</code></dt><dd>latest <span className="t-metadata">extras=serve,ane</span></dd></dl>
      </GridPane>
      <GridPane id="variables" title="Variables" min={3} size={6}>
        <dl className="kv"><dt><code>LAYA_MODEL</code></dt><dd>••••••••••••</dd><dt><code>HF_HOME</code></dt><dd>••••••••••••</dd><dt><code>HF_TOKEN</code></dt><dd>••••••••••••</dd></dl>
      </GridPane>
      <GridPane id="health" title="Health" min={2} size={3} newRow>
        <Badge variant="success">Running</Badge>
        <span className="t-metadata">HTTP responding · 12ms</span>
      </GridPane>
      <GridPane id="routes" title="Routes" min={2} size={3}>
        <dl className="kv"><dt><code>/</code></dt><dd>4310</dd><dt><code>/api</code></dt><dd>4310</dd></dl>
      </GridPane>
      <GridPane id="deploys" title="Deploys" min={3} size={5}>
        <dl className="kv"><dt><code>57f810f</code></dt><dd>Today, 09:12</dd><dt><code>c40d2b1</code></dt><dd>Yesterday, 17:40</dd></dl>
      </GridPane>
      <GridPane id="backups" title="Backups" min={2} size={4}>
        <Badge variant="success">Complete</Badge>
        <span className="t-metadata">02:00 · 1.8 GB</span>
      </GridPane>
    </PaneGrid>
    <p className="t-metadata">Drag a title to move a pane, drop it on the rule between rows to start a row, drag a pane's end edge to resize it. The layout the product would save: <code>{layout ? JSON.stringify(layout) : "unchanged"}</code></p>
  </div>;
}
