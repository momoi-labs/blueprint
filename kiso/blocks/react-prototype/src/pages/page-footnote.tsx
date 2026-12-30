import type { GalleryPage } from "../routes";

const footnotes: Partial<Record<GalleryPage, string>> = {
  layouts: "Visual examples only. Actions do not save or send data.",
  index: "Preview only. All actions use sample data.",
  component: "Preview only. All actions use sample data.",
};

export function PageFootnote({ page }: { page: GalleryPage }) {
  return footnotes[page] ? <p className="muted t-label catalog-footnote">{footnotes[page]}</p> : null;
}
