// Adapted from shadcn/ui new-york-v4. See ../SHADCN-LICENSE.
"use client"

import * as React from "react"
import { clsx as cn } from "clsx"
import { AlertDialog as AlertDialogPrimitive } from "radix-ui"
import { useComposedRefs } from "radix-ui/internal"

import { Button } from "./button.js"
import { handleOverlayContentKeyDown, useDialogStack, useOverlayLayer } from "./overlay-layer.js"
import { PanelShadow } from "./panel-shadow.js"

function AlertDialog({
  ...props
}: React.ComponentProps<typeof AlertDialogPrimitive.Root>) {
  return <AlertDialogPrimitive.Root data-slot="alert-dialog" {...props} />
}

function AlertDialogTrigger({
  ...props
}: React.ComponentProps<typeof AlertDialogPrimitive.Trigger>) {
  return (
    <AlertDialogPrimitive.Trigger data-slot="alert-dialog-trigger" {...props} />
  )
}

function AlertDialogPortal({
  ...props
}: React.ComponentProps<typeof AlertDialogPrimitive.Portal>) {
  return (
    <AlertDialogPrimitive.Portal data-slot="alert-dialog-portal" {...props} />
  )
}

function AlertDialogOverlay({
  className,
  onMouseDown,
  ref,
  ...props
}: React.ComponentProps<typeof AlertDialogPrimitive.Overlay>) {
  const registerSurface = useOverlayLayer("surface")
  return (
    <AlertDialogPrimitive.Overlay
      ref={useComposedRefs(ref, registerSurface)}
      data-slot="alert-dialog-overlay"
      // The dialog stays open on a backdrop tap, so focus must stay in it.
      onMouseDown={(event) => {
        onMouseDown?.(event)
        event.preventDefault()
      }}
      className={cn(
        "kiso-react-overlay",
        className
      )}
      {...props}
    />
  )
}

function AlertDialogContent({
  className,
  children,
  onKeyDown,
  style,
  ref,
  ...props
}: React.ComponentProps<typeof AlertDialogPrimitive.Content>) {
  const registerLayer = useOverlayLayer("layer", undefined, true)
  const [registerStack, stack] = useDialogStack("dialog", true)
  const stackStyle = stack.level > 0 || stack.depth > 0
    ? ({
        ...(stack.level > 0 ? { "--kiso-overlay-level": stack.level } : null),
        ...(stack.depth > 0 ? { "--kiso-dialog-depth": stack.depth } : null),
        ...style,
      } as React.CSSProperties)
    : style
  const overlayStyle = stack.level > 0
    ? ({ "--kiso-overlay-level": stack.level } as React.CSSProperties)
    : undefined
  return (
    <AlertDialogPortal>
      <AlertDialogOverlay
        data-nested={stack.nested ? "" : undefined}
        style={overlayStyle}
      />
      <AlertDialogPrimitive.Content
        ref={useComposedRefs(ref, registerLayer, registerStack)}
        aria-modal="true"
        data-slot="alert-dialog-content"
        data-nested={stack.nested ? "" : undefined}
        data-nested-open={stack.depth > 0 ? "" : undefined}
        className={cn(
          "kiso-react-dialog marked",
          className
        )}
        style={stackStyle}
        onKeyDown={(event) => handleOverlayContentKeyDown(event, onKeyDown)}
        {...props}
      >
        <PanelShadow />
        {children}
      </AlertDialogPrimitive.Content>
    </AlertDialogPortal>
  )
}

function AlertDialogHeader({
  className,
  ...props
}: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="alert-dialog-header"
      className={cn(
        "dialog-header",
        className
      )}
      {...props}
    />
  )
}

function AlertDialogFooter({
  className,
  ...props
}: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="alert-dialog-footer"
      className={cn(
        "dialog-footer",
        className
      )}
      {...props}
    />
  )
}

function AlertDialogTitle({
  className,
  ...props
}: React.ComponentProps<typeof AlertDialogPrimitive.Title>) {
  return (
    <AlertDialogPrimitive.Title
      data-slot="alert-dialog-title"
      className={cn(
        "t-h3",
        className
      )}
      {...props}
    />
  )
}

function AlertDialogDescription({
  className,
  ...props
}: React.ComponentProps<typeof AlertDialogPrimitive.Description>) {
  return (
    <AlertDialogPrimitive.Description
      data-slot="alert-dialog-description"
      className={cn("muted", className)}
      {...props}
    />
  )
}

function AlertDialogAction({
  className,
  variant = "default",
  size = "md",
  ...props
}: React.ComponentProps<typeof AlertDialogPrimitive.Action> &
  Pick<React.ComponentProps<typeof Button>, "variant" | "size">) {
  return (
    <Button variant={variant} size={size} asChild>
      <AlertDialogPrimitive.Action
        data-slot="alert-dialog-action"
        className={cn(className)}
        {...props}
      />
    </Button>
  )
}

function AlertDialogCancel({
  className,
  variant = "default",
  size = "md",
  ...props
}: React.ComponentProps<typeof AlertDialogPrimitive.Cancel> &
  Pick<React.ComponentProps<typeof Button>, "variant" | "size">) {
  return (
    <Button variant={variant} size={size} asChild>
      <AlertDialogPrimitive.Cancel
        data-slot="alert-dialog-cancel"
        className={cn(className)}
        {...props}
      />
    </Button>
  )
}

export {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogOverlay,
  AlertDialogPortal,
  AlertDialogTitle,
  AlertDialogTrigger,
}
