import { useDeferredValue, useRef } from "react";
import { Button, EmptyState, EmptyStateActions, EmptyStateDescription, EmptyStateTitle, Search } from "@momoi-labs/kiso-react";
import { catalog, groupEntries, searchCatalog } from "../catalog";

export function ComponentIndex({ search, onSearch }: { search: string; onSearch: (search: string) => void }) {
  const filter = useRef<HTMLInputElement>(null);
  const matches = searchCatalog(search);
  const announced = useDeferredValue(matches.length);

  function clear() {
    onSearch("");
    filter.current?.focus();
  }

  return (
    <div className="component-index">
      <div className="component-index-filter">
        <Search
          ref={filter}
          aria-label="Filter components by name or purpose"
          placeholder="Name or purpose"
          data-index-filter=""
          data-keeps-focus=""
          value={search}
          onChange={(event) => onSearch(event.target.value)}
        />
        <p className="muted t-label" role="status">{announced} of {catalog.length}</p>
      </div>
      {groupEntries(matches).map(({ name, entries }) => (
        <section key={name} className="component-group" aria-labelledby={`group-${name}`}>
          <h2 id={`group-${name}`} className="t-h3">{name}</h2>
          <ul>
            {entries.map(([id, label, , purpose]) => (
              <li key={id}>
                <a href={`#components/${id}`}>
                  <span className="component-name">{label}</span>
                  <span className="muted">{purpose}</span>
                </a>
              </li>
            ))}
          </ul>
        </section>
      ))}
      {matches.length === 0 && (
        <EmptyState variant="no-results">
          <EmptyStateTitle>No component matches “{search.trim()}”</EmptyStateTitle>
          <EmptyStateDescription>The filter looks at names and purposes. Try a shorter word.</EmptyStateDescription>
          <EmptyStateActions><Button onClick={clear}>Clear filter</Button></EmptyStateActions>
        </EmptyState>
      )}
    </div>
  );
}
