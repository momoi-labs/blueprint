import { useLayoutEffect, useRef, useState, type FormEvent } from "react";
import {
  Alert, AlertContent, AlertDescription, AlertTitle, Badge, Button, Card, CodeBlock, Dialog, DialogBody, DialogClose,
  DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger, FormField, PageHeader,
  PageHeaderTitle, RadioGroup, RadioGroupItem, Switch, Tabs, TabsContent, TabsList, TabsTrigger, Textarea, useToast,
} from "@momoi-labs/kiso-react";
import { CodeXml, FileJson, Monitor, RotateCcw, Smartphone, SquareTerminal, TriangleAlert, Upload } from "lucide-react";
import type { DemoOptions } from "../../../kiso/blocks/react-prototype/src/demo-settings";
import { Accents } from "./accents";
import { PresetComparison, PresetPicker, presetName, suggestedPreset, usePresetPreview } from "./appearance";
import { LookSettings, ProjectModeBar, type LookTab } from "./look-settings";
import type { AppearanceSettings } from "./appearance-settings";
import { projectShareText, readShare } from "./appearance-share";
import { AppearanceShare, demoSchema } from "./appearance-share-ui";
import { AppearanceUsage } from "./appearance-usage";
import { ThemePreview, type Device } from "./layout-examples";
import {
  checkTuiDivergence, exportProjectHtml, exportRustSnippet, importProjectHtml, projectFromSettings,
  sharedProjectSettings, type ProjectConfig,
} from "./project-config";
import { shopPages } from "./templates/shop";
import "./theme-generator.css";

function resolvedTuiMode(theme: string): "light" | "dark" {
  if (theme === "light" || theme === "dark") return theme;
  return typeof window !== "undefined" && window.matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark";
}

function formatProjectJson(config: ProjectConfig, demos: DemoOptions) {
  return JSON.stringify(JSON.parse(projectShareText(config, demos)), null, 2);
}

function presetSummary(look: AppearanceSettings) {
  const paper = look.neutral === "snes" ? "SNES" : look.neutral;
  const pattern = look.backgroundStyle === "momoi-repeat" ? "Momoi repeat" : look.backgroundStyle;
  const corners = look.cornerStyle === "asym" ? "asymmetric" : look.cornerStyle;
  const frame = look.outerBorderStyle !== "inherit" && look.outerBorderStyle !== "none"
    ? `${look.outerBorderStyle} frame`
    : look.outerCornerStyle === "pixel" ? "pixel frame" : `${look.panelFill} panels`;
  return `${look.accent} on ${paper} · ${pattern} · ${corners} corners · ${frame}`;
}

type Comparison = { A: string; B: string; side: "A" | "B"; hidden: boolean; base: AppearanceSettings };

export type ThemeSection = "generator" | "accents";

const sectionHrefs: Record<ThemeSection, string> = { generator: "theme", accents: "accents" };

function openSection(section: ThemeSection) {
  window.location.hash = sectionHrefs[section];
}

