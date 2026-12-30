import type { MouseEvent, ReactNode } from "react";
import { Header, Navigation, NavigationItem, NavigationLink, NavigationList } from "@momoi-labs/kiso-react";
import type { TopPage } from "../routes";
import { ReleaseLink, RepositoryLink } from "./project-links";

export function TopBar({ brand, pages, current, desktop, version, search, tools, menu, onShowAll }: {
  brand: ReactNode;
  pages: readonly TopPage[];
  current: TopPage["id"];
  desktop: boolean;
  version?: string;
  search: ReactNode;
  tools: ReactNode;
  menu: ReactNode;
  onShowAll: (event: MouseEvent) => void;
}) {
  return (
    <Header className="catalog-header">
      {brand}
      {desktop && (
        <Navigation aria-label="Pages">
          <NavigationList className="catalog-pages">
            {pages.map(({ id, href, label }) => (
              <NavigationItem key={id}>
                <NavigationLink className="catalog-page-link" href={href} active={id === current} onClick={id === "index" ? onShowAll : undefined}>{label}</NavigationLink>
              </NavigationItem>
            ))}
          </NavigationList>
        </Navigation>
      )}
      <div className="catalog-tools">
        {search}
        {tools}
        {desktop ? <>
          <RepositoryLink />
          {version && <ReleaseLink version={version} />}
        </> : menu}
      </div>
    </Header>
  );
}
