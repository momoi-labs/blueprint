import { useEffect, useRef } from "react";

const fields = "input, textarea, select, [contenteditable]:not([contenteditable='false'])";
const dialogs = ":is([role='dialog'], [role='alertdialog'])";
const navigation = "#component-navigation-drawer";

export function useFilterShortcut(enabled: boolean, focusFilter: () => void) {
  const latest = useRef(focusFilter);
  latest.current = focusFilter;

  useEffect(() => {
    if (!enabled) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "/" || event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey) return;
      if (event.target instanceof Element && event.target.closest(`${fields}, ${dialogs}:not(${navigation})`)) return;
      if (document.querySelector(`${dialogs}[data-state='open']:not(${navigation})`)) return;
      event.preventDefault();
      latest.current();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [enabled]);
}
