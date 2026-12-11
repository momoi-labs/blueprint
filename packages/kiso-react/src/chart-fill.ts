"use client"

import * as React from "react"

import { useIsomorphicLayoutEffect } from "./use-isomorphic-layout-effect.js"

export type ChartFillSeed = { width?: number; height: number }

export const ChartFillContext = React.createContext<boolean | ChartFillSeed>(false)

type CachedFillDims = { height?: number; width?: number }
type ResolvedFillDims = { height: number; width?: number }

// The last plot size per chart and window size, so reopening the same panel
// mounts its Chart once at the right size instead of waiting a frame to measure.
const fillDims = new Map<string, CachedFillDims>()

export function estimateExpandedChartDims(pane: HTMLElement | null): ChartFillSeed | null {
  if (!pane || typeof window === "undefined") return null
  const paneBody = pane.querySelector<HTMLElement>(":scope > [data-slot='grid-pane-body']")
  if (!paneBody || paneBody.children.length !== 1) return null
  const figure = paneBody.firstElementChild
  if (!(figure instanceof HTMLElement) || figure.dataset.slot !== "chart") return null
  if (figure.dataset.layout === "split" || figure.dataset.legend === "sidebar") return null
  const plot = figure.querySelector<HTMLElement>(".chart-plot")
  if (!plot) return null
  const rootStyle = getComputedStyle(document.documentElement)
  const spacingLg = parseFloat(rootStyle.getPropertyValue("--spacing-lg")) || 16
  const spacingMd = parseFloat(rootStyle.getPropertyValue("--spacing-md")) || 12
  const phone = window.innerWidth <= 640
  const inset = phone ? 0 : spacingLg
  const border = phone ? 0 : 2
  const bodyPad = phone ? spacingMd : spacingLg
  const headHeight = spacingMd * 2 + 32 + 1
  const viewportW = document.documentElement.clientWidth || window.innerWidth
  const viewportH = document.documentElement.clientHeight || window.innerHeight
  const dialogInnerW = viewportW - inset * 2 - border
  const dialogInnerH = viewportH - inset * 2 - border
  const width = Math.floor(dialogInnerW - bodyPad * 2)
  const room = dialogInnerH - headHeight - bodyPad * 2
  const details = figure.querySelector<HTMLDetailsElement>("details.chart-values")
  const opened = details?.open ? details.offsetHeight - (details.querySelector("summary")?.offsetHeight ?? 0) : 0
  const figRect = figure.getBoundingClientRect()
  const nonPlot = figRect.height - plot.offsetHeight - opened
  const height = Math.floor(room - nonPlot)
  if (!(width > 120) || !(height > 120)) return null
  return { width, height }
}

export function useChartFill(frame: React.RefObject<HTMLElement | null>, key: string, fallback: number, fixedHeight?: number) {
  const ctx = React.useContext(ChartFillContext)
  const fill = Boolean(ctx)
  const seed = typeof ctx === "object" && ctx !== null ? ctx : undefined
  const cacheKey = typeof window === "undefined" ? key : `${key}|${window.innerWidth}x${window.innerHeight}`
  const [dims, setDims] = React.useState<ResolvedFillDims | undefined>(() => {
    if (!fill) return undefined
    const cached = fillDims.get(cacheKey)
    if (cached) {
      if (fixedHeight !== undefined && cached.width !== undefined) return { height: fixedHeight, width: cached.width }
      if (fixedHeight === undefined && cached.height !== undefined) return { height: cached.height, width: cached.width }
    }
    if (seed && seed.width !== undefined && seed.width > 0) {
      return { height: fixedHeight ?? Math.max(fallback, seed.height), width: seed.width }
    }
    return undefined
  })
  const lastWidthRef = React.useRef<number | undefined>(dims?.width)
  useIsomorphicLayoutEffect(() => {
    const figure = frame.current
    const box = figure?.parentElement
    if (!fill || !figure || !box || typeof ResizeObserver === "undefined") return
    let observedPlot: HTMLElement | null = null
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
      const plot = plots[0] ?? null
      if (plot && plot !== observedPlot) {
        if (observedPlot) observer.unobserve(observedPlot)
        observer.observe(plot)
        observedPlot = plot
      }
      const measuredWidth = plot?.clientWidth || 0
      const width = measuredWidth > 0 ? measuredWidth : lastWidthRef.current
      // Wait for positive layout width before mounting a plot so ResponsiveContainer never flips to fixed ComposedChart.
      if (plot?.classList.contains("chart-plot") && width === undefined) return
      if (width !== undefined) lastWidthRef.current = width
      const charts = Math.max(1, box.querySelectorAll(":scope > [data-slot='chart']").length)
      const current = plot?.offsetHeight ?? fallback
      // Ignore subpixel rounding jitter between integer clientHeight and DOMRect so Firefox doesn't decrement height per tick.
      const slack = Math.abs(room - used) < 1 ? 0 : room - used
      const nextHeight = fixedHeight ?? Math.max(fallback, Math.floor(current + slack / charts / Math.max(1, plots.length)))
      const next: ResolvedFillDims = { height: nextHeight, width }
      if (!details?.open && width !== undefined) {
        if (fixedHeight === undefined) fillDims.set(cacheKey, next)
        else {
          const existing = fillDims.get(cacheKey)
          fillDims.set(cacheKey, existing ? { ...existing, width } : { width })
        }
      }
      setDims(prev => (prev && prev.height === next.height && prev.width === next.width ? prev : next))
    }
    const observer = new ResizeObserver(measure)
    observer.observe(box)
    observer.observe(figure)
    const initialPlot = figure.querySelector<HTMLElement>(".chart-plot, .chart-empty")
    if (initialPlot) {
      observer.observe(initialPlot)
      observedPlot = initialPlot
    }
    // Always verify geometry against the mounted tree before paint so wrapper,
    // series-count, headline, or legend changes while closed never paint stale sizes.
    measure()
    return () => observer.disconnect()
  }, [fill, frame, cacheKey, fallback, fixedHeight])
  const ready = !fill || dims !== undefined || typeof ResizeObserver === "undefined"
  return { fill, height: fill ? dims?.height : undefined, width: fill ? dims?.width : undefined, ready }
}
