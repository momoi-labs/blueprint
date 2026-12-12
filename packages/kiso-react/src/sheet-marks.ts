import * as React from "react"

const panels = ".card, .dialog, .table-wrap, .logview, .marked, .palette, pre, .code-block"
const sides = ["top", "right", "bottom", "left"] as const
const names = sides.flatMap(side => [`--mark-edge-${side}`, `--mark-end-${side}`, `--mark-gutter-${side}`, `--mark-shift-${side}`])
const appearance = ["data-corner-marks", "data-mark-clearance", "data-mark-scope", "data-frame-scope", "data-outer-corner-marks"]
const tolerance = 2
const quiet = Object.fromEntries(sides.flatMap(side => [[`--mark-edge-${side}`, "0"], [`--mark-end-${side}`, "0"]]))

type Values = Record<string, string>
type Box = Pick<DOMRect, "top" | "right" | "bottom" | "left">
type Placed = { element: HTMLElement, own: Box, box: Box, gap: number }

const near = (a: number, b: number) => Math.abs(a - b) <= tolerance

const apart = (a: Box, b: Box) => Math.max(b.left - a.right, a.left - b.right, b.top - a.bottom, a.top - b.bottom)

const shown = (box: Box) => box.right > box.left && box.bottom > box.top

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

function neighbors(items: Placed[], members: Set<HTMLElement>) {
  const adjacent = items.map((): Placed[] => [])
  for (let a = 0; a < items.length; a++) for (let b = a + 1; b < items.length; b++) {
    const first = items[a], second = items[b]
    if (!shown(first.own) || !shown(second.own) || apart(first.box, second.box) > Math.max(first.gap, second.gap) + tolerance || divided(first, second, members)) continue
    adjacent[a].push(second)
    adjacent[b].push(first)
  }
  return adjacent
}

function cornerMarks({ own, box, gap }: Placed, adjacent: Placed[]) {
  const values: Values = {}
  for (const side of sides) {
    const shift = side === "top" || side === "left" ? own[side] - box[side] : box[side] - own[side]
    if (!near(own[side], box[side])) values[`--mark-shift-${side}`] = `${shift}px`
  }
  for (const y of ["top", "bottom"] as const) for (const x of ["left", "right"] as const) {
    const corner = { left: box[x], right: box[x], top: box[y], bottom: box[y] }
    const close = adjacent.filter(other => apart(corner, other.box) <= Math.max(gap, other.gap) + tolerance)
    const aligned = close.some(({ box: other }) =>
      other.left - tolerance <= corner.left && corner.left <= other.right + tolerance ||
      other.top - tolerance <= corner.top && corner.top <= other.bottom + tolerance)
    const touching = aligned ? close : []
    const horizontal = `--mark-${y === "top" ? "edge" : "end"}-${x}`
    const vertical = `--mark-${x === "left" ? "edge" : "end"}-${y}`
    values[horizontal] = values[vertical] = touching.length === 0 ? "1" : "0"
    if (touching.length !== 1) continue
    const before = touching[0].box
    if (y === "top" && before.bottom <= box.top && near(before[x], box[x])) {
      values[horizontal] = "1"
      values[`--mark-gutter-${x}`] = `${(gap - (box.top - before.bottom)) / 2}px`
    }
    if (x === "left" && before.right <= box.left && near(before[y], box[y])) {
      values[vertical] = "1"
      values[`--mark-gutter-${y}`] = `${(gap - (box.left - before.right)) / 2}px`
    }
  }
  return values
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
    const placed: Placed[] = [], blocks = new Set<Element>()
    for (const element of items) {
      const frame = element.parentElement?.closest<HTMLElement>("[data-frame='none']")
      const block = frame && frame !== owner && owner.contains(frame) ? frame : element
      const own = element.getBoundingClientRect()
      if (block !== element && (blocks.has(block) || !shown(own))) {
        next.set(element, quiet)
        continue
      }
      blocks.add(block)
      const gap = parseFloat(getComputedStyle(element).getPropertyValue("--presentation-grid-gap")) || 0
      placed.push({ element, own, box: block.getBoundingClientRect(), gap })
    }
    const adjacent = neighbors(placed, members)
    placed.forEach((item, index) => next.set(item.element, cornerMarks(item, adjacent[index])))
  }
  return next
}

export function useSheetMarks(ref: React.RefObject<HTMLElement | null>) {
  React.useEffect(() => {
    const container = ref.current
    const view = container?.ownerDocument.defaultView
    if (!container || !view || typeof ResizeObserver === "undefined") return
    let resolution: MediaQueryList | undefined
    const updateScale = () => {
      const scale = view.devicePixelRatio
      if (Number.isInteger(scale)) container.style.removeProperty("--mark-dpr")
      else container.style.setProperty("--mark-dpr", String(scale))
      resolution = view.matchMedia?.(`(resolution: ${scale}dppx)`)
      resolution?.addEventListener("change", updateScale, { once: true })
    }
    updateScale()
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
      resolution?.removeEventListener("change", updateScale)
      container.style.removeProperty("--mark-dpr")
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
