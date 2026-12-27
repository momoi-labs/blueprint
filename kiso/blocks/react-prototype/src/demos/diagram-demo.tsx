import { useContext, useState, type ReactNode } from "react";
import { Archive, Cloud, CornerDownRight, Database, HardDrive, HardDriveUpload, History, Waves, FileCode, Forward, GitBranch, GitCommitHorizontal, Globe, Plug, Plus, Tag, Terminal, Zap } from "lucide-react";
import {
  Badge, Button, Diagram, DiagramGroup, Tabs, TabsContent, TabsList, TabsTrigger, DiagramColumn, DiagramEdge, DiagramEdgeKey, DiagramRow, DiagramFact, DiagramFilter, DiagramFold, DiagramLine, DiagramNode,
  DiagramNodeGroup, DiagramSection, StatusBadge,
  type DiagramShadowStyle, type DiagramArrow, type DiagramBackground, type DiagramBorderStyle, type DiagramCrossings, type DiagramEdgeShape, type DiagramLabels, type DiagramCornerMarks, type DiagramCornerSize, type DiagramCornerStyle,
} from "@momoi-labs/kiso-react";
import { DemoChoice, DemoOptionsContext, DemoSettings, useDemoOptions } from "../demo-settings";

const backgrounds: [DiagramBackground, string][] = [
  ["construction", "Construction lines"], ["solid", "Solid"], ["dots", "Dot grid"], ["grid", "Fine grid"],
  ["crosses", "Cross grid"], ["guides", "Drawing guides"], ["fibers", "Paper fibers"],
  ["hatch", "Fine hatch"], ["masu", "Masu fretwork"], ["koshi", "Koshi lattice"], ["ajiro", "Ajiro herringbone"], ["weave", "Basketweave"],
];
// The same choices as the Main style section above, so a reader can compare.
const borders: [DiagramBorderStyle, string][] = [
  ["solid", "Solid"], ["none", "None"], ["rail", "Side rail"], ["dash", "Dashed outline"], ["bevel", "Inset edge"],
  ["double", "Double outline"], ["base", "Weighted base"], ["offset", "Offset outline"], ["manga", "Manga panel"], ["brush", "Brush frame"],
];
const corners: [DiagramCornerStyle, string][] = [["square", "Square"], ["rounded", "Rounded"], ["asym", "Asymmetric"], ["pixel", "Pixel classic"]];
const sizes: [DiagramCornerSize, string][] = [["off", "Off"], ["small", "Small"], ["medium", "Medium"], ["large", "Large"]];
const shadows: [DiagramShadowStyle, string][] = [["none", "None"], ["hard", "Hard"], ["soft", "Soft"]];
const marks: [DiagramCornerMarks, string][] = [
  ["none", "None"], ["ticks", "Original ticks"], ["brackets", "Outer brackets"], ["arcs", "Curved brackets"], ["diagonal", "Diagonal ticks"],
];

