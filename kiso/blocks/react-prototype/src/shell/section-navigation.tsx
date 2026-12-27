import { Compass, Globe, Layers, LayoutDashboard, LayoutGrid, LayoutTemplate, MessageSquare, Palette, SquareTerminal, Table2, TextCursorInput, ToggleLeft, type LucideIcon } from "lucide-react";
import {
  Badge,
  Navigation,
  NavigationGroup,
  NavigationItem,
  NavigationLink,
  NavigationList,
  accents as accentList,
} from "@momoi-labs/kiso-react";
import { categories } from "../catalog";
import type { GalleryRoute } from "../routes";

export type PageLink = { id: string; label: string };

// The sidebar's icons, which the collapsed rail keeps.
const categoryIcons: Record<string, LucideIcon> = {
  all: LayoutGrid, Navigation: Compass, Forms: TextCursorInput, Controls: ToggleLeft, Data: Table2,
  Feedback: MessageSquare, Structure: LayoutTemplate, Site: Globe, Overlays: Layers,
};

function CategoryIcon({ category }: { category: string }) {
  const Icon = categoryIcons[category] ?? LayoutGrid;
  return <Icon className="icon" />;
}

export function SectionNavigation({ route: { page, selected }, group, examples, terminalPages, onShowAll, onShowGroup }: {
  route: GalleryRoute;
  group: string;
  examples: readonly PageLink[];
  terminalPages: readonly PageLink[];
  onShowAll: () => void;
  onShowGroup: (category: string) => void;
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
  ) : page === "layouts" && examples.length > 0 ? (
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
  ) : (
    <Navigation aria-label="Component categories">
      <NavigationGroup label="Explore components">
        <NavigationList>
          {categories.map(({ id: category, label, count }) => (
            <NavigationItem key={category}>
              <NavigationLink
                href="#components"
                active={page === "index" && group === category}
                className="sidebar-link-with-icon"
                title={label}
                onClick={(event) => {
                  event.preventDefault();
                  if (category === "all") onShowAll();
                  else onShowGroup(category);
                }}
              >
                <span className="sidebar-link-icon" aria-hidden="true"><CategoryIcon category={category} /></span>
                <span className="sidebar-link-label grow truncate">{label}</span>
                <span className="sidebar-link-trailing"><Badge variant="neutral">{count}</Badge></span>
              </NavigationLink>
            </NavigationItem>
          ))}
        </NavigationList>
      </NavigationGroup>
    </Navigation>
  );
}
