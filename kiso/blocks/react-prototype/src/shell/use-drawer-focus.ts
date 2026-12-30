import { useRef, type MouseEvent, type RefObject } from "react";
import { focusHeading } from "./use-route-focus";

export function useDrawerFocus(content: RefObject<HTMLElement | null>, onClose: () => void) {
  const chosen = useRef(false);
  return {
    onOpen: () => { chosen.current = false; },
    onChoose: (event: MouseEvent) => {
      const link = (event.target as Element).closest("a[href]");
      if (!link || link.getAttribute("target") === "_blank") return;
      chosen.current = true;
      onClose();
    },
    onCloseAutoFocus: (event: Event) => {
      if (!chosen.current) return;
      event.preventDefault();
      const active = document.activeElement;
      if (active && active !== document.body) return;
      focusHeading(content.current, { preventScroll: true });
    },
  };
}
