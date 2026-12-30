"use client"

import * as React from "react"
import { createPortal } from "react-dom"
import { hideOthers } from "aria-hidden"
import { clsx as cn } from "clsx"
import { Maximize2, X } from "lucide-react"
import { Dialog as DialogPrimitive } from "radix-ui"
import { DismissableLayer, FocusGuards, FocusScope, useComposedRefs } from "radix-ui/internal"

import { Button } from "./button.js"
import { ChartFillContext, estimateExpandedChartDims, type ChartFillSeed } from "./chart-fill.js"
import { DialogBody, DialogHeader } from "./dialog.js"
import {
  getReactFiber,
  getRegisteredOverlaysAfter,
  hasLoopingFocusScope,
  hasModalOverlayBefore,
  hasRegisteredOverlayNode,
  reserveOverlaySeq,
  subscribeOverlayLayers,
  suppressFocusScopeForCurrentEvent,
  useDialogStack,
  useOverlayLayer,
  type ReactFiberNode,
} from "./overlay-layer.js"
import { GridPane, PaneGrid, type GridPaneProps, type PaneGridProps } from "./pane-grid.js"
import { PanelShadow } from "./panel-shadow.js"
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "./tooltip.js"
import { useIsomorphicLayoutEffect } from "./use-isomorphic-layout-effect.js"

/* A dashboard is a PaneGrid: the product seeds each panel's size and row, and
   the reader moves and resizes panels. The product persists the layout. */

type Expand = (from: Element | null) => void
const ExpandContext = React.createContext<{ register: (id: string, expand: Expand) => () => void } | null>(null)

const NON_TEXT_INPUT_TYPES = new Set([
  "checkbox",
  "radio",
  "button",
  "submit",
  "reset",
  "image",
  "file",
  "color",
  "range",
])

const DATE_TIME_INPUT_TYPES = new Set([
  "date",
  "datetime-local",
  "month",
  "time",
  "week",
])

const forwardedEscapes = new WeakSet<KeyboardEvent>()
const blockedForwards = new WeakSet<KeyboardEvent>()
const handledByOwnLayer = new WeakSet<KeyboardEvent>()
const higherEscapedInCapture = new WeakSet<KeyboardEvent>()
const syntheticOverlayEvents = new WeakSet<Event>()

const toElement = (target: EventTarget | null): Element | null =>
  target instanceof Element ? target : target instanceof Node ? target.parentElement : null

const typing = (target: EventTarget | null) => {
  const el = toElement(target)
  return !!el && (!!el.closest("input, textarea, select") || (el instanceof HTMLElement && el.isContentEditable))
}

const SCROLL_KEYS: Record<string, number> = {
  ArrowDown: 1,
  PageDown: 1,
  End: 1,
  " ": 1,
  ArrowUp: -1,
  PageUp: -1,
  Home: -1,
}

const RAW_POPPER_LAYER_SELECTOR = "[data-radix-popper-content-wrapper] > [data-state='open']"
const RAW_DIALOG_SELECTOR = "[role='dialog'][data-state='open'], [role='alertdialog'][data-state='open']"
const PREEXISTING_RAW_SELECTOR = "[data-radix-popper-content-wrapper], [data-radix-popper-content-wrapper] > *, [role='dialog'], [role='alertdialog'], [data-state='open']"

function horizontalScrollRange(node: Element, style: CSSStyleDeclaration): [number, number] {
  const span = node.scrollWidth - node.clientWidth
  if (span <= 0) return [0, 0]
  return style.direction === "rtl" ? [-span, 0] : [0, span]
}

function verticalBounds(node: Element, dir: number, style = getComputedStyle(node)): number | null {
  if (style.overflowY !== "auto" && style.overflowY !== "scroll" && style.overflowY !== "overlay") return null
  const maxY = node.scrollHeight - node.clientHeight
  return maxY > 0 && ((dir > 0 && node.scrollTop < maxY) || (dir < 0 && node.scrollTop > 0)) ? maxY : null
}

function horizontalBounds(node: Element, dir: number, style = getComputedStyle(node)): [number, number] | null {
  if (style.overflowX !== "auto" && style.overflowX !== "scroll" && style.overflowX !== "overlay") return null
  const [minX, maxX] = horizontalScrollRange(node, style)
  return maxX > minX && ((dir > 0 && node.scrollLeft < maxX) || (dir < 0 && node.scrollLeft > minX)) ? [minX, maxX] : null
}

function wheelPixelDelta(event: WheelEvent, node: Element): [number, number] {
  if (event.deltaMode === 1) return [event.deltaX * 40, event.deltaY * 40]
  if (event.deltaMode === 2) {
    return [
      event.deltaX * (node.clientWidth || window.innerWidth),
      event.deltaY * (node.clientHeight || window.innerHeight),
    ]
  }
  return [event.deltaX, event.deltaY]
}

function isViewportScrollbar(event: { target: EventTarget | null; clientX: number; clientY: number }): boolean {
  if (event.target !== document.documentElement && event.target !== document.body) return false
  const docEl = document.documentElement
  return event.clientX < docEl.clientLeft
    || event.clientX >= docEl.clientLeft + docEl.clientWidth
    || event.clientY < docEl.clientTop
    || event.clientY >= docEl.clientTop + docEl.clientHeight
}

const SWALLOWED_POINTER_EVENTS = ["mousedown", "pointerup", "mouseup", "click", "auxclick", "contextmenu"] as const

function swallowOutsidePointer(originEvent: PointerEvent, onBlockedClick?: (clickEvent: MouseEvent) => void) {
  let releaseTimer = 0
  const releaseDelay = originEvent.pointerType === "touch" ? 400 : 50
  const onNextPointerDown = (event: Event) => {
    if (event !== originEvent && !syntheticOverlayEvents.has(event)) cleanup()
  }
  const stop = (event: Event) => {
    if (syntheticOverlayEvents.has(event)) return
    event.preventDefault()
    event.stopImmediatePropagation()
    if (event.type === "click") {
      cleanup()
      onBlockedClick?.(event as MouseEvent)
    } else if (event.type === "pointerup" || event.type === "mouseup") {
      window.clearTimeout(releaseTimer)
      releaseTimer = window.setTimeout(cleanup, releaseDelay)
    }
  }
  const cleanup = () => {
    window.clearTimeout(releaseTimer)
    window.removeEventListener("pointerdown", onNextPointerDown, { capture: true })
    for (const type of SWALLOWED_POINTER_EVENTS) {
      window.removeEventListener(type, stop, { capture: true })
    }
    window.removeEventListener("pointercancel", cleanup, { capture: true })
    window.removeEventListener("blur", cleanup)
  }
  window.addEventListener("pointerdown", onNextPointerDown, { capture: true })
  for (const type of SWALLOWED_POINTER_EVENTS) {
    window.addEventListener(type, stop, { capture: true })
  }
  window.addEventListener("pointercancel", cleanup, { capture: true })
  window.addEventListener("blur", cleanup)
}

function scrollWithinByKey(surface: HTMLElement, target: EventTarget | null, key: string, dir: number): boolean {
  const stop = surface.parentElement
  let node = toElement(target)
  while (node && node !== stop) {
    const maxY = verticalBounds(node, dir)
    if (maxY !== null) {
      if (key === "Home") node.scrollTop = 0
      else if (key === "End") node.scrollTop = maxY
      else {
        const step = key === "ArrowDown" || key === "ArrowUp" ? 40 : Math.max(40, Math.round(node.clientHeight * 0.875))
        node.scrollTop = Math.max(0, Math.min(maxY, node.scrollTop + dir * step))
      }
      return true
    }
    node = node.parentElement
  }
  return false
}

function canScrollWithin(surface: HTMLElement, target: EventTarget | null, deltaX: number, deltaY: number): boolean {
  const stop = surface.parentElement
  let node = toElement(target)
  while (node && node !== stop) {
    const style = getComputedStyle(node)
    if (deltaY !== 0 && verticalBounds(node, deltaY, style) !== null) return true
    if (deltaX !== 0 && horizontalBounds(node, deltaX, style) !== null) return true
    node = node.parentElement
  }
  return false
}

function hasOverflowingVerticalAncestor(surface: HTMLElement, target: EventTarget | null): boolean {
  const stop = surface.parentElement
  let node = toElement(target)
  while (node && node !== stop) {
    const style = getComputedStyle(node)
    if ((style.overflowY === "auto" || style.overflowY === "scroll" || style.overflowY === "overlay")
      && node.scrollHeight > node.clientHeight) {
      return true
    }
    node = node.parentElement
  }
  return false
}

const ATOMIC_EDITABLE_TAGS = new Set([
  "AREA", "AUDIO", "BASE", "BR", "BUTTON", "CANVAS", "COL", "DATALIST",
  "EMBED", "HR", "IFRAME", "IMG", "INPUT", "LINK", "MAP",
  "META", "METER", "OBJECT", "OPTGROUP", "OPTION", "OUTPUT", "PARAM",
  "PICTURE", "PROGRESS", "SCRIPT", "SELECT", "SOURCE", "STYLE", "SVG",
  "TEMPLATE", "TEXTAREA", "TRACK", "VIDEO", "WBR",
])

const MODIFIER_INIT_MAP = [
  ["AltGraph", "modifierAltGraph"],
  ["CapsLock", "modifierCapsLock"],
  ["Fn", "modifierFn"],
  ["FnLock", "modifierFnLock"],
  ["Hyper", "modifierHyper"],
  ["NumLock", "modifierNumLock"],
  ["ScrollLock", "modifierScrollLock"],
  ["Super", "modifierSuper"],
  ["Symbol", "modifierSymbol"],
  ["SymbolLock", "modifierSymbolLock"],
] as const

function mouseEventInit(origin: MouseEvent): MouseEventInit {
  const modifiers: Record<string, boolean> = {}
  if (typeof origin.getModifierState === "function") {
    for (const [key, prop] of MODIFIER_INIT_MAP) {
      if (origin.getModifierState(key)) modifiers[prop] = true
    }
  }
  return {
    bubbles: origin.bubbles,
    cancelable: origin.cancelable,
    composed: origin.composed,
    view: origin.view,
    detail: origin.detail,
    screenX: origin.screenX,
    screenY: origin.screenY,
    clientX: origin.clientX,
    clientY: origin.clientY,
    movementX: origin.movementX,
    movementY: origin.movementY,
    ctrlKey: origin.ctrlKey,
    shiftKey: origin.shiftKey,
    altKey: origin.altKey,
    metaKey: origin.metaKey,
    button: origin.button,
    buttons: origin.buttons,
    relatedTarget: origin.relatedTarget,
    ...modifiers,
  }
}

