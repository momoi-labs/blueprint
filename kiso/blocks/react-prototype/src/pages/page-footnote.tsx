import type { GalleryPage } from "../routes";

export function PageFootnote({ page }: { page: GalleryPage }) {
  return (
    <p className="muted t-label catalog-footnote" hidden={page === "home" || page === "terminal" || page === "generator"}>
      {page === "layouts"
        ? "Visual examples only. Actions do not save or send data."
        : page === "accents"
        ? "Contrast is WCAG 2 ratio, measured in this browser."
        : "Preview only. All actions use sample data."}
    </p>
  );
}
