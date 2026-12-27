export type GallerySections = {
  home: boolean;
  layouts: boolean;
  terminal: boolean;
  accents: boolean;
  generator: boolean;
};

export type GalleryPage = "index" | "component" | keyof GallerySections;

export type GalleryRoute = { page: GalleryPage; selected: string };

export function readRoute(route: string, sections: GallerySections): GalleryRoute {
  const selected = route.split("/")[1] || "all";
  if (sections.layouts && (route === "examples" || route === "example" || route.startsWith("example/"))) return { page: "layouts", selected };
  if (sections.home && route === "intro") return { page: "home", selected };
  if (sections.terminal && (route === "tui" || route.startsWith("tui/"))) return { page: "terminal", selected };
  if (sections.accents && route === "accents") return { page: "accents", selected };
  if (sections.generator && route === "theme") return { page: "generator", selected };
  return { page: selected === "all" ? "index" : "component", selected };
}

export function isComponentsPage(page: GalleryPage) {
  return page === "index" || page === "component";
}
