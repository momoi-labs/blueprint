import type { MouseEvent, RefObject } from "react";
import { Menu, X } from "lucide-react";
import {
  Button,
  Drawer,
  DrawerBody,
  DrawerClose,
  DrawerContent,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
  Navigation,
  NavigationItem,
  NavigationLink,
  NavigationList,
} from "@momoi-labs/kiso-react";
import type { TopPage } from "../routes";
import { pageIcons } from "./page-icons";
import { ReleaseLink, RepositoryLink } from "./project-links";
import { useDrawerFocus } from "./use-drawer-focus";

export function PageMenu({ pages, current, version, content, open, onOpenChange, onShowAll }: {
  pages: readonly TopPage[];
  current: TopPage["id"];
  version?: string;
  content: RefObject<HTMLElement | null>;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onShowAll: (event: MouseEvent) => void;
}) {
  const focus = useDrawerFocus(content, () => onOpenChange(false));
  return (
    <Drawer open={open} onOpenChange={onOpenChange}>
      <DrawerTrigger asChild>
        <Button className="btn-icon catalog-menu" size="sm" variant="ghost" aria-label="Open menu" title="Open menu">
          <Menu className="icon" aria-hidden="true" />
        </Button>
      </DrawerTrigger>
      <DrawerContent id="page-menu" placement="side" className="app-shell-drawer catalog-sheet" aria-describedby={undefined}
        onOpenAutoFocus={focus.onOpen} onCloseAutoFocus={focus.onCloseAutoFocus}>
        <DrawerHeader>
          <DrawerTitle>Navigation</DrawerTitle>
          <DrawerClose asChild><Button className="btn-icon" size="sm" variant="ghost" aria-label="Close menu" title="Close menu"><X className="icon" aria-hidden="true" /></Button></DrawerClose>
        </DrawerHeader>
        <DrawerBody onClick={focus.onChoose}>
          <Navigation aria-label="Pages">
            <NavigationList>
              {pages.map(({ id, href, label }) => {
                const Icon = pageIcons[id];
                return (
                  <NavigationItem key={id}>
                    <NavigationLink href={href} active={id === current} onClick={id === "index" ? onShowAll : undefined}>
                      <Icon className="icon" aria-hidden="true" />{label}
                    </NavigationLink>
                  </NavigationItem>
                );
              })}
            </NavigationList>
          </Navigation>
          <div className="catalog-sheet-links">
            <RepositoryLink />
            {version && <ReleaseLink version={version} full />}
          </div>
        </DrawerBody>
      </DrawerContent>
    </Drawer>
  );
}
