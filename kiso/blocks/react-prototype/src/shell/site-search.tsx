import { useDeferredValue, useEffect, useRef, useState, type RefObject } from "react";
import { Search as SearchIcon } from "lucide-react";
import { VisuallyHidden } from "radix-ui";
import {
  Button,
  CommandPalette,
  CommandPaletteEmpty,
  CommandPaletteGroup,
  CommandPaletteInput,
  CommandPaletteItem,
  CommandPaletteList,
  Kbd,
  KbdGroup,
} from "@momoi-labs/kiso-react";
import { groupEntries, searchCatalog } from "../catalog";
import type { TopPage } from "../routes";
import { pageIcons } from "./page-icons";
import { focusHeading } from "./use-route-focus";

const shortcut = /Mac|iPhone|iPad/.test(navigator.platform) ? "⌘K" : "Ctrl K";

function WhenUnmounted({ run }: { run: () => void }) {
  const latest = useRef(run);
  latest.current = run;
  useEffect(() => () => latest.current(), []);
  return null;
}

export function SiteSearch({ pages, content }: { pages: readonly TopPage[]; content: RefObject<HTMLElement | null> }) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const trigger = useRef<HTMLButtonElement>(null);
  const shown = useRef(false);
  const chosen = useRef(false);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key.toLowerCase() !== "k" || !(event.ctrlKey || event.metaKey) || event.altKey || event.shiftKey || event.defaultPrevented) return;
      if (!shown.current && document.querySelector(":is([role='dialog'], [role='alertdialog'])[data-state='open']")) return;
      event.preventDefault();
      if (!shown.current && (!document.activeElement || document.activeElement === document.body)) trigger.current?.focus({ preventScroll: true });
      change(!shown.current);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  function focusResultAfterPalette() {
    if (!chosen.current) return;
    chosen.current = false;
    setTimeout(() => setTimeout(() => focusHeading(content.current, { preventScroll: true })));
  }

  function change(next: boolean) {
    shown.current = next;
    if (next) setQuery("");
    setOpen(next);
  }

  function choose(href: string) {
    chosen.current = true;
    change(false);
    window.location.hash = href;
  }

  const text = query.trim().toLowerCase();
  const pageMatches = pages.filter(({ label }) => label.toLowerCase().includes(text));
  const componentMatches = searchCatalog(query);
  const total = useDeferredValue(pageMatches.length + componentMatches.length);

  return <>
    <Button ref={trigger} size="sm" variant="ghost" className="catalog-search" aria-label={`Search ${shortcut}`} aria-haspopup="dialog" aria-expanded={open}
      aria-keyshortcuts="Control+K Meta+K" title="Search pages and components" onClick={() => change(true)}>
      <SearchIcon className="icon" aria-hidden="true" />
      <span className="catalog-search-label" aria-hidden="true">Search</span>{" "}
      <Kbd aria-hidden="true">{shortcut}</Kbd>
    </Button>
    <CommandPalette open={open} onOpenChange={change} label="Search Kiso">
      <WhenUnmounted run={focusResultAfterPalette} />
      <CommandPaletteInput aria-label="Search pages and components" placeholder="Search pages and components" value={query} onChange={(event) => setQuery(event.target.value)} />
      <VisuallyHidden.Root role="status">{query && `${total} ${total === 1 ? "result" : "results"}`}</VisuallyHidden.Root>
      <CommandPaletteList>
        {pageMatches.length > 0 && (
          <CommandPaletteGroup heading="Pages">
            {pageMatches.map(({ id, href, label }) => {
              const Icon = pageIcons[id];
              return (
                <CommandPaletteItem key={id} onSelect={() => choose(href)}>
                  <Icon className="icon" aria-hidden="true" />{label}
                </CommandPaletteItem>
              );
            })}
          </CommandPaletteGroup>
        )}
        {groupEntries(componentMatches).map(({ name, entries }) => (
          <CommandPaletteGroup key={name} heading={name}>
            {entries.map(([id, label, , purpose]) => (
              <CommandPaletteItem key={id} onSelect={() => choose(`#components/${id}`)}>
                <span className="catalog-result-name">{label}</span>
                <span className="catalog-result-purpose muted t-label truncate">{purpose}</span>
              </CommandPaletteItem>
            ))}
          </CommandPaletteGroup>
        ))}
        {pageMatches.length + componentMatches.length === 0 && (
          <CommandPaletteEmpty>No page or component matches “{query.trim()}”. Try a shorter word.</CommandPaletteEmpty>
        )}
      </CommandPaletteList>
      <p className="catalog-search-keys muted t-label" aria-hidden="true">
        <span><KbdGroup keys={["↑", "↓"]} separator={null} /> Move</span>
        <span><Kbd>Enter</Kbd> Open</span>
        <span><Kbd>Esc</Kbd> Close</span>
      </p>
    </CommandPalette>
  </>;
}
