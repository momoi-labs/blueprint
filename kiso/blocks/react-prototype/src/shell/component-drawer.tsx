import type { RefObject } from "react";
import { ListTree, X } from "lucide-react";
import { Button, Drawer, DrawerBody, DrawerClose, DrawerContent, DrawerHeader, DrawerTitle, DrawerTrigger } from "@momoi-labs/kiso-react";
import type { CatalogEntry } from "../catalog";
import { ComponentNavigation } from "./component-navigation";
import { useDrawerFocus } from "./use-drawer-focus";

export function ComponentDrawer({ current, content, focusFilter, open, onOpenChange }: {
  current: CatalogEntry | undefined;
  content: RefObject<HTMLElement | null>;
  focusFilter: RefObject<boolean>;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const focus = useDrawerFocus(content, () => onOpenChange(false));
  return (
    <Drawer open={open} onOpenChange={onOpenChange}>
      <DrawerTrigger asChild>
        <Button size="sm" className="catalog-list-trigger">
          <ListTree className="icon" aria-hidden="true" />All components
        </Button>
      </DrawerTrigger>
      <DrawerContent id="component-navigation-drawer" placement="side" className="app-shell-drawer catalog-sheet" aria-describedby={undefined}
        onOpenAutoFocus={(event) => {
          focus.onOpen();
          if (!focusFilter.current) return;
          focusFilter.current = false;
          const filter = (event.target as Element).querySelector<HTMLElement>("[data-component-filter]");
          if (!filter) return;
          event.preventDefault();
          filter.focus();
        }}
        onCloseAutoFocus={focus.onCloseAutoFocus}
      >
        <DrawerHeader>
          <DrawerTitle>Components</DrawerTitle>
          <DrawerClose asChild><Button className="btn-icon" size="sm" variant="ghost" aria-label="Close component list" title="Close component list"><X className="icon" aria-hidden="true" /></Button></DrawerClose>
        </DrawerHeader>
        <DrawerBody onClick={focus.onChoose}>
          <ComponentNavigation current={current} />
        </DrawerBody>
      </DrawerContent>
    </Drawer>
  );
}