function pointerEventInit(origin: PointerEvent): PointerEventInit {
  const penAngles = origin as PointerEvent & { altitudeAngle?: number; azimuthAngle?: number }
  return {
    ...mouseEventInit(origin),
    pointerId: origin.pointerId,
    width: origin.width,
    height: origin.height,
    pressure: origin.pressure,
    tangentialPressure: origin.tangentialPressure,
    tiltX: origin.tiltX,
    tiltY: origin.tiltY,
    ...(typeof penAngles.altitudeAngle === "number" ? { altitudeAngle: penAngles.altitudeAngle } : {}),
    ...(typeof penAngles.azimuthAngle === "number" ? { azimuthAngle: penAngles.azimuthAngle } : {}),
    twist: origin.twist,
    pointerType: origin.pointerType,
    isPrimary: origin.isPrimary,
  }
}

type FocusableElement = HTMLElement | SVGElement

const isFocusableElement = (node: unknown): node is FocusableElement =>
  node instanceof HTMLElement || node instanceof SVGElement

type RadixDismissableLayerInfo = {
  modal: boolean
  onEscapeKeyDown?: (event: KeyboardEvent) => void
  onDismiss?: () => void
}

function getRadixDismissableLayerInfo(node: Element): RadixDismissableLayerInfo | null {
  let cur = getReactFiber(node)?.return ?? null
  let crossedWrapper = false
  while (cur) {
    if (cur.type === DismissableLayer.DismissableLayer) {
      const props = cur.memoizedProps
      return {
        modal: props?.disableOutsidePointerEvents === true,
        onEscapeKeyDown: typeof props?.onEscapeKeyDown === "function"
          ? (props.onEscapeKeyDown as (event: KeyboardEvent) => void)
          : undefined,
        onDismiss: typeof props?.onDismiss === "function"
          ? (props.onDismiss as () => void)
          : undefined,
      }
    }
    if (cur.stateNode instanceof Element) {
      if (!crossedWrapper && cur.stateNode === node.parentElement && cur.stateNode.hasAttribute("data-radix-popper-content-wrapper")) {
        crossedWrapper = true
        cur = cur.return ?? null
        continue
      }
      return null
    }
    cur = cur.return ?? null
  }
  return null
}

// Forward an Escape keydown directly to a retained layer's Radix DismissableLayer handlers
// when its own document listener is blocked by ExpandedPanelDialog sitting higher in Radix's layer set.
function dispatchRetainedLayerEscape(node: HTMLElement, origin: KeyboardEvent): boolean {
  const info = getRadixDismissableLayerInfo(node)
  if (!info) return false
  info.onEscapeKeyDown?.(origin)
  if (!origin.defaultPrevented) {
    info.onDismiss?.()
  }
  return true
}

type TabCaptureSnapshot = {
  exposed: HTMLElement[]
  curSurface: HTMLElement | null
  emptySurface: boolean
  atBackwardBoundary: boolean
  atForwardBoundary: boolean
  restoreFocusScope: (() => void) | null
}
const tabCaptureSnapshots = new WeakMap<KeyboardEvent, TabCaptureSnapshot>()

function getRadixLayersSet(node: Element): Set<HTMLElement> | null {
  let cur = getReactFiber(node)
  while (cur) {
    let dep = cur.dependencies?.firstContext ?? null
    while (dep) {
      const layers = dep.memoizedValue?.layers
      if (layers instanceof Set) return layers
      dep = dep.next ?? null
    }
    cur = cur.return ?? null
  }
  return null
}

function isRadixOverlaySurface(node: Element): boolean {
  let cur = getReactFiber(node)?.return ?? null
  while (cur) {
    if (cur.type === DialogPrimitive.Overlay) return true
    if (cur.stateNode instanceof Element) return false
    cur = cur.return ?? null
  }
  return false
}

function isInPanelReactTree(node: Element | null, dialog: HTMLElement | null): boolean {
  if (!node || !dialog) return false
  if (dialog.contains(node)) return true
  let host: Element | null = node
  let cur: ReactFiberNode | null = null
  while (host) {
    cur = getReactFiber(host)
    if (cur) break
    host = host.parentElement
  }
  while (cur) {
    if (cur.stateNode === dialog) return true
    cur = cur.return ?? null
  }
  return false
}

const TABBABLE_SELECTOR = [
  "a[href]",
  "area[href]",
  "button:not(:disabled)",
  "input:not(:disabled):not([type='hidden'])",
  "select:not(:disabled)",
  "textarea:not(:disabled)",
  "summary",
  "audio[controls]",
  "video[controls]",
  "[contenteditable]:not([contenteditable='false'])",
  "[tabindex]",
].join(",")

function isElementVisible(el: FocusableElement): boolean {
  if (!el.isConnected || el.closest("[hidden], [inert], [aria-hidden='true']")) return false
  if (el.getClientRects().length === 0) return false
  let cur: Element | null = el
  while (cur && cur !== document.documentElement) {
    const style = getComputedStyle(cur)
    if (style.display === "none" || style.visibility === "hidden" || style.visibility === "collapse") return false
    cur = cur.parentElement
  }
  return true
}

function isTabbableCandidate(node: Element, root: HTMLElement): node is FocusableElement {
  if (!isFocusableElement(node) || node.tabIndex < 0 || node.matches(":disabled") || !isElementVisible(node)) return false
  if (node instanceof HTMLInputElement && node.type === "radio" && node.name && !node.checked) {
    const scope = node.form ?? root
    const radios = scope.querySelectorAll<HTMLInputElement>(`input[type="radio"][name="${CSS.escape(node.name)}"]`)
    if (Array.from(radios).some(r => r.checked && isElementVisible(r))) return false
  }
  return true
}

function getTabbableEdges(root: HTMLElement): [FocusableElement | null, FocusableElement | null] {
  if (!isElementVisible(root)) return [null, null]
  const nodes = root.querySelectorAll<Element>(TABBABLE_SELECTOR)
  let first: FocusableElement | null = null
  let firstIdx = -1
  for (let i = 0; i < nodes.length; i++) {
    const node = nodes[i]!
    if (isTabbableCandidate(node, root)) {
      first = node
      firstIdx = i
      break
    }
  }
  if (!first) return [null, null]
  for (let i = nodes.length - 1; i > firstIdx; i--) {
    const node = nodes[i]!
    if (isTabbableCandidate(node, root)) return [first, node]
  }
  return [first, first]
}

function getTabbableElements(root: HTMLElement): FocusableElement[] {
  const result: FocusableElement[] = []
  if (!isElementVisible(root)) return result
  for (const node of root.querySelectorAll<Element>(TABBABLE_SELECTOR)) {
    if (isTabbableCandidate(node, root)) result.push(node)
  }
  return result
}

function isRestorableFocusTarget(el: FocusableElement | null | undefined, container: Element): el is FocusableElement {
  if (!el || !el.isConnected || !container.contains(el)) return false
  return !el.matches(":disabled") && isElementVisible(el)
}

function focusFirstValid(
  candidates: Array<FocusableElement | null | undefined>,
  rejectTarget?: Element | null,
): boolean {
  for (const candidate of candidates) {
    if (!candidate || candidate === rejectTarget || !candidate.isConnected) continue
    if (candidate.matches(":disabled") || !isElementVisible(candidate)) continue
    candidate.focus({ preventScroll: true })
    if (document.activeElement === candidate) return true
  }
  return false
}

function isSubtreeHidden(el: Element, style: CSSStyleDeclaration): boolean {
  return (el instanceof HTMLElement && Boolean(el.hidden)) || style.display === "none"
}

function isVisibilityHidden(style: CSSStyleDeclaration): boolean {
  return style.visibility === "hidden" || style.visibility === "collapse"
}

function isCollapsibleWhitespace(text: string, style: CSSStyleDeclaration | null): boolean {
  const ws = style?.whiteSpace ?? "normal"
  if (ws === "pre" || ws === "pre-wrap" || ws === "break-spaces") return false
  if (ws === "pre-line") return /^[ \t\r\f]*$/.test(text)
  return /^[ \t\r\n\f]*$/.test(text)
}

function editingHostOf(el: HTMLElement): HTMLElement {
  let host = el
  while (host.parentElement?.isContentEditable) host = host.parentElement
  return host
}

function findEditableBoundary(
  parent: Node,
  dir: number,
  parentStyle = parent instanceof Element ? getComputedStyle(parent) : null,
): { target: Node; offset: number } | null {
  const kids = parent.childNodes
  const start = dir > 0 ? kids.length - 1 : 0
  const step = dir > 0 ? -1 : 1
  const textHidden = parentStyle ? isVisibilityHidden(parentStyle) : false
  let fallbackBr: number | null = null
  for (let i = start; i >= 0 && i < kids.length; i += step) {
    const child = kids[i]!
    if (child.nodeType === Node.TEXT_NODE) {
      if (textHidden) continue
      const text = child.textContent ?? ""
      if (text.length === 0 || isCollapsibleWhitespace(text, parentStyle)) continue
      return { target: child, offset: dir > 0 ? text.length : 0 }
    }
    if (child.nodeType === Node.ELEMENT_NODE) {
      const el = child as Element
      const style = getComputedStyle(el)
      if (isSubtreeHidden(el, style)) continue
      const visHidden = isVisibilityHidden(style)
      if (el.tagName === "BR") {
        if (visHidden) continue
        if (dir > 0) {
          if (fallbackBr === null) { fallbackBr = i; continue }
          return { target: parent, offset: fallbackBr }
        }
        return { target: parent, offset: i }
      }
      if (dir > 0 && fallbackBr !== null && style.display !== "contents" && !style.display.startsWith("inline")) {
        return { target: parent, offset: fallbackBr }
      }
      if (!(el instanceof HTMLElement) || !el.isContentEditable || ATOMIC_EDITABLE_TAGS.has(el.tagName)) {
        if (visHidden) continue
        return { target: parent, offset: dir > 0 ? i + 1 : i }
      }
      const inner = findEditableBoundary(el, dir, style)
      if (inner) return inner
      if (!visHidden && el.childNodes.length === 0 && style.display !== "inline" && el.getBoundingClientRect().height > 0) {
        return { target: el, offset: 0 }
      }
    }
  }
  if (fallbackBr !== null) return { target: parent, offset: fallbackBr }
  return null
}

