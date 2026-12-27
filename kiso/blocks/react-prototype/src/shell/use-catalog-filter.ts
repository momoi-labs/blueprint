import { useState, type RefObject } from "react";

export function useCatalogFilter(content: RefObject<HTMLElement | null>) {
  const [search, setSearch] = useState("");
  const [group, setGroup] = useState("all");

  function searchFor(text: string) {
    setSearch(text);
    window.location.hash = "components";
  }

  function showAll() {
    setSearch("");
    setGroup("all");
    content.current?.querySelector<HTMLHeadingElement>("h1")?.focus();
    window.location.hash = "components";
  }

  function showGroup(category: string) {
    setSearch("");
    setGroup(category);
    window.location.hash = "components";
  }

  return { search, group, searchFor, showAll, showGroup };
}