export function ThemeGenerator({ section, settings, onChange, onPreset, onReset, demos, onShare, projectConfig, onImport, onClearProject }: {
  section: ThemeSection;
  settings: AppearanceSettings;
  onChange: (patch: Partial<AppearanceSettings>) => void;
  onPreset: (defined: Partial<AppearanceSettings>) => void;
  onReset: () => void;
  demos: DemoOptions;
  onShare: (settings: AppearanceSettings, demos: DemoOptions, project?: ProjectConfig) => void;
  projectConfig: ProjectConfig | null;
  onImport: (config: ProjectConfig, nextSettings: AppearanceSettings, nextDemos: DemoOptions) => void;
  onClearProject: () => void;
}) {
  const [tab, setTab] = useState<LookTab>("look");
  const [page, setPage] = useState("dashboard");
  const [device, setDevice] = useState<Device>("desktop");

  const start = (name: string): Comparison => ({ A: "current", B: name, side: "B", hidden: false, base: settings });
  const [pair, setPair] = useState<Comparison | null>(null);
  if (pair && section !== "generator") setPair(null);
  const comparison = pair?.base === settings ? pair : null;
  const comparing = !!comparison;
  const active = comparison?.[comparison.side];
  const { look, apply } = usePresetPreview({ settings, onChange, onPreset: projectConfig ? onPreset : undefined }, active);
  const hasTui = page.split("/")[0] !== "settings";
  const effectiveDevice = device === "tui" && !hasTui ? "desktop" : device;
  const frame = useRef<HTMLDivElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);
  function stop() {
    setPair(null);
    toggle.current?.focus();
  }
  function changeTab(next: LookTab) {
    setPair(null);
    setTab(next);
  }
  const syncFrame = () => {
    frame.current?.querySelector("iframe")?.contentWindow?.kisoAppearance?.apply(look);
  };
  useLayoutEffect(syncFrame, [look, effectiveDevice]);
  useLayoutEffect(() => {
    if (comparing) toggle.current?.scrollIntoView({ block: "nearest" });
  }, [comparing]);

  const compare = {
    toggle: <label className="gen-compare-toggle t-label">
      <Switch ref={toggle} checked={comparing} onCheckedChange={checked => setPair(checked ? start(suggestedPreset(settings)) : null)} />
      Compare
    </label>,
    controls: comparison && <div className="gen-compare">
      {!comparison.hidden && <>
        {(["A", "B"] as const).map(side => <div className="gen-compare-choice" key={side}>
          <label className="t-label" htmlFor={`preset-${side}`}>Preset {side}</label>
          <PresetPicker id={`preset-${side}`} current="Current look" value={comparison[side]}
            onChange={value => setPair({ ...comparison, [side]: value, side })} />
        </div>)}
        <p role="status" className="t-label">
          <strong>{comparison.side} · {active === "current" ? presetName(settings) : active}</strong><br />
          {presetSummary(look)}
        </p>
      </>}
      <RadioGroup label="Preview" variant="segmented" value={comparison.side}
        onValueChange={side => setPair({ ...comparison, side: side === "A" ? "A" : "B" })}>
        <RadioGroupItem value="A" label="A" />
        <RadioGroupItem value="B" label="B" />
      </RadioGroup>
      <div className="gen-compare-actions">
        <Button size="sm" onClick={() => setPair({ ...comparison, hidden: !comparison.hidden })}>
          {comparison.hidden ? "Show details" : "Hide details"}
        </Button>
        <Button size="sm" variant="primary" disabled={active === "current"} onClick={() => { apply(); stop(); }}>Apply {comparison.side}</Button>
      </div>
    </div>,
  };

  return <>
    <div className="catalog-heading">
      <PageHeader actions={<>
        <Button size="sm" onClick={onReset}><RotateCcw className="icon" aria-hidden="true" />Reset</Button>
        <AppearanceShare settings={settings} demos={demos} onApply={onShare} />
        <ImportDialog onImport={onImport} />
        <Button variant="primary" size="sm" disabled={section === "generator" && tab === "code"} onClick={() => {
          changeTab("code");
          if (section !== "generator") openSection("generator");
        }}><CodeXml className="icon" aria-hidden="true" />Export</Button>
      </>}>
        <PageHeaderTitle tabIndex={-1}>Theme</PageHeaderTitle>
      </PageHeader>
    </div>
    <Tabs className="theme-sections" data-section={section} value={section} onValueChange={value => openSection(value as ThemeSection)}>
      <TabsList aria-label="Theme sections">
        <TabsTrigger value="generator">Generator</TabsTrigger>
        <TabsTrigger value="accents">Accents</TabsTrigger>
      </TabsList>
      <TabsContent value="generator" className="theme-generator">
        <div className="gen-workspace" onKeyDown={event => {
          if (comparison && event.key === "Escape" && !event.defaultPrevented) stop();
        }}>
        <Card className="gen-rail">
          {projectConfig && <ProjectModeBar config={projectConfig} onClear={onClearProject} />}
          <PresetComparison.Provider value={compare}>
            <LookSettings settings={settings} onChange={onChange} onPreset={projectConfig ? onPreset : undefined}
              tab={tab} onTabChange={changeTab} idPrefix="gen"
              phoneHint="Switch the preview to Phone to see the result."
              code={<><ExportPanel settings={settings} demos={demos} projectConfig={projectConfig} device={effectiveDevice} /><AppearanceUsage settings={settings} diagram={demos.diagram} /></>} />
          </PresetComparison.Provider>
        </Card>
        <Card className="gen-preview" role="region" aria-label="Live preview">
          <div className="gen-preview-head">
            <RadioGroup label="Preview page" variant="segmented" value={page.split("/")[0]} onValueChange={setPage}>
              {shopPages.map(([value, label]) => <RadioGroupItem key={value} value={value} label={label} />)}
            </RadioGroup>
            <RadioGroup label="Preview device" variant="segmented" value={effectiveDevice} onValueChange={value => setDevice(value as Device)}>
              <RadioGroupItem value="desktop" label="Desktop" icon={<Monitor className="icon" aria-hidden="true" />} />
              <RadioGroupItem value="phone" label="Phone" icon={<Smartphone className="icon" aria-hidden="true" />} />
              {hasTui && <RadioGroupItem value="tui" label="TUI" icon={<SquareTerminal className="icon" aria-hidden="true" />} />}
            </RadioGroup>
            {(look.borderStyle === "manga" || look.outerBorderStyle === "manga") &&
              <span className="badge-burst"><Badge>Chapter 1</Badge></span>}
          </div>
          <div className="gen-frame" ref={frame} onLoadCapture={syncFrame}>
            <ThemePreview page={page} device={effectiveDevice} accent={look.accent} theme={look.theme} onPage={setPage} />
          </div>
        </Card>
        </div>
      </TabsContent>
      <TabsContent value="accents">
        <Accents />
      </TabsContent>
    </Tabs>
  </>;
}