export function DiagramDemo() {
  // Keys are Diagram props, so a copied look reads as the props to set.
  const [options, setOptions] = useDemoOptions<DiagramOptions>("diagram", { crossings: "none", labels: "auto", edges: "orthogonal", direction: "right" });
  const { background, strength, borderStyle, cornerStyle, cornerSize, cornerMarks, shadowStyle, crossings, labels, edges: shape, arrow, direction: layout } = options;
  const [example, setExample] = useState("groups");
  const look = useContext(DemoOptionsContext)?.look;
  const angular = shape === "orthogonal" || shape === "sketch";
  const labelsTurn = example === "groups" ? angular || layout === "right" : example === "basic" && layout !== "right";
  const straightRun = example === "interactive" && layout === "down";
  const failedNode = example === "basic" ? { border: "dash", corner: "square" } : undefined;
  const chooseCorner = (value: string | undefined) => {
    const hidden = (value ?? look?.cornerStyle ?? "square") !== "square" && (cornerSize ?? look?.cornerSize) === "off";
    setOptions({ cornerStyle: value as DiagramCornerStyle | undefined, ...(hidden && { cornerSize: value ? "medium" : undefined }) });
  };
  const frame = { borderStyle, cornerStyle, cornerSize, cornerMarks, shadowStyle };
  const edges = { crossings, labels, edges: shape, arrow };
  return (
    <div className="stack">
      <DemoSettings title="Diagram">
        <DemoChoice label="Node border" kind="border" inherit value={borderStyle} options={borders} with={{ corner: cornerStyle, marks: cornerMarks, shadow: shadowStyle }}
          onChange={(value) => setOptions({ borderStyle: value as DiagramBorderStyle | undefined })} />
        <DemoChoice label="Node shadow" kind="shadow" inherit value={shadowStyle} options={shadowStyle === "auto" ? [...shadows, ["auto", "Legacy elevation"]] : shadows} with={{ shadow: shadowStyle }}
          onChange={value => setOptions({ shadowStyle: value as DiagramShadowStyle | undefined })} />
        <DemoChoice label="Node corners" kind="corner" inherit value={cornerStyle} options={corners} with={{ border: borderStyle }}
          onChange={chooseCorner} />
        <DemoChoice label="Node corner size" kind="size" inherit value={cornerSize} options={sizes} with={{ border: borderStyle, corner: cornerStyle }}
          onChange={(value) => setOptions({ cornerSize: value as DiagramCornerSize | undefined })} />
        <DemoChoice label="Node corner marks" kind="marks" inherit value={cornerMarks} options={marks} with={failedNode ?? { border: borderStyle, corner: cornerStyle }}
          onChange={(value) => setOptions({ cornerMarks: value as DiagramCornerMarks | undefined })} />
        <DemoChoice label="Background" inherit value={background} options={backgrounds}
          onChange={(value) => setOptions({ background: value as DiagramBackground | undefined })} />
        <DemoChoice label="Strength" kind="strength" inherit value={strength} options={[["quiet", "Quiet"], ["visible", "Visible"]]} with={{ background }}
          onChange={(value) => setOptions({ strength: value as "quiet" | "visible" | undefined })} />
        <DemoChoice label="Crossings" value={crossings} options={crossingOptions} disabled={example !== "groups"} unavailable={angular ? [] : ["hop"]}
          onChange={(value) => setOptions({ crossings: (value ?? "none") as DiagramCrossings })} />
        <DemoChoice label="Edge labels" value={labels} options={labelOptions} disabled={!labelsTurn}
          onChange={(value) => setOptions({ labels: (value ?? "auto") as DiagramLabels })} />
        <DemoChoice label="Edge shape" value={shape} options={shapeOptions} unavailable={straightRun ? ["curve", "straight"] : []}
          onChange={(value) => setOptions({ edges: (value ?? "orthogonal") as DiagramEdgeShape })} />
        <DemoChoice label="Arrowhead" inherit value={arrow} options={arrowOptions}
          onChange={(value) => setOptions({ arrow: value as DiagramArrow | undefined })} />
        <DemoChoice label="Layout" value={layout} options={layoutOptions}
          onChange={(value) => setOptions({ direction: (value ?? "right") as Layout })} />
      </DemoSettings>
      {/* One store, Varejo, in three examples that build on each other: its
          service, the database cluster behind it, and the service summary a
          reader works with. One at a time, so the page stays short. */}
      <Tabs value={example} onValueChange={setExample}>
        <TabsList aria-label="Example">
          <TabsTrigger value="basic">Basic</TabsTrigger>
          <TabsTrigger value="groups">Groups</TabsTrigger>
          <TabsTrigger value="interactive">Interactive</TabsTrigger>
        </TabsList>
      <TabsContent value="basic"><Diagram label="storefront: two routes served by a git repository backed by a database and a cache" background={background} strength={strength} {...frame} {...edges} {...flow(layout, [2, 1, 2])}>
        {stages(layout, [
          [
            <DiagramNode key="host" id="host" kind="route" label="Hostname" title="loja.varejo.com.br">
              https://loja.varejo.com.br
            </DiagramNode>,
            <DiagramNode key="path" id="path" kind="route" label="Path" title="varejo.com.br/loja">
              https://varejo.com.br/loja
            </DiagramNode>,
          ],
          [
            <DiagramNode key="repo" id="repo" kind="repository" title="storefront" accent>
              {"github.com/varejo/storefront\nbranch: main\nport: 8000"}
            </DiagramNode>,
          ],
          [
            <DiagramNode key="db" id="db" kind="database" title="varejo-prod">
              {"postgres:17\nvolume: varejo-data"}
            </DiagramNode>,
            <DiagramNode key="cache" id="cache" icon={Zap} label="Cache" title="varejo-cache" status="failed" borderStyle="dash">
              redis:7
            </DiagramNode>,
          ],
        ])}
        <DiagramEdge from={["host", "path"]} to="repo" label=":8000" />
        <DiagramEdge from="repo" to="db" label="DATABASE_URL" />
        <DiagramEdge from="repo" to="cache" label="REDIS_URL" line="dotted" tone="danger" />
      </Diagram></TabsContent>
      <TabsContent value="groups"><ClusterOverview layout={layout} background={background} strength={strength} frame={frame} edges={edges} /></TabsContent>
      <TabsContent value="interactive"><ServiceSummary layout={layout} background={background} strength={strength} frame={frame} edges={edges} /></TabsContent>
      </Tabs>
    </div>
  );
}

