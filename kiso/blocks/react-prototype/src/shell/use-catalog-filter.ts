import { useState, type MouseEvent, type RefObject } from "react";

export function useCatalogFilter(content: RefObject<HTMLElement | null>) {
  const [search, setSearch] = useState("");

  function showAll(event: MouseEvent) {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    setSearch("");
    content.current?.querySelector<HTMLHeadingElement>("h1")?.focus();
  }

  return { search, setSearch, showAll };
}
