import { useRef, useState, type ReactNode } from "react";
import {
  Badge,
  Button,
  EmptyState,
  EmptyStateDescription,
  EmptyStateTitle,
  Input,
  PageHeader,
  PageHeaderTitle,
  RadioGroup,
  RadioGroupItem,
  Search,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  SettingsFilterBar,
  SettingsOriginAction,
  SettingsRow,
  SettingsSection,
  SettingsSplit,
  SettingsSwitchLabel,
  Switch,
} from "@momoi-labs/kiso-react";
import { shopDefaults, type ShopSettings } from "./shop-data";

type Key = keyof ShopSettings;

const sections = [
  { id: "storefront", title: "Storefront", description: "Public availability and catalog host shown on monthly reports.",
    keywords: "shop open closed storefront domain url availability status", keys: ["shopOpen", "domain"] },
  { id: "inventory", title: "Inventory & alerts", description: "Default reorder threshold and back-office warning indicators.",
    keywords: "stock reorder threshold restock dot sidebar alert cache degraded redis", keys: ["reorder", "restockDot", "degradedAlerts"] },
  { id: "shipping", title: "Shipping & reports", description: "On-time delivery target and daily midnight cutoff used in reports.",
    keywords: "shipping sla target working days timezone utc report cutoff", keys: ["onTimeTarget", "workingDays", "timezone"] },
  { id: "appearance", title: "Appearance", description: "Saved locally in this browser and applied immediately.",
    keywords: "display width layout console auto theme dark light system", keys: ["consoleWidth"] },
] as const satisfies readonly { id: string; title: string; description: string; keywords: string; keys: readonly Key[] }[];

const targets = ["90", "95", "98"];
const windows = [["1", "1 working day"], ["2", "2 working days"], ["3", "3 working days"]];
const zones = ["UTC", "America/Sao_Paulo", "Asia/Tokyo"];
const widths = [["auto", "Auto"], ["50", "50%"], ["75", "75%"], ["100", "100%"]];
const themes = [["system", "System"], ["light", "Light"], ["dark", "Dark"]];