function moveEditableBoundary(editable: HTMLElement, dir: number, extend: boolean) {
  const sel = window.getSelection()
  if (!sel) return
  const boundary = findEditableBoundary(editable, dir)
    ?? { target: editable, offset: dir > 0 ? editable.childNodes.length : 0 }
  if (extend && sel.rangeCount > 0) sel.extend(boundary.target, boundary.offset)
  else sel.collapse(boundary.target, boundary.offset)
}

export type DashboardGridProps = PaneGridProps
export function DashboardGrid({ className, onPointerMove, onPointerLeave, ...props }: DashboardGridProps) {
  const grid = React.useRef<HTMLElement>(null)
  const panels = React.useRef(new Map<string, Expand>())
  // A click on a pane head starts a move and does not focus it, so a mouse
  // reader rarely has a focused pane. The latest input wins: after the pointer
  // moves, V expands the pane under it; after another key, the focused pane.
  const pointed = React.useRef<string | null>(null)
  const pointerLast = React.useRef(false)
  const context = React.useMemo(() => ({
    register: (id: string, expand: Expand) => {
      panels.current.set(id, expand)
      return () => { if (panels.current.get(id) === expand) panels.current.delete(id) }
    },
  }), [])
  React.useEffect(() => {
    const listener = (event: KeyboardEvent) => {
      if (event.key !== "v" && event.key !== "V") { pointerLast.current = false; return }
      if (event.ctrlKey || event.metaKey || event.altKey || event.repeat || event.defaultPrevented || typing(event.target)) return
      if (document.querySelector(RAW_DIALOG_SELECTOR)) return
      const target = event.target instanceof Element ? event.target : null
      const pane = target?.closest<HTMLElement>("[data-pane-id]")
      const focused = pane && grid.current?.contains(pane) ? pane.dataset.paneId : undefined
      const id = pointerLast.current && pointed.current ? pointed.current
        : focused ?? (target === document.body ? pointed.current : null)
      const expand = id ? panels.current.get(id) : undefined
      if (!expand) return
      event.preventDefault()
      expand(id === focused ? target : null)
    }
    document.addEventListener("keydown", listener)
    return () => document.removeEventListener("keydown", listener)
  }, [])
  return <ExpandContext.Provider value={context}>
    <PaneGrid ref={grid} data-slot="dashboard-grid" className={cn("dashboard-grid", className)}
      onPointerMove={event => {
        pointed.current = (event.target as Element).closest<HTMLElement>("[data-pane-id]")?.dataset.paneId ?? null
        pointerLast.current = true
        onPointerMove?.(event)
      }}
      onPointerLeave={event => { pointed.current = null; onPointerLeave?.(event) }}
      {...props} />
  </ExpandContext.Provider>
}

function ExpandedPanelOverlay({ ref, seq, nested, level }: { ref?: React.Ref<HTMLDivElement>; seq: number; nested?: boolean; level?: number }) {
  const registerSurface = DismissableLayer.useDismissableLayerSurface()
  const registerOverlay = useOverlayLayer("surface", seq)
  const composed = useComposedRefs(ref, registerSurface, registerOverlay)
  const style: React.CSSProperties = level && level > 0
    ? { pointerEvents: "auto", "--kiso-overlay-level": level } as React.CSSProperties
    : { pointerEvents: "auto" }
  return <div ref={composed} data-slot="dialog-overlay" data-state="open" data-nested={nested ? "" : undefined} className="kiso-react-overlay" style={style} />
}

