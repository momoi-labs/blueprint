import * as React from "react"

const panels = ".card, .dialog, .table-wrap, .logview, .marked, .palette, pre, .code-block"
const marked = `${panels}, .radio-item, .file-dropzone`
const sides = ["top", "right", "bottom", "left"] as const
const names = sides.flatMap(side => [`--mark-edge-${side}`, `--mark-line-${side}`])
const full = Object.fromEntries(names.map(name => [name, "1"]))
const appearance = ["data-corner-marks", "data-mark-clearance", "data-mark-scope", "data-frame-scope", "data-outer-corner-marks"]
const tolerance = 2

type Values = Record<string, string>

const near = (a: number, b: number) => Math.abs(a - b) <= tolerance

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

function edges(container: HTMLElement) {
  const next = new Map<HTMLElement, Values>()
  const document = container.ownerDocument
  if (!document.querySelector("[data-corner-marks='ticks']") || !document.querySelector("[data-mark-clearance='sheet']")) return next
  const found = [...container.querySelectorAll<HTMLElement>(marked)]
    .filter(element => element.closest("[data-slot='app-shell-main']") === container && sheetTicks(element) && drawn(element))
  const members = new Set(found)
  const groups = new Map<Element, HTMLElement[]>()
  for (const element of found) {
    if (!element.matches(panels)) { next.set(element, full); continue }
    let owner: Element = container
    for (let up = element.parentElement; up && up !== container; up = up.parentElement) if (members.has(up as HTMLElement)) { owner = up; break }
    groups.set(owner, [...groups.get(owner) ?? [], element])
  }
  for (const [owner, items] of groups) {
    const placed = items.map(element => {
      const frame = element.parentElement?.closest<HTMLElement>("[data-frame='none']")
      const block = frame && frame !== owner && owner.contains(frame) ? frame : element
      return { element, own: element.getBoundingClientRect(), box: block.getBoundingClientRect() }
    })
    const shown = placed.filter(({ own }) => own.width > 0 && own.height > 0)
    const bounds = {
      top: Math.min(...shown.map(({ box }) => box.top)),
      right: Math.max(...shown.map(({ box }) => box.right)),
      bottom: Math.max(...shown.map(({ box }) => box.bottom)),
      left: Math.min(...shown.map(({ box }) => box.left)),
    }
    for (const { element, own, box } of placed) {
      const values: Values = {}
      for (const side of sides) {
        const inset = !near(own[side], box[side])
        values[`--mark-edge-${side}`] = !inset && near(box[side], bounds[side]) ? "1" : "0"
        values[`--mark-line-${side}`] = inset ? "0" : "1"
      }
      next.set(element, values)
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
    look.observe(container.ownerDocument.documentElement, { subtree: true, attributes: true, attributeFilter: appearance })
    content.observe(container, { subtree: true, childList: true, attributes: true, attributeFilter: ["class", "style", "hidden", "data-frame"] })
    resize.observe(container)
    schedule()
    return () => {
      cancelAnimationFrame(frame)
      look.disconnect()
      content.disconnect()
      resize.disconnect()
      for (const element of styled.keys()) write(element, null)
    }
  }, [ref])
}
