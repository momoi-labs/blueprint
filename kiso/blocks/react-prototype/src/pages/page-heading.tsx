import { PageHeader, PageHeaderDescription, PageHeaderTitle } from "@momoi-labs/kiso-react";
import type { GalleryPage } from "../routes";

type HeadedPage = Exclude<GalleryPage, "home" | "generator" | "component">;

const headings: Record<HeadedPage, { title: string; description: string }> = {
  index: {
    title: "Components",
    description: "What each one is for. The sidebar keeps the same list beside every page.",
  },
  layouts: {
    title: "Layouts",
    description: "Templates by use case, built from Kiso components. Open one to see its states, copy its code and read about its components.",
  },
  terminal: {
    title: "TUI gallery",
    description: "Kiso in a terminal, drawn by tui-kiso with ratatui.",
  },
  accents: {
    title: "Accents",
    description: "Every accent in light and dark, on the shipped tokens. Contrast is read from the rendered colors.",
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
