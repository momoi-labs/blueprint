import { useState } from "react";
import { ChevronLeft, ChevronRight, Monitor, Palette, Bell, Wifi, Lock } from "lucide-react";
import {
  Button,
  Input,
  Navigation,
  NavigationGroup,
  NavigationLink,
  SettingsRow,
  SettingsSection,
  Sidebar,
  SidebarBody,
  SidebarHeader,
  Switch,
  Slider,
  Stepper,
  Kbd,
  KbdGroup,
} from "@momoi-labs/kiso-react";

const groups = [
  [{ id: "wifi", label: "Wi-Fi", icon: Wifi }, { id: "notifications", label: "Notifications", icon: Bell }],
  [{ id: "appearance", label: "Appearance", icon: Palette }, { id: "displays", label: "Displays", icon: Monitor }, { id: "privacy", label: "Privacy & Security", icon: Lock }],
];

export function ArestaSettingsPreview({ theme }: { theme: "light" | "dark" }) {
  const [history, setHistory] = useState({ stack: ["appearance"], index: 0 });
  const [query, setQuery] = useState("");
  const [reduce, setReduce] = useState(false);
  const [tint, setTint] = useState(true);
  const [opacity, setOpacity] = useState(90);
  const [border, setBorder] = useState(2);
  const current = history.stack[history.index];
  const label = groups.flat().find((item) => item.id === current)?.label;
  const needle = query.trim().toLowerCase();
  const visible = groups.map((items) => items.filter((item) => item.label.toLowerCase().includes(needle))).filter((items) => items.length > 0);
  const open = (id: string) => {
    if (id === current) return;
    setHistory(({ stack, index }) => ({ stack: [...stack.slice(0, index + 1), id], index: index + 1 }));
  };
  const step = (delta: number) => setHistory(({ stack, index }) => ({ stack, index: Math.min(stack.length - 1, Math.max(0, index + delta)) }));
  return (
    <div className="aresta-preview" data-theme={theme} data-accent="aresta" data-neutral="aresta" data-visual-style="aresta" style={{ colorScheme: theme }} aria-label={`Aresta settings, ${theme}`} role="group">
      <Sidebar className="aresta-preview-sidebar">
        <SidebarHeader><Input type="search" placeholder="Search" aria-label="Search settings" value={query} onChange={(event) => setQuery(event.target.value)} /></SidebarHeader>
        <SidebarBody>
          <Navigation aria-label="Settings">
            {visible.map((items) => (
              <NavigationGroup key={items[0].id}>
                {items.map(({ id, label: name, icon: Icon }) => (
                  <NavigationLink key={id} href={`#${id}`} active={current === id} onClick={(event) => { event.preventDefault(); open(id); }}>
                    <span className="aresta-icon-badge"><Icon size={14} aria-hidden /></span>{name}
                  </NavigationLink>
                ))}
              </NavigationGroup>
            ))}
          </Navigation>
          {visible.length === 0 ? <p className="t-metadata muted">No results</p> : null}
        </SidebarBody>
      </Sidebar>
      <div className="aresta-preview-main">
        <header className="aresta-preview-header">
          <span className="aresta-history">
            <Button variant="ghost" size="sm" aria-label="Back" disabled={history.index === 0} onClick={() => step(-1)}><ChevronLeft size={16} aria-hidden /></Button>
            <Button variant="ghost" size="sm" aria-label="Forward" disabled={history.index === history.stack.length - 1} onClick={() => step(1)}><ChevronRight size={16} aria-hidden /></Button>
          </span>
          <h3 className="t-h3">{label}</h3>
        </header>
        <SettingsSection title="Theme" note="Follows the Omarchy theme when one is installed.">
          <SettingsRow title="Reduce motion" control={({ titleId }) => <Switch aria-labelledby={titleId} checked={reduce} onCheckedChange={setReduce} />} />
          <SettingsRow title="Tint window background" control={({ titleId }) => <Switch aria-labelledby={titleId} checked={tint} onCheckedChange={setTint} />} />
        </SettingsSection>
        <SettingsSection title="Windows">
          <SettingsRow title="Window opacity" controlLayout="stack" control={<Slider className="aresta-preview-slider" value={opacity} min={50} max={100} unit="%" showValue accessibilityLabel="Window opacity" onValueChange={setOpacity} />} />
          <SettingsRow title="Border width" control={<Stepper value={border} min={0} max={4} unit="px" accessibilityLabel="Border width" onValueChange={setBorder} />} />
          <SettingsRow title="Close window" controlLayout="stack" control={<span className="aresta-preview-keys"><KbdGroup keys={["Super", "W"]} /><Kbd>Esc</Kbd></span>} />
          <SettingsRow title="Blur behind windows" active={false} control={({ titleId }) => <Switch aria-labelledby={titleId} checked={false} disabled />}>
            <span className="t-metadata">Needs a compositor with blur support.</span>
          </SettingsRow>
        </SettingsSection>
      </div>
    </div>
  );
}
