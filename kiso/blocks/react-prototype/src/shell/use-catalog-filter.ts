import { useState, type RefObject } from "react";

export function useCatalogFilter(content: RefObject<HTMLElement | null>) {
  const [search, setSearch] = useState("");

  function showAll() {
    setSearch("");
    content.current?.querySelector<HTMLHeadingElement>("h1")?.focus();
    window.location.hash = "components";
  }

  return { search, setSearch, showAll };
}
