export type GallerySections = {
  home: boolean;
  start: boolean;
  layouts: boolean;
  terminal: boolean;
  generator: boolean;
};

export type GalleryPage = "index" | "component" | "guide" | keyof GallerySections;

export const pageSections = {
  demo: "Demo",
  code: "Code",
  "when-to-use": "When to use",
  "when-not-to-use": "When not to use",
  variants: "Variants",
  accessibility: "Accessibility",
  keyboard: "Keyboard",
};

export type PageSection = keyof typeof pageSections;

export type GalleryRoute =
  | { page: "component"; selected: string; section?: PageSection }
  | { page: "guide"; selected: string; section?: string }
  | { page: Exclude<GalleryPage, "component" | "guide">; selected: string; section?: undefined };

function isPageSection(section: string | undefined): section is PageSection {
  return section !== undefined && Object.hasOwn(pageSections, section);
}

export function sectionAddress(id: string, section: PageSection) {
  return `components/${id}/${section}`;
}

export function patternAddress(id: string, section: string) {
  return `patterns/${id}/${section}`;
}

export function readRoute(route: string, sections: GallerySections): GalleryRoute {
  const [, id, section] = route.split("/");
  const selected = id || "all";
  if (sections.layouts && (route === "examples" || route === "example" || route.startsWith("example/"))) return { page: "layouts", selected };
  if (sections.layouts && route.startsWith("patterns/")) return { page: "guide", selected, section };
  if (sections.home && route === "intro") return { page: "home", selected };
  if (sections.start && (route === "start" || route.startsWith("start/"))) return { page: "start", selected };
  if (sections.terminal && (route === "tui" || route.startsWith("tui/"))) return { page: "terminal", selected };
  if (sections.generator && (route === "theme" || route === "accents")) return { page: "generator", selected: route === "accents" ? "accents" : selected };
  if (selected === "all") return { page: "index", selected };
  return { page: "component", selected, section: isPageSection(section) ? section : undefined };
}

export function isComponentsPage(page: GalleryPage) {
  return page === "index" || page === "component";
}

const topPages = [
  { id: "home", href: "#intro", label: "Home" },
  { id: "start", href: "#start", label: "Start" },
  { id: "index", href: "#components", label: "Components" },
  { id: "layouts", href: "#example", label: "Layouts" },
  { id: "generator", href: "#theme", label: "Theme" },
  { id: "terminal", href: "#tui", label: "Terminal" },
] as const;

export type TopPage = (typeof topPages)[number];

export function listTopPages(sections: GallerySections): TopPage[] {
  return topPages.filter(({ id }) => id === "index" || sections[id]);
}

export function topPageOf(page: GalleryPage): TopPage["id"] {
  if (page === "component") return "index";
  if (page === "guide") return "layouts";
  return page;
}
