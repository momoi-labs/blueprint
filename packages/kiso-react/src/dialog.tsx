// Adapted from shadcn/ui new-york-v4. See ../SHADCN-LICENSE.
"use client";
import { PanelShadow } from "./panel-shadow.js"


import * as React from "react";
import { clsx as cn } from "clsx";
import { Dialog as DialogPrimitive } from "radix-ui";
import { useComposedRefs } from "radix-ui/internal";

import { handleOverlayContentKeyDown, useOverlayLayer } from "./overlay-layer.js";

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
  ref,
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Content>) {
  const modal = React.useContext(DialogModalContext);
  const registerLayer = useOverlayLayer("layer", undefined, modal);
  return (
    <DialogPortal>
      <DialogOverlay />
      <DialogPrimitive.Content
        ref={useComposedRefs(ref, registerLayer)}
        aria-modal="true"
        data-slot="dialog-content"
        className={cn("kiso-react-dialog marked", className)}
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

function DialogBody({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="dialog-body"
      className={cn("dialog-body", className)}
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