function ExpandedPanelDialog({ title, opener, activeDialog, seed, onClose, children }: {
  title: React.ReactNode
  opener: React.RefObject<FocusableElement | null>
  activeDialog: React.RefObject<HTMLDivElement | null>
  seed: ChartFillSeed | null
  onClose: () => void
  children: React.ReactNode
}) {
  FocusGuards.useFocusGuards()
  const [ownSeq] = React.useState(reserveOverlaySeq)
  const registerOwnLayer = useOverlayLayer("layer", ownSeq, true)
  const [registerStack, stack] = useDialogStack("dialog", true)
  const overlayRef = React.useRef<HTMLDivElement>(null)
  const dialogRef = React.useRef<HTMLDivElement>(null)
  const composedDialogRef = useComposedRefs(dialogRef, registerOwnLayer, registerStack)
  const bodyRef = React.useRef<HTMLDivElement>(null)
  const rafRef = React.useRef(0)
  const escapeTimerRef = React.useRef(0)
  const escapeRafRef = React.useRef(0)
  const outsideRetryRafRef = React.useRef(0)
  const higherOnPointerDownRef = React.useRef(false)
  const ownPointerDownOutsideCountRef = React.useRef(0)
  const [higherLayerOpen, setHigherLayerOpen] = React.useState(false)
  const [topLayerNode, setTopLayerNode] = React.useState<HTMLElement | null>(null)
  const higherLayerOpenRef = React.useRef(false)
  const trapSuspendedRef = React.useRef(false)
  const wasHigherOpenRef = React.useRef(false)
  const prevTopLayerRef = React.useRef<HTMLElement | null>(null)
  const pendingHigherFocusRef = React.useRef<FocusableElement | null>(null)
  const lastPanelFocusRef = React.useRef<FocusableElement | null>(null)
  const lastFocusByLayerRef = React.useRef(new WeakMap<HTMLElement, FocusableElement>())
  const lastExposedFocusRef = React.useRef<FocusableElement | null>(null)
  const focusRestoreTimerRef = React.useRef(0)
  const retainedLayersRef = React.useRef(new WeakSet<Element>())
  const [lockOutsidePointer] = React.useState(() => typeof document !== "undefined" && document.body.style.pointerEvents === "none")
  const [preexistingRawLayers] = React.useState(() => {
    const layers = new Set<Element>()
    if (typeof document === "undefined") return layers
    for (const node of document.querySelectorAll(PREEXISTING_RAW_SELECTOR)) {
      if (node.getAttribute("data-state") === "closed") continue
      if (node.hasAttribute("data-radix-popper-content-wrapper") && node.querySelector(":scope > [data-state='closed']")) continue
      layers.add(node)
    }
    return layers
  })
  const registeredRawLayersRef = React.useRef<HTMLElement[]>([])
  const registeredRawSurfacesRef = React.useRef<Set<HTMLElement>>(new Set())
  const rawLayerSeqRef = React.useRef(new WeakMap<HTMLElement, number>())
  const flushObserverRef = React.useRef<(() => void) | null>(null)
  const undoHideRef = React.useRef<(() => void) | null>(null)
  const hiddenTargetsRef = React.useRef<HTMLElement[]>([])
  const hideActiveRef = React.useRef(false)
  const syncingAriaRef = React.useRef(false)
  const pendingForceAriaRef = React.useRef(false)
  const exposedAncestorsRef = React.useRef(new Map<HTMLElement, { ariaHidden: string | null; dataAriaHidden: string | null }>())

  const hasLowerModalHiding = React.useCallback((anc: Element): boolean => {
    if (hasModalOverlayBefore(ownSeq, anc)) return true
    for (const node of preexistingRawLayers) {
      if (!node.isConnected || node.getAttribute("data-state") === "closed" || anc.contains(node)) continue
      const info = getRadixDismissableLayerInfo(node)
      if (info ? info.modal : node.getAttribute("aria-modal") === "true") return true
    }
    return false
  }, [ownSeq, preexistingRawLayers])

  const exposeHiddenAncestors = React.useCallback((targets: HTMLElement[], dialog: HTMLElement) => {
    const kept = exposedAncestorsRef.current
    for (const target of targets) {
      if (target === dialog) continue
      let anc = target.parentElement
      while (anc && anc !== document.body && anc !== document.documentElement) {
        const ariaHidden = anc.getAttribute("aria-hidden")
        const dataAriaHidden = anc.getAttribute("data-aria-hidden")
        if (ariaHidden === "true" || dataAriaHidden !== null) {
          // Never strip another non-lower modal's aria-hidden mask (for instance a higher AlertDialog).
          if (dataAriaHidden !== null && !hasLowerModalHiding(anc)) {
            anc = anc.parentElement
            continue
          }
          if (!kept.has(anc)) {
            kept.set(anc, { ariaHidden, dataAriaHidden })
          }
          anc.removeAttribute("aria-hidden")
          anc.removeAttribute("data-aria-hidden")
        }
        anc = anc.parentElement
      }
    }
  }, [hasLowerModalHiding])

  const restoreExposedAncestors = React.useCallback(() => {
    for (const [anc, prevAttrs] of exposedAncestorsRef.current) {
      if (!anc.isConnected) continue
      if (prevAttrs.dataAriaHidden !== null && !hasLowerModalHiding(anc)) continue
      if (prevAttrs.ariaHidden !== null) anc.setAttribute("aria-hidden", prevAttrs.ariaHidden)
      if (prevAttrs.dataAriaHidden !== null) anc.setAttribute("data-aria-hidden", prevAttrs.dataAriaHidden)
    }
    exposedAncestorsRef.current.clear()
  }, [hasLowerModalHiding])

  const seqForRaw = React.useCallback((node: HTMLElement): number => {
    const existing = rawLayerSeqRef.current.get(node)
    if (existing !== undefined) return existing
    const seq = reserveOverlaySeq()
    rawLayerSeqRef.current.set(node, seq)
    return seq
  }, [])

  const getActiveHigherLayerEntries = React.useCallback((): { node: HTMLElement; seq: number; modal: boolean }[] => {
    flushObserverRef.current?.()
    const dialog = dialogRef.current
    if (!dialog) return []
    const items: { node: HTMLElement; seq: number; modal: boolean }[] = []
    const indexByNode = new Map<HTMLElement, number>()
    const add = (node: HTMLElement, seq: number, modal: boolean) => {
      if (node === dialog || dialog.contains(node)) return
      if (!node.isConnected || node.getAttribute("data-state") === "closed") return
      if (node.closest("[data-slot='toast-viewport']")) return
      const existingIndex = indexByNode.get(node)
      if (existingIndex !== undefined) {
        if (modal) items[existingIndex]!.modal = true
        return
      }
      indexByNode.set(node, items.length)
      items.push({ node, seq, modal })
    }
    for (const entry of getRegisteredOverlaysAfter(ownSeq)) {
      if (entry.kind === "layer") add(entry.node, entry.seq, entry.modal)
    }
    for (const node of registeredRawLayersRef.current) {
      if (preexistingRawLayers.has(node) || hasRegisteredOverlayNode(node)) continue
      const modal = getRadixDismissableLayerInfo(node)?.modal ?? (node.getAttribute("aria-modal") === "true")
      add(node, seqForRaw(node), modal)
    }
    for (const node of document.querySelectorAll<HTMLElement>(RAW_POPPER_LAYER_SELECTOR)) {
      if (preexistingRawLayers.has(node) || hasRegisteredOverlayNode(node) || node.getAttribute("role") === "tooltip") continue
      const info = getRadixDismissableLayerInfo(node)
      if (info) add(node, seqForRaw(node), info.modal)
    }
    for (const node of document.querySelectorAll<HTMLElement>(RAW_DIALOG_SELECTOR)) {
      if (preexistingRawLayers.has(node) || hasRegisteredOverlayNode(node)) continue
      const info = getRadixDismissableLayerInfo(node)
      if (info) add(node, seqForRaw(node), info.modal)
      else if (isInPanelReactTree(node, dialog)) add(node, seqForRaw(node), node.getAttribute("aria-modal") === "true")
    }
    items.sort((a, b) => a.seq - b.seq)
    return items
  }, [ownSeq, preexistingRawLayers, seqForRaw])

  const getHighestOpenLayer = React.useCallback((): HTMLElement | null => {
    const layers = getActiveHigherLayerEntries()
    return layers[layers.length - 1]?.node ?? null
  }, [getActiveHigherLayerEntries])

  const hasHigherOpenLayer = React.useCallback(() => getHighestOpenLayer() !== null, [getHighestOpenLayer])

  const getExposedFocusSurfaces = React.useCallback((dialog: HTMLElement): HTMLElement[] => {
    const activeItems = getActiveHigherLayerEntries().filter(item => item.node.isConnected && !dialog.contains(item.node))
    for (let i = activeItems.length - 1; i >= 0; i--) {
      if (activeItems[i]!.modal) {
        return activeItems.slice(i).map(item => item.node)
      }
    }
    return [dialog, ...activeItems.map(item => item.node)]
  }, [getActiveHigherLayerEntries])

  const computeExposedState = React.useCallback((dialog: HTMLElement) => {
    const activeItems = getActiveHigherLayerEntries().filter(item => item.node.isConnected && !dialog.contains(item.node))
    let exposeFrom = 0
    let hasHigherModal = false
    for (let i = activeItems.length - 1; i >= 0; i--) {
      if (activeItems[i]!.modal) {
        exposeFrom = i
        hasHigherModal = true
        break
      }
    }
    const exposedNodes = activeItems.slice(exposeFrom).map(item => item.node)
    const exposedToasts = hasHigherModal
      ? []
      : Array.from(document.querySelectorAll<HTMLElement>("[data-slot='toast-viewport'] [data-state='open']"))
          .filter(node => node.isConnected && !preexistingRawLayers.has(node))
    return {
      targets: [dialog, ...exposedNodes, ...exposedToasts],
      hasHigher: exposedNodes.length > 0,
      topLayer: activeItems[activeItems.length - 1]?.node ?? null,
    }
  }, [getActiveHigherLayerEntries, preexistingRawLayers])

  const syncRadixLayerOrder = React.useCallback((dialog: HTMLElement, topLayer: HTMLElement | null) => {
    const layers = getRadixLayersSet(dialog)
    if (!layers || layers.size === 0) return
    const entries = Array.from(layers)
    const dialogIdx = entries.indexOf(dialog)
    if (dialogIdx === -1) {
      const last = entries[entries.length - 1]
      if (
        last
        && (
          last.getAttribute("data-state") === "closed"
          || preexistingRawLayers.has(last)
          || last.closest("[aria-hidden='true']") !== null
        )
      ) {
        if (last.getAttribute("data-state") === "closed") retainedLayersRef.current.add(last)
        layers.add(dialog)
        document.dispatchEvent(new CustomEvent("dismissableLayer.update"))
      }
      return
    }
    for (let i = dialogIdx; i < entries.length; i++) {
      if (entries[i] !== dialog && entries[i]!.getAttribute("data-state") === "closed") {
        retainedLayersRef.current.add(entries[i]!)
      }
    }
    const topInLayers = topLayer
      ? (layers.has(topLayer)
          ? topLayer
          : (topLayer.hasAttribute("data-radix-popper-content-wrapper")
              ? topLayer.querySelector<HTMLElement>(":scope > [data-state='open']")
              : null))
      : null
    if (topInLayers && layers.has(topInLayers)) {
      const topIdx = entries.indexOf(topInLayers)
      if (topIdx !== -1 && topIdx !== entries.length - 1) {
        const allTrailingClosed = entries.slice(topIdx + 1).every(el => el.getAttribute("data-state") === "closed")
        if (retainedLayersRef.current.has(topInLayers) || allTrailingClosed) {
          for (let i = topIdx + 1; i < entries.length; i++) {
            if (entries[i]!.getAttribute("data-state") === "closed") {
              retainedLayersRef.current.add(entries[i]!)
            }
          }
          layers.delete(topInLayers)
          layers.add(topInLayers)
          document.dispatchEvent(new CustomEvent("dismissableLayer.update"))
          return
        }
      }
    }
    let topOpenIdx = dialogIdx
    for (let i = dialogIdx; i < entries.length; i++) {
      if (entries[i]!.getAttribute("data-state") !== "closed") topOpenIdx = i
    }
    if (topOpenIdx === entries.length - 1) return
    for (let i = topOpenIdx + 1; i < entries.length; i++) {
      retainedLayersRef.current.add(entries[i]!)
    }
    const topOpen = entries[topOpenIdx]!
    layers.delete(topOpen)
    layers.add(topOpen)
    document.dispatchEvent(new CustomEvent("dismissableLayer.update"))
  }, [preexistingRawLayers])

  const syncAriaHidden = React.useCallback((forceReapply = false) => {
    const dialog = dialogRef.current
    if (!hideActiveRef.current || !dialog?.isConnected) return
    if (syncingAriaRef.current) {
      if (forceReapply) pendingForceAriaRef.current = true
      return
    }
    syncingAriaRef.current = true
    try {
      do {
        const force = forceReapply || pendingForceAriaRef.current
        forceReapply = false
        pendingForceAriaRef.current = false
        const prev = hiddenTargetsRef.current
        const { targets: next, hasHigher, topLayer } = computeExposedState(dialog)
        higherLayerOpenRef.current = hasHigher
        setHigherLayerOpen(prevOpen => (prevOpen === hasHigher ? prevOpen : hasHigher))
        setTopLayerNode(prevTop => (prevTop === topLayer ? prevTop : topLayer))
        syncRadixLayerOrder(dialog, topLayer)
        if (pendingForceAriaRef.current) continue
        if (!force && next.length === prev.length && next.every((node, index) => node === prev[index])) {
          if (hasHigher || next.length > 1) exposeHiddenAncestors(next, dialog)
        } else {
          restoreExposedAncestors()
          undoHideRef.current?.()
          undoHideRef.current = null
          hiddenTargetsRef.current = next
          undoHideRef.current = hideOthers(next)
          exposeHiddenAncestors(next, dialog)
        }
      } while (pendingForceAriaRef.current)
    } finally {
      syncingAriaRef.current = false
    }
  }, [computeExposedState, exposeHiddenAncestors, restoreExposedAncestors, syncRadixLayerOrder])

  const titleId = React.useId()

  React.useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    // Flush queued mutations before activating hideActiveRef so pre-mount tooltip or portal updates
    // cannot trigger a re-entrant hideOthers() ahead of the initial hide.
    flushObserverRef.current?.()
    // Track DismissableLayers already mounted when ExpandedPanelDialog mounts (preexisting, forceMount,
    // or kept-closed layers). Radix registers them below the panel in its global layers set.
    const retained = new WeakSet<Element>()
    for (const el of document.body.querySelectorAll("[data-state], [data-radix-popper-content-wrapper]")) {
      if (el !== dialog && getRadixDismissableLayerInfo(el) !== null) {
        retained.add(el)
      }
    }
    retainedLayersRef.current = retained
    hideActiveRef.current = true
    syncAriaHidden(true)
    return () => {
      hideActiveRef.current = false
      window.clearTimeout(focusRestoreTimerRef.current)
      undoHideRef.current?.()
      undoHideRef.current = null
      hiddenTargetsRef.current = []
      restoreExposedAncestors()
    }
  }, [restoreExposedAncestors, syncAriaHidden])

  React.useEffect(() => {
    const prevTop = prevTopLayerRef.current
    prevTopLayerRef.current = topLayerNode
    if (!higherLayerOpen) {
      trapSuspendedRef.current = false
      if (!wasHigherOpenRef.current) return
      wasHigherOpenRef.current = false
      window.clearTimeout(focusRestoreTimerRef.current)
      focusRestoreTimerRef.current = window.setTimeout(() => {
        const dialog = dialogRef.current
        if (!dialog?.isConnected || hasHigherOpenLayer() || dialog.contains(document.activeElement)) return
        const restore = lastPanelFocusRef.current
        focusFirstValid([isRestorableFocusTarget(restore, dialog) ? restore : null, dialog])
      }, 0)
      return
    }
    trapSuspendedRef.current = true
    wasHigherOpenRef.current = true
    window.clearTimeout(focusRestoreTimerRef.current)
    const pending = pendingHigherFocusRef.current
    pendingHigherFocusRef.current = null
    if (pending?.isConnected && !dialogRef.current?.contains(pending)) {
      const active = document.activeElement
      if (!active || active === document.body || active === document.documentElement || dialogRef.current?.contains(active)) {
        focusFirstValid([pending])
      }
    } else if (prevTop && prevTop !== topLayerNode && topLayerNode?.isConnected) {
      const prevClosed = !prevTop.isConnected
        || prevTop.getAttribute("data-state") === "closed"
        || (prevTop.hasAttribute("data-radix-popper-content-wrapper") && prevTop.querySelector(":scope > [data-state='closed']") !== null)
      if (prevClosed) {
        focusRestoreTimerRef.current = window.setTimeout(() => {
          const dialog = dialogRef.current
          if (!dialog?.isConnected || !topLayerNode.isConnected || getHighestOpenLayer() !== topLayerNode) return
          const exposed = getExposedFocusSurfaces(dialog)
          const active = document.activeElement
          if (isFocusableElement(active) && exposed.some(surface => surface.contains(active))) return
          const saved = lastFocusByLayerRef.current.get(topLayerNode)
          focusFirstValid([
            isRestorableFocusTarget(saved, topLayerNode) ? saved : null,
            ...getTabbableElements(topLayerNode),
            topLayerNode,
          ])
        }, 0)
      }
    }
    return () => {
      trapSuspendedRef.current = false
    }
  }, [higherLayerOpen, topLayerNode, getExposedFocusSurfaces, getHighestOpenLayer, hasHigherOpenLayer])

  useIsomorphicLayoutEffect(() => {
    const dialog = dialogRef.current
    const overlay = overlayRef.current
    if (!dialog) return

    activeDialog.current = dialog
    syncRadixLayerOrder(dialog, getHighestOpenLayer())

    const backgroundRoots = new Set<Element>()
    for (const child of Array.from(document.body.children)) {
      if (child === dialog || child === overlay || child.tagName === "SCRIPT" || child.tagName === "STYLE"
        || child.hasAttribute("data-radix-focus-guard") || child.hasAttribute("aria-live")) continue
      backgroundRoots.add(child)
    }

    const pruneRaw = () => {
      let changed = false
      for (const node of preexistingRawLayers) {
        if (!node.isConnected || node.getAttribute("data-state") === "closed"
          || (node.hasAttribute("data-radix-popper-content-wrapper") && node.querySelector(":scope > [data-state='closed']"))) {
          preexistingRawLayers.delete(node)
          changed = true
        }
      }
      const rawLayers = registeredRawLayersRef.current
      for (let i = rawLayers.length - 1; i >= 0; i--) {
        const node = rawLayers[i]!
        if (!node.isConnected || node.getAttribute("data-state") === "closed" || hasRegisteredOverlayNode(node)) {
          rawLayers.splice(i, 1)
          rawLayerSeqRef.current.delete(node)
          changed = true
        }
      }
      for (const node of registeredRawSurfacesRef.current) {
        if (!node.isConnected || node.getAttribute("data-state") === "closed" || hasRegisteredOverlayNode(node)) {
          registeredRawSurfacesRef.current.delete(node)
          changed = true
        }
      }
      return changed
    }

    const retirePreexisting = (node: Element) => {
      let deleted = preexistingRawLayers.delete(node)
      const wrapper = node.parentElement?.hasAttribute("data-radix-popper-content-wrapper") ? node.parentElement : null
      if (wrapper && preexistingRawLayers.delete(wrapper)) deleted = true
      return deleted
    }

    const inspectRawCandidate = (node: Node, oldState?: string | null): boolean => {
      if (!(node instanceof HTMLElement) || node === dialog || dialog.contains(node)
        || node === overlay || hasRegisteredOverlayNode(node)) {
        return false
      }
      const state = node.getAttribute("data-state")
      if (state === "closed") {
        let removed = retirePreexisting(node)
        const idx = registeredRawLayersRef.current.indexOf(node)
        if (idx !== -1) {
          registeredRawLayersRef.current.splice(idx, 1)
          removed = true
        }
        if (rawLayerSeqRef.current.delete(node)) removed = true
        if (registeredRawSurfacesRef.current.delete(node)) removed = true
        return removed
      }
      if (oldState === "closed") retirePreexisting(node)
      if (preexistingRawLayers.has(node)) return false
      if (state !== "open" && !node.matches(RAW_DIALOG_SELECTOR)) return false
      if (node.getAttribute("role") === "tooltip") return false
      if (getRadixDismissableLayerInfo(node) !== null || (node.matches(RAW_DIALOG_SELECTOR) && isInPanelReactTree(node, dialog))) {
        seqForRaw(node)
        if (!registeredRawLayersRef.current.includes(node)) {
          registeredRawLayersRef.current.push(node)
          return true
        }
        return false
      }
      if (isRadixOverlaySurface(node)) {
        if (!registeredRawSurfacesRef.current.has(node)) {
          registeredRawSurfacesRef.current.add(node)
          return true
        }
      }
      return false
    }

    const isIgnoredBodyAddition = (added: Element): boolean => (
      added === dialog
      || added === overlay
      || added.tagName === "SCRIPT"
      || added.tagName === "STYLE"
      || added.hasAttribute("data-radix-focus-guard")
      || added.hasAttribute("aria-live")
      || added.matches("[data-slot='toast-viewport']")
      || !!added.closest("[data-slot='toast-viewport']")
      || hasRegisteredOverlayNode(added)
      || getRadixDismissableLayerInfo(added) !== null
      || isRadixOverlaySurface(added)
      || (added.hasAttribute("data-radix-popper-content-wrapper") && added.querySelector("[role='tooltip']") !== null)
    )

    const collectRecords = (records: MutationRecord[]) => {
      let changed = false
      let removed = false
      let needsMaskReapply = false
      for (const record of records) {
        if (record.type === "attributes") {
          if (record.target instanceof Element && record.target.closest("[data-slot='toast-viewport']")) changed = true
          if (inspectRawCandidate(record.target, record.oldValue)) changed = true
          continue
        }
        for (const added of record.addedNodes) {
          if (added instanceof Element) {
            if (added.matches("[data-slot='toast-viewport'] [data-state='open']")
              || added.querySelector("[data-slot='toast-viewport'] [data-state='open']") !== null) {
              changed = true
            }
            if (added.matches("[data-state='open']") && inspectRawCandidate(added)) changed = true
            for (const descendant of added.querySelectorAll("[data-state='open']")) {
              if (inspectRawCandidate(descendant)) changed = true
            }
            const hiddenTargets = hiddenTargetsRef.current
            const parentEl = record.target instanceof Element ? record.target : null
            if (
              parentEl
              && parentEl !== document.documentElement
              && !isIgnoredBodyAddition(added)
              && !hiddenTargets.some(target => target.contains(added))
              && (parentEl === document.body
                || exposedAncestorsRef.current.has(parentEl as HTMLElement)
                || hiddenTargets.some(target => target !== dialog && parentEl.contains(target)))
            ) {
              if (parentEl === document.body) backgroundRoots.add(added)
              needsMaskReapply = true
            }
          }
        }
        if (record.removedNodes.length > 0) removed = true
      }
      return { changed, removed, needsMaskReapply }
    }

    let flushingObserver = false
    const processRecords = (records: MutationRecord[]) => {
      if (records.length === 0) return
      const { changed, removed, needsMaskReapply } = collectRecords(records)
      const pruned = removed ? pruneRaw() : false
      const lostTarget = removed && hiddenTargetsRef.current.some(target => !target.isConnected)
      if (changed || pruned || needsMaskReapply || lostTarget) syncAriaHidden(needsMaskReapply)
    }

    const observer = new MutationObserver(processRecords)
    observer.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ["data-state"],
      attributeOldValue: true,
    })
    flushObserverRef.current = () => {
      if (flushingObserver) return
      flushingObserver = true
      try {
        processRecords(observer.takeRecords())
      } finally {
        flushingObserver = false
      }
    }

    const onLayerUpdate = () => {
      flushObserverRef.current?.()
      pruneRaw()
      syncAriaHidden()
    }

    const unsubscribeOverlays = subscribeOverlayLayers(() => {
      syncAriaHidden()
    })
    const lockX = window.scrollX
    const lockY = window.scrollY

    const portalSurfaceFor = (target: EventTarget | null): HTMLElement | null => {
      flushObserverRef.current?.()
      const el = toElement(target)
      if (!el) return null
      if (dialog.contains(el)) return dialog
      if (overlay?.contains(el)) return null
      const registered = getRegisteredOverlaysAfter(ownSeq)
      for (let i = registered.length - 1; i >= 0; i--) {
        const entry = registered[i]!
        if (entry.node.contains(el)) return entry.node
      }
      const rawLayers = registeredRawLayersRef.current
      for (let i = rawLayers.length - 1; i >= 0; i--) {
        const node = rawLayers[i]!
        if (node.isConnected && node.getAttribute("data-state") !== "closed" && node.contains(el)) return node
      }
      for (const node of registeredRawSurfacesRef.current) {
        if (node.isConnected && node.getAttribute("data-state") !== "closed" && node.contains(el)) return node
      }
      const popper = el.closest<HTMLElement>("[data-radix-popper-content-wrapper]")
      if (popper && !preexistingRawLayers.has(popper) && !popper.querySelector(":scope > [data-state='closed']")
        && getRadixDismissableLayerInfo(popper) !== null) {
        return popper
      }
      let node: Element | null = el
      while (node && node !== document.body && node !== document.documentElement) {
        if (node instanceof HTMLElement && node !== overlay && node !== dialog && !preexistingRawLayers.has(node)
          && !hasRegisteredOverlayNode(node) && node.getAttribute("data-state") !== "closed") {
          if (getRadixDismissableLayerInfo(node) !== null || isRadixOverlaySurface(node)
            || (node.matches(RAW_DIALOG_SELECTOR) && isInPanelReactTree(node, dialog))) {
            return node
          }
        }
        node = node.parentElement
      }
      return null
    }

    const isBackgroundTarget = (target: Node): boolean => {
      if (target === document.body || target === document.documentElement) return true
      for (const root of backgroundRoots) {
        if (root.contains(target)) return true
      }
      return false
    }

    const onWindowScroll = () => {
      const scroller = document.scrollingElement || document.documentElement
      const [minX, maxX] = horizontalScrollRange(scroller, getComputedStyle(scroller))
      const maxY = Math.max(0, scroller.scrollHeight - scroller.clientHeight)
      const targetX = Math.max(minX, Math.min(maxX, lockX))
      const targetY = Math.max(0, Math.min(maxY, lockY))
      if (Math.abs(window.scrollX - targetX) >= 1 || Math.abs(window.scrollY - targetY) >= 1) {
        window.scrollTo({ left: targetX, top: targetY, behavior: "instant" })
      }
    }

    const dispatchOverlayPointerDown = (origin: PointerEvent) => {
      if (!overlay?.isConnected) return
      const ev = new PointerEvent("pointerdown", pointerEventInit(origin))
      syntheticOverlayEvents.add(ev)
      overlay.dispatchEvent(ev)
    }

    const dispatchOverlayClick = (clickEvent: MouseEvent) => {
      if (!overlay?.isConnected) return
      const ev = typeof PointerEvent !== "undefined" && clickEvent instanceof PointerEvent
        ? new PointerEvent("click", pointerEventInit(clickEvent))
        : new MouseEvent("click", mouseEventInit(clickEvent))
      syntheticOverlayEvents.add(ev)
      overlay.dispatchEvent(ev)
    }

    const deliverToOverlay = (dispatch: () => void): boolean => {
      if (!overlay?.isConnected) return false
      let overlayDeliveries = 0
      const onOverlayDismiss = () => { overlayDeliveries++ }
      const ownBefore = ownPointerDownOutsideCountRef.current
      overlay.addEventListener("dismissableLayer.pointerDownOutside", onOverlayDismiss)
      try {
        dispatch()
      } finally {
        overlay.removeEventListener("dismissableLayer.pointerDownOutside", onOverlayDismiss)
      }
      return overlayDeliveries > ownPointerDownOutsideCountRef.current - ownBefore
    }

    const onOutsidePointerDown = (event: PointerEvent) => {
      if (!dialog.isConnected) return
      const surface = portalSurfaceFor(event.target)
      if (surface) { higherOnPointerDownRef.current = surface !== dialog && hasHigherOpenLayer(); return }
      const targetEl = toElement(event.target)
      if (targetEl?.closest("[data-slot='toast-viewport']") && !targetEl.closest("[aria-hidden='true']")) {
        higherOnPointerDownRef.current = false
        return
      }
      if (isViewportScrollbar(event)) { higherOnPointerDownRef.current = false; return }
      const higher = getHighestOpenLayer()
      higherOnPointerDownRef.current = higher !== null
      if (event.target instanceof Node && overlay?.contains(event.target)) return
      const isRightClick = event.button === 2 || (event.button === 0 && event.ctrlKey)
      event.preventDefault()
      event.stopImmediatePropagation()
      if (higher) {
        cancelAnimationFrame(outsideRetryRafRef.current)
        if (event.button !== 0) {
          swallowOutsidePointer(event)
          let tries = 2
          const dispatchImmediate = () => {
            if (!dialog.isConnected || !higher.isConnected || higher.getAttribute("data-state") !== "open" || !overlay?.isConnected) return
            higherOnPointerDownRef.current = true
            const delivered = deliverToOverlay(() => dispatchOverlayPointerDown(event))
            if (!delivered && higher.isConnected && higher.getAttribute("data-state") === "open" && tries-- > 0) {
              outsideRetryRafRef.current = requestAnimationFrame(dispatchImmediate)
            }
          }
          dispatchImmediate()
          return
        }
        const deliveredOnDown = deliverToOverlay(() => dispatchOverlayPointerDown(event))
        swallowOutsidePointer(event, (clickEvent) => {
          if (deliveredOnDown) {
            if (!dialog.isConnected || !overlay?.isConnected) return
            higherOnPointerDownRef.current = true
            dispatchOverlayClick(clickEvent)
            return
          }
          let tries = 2
          const dispatchOverlayClose = (withPointerDown: boolean) => {
            if (!dialog.isConnected || !higher.isConnected || higher.getAttribute("data-state") !== "open" || !overlay?.isConnected) return
            higherOnPointerDownRef.current = true
            const delivered = deliverToOverlay(() => {
              if (withPointerDown) dispatchOverlayPointerDown(event)
              dispatchOverlayClick(clickEvent)
            })
            if (!delivered && higher.isConnected && higher.getAttribute("data-state") === "open" && tries-- > 0) {
              outsideRetryRafRef.current = requestAnimationFrame(() => dispatchOverlayClose(true))
            }
          }
          dispatchOverlayClose(false)
        })
        return
      }
      swallowOutsidePointer(event)
      if (!isRightClick) onClose()
    }

    const onOutsideSecondary = (event: MouseEvent) => {
      if (!dialog.isConnected || syntheticOverlayEvents.has(event)) return
      if (portalSurfaceFor(event.target)) return
      const targetEl = toElement(event.target)
      if (targetEl?.closest("[data-slot='toast-viewport']") && !targetEl.closest("[aria-hidden='true']")) return
      if (isViewportScrollbar(event)) return
      if (event.target instanceof Node && overlay?.contains(event.target)) return
      event.preventDefault()
      event.stopImmediatePropagation()
    }

    let touchY = 0, touchX = 0
    const onTouchStart = (event: TouchEvent) => {
      const t = event.touches[0]
      if (t) { touchX = t.clientX; touchY = t.clientY }
    }
    const onTouchMove = (event: TouchEvent) => {
      if (event.touches.length > 1 || event.defaultPrevented) return
      const t = event.touches[0]
      if (!t) return
      const dx = touchX - t.clientX, dy = touchY - t.clientY
      touchX = t.clientX; touchY = t.clientY
      const surface = portalSurfaceFor(event.target)
      if (!surface) {
        if (event.cancelable) event.preventDefault()
        return
      }
      const targetEl = toElement(event.target)
      if (targetEl instanceof HTMLInputElement && targetEl.type === "range" && Math.abs(dx) >= Math.abs(dy)) {
        if (document.body.hasAttribute("data-scroll-locked")) event.stopPropagation()
        return
      }
      if (canScrollWithin(surface, event.target, dx, dy)) {
        if (document.body.hasAttribute("data-scroll-locked")) event.stopPropagation()
        return
      }
      if (event.cancelable) event.preventDefault()
    }
    const onWheel = (event: WheelEvent) => {
      if (event.ctrlKey || event.defaultPrevented) return
      const surface = portalSurfaceFor(event.target)
      if (!surface) {
        if (event.cancelable) event.preventDefault()
        return
      }
      const stop = surface.parentElement
      let node = toElement(event.target)
      while (node && node !== stop) {
        const style = getComputedStyle(node)
        const [dx, dy] = wheelPixelDelta(event, node)
        if (dy !== 0) {
          const maxY = verticalBounds(node, dy, style)
          if (maxY !== null) {
            const next = node.scrollTop + dy
            if (next < 0 || next > maxY) {
              node.scrollTop = Math.max(0, Math.min(maxY, next))
              if (event.cancelable) event.preventDefault()
            }
            if (document.body.hasAttribute("data-scroll-locked")) event.stopPropagation()
            return
          }
        }
        if (dx !== 0) {
          const boundsX = horizontalBounds(node, dx, style)
          if (boundsX !== null) {
            const [minX, maxX] = boundsX
            const next = node.scrollLeft + dx
            if (next < minX || next > maxX) {
              node.scrollLeft = Math.max(minX, Math.min(maxX, next))
              if (event.cancelable) event.preventDefault()
            }
            if (document.body.hasAttribute("data-scroll-locked")) event.stopPropagation()
            return
          }
        }
        node = node.parentElement
      }
      if (event.cancelable) event.preventDefault()
    }
    const onDocOutsideFallback = (event: Event) => {
      if (event.type === "wheel" && (event as WheelEvent).ctrlKey) return
      if ("touches" in event && (event as TouchEvent).touches.length > 1) return
      if (!event.defaultPrevented && !portalSurfaceFor(event.target) && event.cancelable) {
        event.preventDefault()
      }
    }
    let pendingTabRestore: (() => void) | null = null
    const flushPendingTabRestore = () => {
      pendingTabRestore?.()
      pendingTabRestore = null
    }
    const onDocKeyDownCapture = (event: KeyboardEvent) => {
      if (event.key === "Tab" && !event.ctrlKey && !event.metaKey && !event.altKey) {
        flushPendingTabRestore()
        const active = isFocusableElement(document.activeElement) ? document.activeElement : null
        if (active?.closest("[data-slot='toast-viewport']") && !active.closest("[aria-hidden='true']")) return
        if (active?.closest("[data-radix-menu-content]")) return
        const exposed = getExposedFocusSurfaces(dialog)
        if (exposed.length === 0) return
        let curSurface: HTMLElement | null = null
        if (active) {
          for (let i = exposed.length - 1; i >= 0; i--) {
            if (exposed[i]!.contains(active)) {
              curSurface = exposed[i]!
              break
            }
          }
        }
        let emptySurface = false
        let atBackwardBoundary = false
        let atForwardBoundary = false
        let restoreFocusScope: (() => void) | null = null
        if (curSurface) {
          const [firstTab, lastTab] = getTabbableEdges(curSurface)
          if (!firstTab || !lastTab) {
            emptySurface = true
          } else {
            atBackwardBoundary = Boolean(
              event.shiftKey && (
                active === firstTab
                || Boolean(active && (firstTab.compareDocumentPosition(active) & (Node.DOCUMENT_POSITION_PRECEDING | Node.DOCUMENT_POSITION_CONTAINS)))
              ),
            )
            atForwardBoundary = Boolean(
              !event.shiftKey && (
                active === lastTab
                || Boolean(active && (lastTab.compareDocumentPosition(active) & Node.DOCUMENT_POSITION_FOLLOWING))
              ),
            )
          }
          // Pause FocusScope on multi-surface boundary Tab until bubble finishes (microtasks drain between listeners).
          if (
            exposed.length > 1
            && (emptySurface || atBackwardBoundary || atForwardBoundary)
            && hasLoopingFocusScope(curSurface)
          ) {
            restoreFocusScope = suppressFocusScopeForCurrentEvent(curSurface, true)
            pendingTabRestore = restoreFocusScope
          }
        }
        if (!curSurface || emptySurface || atBackwardBoundary || atForwardBoundary) {
          tabCaptureSnapshots.set(event, {
            exposed,
            curSurface,
            emptySurface,
            atBackwardBoundary,
            atForwardBoundary,
            restoreFocusScope,
          })
        }
        return
      }
      if (event.key !== "Escape" || event.ctrlKey || event.metaKey || event.altKey) return
      const hasOpenTooltip = Array.from(document.querySelectorAll("[role='tooltip']"))
        .some(node =>
          node.closest("[data-state='delayed-open'], [data-state='instant-open']") !== null
          && node.closest("[aria-hidden='true']") === null,
        )
      const hasHigherOpenToast = Array.from(
        document.querySelectorAll("[data-slot='toast-viewport'] [data-state='open']"),
      ).some(node => !preexistingRawLayers.has(node))
      if (hasHigherOpenLayer() || hasOpenTooltip || hasHigherOpenToast) {
        higherEscapedInCapture.add(event)
      }
    }
    const onRootKeyDownCapture = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || event.ctrlKey || event.metaKey || event.altKey) return
      if (
        !event.defaultPrevented
        && !handledByOwnLayer.has(event)
        && !higherEscapedInCapture.has(event)
        && !hasHigherOpenLayer()
        && !forwardedEscapes.has(event)
      ) {
        handledByOwnLayer.add(event)
        event.preventDefault()
        onClose()
      }
    }
    const onDocKeyDown = (event: KeyboardEvent) => {
      const rawKey = event.key
      if (rawKey === "Escape" && !event.ctrlKey && !event.metaKey && !event.altKey) {
        if (
          !event.defaultPrevented
          && !handledByOwnLayer.has(event)
          && !higherEscapedInCapture.has(event)
          && !hasHigherOpenLayer()
          && !forwardedEscapes.has(event)
        ) {
          handledByOwnLayer.add(event)
          event.preventDefault()
          onClose()
        }
        return
      }
      if (rawKey === "Tab" && !event.ctrlKey && !event.metaKey && !event.altKey) {
        const snap = tabCaptureSnapshots.get(event)
        snap?.restoreFocusScope?.()
        if (pendingTabRestore === snap?.restoreFocusScope) pendingTabRestore = null
        if (event.defaultPrevented) return
        if (!snap) return
        const { exposed, curSurface, emptySurface, atBackwardBoundary, atForwardBoundary } = snap
        const pickTargetAcrossSurfaces = (): FocusableElement | null => {
          const step = event.shiftKey ? -1 : 1
          if (!curSurface) {
            const start = event.shiftKey ? exposed.length - 1 : 0
            for (let i = 0; i < exposed.length; i++) {
              const surface = exposed[(start + step * i + exposed.length) % exposed.length]!
              const [first, last] = getTabbableEdges(surface)
              const edge = event.shiftKey ? last : first
              if (edge) return edge
            }
            return exposed[exposed.length - 1] ?? null
          }
          const curIdx = exposed.indexOf(curSurface)
          for (let offset = 1; offset <= exposed.length; offset++) {
            const nextSurface = exposed[(curIdx + step * offset + exposed.length) % exposed.length]!
            const [first, last] = getTabbableEdges(nextSurface)
            const edge = event.shiftKey ? last : first
            if (edge) return edge
          }
          return curSurface ?? exposed[exposed.length - 1] ?? null
        }
        if (!curSurface || emptySurface || atBackwardBoundary || atForwardBoundary) {
          const target = pickTargetAcrossSurfaces()
          if (target) {
            event.preventDefault()
            focusFirstValid([target])
          }
        }
        return
      }
      if (event.defaultPrevented) return
      const target = event.target instanceof Node ? event.target : null
      const targetEl = toElement(event.target)
      const insideDialog = !!target && dialog.contains(target)
      if ((event.key === "v" || event.key === "V") && !event.ctrlKey && !event.metaKey && !event.altKey && !typing(event.target)) {
        const onOpenerOrIdle = !target || target === document.body || target === document.documentElement || !!opener.current?.contains(target)
        if ((insideDialog || onOpenerOrIdle) && !hasHigherOpenLayer()) {
          event.preventDefault()
          onClose()
          return
        }
      }
      let key = rawKey
      let dir = rawKey === " " ? (event.shiftKey ? -1 : 1) : SCROLL_KEYS[rawKey]
      if (event.ctrlKey || event.metaKey) {
        if (event.altKey) return
        if (rawKey === "Home" || (event.metaKey && rawKey === "ArrowUp")) { key = "Home"; dir = -1 }
        else if (rawKey === "End" || (event.metaKey && rawKey === "ArrowDown")) { key = "End"; dir = 1 }
        else if (rawKey === "PageDown") { key = "PageDown"; dir = 1 }
        else if (rawKey === "PageUp") { key = "PageUp"; dir = -1 }
        else return
      } else if (event.altKey) {
        return
      }
      if (!dir) return

      const surface = portalSurfaceFor(event.target)
      if (targetEl instanceof HTMLTextAreaElement || targetEl instanceof HTMLSelectElement) return
      const editable = targetEl instanceof HTMLElement && targetEl.isContentEditable ? editingHostOf(targetEl) : null
      if (editable) {
        if ((rawKey !== "PageDown" && rawKey !== "PageUp") || (surface && hasOverflowingVerticalAncestor(surface, event.target))) return
        if (surface) {
          event.preventDefault()
          if (!event.ctrlKey && !event.metaKey && !event.altKey) {
            moveEditableBoundary(editable, dir, event.shiftKey)
          }
          return
        }
      }
      if (targetEl instanceof HTMLInputElement) {
        const inputType = (targetEl.type || "text").toLowerCase()
        if (DATE_TIME_INPUT_TYPES.has(inputType)) return
        if (!NON_TEXT_INPUT_TYPES.has(inputType)) {
          if ((rawKey !== "PageDown" && rawKey !== "PageUp") || (surface && canScrollWithin(surface, event.target, 0, dir))) return
        } else if (inputType === "range") {
          if (!event.ctrlKey && !event.metaKey && rawKey !== " ") return
        } else if (inputType === "radio") {
          if (rawKey === " " || (!event.ctrlKey && !event.metaKey && (rawKey === "ArrowUp" || rawKey === "ArrowDown"))) return
        } else if (rawKey === " ") {
          return
        }
      }

      const interactive = !!targetEl?.closest("button, summary, [role='button'], [role='checkbox'], [role='switch'], [role='radio'], [role='option'], [role='menuitem'], [role='menuitemcheckbox'], [role='menuitemradio'], [role='tab']")
      if (rawKey === " " && interactive) return
      if (surface) {
        event.preventDefault()
        if (!scrollWithinByKey(surface, event.target, key, dir) && surface === dialog && bodyRef.current) {
          scrollWithinByKey(surface, bodyRef.current, key, dir)
        }
        return
      }
      if (!target || isBackgroundTarget(target) || overlay?.contains(target)) {
        event.preventDefault()
      }
    }
    const onDocFocusOut = (event: FocusEvent) => {
      if (trapSuspendedRef.current) return
      const related = toElement(event.relatedTarget)
      if (!isFocusableElement(related) || dialog.contains(related)) return
      const surface = portalSurfaceFor(related)
      if (surface && surface !== dialog) {
        pendingHigherFocusRef.current = related
        if (!higherLayerOpenRef.current) {
          higherLayerOpenRef.current = true
          setHigherLayerOpen(true)
        }
      }
    }
    const onDocFocusIn = (event: FocusEvent) => {
      const target = toElement(event.target)
      if (!isFocusableElement(target) || target === document.body || target === document.documentElement) return
      if (target.closest("[data-slot='toast-viewport']") && !target.closest("[aria-hidden='true']")) return
      const exposed = getExposedFocusSurfaces(dialog)
      if (dialog.contains(target)) {
        lastPanelFocusRef.current = target
        if (exposed.includes(dialog)) {
          lastExposedFocusRef.current = target
          return
        }
        if (!trapSuspendedRef.current) return
      } else {
        const surface = portalSurfaceFor(target)
        if (surface && surface !== dialog && exposed.includes(surface)) {
          lastFocusByLayerRef.current.set(surface, target)
          lastExposedFocusRef.current = target
          pendingHigherFocusRef.current = trapSuspendedRef.current ? null : target
          if (!higherLayerOpenRef.current) {
            higherLayerOpenRef.current = true
            setHigherLayerOpen(true)
          }
          return
        }
      }
      const fallbackSurface = getHighestOpenLayer() ?? dialog
      const prevExposed = lastExposedFocusRef.current
      const fallbackSaved = lastFocusByLayerRef.current.get(fallbackSurface)
      const candidates: Array<FocusableElement | null | undefined> = [
        prevExposed && exposed.some(surface => isRestorableFocusTarget(prevExposed, surface)) ? prevExposed : null,
        isRestorableFocusTarget(fallbackSaved, fallbackSurface) ? fallbackSaved : null,
        ...getTabbableElements(fallbackSurface),
        fallbackSurface,
      ]
      for (let i = exposed.length - 1; i >= 0; i--) {
        const surface = exposed[i]!
        if (surface === fallbackSurface) continue
        const saved = lastFocusByLayerRef.current.get(surface)
        if (isRestorableFocusTarget(saved, surface)) candidates.push(saved)
        candidates.push(...getTabbableElements(surface), surface)
      }
      focusFirstValid(candidates, target)
    }
    window.addEventListener("scroll", onWindowScroll, { passive: true })
    document.documentElement.addEventListener("keydown", onRootKeyDownCapture, { capture: true })
    document.addEventListener("focusout", onDocFocusOut, { capture: true })
    document.addEventListener("focusin", onDocFocusIn, { capture: true })
    document.addEventListener("dismissableLayer.update", onLayerUpdate)
    document.addEventListener("pointerdown", onOutsidePointerDown, { capture: true })
    document.addEventListener("auxclick", onOutsideSecondary, { capture: true })
    document.addEventListener("contextmenu", onOutsideSecondary, { capture: true })
    document.body.addEventListener("wheel", onWheel, { passive: false })
    document.body.addEventListener("touchstart", onTouchStart, { passive: true })
    document.body.addEventListener("touchmove", onTouchMove, { passive: false })
    document.addEventListener("wheel", onDocOutsideFallback, { passive: false })
    document.addEventListener("touchmove", onDocOutsideFallback, { passive: false })
    document.addEventListener("keydown", onDocKeyDownCapture, { capture: true })
    document.addEventListener("keydown", onDocKeyDown)
    return () => {
      if (activeDialog.current === dialog) activeDialog.current = null
      flushPendingTabRestore()
      flushObserverRef.current = null
      observer.disconnect()
      unsubscribeOverlays()
      if (rafRef.current) cancelAnimationFrame(rafRef.current)
      window.clearTimeout(escapeTimerRef.current)
      cancelAnimationFrame(escapeRafRef.current)
      cancelAnimationFrame(outsideRetryRafRef.current)
      window.removeEventListener("scroll", onWindowScroll)
      document.documentElement.removeEventListener("keydown", onRootKeyDownCapture, { capture: true })
      document.removeEventListener("focusout", onDocFocusOut, { capture: true })
      document.removeEventListener("focusin", onDocFocusIn, { capture: true })
      document.removeEventListener("dismissableLayer.update", onLayerUpdate)
      document.removeEventListener("pointerdown", onOutsidePointerDown, { capture: true })
      document.removeEventListener("auxclick", onOutsideSecondary, { capture: true })
      document.removeEventListener("contextmenu", onOutsideSecondary, { capture: true })
      document.body.removeEventListener("wheel", onWheel)
      document.body.removeEventListener("touchstart", onTouchStart)
      document.body.removeEventListener("touchmove", onTouchMove)
      document.removeEventListener("wheel", onDocOutsideFallback)
      document.removeEventListener("touchmove", onDocOutsideFallback)
      document.removeEventListener("keydown", onDocKeyDownCapture, { capture: true })
      document.removeEventListener("keydown", onDocKeyDown)
    }
  }, [activeDialog, opener, onClose, ownSeq, preexistingRawLayers, seqForRaw, getExposedFocusSurfaces, getHighestOpenLayer, hasHigherOpenLayer, syncAriaHidden, syncRadixLayerOrder])

  const handleMountAutoFocus = React.useCallback((event: Event) => {
    if (!bodyRef.current?.querySelector(".chart-plot")) return
    event.preventDefault()
    const immediatePlot = bodyRef.current.querySelector<HTMLElement>(".chart-plot [tabindex='0']")
    if (immediatePlot) {
      immediatePlot.focus({ preventScroll: true })
      if (document.activeElement === immediatePlot) return
    }
    const dialog = dialogRef.current
    if (dialog && !dialog.contains(document.activeElement)) {
      dialog.focus({ preventScroll: true })
    }
    let tries = 10
    const step = () => {
      const currentDialog = dialogRef.current
      if (!currentDialog || !currentDialog.isConnected || hasHigherOpenLayer()) return
      const active = document.activeElement
      if (active && active !== currentDialog && active !== document.body && active !== document.documentElement) return
      const plot = bodyRef.current?.querySelector<HTMLElement>(".chart-plot [tabindex='0']")
      if (plot) { plot.focus({ preventScroll: true }); return }
      if (tries-- > 0) rafRef.current = requestAnimationFrame(step)
    }
    rafRef.current = requestAnimationFrame(step)
  }, [hasHigherOpenLayer])

  const handleUnmountAutoFocus = React.useCallback((event: Event) => {
    event.preventDefault()
    if (activeDialog.current?.isConnected) return
    const active = document.activeElement
    if (active instanceof Element && active.closest(RAW_DIALOG_SELECTOR)) return
    const openerEl = opener.current
    if (!openerEl?.isConnected) return
    // Do not steal focus from a dialog that opened while this unmount callback was queued
    // unless opener lives inside it (e.g. a preexisting parent dialog).
    for (const dlg of document.querySelectorAll(RAW_DIALOG_SELECTOR)) {
      if (!dlg.contains(openerEl) && !preexistingRawLayers.has(dlg)) return
    }
    openerEl.focus()
  }, [activeDialog, opener, preexistingRawLayers])

  const handleFocusOutside = React.useCallback((event: Event) => {
    event.preventDefault()
  }, [])

  const handlePointerDownOutside = React.useCallback((event: CustomEvent<{ originalEvent: PointerEvent }>) => {
    ownPointerDownOutsideCountRef.current += 1
    const original = event.detail.originalEvent
    const isRightClick = original.button === 2 || (original.button === 0 && original.ctrlKey)
    const higherOpen = higherOnPointerDownRef.current || hasHigherOpenLayer()
    higherOnPointerDownRef.current = false
    if (isRightClick || isViewportScrollbar(original) || higherOpen) {
      event.preventDefault()
      return
    }
    onClose()
  }, [hasHigherOpenLayer, onClose])

  const handleEscapeKeyDown = React.useCallback((event: KeyboardEvent) => {
    if (event.defaultPrevented) return
    const dialog = dialogRef.current
    const higher = dialog ? getHighestOpenLayer() : null
    if (!higher) return
    handledByOwnLayer.add(event)
    if (forwardedEscapes.has(event)) {
      event.preventDefault()
      blockedForwards.add(event)
      return
    }
    if (retainedLayersRef.current.has(higher)) {
      dispatchRetainedLayerEscape(higher, event)
      event.preventDefault()
      return
    }
    event.preventDefault()
    window.clearTimeout(escapeTimerRef.current)
    cancelAnimationFrame(escapeRafRef.current)
    let tries = 2
    const attempt = () => {
      if (!higher.isConnected || higher.getAttribute("data-state") !== "open") return
      const synthetic = new KeyboardEvent("keydown", { key: "Escape", code: "Escape", bubbles: true, cancelable: true })
      forwardedEscapes.add(synthetic)
      const target = higher.contains(document.activeElement) && isFocusableElement(document.activeElement)
        ? document.activeElement
        : higher
      target.dispatchEvent(synthetic)
      if (blockedForwards.has(synthetic)) {
        if (tries-- > 0) {
          escapeRafRef.current = requestAnimationFrame(attempt)
        } else {
          dispatchRetainedLayerEscape(higher, new KeyboardEvent("keydown", {
            key: event.key,
            code: event.code,
            altKey: event.altKey,
            ctrlKey: event.ctrlKey,
            metaKey: event.metaKey,
            shiftKey: event.shiftKey,
            repeat: event.repeat,
            bubbles: true,
            cancelable: true,
          }))
        }
      }
    }
    escapeTimerRef.current = window.setTimeout(attempt, 0)
  }, [getHighestOpenLayer])

  const handleBodyKeyDown = React.useCallback((event: React.KeyboardEvent<HTMLDivElement>) => {
    if (
      event.key === "Tab"
      && event.defaultPrevented
      && event.target instanceof Node
      && bodyRef.current?.contains(event.target)
    ) {
      event.stopPropagation()
    }
  }, [])

  if (typeof document === "undefined") return null
  const stackStyle = stack.level > 0 || stack.depth > 0
    ? ({
        ...(stack.level > 0 ? { "--kiso-overlay-level": stack.level } : null),
        ...(stack.depth > 0 ? { "--kiso-dialog-depth": stack.depth } : null),
      } as React.CSSProperties)
    : undefined
  return createPortal(
    <>
      <ExpandedPanelOverlay ref={overlayRef} seq={ownSeq} nested={stack.nested} level={stack.level} />
      <FocusScope.FocusScope
        asChild
        loop={!higherLayerOpen}
        trapped={!higherLayerOpen}
        onMountAutoFocus={handleMountAutoFocus}
        onUnmountAutoFocus={handleUnmountAutoFocus}>
        <DismissableLayer.DismissableLayer
          ref={composedDialogRef}
          role="dialog"
          aria-modal="true"
          aria-labelledby={titleId}
          data-slot="dialog-content"
          data-state="open"
          data-nested={stack.nested ? "" : undefined}
          data-nested-open={stack.depth > 0 ? "" : undefined}
          className="kiso-react-dialog marked dashboard-panel-dialog"
          style={stackStyle}
          disableOutsidePointerEvents={lockOutsidePointer}
          deferPointerDownOutside
          onFocusOutside={handleFocusOutside}
          onPointerDownOutside={handlePointerDownOutside}
          onEscapeKeyDown={handleEscapeKeyDown}>
          <PanelShadow />
          <DialogHeader className="dashboard-panel-dialog-head">
            <h2 id={titleId} data-slot="dialog-title" className="t-h3">{title}</h2>
            <Button className="btn-icon" size="sm" variant="ghost" aria-label="Close" aria-keyshortcuts="Escape v" onClick={onClose}>
              <X className="icon icon-sm" aria-hidden="true" />
            </Button>
          </DialogHeader>
          <DialogBody ref={bodyRef} className="dashboard-panel-dialog-body" onKeyDown={handleBodyKeyDown}>
            <ChartFillContext.Provider value={seed ?? true}>{children}</ChartFillContext.Provider>
          </DialogBody>
        </DismissableLayer.DismissableLayer>
      </FocusScope.FocusScope>
    </>,
    document.body,
  )
}

