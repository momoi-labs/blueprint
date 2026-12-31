"use client"

import * as React from "react"

import { useIsomorphicLayoutEffect } from "./use-isomorphic-layout-effect.js"

export type OverlayKind = "layer" | "surface"

export type OverlayEntry = {
  node: HTMLElement
  kind: OverlayKind
  seq: number
  modal: boolean
}

let nextSeq = 0
const entries = new Map<HTMLElement, OverlayEntry>()
const listeners = new Set<() => void>()

function notify() {
  for (const listener of [...listeners]) listener()
}

export function reserveOverlaySeq(): number {
  return ++nextSeq
}

export function registerOverlayNode(
  node: HTMLElement,
  kind: OverlayKind,
  seq = ++nextSeq,
  modal = false,
): () => void {
  const entry: OverlayEntry = { node, kind, seq, modal }
  entries.set(node, entry)
  notify()
  return () => {
    if (entries.get(node) === entry) {
      entries.delete(node)
      notify()
    }
  }
}

export function hasRegisteredOverlayNode(node: Element): boolean {
  return entries.has(node as HTMLElement)
}

export function subscribeOverlayLayers(listener: () => void): () => void {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export function getRegisteredOverlaysAfter(seq: number): OverlayEntry[] {
  const result: OverlayEntry[] = []
  for (const entry of entries.values()) {
    if (entry.seq > seq && entry.node.isConnected && entry.node.getAttribute("data-state") !== "closed") {
      result.push(entry)
    }
  }
  result.sort((a, b) => a.seq - b.seq)
  return result
}

export function hasModalOverlayBefore(seq: number, excludeAncestor?: Element | null): boolean {
  for (const entry of entries.values()) {
    if (entry.seq >= seq || entry.kind !== "layer" || !entry.modal) continue
    if (!entry.node.isConnected || entry.node.getAttribute("data-state") === "closed") continue
    if (excludeAncestor?.contains(entry.node)) continue
    return true
  }
  return false
}

export type ReactFiberHook = {
  memoizedState?: unknown
  next?: ReactFiberHook | null
}

export type ReactFiberContextDep = {
  memoizedValue?: { layers?: Set<HTMLElement> } | null
  next?: ReactFiberContextDep | null
}

export type ReactFiberNode = {
  type?: unknown
  return?: ReactFiberNode | null
  child?: ReactFiberNode | null
  sibling?: ReactFiberNode | null
  alternate?: ReactFiberNode | null
  stateNode?: unknown
  memoizedProps?: Record<string, unknown> | null
  memoizedState?: ReactFiberHook | null
  dependencies?: { firstContext?: ReactFiberContextDep | null } | null
}

type RadixFocusScopeHandle = {
  paused: boolean
  pause: () => void
  resume: () => void
}

// Mirror React's current-fiber resolution so props are read from the live committed tree
// rather than an alternate retained by node[__reactFiber$...] across re-renders.
function getCurrentFiber(fiber: ReactFiberNode): ReactFiberNode {
  const alternate = fiber.alternate
  if (!alternate) return fiber
  let a: ReactFiberNode = fiber
  let b: ReactFiberNode = alternate
  while (true) {
    const parentA = a.return
    if (!parentA) break
    const parentB = parentA.alternate
    if (!parentB) {
      const next = parentA.return
      if (next) {
        a = next
        b = next
        continue
      }
      break
    }
    if (parentA.child === parentB.child) {
      let child = parentA.child
      while (child) {
        if (child === a) return fiber
        if (child === b) return alternate
        child = child.sibling
      }
      return fiber
    }
    if (a.return !== b.return) {
      a = parentA
      b = parentB
    } else {
      let found = false
      let child = parentA.child
      while (child) {
        if (child === a) { found = true; a = parentA; b = parentB; break }
        if (child === b) { found = true; b = parentA; a = parentB; break }
        child = child.sibling
      }
      if (!found) {
        child = parentB.child
        while (child) {
          if (child === a) { found = true; a = parentB; b = parentA; break }
          if (child === b) { found = true; b = parentB; a = parentA; break }
          child = child.sibling
        }
        if (!found) return fiber
      }
    }
    if (a.alternate !== b) return fiber
  }
  const root = a.stateNode as { current?: ReactFiberNode } | null | undefined
  if (root && typeof root === "object" && "current" in root) {
    return root.current === a ? fiber : alternate
  }
  return fiber
}

// Inspect React 19's internal fiber pointer to identify Radix FocusScope, DismissableLayer,
// and panel-owned portals without dispatching synthetic DOM events through consumer listeners.
export function getReactFiber(node: Element | null): ReactFiberNode | null {
  if (!node) return null
  const record = node as unknown as Record<string, unknown>
  for (const key of Object.keys(record)) {
    if (key.startsWith("__reactFiber$") || key.startsWith("__reactInternalInstance$")) {
      const fiber = record[key] as ReactFiberNode | undefined
      return fiber ? getCurrentFiber(fiber) : null
    }
  }
  return null
}

function findFocusScopeFiber(node: Element): ReactFiberNode | null {
  let cur = getReactFiber(node)?.return ?? null
  let crossedWrapper = false
  while (cur) {
    if (cur.stateNode instanceof Element && cur.stateNode !== node) {
      if (!crossedWrapper && cur.stateNode === node.parentElement && cur.stateNode.hasAttribute("data-radix-popper-content-wrapper")) {
        crossedWrapper = true
        cur = cur.return ?? null
        continue
      }
      return null
    }
    const props = cur.memoizedProps
    if (props && typeof props === "object" && "loop" in props && "trapped" in props) {
      return cur
    }
    cur = cur.return ?? null
  }
  return null
}

export function hasLoopingFocusScope(node: Element): boolean {
  const fiber = findFocusScopeFiber(node)
  return fiber?.memoizedProps?.loop === true
}

function isFocusScopeHandle(value: unknown): value is RadixFocusScopeHandle {
  if (!value || typeof value !== "object") return false
  const candidate = value as Record<string, unknown>
  return (
    typeof candidate.paused === "boolean"
    && typeof candidate.pause === "function"
    && typeof candidate.resume === "function"
  )
}

export function getRadixFocusScopeHandle(node: Element): RadixFocusScopeHandle | null {
  const fiber = findFocusScopeFiber(node)
  let hook = fiber?.memoizedState ?? null
  while (hook) {
    const state = hook.memoizedState
    if (state && typeof state === "object" && "current" in state) {
      const current = (state as { current?: unknown }).current
      if (isFocusScopeHandle(current)) return current
    }
    hook = hook.next ?? null
  }
  return null
}

export function suppressFocusScopeForCurrentEvent(
  node: Element,
  deferUntilNextTask = false,
): (() => void) | null {
  const scope = getRadixFocusScopeHandle(node)
  if (!scope || scope.paused) return null
  const origPause = scope.pause
  let externallyPaused = false
  let restored = false
  const wrappedPause = function (this: RadixFocusScopeHandle) {
    externallyPaused = true
    origPause.call(this)
  }
  let cleanupTask: (() => void) | null = null
  const restore = () => {
    if (restored) return
    restored = true
    cleanupTask?.()
    cleanupTask = null
    if (scope.pause === wrappedPause) scope.pause = origPause
    if (!externallyPaused) scope.paused = false
  }
  scope.pause = wrappedPause
  scope.paused = true
  if (deferUntilNextTask) {
    if (typeof MessageChannel !== "undefined") {
      const ch = new MessageChannel()
      cleanupTask = () => {
        ch.port1.onmessage = null
        ch.port1.close()
        ch.port2.close()
      }
      ch.port1.onmessage = restore
      ch.port2.postMessage(null)
    } else {
      const timer = window.setTimeout(restore, 0)
      cleanupTask = () => window.clearTimeout(timer)
    }
  } else {
    queueMicrotask(restore)
  }
  return restore
}

export function handleOverlayContentKeyDown<T extends HTMLElement>(
  event: React.KeyboardEvent<T>,
  consumerOnKeyDown?: React.KeyboardEventHandler<T>,
): void {
  consumerOnKeyDown?.(event)
  if (
    event.key === "Tab"
    && !event.ctrlKey
    && !event.metaKey
    && !event.altKey
    && event.defaultPrevented
    && event.target instanceof Node
    && event.currentTarget.contains(event.target)
  ) {
    suppressFocusScopeForCurrentEvent(event.currentTarget)
  }
}

export function useOverlayLayer(kind: OverlayKind = "layer", fixedSeq?: number, modal = false) {
  const nodeRef = React.useRef<HTMLElement | null>(null)
  const cleanupRef = React.useRef<(() => void) | null>(null)
  const observerRef = React.useRef<MutationObserver | null>(null)
  const modalRef = React.useRef(modal)
  modalRef.current = modal

  const syncNode = React.useCallback((node: HTMLElement | null) => {
    if (!node || node.getAttribute("data-state") === "closed") {
      cleanupRef.current?.()
      cleanupRef.current = null
      return
    }
    const existing = entries.get(node)
    if (existing && cleanupRef.current) {
      if (existing.modal !== modalRef.current) {
        existing.modal = modalRef.current
        notify()
      }
      return
    }
    cleanupRef.current?.()
    cleanupRef.current = registerOverlayNode(
      node,
      kind,
      fixedSeq ?? reserveOverlaySeq(),
      modalRef.current,
    )
  }, [kind, fixedSeq])

  const watchNode = React.useCallback((node: HTMLElement) => {
    if (observerRef.current || typeof MutationObserver === "undefined") return
    const mo = new MutationObserver(() => syncNode(node))
    mo.observe(node, { attributes: true, attributeFilter: ["data-state"] })
    observerRef.current = mo
  }, [syncNode])

  useIsomorphicLayoutEffect(() => {
    const node = nodeRef.current
    if (node) {
      watchNode(node)
      syncNode(node)
    }
  })

  useIsomorphicLayoutEffect(() => {
    const node = nodeRef.current
    if (node) {
      watchNode(node)
      syncNode(node)
    }
    return () => {
      observerRef.current?.disconnect()
      observerRef.current = null
      cleanupRef.current?.()
      cleanupRef.current = null
    }
  }, [watchNode, syncNode])

  return React.useCallback((node: HTMLElement | null) => {
    if (node === nodeRef.current) return
    observerRef.current?.disconnect()
    observerRef.current = null
    cleanupRef.current?.()
    cleanupRef.current = null
    nodeRef.current = node
    if (node) {
      watchNode(node)
      syncNode(node)
    }
  }, [watchNode, syncNode])
}

export type DialogStackKind = "dialog" | "drawer"

export type DialogStackState = {
  level: number
  depth: number
  nested: boolean
}

type DialogStackEntry = {
  id: number
  seq: number
  kind: DialogStackKind
  node: HTMLElement
}

let nextDialogStackId = 0
const dialogStackEntries = new Map<number, DialogStackEntry>()
const dialogStackListeners = new Set<() => void>()

function notifyDialogStack() {
  for (const listener of [...dialogStackListeners]) listener()
}

function getOrderedDialogStack(): DialogStackEntry[] {
  const active: DialogStackEntry[] = []
  for (const entry of dialogStackEntries.values()) {
    if (entry.node.isConnected && entry.node.getAttribute("data-state") !== "closed") {
      active.push(entry)
    }
  }
  active.sort((a, b) => a.seq - b.seq)
  return active
}

const defaultDialogStackState: DialogStackState = { level: 0, depth: 0, nested: false }

export function useDialogStack(
  kind: DialogStackKind,
  enabled = true,
): [React.RefCallback<HTMLElement>, DialogStackState] {
  const idRef = React.useRef(0)
  if (idRef.current === 0) idRef.current = ++nextDialogStackId
  const nodeRef = React.useRef<HTMLElement | null>(null)
  const observerRef = React.useRef<MutationObserver | null>(null)
  const enabledRef = React.useRef(enabled)
  enabledRef.current = enabled
  const lastActiveRef = React.useRef<{ level: number; nested: boolean }>({ level: 0, nested: false })
  const inertRef = React.useRef(false)
  const [state, setState] = React.useState<DialogStackState>(defaultDialogStackState)

  const readState = React.useCallback((): DialogStackState => {
    if (!enabledRef.current) return defaultDialogStackState
    const ordered = getOrderedDialogStack()
    const index = ordered.findIndex(entry => entry.id === idRef.current)
    if (index !== -1) {
      const level = index
      const depth = ordered.length - 1 - index
      const nested = level > 0
      lastActiveRef.current = { level, nested }
      return { level, depth, nested }
    }
    const node = nodeRef.current
    if (node && node.getAttribute("data-state") === "closed") {
      return { level: lastActiveRef.current.level, depth: 0, nested: lastActiveRef.current.nested }
    }
    return defaultDialogStackState
  }, [])

  const updateState = React.useCallback(() => {
    const next = readState()
    setState(prev =>
      prev.level === next.level && prev.depth === next.depth && prev.nested === next.nested
        ? prev
        : next,
    )
  }, [readState])

  const syncEntry = React.useCallback((node: HTMLElement | null) => {
    const id = idRef.current
    if (node) {
      const closing = node.getAttribute("data-state") === "closed"
      if (closing && !node.inert) {
        node.inert = true
        inertRef.current = true
        const focused = node.ownerDocument.activeElement
        if (focused instanceof HTMLElement && node.contains(focused)) focused.blur()
      } else if (!closing && inertRef.current) {
        node.inert = false
        inertRef.current = false
      }
    }
    const active = enabledRef.current && node !== null && node.getAttribute("data-state") !== "closed"
    const existing = dialogStackEntries.get(id)
    if (!active) {
      if (existing) {
        dialogStackEntries.delete(id)
        notifyDialogStack()
      } else {
        updateState()
      }
      return
    }
    if (existing && existing.node === node && existing.kind === kind) {
      updateState()
      return
    }
    dialogStackEntries.set(id, { id, seq: reserveOverlaySeq(), kind, node })
    notifyDialogStack()
  }, [kind, updateState])

  const watchNode = React.useCallback((node: HTMLElement) => {
    if (observerRef.current || typeof MutationObserver === "undefined") return
    const mo = new MutationObserver(() => syncEntry(node))
    mo.observe(node, { attributes: true, attributeFilter: ["data-state"] })
    observerRef.current = mo
  }, [syncEntry])

  useIsomorphicLayoutEffect(() => {
    dialogStackListeners.add(updateState)
    if (nodeRef.current) {
      watchNode(nodeRef.current)
      syncEntry(nodeRef.current)
    } else {
      updateState()
    }
    return () => {
      dialogStackListeners.delete(updateState)
      observerRef.current?.disconnect()
      observerRef.current = null
      if (dialogStackEntries.delete(idRef.current)) {
        notifyDialogStack()
      }
    }
  }, [updateState, watchNode, syncEntry])

  useIsomorphicLayoutEffect(() => {
    syncEntry(nodeRef.current)
  }, [enabled, syncEntry])

  const refCallback = React.useCallback((node: HTMLElement | null) => {
    if (node === nodeRef.current) return
    observerRef.current?.disconnect()
    observerRef.current = null
    nodeRef.current = node
    if (node) {
      watchNode(node)
      syncEntry(node)
    } else if (dialogStackEntries.delete(idRef.current)) {
      notifyDialogStack()
    }
  }, [watchNode, syncEntry])

  return [refCallback, state]
}
