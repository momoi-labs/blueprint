import { useCallback, useEffect, useMemo, useState, type Dispatch, type ReactNode, type SetStateAction } from "react";
import { AppShellPanel, Button, Dot, Drawer, DrawerContent, DrawerTitle, Link } from "@momoi-labs/kiso-react";
import { DemoOptionsContext, DemoPairingContext, type DemoChoiceProps, type DemoOptions } from "../../../kiso/blocks/react-prototype/src/demo-settings";
import { animateGalleryPanels } from "../../../kiso/blocks/react-prototype/src/gallery-motion";
import { useNarrow } from "../../../kiso/blocks/react-prototype/src/use-narrow";
import { presetName } from "./appearance";
import { LookSettings, ProjectModeBar, type LookTab } from "./look-settings";
import type { AppearanceSettings } from "./appearance-settings";
import type { ProjectConfig } from "./project-config";

const focusOpener = () => document.querySelector<HTMLElement>(".look-chip")?.focus();

export function GallerySettings({ children, settings, onChange, onPreset, projectConfig, onClearProject, demos, onDemosChange, lookDisabled = false, lookNote }: {
  children: (panel: ReactNode, chip: ReactNode) => ReactNode;
  lookDisabled?: boolean;
  lookNote?: string;
  settings: AppearanceSettings;
  onChange: (patch: Partial<AppearanceSettings>) => void;
  onPreset?: (defined: Partial<AppearanceSettings>) => void;
  projectConfig?: ProjectConfig | null;
  onClearProject?: () => void;
  demos: DemoOptions;
  onDemosChange: Dispatch<SetStateAction<DemoOptions>>;
}) {
  const [requested, setOpen] = useState(false);
  const [lookTab, setLookTab] = useState<LookTab>("look");
  const open = requested && !lookDisabled;
  const [desktop, setDesktop] = useState(() => matchMedia("(min-width: 1200px)").matches);
  const toggle = (next: boolean) => {
    if (desktop) animateGalleryPanels(".gallery-settings-panel", () => setOpen(next));
    else setOpen(next);
  };
  const narrow = useNarrow();
  const onPage = <T extends string>(own: T, phone: "inherit" | T) => narrow && phone !== "inherit" ? phone : own;
  const pageBorder = onPage(settings.borderStyle, settings.phoneBorderStyle);
  const pageCorner = onPage(settings.cornerStyle, settings.phoneCornerStyle);
  const pageMarks = onPage(settings.cornerMarks, settings.phoneCornerMarks);
  const pageShadow = onPage(settings.shadowStyle, settings.phoneShadowStyle);
  const pageBackground = settings.diagramBackgroundStyle !== "inherit" ? settings.diagramBackgroundStyle
    : onPage(settings.backgroundStyle, settings.phoneBackgroundStyle);
  // The same pairing rules as the Main style section, against the values the
  // nodes will take: the demo's own choice, or the page's when inherited.
  const unavailable = useCallback(({ kind, options, with: other }: DemoChoiceProps) => {
    const border = other?.border ?? pageBorder;
    const corner = other?.corner ?? pageCorner;
    const elevated = (other?.shadow ?? pageShadow) === "auto";
    const marked = settings.markScope !== "outer" && (other?.marks ?? pageMarks) !== "none";
    const drawsNothing = (kind === "marks" && (border === "none" || settings.markScope === "outer"))
      || (kind === "shadow" && (settings.frameScope === "outer" || (settings.shadowScope !== "all" && !elevated)))
      || (kind === "size" && (corner === "square" || (corner === "pixel" && ["manga", "brush"].includes(border))))
      || (kind === "strength" && (other?.background ?? pageBackground) === "solid");
    if (drawsNothing) return options.map(([key]) => key);
    const pixelBorder = (value: string) => ["solid", "none", "manga", "brush"].includes(value);
    return options.map(([key]) => key).filter(key =>
      (kind === "marks" && ((key === "arcs" && (["manga", "brush"].includes(border) || corner === "pixel")) || (key === "brackets" && border === "brush")))
      || (kind === "corner" && key === "pixel" && !["solid", "none"].includes(border))
      || (kind === "border" && corner === "pixel" && !pixelBorder(key))
      || (kind === "border" && key === "offset" && !elevated && (!marked || settings.markClearance === "sheet")));
  }, [pageBorder, pageCorner, pageMarks, pageShadow, pageBackground, settings.frameScope, settings.markScope, settings.shadowScope, settings.markClearance]);
  // Demo options live here, so Share carries them. Unset drops the key.
  const setOptions = useCallback((scope: string, patch: Record<string, string | undefined>) => {
    if (scope === "header") {
      onChange({
        ...(patch.variant ? { headerVariant: patch.variant as AppearanceSettings["headerVariant"] } : {}),
        ...(patch.size ? { headerSize: patch.size as AppearanceSettings["headerSize"] } : {}),
      });
      return;
    }
    onDemosChange(current => {
      const next = { ...current[scope], ...patch };
      for (const key of Object.keys(next)) if (next[key] === undefined) delete next[key];
      return { ...current, [scope]: next as Record<string, string> };
    });
  }, [onDemosChange, onChange]);
  const optionsContext = useMemo(() => ({ options: { ...demos, header: { variant: settings.headerVariant, size: settings.headerSize } }, setOptions, look: { cornerStyle: pageCorner, cornerSize: settings.cornerSize } }), [demos, setOptions, settings.headerVariant, settings.headerSize, pageCorner, settings.cornerSize]);

  useEffect(() => {
    const media = matchMedia("(min-width: 1200px)");
    const update = () => setDesktop(media.matches);
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    if (!desktop || !open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || event.defaultPrevented) return;
      if (!(event.target instanceof Node) || !document.getElementById("gallery-settings")?.contains(event.target)) return;
      animateGalleryPanels(".gallery-settings-panel", () => setOpen(false));
      focusOpener();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [desktop, open]);

  function close() {
    if (!desktop) return setOpen(false);
    animateGalleryPanels(".gallery-settings-panel", () => setOpen(false));
    focusOpener();
  }
  const closeButton = <Button size="sm" variant="ghost" onClick={close} aria-label="Close look">Close</Button>;
  const controls = (
    <div className="gallery-look" role="region" aria-label="Look list">
      {projectConfig && onClearProject && <ProjectModeBar config={projectConfig} onClear={onClearProject} className="gallery-look-project" />}
      {lookNote && <p className="muted t-label gallery-look-note">{lookNote}</p>}
      <LookSettings settings={settings} onChange={onChange} onPreset={projectConfig ? onPreset : undefined} tab={lookTab} onTabChange={setLookTab} idPrefix="look" variant="stacked"
        phoneHint="Layouts > Phone shows the result." />
      <p className="gallery-look-more"><Link href="#theme" onClick={() => { if (!desktop) setOpen(false); }}>Preview and export</Link></p>
    </div>
  );
  const chip = <Button size="sm" className="look-chip" aria-label={`Look: ${presetName(settings)}`} title="Change the look"
    aria-expanded={open} aria-controls="gallery-settings" onClick={() => toggle(!open)}>
    <Dot className="look-chip-dot" /><span className="look-chip-name">{presetName(settings)}</span>
  </Button>;

  const panel = desktop ? <AppShellPanel id="gallery-settings" className="gallery-settings-panel appearance-controls" hidden={!open}
    aria-labelledby="gallery-settings-title">
    <div className="gallery-settings-heading">
      <h2 id="gallery-settings-title" className="t-h3">Look</h2>
      {closeButton}
    </div>
    {open && controls}
  </AppShellPanel> : null;

  return <DemoOptionsContext.Provider value={optionsContext}><DemoPairingContext.Provider value={unavailable}>
    <Drawer open={!desktop && open} onOpenChange={setOpen}>
      {children(panel, chip)}
      {!desktop && <DrawerContent id="gallery-settings" placement="side" className="gallery-settings-drawer appearance-controls" aria-describedby={undefined}
        onCloseAutoFocus={event => { event.preventDefault(); focusOpener(); }}>
        <div className="gallery-settings-heading">
          <DrawerTitle>Look</DrawerTitle>
          {closeButton}
        </div>
        {controls}
      </DrawerContent>}
    </Drawer>
  </DemoPairingContext.Provider></DemoOptionsContext.Provider>;
}
