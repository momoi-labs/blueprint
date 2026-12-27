import { LayoutDashboard, Palette, SquareTerminal } from "lucide-react";
import {
  Navigation,
  NavigationGroup,
  NavigationItem,
  NavigationLink,
  NavigationList,
  accents as accentList,
} from "@momoi-labs/kiso-react";
import type { GalleryRoute } from "../routes";

export type PageLink = { id: string; label: string };

export function SectionNavigation({ route: { page, selected }, examples, terminalPages }: {
  route: GalleryRoute;
  examples: readonly PageLink[];
  terminalPages: readonly PageLink[];
}) {
  return page === "terminal" ? (
    <Navigation aria-label="Terminal components">
      <NavigationGroup label="TUI">
        <NavigationList>
          {terminalPages.map((terminal, index) => (
            <NavigationItem key={terminal.id}>
              <NavigationLink
                href={`#tui/${terminal.id}`}
                className="sidebar-link-with-icon"
                title={terminal.label}
                active={selected === terminal.id || (selected === "all" && index === 0)}
              >
                <span className="sidebar-link-icon" aria-hidden="true"><SquareTerminal className="icon" /></span>
                <span className="sidebar-link-label grow truncate">{terminal.label}</span>
              </NavigationLink>
            </NavigationItem>
          ))}
        </NavigationList>
      </NavigationGroup>
    </Navigation>
  ) : page === "accents" ? (
    <Navigation aria-label="Accents">
      <NavigationGroup label="Accents">
        <NavigationList>
          {accentList.map((name) => (
            <NavigationItem key={name}>
              <NavigationLink
                href="#accents"
                className="sidebar-link-with-icon"
                title={name}
                onClick={(event) => {
                  event.preventDefault();
                  document.getElementById(`accents-${name}`)?.scrollIntoView({ block: "start" });
                }}
              >
                <span className="sidebar-link-icon" aria-hidden="true"><Palette className="icon" /></span>
                <span className="sidebar-link-label grow truncate">{name[0].toUpperCase() + name.slice(1)}</span>
              </NavigationLink>
            </NavigationItem>
          ))}
        </NavigationList>
      </NavigationGroup>
    </Navigation>
  ) : (
    <Navigation aria-label="Example layouts">
      <NavigationGroup label="Layouts">
        <NavigationList>
          {examples.map((layout) => (
            <NavigationItem key={layout.id}>
              <NavigationLink
                href={`#example/${layout.id}`}
                className="sidebar-link-with-icon"
                title={layout.label}
                active={selected === layout.id}
              >
                <span className="sidebar-link-icon" aria-hidden="true"><LayoutDashboard className="icon" /></span>
                <span className="sidebar-link-label grow truncate">{layout.label}</span>
              </NavigationLink>
            </NavigationItem>
          ))}
        </NavigationList>
      </NavigationGroup>
    </Navigation>
  );
}
