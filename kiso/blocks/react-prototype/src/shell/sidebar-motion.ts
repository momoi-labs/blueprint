import { flushSync } from "react-dom";

let settle: (() => void) | undefined;

function parseDuration(value: string) {
  return parseFloat(value) * (value.endsWith("ms") ? 1 : 1000);
}

function navigationWidth(sidebar: HTMLElement) {
  return sidebar.querySelector<HTMLElement>(".sidebar-body > nav")?.getBoundingClientRect().width ?? 0;
}

export function animateSidebar(update: () => void) {
  const sidebar = document.querySelector<HTMLElement>(".component-gallery > .catalog-sidebar");
  if (!sidebar?.animate || matchMedia("(prefers-reduced-motion: reduce)").matches) {
    settle?.();
    update();
    return;
  }

  const interrupted = settle !== undefined;
  const liveWidth = sidebar.getBoundingClientRect().width;
  const liveOpacity = parseFloat(getComputedStyle(sidebar).getPropertyValue("--catalog-sidebar-label-opacity"));
  settle?.();

  const closing = sidebar.dataset.collapsed !== "true";
  const startWidth = interrupted ? liveWidth : sidebar.getBoundingClientRect().width;
  const beforeNavigation = closing ? navigationWidth(sidebar) : 0;

  flushSync(update);

  const endWidth = sidebar.getBoundingClientRect().width;
  if (Math.abs(startWidth - endWidth) < 1) return;

  const expandedWidth = Math.max(beforeNavigation, closing ? 0 : navigationWidth(sidebar));
  const startOpacity = interrupted && Number.isFinite(liveOpacity) ? liveOpacity : closing ? 1 : 0;
  sidebar.dataset.panelMotion = closing ? "collapsing" : "expanding";
  if (expandedWidth > 0) sidebar.style.setProperty("--catalog-sidebar-expanded-body-width", `${expandedWidth}px`);

  const styles = getComputedStyle(sidebar);
  const frames: Keyframe[] = closing
    ? [
        { width: `${startWidth}px`, "--catalog-sidebar-label-opacity": startOpacity },
        { offset: 0.7, "--catalog-sidebar-label-opacity": 0 },
        { width: `${endWidth}px`, "--catalog-sidebar-label-opacity": 0 },
      ]
    : [
        { width: `${startWidth}px`, "--catalog-sidebar-label-opacity": startOpacity },
        ...(interrupted ? [] : [{ offset: 0.2, "--catalog-sidebar-label-opacity": 0 }]),
        { width: `${endWidth}px`, "--catalog-sidebar-label-opacity": 1 },
      ];
  const animation = sidebar.animate(frames, {
    duration: parseDuration(styles.getPropertyValue("--motion-duration-normal").trim()),
    easing: styles.getPropertyValue("--motion-easing-standard").trim(),
  });
  animation.id = `gallery-navigation-${closing ? "out" : "in"}`;

  const finish = () => {
    if (settle !== finish) return;
    settle = undefined;
    if (animation.playState !== "finished") animation.cancel();
    delete sidebar.dataset.panelMotion;
    sidebar.style.removeProperty("--catalog-sidebar-expanded-body-width");
  };
  settle = finish;
  void animation.finished.then(finish, finish);
}