function AddButton({ label }: { label: string }) {
  return (
    <Button size="xs" variant="ghost" className="btn-icon" aria-label={label}>
      <Plus className="icon icon-sm" aria-hidden="true" />
    </Button>
  );
}

// The storefront's Summary, the one a reader works with: the routes that
// reach it fold under its hostname and filter by kind, the container that
// receives requests carries its facts with the other containers folded
// under it, and the project around the app and its databases folds to one
// line.
function ServiceSummary({ layout, background, strength, frame, edges }: ExampleProps & { layout: Layout }) {
  const [only, setOnly] = useState<string | null>(null);
  const show = (kind: string) => only === null || only === kind;
  const domains = (
    <DiagramNode id="domains" icon={Globe} title="loja.varejo.com.br">
      <DiagramFold title="Other routes" count={2}>
        <DiagramFilter value={only} onValueChange={setOnly}
          options={[{ value: "aliases", label: "Aliases", count: 1 }, { value: "redirects", label: "Redirects", count: 1 }]} />
        {show("aliases") && (
          <DiagramSection title="Aliases" icon={CornerDownRight} count={1} action={<AddButton label="Add an alias" />}>
            <DiagramLine>www.varejo.com.br/</DiagramLine>
          </DiagramSection>
        )}
        {show("redirects") && (
          <DiagramSection title="Redirects" icon={Forward} count={1} action={<AddButton label="Add a redirect" />}>
            <DiagramLine end="↪ /loja (301)">varejo.com.br/</DiagramLine>
          </DiagramSection>
        )}
      </DiagramFold>
    </DiagramNode>
  );
  const app = (
    <DiagramNodeGroup>
      <DiagramNode id="app" kind="repository" label="storefront" title="app" accent>
        <DiagramFact icon={GitBranch} label="Repository">https://github.com/varejo/storefront.git</DiagramFact>
        <DiagramFact icon={Tag} label="Ref">main</DiagramFact>
        <DiagramFact icon={FileCode} label="Built from">compose.deploy.yml</DiagramFact>
        <DiagramFact icon={GitCommitHorizontal} label="Commit">
          57f810fc03c8 <StatusBadge tone="success">Up to date</StatusBadge>
        </DiagramFact>
        <DiagramFact icon={Plug} label="Port">:8000</DiagramFact>
        <DiagramFact icon={Terminal} label="Command" empty="Image default" />
      </DiagramNode>
      <DiagramNode id="containers">
        <DiagramFold title="Other containers" count={1}>
          <DiagramSection>
            <DiagramLine end="https://github.com/varejo/storefront.git">worker</DiagramLine>
          </DiagramSection>
        </DiagramFold>
      </DiagramNode>
    </DiagramNodeGroup>
  );
  const databases = (
    <DiagramNode id="databases" icon={Database} title="Databases">
      <DiagramFold title="Connected" count={1}>
        <DiagramSection title="PostgreSQL" icon={Database} count={1} action={<AddButton label="Connect a database" />}>
          <DiagramLine onClick={() => {}} end={
            <Badge className="badge-outline"><span>env</span><span className="mono">DATABASE_URL</span></Badge>
          }>varejo-prod</DiagramLine>
        </DiagramSection>
      </DiagramFold>
    </DiagramNode>
  );
  // The project holds two stages: columns left to right, rows top to
  // bottom, and two cells of a band in a grid.
  const project = (children: ReactNode) => <DiagramGroup collapsible label="Project" title="varejo">{children}</DiagramGroup>;
  const body = layout === "right" ? <>
    <DiagramColumn>{domains}</DiagramColumn>
    {project(<><DiagramColumn>{app}</DiagramColumn><DiagramColumn>{databases}</DiagramColumn></>)}
  </> : layout === "down" ? <>
    <DiagramRow>{domains}</DiagramRow>
    {project(<><DiagramRow>{app}</DiagramRow><DiagramRow>{databases}</DiagramRow></>)}
  </> : <>
    <DiagramRow><DiagramColumn>{domains}</DiagramColumn></DiagramRow>
    {project(<><DiagramColumn>{app}</DiagramColumn><DiagramColumn>{databases}</DiagramColumn></>)}
  </>;
  return (
    <Diagram label="storefront: the routes that reach it and the database it uses" background={background} strength={strength} {...frame} {...edges} {...flow(layout, [2])}>
      {body}
      <DiagramEdge from="domains" to="app" />
      <DiagramEdge from="app" to="databases" />
    </Diagram>
  );
}

