"use client";
import { PanelShadow } from "./panel-shadow.js"


import * as React from "react";
import { clsx as cn } from "clsx";
import { Dialog as DialogPrimitive } from "radix-ui";
import { useComposedRefs } from "radix-ui/internal";

import { handleOverlayContentKeyDown, useDialogStack, useOverlayLayer } from "./overlay-layer.js";

import {
  DialogBody,
  DialogClose,
  DialogFooter,
  DialogHeader,
  DialogOverlay,
  DialogPortal,
  DialogTitle,
  DialogDescription,
} from "./dialog.js";

const DrawerModalContext = React.createContext(true);

// A Drawer is a Dialog anchored to an edge: same task semantics, same
// accessible name, different placement.
function Drawer({ modal = true, ...props }: React.ComponentProps<typeof DialogPrimitive.Root>) {
  return (
    <DrawerModalContext.Provider value={modal}>
      <DialogPrimitive.Root data-slot="drawer" modal={modal} {...props} />
    </DrawerModalContext.Provider>
  );
}

function DrawerTrigger({
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Trigger>) {
  return <DialogPrimitive.Trigger data-slot="drawer-trigger" {...props} />;
}

function DrawerContent({
  className,
  placement = "bottom",
  children,
  onKeyDown,
  style,
  ref,
  ...props
}: React.ComponentProps<typeof DialogPrimitive.Content> & {
  placement?: "bottom" | "side";
}) {
  const modal = React.useContext(DrawerModalContext);
  const registerLayer = useOverlayLayer("layer", undefined, modal);
  const [registerStack, stack] = useDialogStack("drawer", modal);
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
        data-slot="drawer-content"
        data-placement={placement}
        data-nested={stack.nested ? "" : undefined}
        data-nested-open={stack.depth > 0 ? "" : undefined}
        className={cn("kiso-react-drawer marked", className)}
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

export {
  Drawer,
  DrawerTrigger,
  DrawerContent,
  DialogClose as DrawerClose,
  DialogHeader as DrawerHeader,
  DialogBody as DrawerBody,
  DialogFooter as DrawerFooter,
  DialogTitle as DrawerTitle,
  DialogDescription as DrawerDescription,
};
