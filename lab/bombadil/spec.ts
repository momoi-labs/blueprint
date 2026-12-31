// Rules that must hold in every state Bombadil reaches in the Kiso gallery.
import { always, eventually, next, now } from "@antithesishq/bombadil";
import { extract } from "@antithesishq/bombadil/browser";
export { clicks, inputs, scroll, viewports, navigation, waitOnce } from "@antithesishq/bombadil/browser/defaults/actions";
export { noUncaughtExceptions, noUnhandledPromiseRejections, noConsoleErrors } from "@antithesishq/bombadil/browser/defaults/properties";

const page = extract(({ document, window }) => {
  const root = document.documentElement;
  const active = document.activeElement as HTMLElement | null;
  const dialogs = [...document.querySelectorAll('[role="dialog"], [role="alertdialog"]')].filter(d => d.checkVisibility({ visibilityProperty: true }));
  const ids = [...document.querySelectorAll("[id]")].map(e => e.id).filter(Boolean);
  const shown = (e: Element) => e.checkVisibility({ visibilityProperty: true, opacityProperty: true });
  return {
    overflow: Math.round(root.scrollWidth - window.innerWidth),
    mains: [...document.querySelectorAll("main, [role='main']")].filter(shown).length,
    nestedMain: document.querySelectorAll("main main").length,
    duplicateIds: [...new Set(ids.filter((id, i) => ids.indexOf(id) !== i))].slice(0, 3),
    dialogs: dialogs.length,
    focusHidden: !!active && active !== document.body && !!active.closest('[inert], [aria-hidden="true"]'),
    focusOutsideDialog: dialogs.some(d => d.getAttribute("aria-modal") === "true") && !!active && active !== document.body && !dialogs.some(d => d.contains(active)) && !active.closest('[role="listbox"], [role="menu"], [data-radix-popper-content-wrapper], .toast-region'),
    focusLost: !active || active === document.body,
    brokenRefs: [...document.querySelectorAll("[aria-expanded='true'][aria-controls]")].filter(e => shown(e) && !document.getElementById(e.getAttribute("aria-controls")!)).map(e => e.getAttribute("aria-controls")).slice(0, 3),
    unnamed: [...document.querySelectorAll("button, a[href], select, input:not([type=hidden])")].filter(e => shown(e) && !e.closest('[aria-hidden="true"], [inert]') && !(e.getAttribute("aria-label") || e.getAttribute("aria-labelledby") || e.textContent!.trim() || (e as HTMLInputElement).labels?.length || e.getAttribute("title") || e.querySelector("[aria-label], title"))).map(e => e.outerHTML.slice(0, 120)).slice(0, 2),
  };
});
// Animations and route changes pass through short bad states. A rule is broken
// when the state does not recover within one second.
const settles = (good: () => boolean) => always(eventually(good).within(1, "seconds"));
export const noSidewaysScroll = settles(() => page.current.overflow <= 1);
export const oneMainRegion = settles(() => page.current.mains <= 1 && page.current.nestedMain === 0);
export const uniqueIds = settles(() => page.current.duplicateIds.length === 0);
export const focusNeverHidden = settles(() => !page.current.focusHidden);
export const focusStaysInModal = settles(() => !page.current.focusOutsideDialog);
export const expandedControlsExist = settles(() => page.current.brokenRefs.length === 0);
export const controlsAreNamed = settles(() => page.current.unnamed.length === 0);