type ExampleProps = {
  background?: DiagramBackground;
  strength?: "quiet" | "visible";
  frame: { shadowStyle?: DiagramShadowStyle; borderStyle?: DiagramBorderStyle; cornerStyle?: DiagramCornerStyle; cornerSize?: DiagramCornerSize; cornerMarks?: DiagramCornerMarks };
  edges: { crossings: DiagramCrossings; labels: DiagramLabels; edges: DiagramEdgeShape; arrow?: DiagramArrow };
};

const crossingOptions: [DiagramCrossings, string][] = [["none", "None"], ["hop", "Hop"], ["gap", "Gap"]];
const labelOptions: [DiagramLabels, string][] = [["auto", "Auto"], ["horizontal", "Horizontal"], ["vertical", "Vertical"]];

const shapeOptions: [DiagramEdgeShape, string][] = [["orthogonal", "Orthogonal"], ["curve", "Curve"], ["straight", "Straight"], ["sketch", "Sketch"]];
// Unset follows the shape: a triangle, or the sketched head on a sketch.
const arrowOptions: [DiagramArrow, string][] = [["triangle", "Triangle"], ["chevron", "Chevron"], ["stealth", "Stealth"], ["dot", "Dot"], ["sketch", "Sketched"], ["none", "None"]];

// Every example in each layout. Stages are columns left to right, rows top
// to bottom, and bands on shared columns in a grid. The cluster's sites and
// clusters are groups, so they do not change with the layout.
type Layout = "right" | "down" | "grid";
type DiagramOptions = {
  shadowStyle?: DiagramShadowStyle;
  background?: DiagramBackground; strength?: "quiet" | "visible";
  borderStyle?: DiagramBorderStyle; cornerStyle?: DiagramCornerStyle; cornerSize?: DiagramCornerSize; cornerMarks?: DiagramCornerMarks;
  crossings: DiagramCrossings; labels: DiagramLabels; edges: DiagramEdgeShape; arrow?: DiagramArrow; direction: Layout;
};
const flow = (layout: Layout, widths: number[]) => ({ direction: layout, columns: layout === "grid" ? Math.max(...widths) : undefined });
const stages = (layout: Layout, list: ReactNode[][]) => list.map((nodes, index) => layout === "right"
  ? <DiagramColumn key={index}>{nodes}</DiagramColumn>
  : layout === "down"
    ? <DiagramRow key={index}>{nodes}</DiagramRow>
    : <DiagramRow key={index}>{nodes.map((node, cell) => <DiagramColumn key={cell}>{node}</DiagramColumn>)}</DiagramRow>);
const layoutOptions: [Layout, string][] = [["right", "Left to right"], ["down", "Top to bottom"], ["grid", "Grid"]];
// The values a shared look may set, so the gallery can check a pasted one.
const values = (options: readonly (readonly [string, string])[]) => options.map(([value]) => value);
export const diagramShareOptions: Record<keyof DiagramOptions, readonly string[]> = {
  shadowStyle: [...values(shadows), "auto"],
  borderStyle: values(borders), cornerStyle: values(corners), cornerSize: values(sizes), cornerMarks: values(marks),
  background: values(backgrounds), strength: ["quiet", "visible"], crossings: values(crossingOptions), labels: values(labelOptions),
  edges: values(shapeOptions), arrow: values(arrowOptions), direction: values(layoutOptions),
};

const edgeKey = <>
  <DiagramEdgeKey series={1}>Replication inside a cluster</DiagramEdgeKey>
  <DiagramEdgeKey series={2}>Replication to a standby cluster</DiagramEdgeKey>
  <DiagramEdgeKey series="neutral">WAL, to and from storage</DiagramEdgeKey>
  <DiagramEdgeKey series={4}>Backups to storage</DiagramEdgeKey>
</>;

