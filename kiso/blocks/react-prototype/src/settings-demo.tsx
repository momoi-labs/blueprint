import { useState } from "react";
import { Bell, Database, Server } from "lucide-react";
import {
  Badge, Button, FormField, Input, Search, SettingsFilterBar, SettingsLayout, SettingsRow, SettingsRowActions,
  SettingsSection, SettingsSplit, SettingsSwitchLabel, SettingsTableRow, SettingsTableSection, Switch,
  type SettingsNavSection,
} from "@momoi-labs/kiso-react";

const sections: SettingsNavSection[] = [
  { id: "settings-general", title: "General", icon: <Server />, items: [{ id: "settings-host", title: "Host" }] },
  { id: "settings-alerts", title: "Alerts", icon: <Bell />, badge: 3 },
  { id: "settings-data", title: "Databases", icon: <Database /> },
];

const parameters = [
  { name: "shared_buffers", value: "4GB", detail: "25% of memory is a safe start." },
  { name: "work_mem", value: "64MB", detail: "Per sort or hash, per query node." },
  { name: "effective_cache_size", value: "12GB", detail: "Planner hint, not an allocation." },
];

export function SettingsDemo() {
  const [watermark, setWatermark] = useState(true);
  const [numbers, setNumbers] = useState(false);
  const [section, setSection] = useState("settings-general");
  const [updates, setUpdates] = useState(true);
  const [alerts, setAlerts] = useState(true);
  const [backups, setBackups] = useState(false);
  const [preview, setPreview] = useState(false);
  const [query, setQuery] = useState("");
  const shown = parameters.filter(parameter => parameter.name.includes(query.trim().toLowerCase()));
  const changed = watermark ? "" : "1 changed here";
  return <div className="stack">
    <SettingsSplit>
      <SettingsSection title="PDF output" description="How exported guides look." meta={changed}>
        <SettingsRow title="Watermark" description="Stamp the student name on every page." badges={<Badge>PDF</Badge>}
          control={ids => <>
            <SettingsSwitchLabel checked={watermark} onLabel="Enabled" offLabel="Disabled" />
            <Switch checked={watermark} onCheckedChange={setWatermark} aria-labelledby={ids.titleId} />
          </>}
          actions={<Button variant="ghost" size="sm">Lock</Button>}
          active={watermark}
          footer={<SettingsRowActions status={watermark ? "Saved" : "Off, kept for later"}>
            <Button size="sm" disabled={!watermark}>Reset</Button>
            <Button size="sm" variant="primary" disabled={!watermark}>Save</Button>
          </SettingsRowActions>}>
          <FormField label="Watermark text"><Input defaultValue="{nome} · {email}" /></FormField>
        </SettingsRow>
        <SettingsRow title="Page numbers" description="Show n of N in the footer." whenInactive="hide" active={numbers}
          control={ids => <Switch checked={numbers} onCheckedChange={setNumbers} aria-labelledby={ids.titleId} />}>
          <FormField label="Format"><Input defaultValue="{n} / {N}" /></FormField>
        </SettingsRow>
      </SettingsSection>
    </SettingsSplit>
    <SettingsLayout variant="sidebar" sections={sections} activeSection={section} onSectionChange={setSection}>
      {section === "settings-general" && <SettingsSection id="settings-host" title="Host" description="Where apps run.">
        <SettingsRow title="Automatic updates"
          control={ids => <Switch checked={updates} onCheckedChange={setUpdates} aria-labelledby={ids.titleId} />} />
      </SettingsSection>}
      {section === "settings-alerts" && <SettingsSection title="Alerts" description="Who hears about failures.">
        <SettingsRow title="Email on failed deploy"
          control={ids => <Switch checked={alerts} onCheckedChange={setAlerts} aria-labelledby={ids.titleId} />} />
      </SettingsSection>}
      {section === "settings-data" && <SettingsSection title="Databases" description="Managed Postgres clusters.">
        <SettingsRow title="Nightly backups"
          control={ids => <Switch checked={backups} onCheckedChange={setBackups} aria-labelledby={ids.titleId} />} />
      </SettingsSection>}
    </SettingsLayout>
    <SettingsLayout variant="table" asideOpen={preview}
      filter={<SettingsFilterBar>
        <Search aria-label="Filter parameters" placeholder="Filter parameters" value={query} onChange={event => setQuery(event.target.value)} />
        <Button onClick={() => setPreview(!preview)}>{preview ? "Hide preview" : "Show preview"}</Button>
      </SettingsFilterBar>}
      aside={<pre>shared_buffers = 4GB</pre>}>
      <SettingsTableSection title="Memory" columns={["Parameter", "Value"]}>
        {shown.map(parameter => <SettingsTableRow key={parameter.name} name={parameter.name} cells={[parameter.value]} detail={parameter.detail} />)}
      </SettingsTableSection>
    </SettingsLayout>
  </div>;
}
