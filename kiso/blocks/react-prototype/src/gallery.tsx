import { useRef, useState, type ReactNode } from "react";
import { flushSync } from "react-dom";
import { AccentSelector, AppShell, AppShellMain, ThemeSelector } from "@momoi-labs/kiso-react";
import { findComponent } from "./catalog";
import type { GalleryLook } from "./demos/demo-props";
import { animateGalleryPanels } from "./gallery-motion";
import { ComponentIndex } from "./pages/component-index";
import { ComponentPage } from "./pages/component-page";
import { PageFootnote } from "./pages/page-footnote";
import { PageHeading } from "./pages/page-heading";
import { isComponentsPage, readRoute, type GalleryPage } from "./routes";
import { BottomNavigation } from "./shell/bottom-navigation";
import { BrandLink } from "./shell/brand-link";
import { ComponentNavigation } from "./shell/component-navigation";
import { NavigationDrawer } from "./shell/navigation-drawer";
import { NavigationSidebar } from "./shell/navigation-sidebar";
import { SectionNavigation, type PageLink } from "./shell/section-navigation";
import { TopBar } from "./shell/top-bar";
import { useCatalogFilter } from "./shell/use-catalog-filter";
import { useDesktop } from "./shell/use-desktop";
import { useDocumentTitle } from "./shell/use-document-title";
import { useFilterShortcut } from "./shell/use-filter-shortcut";
import { useHomeBarColumns } from "./shell/use-home-bar-columns";
import { useRootLook } from "./shell/use-root-look";
import { focusHeading, useRouteFocus } from "./shell/use-route-focus";
import { useNarrow } from "./use-narrow";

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
  layouts: "Layouts",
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
  // One open state for every section page. Home has no sidebar.
  const [navigationCollapsed, setNavigationCollapsed] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [searching, setSearching] = useState(false);
  const desktop = useDesktop();
  // On a phone the header is one row: brand, search and settings. The pages
  // move to a BottomNav; Browse opens the navigation drawer.
  const phone = useNarrow();
  const content = useRef<HTMLDivElement>(null);
  const focusFilter = useRef(false);
  const { search, setSearch, searchFor, showAll } = useCatalogFilter(content);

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
  useRouteFocus(hash, route, content, () => setMenuOpen(false));

  const look = { theme, onThemeChange, accent, onAccentChange };
  const entry = page === "component" ? findComponent(selected) : undefined;
  const componentsPage = isComponentsPage(page);

  const named = (pages: readonly PageLink[], fallback: string) => pages.find(({ id }) => id === selected)?.label ?? fallback;
  useDocumentTitle({
    home: undefined,
    index: "Components",
    component: entry?.[1] ?? "Component not found",
    layouts: named(examples, "Layouts"),
    terminal: named(terminalPages, "TUI gallery"),
    accents: "Accents",
    generator: "Theme generator",
  }[page]);

  const toggleNavigation = () => animateGalleryPanels(".catalog-sidebar", () => setNavigationCollapsed(value => !value));
  const listsComponents = componentsPage || page === "generator" || page === "home";
  useFilterShortcut(componentsPage || (listsComponents && menuOpen), () => {
    if (menuOpen) {
      document.querySelector<HTMLElement>("#component-navigation-drawer [data-component-filter]")?.focus();
    } else if (desktop) {
      if (navigationCollapsed) flushSync(() => setNavigationCollapsed(false));
      document.querySelector<HTMLElement>(".catalog-sidebar [data-component-filter]")?.focus();
    } else if (page === "index") {
      content.current?.querySelector<HTMLElement>("[data-index-filter]")?.focus();
    } else {
      focusFilter.current = true;
      setMenuOpen(true);
    }
  });

  const brandMark = brand ?? (<span>Kiso <span className="catalog-kanji" lang="ja">基礎</span></span>);
  const brandLink = <BrandLink home={sections.home} onShowAll={showAll}>{brandMark}</BrandLink>;
  const navigation = (collapsed: boolean) => listsComponents
    ? <ComponentNavigation current={entry} collapsed={collapsed} onExpand={toggleNavigation} />
    : <SectionNavigation route={route} examples={examples} terminalPages={terminalPages} />;
  const drawer = (
    <NavigationDrawer
      title={drawerTitles[page] ?? "Components"}
      page={page}
      sections={sections}
      version={version}
      brandLink={brandLink}
      content={content}
      focusFilter={focusFilter}
      onClose={() => setMenuOpen(false)}
    >
      {navigation(false)}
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
      <a
        className="catalog-skip btn btn-secondary"
        href={`#${hash}`}
        onClick={(event) => {
          event.preventDefault();
          focusHeading(content.current);
        }}
      >
        Skip to content
      </a>
      {pageBar && topBar}
      {!phone && (
        <NavigationSidebar
          hidden={!desktop || page === "home" || page === "generator"}
          collapsed={navigationCollapsed}
          onToggle={toggleNavigation}
          floating={floating}
          brandLink={brandLink}
          brandMark={brandMark}
          footer={!settingsEnabled && <ThemeSelector theme={theme} onChange={onThemeChange} />}
        >
          {navigation(navigationCollapsed)}
        </NavigationSidebar>
      )}
      <AppShellMain>
        {!pageBar && topBar}
        <div ref={content} className={`catalog-main ${pageClasses[page]}`}>
          {page !== "home" && page !== "generator" && page !== "component" && <PageHeading page={page} />}
          {intro !== undefined && <div hidden={page !== "home"}>{intro}</div>}
          {example !== undefined && <div hidden={page !== "layouts"}>{example}</div>}
          {terminal !== undefined && <div hidden={page !== "terminal"}>{terminal}</div>}
          {page === "generator" ? generator : page === "accents" && accents}
          {page === "index" && <ComponentIndex search={search} onSearch={setSearch} />}
          {page === "component" && <ComponentPage entry={entry} section={route.section} look={look} onShowAll={showAll} />}
          <PageFootnote page={page} />
        </div>
      </AppShellMain>
      {panel}
      {phone && <BottomNavigation page={page} sections={sections} menuOpen={menuOpen} onMenuOpenChange={setMenuOpen} drawer={drawer} onShowAll={showAll} />}
    </AppShell>
  );
}
