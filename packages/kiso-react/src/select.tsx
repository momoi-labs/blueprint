// Adapted from shadcn/ui new-york-v4. See ../SHADCN-LICENSE.
"use client";

import * as React from "react";
import { clsx as cn } from "clsx";
import { Check } from "lucide-react";
import { Select as SelectPrimitive } from "radix-ui";
import { useComposedRefs } from "radix-ui/internal";

import { useOverlayLayer } from "./overlay-layer.js";

function Select({ ...props }: React.ComponentProps<typeof SelectPrimitive.Root>) {
  return <SelectPrimitive.Root data-slot="select" {...props} />;
}

function SelectGroup({
  ...props
}: React.ComponentProps<typeof SelectPrimitive.Group>) {
  return <SelectPrimitive.Group data-slot="select-group" {...props} />;
}

function SelectValue({
  ...props
}: React.ComponentProps<typeof SelectPrimitive.Value>) {
  return <SelectPrimitive.Value data-slot="select-value" {...props} />;
}

function SelectTrigger({
  className,
  controlSize,
  ...props
}: React.ComponentProps<typeof SelectPrimitive.Trigger> & { controlSize?: "sm" | "md" | "lg" | "xl" }) {
  return (
    <SelectPrimitive.Trigger
      data-slot="select-trigger"
      data-control-size={controlSize}
      className={cn("select", className)}
      {...props}
    />
  );
}

function SelectContent({
  className,
  children,
  position = "popper",
  sideOffset = 4,
  ref,
  ...props
}: React.ComponentProps<typeof SelectPrimitive.Content>) {
  const registerLayer = useOverlayLayer("layer", undefined, true);
  return (
    <SelectPrimitive.Portal>
      <SelectPrimitive.Content
        ref={useComposedRefs(ref, registerLayer)}
        data-slot="select-content"
        position={position}
        sideOffset={sideOffset}
        className={cn("menu kiso-react-floating", className)}
        {...props}
      >
        <SelectPrimitive.Viewport data-slot="select-viewport">
          {children}
        </SelectPrimitive.Viewport>
      </SelectPrimitive.Content>
    </SelectPrimitive.Portal>
  );
}

function SelectLabel({
  className,
  ...props
}: React.ComponentProps<typeof SelectPrimitive.Label>) {
  return (
    <SelectPrimitive.Label
      data-slot="select-label"
      className={cn("menu-label t-caps", className)}
      {...props}
    />
  );
}

function SelectItem({
  className,
  children,
  ...props
}: React.ComponentProps<typeof SelectPrimitive.Item>) {
  return (
    <SelectPrimitive.Item
      data-slot="select-item"
      className={cn("menu-item", className)}
      {...props}
    >
      <SelectPrimitive.ItemText>{children}</SelectPrimitive.ItemText>
      <SelectPrimitive.ItemIndicator
        data-slot="select-item-indicator"
        aria-hidden="true"
      >
        <Check className="icon icon-sm" />
      </SelectPrimitive.ItemIndicator>
    </SelectPrimitive.Item>
  );
}

function SelectSeparator({
  className,
  ...props
}: React.ComponentProps<typeof SelectPrimitive.Separator>) {
  return (
    <SelectPrimitive.Separator
      data-slot="select-separator"
      className={cn("menu-separator", className)}
      {...props}
    />
  );
}

export {
  Select,
  SelectGroup,
  SelectValue,
  SelectTrigger,
  SelectContent,
  SelectLabel,
  SelectItem,
  SelectSeparator,
};
