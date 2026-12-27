import { useEffect, useRef, type RefObject } from "react";
import type { GalleryRoute } from "../routes";

export function focusHeading(content: HTMLElement | null, options?: FocusOptions) {
  [...content?.querySelectorAll<HTMLElement>("h1") ?? []].find((heading) => heading.checkVisibility())?.focus(options);
}

// Moving focus to the new page's heading is for in-app navigation only; on
// first load the document starts unfocused like any other page.
export function useRouteFocus(hash: string, { page, selected, section }: GalleryRoute, content: RefObject<HTMLElement | null>, onRouteChange: () => void) {
  const previous = useRef({ hash, selected: page === "component" ? selected : undefined });
  useEffect(() => {
    if (previous.current.hash === hash) return;
    const component = page === "component" ? selected : undefined;
    const sameComponent = component !== undefined && component === previous.current.selected;
    previous.current = { hash, selected: component };
    onRouteChange();
    if (sameComponent && section) return;
    // A control that changes the route in place keeps the focus.
    if (
      document.activeElement?.getAttribute("aria-label") === "Find a component" ||
      document.activeElement?.getAttribute("role") === "tab" ||
      document.activeElement?.hasAttribute("data-keeps-focus")
    )
      return;
    content.current?.scrollTo({ top: 0, left: 0, behavior: "instant" });
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
    focusHeading(content.current, { preventScroll: true });
  }, [hash]);
}