// A database cluster on two sites, as pg-yard draws its overview: each
// site and each cluster is a group, and four kinds of link are told apart
// by series, each flowing toward its target. WAL is the neutral series, grey,
// so it does not read as a warning next to "Settings differ". A state on a
// link takes the link's colour: Streaming, Archive recovery, Backup running. WAL and backups leave each
// source on one trunk that splits for the nearer storage. NUV1 has stopped
// streaming and restores WAL from s3-varejo instead. The key in the card
// footer belongs to the product.
function ClusterOverview({ layout, background, strength, frame, edges }: ExampleProps & { layout: Layout }) {
  const main = (
    <DiagramGroup label="Cluster" title="main">
      <DiagramNode id="db1" icon={Database} label="Primary" title="DB1" accent>
        10.0.1.11 · tl 7
        <StatusBadge tone="neutral" pulse>Restarting</StatusBadge>
      </DiagramNode>
      <DiagramNode id="db2" icon={Database} label="Replica" title="DB2">
        10.0.1.12 · lag 0 B
        <StatusBadge series={1} icon={Waves} pulse>Streaming</StatusBadge>
        <Badge variant="warning">Settings differ</Badge>
      </DiagramNode>
    </DiagramGroup>
  );
  const backup = (
    <DiagramNode id="backup-01" icon={HardDrive} label="Backup storage · LAN" title="backup-01">
      {"10.0.1.20 · repo1\n4 TB disk · 1.8 TB used"}
      <StatusBadge series={4} icon={HardDriveUpload} pulse>Backup running</StatusBadge>
      <DiagramFold title="Repository" count={2}>
        <DiagramFact icon={History} label="Last WAL">12 s ago</DiagramFact>
        <DiagramFact icon={HardDriveUpload} label="Last backup">02:00, full</DiagramFact>
      </DiagramFold>
    </DiagramNode>
  );
  const reporting = (
    <DiagramGroup label="Standby cluster" title="reporting" footer={<><span className="t-caps muted">Backup</span><Badge>Off</Badge></>}>
      <DiagramNode id="db3" icon={Database} label="Standby leader" title="DB3">
        10.0.2.21 · lag 12 MB
        <StatusBadge tone="danger">Batch 13 failed</StatusBadge>
      </DiagramNode>
    </DiagramGroup>
  );
  const s3 = (
    <DiagramNode id="s3-varejo" icon={Cloud} label="Object storage · S3" title="s3-varejo">
      {"bucket · repo2\n620 GB used"}
      <StatusBadge tone="success">Reachable</StatusBadge>
    </DiagramNode>
  );
  const cloud = (
    <DiagramGroup label="Standby cluster" title="cloud">
      <DiagramNode id="nuv1" icon={Cloud} label="Standby leader" title="NUV1">
        172.16.0.5 · lag 2.1 GB
        <StatusBadge series="neutral" icon={Archive} pulse>Archive recovery</StatusBadge>
        <Badge variant="warning">Lag high</Badge>
      </DiagramNode>
    </DiagramGroup>
  );
  const site = (title: string, children: ReactNode) => <DiagramGroup line="solid" label="Site" title={title}>{children}</DiagramGroup>;
  // Columns read left to right; rows read top to bottom; a grid shares its
  // columns across the sites, so s3-varejo sits under main.
  const sites = layout === "right" ? <>
    {site("on-premises", <><DiagramColumn>{main}</DiagramColumn><DiagramColumn>{reporting}</DiagramColumn><DiagramColumn>{backup}</DiagramColumn></>)}
    {site("AWS sa-east-1", <><DiagramColumn>{s3}</DiagramColumn><DiagramColumn>{cloud}</DiagramColumn></>)}
  </> : layout === "down" ? <>
    {site("on-premises", <><DiagramRow justify="between">{main}{reporting}</DiagramRow><DiagramRow justify="end">{backup}</DiagramRow></>)}
    {site("AWS sa-east-1", <DiagramRow justify="between">{s3}{cloud}</DiagramRow>)}
  </> : <>
    {site("on-premises", <><DiagramColumn>{main}{backup}</DiagramColumn><DiagramColumn>{reporting}</DiagramColumn></>)}
    {site("AWS sa-east-1", <><DiagramColumn>{s3}</DiagramColumn><DiagramColumn>{cloud}</DiagramColumn></>)}
  </>;
  return (
    <Diagram direction={layout} columns={layout === "grid" ? 2 : undefined} label="Varejo Prod: two sites, on-premises and AWS sa-east-1, with their clusters and storage"
      background={background} strength={strength} {...frame} {...edges} footer={edgeKey}>
      {sites}
      <DiagramEdge from="db1" to="db2" series={1} flow label="Lag: 0 B" />
      <DiagramEdge from="db2" to="db3" series={2} flow label="Lag: 12 MB" />
      <DiagramEdge from="s3-varejo" to="nuv1" series="neutral" flow label="WAL restore" />
      <DiagramEdge from="db1" to="backup-01" series="neutral" flow />
      <DiagramEdge from="backup-01" to="db3" series="neutral" flow label="WAL restore" />
      <DiagramEdge from="db1" to="s3-varejo" series="neutral" flow label="WAL" />
      <DiagramEdge from="db2" to="backup-01" series={4} flow />
      <DiagramEdge from="db2" to="s3-varejo" series={4} flow label="backups" />
    </Diagram>
  );
}
