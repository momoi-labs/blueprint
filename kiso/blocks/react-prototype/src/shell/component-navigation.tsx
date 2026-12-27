import { useDeferredValue, useEffect, useLayoutEffect, useRef, useState } from "react";
import { Compass, Globe, Layers, LayoutTemplate, MessageSquare, Presentation, Table2, TextCursorInput, ToggleLeft, type LucideIcon } from "lucide-react";
import { VisuallyHidden } from "radix-ui";
import {
  Button,
  Navigation,
  NavigationGroup,
  NavigationItem,
  NavigationLink,
  NavigationList,
  Search,
} from "@momoi-labs/kiso-react";
import { catalog, groupEntries, groups, searchCatalog, type CatalogEntry } from "../catalog";

const groupIcons: Record<CatalogEntry[2], LucideIcon> = {
  Controls: ToggleLeft, Forms: TextCursorInput, Data: Table2, Feedback: MessageSquare, Overlays: Layers,
  Navigation: Compass, Structure: LayoutTemplate, Site: Globe, Presentation,
};

function reveal(link: HTMLElement | null | undefined) {
  const scroller = link?.closest<HTMLElement>(".sidebar-body, [data-slot='dialog-body']");
  if (!link || !scroller) return;
  const view = scroller.getBoundingClientRect();
  const row = link.getBoundingClientRect();
  if (row.top >= view.top + view.height / 4 && row.bottom <= view.bottom) return;
  scroller.scrollTop += row.top - view.top - view.height / 2;
}

function GroupRail({ current, onChoose }: { current: CatalogEntry | undefined; onChoose: (group: string) => void }) {
  return (
    <Navigation aria-label="Component groups">
      <NavigationList>
        {groups.map(({ name }) => {
          const Icon = groupIcons[name];
          return (
            <NavigationItem key={name}>
              <button
                type="button"
                className={`nav-item sidebar-link-with-icon${current?.[2] === name ? " active" : ""}`}
                aria-current={current?.[2] === name || undefined}
                aria-label={`Show ${name} components`}
                title={name}
                onClick={() => onChoose(name)}
              >
                <span className="sidebar-link-icon" aria-hidden="true"><Icon className="icon" /></span>
              </button>
            </NavigationItem>
          );
        })}
      </NavigationList>
    </Navigation>
  );
}

export function ComponentNavigation({ current, collapsed = false, onExpand }: {
  current: CatalogEntry | undefined;
  collapsed?: boolean;
  onExpand?: () => void;
}) {
  const [query, setQuery] = useState("");
  const list = useRef<HTMLElement>(null);
  const filter = useRef<HTMLInputElement>(null);
  const chosenGroup = useRef<string>(undefined);
  const id = current?.[0];
  const matches = searchCatalog(query);
  const announced = useDeferredValue(matches.length);

  useEffect(() => setQuery(""), [id]);

  useLayoutEffect(() => {
    if (collapsed || query) return;
    const group = chosenGroup.current;
    chosenGroup.current = undefined;
    if (!group) return reveal(list.current?.querySelector<HTMLElement>("[aria-current='page']"));
    const link = list.current?.querySelector<HTMLElement>(`[data-component-group="${group}"] a`);
    reveal(link);
    link?.focus({ preventScroll: true });
  }, [id, collapsed, query === ""]);

  if (collapsed) {
    return <GroupRail current={current} onChoose={(group) => { chosenGroup.current = group; setQuery(""); onExpand?.(); }} />;
  }

  return <>
    <div className="component-filter">
      <Search
        aria-label="Filter components"
        placeholder="Filter components"
        ref={filter}
        data-component-filter=""
        value={query}
        onChange={(event) => setQuery(event.target.value)}
      />
      <VisuallyHidden.Root role="status">{query && `${announced} of ${catalog.length} components`}</VisuallyHidden.Root>
    </div>
    <Navigation ref={list} aria-label="All components">
      {groupEntries(matches).map(({ name, entries }) => (
        <NavigationGroup key={name} label={name} data-component-group={name}>
          <NavigationList>
            {entries.map(([entry, label]) => (
              <NavigationItem key={entry}>
                <NavigationLink href={`#components/${entry}`} active={entry === id}>
                  <span className="grow truncate">{label}</span>
                </NavigationLink>
              </NavigationItem>
            ))}
          </NavigationList>
        </NavigationGroup>
      ))}
      {matches.length === 0 && (
        <div className="component-filter-empty">
          <p className="muted t-label">No component matches “{query.trim()}”.</p>
          <Button size="sm" onClick={() => { setQuery(""); filter.current?.focus(); }}>Clear filter</Button>
        </div>
      )}
    </Navigation>
  </>;
}
