import { PageHeader, PageHeaderDescription, PageHeaderTitle } from "@momoi-labs/kiso-react";
import type { GalleryPage } from "../routes";

export type HeadedPage = Extract<GalleryPage, "index" | "layouts" | "terminal">;

const headings: Record<HeadedPage, { title: string; description: string }> = {
  index: {
    title: "Components",
    description: "Every component by name and purpose. Open one for its demo, code and rules.",
  },
  layouts: {
    title: "Layouts",
    description: "Templates by use case, built from Kiso components. Open one to see its states, copy its code and read about its components.",
  },
  terminal: {
    title: "Terminal",
    description: "Kiso in a terminal, drawn by tui-kiso with ratatui. It follows the accent and light or dark; other settings change only the page around it.",
  },
};

export function PageHeading({ page }: { page: HeadedPage }) {
  const { title, description } = headings[page];
  return (
    <div className="catalog-heading">
      <PageHeader>
        <PageHeaderTitle tabIndex={-1}>{title}</PageHeaderTitle>
        <PageHeaderDescription>{description}</PageHeaderDescription>
      </PageHeader>
    </div>
  );
}
