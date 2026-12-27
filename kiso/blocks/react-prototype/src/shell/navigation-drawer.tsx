import type { ReactNode } from "react";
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

const pageLinks = [
  ["terminal", "#tui", "TUI gallery"],
  ["accents", "#accents", "Accents"],
  ["generator", "#theme", "Theme generator"],
] as const;

export function NavigationDrawer({ title, page, sections, version, brandLink, onClose, children }: {
  title: string;
  page: GalleryPage;
  sections: GallerySections;
  version?: string;
  brandLink: ReactNode;
  onClose: () => void;
  children: ReactNode;
}) {
  const morePages = pageLinks.filter(([id]) => sections[id] && page !== id);
  return (
    <DrawerContent id="component-navigation-drawer" placement="side" className="app-shell-drawer catalog-sheet" aria-describedby={undefined}>
      <DrawerHeader>
        <VisuallyHidden.Root asChild><DrawerTitle>{title}</DrawerTitle></VisuallyHidden.Root>
        {brandLink}
        <DrawerClose asChild><Button className="btn-icon catalog-quiet-icon" size="sm" variant="ghost" aria-label="Close navigation" title="Close navigation"><X className="icon" aria-hidden="true" /></Button></DrawerClose>
      </DrawerHeader>
      <DrawerBody
        onClick={(event) => {
          if ((event.target as Element).closest("a[href]")) onClose();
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