export function SettingsLayout({ settings, onChange, theme, onThemeChange }: {
  settings: ShopSettings;
  onChange: (next: ShopSettings) => void;
  theme: string;
  onThemeChange: (theme: string) => void;
}) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<"all" | "changed">("all");
  const [domain, setDomain] = useState(settings.domain);
  const [reorder, setReorder] = useState(settings.reorder);
  const search = useRef<HTMLInputElement>(null);

  const set = <K extends Key>(key: K, value: ShopSettings[K]) => onChange({ ...settings, [key]: value });
  const reset = (key: Key) => {
    if (key === "domain") setDomain(shopDefaults.domain);
    if (key === "reorder") setReorder(shopDefaults.reorder);
    set(key, shopDefaults[key]);
  };
  const saveReorder = () => {
    const next = reorder === "" ? shopDefaults.reorder : String(Number(reorder));
    setReorder(next);
    set("reorder", next);
  };
  const changed = (key: Key) => settings[key] !== shopDefaults[key];
  const themeChanged = theme !== "system";
  const sectionChanged = (section: (typeof sections)[number]) => section.keys.some(changed) || (section.id === "appearance" && themeChanged);
  const changedCount = sections.filter(sectionChanged).length;
  const needle = query.trim().toLowerCase();
  const visible = sections.filter(section =>
    (filter === "all" || sectionChanged(section))
    && (!needle || `${section.title} ${section.description} ${section.keywords}`.toLowerCase().includes(needle)));

  const originOf = (text: string, isChanged: boolean, onReset: () => void) => (
    <>
      <span>Default: {text}</span>
      {isChanged && <>
        <Badge variant="neutral">Changed</Badge>
        <SettingsOriginAction onClick={onReset}>Reset to default</SettingsOriginAction>
      </>}
    </>
  );
  const origin = (key: Key, text: string) => originOf(text, changed(key), () => reset(key));
  const toggle = (key: "shopOpen" | "restockDot" | "degradedAlerts", on: string, off: string) => (ids: { titleId: string; descriptionId?: string }) => (
    <label className="settings-switch">
      <Switch checked={settings[key]} onCheckedChange={value => set(key, value)}
        aria-labelledby={ids.titleId} aria-describedby={ids.descriptionId} />
      <SettingsSwitchLabel checked={settings[key]} onLabel={on} offLabel={off} />
    </label>
  );
  const save = (dirty: boolean, onSave: () => void): ReactNode =>
    dirty ? <Button type="button" size="sm" variant="primary" onClick={onSave}>Save</Button> : undefined;

  const rows: Record<(typeof sections)[number]["id"], ReactNode> = {
    storefront: <>
      <SettingsRow title="Shop status" description="Close the storefront during stocktakes. Updates the topbar status badge immediately."
        origin={origin("shopOpen", "Open")} control={toggle("shopOpen", "Open", "Closed")} />
      <SettingsRow title="Storefront domain" description="Public origin routed to shop-web and printed on monthly reports."
        origin={origin("domain", shopDefaults.domain)}
        control={ids => (
          <form className="settings-inline" onSubmit={event => { event.preventDefault(); set("domain", domain.trim() || shopDefaults.domain); }}>
            <Input type="url" className="mono" value={domain} onChange={event => setDomain(event.target.value)}
              aria-labelledby={ids.titleId} aria-describedby={ids.descriptionId} autoComplete="off" spellCheck={false} />
            {domain.trim() !== settings.domain && <Button type="submit" size="sm" variant="primary">Save</Button>}
          </form>
        )} />
    </>,
    inventory: <>
      <SettingsRow title="Default reorder threshold" description="Pre-filled reorder point for newly created products."
        origin={origin("reorder", `${shopDefaults.reorder} units`)}
        control={ids => (
          <div className="settings-inline">
            <div className="field-control settings-number">
              <Input className="mono" inputMode="numeric" value={reorder} autoComplete="off"
                onChange={event => setReorder(event.target.value.replace(/\D/g, ""))}
                onKeyDown={event => { if (event.key === "Enter" && reorder !== settings.reorder) saveReorder(); }}
                aria-labelledby={ids.titleId} aria-describedby={ids.descriptionId} />
              <span className="field-suffix">units</span>
            </div>
            {save(reorder !== settings.reorder, saveReorder)}
          </div>
        )} />
      <SettingsRow title="Sidebar restock indicator" description="Show the amber dot beside Products when any item is at or below its reorder point."
        origin={origin("restockDot", "On")} control={toggle("restockDot", "On", "Off")} />
      <SettingsRow title="Degraded service alerts" description="Highlight unhealthy nodes in Shop systems and alert operators."
        badges={<Badge variant="danger">shop-cache failing</Badge>}
        origin={origin("degradedAlerts", "On")} control={toggle("degradedAlerts", "On", "Off")} />
    </>,
    shipping: <>
      <SettingsRow title="On-time shipping target" description="Goal compared against actual performance in Overview, Charts and monthly reports."
        origin={origin("onTimeTarget", `${shopDefaults.onTimeTarget}%`)}
        control={ids => (
          <RadioGroup variant="segmented" label={<span className="sr-only">On-time shipping target</span>} aria-describedby={ids.descriptionId}
            value={settings.onTimeTarget} onValueChange={value => set("onTimeTarget", value)}>
            {targets.map(value => <RadioGroupItem key={value} value={value} label={`${value}%`} />)}
          </RadioGroup>
        )} />
      <SettingsRow title="Working days window" description="An order counts as on time when it ships within this window."
        origin={origin("workingDays", "2 working days")}
        control={ids => (
          <Select value={settings.workingDays} onValueChange={value => set("workingDays", value)}>
            <SelectTrigger aria-labelledby={ids.titleId}><SelectValue /></SelectTrigger>
            <SelectContent>{windows.map(([value, label]) => <SelectItem key={value} value={value}>{label}</SelectItem>)}</SelectContent>
          </Select>
        )} />
      <SettingsRow title="Report cutoff timezone" description="Daily midnight rollup timezone documented in each monthly report's Method section."
        origin={origin("timezone", shopDefaults.timezone)}
        control={ids => (
          <Select value={settings.timezone} onValueChange={value => set("timezone", value)}>
            <SelectTrigger aria-labelledby={ids.titleId}><SelectValue /></SelectTrigger>
            <SelectContent>{zones.map(zone => <SelectItem key={zone} value={zone}>{zone}</SelectItem>)}</SelectContent>
          </Select>
        )} />
    </>,
    appearance: <>
      <SettingsRow title="Console width" controlLayout="stack"
        description="Auto adapts to your monitor. 50% keeps a compact frame, 75% uses three quarters, and 100% fills the window. Saved in this browser."
        origin={origin("consoleWidth", "Auto")}
        control={ids => (
          <RadioGroup variant="segmented" label={<span className="sr-only">Console width</span>} aria-describedby={ids.descriptionId}
            value={settings.consoleWidth} onValueChange={value => set("consoleWidth", value)}>
            {widths.map(([value, label]) => <RadioGroupItem key={value} value={value} label={label} />)}
          </RadioGroup>
        )} />
      <SettingsRow title="Theme" description="Local and instant. Also available from the account menu in the topbar."
        origin={originOf("System", themeChanged, () => onThemeChange("system"))}
        control={ids => (
          <RadioGroup variant="segmented" label={<span className="sr-only">Theme</span>} aria-describedby={ids.descriptionId}
            value={theme} onValueChange={onThemeChange}>
            {themes.map(([value, label]) => <RadioGroupItem key={value} value={value} label={label} />)}
          </RadioGroup>
        )} />
    </>,
  };

  const searching = needle !== "";
  return (
    <>
      <div className="settings-head">
        <PageHeader actions={<span className="t-label muted">{visible.length} of {sections.length} sections</span>}>
          <PageHeaderTitle>Settings</PageHeaderTitle>
        </PageHeader>
        <SettingsFilterBar>
          <Search ref={search} aria-label="Search settings" placeholder="Search settings (e.g. storefront, shipping, alerts, width)…"
            value={query} onChange={event => setQuery(event.target.value)} />
          <div className="btn-group" role="group" aria-label="Show">
            <Button type="button" size="sm" aria-pressed={filter === "all"} onClick={() => setFilter("all")}>
              <span>All</span><span className="muted settings-filter-count">{sections.length}</span>
            </Button>
            <Button type="button" size="sm" aria-pressed={filter === "changed"} onClick={() => setFilter("changed")}>
              <span>Changed</span><span className="muted settings-filter-count">{changedCount}</span>
            </Button>
          </div>
          {(searching || filter === "changed") && (
            <Button type="button" size="sm" variant="ghost" onClick={() => { setQuery(""); setFilter("all"); search.current?.focus(); }}>
              {searching ? "Clear filters" : "Show all settings"}
            </Button>
          )}
        </SettingsFilterBar>
      </div>
      {visible.length === 0 ? (
        <EmptyState variant="no-results" role="status">
          <EmptyStateTitle>{searching ? `No settings match “${query.trim()}”` : "No changed settings"}</EmptyStateTitle>
          <EmptyStateDescription>
            {searching
              ? filter === "changed" ? "Search is limited to settings changed from default." : "Try another keyword or clear the filters."
              : "All settings currently use their defaults."}
          </EmptyStateDescription>
        </EmptyState>
      ) : (
        <SettingsSplit>
          {visible.map(section => (
            <SettingsSection key={section.id} headingLevel="h2" reserveMeta={false} title={section.title} description={section.description}>
              {rows[section.id]}
            </SettingsSection>
          ))}
        </SettingsSplit>
      )}
    </>
  );
}
