// Adapted from shadcn/ui new-york-v4. See ../SHADCN-LICENSE.
"use client";
import { PanelShadow } from "./panel-shadow.js"


import * as React from "react";
import { clsx as cn } from "clsx";
import { Dialog as DialogPrimitive } from "radix-ui";
import { useComposedRefs } from "radix-ui/internal";

import { handleOverlayContentKeyDown, useDialogStack, useOverlayLayer } from "./overlay-layer.js";
import { useIsomorphicLayoutEffect } from "./use-isomorphic-layout-effect.js";

const DialogModalContext = React.createContext(true);

function Dialog({ modal = true, ...props }: React.ComponentProps<typeof DialogPrimitive.Root>) {
  return (
    <DialogModalContext.Provider value={modal}>
      <DialogPrimitive.Root data-slot="dialog" modal={modal} {...props} />
    </DialogModalContext.Provider>
  );
}

function DialogTrigger({
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Trigger>) {
  return <DialogPrimitive.Trigger data-slot="dialog-trigger" {...props} />;
}

function DialogPortal({
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Portal>) {
  return <DialogPrimitive.Portal data-slot="dialog-portal" {...props} />;
}

function DialogClose({
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Close>) {
  return <DialogPrimitive.Close data-slot="dialog-close" {...props} />;
}

function DialogOverlay({
  className,
  ref,
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Overlay>) {
  const registerSurface = useOverlayLayer("surface");
  return (
    <DialogPrimitive.Overlay
      ref={useComposedRefs(ref, registerSurface)}
      data-slot="dialog-overlay"
      className={cn("kiso-react-overlay", className)}
      {...props}
    />
  );
}

function DialogContent({
  className,
  children,
  onKeyDown,
  style,
  ref,
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Content>) {
  const modal = React.useContext(DialogModalContext);
  const registerLayer = useOverlayLayer("layer", undefined, modal);
  const [registerStack, stack] = useDialogStack("dialog", modal);
  const stackStyle = stack.level > 0 || stack.depth > 0
    ? ({
        ...(stack.level > 0 ? { "--kiso-overlay-level": stack.level } : null),
        ...(stack.depth > 0 ? { "--kiso-dialog-depth": stack.depth } : null),
        ...style,
      } as React.CSSProperties)
    : style;
  const overlayStyle = stack.level > 0
    ? ({ "--kiso-overlay-level": stack.level } as React.CSSProperties)
    : undefined;
  return (
    <DialogPortal>
      <DialogOverlay
        data-nested={stack.nested ? "" : undefined}
        style={overlayStyle}
      />
      <DialogPrimitive.Content
        ref={useComposedRefs(ref, registerLayer, registerStack)}
        aria-modal="true"
        data-slot="dialog-content"
        data-nested={stack.nested ? "" : undefined}
        data-nested-open={stack.depth > 0 ? "" : undefined}
        className={cn("kiso-react-dialog marked", className)}
        style={stackStyle}
        onKeyDown={(event) => handleOverlayContentKeyDown(event, onKeyDown)}
        {...props}
      >
        <PanelShadow />
        {children}
      </DialogPrimitive.Content>
    </DialogPortal>
  );
}

function DialogHeader({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="dialog-header"
      className={cn("dialog-header", className)}
      {...props}
    />
  );
}

type BodyScroll = { above: boolean; below: boolean; tabStop: boolean; titleId?: string };

const restingBody: BodyScroll = { above: false, below: false, tabStop: false };

const refreshEvents = ["focusout", "transitionend", "animationend"];

const focusTargets = "a[href], area[href], button, input, select, textarea, summary, iframe, audio[controls], video[controls], [contenteditable], [tabindex]";

function isRendered(element: HTMLElement) {
  return element.getClientRects().length > 0 && getComputedStyle(element).visibility === "visible"
    && element.checkVisibility?.() !== false;
}

function hasTabStop(body: HTMLElement) {
  return Array.from(body.querySelectorAll<HTMLElement>(focusTargets)).some(element =>
    element.tabIndex >= 0 && !element.matches(":disabled") && !element.closest("[inert]") && isRendered(element));
}

function readBodyScroll(body: HTMLElement, previous: BodyScroll): BodyScroll {
  const hidden = body.scrollHeight - body.clientHeight;
  const scrolls = hidden > 1 && /auto|scroll/.test(getComputedStyle(body).overflowY);
  const focused = previous.tabStop && document.activeElement === body;
  if (!scrolls) return focused ? { ...restingBody, tabStop: true, titleId: previous.titleId } : restingBody;
  const tabStop = focused || !hasTabStop(body);
  return {
    above: body.scrollTop >= 1,
    below: hidden - body.scrollTop > 1,
    tabStop,
    titleId: tabStop ? body.closest("[role='dialog'], [role='alertdialog']")?.getAttribute("aria-labelledby") ?? undefined : undefined,
  };
}

function useBodyScroll() {
  const ref = React.useRef<HTMLDivElement>(null);
  const [scroll, setScroll] = React.useState(restingBody);

  useIsomorphicLayoutEffect(() => {
    const body = ref.current;
    if (!body) return;
    let frame = 0;
    const measure = () => {
      setScroll(previous => {
        const next = readBodyScroll(body, previous);
        return next.above === previous.above && next.below === previous.below
          && next.tabStop === previous.tabStop && next.titleId === previous.titleId ? previous : next;
      });
    };
    const schedule = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(measure);
    };
    const sizes = new ResizeObserver(schedule);
    const observeSizes = () => {
      sizes.disconnect();
      sizes.observe(body);
      for (const child of body.children) sizes.observe(child);
    };
    const content = new MutationObserver(records => {
      if (records.some(record => record.type === "childList" && record.target === body)) observeSizes();
      schedule();
    });
    measure();
    observeSizes();
    content.observe(body.closest("[role='dialog'], [role='alertdialog']") ?? body, { childList: true, subtree: true, attributes: true });
    body.addEventListener("scroll", schedule, { passive: true });
    for (const type of refreshEvents) body.addEventListener(type, schedule);
    return () => {
      cancelAnimationFrame(frame);
      sizes.disconnect();
      content.disconnect();
      body.removeEventListener("scroll", schedule);
      for (const type of refreshEvents) body.removeEventListener(type, schedule);
    };
  }, []);

  return [ref, scroll] as const;
}

function DialogBody({ className, ref, ...props }: React.ComponentProps<"div">) {
  const [bodyRef, scroll] = useBodyScroll();
  const region = scroll.tabStop
    ? { tabIndex: 0, role: "group", "aria-labelledby": props["aria-label"] ? undefined : scroll.titleId }
    : undefined;
  return (
    <div
      ref={useComposedRefs(ref, bodyRef)}
      data-slot="dialog-body"
      data-hidden-above={scroll.above ? "" : undefined}
      data-hidden-below={scroll.below ? "" : undefined}
      className={cn("dialog-body", className)}
      {...region}
      {...props}
    />
  );
}

function DialogFooter({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="dialog-footer"
      className={cn("dialog-footer", className)}
      {...props}
    />
  );
}

function DialogTitle({
  className,
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Title>) {
  return (
    <DialogPrimitive.Title
      data-slot="dialog-title"
      className={cn("t-h3", className)}
      {...props}
    />
  );
}

function DialogDescription({
  className,
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Description>) {
  return (
    <DialogPrimitive.Description
      data-slot="dialog-description"
      className={cn("muted", className)}
      {...props}
    />
  );
}

export {
  Dialog,
  DialogTrigger,
  DialogPortal,
  DialogClose,
  DialogOverlay,
  DialogContent,
  DialogHeader,
  DialogBody,
  DialogFooter,
  DialogTitle,
  DialogDescription,
};
