import { useMemo } from "react";
import { Activity, AppWindow, ChevronRight, LayoutGrid, Table2, Tag, type LucideIcon } from "lucide-react";
import {
  Badge, Button, CodeBlock, Link, RadioGroup, RadioGroupItem, Sparkline, Stat, StatHeader, StatLabel, StatValue, Table, TableBody, TableCell, TableHead,
  TableHeader, TableRow, WindowFrame,
} from "@momoi-labs/kiso-react";
import { applyPresetLook, presetLooks, presetName, type PresetActions } from "./appearance";
import { ShopMark } from "./templates/shop-mark";
import "./intro.css";

const presets = ["Kiso classic", "Manga board", "pg-probe"];

const orders = [11, 11, 10, 9, 9, 8, 8, 7, 7, 8, 8, 9, 9, 10, 11, 12, 12, 13, 13, 14, 14, 14, 13, 13, 12, 12, 11, 10, 9, 8];
const orderCount = orders.reduce((total, day) => total + day, 0);

const stock = [
  { product: "Shuriken", count: 182, status: "In stock", tone: "success" },
  { product: "Grappling hook", count: 9, status: "Low stock", tone: "warning" },
  { product: "Smoke bomb", count: 0, status: "Out of stock", tone: "danger" },
] as const;

const parts: readonly { label: string; href: string; icon: LucideIcon }[] = [
  { label: "Table / DataTable", href: "#components/table", icon: Table2 },
  { label: "Sparkline", href: "#components/sparkline", icon: Activity },
  { label: "Badge", href: "#components/badge", icon: Tag },
  { label: "WindowFrame", href: "#components/window-frame", icon: AppWindow },
];

function StoreOverview() {
  return (
    <WindowFrame title="Tabi & Smoke" className="home-window">
      <div className="home-store">
        <h2 className="t-h3 home-store-title"><ShopMark small />Store overview</h2>
        <Stat className="home-orders">
          <StatLabel>Orders</StatLabel>
          <StatHeader>
            <StatValue>{orderCount}</StatValue>
            <span className="t-label muted">Last 30 days</span>
          </StatHeader>
          <Sparkline values={orders} height={76} tone="primary" fill min={6} max={14} label={`Orders per day, last 30 days, ${orderCount} in total`} />
        </Stat>
        <section aria-labelledby="home-stock">
          <h3 id="home-stock">Stock levels</h3>
          <Table aria-labelledby="home-stock">
            <TableHeader>
              <TableRow><TableHead>Product</TableHead><TableHead className="num">Stock</TableHead><TableHead className="num">Status</TableHead></TableRow>
            </TableHeader>
            <TableBody>
              {stock.map(({ product, count, status, tone }) => (
                <TableRow key={product}>
                  <TableCell>{product}</TableCell>
                  <TableCell className="num">{count}</TableCell>
                  <TableCell className="num"><Badge variant={tone}>{status}</Badge></TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </section>
      </div>
    </WindowFrame>
  );
}

function PresetSwitch({ settings, onChange, onPreset }: PresetActions) {
  const current = useMemo(() => presetName(settings), [settings]);
  const listed = presets.includes(current);
  return (
    <RadioGroup
      variant="segmented"
      label="Preset"
      description={listed
        ? "Changes the whole site, not only this window."
        : `Changes the whole site, not only this window. Now on ${current}.`}
      value={listed ? current : ""}
      onValueChange={(name) => {
        const preset = presetLooks().find(({ label }) => label === name);
        if (preset) applyPresetLook(preset, { settings, onChange, onPreset });
      }}
    >
      {presets.map(name => <RadioGroupItem key={name} value={name} label={name} />)}
    </RadioGroup>
  );
}

export function Intro(actions: PresetActions) {
  return (
    <div className="home-page">
      <div className="home-copy">
        <h1 className="t-display home-title" tabIndex={-1}>One screen. <span>Three presets.</span></h1>
        <p className="t-body-large">Kiso is a React component library. Switch the preset to see how the same store changes, from its type to its tables.</p>
        <CodeBlock code="npm install @momoi-labs/kiso-react" prompt="$" copy="command" />
        <div className="home-actions">
          <Button variant="primary" size="lg" asChild><a href="#components"><LayoutGrid className="icon" aria-hidden="true" />Browse components</a></Button>
          <Link className="home-start" href="#start">Get started<ChevronRight className="icon" aria-hidden="true" /></Link>
        </div>
      </div>
      <div className="home-screen">
        <PresetSwitch {...actions} />
        <StoreOverview />
        <nav className="home-parts" aria-labelledby="home-parts">
          <span id="home-parts" className="t-label muted">On this screen</span>
          <ul>
            {parts.map(({ label, href, icon: Icon }) => (
              <li key={href}><a className="t-label" href={href}><Icon className="icon" aria-hidden="true" />{label}</a></li>
            ))}
          </ul>
        </nav>
      </div>
    </div>
  );
}
