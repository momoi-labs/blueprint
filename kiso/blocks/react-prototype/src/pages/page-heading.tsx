import { useContext, type Ref } from "react";
import {
  Badge,
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
  PageHeader,
  PageHeaderDescription,
  PageHeaderTitle,
} from "@momoi-labs/kiso-react";
import type { CatalogEntry } from "../catalog";
import { DemoSettingsContext } from "../demo-settings";
import type { GalleryPage } from "../routes";

type HeadedPage = Exclude<GalleryPage, "home" | "generator">;

const headings: Record<Exclude<HeadedPage, "component">, { title: string; description: string }> = {
  index: {
    title: "Component gallery",
    description: "Components in action. Built for your next interface.",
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

function ComponentLocation({ entry, onShowAll, onShowGroup }: {
  entry: CatalogEntry | undefined;
  onShowAll: () => void;
  onShowGroup: (category: string) => void;
}) {
  return (
    <Breadcrumb aria-label="Component location">
      <BreadcrumbList>
        <BreadcrumbItem>
          <BreadcrumbLink href="#components" onClick={onShowAll}>Components</BreadcrumbLink>
        </BreadcrumbItem>
        {entry && (
          <>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              <BreadcrumbLink
                href="#components"
                onClick={(event) => {
                  event.preventDefault();
                  onShowGroup(entry[2]);
                }}
              >
                {entry[2]}
              </BreadcrumbLink>
            </BreadcrumbItem>
          </>
        )}
        <BreadcrumbSeparator />
        <BreadcrumbItem>
          <BreadcrumbPage>{entry?.[1] ?? "Not found"}</BreadcrumbPage>
        </BreadcrumbItem>
      </BreadcrumbList>
    </Breadcrumb>
  );
}

export function PageHeading({ page, entry, group, count, optionsLinkRef, onShowAll, onShowGroup }: {
  page: HeadedPage;
  entry: CatalogEntry | undefined;
  group: string;
  count: number;
  optionsLinkRef: Ref<HTMLSpanElement>;
  onShowAll: () => void;
  onShowGroup: (category: string) => void;
}) {
  const settings = useContext(DemoSettingsContext);
  const heading = page === "component"
    ? { title: entry?.[1] || "Component not found", description: entry?.[3] ?? "Preview, states and usage." }
    : page === "index" && group !== "all" ? { ...headings.index, title: group } : headings[page];
  return (
    <div className="catalog-heading">
      {page === "component" && <ComponentLocation entry={entry} onShowAll={onShowAll} onShowGroup={onShowGroup} />}
      <PageHeader
        actions={
          page === "index" ? (
            <p className="muted t-label" role="status">
              {count} {count === 1 ? "component" : "components"}
            </p>
          ) : page === "component" && entry ? (
            <Badge variant="success">Shared React</Badge>
          ) : undefined
        }
      >
        <PageHeaderTitle tabIndex={-1}>{heading.title}</PageHeaderTitle>
        <PageHeaderDescription>
          {heading.description}
          {page === "component" && settings && <>{" "}<span ref={optionsLinkRef} /></>}
        </PageHeaderDescription>
      </PageHeader>
    </div>
  );
}
