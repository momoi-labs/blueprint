export type GallerySections = {
  home: boolean;
  layouts: boolean;
  terminal: boolean;
  accents: boolean;
  generator: boolean;
};

export type GalleryPage = "index" | "component" | keyof GallerySections;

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

export type GalleryRoute = { page: GalleryPage; selected: string; section?: PageSection };

function isPageSection(section: string | undefined): section is PageSection {
  return section !== undefined && Object.hasOwn(pageSections, section);
}

export function sectionAddress(id: string, section: PageSection) {
  return `components/${id}/${section}`;
}

export function readRoute(route: string, sections: GallerySections): GalleryRoute {
  const [, id, section] = route.split("/");
  const selected = id || "all";
  if (sections.layouts && (route === "examples" || route === "example" || route.startsWith("example/"))) return { page: "layouts", selected };
  if (sections.home && route === "intro") return { page: "home", selected };
  if (sections.terminal && (route === "tui" || route.startsWith("tui/"))) return { page: "terminal", selected };
  if (sections.accents && route === "accents") return { page: "accents", selected };
  if (sections.generator && route === "theme") return { page: "generator", selected };
  if (selected === "all") return { page: "index", selected };
  return { page: "component", selected, section: isPageSection(section) ? section : undefined };
}

export function isComponentsPage(page: GalleryPage) {
  return page === "index" || page === "component";
}