function ImportDialog({ onImport }: {
  onImport: (config: ProjectConfig, nextSettings: AppearanceSettings, nextDemos: DemoOptions) => void;
}) {
  const notify = useToast();
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [error, setError] = useState("");

  const handleOpenChange = (next: boolean) => {
    setOpen(next);
    if (!next) setError("");
  };

  const announce = (skipped: string[]) => {
    if (skipped.length) {
      notify("warning", `Project imported, ${skipped.length} skipped`, `Skipped: ${skipped.join(", ")}.`);
    } else {
      notify("success", "Project imported");
    }
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    const trimmed = text.trim();
    if (!trimmed) {
      setError("Nothing to import. Paste an <html> tag, JSON config, or share link, then retry.");
      return;
    }
    if (/<html/i.test(trimmed)) {
      const result = importProjectHtml(trimmed, window.kisoAppearance);
      if (!result.config) {
        setError(`${result.error ?? "Could not read HTML."} Paste an <html> tag from index.html, then retry.`);
        return;
      }
      const nextSettings = sharedProjectSettings(result.config, window.kisoAppearance);
      onImport(result.config, nextSettings, {});
      setOpen(false);
      setText("");
      setError("");
      announce(result.skipped);
      return;
    }
    const result = readShare(trimmed, window.kisoAppearance, demoSchema);
    if (!result.settings) {
      setError(`${result.error ?? "Could not read input."} Paste an <html> tag, JSON config, or share link, then retry.`);
      return;
    }
    const config = result.project ?? projectFromSettings(result.settings, result.demos);
    const nextSettings = result.project
      ? sharedProjectSettings(result.project, window.kisoAppearance)
      : result.settings;
    onImport(config, nextSettings, result.demos);
    setOpen(false);
    setText("");
    setError("");
    announce(result.skipped);
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        <Button size="sm"><Upload className="icon" aria-hidden="true" />Import</Button>
      </DialogTrigger>
      <DialogContent>
        <form className="dialog-scroll" onSubmit={handleSubmit}>
          <DialogHeader>
            <DialogTitle>Import project config</DialogTitle>
            <DialogDescription>
              Paste an <code>&lt;html&gt;</code> tag from <code>index.html</code>, a v3/v2/v1 JSON config, or a share link.
            </DialogDescription>
          </DialogHeader>
          <DialogBody>
            <FormField
              label="Project HTML, JSON, or share link"
              hint="Unset attributes stay absent when exported. Phone scripts in <head> are imported too."
              error={error || undefined}
            >
              <Textarea
                className="gen-import-input"
                rows={8}
                value={text}
                onChange={event => {
                  setText(event.target.value);
                  if (error) setError("");
                }}
                placeholder={'<html lang="en" data-accent="cobalt" data-corner-style="rounded">'}
                spellCheck={false}
              />
            </FormField>
          </DialogBody>
          <DialogFooter>
            <DialogClose asChild><Button type="button">Cancel</Button></DialogClose>
            <Button variant="primary" type="submit">Import</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function ExportPanel({ settings, demos, projectConfig, device }: {
  settings: AppearanceSettings;
  demos: DemoOptions;
  projectConfig: ProjectConfig | null;
  device: Device;
}) {
  const activeConfig = projectConfig ?? projectFromSettings(settings, demos);
  const htmlCode = exportProjectHtml(activeConfig);
  const jsonCode = formatProjectJson(activeConfig, demos);
  const showTui = Boolean(projectConfig?.tui) || device === "tui";
  const tuiConfig: ProjectConfig = projectConfig?.tui
    ? projectConfig
    : { ...activeConfig, tui: { accent: settings.accent, mode: resolvedTuiMode(settings.theme) } };
  const rustCode = showTui ? exportRustSnippet(tuiConfig) : null;
  const warnings = projectConfig?.tui ? checkTuiDivergence(projectConfig) : [];

  return <>
    <section className="appearance-section gen-export" aria-labelledby="gen-export-title">
      <h3 id="gen-export-title" className="t-caps"><CodeXml className="icon" aria-hidden="true" />Project HTML</h3>
      <p className="muted t-label">
        {projectConfig
          ? "Only set fields and preserved attributes are written. Unset fields stay absent."
          : <>Put these attributes on the <code>&lt;html&gt;</code> tag of your project's <code>index.html</code>. Phone overrides add a small script.</>}
      </p>
      <CodeBlock code={htmlCode} copy="HTML" wrap />
      <p className="muted t-label gen-row"><Badge>Gallery only</Badge>Light or dark, header width and landing bands stay out. Your project takes light or dark from the reader.</p>
    </section>
    <section className="appearance-section gen-export-json" aria-labelledby="gen-json-title">
      <h3 id="gen-json-title" className="t-caps"><FileJson className="icon" aria-hidden="true" />Config JSON (v3)</h3>
      <p className="muted t-label">Version 3 config separating appearance, structure, and optional TUI settings.</p>
      <CodeBlock code={jsonCode} copy="JSON" wrap />
    </section>
    {showTui && (
      <section className="appearance-section gen-export-rust" aria-labelledby="gen-rust-title">
        <h3 id="gen-rust-title" className="t-caps"><SquareTerminal className="icon" aria-hidden="true" />Rust (tui-kiso)</h3>
        {warnings.length > 0 && (
          <Alert variant="warning">
            <TriangleAlert className="icon" aria-hidden="true" />
            <AlertContent>
              <AlertTitle>Web and TUI settings diverge</AlertTitle>
              {warnings.length === 1
                ? <AlertDescription>{warnings[0]}</AlertDescription>
                : <div className="alert-body"><ul className="gen-warnings">{warnings.map(warning => <li key={warning}>{warning}</li>)}</ul></div>}
            </AlertContent>
          </Alert>
        )}
        {rustCode
          ? <CodeBlock code={rustCode} copy="Rust" wrap />
          : <p className="muted t-label">No tui-kiso snippet matches the current TUI accent.</p>}
      </section>
    )}
  </>;
}
