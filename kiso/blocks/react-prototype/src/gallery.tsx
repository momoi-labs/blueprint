import { useRef, useState, type ReactNode } from "react";
import { AccentSelector, AppShell, AppShellMain, ThemeSelector } from "@momoi-labs/kiso-react";
import { findComponent, searchCatalog } from "./catalog";
import type { GalleryLook } from "./demos/demo-props";
import { animateGalleryPanels } from "./gallery-motion";
import { ComponentIndex } from "./pages/component-index";
import { ComponentPage } from "./pages/component-page";
import { PageFootnote } from "./pages/page-footnote";
import { PageHeading } from "./pages/page-heading";
import { readRoute, type GalleryPage } from "./routes";
import { BottomNavigation } from "./shell/bottom-navigation";
import { BrandLink } from "./shell/brand-link";
import { NavigationDrawer } from "./shell/navigation-drawer";
import { NavigationSidebar } from "./shell/navigation-sidebar";
import { SectionNavigation, type PageLink } from "./shell/section-navigation";
import { TopBar } from "./shell/top-bar";
import { useCatalogFilter } from "./shell/use-catalog-filter";
import { useDesktop } from "./shell/use-desktop";
import { useHomeBarColumns } from "./shell/use-home-bar-columns";
import { useRootLook } from "./shell/use-root-look";
import { useRouteFocus } from "./shell/use-route-focus";
import { useNarrow } from "./use-narrow";
import { usePaneLayout } from "./use-pane-layout";

const pageClasses: Record<GalleryPage, string> = {
  home: "catalog-intro",
  layouts: "catalog-layouts",
  terminal: "catalog-tui",
  generator: "catalog-generator",
  accents: "catalog-accents",
  index: "catalog-browse",
  component: "catalog-detail",
};

const drawerTitles: Partial<Record<GalleryPage, string>> = {
  terminal: "TUI",
  generator: "Theme generator",
  accents: "Accents",
};

