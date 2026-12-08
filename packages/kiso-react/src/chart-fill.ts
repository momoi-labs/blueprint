"use client"

import * as React from "react"

import { useIsomorphicLayoutEffect } from "./use-isomorphic-layout-effect.js"

/* True inside an expanded DashboardPanel. A Chart there takes the height its
   box leaves after the legend and the closed exact-values summary, and no
   longer synchronizes with the Charts left on the grid. Not exported. */
export const ChartFillContext = React.createContext(false)

// The last plot size per chart and window size, so reopening the same panel
// mounts its Chart once at the right size instead of waiting a frame to measure.
const fillDims = new Map<string, { height: number; width?: number }>()

export function useChartFill(frame: React.RefObject<HTMLElement | null>, key: string, fallback: number) {
  const fill = React.useContext(ChartFillContext)
  const cacheKey = typeof window === "undefined" ? key : `${key}|${window.innerWidth}x${window.innerHeight}`
  const [dims, setDims] = React.useState<{ height: number; width?: number } | undefined>(() => fill ? fillDims.get(cacheKey) : undefined)
  useIsomorphicLayoutEffect(() => {
    const figure = frame.current
    const box = figure?.parentElement
    if (!fill || !figure || !box || typeof ResizeObserver === "undefined") return
    const measure = () => {
      const style = getComputedStyle(box)
      const room = box.clientHeight - parseFloat(style.paddingTop) - parseFloat(style.paddingBottom)
      // Opened exact values scroll the box instead of squeezing the plot.
      const details = figure.querySelector<HTMLDetailsElement>("details.chart-values")
      const opened = details?.open ? details.offsetHeight - (details.querySelector("summary")?.offsetHeight ?? 0) : 0
      // scrollHeight never drops below the box, so measure the content itself.
      const first = box.firstElementChild, last = box.lastElementChild
      const used = first && last ? last.getBoundingClientRect().bottom - first.getBoundingClientRect().top - opened : room
      const plots = figure.querySelectorAll<HTMLElement>(".chart-plot, .chart-empty")
      const charts = Math.max(1, box.querySelectorAll(":scope > [data-slot='chart']").length)
      const current = plots[0]?.offsetHeight ?? fallback
      const width = plots[0]?.clientWidth || undefined
      const nextHeight = Math.max(fallback, Math.floor(current + (room - used) / charts / Math.max(1, plots.length)))
      const next = { height: nextHeight, width }
      fillDims.set(cacheKey, next)
      setDims(prev => prev && prev.height === next.height && prev.width === next.width ? prev : next)
    }
    const observer = new ResizeObserver(measure)
    observer.observe(box)
    measure()
    return () => observer.disconnect()
  }, [fill, frame, cacheKey, fallback])
  // In jsdom / SSR (no ResizeObserver), stay ready immediately.
  const ready = !fill || dims !== undefined || typeof ResizeObserver === "undefined"
  return { fill, height: fill ? dims?.height : undefined, width: fill ? dims?.width : undefined, ready }
}
