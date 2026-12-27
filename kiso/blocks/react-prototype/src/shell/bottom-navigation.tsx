import type { ReactNode } from "react";
import { BookOpen, Boxes, LayoutDashboard, ListTree } from "lucide-react";
import { BottomNav, BottomNavLink, Drawer, DrawerTrigger } from "@momoi-labs/kiso-react";
import { isComponentsPage, type GalleryPage, type GallerySections } from "../routes";

export function BottomNavigation({ page, sections, menuOpen, onMenuOpenChange, drawer, onShowAll }: {
  page: GalleryPage;
  sections: GallerySections;
  menuOpen: boolean;
  onMenuOpenChange: (open: boolean) => void;
  drawer: ReactNode;
  onShowAll: () => void;
}) {
  return (
    <BottomNav aria-label="Preview pages">
      {sections.home && <BottomNavLink href="#intro" active={page === "home"}>
        <span className="bottom-nav-icon" aria-hidden="true"><BookOpen className="icon" /></span>
        <span>Intro</span>
      </BottomNavLink>}
      <BottomNavLink href="#components" active={isComponentsPage(page)} onClick={onShowAll}>
        <span className="bottom-nav-icon" aria-hidden="true"><Boxes className="icon" /></span>
        <span>Components</span>
      </BottomNavLink>
      {sections.layouts && <BottomNavLink href="#example" active={page === "layouts"}>
        <span className="bottom-nav-icon" aria-hidden="true"><LayoutDashboard className="icon" /></span>
        <span>Layouts</span>
      </BottomNavLink>}
      <Drawer open={menuOpen} onOpenChange={onMenuOpenChange}><BottomNavLink asChild>
        <DrawerTrigger asChild><button type="button" aria-haspopup="dialog" aria-expanded={menuOpen}>
          <span className="bottom-nav-icon" aria-hidden="true"><ListTree className="icon" /></span>
          <span>Browse</span>
        </button></DrawerTrigger>
      </BottomNavLink>{drawer}</Drawer>
    </BottomNav>
  );
}
