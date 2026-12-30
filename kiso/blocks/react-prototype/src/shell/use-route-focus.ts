import { useEffect, useRef, type RefObject } from "react";
import type { GalleryRoute } from "../routes";

export function focusHeading(content: HTMLElement | null, options?: FocusOptions) {
  [...content?.querySelectorAll<HTMLElement>("h1") ?? []].find((heading) => heading.checkVisibility())?.focus(options);
}

const articleOf = (page: GalleryRoute["page"], selected: string) =>
  page === "component" || page === "guide" ? `${page}/${selected}` : undefined;

// Moving focus to the new page's heading is for in-app navigation only; on
// first load the document starts unfocused like any other page.
export function useRouteFocus(hash: string, { page, selected, section }: GalleryRoute, content: RefObject<HTMLElement | null>, onRouteChange: () => void) {
  const previous = useRef({ hash, article: articleOf(page, selected) });
  useEffect(() => {
    if (previous.current.hash === hash) return;
    const article = articleOf(page, selected);
    const sameArticle = article !== undefined && article === previous.current.article;
    previous.current = { hash, article };
    onRouteChange();
    if (sameArticle && section) return;
    // A control that changes the route in place keeps the focus.
    if (
      document.activeElement?.getAttribute("role") === "tab" ||
      document.activeElement?.hasAttribute("data-keeps-focus")
    )
      return;
    content.current?.scrollTo({ top: 0, left: 0, behavior: "instant" });
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
    focusHeading(content.current, { preventScroll: true });
  }, [hash]);
}
