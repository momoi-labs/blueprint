import { useEffect, useState } from "react";
import {
  Button,
  CommandPalette,
  CommandPaletteEmpty,
  CommandPaletteGroup,
  CommandPaletteInput,
  CommandPaletteItem,
  CommandPaletteList,
} from "@momoi-labs/kiso-react";

const pages = [
  { label: "Open clusters", href: "/clusters" },
  { label: "Open backups", href: "/backups" },
  { label: "Open members", href: "/members" },
];

export function PageCommands({
  onOpen,
}: {
  onOpen: (href: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const matches = pages.filter((page) =>
    page.label.toLowerCase().includes(query.trim().toLowerCase()),
  );

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "k" && (event.metaKey || event.ctrlKey)) {
        event.preventDefault();
        setOpen(true);
      }
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  return (
    <>
      <Button onClick={() => setOpen(true)}>Go to page</Button>
      <CommandPalette open={open} onOpenChange={setOpen} label="Go to page">
        <CommandPaletteInput
          aria-label="Find a page"
          placeholder="Find a page"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
        <CommandPaletteList aria-label="Pages">
          {matches.length > 0 ? (
            <CommandPaletteGroup heading="Pages">
              {matches.map((page) => (
                <CommandPaletteItem
                  key={page.href}
                  onSelect={() => {
                    setOpen(false);
                    onOpen(page.href);
                  }}
                >
                  {page.label}
                </CommandPaletteItem>
              ))}
            </CommandPaletteGroup>
          ) : (
            <CommandPaletteEmpty>No page matches.</CommandPaletteEmpty>
          )}
        </CommandPaletteList>
      </CommandPalette>
    </>
  );
}
