import { useEffect } from "react";

// With a contained page, the home bar's row follows the home content
// column. The column is measured, not recomputed in CSS, so the intro's
// edge-to-edge bleed, the card border and a classic scrollbar all count.
export function useHomeBarColumns(homeBar: boolean) {
  useEffect(() => {
    if (!homeBar) return;
    const gallery = document.querySelector<HTMLElement>(".component-gallery");
    if (!gallery) return;
    let wrap: Element | null = null;
    let frame = 0;
    const measure = () => {
      frame = 0;
      const next = gallery.querySelector(".studio-landing .studio-wrap");
      if (next !== wrap) { if (wrap) resize.unobserve(wrap); wrap = next; if (wrap) resize.observe(wrap); }
      const bar = gallery.querySelector(":scope > .catalog-header");
      if (!wrap || !bar) return;
      const b = bar.getBoundingClientRect(), w = wrap.getBoundingClientRect(), cs = getComputedStyle(wrap);
      gallery.style.setProperty("--catalog-col-start", `${w.left + parseFloat(cs.paddingLeft) - b.left}px`);
      gallery.style.setProperty("--catalog-col-end", `${b.right - (w.right - parseFloat(cs.paddingRight))}px`);
    };
    const schedule = () => { if (!frame) frame = requestAnimationFrame(measure); };
    const resize = new ResizeObserver(schedule);
    resize.observe(gallery);
    const mutations = new MutationObserver(schedule);
    mutations.observe(gallery, { childList: true, subtree: true, attributes: true, attributeFilter: ["hidden"] });
    mutations.observe(document.documentElement, { attributes: true, attributeFilter: ["data-page-width", "data-page-align"] });
    measure();
    return () => {
      cancelAnimationFrame(frame); resize.disconnect(); mutations.disconnect();
      gallery.style.removeProperty("--catalog-col-start"); gallery.style.removeProperty("--catalog-col-end");
    };
  }, [homeBar]);
}