type ExpandedPanelHandle = { expand: Expand }

function ExpandedPanelHost({ handleRef, pane, title, children }: {
  handleRef: React.RefObject<ExpandedPanelHandle | null>
  pane: React.RefObject<HTMLElement | null>
  title: React.ReactNode
  children: React.ReactNode
}) {
  const opener = React.useRef<FocusableElement | null>(null)
  const activeDialog = React.useRef<HTMLDivElement | null>(null)
  const [open, setOpen] = React.useState(false)
  const [seed, setSeed] = React.useState<ChartFillSeed | null>(null)
  const expand = React.useCallback<Expand>((from) => {
    // Return focus where it was: the Expand button, a control in the pane, or
    // the head when the pointer opened it.
    opener.current = isFocusableElement(from) && pane.current?.contains(from) ? from
      : pane.current?.querySelector<HTMLElement>("[data-slot='grid-pane-head']") ?? null
    setSeed(estimateExpandedChartDims(pane.current))
    setOpen(true)
  }, [pane])
  const close = React.useCallback(() => setOpen(false), [])
  React.useImperativeHandle(handleRef, () => ({ expand }), [expand])
  if (!open) return null
  return <ExpandedPanelDialog title={title} opener={opener} activeDialog={activeDialog} seed={seed} onClose={close}>{children}</ExpandedPanelDialog>
}

