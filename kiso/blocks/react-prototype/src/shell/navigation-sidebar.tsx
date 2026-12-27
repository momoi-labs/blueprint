import type { ReactNode } from "react";
import { PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { Button, Sidebar, SidebarBody, SidebarFooter, SidebarHeader } from "@momoi-labs/kiso-react";

export function NavigationSidebar({ hidden, collapsed, onToggle, floating, brandLink, brandMark, footer, children }: {
  hidden: boolean;
  collapsed: boolean;
  onToggle: () => void;
  floating: boolean;
  brandLink: ReactNode;
  brandMark: ReactNode;
  footer?: ReactNode;
  children: ReactNode;
}) {
  return (
    <Sidebar
      id="component-navigation"
      // Narrow navigation lives in the drawer instead of taking a grid row.
      // Home has no sidebar.
      hidden={hidden}
      // Closed, the sidebar is Kiso's icon rail.
      collapsed={collapsed}
      className="catalog-sidebar"
    >
      {/* The brand and the toggle share the top bar's height and bottom line.
          In a floating pill the brand is in the bar, so only the toggle stays. */}
      <SidebarHeader className="sidebar-header-collapsible catalog-sidebar-header">
        {!floating && <div className="sidebar-expanded-content">{brandLink}</div>}
        {/* One button in both states, so focus stays on it. In the rail it
            shows the mark, and hover or focus turns it into the expand icon. */}
        <Button className="catalog-sidebar-toggle btn-icon catalog-quiet-icon" size="sm" variant="ghost"
          aria-label={collapsed ? "Expand navigation" : "Collapse navigation"}
          title={collapsed ? "Expand navigation" : "Collapse navigation"}
          aria-expanded={!collapsed} aria-controls="component-navigation"
          onClick={onToggle}>
          {collapsed ? <>
            {!floating && <span className="sidebar-rail-mark" aria-hidden="true">{brandMark}</span>}
            <PanelLeftOpen className="icon sidebar-rail-open" aria-hidden="true" />
          </> : <PanelLeftClose className="icon" aria-hidden="true" />}
        </Button>
      </SidebarHeader>
      <SidebarBody>
        {children}
      </SidebarBody>
      {footer && <SidebarFooter className="sidebar-expanded-content">
        {footer}
      </SidebarFooter>}
    </Sidebar>
  );
}
