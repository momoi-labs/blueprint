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
} from "@momoi-labs/kiso-react";

const groups = [
  [{ id: "wifi", label: "Wi-Fi", icon: Wifi }, { id: "notifications", label: "Notifications", icon: Bell }],
  [{ id: "appearance", label: "Appearance", icon: Palette }, { id: "displays", label: "Displays", icon: Monitor }, { id: "privacy", label: "Privacy & Security", icon: Lock }],
];

export function ArestaSettingsPreview({ theme }: { theme: "light" | "dark" }) {
  const [current, setCurrent] = useState("appearance");
  const [reduce, setReduce] = useState(false);
  const [tint, setTint] = useState(true);
  const label = groups.flat().find((item) => item.id === current)?.label;
  return (
    <div className="aresta-preview" data-theme={theme} data-accent="aresta" data-neutral="aresta" data-visual-style="aresta" style={{ colorScheme: theme }} aria-label={`Aresta settings, ${theme}`} role="group">
      <Sidebar className="aresta-preview-sidebar">
        <SidebarHeader><Input type="search" placeholder="Search" aria-label="Search settings" /></SidebarHeader>
        <SidebarBody>
          {groups.map((items, index) => (
            <Navigation key={index} aria-label={`Settings group ${index + 1}`}>
              <NavigationGroup>
                {items.map(({ id, label: name, icon: Icon }) => (
                  <NavigationLink key={id} href={`#${id}`} active={current === id} onClick={(event) => { event.preventDefault(); setCurrent(id); }}>
                    <span className="aresta-icon-badge"><Icon size={14} aria-hidden /></span>{name}
                  </NavigationLink>
                ))}
              </NavigationGroup>
            </Navigation>
          ))}
        </SidebarBody>
      </Sidebar>
      <div className="aresta-preview-main">
        <header className="aresta-preview-header">
          <span className="aresta-history">
            <Button variant="ghost" size="sm" aria-label="Back"><ChevronLeft size={16} aria-hidden /></Button>
            <Button variant="ghost" size="sm" aria-label="Forward" disabled><ChevronRight size={16} aria-hidden /></Button>
          </span>
          <h3 className="t-h3">{label}</h3>
        </header>
        <SettingsSection title="Theme" note="Follows the Omarchy theme when one is installed.">
          <SettingsRow title="Reduce motion" control={({ titleId }) => <Switch aria-labelledby={titleId} checked={reduce} onCheckedChange={setReduce} />} />
          <SettingsRow title="Tint window background" control={({ titleId }) => <Switch aria-labelledby={titleId} checked={tint} onCheckedChange={setTint} />} />
        </SettingsSection>
      </div>
    </div>
  );
}
