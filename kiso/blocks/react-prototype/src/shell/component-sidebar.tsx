import { PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { Button, Sidebar, SidebarBody, SidebarHeader } from "@momoi-labs/kiso-react";
import type { CatalogEntry } from "../catalog";
import { ComponentNavigation } from "./component-navigation";

export function ComponentSidebar({ current, collapsed, onToggle }: {
  current: CatalogEntry | undefined;
  collapsed: boolean;
  onToggle: () => void;
}) {
  return (
    <Sidebar id="component-navigation" collapsed={collapsed} className="catalog-sidebar">
      <SidebarHeader className="sidebar-header-collapsible catalog-sidebar-header">
        <Button className="catalog-sidebar-toggle btn-icon" size="sm" variant="ghost"
          aria-label={collapsed ? "Expand component list" : "Collapse component list"}
          title={collapsed ? "Expand component list" : "Collapse component list"}
          aria-expanded={!collapsed} aria-controls="component-navigation"
          onClick={onToggle}>
          {collapsed ? <PanelLeftOpen className="icon" aria-hidden="true" /> : <PanelLeftClose className="icon" aria-hidden="true" />}
        </Button>
      </SidebarHeader>
      <SidebarBody>
        <ComponentNavigation current={current} collapsed={collapsed} onExpand={onToggle} />
      </SidebarBody>
    </Sidebar>
  );
}
