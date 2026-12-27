import { useEffect, useRef, type RefObject } from "react";

// Moving focus to the new page's heading is for in-app navigation only; on
// first load the document starts unfocused like any other page.
export function useRouteFocus(route: string, content: RefObject<HTMLElement | null>, onRouteChange: () => void) {
  const previousRoute = useRef(route);
  useEffect(() => {
    if (previousRoute.current === route) return;
    previousRoute.current = route;
    // A control that changes the route in place keeps the focus.
    if (
      document.activeElement?.getAttribute("aria-label") === "Find a component" ||
      document.activeElement?.getAttribute("role") === "tab" ||
      document.activeElement?.hasAttribute("data-keeps-focus")
    )
      return;
    onRouteChange();
    content.current?.scrollTo({ top: 0, left: 0, behavior: "instant" });
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
    content.current?.querySelector<HTMLHeadingElement>("h1")?.focus({ preventScroll: true });
  }, [route]);
}
