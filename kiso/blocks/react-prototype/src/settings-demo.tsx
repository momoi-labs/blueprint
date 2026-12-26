import { useRef, useState } from "react";
import { flushSync } from "react-dom";
import { Bell, Database, Server } from "lucide-react";
import {
  Badge, Button, Dialog, DialogBody, DialogClose, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger,
  EmptyState, EmptyStateActions, EmptyStateDescription, EmptyStateTitle, FormField, Input, Search, SettingsDialogContent,
  SettingsFilterBar, SettingsLayout, SettingsOriginAction, SettingsRow, SettingsRowActions, SettingsSection, SettingsSplit, SettingsSwitchLabel, SettingsTableRow, SettingsTableSection, Switch,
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

type ProjectSetting = { id: string; title: string; description: string; inherited: boolean | number };
type ProjectSettingValues = Record<string, boolean | number>;

const projectSections: { title: string; description: string; settings: ProjectSetting[] }[] = [
  { title: "Access", description: "Who can open the project.", settings: [
    { id: "guests", title: "Guest links", description: "Let people without an account open a shared page.", inherited: true },
    { id: "link-days", title: "Guest link lifetime", description: "Days until a new link stops working.", inherited: 3 },
    { id: "extend", title: "Extend a link", description: "Let members add days to a link that is still open.", inherited: true },
  ] },
  { title: "Deploys", description: "How changes reach production.", settings: [
    { id: "auto-deploy", title: "Deploy on merge", description: "Start a deploy when the main branch changes.", inherited: true },
    { id: "approval", title: "Require approval", description: "Wait for a second person before each production deploy.", inherited: false },
    { id: "releases", title: "Releases to keep", description: "Older releases are removed and cannot be restored.", inherited: 10 },
  ] },
  { title: "Previews", description: "Temporary copies of a branch.", settings: [
    { id: "previews", title: "Preview deploys", description: "Create a copy of the project for each pull request.", inherited: true },
    { id: "preview-days", title: "Preview lifetime", description: "Days without a visit before a preview is removed.", inherited: 7 },
    { id: "preview-data", title: "Copy production data", description: "Fill each preview with last night's backup.", inherited: false },
  ] },
  { title: "Notifications", description: "What the team hears about.", settings: [
    { id: "failed", title: "Failed deploys", description: "Email the person who started the deploy.", inherited: true },
    { id: "digest", title: "Weekly summary", description: "Send deploys, errors and usage every Monday.", inherited: false },
  ] },
];
const projectSettings = projectSections.flatMap(section => section.settings);
const initialValues: ProjectSettingValues = { "link-days": 7, extend: false, approval: true };
const valueLabel = (value: boolean | number) => typeof value === "number" ? String(value) : value ? "On" : "Off";

function ProjectSettingRow({ setting, value, onChange, onRestore }: {
  setting: ProjectSetting; value?: boolean | number; onChange: (value: boolean | number) => void; onRestore: () => void;
}) {
  const changed = value !== undefined;
  const current = value ?? setting.inherited;
  return <SettingsRow data-setting={setting.id} title={setting.title} description={setting.description}
    badges={<Badge variant="warning" data-active={changed}>Changed here</Badge>}
    origin={changed
      ? <><span>Workspace default: {valueLabel(setting.inherited)}</span>
        <SettingsOriginAction onClick={onRestore} aria-label={`Restore ${setting.title}`}>Restore</SettingsOriginAction></>
      : "Workspace default"}
    control={ids => <span className="settings-row-control">
      {typeof current === "number"
        ? <Input className="settings-demo-number" type="number" min={1} max={90} value={current} aria-labelledby={ids.titleId}
          aria-describedby={ids.descriptionId} onChange={event => event.target.valueAsNumber > 0 && onChange(event.target.valueAsNumber)} />
        : <><SettingsSwitchLabel checked={current} onLabel="On" offLabel="Off" />
          <Switch checked={current} onCheckedChange={onChange} aria-labelledby={ids.titleId} aria-describedby={ids.descriptionId} /></>}
    </span>} />;
}

function ProjectSettingsDialog() {
  const [values, setValues] = useState(initialValues);
  const [query, setQuery] = useState("");
  const [onlyChanged, setOnlyChanged] = useState(false);
  const search = useRef<HTMLInputElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const changedCount = Object.keys(values).length;
  const needle = query.trim().toLowerCase();
  const matches = (setting: ProjectSetting) => (!onlyChanged || setting.id in values)
    && `${setting.title} ${setting.description}`.toLowerCase().includes(needle);
  const shown = projectSections.map(section => ({ ...section, settings: section.settings.filter(matches) }))
    .filter(section => section.settings.length > 0);
  const shownCount = shown.reduce((count, section) => count + section.settings.length, 0);
  const restore = (setting: ProjectSetting) => {
    const ids = shown.flatMap(section => section.settings.map(({ id }) => id));
    const position = ids.indexOf(setting.id);
    const target = onlyChanged ? ids[position + 1] ?? ids[position - 1] : setting.id;
    flushSync(() => setValues(({ [setting.id]: _, ...rest }) => rest));
    const control = target && body.current?.querySelector<HTMLElement>(`[data-setting="${target}"] .settings-row-control :is(button, input)`);
    (control || search.current)?.focus();
  };
  const setValue = (setting: ProjectSetting, value: boolean | number) => typeof value === "boolean" && value === setting.inherited
    ? restore(setting)
    : setValues(previous => ({ ...previous, [setting.id]: value }));
  const clear = () => { setQuery(""); setOnlyChanged(false); search.current?.focus(); };
  return <Dialog>
    <DialogTrigger asChild><Button>Open project settings</Button></DialogTrigger>
    <SettingsDialogContent>
      <DialogHeader>
        <DialogTitle>Project settings</DialogTitle>
        <DialogDescription>What you change here applies to this project only.</DialogDescription>
        <SettingsFilterBar>
          <Search ref={search} aria-label="Filter settings" placeholder="Filter settings" value={query} onChange={event => setQuery(event.target.value)} />
          <div className="btn-group" role="group" aria-label="Show">
            <Button size="sm" aria-pressed={!onlyChanged} onClick={() => setOnlyChanged(false)}>All {projectSettings.length}</Button>
            <Button size="sm" aria-pressed={onlyChanged} onClick={() => setOnlyChanged(true)}>Changed {changedCount}</Button>
          </div>
        </SettingsFilterBar>
      </DialogHeader>
      <DialogBody ref={body}>
        {shownCount === 0
          ? <EmptyState variant="no-results" size="sm">
            <EmptyStateTitle>No settings found</EmptyStateTitle>
            <EmptyStateDescription>Nothing matches this filter.</EmptyStateDescription>
            <EmptyStateActions><Button size="sm" onClick={clear}>Clear filter</Button></EmptyStateActions>
          </EmptyState>
          : <SettingsSplit>
            {shown.map(section => <SettingsSection key={section.title} title={section.title} description={section.description} framed={false} reserveMeta={false}>
              {section.settings.map(setting => <ProjectSettingRow key={setting.id} setting={setting} value={values[setting.id]}
                onChange={value => setValue(setting, value)} onRestore={() => restore(setting)} />)}
            </SettingsSection>)}
          </SettingsSplit>}
      </DialogBody>
      <DialogFooter>
        <SettingsRowActions status={`${shownCount} of ${projectSettings.length} settings`}>
          <DialogClose asChild><Button size="sm">Close</Button></DialogClose>
        </SettingsRowActions>
      </DialogFooter>
    </SettingsDialogContent>
  </Dialog>;
}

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
    <div><ProjectSettingsDialog /></div>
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
