import type { ReactNode } from "react";
import { PanelLeft, Search as SearchIcon, X } from "lucide-react";
import {
  Badge,
  Button,
  Drawer,
  DrawerTrigger,
  Header,
  Navigation,
  NavigationItem,
  NavigationLink,
  NavigationList,
  Search,
} from "@momoi-labs/kiso-react";
import { isComponentsPage, type GalleryPage, type GallerySections } from "../routes";
import { ReleaseLink } from "./release-link";

const pageLinks = [
  ["layouts", "#example", "Layouts"],
  ["terminal", "#tui", "TUI"],
  ["accents", "#accents", "Accents"],
  ["generator", "#theme", "Theme"],
] as const;

export function TopBar({ page, sections, spansPage, desktop, phone, version, brandLink, drawer, menuOpen, onMenuOpenChange, search, onSearch, searching, onSearchingChange, onShowAll, tools }: {
  page: GalleryPage;
  sections: GallerySections;
  spansPage: boolean;
  desktop: boolean;
  phone: boolean;
  version?: string;
  brandLink: ReactNode;
  drawer: ReactNode;
  menuOpen: boolean;
  onMenuOpenChange: (open: boolean) => void;
  search: string;
  onSearch: (search: string) => void;
  searching: boolean;
  onSearchingChange: (searching: boolean) => void;
  onShowAll: () => void;
  tools: ReactNode;
}) {
  return (
    <Header className="catalog-header" data-catalog-bar={spansPage ? "page" : undefined}>
      {searching ? <>
        <Search
          aria-label="Find a component"
          placeholder="Find a component..."
          autoFocus
          value={search}
          onChange={(e) => onSearch(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Escape") onSearchingChange(false); }}
        />
        <Button className="btn-icon" size="sm" variant="ghost" aria-label="Close search" onClick={() => onSearchingChange(false)}>
          <X className="icon" aria-hidden="true" />
        </Button>
      </> : <>
      <div className="catalog-header-identity">
        {!phone && <Drawer open={!desktop && menuOpen} onOpenChange={onMenuOpenChange}><DrawerTrigger asChild><Button
          className="catalog-menu btn-icon"
          size="sm"
          variant="ghost"
          aria-label={menuOpen ? "Close navigation" : "Open navigation"}
          aria-controls="component-navigation-drawer"
          aria-expanded={menuOpen}
        >
          <PanelLeft className="icon" aria-hidden="true" />
        </Button></DrawerTrigger>{!desktop && drawer}</Drawer>}
      {/* From 1024px the brand lives in the sidebar header, except on home
          and in a floating pill. */}
      {(!desktop || spansPage || page === "home") && brandLink}
      </div>
      {!phone && <Navigation aria-label="Preview pages">
        <NavigationList className="nav-row">
          <NavigationItem>
            <NavigationLink href="#components" active={isComponentsPage(page)} onClick={onShowAll}>
              Components <Badge variant="info">New</Badge>
            </NavigationLink>
          </NavigationItem>
          {pageLinks.map(([id, href, label]) => sections[id] && (
            <NavigationItem key={id}>
              <NavigationLink href={href} active={page === id}>{label}</NavigationLink>
            </NavigationItem>
          ))}
        </NavigationList>
      </Navigation>}
      <div className="catalog-tools">
        {!phone && <Button className="catalog-compact-search btn-icon" size="sm" variant="ghost" aria-label="Open component search" onClick={() => onSearchingChange(true)}><SearchIcon className="icon" aria-hidden="true" /></Button>}
        {version && !phone && <ReleaseLink version={version} title={`Kiso ${version} release notes`}>v{version}</ReleaseLink>}
        {phone ? (
          <Button className="btn-icon" size="sm" variant="ghost" aria-label="Find a component" onClick={() => onSearchingChange(true)}>
            <SearchIcon className="icon" aria-hidden="true" />
          </Button>
        ) : <Search
          aria-label="Find a component"
          placeholder="Find a component..."
          value={search}
          onChange={(e) => onSearch(e.target.value)}
        />}
        {tools}
      </div>
      </>}
    </Header>
  );
}
