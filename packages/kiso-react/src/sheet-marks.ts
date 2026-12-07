import * as React from "react"

const panels = ".card, .dialog, .table-wrap, .logview, .marked, .palette, pre, .code-block"
const sides = ["top", "right", "bottom", "left"] as const
const names = sides.flatMap(side => [`--mark-edge-${side}`, `--mark-shift-${side}`])
const appearance = ["data-corner-marks", "data-mark-clearance", "data-mark-scope", "data-frame-scope", "data-outer-corner-marks"]
const tolerance = 2

type Values = Record<string, string>
type Box = Pick<DOMRect, "top" | "right" | "bottom" | "left">
type Placed = { element: HTMLElement, own: Box, box: Box, gap: number }

const near = (a: number, b: number) => Math.abs(a - b) <= tolerance

const apart = (a: Box, b: Box) => Math.max(b.left - a.right, a.left - b.right, b.top - a.bottom, a.top - b.bottom)

const overlaps = (a: Box, b: Box) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom

const divided = (a: Placed, b: Placed, members: Set<HTMLElement>) => {
  let top = a.element.parentElement
  while (top && !top.contains(b.element)) top = top.parentElement
  if (!top) return false
  const children = [...top.children]
  const from = children.findIndex(child => child.contains(a.element)), to = children.findIndex(child => child.contains(b.element))
  const span = { top: Math.min(a.box.top, b.box.top), right: Math.max(a.box.right, b.box.right), bottom: Math.max(a.box.bottom, b.box.bottom), left: Math.min(a.box.left, b.box.left) }
  return children.slice(Math.min(from, to) + 1, Math.max(from, to)).some(child => {
    if (child.getAttribute("aria-hidden") === "true" || [...members].some(member => child.contains(member))) return false
    const rect = child.getBoundingClientRect()
    return rect.width > 0 && rect.height > 0 && overlaps(rect, span)
  })
}

const sheetTicks = (element: Element) =>
  element.closest<HTMLElement>("[data-corner-marks]")?.dataset.cornerMarks === "ticks" &&
  element.closest<HTMLElement>("[data-mark-clearance]")?.dataset.markClearance === "sheet"

const drawn = (element: Element) => {
  const after = getComputedStyle(element, "::after")
  return after.content !== "none" && after.opacity !== "0"
}

const write = (element: HTMLElement, values: Values | null) => {
  for (const name of names) {
    const value = values?.[name] ?? ""
    if (element.style.getPropertyValue(name) === value) continue
    if (value) element.style.setProperty(name, value)
    else element.style.removeProperty(name)
  }
}

function clusters(items: Placed[], members: Set<HTMLElement>) {
  const root = items.map((_, index) => index)
  const find = (index: number): number => root[index] === index ? index : (root[index] = find(root[index]))
  const shown = (item: Placed) => item.own.right > item.own.left && item.own.bottom > item.own.top
  for (let a = 0; a < items.length; a++) for (let b = a + 1; b < items.length; b++) {
    if (shown(items[a]) && shown(items[b]) && apart(items[a].box, items[b].box) <= Math.max(items[a].gap, items[b].gap) + tolerance && !divided(items[a], items[b], members)) root[find(b)] = find(a)
  }
  const found = new Map<number, Placed[]>()
  items.forEach((item, index) => found.set(find(index), [...found.get(find(index)) ?? [], item]))
  return [...found.values()]
}

function edges(container: HTMLElement) {
  const next = new Map<HTMLElement, Values>()
  const document = container.ownerDocument
  if (!document.querySelector("[data-corner-marks='ticks']") || !document.querySelector("[data-mark-clearance='sheet']")) return next
  const found = [...container.querySelectorAll<HTMLElement>(panels)]
    .filter(element => element.closest("[data-slot='app-shell-main']") === container && sheetTicks(element) && drawn(element))
  const members = new Set(found)
  const groups = new Map<Element, HTMLElement[]>()
  for (const element of found) {
    let owner: Element = container
    for (let up = element.parentElement; up && up !== container; up = up.parentElement) if (members.has(up as HTMLElement)) { owner = up; break }
    groups.set(owner, [...groups.get(owner) ?? [], element])
  }
  for (const [owner, items] of groups) {
    const placed = items.map(element => {
      const frame = element.parentElement?.closest<HTMLElement>("[data-frame='none']")
      const block = frame && frame !== owner && owner.contains(frame) ? frame : element
      const gap = parseFloat(getComputedStyle(element).getPropertyValue("--presentation-grid-gap")) || 0
      return { element, own: element.getBoundingClientRect(), box: block.getBoundingClientRect(), gap }
    })
    for (const group of clusters(placed, members)) {
      const bounds = {
        top: Math.min(...group.map(({ box }) => box.top)),
        right: Math.max(...group.map(({ box }) => box.right)),
        bottom: Math.max(...group.map(({ box }) => box.bottom)),
        left: Math.min(...group.map(({ box }) => box.left)),
      }
      for (const { element, own, box } of group) {
        const values: Values = {}
        for (const side of sides) {
          const shift = side === "top" || side === "left" ? own[side] - box[side] : box[side] - own[side]
          values[`--mark-edge-${side}`] = near(box[side], bounds[side]) ? "1" : "0"
          if (!near(own[side], box[side])) values[`--mark-shift-${side}`] = `${shift}px`
        }
        next.set(element, values)
      }
    }
  }
  return next
}

export function useSheetMarks(ref: React.RefObject<HTMLElement | null>) {
  React.useEffect(() => {
    const container = ref.current
    if (!container || typeof ResizeObserver === "undefined") return
    let styled = new Map<HTMLElement, Values>()
    const watched = new Set<Element>()
    let frame = 0
    const run = () => {
      frame = 0
      const next = edges(container)
      for (const element of styled.keys()) if (!next.has(element)) write(element, null)
      for (const [element, values] of next) write(element, values)
      styled = next
      for (const element of watched) if (!next.has(element as HTMLElement)) { resize.unobserve(element); watched.delete(element) }
      for (const element of next.keys()) if (!watched.has(element)) { resize.observe(element); watched.add(element) }
    }
    const schedule = () => { if (!frame) frame = requestAnimationFrame(run) }
    const resize = new ResizeObserver(schedule)
    const look = new MutationObserver(schedule)
    const content = new MutationObserver(schedule)
    const moved = new MutationObserver(schedule)
    look.observe(container.ownerDocument.documentElement, { subtree: true, attributes: true, attributeFilter: appearance })
    content.observe(container, { subtree: true, childList: true, attributes: true, attributeFilter: ["class", "style", "hidden", "data-frame"] })
    for (let up = container.parentElement; up; up = up.parentElement) moved.observe(up, { attributes: true, attributeFilter: ["class", "style"] })
    const settled = container.ownerDocument
    settled.addEventListener("transitionend", schedule)
    settled.addEventListener("animationend", schedule)
    resize.observe(container)
    schedule()
    return () => {
      cancelAnimationFrame(frame)
      look.disconnect()
      content.disconnect()
      moved.disconnect()
      resize.disconnect()
      settled.removeEventListener("transitionend", schedule)
      settled.removeEventListener("animationend", schedule)
      for (const element of styled.keys()) write(element, null)
    }
  }, [ref])
}
