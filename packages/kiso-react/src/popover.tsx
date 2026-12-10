// Adapted from shadcn/ui new-york-v4. See ../SHADCN-LICENSE.
"use client";

import * as React from "react";
import { clsx as cn } from "clsx";
import { Popover as PopoverPrimitive } from "radix-ui";
import { useComposedRefs } from "radix-ui/internal";

import { handleOverlayContentKeyDown, useOverlayLayer } from "./overlay-layer.js";

const PopoverModalContext = React.createContext(false);

function Popover({
  modal = false,
  ...props
}: React.ComponentProps<typeof PopoverPrimitive.Root>) {
  return (
    <PopoverModalContext.Provider value={modal}>
      <PopoverPrimitive.Root data-slot="popover" modal={modal} {...props} />
    </PopoverModalContext.Provider>
  );
}

function PopoverTrigger({
  ...props
}: React.ComponentProps<typeof PopoverPrimitive.Trigger>) {
  return <PopoverPrimitive.Trigger data-slot="popover-trigger" {...props} />;
}

function PopoverAnchor({
  ...props
}: React.ComponentProps<typeof PopoverPrimitive.Anchor>) {
  return <PopoverPrimitive.Anchor data-slot="popover-anchor" {...props} />;
}

function PopoverClose({
  ...props
}: React.ComponentProps<typeof PopoverPrimitive.Close>) {
  return <PopoverPrimitive.Close data-slot="popover-close" {...props} />;
}

function PopoverContent({
  className,
  align = "start",
  sideOffset = 4,
  onKeyDown,
  ref,
  ...props
}: React.ComponentProps<typeof PopoverPrimitive.Content>) {
  const modal = React.useContext(PopoverModalContext);
  const registerLayer = useOverlayLayer("layer", undefined, modal);
  return (
    <PopoverPrimitive.Portal>
      <PopoverPrimitive.Content
        ref={useComposedRefs(ref, registerLayer)}
        data-slot="popover-content"
        align={align}
        sideOffset={sideOffset}
        className={cn("kiso-react-popover kiso-react-floating", className)}
        onKeyDown={(event) => handleOverlayContentKeyDown(event, onKeyDown)}
        {...props}
      />
    </PopoverPrimitive.Portal>
  );
}

export {
  Popover,
  PopoverTrigger,
  PopoverAnchor,
  PopoverClose,
  PopoverContent,
};
