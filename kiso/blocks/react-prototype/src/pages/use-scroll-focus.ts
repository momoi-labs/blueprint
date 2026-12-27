import { useEffect, type RefObject } from "react";

const scrollers = ".catalog-section .code-block > pre > code, .contract-table .table-scroll";

export function useScrollFocus(content: RefObject<HTMLElement | null>, ready: boolean) {
  useEffect(() => {
    if (!ready) return;
    const boxes = [...content.current?.querySelectorAll<HTMLElement>(scrollers) ?? []].filter((box) => !box.closest(".catalog-preview"));
    const observer = new ResizeObserver((entries) => {
      for (const { target } of entries) {
        if (target.scrollWidth > target.clientWidth) target.setAttribute("tabindex", "0");
        else target.removeAttribute("tabindex");
      }
    });
    boxes.forEach((box) => observer.observe(box));
    return () => observer.disconnect();
  }, [content, ready]);
}
