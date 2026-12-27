import { useEffect, useRef } from "react";

const fields = "input, textarea, select, [contenteditable]:not([contenteditable='false']), [role='dialog']";

export function useFilterShortcut(enabled: boolean, focusFilter: () => void) {
  const latest = useRef(focusFilter);
  latest.current = focusFilter;

  useEffect(() => {
    if (!enabled) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "/" || event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey) return;
      if (event.target instanceof Element && event.target.closest(fields)) return;
      if (document.querySelector("[role='dialog'][data-state='open']")) return;
      event.preventDefault();
      latest.current();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [enabled]);
}
