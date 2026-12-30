import { BookOpen, Boxes, House, LayoutDashboard, Palette, SquareTerminal, type LucideIcon } from "lucide-react";
import type { TopPage } from "../routes";

export const pageIcons: Record<TopPage["id"], LucideIcon> = {
  home: House,
  start: BookOpen,
  index: Boxes,
  layouts: LayoutDashboard,
  generator: Palette,
  terminal: SquareTerminal,
};