export function ComponentGallery({
  route: hash,
  version,
  theme,
  onThemeChange,
  accent,
  onAccentChange,
  example,
  examples = [],
  terminal,
  terminalPages = [],
  intro,
  accents,
  generator,
  settingsEnabled = false,
  panel,
  tools,
  brand,
}: GalleryLook & {
  route: string;
  version?: string;
  example?: ReactNode;
  examples?: readonly PageLink[];
  /** The TUI page, at #tui, and its pages for the navigation. */
  terminal?: ReactNode;
  terminalPages?: readonly PageLink[];
  intro?: ReactNode;
  /** The accents page, at #accents. */
  accents?: ReactNode;
  generator?: ReactNode;
  settingsEnabled?: boolean;
  panel?: ReactNode;
  tools?: ReactNode;
  brand?: ReactNode;
}) {
  const paneLayout = usePaneLayout("kiso-gallery-pane-layout");
  const [optionsLinkTarget, setOptionsLinkTarget] = useState<HTMLSpanElement | null>(null);
  // One open state for every section page. Home has no sidebar.
  const [navigationCollapsed, setNavigationCollapsed] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [searching, setSearching] = useState(false);
  const desktop = useDesktop();
  // On a phone the header is one row: brand, search and settings. The pages
  // move to a BottomNav; Browse opens the navigation drawer.
  const phone = useNarrow();
  const content = useRef<HTMLDivElement>(null);
  const { search, group, searchFor, showAll, showGroup } = useCatalogFilter(content);

  const sections = {
    home: intro !== undefined,
    layouts: example !== undefined,
    terminal: terminal !== undefined,
    accents: accents !== undefined,
    generator: generator !== undefined,
  };
  const route = readRoute(hash, sections);
  const { page, selected } = route;
  // The logo follows the header variant. A floating header is a full-width
  // pill that holds the logo on every page; any other header leaves it to the
  // sidebar header. On an inset home with a non-floating header, the bar
  // leaves the card and spans the page on the outer surface.
  const [appShell, headerVariant] = useRootLook();
  const floating = headerVariant === "floating";
  const homeBar = desktop && page === "home" && appShell === "inset" && !floating;
  const pageBar = desktop && (floating || homeBar);
  useHomeBarColumns(homeBar);
  useRouteFocus(hash, content, () => setMenuOpen(false));

  const look = { theme, onThemeChange, accent, onAccentChange };
  const entries = page === "index" ? searchCatalog(search, group) : [];
  // A TUI page shares names with components, such as table; its hidden
  // catalog draws nothing, so no demo opens its options.
  const entry = page === "terminal" ? undefined : findComponent(selected);

  const brandMark = brand ?? (<span>Kiso <span className="catalog-kanji" lang="ja">基礎</span></span>);
  const brandLink = <BrandLink home={sections.home} onShowAll={showAll}>{brandMark}</BrandLink>;
  const navigation = (
    <SectionNavigation route={route} group={group} examples={examples} terminalPages={terminalPages} onShowAll={showAll} onShowGroup={showGroup} />
  );
  const drawer = (
    <NavigationDrawer
      title={drawerTitles[page] ?? (page === "layouts" && examples.length > 0 ? "Layouts" : "Categories")}
      page={page}
      sections={sections}
      version={version}
      brandLink={brandLink}
      onClose={() => setMenuOpen(false)}
    >
      {navigation}
    </NavigationDrawer>
  );
  const topBar = (
    <TopBar
      page={page}
      sections={sections}
      spansPage={pageBar}
      desktop={desktop}
      phone={phone}
      version={version}
      brandLink={<BrandLink home={sections.home} className=" catalog-header-brand" onShowAll={showAll}>{brandMark}</BrandLink>}
      drawer={drawer}
      menuOpen={menuOpen}
      onMenuOpenChange={setMenuOpen}
      search={search}
      onSearch={searchFor}
      searching={searching}
      onSearchingChange={setSearching}
      onShowAll={showAll}
      tools={<>
        {!settingsEnabled && <AccentSelector accent={accent} onChange={onAccentChange} preview={false} />}
        {page === "home" && !settingsEnabled && <ThemeSelector theme={theme} onChange={onThemeChange} />}
        {tools}
      </>}
    />
  );

  return (
    <AppShell
      className={`component-gallery${page === "home" ? " catalog-landing" : ""}`}
      data-catalog-layout={page === "home" ? "home" : "section"}
    >
      {pageBar && topBar}
      {!phone && (
        <NavigationSidebar
          hidden={!desktop || page === "home" || page === "generator"}
          collapsed={navigationCollapsed}
          onToggle={() => animateGalleryPanels(".catalog-sidebar", () => setNavigationCollapsed(value => !value))}
          floating={floating}
          brandLink={brandLink}
          brandMark={brandMark}
          footer={!settingsEnabled && <ThemeSelector theme={theme} onChange={onThemeChange} />}
        >
          {navigation}
        </NavigationSidebar>
      )}
      <AppShellMain>
        {!pageBar && topBar}
        <div ref={content} className={`catalog-main ${pageClasses[page]}`}>
          {page !== "home" && page !== "generator" && (
            <PageHeading page={page} entry={entry} group={group} count={entries.length} optionsLinkRef={setOptionsLinkTarget} onShowAll={showAll} onShowGroup={showGroup} />
          )}
          {intro !== undefined && <div hidden={page !== "home"}>{intro}</div>}
          {example !== undefined && <div hidden={page !== "layouts"}>{example}</div>}
          {terminal !== undefined && <div hidden={page !== "terminal"}>{terminal}</div>}
          {page === "generator" ? generator : page === "accents" && accents}
          {page === "index"
            ? <ComponentIndex entries={entries} look={look} paneLayout={paneLayout} onShowAll={showAll} />
            : <ComponentPage entry={entry} hidden={page !== "component"} look={look} optionsLinkTarget={optionsLinkTarget} onShowAll={showAll} />}
          <PageFootnote page={page} />
        </div>
      </AppShellMain>
      {panel}
      {phone && <BottomNavigation page={page} sections={sections} menuOpen={menuOpen} onMenuOpenChange={setMenuOpen} drawer={drawer} onShowAll={showAll} />}
    </AppShell>
  );
}