/* PaneGrid reads `id`, `size`, `min` and `newRow` from its children, so a
   panel takes the same props as a GridPane. */
export type DashboardPanelProps = GridPaneProps & {
  /* Add an Expand control and the V shortcut. The panel's content opens in a
     dialog that fills the viewport; a Chart there takes the height it gets. */
  expandable?: boolean
}
export function DashboardPanel({ className, expandable = false, id, title, actions, children, ref, ...props }: DashboardPanelProps) {
  const grid = React.useContext(ExpandContext)
  const pane = React.useRef<HTMLElement | null>(null)
  const paneRef = useComposedRefs(pane, ref)
  const host = React.useRef<ExpandedPanelHandle | null>(null)
  const [tipOpen, setTipOpen] = React.useState(false)
  const expand = React.useCallback<Expand>((from) => {
    setTipOpen(false)
    host.current?.expand(from)
  }, [])
  React.useEffect(() => expandable && grid ? grid.register(id, expand) : undefined, [expandable, grid, id, expand])
  const button = expandable && <TooltipProvider>
    <Tooltip open={tipOpen} onOpenChange={setTipOpen}>
      <TooltipTrigger asChild>
        <Button className="btn-icon" size="sm" variant="ghost" aria-label={`Expand ${title}`} aria-keyshortcuts="v"
          onClick={event => expand(event.currentTarget)}>
          <Maximize2 className="icon icon-sm" aria-hidden="true" />
        </Button>
      </TooltipTrigger>
      <TooltipContent>Expand</TooltipContent>
    </Tooltip>
  </TooltipProvider>
  return <>
    <GridPane data-slot="dashboard-panel" className={cn("dashboard-panel", className)} id={id} title={title}
      actions={expandable ? <>{actions}{button}</> : actions}
      ref={paneRef} {...props}>
      {children}
    </GridPane>
    {expandable && <ExpandedPanelHost handleRef={host} pane={pane} title={title}>{children}</ExpandedPanelHost>}
  </>
}
