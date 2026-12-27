import { useRef, type ReactNode, type RefObject } from "react";
import { X } from "lucide-react";
import { VisuallyHidden } from "radix-ui";
import {
  Button,
  DrawerBody,
  DrawerClose,
  DrawerContent,
  DrawerHeader,
  DrawerTitle,
  Navigation,
  NavigationItem,
  NavigationLink,
  NavigationList,
} from "@momoi-labs/kiso-react";
import type { GalleryPage, GallerySections } from "../routes";
import { ReleaseLink } from "./release-link";
import { focusHeading } from "./use-route-focus";

const pageLinks = [
  ["terminal", "#tui", "TUI gallery"],
  ["accents", "#accents", "Accents"],
  ["generator", "#theme", "Theme generator"],
] as const;

export function NavigationDrawer({ title, page, sections, version, brandLink, content, focusFilter, onClose, children }: {
  title: string;
  page: GalleryPage;
  sections: GallerySections;
  version?: string;
  brandLink: ReactNode;
  content: RefObject<HTMLElement | null>;
  focusFilter: RefObject<boolean>;
  onClose: () => void;
  children: ReactNode;
}) {
  const chosen = useRef(false);
  const morePages = pageLinks.filter(([id]) => sections[id] && page !== id);
  return (
    <DrawerContent id="component-navigation-drawer" placement="side" className="app-shell-drawer catalog-sheet" aria-describedby={undefined}
      onOpenAutoFocus={(event) => {
        chosen.current = false;
        if (!focusFilter.current) return;
        focusFilter.current = false;
        const filter = (event.target as Element).querySelector<HTMLElement>("[data-component-filter]");
        if (!filter) return;
        event.preventDefault();
        filter.focus();
      }}
      onCloseAutoFocus={(event) => {
        if (!chosen.current) return;
        event.preventDefault();
        const active = document.activeElement;
        if (active && active !== document.body) return;
        focusHeading(content.current, { preventScroll: true });
      }}
    >
      <DrawerHeader>
        <VisuallyHidden.Root asChild><DrawerTitle>{title}</DrawerTitle></VisuallyHidden.Root>
        {brandLink}
        <DrawerClose asChild><Button className="btn-icon catalog-quiet-icon" size="sm" variant="ghost" aria-label="Close navigation" title="Close navigation"><X className="icon" aria-hidden="true" /></Button></DrawerClose>
      </DrawerHeader>
      <DrawerBody
        onClick={(event) => {
          if (!(event.target as Element).closest("a[href]")) return;
          chosen.current = true;
          onClose();
        }}
      >
        {children}
        {/* The bottom bar has no room for a fifth page. */}
        {morePages.length > 0 && (
          <Navigation aria-label="More pages">
            <NavigationList>
              {morePages.map(([id, href, label]) => (
                <NavigationItem key={id}>
                  <NavigationLink href={href}>{label}</NavigationLink>
                </NavigationItem>
              ))}
            </NavigationList>
          </Navigation>
        )}
        {version && <ReleaseLink version={version}>Kiso v{version} release notes</ReleaseLink>}
      </DrawerBody>
    </DrawerContent>
  );
}
