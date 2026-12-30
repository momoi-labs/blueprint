import { useRef, useState, type ReactNode } from "react";
import { flushSync } from "react-dom";
import { patternTitles } from "virtual:kiso-patterns";
import { AppShell, AppShellMain } from "@momoi-labs/kiso-react";
import { findComponent } from "./catalog";
import type { GalleryLook } from "./demos/demo-props";
import { ComponentIndex } from "./pages/component-index";
import { ComponentPage } from "./pages/component-page";
import { PageFootnote } from "./pages/page-footnote";
import { PageHeading } from "./pages/page-heading";
import { PatternPage, type PatternExample } from "./pages/pattern-page";
import { isComponentsPage, listTopPages, readRoute, topPageOf, type GalleryPage } from "./routes";
import { BrandLink } from "./shell/brand-link";
import { ComponentDrawer } from "./shell/component-drawer";
import { ComponentSidebar } from "./shell/component-sidebar";
import { PageMenu } from "./shell/page-menu";
import { SchemeToggle } from "./shell/scheme-toggle";
import { animateSidebar } from "./shell/sidebar-motion";
import { SiteSearch } from "./shell/site-search";
import { TopBar } from "./shell/top-bar";
import { useCatalogFilter } from "./shell/use-catalog-filter";
import { useDesktop } from "./shell/use-desktop";
import { useDocumentTitle } from "./shell/use-document-title";
import { useFilterShortcut } from "./shell/use-filter-shortcut";
import { focusHeading, useRouteFocus } from "./shell/use-route-focus";

const pageClasses: Record<GalleryPage, string> = {
  home: "catalog-intro",
  start: "catalog-start",
  layouts: "catalog-layouts",
  guide: "catalog-guide",
  terminal: "catalog-tui",
  generator: "catalog-generator",
  index: "catalog-browse",
  component: "catalog-detail",
};

export function ComponentGallery({
  route: hash,
  title,
  version,
  theme,
  onThemeChange,
  accent,
  onAccentChange,
  home,
  start,
  layouts,
  patternExamples,
  terminal,
  generator,
  tools,
  brand,
}: GalleryLook & {
  route: string;
  title?: string;
  version?: string;
  home?: ReactNode;
  start?: ReactNode;
  layouts?: ReactNode;
  patternExamples?: Record<string, PatternExample[]>;
  terminal?: ReactNode;
  generator?: ReactNode;
  tools?: ReactNode;
  brand?: ReactNode;
}) {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [listOpen, setListOpen] = useState(false);
  const desktop = useDesktop();
  const content = useRef<HTMLDivElement>(null);
  const focusFilter = useRef(false);
  const { search, setSearch, showAll } = useCatalogFilter(content);

  const sections = {
    home: home !== undefined,
    start: start !== undefined,
    layouts: layouts !== undefined,
    terminal: terminal !== undefined,
    generator: generator !== undefined,
  };
  const route = readRoute(hash, sections);
  const { page, selected } = route;
  const pages = listTopPages(sections);
  const current = topPageOf(page);
  const componentsPage = isComponentsPage(page);
  const entry = page === "component" ? findComponent(selected) : undefined;
  const look = { theme, onThemeChange, accent, onAccentChange };

  useRouteFocus(hash, route, content, () => { setMenuOpen(false); setListOpen(false); });
  useDocumentTitle(title ?? {
    home: undefined,
    start: "Start",
    index: "Components",
    component: entry?.[1] ?? "Component not found",
    layouts: "Layouts",
    guide: patternTitles[selected] ?? "Pattern guide not found",
    terminal: "Terminal",
    generator: selected === "accents" ? "Accents" : "Theme",
  }[page]);

  const toggleSidebar = () => animateSidebar(() => setSidebarCollapsed(value => !value));
  useFilterShortcut(componentsPage, () => {
    if (listOpen) {
      document.querySelector<HTMLElement>("#component-navigation-drawer [data-component-filter]")?.focus();
    } else if (desktop) {
      if (sidebarCollapsed) flushSync(() => setSidebarCollapsed(false));
      document.querySelector<HTMLElement>(".catalog-sidebar [data-component-filter]")?.focus();
    } else if (page === "index") {
      content.current?.querySelector<HTMLElement>("[data-index-filter]")?.focus();
    } else {
      focusFilter.current = true;
      setListOpen(true);
    }
  });

  return (
    <AppShell className={`component-gallery${page === "home" ? " catalog-landing" : ""}`} data-shell-layout="true" data-layout={desktop && componentsPage ? undefined : "topbar"}>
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
      <TopBar
        brand={<BrandLink home={sections.home} onShowAll={showAll}>{brand ?? <span>Kiso <span className="catalog-kanji" lang="ja">基礎</span></span>}</BrandLink>}
        pages={pages}
        current={current}
        desktop={desktop}
        version={version}
        search={<SiteSearch pages={pages} content={content} />}
        tools={<>{tools}<SchemeToggle theme={theme} onThemeChange={onThemeChange} /></>}
        menu={<PageMenu pages={pages} current={current} version={version} content={content} open={menuOpen} onOpenChange={setMenuOpen} onShowAll={showAll} />}
        onShowAll={showAll}
      />
      {desktop && componentsPage && <ComponentSidebar current={entry} collapsed={sidebarCollapsed} onToggle={toggleSidebar} />}
      <AppShellMain>
        <div ref={content} className={`catalog-main ${pageClasses[page]}`}>
          {!desktop && componentsPage && <ComponentDrawer current={entry} content={content} focusFilter={focusFilter} open={listOpen} onOpenChange={setListOpen} />}
          {(page === "index" || page === "layouts" || page === "terminal") && <PageHeading page={page} />}
          {page === "home" && home}
          {layouts !== undefined && <div hidden={page !== "layouts"}>{layouts}</div>}
          {terminal !== undefined && <div hidden={page !== "terminal"}>{terminal}</div>}
          {page === "start" && start}
          {page === "guide" && <PatternPage id={selected} section={route.section} examples={patternExamples?.[selected]} />}
          {page === "generator" && generator}
          {page === "index" && <ComponentIndex search={search} onSearch={setSearch} />}
          {route.page === "component" && <ComponentPage entry={entry} section={route.section} look={look} onShowAll={showAll} />}
          <PageFootnote page={page} />
        </div>
      </AppShellMain>
    </AppShell>
  );
}
