import { useSyncExternalStore } from "react";

// The appearance settings write data-app-shell and data-header-variant on the
// root element. The shell layout follows them.
function subscribeRootLook(listener: () => void) {
  const observer = new MutationObserver(listener);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-app-shell", "data-header-variant"] });
  return () => observer.disconnect();
}

function readRootLook() {
  const { appShell = "", headerVariant = "" } = document.documentElement.dataset;
  return `${appShell} ${headerVariant}`;
}

export function useRootLook() {
  return useSyncExternalStore(subscribeRootLook, readRootLook).split(" ");
}
