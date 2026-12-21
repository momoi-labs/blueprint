import { batch, cleanup, effect, keymap, Overlay, signal, Storage, Text, untracked, View, windowSize, type GestureResponderEvent, type JSX, type ViewRef } from "nsh";
import { Icon, type KisoIconName } from "../icons";
import { Badge } from "./badge";
import { Button, IconButton } from "./button";

export type DockZone = "left" | "right" | "bottom";
export type DockPlacement = DockZone | "float" | "center";
export type DockOpacity = 100 | 85 | 70;
export type DockFloatBox = { x: number; y: number; w: number; h: number; opacity: number; z: number };
export type DockPanelState = { zone: DockZone; open: boolean; float?: DockFloatBox; center?: boolean };
export type DockGroup = string[];
export type DockCell = DockGroup[];
export type DockLayout = Record<DockZone, DockCell[]>;

export type DockPanel = {
  id: string;
  label: string;
  icon?: KisoIconName | (string & {});
  minWidth?: number;
  render: (zone: DockZone, ctx?: { placement: DockPlacement; close: () => void }) => JSX.Element;
};

export interface DockLabels {
  left: string;
  right: string;
  bottom: string;
  center: string;
  splitTop: string;
  splitBottom: string;
  splitLeft: string;
  splitRight: string;
  moveTo: string;
  joinAsTab: string;
  opacity: string;
  currentSuffix: string;
  float: string;
  dockPanel: string;
  closePanel: string;
  resetLayout: string;
  draft: string;
  floatingLabel: (label: string) => string;
  movePanelLabel: (label: string) => string;
  closePanelLabel: (label: string) => string;
  optionsPanelLabel: (label: string) => string;
  resizePanelLabel: (label: string) => string;
  toolbarLabel: string;
  tooltipFloating: string;
  tooltipCenter: string;
  tooltipZone: (zone: DockZone) => string;
}

const DEFAULT_LABELS: DockLabels = {
  left: "Left",
  right: "Right",
  bottom: "Bottom",
  center: "Center",
  splitTop: "Split top",
  splitBottom: "Split bottom",
  splitLeft: "Split left",
  splitRight: "Split right",
  moveTo: "Move to",
  joinAsTab: "Join as tab",
  opacity: "Opacity",
  currentSuffix: "(current)",
  float: "Float",
  dockPanel: "Dock panel",
  closePanel: "Close panel",
  resetLayout: "Reset layout",
  draft: "Draft",
  floatingLabel: (label) => `Floating ${label}`,
  movePanelLabel: (label) => `Move ${label}`,
  closePanelLabel: (label) => `Close ${label}`,
  optionsPanelLabel: (label) => `${label} options`,
  resizePanelLabel: (label) => `Resize ${label}`,
  toolbarLabel: "Dock panels",
  tooltipFloating: "Floating",
  tooltipCenter: "Docked in center",
  tooltipZone: (z) => `Docked ${z}`,
};

export interface CreateDockOptions {
  /** Optional `nsh` Storage key to persist layout, open panels, sizes, and floats. */
  storageKey?: string;
  /** Default edge sizes in points (`left: 260`, `right: 480`, `bottom: 320`). */
  defaultSizes?: Partial<Record<DockZone, number>>;
  /** `[min, max]` resize bounds per edge. */
  limits?: Partial<Record<DockZone, [number, number]>>;
  /** Optional initial multi-cell layout overriding the auto-grouped layout from `defaults()`. */
  defaultLayout?: () => DockLayout;
}

type DockTargetLegacy = DockZone | "float";
type SlotState = { zone: DockZone; open: boolean; floating: boolean; center: boolean };
type Rect = { left: number; top: number; width: number; height: number };
type SplitZone = "left" | "right" | "top" | "bottom" | "center";
type FloatGripEdge = "n" | "s" | "e" | "w" | "ne" | "nw" | "se" | "sw";

type DropTarget =
  | { kind: "unit"; panel: string; zone: SplitZone; rect: Rect }
  | { kind: "tab"; panel: string; index: number; rect: Rect }
  | { kind: "side"; zone: DockZone; rect: Rect }
  | { kind: "center"; rect: Rect }
  | { kind: "center-tab"; index: number; rect: Rect }
  | { kind: "float"; box: DockFloatBox; rect: Rect };

type ActivePan =
  | { kind: "tab"; id: string; ox: number; oy: number; live: boolean; shift: boolean }
  | { kind: "sep"; zone: DockZone; start: number; ox: number; oy: number }
  | { kind: "cell-sep"; key: string; axis: "x" | "y"; sign: 1 | -1; start: number; max: number; ox: number; oy: number }
  | { kind: "split-sep"; key: string; axis: "x" | "y"; sign: 1 | -1; start: number; max: number; ox: number; oy: number }
  | { kind: "move"; id: string; startBox: DockFloatBox; grabX: number; grabY: number; ox: number; oy: number; live: boolean }
  | { kind: "resize"; id: string; edge: FloatGripEdge; startBox: DockFloatBox; ox: number; oy: number };

const ZONES: readonly DockZone[] = ["left", "right", "bottom"];
const OPACITIES: readonly DockOpacity[] = [100, 85, 70];
const GRIPS: readonly FloatGripEdge[] = ["n", "s", "e", "w", "ne", "nw", "se", "sw"];
const DEFAULT_LIMITS: Record<DockZone, [number, number]> = { left: [200, 460], right: [260, 720], bottom: [140, 520] };
const DEFAULT_SIZES: Record<DockZone, number> = { left: 260, right: 480, bottom: 320 };
const CENTER_MIN = 280;
const READING_MIN = 180;
const PANEL_MIN = 80;
const CHROME_HEIGHT = 180;
const FLOAT_MIN = { w: 260, h: 180 };
const FLOAT_START = { w: 460, h: 380 };
const FLOAT_INSET = 16;
const EDGE_REACH = 76;
const BOTTOM_REACH = 72;
const FLOAT_ZONE_W = 132;
const FLOAT_ZONE_H = 34;
const SNAP_REACH = 8;
const DWELL_MS = 400;
const DWELL_SLOP = 4;

interface PersistedDock {
  layout: DockLayout;
  front: string[];
  open: Record<string, boolean>;
  sizes: Record<DockZone, number>;
  cellSizes: Record<string, number>;
  splitSizes: Record<string, number>;
  floats: Record<string, DockFloatBox>;
  floating: string[];
  center: string[];
  centerActive: "main" | string;
}

function validLayout(raw: unknown, allIds: readonly string[]): raw is DockLayout {
  if (!raw || typeof raw !== "object") return false;
  const seen: string[] = [];
  for (const z of ZONES) {
    const cells = (raw as Record<string, unknown>)[z];
    if (!Array.isArray(cells)) return false;
    for (const cell of cells) {
      if (!Array.isArray(cell) || cell.length === 0) return false;
      for (const group of cell) {
        if (!Array.isArray(group) || group.length === 0) return false;
        for (const id of group) {
          if (typeof id !== "string") return false;
          seen.push(id);
        }
      }
    }
  }
  return seen.length === allIds.length && allIds.every((id) => seen.includes(id));
}

function withoutPanel(layout: DockLayout, panel: string): DockLayout {
  const strip = (cells: DockCell[]) =>
    cells
      .map((cell) => cell.map((group) => group.filter((p) => p !== panel)).filter((group) => group.length > 0))
      .filter((cell) => cell.length > 0);
  return { left: strip(layout.left), right: strip(layout.right), bottom: strip(layout.bottom) };
}

function locatePanel(layout: DockLayout, panel: string): { zone: DockZone; cell: number; group: number } | null {
  for (const zone of ZONES) {
    const cells = layout[zone];
    for (let cell = 0; cell < cells.length; cell += 1) {
      const groups = cells[cell];
      const group = groups.findIndex((tabs) => tabs.includes(panel));
      if (group >= 0) return { zone, cell, group };
    }
  }
  return null;
}

function placeOfLayout(layout: DockLayout, panel: string): DockZone {
  return locatePanel(layout, panel)?.zone ?? "right";
}

function frontOf(front: readonly string[], tabs: readonly string[]): string {
  for (let i = front.length - 1; i >= 0; i -= 1) {
    if (tabs.includes(front[i])) return front[i];
  }
  return tabs[0];
}

function isMainAxis(zone: DockZone, side: SplitZone): boolean {
  return zone === "bottom" ? side === "left" || side === "right" : side === "top" || side === "bottom";
}

function halfRect(box: Rect, side: SplitZone): Rect {
  const { left, top, width, height } = box;
  if (side === "left") return { left, top, width: width / 2, height };
  if (side === "right") return { left: left + width / 2, top, width: width / 2, height };
  if (side === "top") return { left, top, width, height: height / 2 };
  if (side === "bottom") return { left, top: top + height / 2, width, height: height / 2 };
  return { left, top, width, height };
}

function edgeReach(size: number): number {
  return Math.min(Math.max(56, size * 0.3), size * 0.42);
}

function snapCoord(value: number, candidates: readonly number[], min: number, max: number): number {
  let best = value;
  let dist = SNAP_REACH;
  for (const at of candidates) {
    const clamped = Math.min(Math.max(min, at), max);
    const d = Math.abs(value - clamped);
    if (d < dist) {
      dist = d;
      best = clamped;
    }
  }
  return best;
}

function buildInitial(
  raw: Record<string, DockPanelState>,
  defaultActive: Partial<Record<DockZone, string>>,
  customLayout?: DockLayout,
) {
  const allIds = Object.keys(raw);
  const layout: DockLayout = customLayout
    ? {
        left: customLayout.left.map((c) => c.map((g) => [...g])),
        right: customLayout.right.map((c) => c.map((g) => [...g])),
        bottom: customLayout.bottom.map((c) => c.map((g) => [...g])),
      }
    : { left: [], right: [], bottom: [] };

  if (!customLayout) {
    for (const z of ZONES) {
      const inZone = allIds.filter((id) => raw[id].zone === z);
      if (inZone.length > 0) layout[z].push([inZone]);
    }
  }

  const open: Record<string, boolean> = {};
  const floats: Record<string, DockFloatBox> = {};
  const floating: string[] = [];
  const center: string[] = [];
  const front: string[] = [];

  for (const id of allIds) {
    const p = raw[id];
    open[id] = p.open;
    if (p.float) {
      floats[id] = { ...p.float };
      floating.push(id);
    } else if (p.center) {
      center.push(id);
    }
    front.push(id);
  }

  for (const z of ZONES) {
    const act = defaultActive[z];
    if (act && allIds.includes(act)) {
      const idx = front.indexOf(act);
      if (idx >= 0) front.splice(idx, 1);
      front.push(act);
    }
  }

  return { allIds, layout, open, floats, floating, center, front };
}

/**
 * Creates a reactive dock controller with full React `DockWorkspace` parity:
 * - Multi-cell stacking and secondary splits inside `left`, `right`, and `bottom` docks
 * - Center tab docking alongside the main stage
 * - Movable/resizable floating windows (8 grips, magnetic snap, background-only opacity, z-order)
 * - Optional layout persistence via `nsh` `Storage`
 */
export function createDock(
  defaults: () => Record<string, DockPanelState>,
  defaultActive: () => Partial<Record<DockZone, string>>,
  options?: CreateDockOptions,
) {
  const limits: Record<DockZone, [number, number]> = {
    left: options?.limits?.left ?? DEFAULT_LIMITS.left,
    right: options?.limits?.right ?? DEFAULT_LIMITS.right,
    bottom: options?.limits?.bottom ?? DEFAULT_LIMITS.bottom,
  };
  const baseSizes: Record<DockZone, number> = {
    left: options?.defaultSizes?.left ?? DEFAULT_SIZES.left,
    right: options?.defaultSizes?.right ?? DEFAULT_SIZES.right,
    bottom: options?.defaultSizes?.bottom ?? DEFAULT_SIZES.bottom,
  };

  const makeInit = () => buildInitial(defaults(), defaultActive(), options?.defaultLayout?.());
  const init = makeInit();

  const layout = signal<DockLayout>(init.layout);
  const front = signal<string[]>(init.front);
  const openMap = signal<Record<string, boolean>>(init.open);
  const floats = signal<Record<string, DockFloatBox>>(init.floats);
  const floating = signal<string[]>(init.floating);
  const center = signal<string[]>(init.center);
  const centerActive = signal<"main" | string>("main");
  const sizes = signal<Record<DockZone, number>>({ ...baseSizes });
  const cellSizes = signal<Record<string, number>>({});
  const splitSizes = signal<Record<string, number>>({});
  const focused = signal<string | null>(null);
  const menu = signal<string | null>(null);
  const dragging = signal<string | null>(null);
  const hoverTarget = signal<DockTargetLegacy | null>(null);
  const bounds = signal({ x: 0, y: 0, width: 0, height: 0 });
  const centerBounds = signal<Rect | null>(null);
  let topZ = Math.max(10, ...Object.values(init.floats).map((b) => b.z));

  const persist = () => {
    if (!options?.storageKey) return;
    const payload: PersistedDock = {
      layout: layout(),
      front: front(),
      open: openMap(),
      sizes: sizes(),
      cellSizes: cellSizes(),
      splitSizes: splitSizes(),
      floats: floats(),
      floating: floating(),
      center: center(),
      centerActive: centerActive(),
    };
    Storage.setItem(options.storageKey, JSON.stringify(payload)).catch(() => undefined);
  };

  if (options?.storageKey) {
    const key = options.storageKey;
    Storage.getItem(key).then(
      (raw) => {
        if (!raw) return;
        try {
          const saved = JSON.parse(raw) as Partial<PersistedDock> | null;
          if (!saved || typeof saved !== "object") return;
          const allIds = Object.keys(defaults());
          if (validLayout(saved.layout, allIds)) layout.set(saved.layout);
          if (Array.isArray(saved.front)) {
            const valid = saved.front.filter((id) => allIds.includes(id));
            if (valid.length > 0) front.set(valid);
          }
          if (saved.open && typeof saved.open === "object") {
            const next = { ...openMap() };
            for (const id of allIds) {
              if (typeof saved.open[id] === "boolean") next[id] = saved.open[id];
            }
            openMap.set(next);
          }
          if (saved.sizes && typeof saved.sizes === "object") {
            const next = { ...sizes() };
            for (const z of ZONES) {
              if (typeof saved.sizes[z] === "number") {
                next[z] = Math.round(Math.min(limits[z][1], Math.max(limits[z][0], saved.sizes[z])));
              }
            }
            sizes.set(next);
          }
          if (saved.cellSizes && typeof saved.cellSizes === "object") cellSizes.set(saved.cellSizes);
          if (saved.splitSizes && typeof saved.splitSizes === "object") splitSizes.set(saved.splitSizes);
          if (saved.floats && typeof saved.floats === "object") {
            const nextFloats: Record<string, DockFloatBox> = {};
            for (const id of allIds) {
              const b = saved.floats[id];
              if (b && typeof b.x === "number" && typeof b.y === "number" && typeof b.w === "number" && typeof b.h === "number") {
                nextFloats[id] = { x: b.x, y: b.y, w: b.w, h: b.h, opacity: OPACITIES.includes(b.opacity as DockOpacity) ? b.opacity : 100, z: typeof b.z === "number" ? b.z : ++topZ };
              }
            }
            floats.set(nextFloats);
            if (Array.isArray(saved.floating)) {
              floating.set(saved.floating.filter((id) => allIds.includes(id) && Boolean(nextFloats[id])));
            }
          }
          if (Array.isArray(saved.center)) {
            const fl = floating();
            const nextCenter = saved.center.filter((id) => allIds.includes(id) && !fl.includes(id));
            center.set(nextCenter);
            if (saved.centerActive && saved.centerActive !== "main" && nextCenter.includes(saved.centerActive)) {
              centerActive.set(saved.centerActive);
            }
          }
        } catch {
          return;
        }
      },
      () => undefined,
    );
  }

  const isFloating = (id: string) => floating().includes(id);
  const isCenter = (id: string) => center().includes(id) && !isFloating(id);
  const isOpen = (id: string) => Boolean(openMap()[id]);
  const placeOf = (id: string): DockZone => placeOfLayout(layout(), id);

  const panels = (): Record<string, SlotState> => {
    const l = layout();
    const o = openMap();
    const fl = floating();
    const ct = center();
    const out: Record<string, SlotState> = {};
    for (const id of Object.keys(o)) {
      const isFl = fl.includes(id);
      out[id] = {
        zone: placeOfLayout(l, id),
        open: Boolean(o[id]),
        floating: isFl,
        center: !isFl && ct.includes(id),
      };
    }
    return out;
  };

  const shown = (zone: DockZone): DockCell[] => {
    const o = openMap();
    const fl = floating();
    const ct = center();
    return layout()[zone]
      .map((cell) =>
        cell
          .map((group) => group.filter((id) => Boolean(o[id]) && !fl.includes(id) && !ct.includes(id)))
          .filter((group) => group.length > 0),
      )
      .filter((cell) => cell.length > 0);
  };

  const centerTabs = (): string[] => {
    const o = openMap();
    const fl = floating();
    return center().filter((id) => Boolean(o[id]) && !fl.includes(id));
  };

  const active = (): Partial<Record<DockZone, string>> => {
    const fr = front();
    const res: Partial<Record<DockZone, string>> = {};
    for (const z of ZONES) {
      const all = shown(z).flatMap((c) => c.flat());
      if (all.length > 0) res[z] = frontOf(fr, all);
    }
    return res;
  };

  const clampBox = (b: DockFloatBox): DockFloatBox => {
    const area = bounds();
    const W = area.width || windowSize().width;
    const H = area.height || windowSize().height - CHROME_HEIGHT;
    const maxW = Math.max(160, W - 8);
    const maxH = Math.max(140, H - 8);
    const w = Math.round(Math.min(maxW, Math.max(Math.min(FLOAT_MIN.w, maxW), b.w)));
    const h = Math.round(Math.min(maxH, Math.max(Math.min(FLOAT_MIN.h, maxH), b.h)));
    return {
      ...b,
      w,
      h,
      x: Math.round(Math.max(0, Math.min(b.x, Math.max(0, W - w)))),
      y: Math.round(Math.max(0, Math.min(b.y, Math.max(0, H - h)))),
    };
  };

  const snapFloatBox = (b: DockFloatBox): DockFloatBox => {
    const fit = clampBox(b);
    const area = bounds();
    const W = area.width || windowSize().width;
    const H = area.height || windowSize().height - CHROME_HEIGHT;
    const anchor = centerBounds();
    const xs = [0, W - fit.w];
    const ys = [0, H - fit.h];
    if (anchor) {
      const right = anchor.left + anchor.width;
      const bottom = anchor.top + anchor.height;
      xs.push(anchor.left, right - fit.w, right, anchor.left - fit.w);
      ys.push(anchor.top, bottom - fit.h, bottom, anchor.top - fit.h);
    }
    return {
      ...fit,
      x: Math.round(snapCoord(fit.x, xs, 0, Math.max(0, W - fit.w))),
      y: Math.round(snapCoord(fit.y, ys, 0, Math.max(0, H - fit.h))),
    };
  };

  const resizeFloatBox = (start: DockFloatBox, edge: FloatGripEdge, dx: number, dy: number): DockFloatBox => {
    const area = bounds();
    const W = area.width || windowSize().width;
    const H = area.height || windowSize().height - CHROME_HEIGHT;
    const minW = Math.min(FLOAT_MIN.w, W);
    const minH = Math.min(FLOAT_MIN.h, H);
    const anchor = centerBounds();
    const xs = anchor ? [0, W, anchor.left, anchor.left + anchor.width] : [0, W];
    const ys = anchor ? [0, H, anchor.top, anchor.top + anchor.height] : [0, H];
    let left = start.x;
    let right = start.x + start.w;
    let top = start.y;
    let bottom = start.y + start.h;
    if (edge.includes("w")) left = snapCoord(Math.min(Math.max(0, left + dx), right - minW), xs, 0, right - minW);
    if (edge.includes("e")) right = snapCoord(Math.max(Math.min(W, right + dx), left + minW), xs, left + minW, W);
    if (edge.includes("n")) top = snapCoord(Math.min(Math.max(0, top + dy), bottom - minH), ys, 0, bottom - minH);
    if (edge.includes("s")) bottom = snapCoord(Math.max(Math.min(H, bottom + dy), top + minH), ys, top + minH, H);
    return { ...start, x: Math.round(left), y: Math.round(top), w: Math.round(right - left), h: Math.round(bottom - top) };
  };

  const setBounds = (next: { x: number; y: number; width: number; height: number }) => {
    bounds.set(next);
    if (next.width <= 0 || next.height <= 0) return;
    const cur = floats();
    const ids = Object.keys(cur);
    if (!ids.length) return;
    let changed = false;
    const updated: Record<string, DockFloatBox> = {};
    for (const id of ids) {
      const prev = cur[id];
      const clamped = clampBox(prev);
      updated[id] = clamped;
      if (clamped.x !== prev.x || clamped.y !== prev.y || clamped.w !== prev.w || clamped.h !== prev.h) changed = true;
    }
    if (changed) floats.set(updated);
  };

  const setFloat = (id: string, patch: Partial<DockFloatBox>, snap = false, save = true) => {
    const cur = floats()[id];
    if (!cur) return;
    const raw = { ...cur, ...patch };
    const next = snap ? snapFloatBox(raw) : clampBox(raw);
    if (next.x === cur.x && next.y === cur.y && next.w === cur.w && next.h === cur.h && next.opacity === cur.opacity && next.z === cur.z) {
      if (save) persist();
      return;
    }
    floats.set({ ...floats(), [id]: next });
    if (save) persist();
  };

  const floatOf = (id: string): DockFloatBox => {
    const saved = floats()[id];
    if (saved) return saved;
    const area = bounds();
    const W = area.width || windowSize().width;
    const H = area.height || windowSize().height - CHROME_HEIGHT;
    const w = Math.min(FLOAT_START.w, Math.max(FLOAT_MIN.w, W - 48));
    const h = Math.min(FLOAT_START.h, Math.max(FLOAT_MIN.h, H - 48));
    const anchor = centerBounds();
    const x = anchor ? anchor.left + anchor.width - w - FLOAT_INSET : (W - w) / 2;
    const y = anchor ? anchor.top + FLOAT_INSET : (H - h) / 2;
    return clampBox({ x, y, w, h, opacity: 100, z: 1 });
  };

  const raise = (id: string) => {
    focused.set(id);
    if (!floating().includes(id)) return;
    const cur = floats()[id];
    if (cur && cur.z !== topZ) {
      floats.set({ ...floats(), [id]: { ...cur, z: ++topZ } });
    }
  };

  const bringFront = (id: string) => {
    front.set([...front().filter((x) => x !== id), id]);
  };

  const removeFromCenter = (id: string) => {
    if (!center().includes(id)) return;
    center.set(center().filter((x) => x !== id));
    if (centerActive() === id) centerActive.set("main");
  };

  const select = (id: string) => {
    batch(() => {
      focused.set(id);
      bringFront(id);
    });
    persist();
  };

  const selectCenter = (tab: "main" | string) => {
    batch(() => {
      focused.set(tab === "main" ? null : tab);
      centerActive.set(tab);
    });
    persist();
  };

  const open = (id: string, on = true) => {
    if (!(id in openMap())) return;
    batch(() => {
      openMap.set({ ...openMap(), [id]: on });
      if (on) {
        focused.set(id);
        bringFront(id);
        if (floating().includes(id)) raise(id);
        if (center().includes(id)) centerActive.set(id);
      } else {
        if (centerActive() === id) centerActive.set("main");
      }
    });
    persist();
  };

  const toggle = (id: string) => open(id, !isOpen(id));
  const reveal = (id: string) => open(id, true);
  const close = (id: string) => open(id, false);

  const move = (id: string, zone: DockZone) => {
    batch(() => {
      removeFromCenter(id);
      floating.set(floating().filter((x) => x !== id));
      const next = withoutPanel(layout(), id);
      next[zone] = [...next[zone], [[id]]];
      layout.set(next);
      const cs = { ...cellSizes() };
      delete cs[id];
      cellSizes.set(cs);
      const ss = { ...splitSizes() };
      delete ss[id];
      splitSizes.set(ss);
      openMap.set({ ...openMap(), [id]: true });
      focused.set(id);
      bringFront(id);
      menu.set(null);
    });
    persist();
  };

  const moveCenter = (id: string, index?: number) => {
    batch(() => {
      floating.set(floating().filter((x) => x !== id));
      const rest = center().filter((x) => x !== id);
      const at = index === undefined ? rest.length : Math.min(Math.max(0, index), rest.length);
      center.set([...rest.slice(0, at), id, ...rest.slice(at)]);
      centerActive.set(id);
      openMap.set({ ...openMap(), [id]: true });
      focused.set(id);
      menu.set(null);
    });
    persist();
  };

  const join = (id: string, hostId: string) => {
    if (id === hostId) return;
    batch(() => {
      removeFromCenter(id);
      floating.set(floating().filter((x) => x !== id));
      const next = withoutPanel(layout(), id);
      const at = locatePanel(next, hostId);
      if (!at) return;
      next[at.zone][at.cell][at.group] = [...next[at.zone][at.cell][at.group], id];
      layout.set(next);
      openMap.set({ ...openMap(), [id]: true });
      focused.set(id);
      bringFront(id);
      menu.set(null);
    });
    persist();
  };

  const insertTab = (id: string, hostId: string, index: number) => {
    batch(() => {
      removeFromCenter(id);
      floating.set(floating().filter((x) => x !== id));
      const next = withoutPanel(layout(), id);
      const at = locatePanel(next, hostId);
      if (!at) return;
      const group = next[at.zone][at.cell][at.group];
      const clamped = Math.min(Math.max(0, index), group.length);
      next[at.zone][at.cell][at.group] = [...group.slice(0, clamped), id, ...group.slice(clamped)];
      layout.set(next);
      openMap.set({ ...openMap(), [id]: true });
      focused.set(id);
      bringFront(id);
      menu.set(null);
    });
    persist();
  };

  const splitPanel = (id: string, hostId: string, side: SplitZone) => {
    if (side === "center") {
      join(id, hostId);
      return;
    }
    batch(() => {
      removeFromCenter(id);
      floating.set(floating().filter((x) => x !== id));
      const next = withoutPanel(layout(), id);
      const at = locatePanel(next, hostId);
      if (!at) return;
      const cells = next[at.zone];
      const cell = cells[at.cell];
      const after = side === "right" || side === "bottom";
      if (isMainAxis(at.zone, side)) {
        cells.splice(at.cell + (after ? 1 : 0), 0, [[id]]);
      } else {
        cell.splice(at.group + (after ? 1 : 0), 0, [id]);
      }
      layout.set(next);
      const cs = { ...cellSizes() };
      delete cs[id];
      cellSizes.set(cs);
      const ss = { ...splitSizes() };
      delete ss[id];
      splitSizes.set(ss);
      if (at.zone === "bottom" && (side === "top" || side === "bottom")) {
        resize("bottom", Math.max(sizes().bottom, 260), false);
      }
      openMap.set({ ...openMap(), [id]: true });
      focused.set(id);
      bringFront(id);
      menu.set(null);
    });
    persist();
  };

  const redock = (id: string) => {
    batch(() => {
      removeFromCenter(id);
      floating.set(floating().filter((x) => x !== id));
      openMap.set({ ...openMap(), [id]: true });
      focused.set(id);
      bringFront(id);
      menu.set(null);
    });
    persist();
  };

  const floatToBox = (id: string, box: DockFloatBox) => {
    batch(() => {
      removeFromCenter(id);
      const nextBox = clampBox({ ...box, z: ++topZ });
      floats.set({ ...floats(), [id]: nextBox });
      floating.set([...floating().filter((x) => x !== id), id]);
      openMap.set({ ...openMap(), [id]: true });
      focused.set(id);
      menu.set(null);
    });
    persist();
  };

  const floatAt = (id: string, at?: { x: number; y: number }) => {
    if (!(id in openMap())) return;
    const base = floatOf(id);
    const area = bounds();
    const W = area.width || windowSize().width;
    const H = area.height || windowSize().height - CHROME_HEIGHT;
    const w = Math.min(base.w, Math.max(FLOAT_MIN.w, W - 48));
    const h = Math.min(base.h, Math.max(FLOAT_MIN.h, H - 48));
    const box = snapFloatBox({
      x: at ? at.x - w / 2 : base.x,
      y: at ? at.y - FLOAT_INSET : base.y,
      w,
      h,
      opacity: base.opacity,
      z: ++topZ,
    });
    floatToBox(id, box);
  };

  const resize = (zone: DockZone, next: number, save = true) => {
    const [min, max] = limits[zone];
    const clamped = Math.round(Math.min(max, Math.max(min, next)));
    const cur = sizes();
    if (cur[zone] !== clamped) {
      sizes.set({ ...cur, [zone]: clamped });
    }
    if (save) persist();
  };

  const resizeCell = (panelKey: string, next: number, save = true) => {
    const clamped = Math.max(PANEL_MIN, Math.round(next));
    const cur = cellSizes();
    if (cur[panelKey] !== clamped) {
      cellSizes.set({ ...cur, [panelKey]: clamped });
    }
    if (save) persist();
  };

  const resizeSplit = (panelKey: string, next: number, save = true) => {
    const clamped = Math.max(PANEL_MIN, Math.round(next));
    const cur = splitSizes();
    if (cur[panelKey] !== clamped) {
      splitSizes.set({ ...cur, [panelKey]: clamped });
    }
    if (save) persist();
  };

  const occupied = (zone: DockZone) => shown(zone).length > 0;

  const extent = (zone: DockZone) => {
    const s = sizes();
    const win = windowSize();
    const area = bounds();
    if (zone === "bottom") {
      const availH = area.height > 0 ? area.height - 2 : win.height - CHROME_HEIGHT;
      return Math.max(limits.bottom[0], Math.min(s.bottom, Math.max(limits.bottom[0], availH - READING_MIN)));
    }
    const W = area.width > 0 ? area.width : win.width;
    const total = (occupied("left") ? s.left : 0) + (occupied("right") ? s.right : 0);
    const room = Math.max(0, W - CENTER_MIN - 4);
    return Math.floor(total > room ? (s[zone] * room) / total : s[zone]);
  };

  const centerWidth = () => {
    const W = bounds().width > 0 ? bounds().width : windowSize().width;
    const side = (z: DockZone) => (occupied(z) ? extent(z) + 1 : 0);
    return Math.max(0, W - side("left") - side("right"));
  };

  const widthOf = (id: string) => {
    if (isFloating(id)) return floatOf(id).w;
    if (isCenter(id)) return centerWidth();
    const z = placeOf(id);
    if (z === "bottom") {
      const cells = shown("bottom");
      const count = Math.max(1, cells.length);
      const W = bounds().width > 0 ? bounds().width : windowSize().width;
      return Math.floor(W / count);
    }
    return extent(z);
  };

  const joinsFor = (id: string, panelList: readonly DockPanel[]): { host: string; label: string }[] => {
    const labelOf = (p: string) => panelList.find((x) => x.id === p)?.label ?? p;
    const out: { host: string; label: string }[] = [];
    for (const z of ZONES) {
      for (const cell of shown(z)) {
        for (const group of cell) {
          if (group.length > 0 && !group.includes(id)) {
            out.push({ host: group[0], label: group.map(labelOf).join(" + ") });
          }
        }
      }
    }
    return out;
  };

  const targetAt = (x: number, y: number): DockTargetLegacy => {
    const b = bounds();
    if (!b.width || !b.height) return "float";
    if (x < b.width * 0.22) return "left";
    if (x > b.width * 0.78) return "right";
    if (y > b.height * 0.72) return "bottom";
    return "float";
  };

  const drop = (id: string, x: number, y: number) => {
    const t = targetAt(x, y);
    dragging.set(null);
    hoverTarget.set(null);
    if (t === "float") floatAt(id, { x, y });
    else move(id, t);
  };

  const reset = () => {
    if (options?.storageKey) Storage.removeItem(options.storageKey).catch(() => undefined);
    const next = makeInit();
    layout.set(next.layout);
    front.set(next.front);
    openMap.set(next.open);
    floats.set(next.floats);
    floating.set(next.floating);
    center.set(next.center);
    centerActive.set("main");
    sizes.set({ ...baseSizes });
    cellSizes.set({});
    splitSizes.set({});
    focused.set(null);
    menu.set(null);
    dragging.set(null);
    hoverTarget.set(null);
  };

  return {
    // Core reactive state
    layout,
    front,
    panels,
    floats,
    floating,
    center,
    centerActive,
    centerTabs,
    active,
    sizes,
    cellSizes,
    splitSizes,
    focused,
    menu,
    dragging,
    hoverTarget,
    bounds,
    centerBounds,
    limits,
    // Queries
    isOpen,
    isFloating,
    isCenter,
    placeOf,
    shown,
    occupied,
    extent,
    widthOf,
    centerWidth,
    floatOf,
    joinsFor,
    // Mutations
    setBounds,
    reset,
    open,
    toggle,
    reveal,
    close,
    select,
    selectCenter,
    move,
    moveCenter,
    join,
    insertTab,
    splitPanel,
    redock,
    floatAt,
    floatToBox,
    setFloat,
    snapFloatBox,
    resizeFloatBox,
    raise,
    targetAt,
    drop,
    resize,
    resizeCell,
    resizeSplit,
  };
}

export type DockController = ReturnType<typeof createDock>;

export interface DockWorkspaceProps {
  dock: DockController;
  panels: readonly DockPanel[];
  /** Label for the fixed primary tab shown when panels are moved into the center (default `"Main"`). */
  centerLabel?: string;
  statusLabel?: string;
  draft?: boolean;
  resetLabel?: string;
  zoneLabels?: Record<DockZone, string>;
  /** Optional i18n label overrides for panel menus, tooltips, and accessibility labels. */
  labels?: Partial<DockLabels>;
  children: JSX.Element;
}

const ZONE_ICONS: Record<DockZone, KisoIconName> = {
  left: "panel-left",
  right: "panel-right",
  bottom: "panel-bottom",
};

const GRIP_CURSORS: Record<FloatGripEdge, "ns-resize" | "ew-resize" | "nesw-resize" | "nwse-resize"> = {
  n: "ns-resize",
  s: "ns-resize",
  e: "ew-resize",
  w: "ew-resize",
  ne: "nesw-resize",
  sw: "nesw-resize",
  nw: "nwse-resize",
  se: "nwse-resize",
};

const GRIP_CLASSES: Record<FloatGripEdge, string> = {
  n: "left-2.5 right-2.5 top-0 h-1.5",
  s: "left-2.5 right-2.5 bottom-0 h-1.5",
  e: "top-2.5 bottom-2.5 right-0 w-1.5",
  w: "top-2.5 bottom-2.5 left-0 w-1.5",
  ne: "top-0 right-0 w-2.5 h-2.5",
  nw: "top-0 left-0 w-2.5 h-2.5",
  se: "bottom-0 right-0 w-2.5 h-2.5",
  sw: "bottom-0 left-0 w-2.5 h-2.5",
};

interface MeasuredPanel {
  zone: DockZone;
  tabs: string[];
  active: string;
  box: Rect;
  head: Rect | null;
  tabRects: { id: string; rect: Rect }[];
}

interface DragSessionState {
  panel: string;
  chip: boolean;
}

function sameRect(a: Rect, b: Rect): boolean {
  return a.left === b.left && a.top === b.top && a.width === b.width && a.height === b.height;
}

function sameDropTarget(a: DropTarget | null, b: DropTarget | null): boolean {
  if (a === b) return true;
  if (!a || !b || a.kind !== b.kind) return false;
  if (a.kind === "float" && b.kind === "float") return true;
  if (!sameRect(a.rect, b.rect)) return false;
  if (a.kind === "center" && b.kind === "center") return true;
  if (a.kind === "side" && b.kind === "side") return a.zone === b.zone;
  if (a.kind === "center-tab" && b.kind === "center-tab") return a.index === b.index;
  if (a.kind === "tab" && b.kind === "tab") return a.panel === b.panel && a.index === b.index;
  if (a.kind === "unit" && b.kind === "unit") return a.panel === b.panel && a.zone === b.zone;
  return false;
}

/**
 * Full React-parity dockable workspace styled exclusively with Kiso semantic tokens:
 * multi-cell splits in left/right/bottom docks, center tabs, contextual drag-and-drop
 * shade & tab insertion line, 8-grip snapping floating windows with surface-only opacity,
 * 1px hairline resizers, icon panel menus, and a Kiso ghost-button status bar.
 */
export function DockWorkspace(props: DockWorkspaceProps) {
  const dock = props.dock;
  const labels: DockLabels = {
    ...DEFAULT_LABELS,
    ...(props.zoneLabels ? { left: props.zoneLabels.left, right: props.zoneLabels.right, bottom: props.zoneLabels.bottom } : {}),
    ...(props.resetLabel ? { resetLayout: props.resetLabel } : {}),
    ...(props.labels ?? {}),
  };
  const centerLabel = props.centerLabel ?? "Main";

  let workspaceRef: ViewRef | null = null;
  let centerStageRef: ViewRef | null = null;
  let centerHeadRef: ViewRef | null = null;
  let centerMainTabRef: ViewRef | null = null;

  const panelFrameRefs = new Map<string, { zone: DockZone; tabs: string[]; active: string; node: ViewRef }>();
  const panelHeadRefs = new Map<string, ViewRef>();
  const tabRefs = new Map<string, ViewRef>();
  const cellRefs = new Map<string, ViewRef>();
  const groupRefs = new Map<string, ViewRef>();

  const workspacePage = { x: 0, y: 0 };
  let measuredPanels: MeasuredPanel[] = [];
  let measuredCenter: Rect | null = null;
  let measuredCenterHead: Rect | null = null;
  let measuredCenterMainTab: Rect | null = null;
  const measuredCenterTabs = new Map<string, Rect>();

  let activePan: ActivePan | null = null;
  let panAborted = false;
  let unbindEsc: (() => void) | null = null;

  // Dwell-to-dock state for floating window drags (matches React 400ms dwell / Ctrl instant)
  let dwellTimer: ReturnType<typeof setTimeout> | null = null;
  let dwellRegion: string | null = null;
  let dwellArmed = false;
  let dwellAt = { x: 0, y: 0 };
  let lastPointer = { x: 0, y: 0, shift: false, ctrl: false };
  let lastGeometryAt = 0;
  let latestTarget: DropTarget | null = null;
  let moveRaf: number | null = null;
  let pendingMove: (() => void) | null = null;
  const hasRaf = typeof globalThis.requestAnimationFrame === "function" && typeof globalThis.cancelAnimationFrame === "function";

  const cancelScheduledMove = () => {
    pendingMove = null;
    if (moveRaf !== null && hasRaf) {
      globalThis.cancelAnimationFrame(moveRaf);
      moveRaf = null;
    }
  };

  const flushScheduledMove = () => {
    const fn = pendingMove;
    cancelScheduledMove();
    fn?.();
  };

  const scheduleMove = (fn: () => void) => {
    if (!hasRaf) {
      fn();
      return;
    }
    pendingMove = fn;
    if (moveRaf === null) {
      moveRaf = globalThis.requestAnimationFrame(() => {
        moveRaf = null;
        const run = pendingMove;
        pendingMove = null;
        run?.();
      });
    }
  };

  const dragSession = signal<DragSessionState | null>(null);
  const dragTarget = signal<DropTarget | null>(null);
  const dragChipPos = signal<{ x: number; y: number }>({ x: 0, y: 0 });
  const floatPreviewRect = signal<Rect>({ left: 0, top: 0, width: 0, height: 0 });
  const activeResizer = signal<string | null>(null);

  const metaOf = (id: string) => props.panels.find((p) => p.id === id);

  const clearDwell = () => {
    if (dwellTimer !== null) {
      clearTimeout(dwellTimer);
      dwellTimer = null;
    }
  };

  const setActiveDropTarget = (target: DropTarget | null) => {
    latestTarget = target;
    if (target?.kind === "float") {
      const prevRect = floatPreviewRect();
      const r = target.rect;
      if (prevRect.left !== r.left || prevRect.top !== r.top || prevRect.width !== r.width || prevRect.height !== r.height) {
        floatPreviewRect.set(r);
      }
    }
    if (!sameDropTarget(dragTarget(), target)) {
      dragTarget.set(target);
    }
  };

  const clearPan = () => {
    const pan = activePan;
    activePan = null;
    cancelScheduledMove();
    clearDwell();
    dwellRegion = null;
    dwellArmed = false;
    latestTarget = null;
    lastGeometryAt = 0;
    unbindEsc?.();
    unbindEsc = null;
    batch(() => {
      if (dragSession() !== null) dragSession.set(null);
      if (dragTarget() !== null) dragTarget.set(null);
      if (activeResizer() !== null) activeResizer.set(null);
      if (dock.dragging() !== null) dock.dragging.set(null);
      if (dock.hoverTarget() !== null) dock.hoverTarget.set(null);
    });
    return pan;
  };

  const finishPan = () => {
    flushScheduledMove();
    const aborted = panAborted;
    panAborted = false;
    const prevTarget = latestTarget;
    const pan = clearPan();
    return { ok: !aborted, pan, target: prevTarget };
  };

  const cancelPan = () => {
    const pan = clearPan();
    if (!pan) return false;
    panAborted = true;
    if (pan.kind === "move") dock.setFloat(pan.id, pan.startBox);
    else if (pan.kind === "resize") dock.setFloat(pan.id, pan.startBox);
    else if (pan.kind === "sep") dock.resize(pan.zone, pan.start);
    else if (pan.kind === "cell-sep") dock.resizeCell(pan.key, pan.start);
    else if (pan.kind === "split-sep") dock.resizeSplit(pan.key, pan.start);
    return true;
  };

  const beginPan = (pan: ActivePan) => {
    unbindEsc?.();
    panAborted = false;
    activePan = pan;
    unbindEsc = keymap.bind({ escape: () => void cancelPan() }, { when: "always", overFocused: true });
  };

  const toLocalRect = (m: { pagePosition: { x: number; y: number }; bounds: { size: { width: number; height: number } } }): Rect => ({
    left: m.pagePosition.x - workspacePage.x,
    top: m.pagePosition.y - workspacePage.y,
    width: m.bounds.size.width,
    height: m.bounds.size.height,
  });

  const syncPage = async () => {
    const m = await workspaceRef?.measure();
    if (m) {
      workspacePage.x = m.pagePosition.x;
      workspacePage.y = m.pagePosition.y;
    }
    const cm = await centerStageRef?.measure();
    if (cm) {
      const r = toLocalRect(cm);
      measuredCenter = r;
      dock.centerBounds.set(r);
    }
  };

  const getStageRect = (): Rect | null => {
    if (measuredCenter && measuredCenter.width > 0 && measuredCenter.height > 0) return measuredCenter;
    const ws = dock.bounds();
    if (ws.width <= 0 || ws.height <= 0) return null;
    const leftW = dock.occupied("left") ? dock.extent("left") + 1 : 0;
    const rightW = dock.occupied("right") ? dock.extent("right") + 1 : 0;
    const bottomH = dock.occupied("bottom") ? dock.extent("bottom") + 1 : 0;
    return {
      left: leftW,
      top: 0,
      width: Math.max(0, ws.width - leftW - rightW),
      height: Math.max(0, ws.height - bottomH),
    };
  };

  const getFloatZoneRect = (stage: Rect, hasCenterTabs: boolean): Rect | null => {
    if (stage.width < FLOAT_ZONE_W + 40 || stage.height < 140) return null;
    return {
      left: Math.round(stage.left + (stage.width - FLOAT_ZONE_W) / 2),
      top: Math.round(stage.top + (hasCenterTabs ? 44 : 12)),
      width: FLOAT_ZONE_W,
      height: FLOAT_ZONE_H,
    };
  };

  const inRect = (r: Rect | null, x: number, y: number): boolean =>
    Boolean(r && x >= r.left && x <= r.left + r.width && y >= r.top && y <= r.top + r.height);

  const snapshotGeometry = async (force = false) => {
    const now = Date.now();
    if (!force && now - lastGeometryAt < 150 && measuredPanels.length > 0) return;
    lastGeometryAt = now;
    await syncPage();
    const panelsOut: MeasuredPanel[] = [];
    const entries = [...panelFrameRefs.entries()];
    await Promise.all(
      entries.map(async ([key, info]) => {
        const m = await info.node.measure();
        if (!m || m.bounds.size.width <= 0 || m.bounds.size.height <= 0) return;
        const box = toLocalRect(m);
        const hm = await panelHeadRefs.get(key)?.measure();
        const head = hm ? toLocalRect(hm) : null;
        const tabRects: { id: string; rect: Rect }[] = [];
        for (const tabId of info.tabs) {
          const tm = await tabRefs.get(tabId)?.measure();
          if (tm) tabRects.push({ id: tabId, rect: toLocalRect(tm) });
        }
        panelsOut.push({ zone: info.zone, tabs: info.tabs, active: info.active, box, head, tabRects });
      }),
    );
    measuredPanels = panelsOut;

    const ch = await centerHeadRef?.measure();
    measuredCenterHead = ch ? toLocalRect(ch) : null;
    const cmt = await centerMainTabRef?.measure();
    measuredCenterMainTab = cmt ? toLocalRect(cmt) : null;
    measuredCenterTabs.clear();
    for (const tabId of dock.centerTabs()) {
      const tm = await tabRefs.get(`center:${tabId}`)?.measure();
      if (tm) measuredCenterTabs.set(tabId, toLocalRect(tm));
    }

    if (activePan && (activePan.kind === "tab" || activePan.kind === "move") && activePan.live) {
      updateDragAt(
        activePan.id,
        lastPointer.x,
        lastPointer.y,
        lastPointer.shift,
        lastPointer.ctrl,
        activePan.kind === "move",
        activePan.kind === "move" ? { x: activePan.grabX, y: activePan.grabY } : null,
      );
    }
  };

  const findFloatTarget = (panelId: string, x: number, y: number, grab: { x: number; y: number } | null): Extract<DropTarget, { kind: "float" }> => {
    const base = dock.floatOf(panelId);
    const box = dock.snapFloatBox({
      ...base,
      x: x - (grab ? grab.x : base.w / 2),
      y: y - (grab ? grab.y : FLOAT_INSET),
    });
    return { kind: "float", box, rect: { left: box.x, top: box.y, width: box.w, height: box.h } };
  };

  const findDockTarget = (panelId: string, x: number, y: number, allowFloatZone = false): Exclude<DropTarget, { kind: "float" }> | null => {
    const ws = dock.bounds();
    const stage = getStageRect();
    const emptyBottom = !dock.occupied("bottom");

    // 1. Check empty outer dock edges first so full-width Bottom (and empty Left/Right) strips
    // always remain reachable even when dragging directly beneath an occupied side panel.
    if (ws.width > 0 && ws.height > 0) {
      if (emptyBottom && y >= ws.height - BOTTOM_REACH && x >= -16 && x <= ws.width + 16) {
        const h = Math.min(dock.sizes().bottom, ws.height * 0.45);
        return { kind: "side", zone: "bottom", rect: { left: 0, top: ws.height - h, width: ws.width, height: h } };
      }
      if (stage) {
        const inRow = y >= stage.top && y <= stage.top + stage.height;
        if (inRow && !dock.occupied("left") && x >= -16 && x < EDGE_REACH) {
          const w = Math.min(dock.sizes().left, ws.width * 0.35);
          return { kind: "side", zone: "left", rect: { left: 0, top: stage.top, width: w, height: stage.height } };
        }
        if (inRow && !dock.occupied("right") && x <= ws.width + 16 && ws.width - x < EDGE_REACH) {
          const w = Math.min(dock.sizes().right, ws.width * 0.42);
          return { kind: "side", zone: "right", rect: { left: ws.width - w, top: stage.top, width: w, height: stage.height } };
        }
      }
    }

    // 2. Check existing docked panels (header tab insertion or edge split / center join)
    for (const p of measuredPanels) {
      const { box, head, tabs, zone, active } = p;
      if (x < box.left || x > box.left + box.width || y < box.top || y > box.top + box.height) continue;
      const others = tabs.filter((t) => t !== panelId);
      if (others.length === 0) return null;
      const host = active === panelId ? others[0] : active;

      if (head && y <= head.top + head.height) {
        const blocks = others
          .map((t) => p.tabRects.find((r) => r.id === t)?.rect)
          .filter((r): r is Rect => Boolean(r));
        const index = blocks.filter((b) => x > b.left + b.width / 2).length;
        const at = index === 0 ? (blocks[0]?.left ?? head.left) : (blocks[index - 1]?.left ?? head.left) + (blocks[index - 1]?.width ?? 0);
        return { kind: "tab", panel: host, index, rect: { left: Math.round(at) - 1, top: head.top, width: 3, height: head.height } };
      }

      const bodyTop = head ? head.top + head.height : box.top;
      const effectiveBottom =
        emptyBottom && ws.height > 0 && box.top + box.height >= ws.height - BOTTOM_REACH
          ? Math.max(bodyTop + 1, ws.height - BOTTOM_REACH)
          : box.top + box.height;
      const bodyH = Math.max(1, effectiveBottom - bodyTop);
      const reachX = edgeReach(box.width);
      const reachY = edgeReach(bodyH);
      const allowSideSplit = zone === "bottom" || box.width >= 320;
      const edges: [SplitZone, number, number][] = [
        ...(allowSideSplit ? ([["left", x - box.left, reachX], ["right", box.left + box.width - x, reachX]] as [SplitZone, number, number][]) : []),
        ["top", y - bodyTop, reachY],
        ["bottom", Math.max(0, effectiveBottom - y), reachY],
      ];
      const near = edges.filter((e) => e[1] < e[2]).sort((a, b) => a[1] / a[2] - b[1] / b[2])[0];
      const splitSide: SplitZone = near ? near[0] : "center";
      if (splitSide === "center" && tabs.includes(panelId)) return null;
      return { kind: "unit", panel: host, zone: splitSide, rect: halfRect(box, splitSide) };
    }

    // 3. Check center stage & center tab bar
    if (!stage || ws.width <= 0 || ws.height <= 0) return null;
    const inStage = x >= stage.left && x <= stage.left + stage.width && y >= stage.top && y <= stage.top + stage.height;
    if (!inStage) return null;
    const cTabs = dock.centerTabs();
    if (cTabs.length > 0 && measuredCenterHead && y <= measuredCenterHead.top + measuredCenterHead.height) {
      const others = cTabs.filter((t) => t !== panelId);
      if (cTabs.includes(panelId) && others.length === 0) return null;
      const mainR = measuredCenterMainTab ?? measuredCenterHead;
      const blocks = others.map((t) => measuredCenterTabs.get(t)).filter((r): r is Rect => Boolean(r));
      const index = blocks.filter((b) => x > b.left + b.width / 2).length;
      const at = index === 0 ? mainR.left + mainR.width : (blocks[index - 1]?.left ?? mainR.left) + (blocks[index - 1]?.width ?? mainR.width);
      return { kind: "center-tab", index, rect: { left: Math.round(at) - 1, top: measuredCenterHead.top, width: 3, height: measuredCenterHead.height } };
    }
    if (allowFloatZone && inRect(getFloatZoneRect(stage, cTabs.length > 0), x, y)) return null;
    if (cTabs.includes(panelId)) return null;
    return { kind: "center", rect: stage };
  };

  const resolveTabDropTarget = (panelId: string, x: number, y: number, shift: boolean): DropTarget | null => {
    if (shift) return findFloatTarget(panelId, x, y, null);
    const stage = getStageRect();
    const floatZone = stage ? getFloatZoneRect(stage, dock.centerTabs().length > 0) : null;
    if (inRect(floatZone, x, y)) return findFloatTarget(panelId, x, y, null);
    const dockHit = findDockTarget(panelId, x, y, true);
    if (dockHit) return dockHit;
    const ws = dock.bounds();
    if (ws.width > 0 && ws.height > 0 && (x < 0 || y < 0 || x > ws.width || y > ws.height)) {
      return findFloatTarget(panelId, x, y, null);
    }
    return null;
  };

  const regionOf = (t: Exclude<DropTarget, { kind: "float" }> | null): string | null => {
    if (!t) return null;
    if (t.kind === "center" || t.kind === "center-tab") return "center";
    if (t.kind === "side") return t.zone;
    return dock.placeOf(t.panel);
  };

  const applyDropTarget = (panelId: string, target: DropTarget | null) => {
    if (!target) return;
    if (target.kind === "float") dock.floatToBox(panelId, target.box);
    else if (target.kind === "center") dock.moveCenter(panelId);
    else if (target.kind === "center-tab") dock.moveCenter(panelId, target.index);
    else if (target.kind === "side") dock.move(panelId, target.zone);
    else if (target.kind === "tab") dock.insertTab(panelId, target.panel, target.index);
    else dock.splitPanel(panelId, target.panel, target.zone);
  };

  const updateDragAt = (panelId: string, x: number, y: number, shift: boolean, ctrl: boolean, isFloatDrag: boolean, grab: { x: number; y: number } | null) => {
    lastPointer = { x, y, shift, ctrl };
    const curSession = dragSession();
    const wantChip = !isFloatDrag;
    if (!curSession || curSession.panel !== panelId || curSession.chip !== wantChip) {
      dragSession.set({ panel: panelId, chip: wantChip });
    }

    if (!isFloatDrag) {
      const ws = dock.bounds();
      const wsW = ws.width || 1280;
      const wsH = ws.height || 800;
      const chipX = Math.max(8, Math.min(Math.round(x - 56), Math.max(8, wsW - 148)));
      const chipY = y >= 46 ? Math.round(y - 38) : Math.min(Math.round(y + 18), Math.max(8, wsH - 34));
      const prevChip = dragChipPos();
      if (prevChip.x !== chipX || prevChip.y !== chipY) {
        dragChipPos.set({ x: chipX, y: chipY });
      }
      const target = resolveTabDropTarget(panelId, x, y, shift);
      setActiveDropTarget(target);
      const nextHover = target?.kind === "side" ? target.zone : target?.kind === "float" ? "float" : null;
      if (dock.hoverTarget() !== nextHover) dock.hoverTarget.set(nextHover);
      return;
    }

    const moved = findFloatTarget(panelId, x, y, grab);
    dock.setFloat(panelId, moved.box, false, false);
    const dockHit = findDockTarget(panelId, x, y, false);
    if (ctrl && dockHit) {
      clearDwell();
      dwellArmed = true;
      dwellRegion = regionOf(dockHit);
      setActiveDropTarget(dockHit);
      return;
    }
    if (!dockHit) {
      clearDwell();
      dwellRegion = null;
      dwellArmed = false;
      setActiveDropTarget(null);
      return;
    }
    const reg = regionOf(dockHit);
    const still = Math.hypot(x - dwellAt.x, y - dwellAt.y) <= DWELL_SLOP;
    if (reg !== dwellRegion || (!dwellArmed && !still)) {
      clearDwell();
      dwellRegion = reg;
      dwellArmed = false;
      dwellAt = { x, y };
      dwellTimer = setTimeout(() => {
        dwellTimer = null;
        dwellArmed = true;
        const latest = findDockTarget(panelId, lastPointer.x, lastPointer.y, false);
        setActiveDropTarget(latest);
      }, DWELL_MS);
    }
    setActiveDropTarget(dwellArmed ? dockHit : null);
  };

  cleanup(() => {
    clearPan();
  });

  const MenuItem = (p: { label: string; icon?: KisoIconName; disabled?: boolean; onPress: () => void }) => (
    <View
      role="menuitem"
      accessibilityLabel={p.label}
      accessibilityState={{ disabled: Boolean(p.disabled) }}
      class={`px-2 py-1.5 rounded-sm flex-row items-center gap-2 ${p.disabled ? "opacity-45" : "hover:bg-muted"}`}
      onPress={() => {
        if (!p.disabled) p.onPress();
      }}
    >
      {p.icon ? <Icon name={p.icon} size={14} tone={p.disabled ? "muted" : "foreground"} /> : null}
      <Text class="text-[13px] text-popover-foreground">{p.label}</Text>
    </View>
  );

  const PanelMenu = (p: { panel: DockPanel; grouped: boolean; inCenter?: boolean; floating?: boolean; anchor: ViewRef | null }) => {
    const close = () => dock.menu.set(null);
    const curZone = () => dock.placeOf(p.panel.id);
    const joins = () => dock.joinsFor(p.panel.id, props.panels);
    return (
      <Overlay anchor={p.anchor} placement="bottom" align="end" offset={4} margin={16} onPressOutside={close} onCancel={close}>
        <View role="menu" accessibilityLabel={labels.optionsPanelLabel(p.panel.label)} class="w-[216px] p-1 rounded-(--radius) border border-border bg-popover shadow-md">
          {p.floating ? (
            <View>
              <Text class="px-2 py-1 text-[11px] font-semibold tracking-wider text-muted-foreground">{labels.opacity.toUpperCase()}</Text>
              {OPACITIES.map((o) => {
                const cur = dock.floatOf(p.panel.id).opacity;
                return (
                  <MenuItem
                    label={o === cur ? `${o}% ${labels.currentSuffix}` : `${o}%`}
                    icon="blend"
                    disabled={o === cur}
                    onPress={() => {
                      dock.setFloat(p.panel.id, { opacity: o });
                      close();
                    }}
                  />
                );
              })}
              <View class="h-px my-1 bg-border" />
              <MenuItem label={labels.dockPanel} icon="undo-2" onPress={() => dock.redock(p.panel.id)} />
              <View class="h-px my-1 bg-border" />
            </View>
          ) : null}
          <Text class="px-2 py-1 text-[11px] font-semibold tracking-wider text-muted-foreground">{labels.moveTo.toUpperCase()}</Text>
          {ZONES.map((z) => {
            const here = !p.floating && !p.inCenter && z === curZone() && !p.grouped;
            return (
              <MenuItem
                label={here ? `${labels[z]} ${labels.currentSuffix}` : labels[z]}
                icon={ZONE_ICONS[z]}
                disabled={here}
                onPress={() => dock.move(p.panel.id, z)}
              />
            );
          })}
          <MenuItem
            label={p.inCenter ? `${labels.center} ${labels.currentSuffix}` : labels.center}
            icon="panel-top"
            disabled={Boolean(p.inCenter)}
            onPress={() => dock.moveCenter(p.panel.id)}
          />
          {!p.floating ? (
            <MenuItem label={labels.float} icon="picture-in-picture-2" onPress={() => dock.floatAt(p.panel.id)} />
          ) : null}
          {joins().length > 0 ? (
            <View>
              <View class="h-px my-1 bg-border" />
              <Text class="px-2 py-1 text-[11px] font-semibold tracking-wider text-muted-foreground">{labels.joinAsTab.toUpperCase()}</Text>
              {joins().map((j) => (
                <MenuItem label={j.label} icon="layers" onPress={() => dock.join(p.panel.id, j.host)} />
              ))}
            </View>
          ) : null}
          <View class="h-px my-1 bg-border" />
          <MenuItem
            label={labels.closePanel}
            icon="x"
            onPress={() => {
              dock.close(p.panel.id);
              close();
            }}
          />
        </View>
      </Overlay>
    );
  };

  // 1px hairline resizer matching React's `.pv2 .splitter` / `.pv2-row-resizer`
  const OuterResizer = (p: { zone: DockZone }) => {
    const vertical = p.zone !== "bottom";
    const sign = p.zone === "left" ? 1 : -1;
    const key = `outer:${p.zone}`;
    return (
      <View
        role="adjustable"
        accessibilityLabel={labels.resizePanelLabel(labels[p.zone])}
        focusable
        hitSlop={vertical ? { left: 6, right: 6 } : { top: 6, bottom: 6 }}
        style={{ cursor: vertical ? "col-resize" : "row-resize" }}
        class={`${vertical ? "w-px h-full" : "h-px w-full"} shrink-0 ${activeResizer() === key ? "bg-ring" : "bg-border hover:bg-ring focus:bg-ring"}`}
        onStartShouldSetResponder={() => true}
        onResponderTerminationRequest={() => false}
        onResponderGrant={(e: GestureResponderEvent) => {
          const start = dock.extent(p.zone);
          activeResizer.set(key);
          beginPan({ kind: "sep", zone: p.zone, start, ox: e.pageX, oy: e.pageY });
          return true;
        }}
        onResponderMove={(e: GestureResponderEvent) => {
          if (!activePan || activePan.kind !== "sep" || activePan.zone !== p.zone) return;
          const px = e.pageX;
          const py = e.pageY;
          scheduleMove(() => {
            if (!activePan || activePan.kind !== "sep" || activePan.zone !== p.zone) return;
            const delta = vertical ? px - activePan.ox : py - activePan.oy;
            dock.resize(p.zone, activePan.start + sign * delta, false);
          });
        }}
        onResponderRelease={(e: GestureResponderEvent) => {
          const { ok, pan } = finishPan();
          if (ok && pan?.kind === "sep") {
            const delta = vertical ? e.pageX - pan.ox : e.pageY - pan.oy;
            dock.resize(p.zone, pan.start + sign * delta, true);
          }
        }}
        onResponderTerminate={() => {
          cancelPan();
        }}
        onKeyDown={(e) => {
          const step = e.modifiers?.shift ? 64 : 16;
          const cur = dock.extent(p.zone);
          if (e.key === "Home") dock.resize(p.zone, dock.limits[p.zone][0]);
          else if (e.key === "End") dock.resize(p.zone, dock.limits[p.zone][1]);
          else if (e.key === "ArrowLeft" || e.key === "ArrowUp") dock.resize(p.zone, cur + (p.zone === "left" ? -step : step));
          else if (e.key === "ArrowRight" || e.key === "ArrowDown") dock.resize(p.zone, cur + (p.zone === "left" ? step : -step));
        }}
      />
    );
  };

  const InnerResizer = (p: {
    kind: "cell-sep" | "split-sep";
    targetKey: string;
    beforeRef: () => ViewRef | undefined;
    afterRef: () => ViewRef | undefined;
    axis: "x" | "y";
    side: "before" | "after";
    label: string;
  }) => {
    const vertical = p.axis === "x";
    const sign: 1 | -1 = p.side === "before" ? 1 : -1;
    const resKey = `${p.kind}:${p.targetKey}`;
    return (
      <View
        role="adjustable"
        accessibilityLabel={p.label}
        focusable
        hitSlop={vertical ? { left: 6, right: 6 } : { top: 6, bottom: 6 }}
        style={{ cursor: vertical ? "col-resize" : "row-resize" }}
        class={`${vertical ? "w-px h-full" : "h-px w-full"} shrink-0 ${activeResizer() === resKey ? "bg-ring" : "bg-border hover:bg-ring focus:bg-ring"}`}
        onStartShouldSetResponder={() => true}
        onResponderTerminationRequest={() => false}
        onResponderGrant={(e: GestureResponderEvent) => {
          activeResizer.set(resKey);
          const ox = e.pageX;
          const oy = e.pageY;
          beginPan({ kind: p.kind, key: p.targetKey, axis: p.axis, sign, start: 200, max: 600, ox, oy });
          void Promise.all([p.beforeRef()?.measure(), p.afterRef()?.measure()]).then(([bm, am]) => {
            const bLen = bm ? (vertical ? bm.bounds.size.width : bm.bounds.size.height) : 200;
            const aLen = am ? (vertical ? am.bounds.size.width : am.bounds.size.height) : 200;
            const startSize = Math.round(p.side === "before" ? bLen : aLen);
            const maxSize = Math.max(PANEL_MIN, Math.round(bLen + aLen - PANEL_MIN));
            if (activePan && (activePan.kind === "cell-sep" || activePan.kind === "split-sep") && activePan.key === p.targetKey) {
              activePan.start = startSize;
              activePan.max = maxSize;
            }
          });
          return true;
        }}
        onResponderMove={(e: GestureResponderEvent) => {
          if (!activePan || activePan.kind !== p.kind || activePan.key !== p.targetKey) return;
          const px = e.pageX;
          const py = e.pageY;
          scheduleMove(() => {
            if (!activePan || activePan.kind !== p.kind || activePan.key !== p.targetKey) return;
            const delta = vertical ? px - activePan.ox : py - activePan.oy;
            const next = Math.min(activePan.max, Math.max(PANEL_MIN, activePan.start + sign * delta));
            if (p.kind === "cell-sep") dock.resizeCell(p.targetKey, next, false);
            else dock.resizeSplit(p.targetKey, next, false);
          });
        }}
        onResponderRelease={(e: GestureResponderEvent) => {
          const { ok, pan } = finishPan();
          if (!ok || !pan || pan.kind !== p.kind) return;
          const delta = vertical ? e.pageX - pan.ox : e.pageY - pan.oy;
          const next = Math.min(pan.max, Math.max(PANEL_MIN, pan.start + sign * delta));
          if (p.kind === "cell-sep") dock.resizeCell(p.targetKey, next, true);
          else dock.resizeSplit(p.targetKey, next, true);
        }}
        onResponderTerminate={() => {
          cancelPan();
        }}
        onKeyDown={(e) => {
          const step = e.modifiers?.shift ? 48 : 16;
          const cur = (p.kind === "cell-sep" ? dock.cellSizes()[p.targetKey] : dock.splitSizes()[p.targetKey]) ?? 240;
          const set = (v: number) => (p.kind === "cell-sep" ? dock.resizeCell(p.targetKey, v) : dock.resizeSplit(p.targetKey, v));
          if (e.key === "ArrowLeft" || e.key === "ArrowUp") set(cur - sign * step);
          else if (e.key === "ArrowRight" || e.key === "ArrowDown") set(cur + sign * step);
        }}
      />
    );
  };

  const TabItem = (p: {
    panel: DockPanel;
    active: boolean;
    focused: boolean;
    compact?: boolean;
    inCenter?: boolean;
    onSelect: () => void;
    onClose: () => void;
  }) => {
    const refKey = p.inCenter ? `center:${p.panel.id}` : p.panel.id;
    let tapOrigin: { x: number; y: number } | null = null;
    cleanup(() => {
      tabRefs.delete(refKey);
    });
    return (
      <View
        ref={(n) => tabRefs.set(refKey, n)}
        role="tab"
        accessibilityLabel={p.panel.label}
        accessibilityState={{ selected: p.active }}
        class={`shrink min-w-0 flex-row items-center ${p.compact ? "pl-2 pr-0.5 gap-0.5" : "pl-3 pr-1 gap-1"} border-b ${
          p.active
            ? "border-primary bg-accent-surface"
            : "border-transparent hover:bg-muted/60"
        }`}
        style={{ cursor: "grab" }}
        onPress={p.onSelect}
        onTouchStart={() => {
          void snapshotGeometry();
        }}
        onMoveShouldSetResponder={(_e, g) => Math.hypot(g.dx, g.dy) >= 10}
        onResponderTerminationRequest={() => false}
        onResponderGrant={(e: GestureResponderEvent) => {
          tapOrigin = null;
          void snapshotGeometry();
          const shift = Boolean(e.modifiers?.shift);
          const ctrl = Boolean(e.modifiers?.control);
          dock.dragging.set(p.panel.id);
          beginPan({ kind: "tab", id: p.panel.id, ox: e.pageX, oy: e.pageY, live: true, shift });
          updateDragAt(p.panel.id, e.pageX - workspacePage.x, e.pageY - workspacePage.y, shift, ctrl, false, null);
          return true;
        }}
        onResponderMove={(e: GestureResponderEvent) => {
          if (!activePan || activePan.kind !== "tab" || activePan.id !== p.panel.id) return;
          const lx = e.pageX - workspacePage.x;
          const ly = e.pageY - workspacePage.y;
          const shift = Boolean(e.modifiers?.shift);
          const ctrl = Boolean(e.modifiers?.control);
          scheduleMove(() => {
            if (!activePan || activePan.kind !== "tab" || activePan.id !== p.panel.id) return;
            updateDragAt(p.panel.id, lx, ly, shift, ctrl, false, null);
          });
        }}
        onResponderRelease={(e: GestureResponderEvent) => {
          const { ok, target: prevTarget } = finishPan();
          if (!ok) return;
          const lx = e.pageX - workspacePage.x;
          const ly = e.pageY - workspacePage.y;
          const target = prevTarget ?? resolveTabDropTarget(p.panel.id, lx, ly, Boolean(e.modifiers?.shift));
          applyDropTarget(p.panel.id, target);
        }}
        onResponderTerminate={() => {
          tapOrigin = null;
          cancelPan();
        }}
      >
        <View
          class="shrink min-w-0 h-full justify-center"
          onTouchStart={(e: GestureResponderEvent) => {
            tapOrigin = { x: e.pageX, y: e.pageY };
          }}
          onTouchEnd={(e: GestureResponderEvent) => {
            const origin = tapOrigin;
            tapOrigin = null;
            if (origin && !activePan && Math.hypot(e.pageX - origin.x, e.pageY - origin.y) < 10) {
              p.onSelect();
            }
          }}
          onTouchCancel={() => {
            tapOrigin = null;
          }}
        >
          <Text
            class={`shrink min-w-0 truncate text-[11px] font-bold tracking-wider ${
              p.active ? (p.focused ? "text-primary" : "text-foreground") : "text-muted-foreground"
            }`}
          >
            {p.panel.label.toUpperCase()}
          </Text>
        </View>
        <IconButton
          accessibilityLabel={labels.closePanelLabel(p.panel.label)}
          icon="x"
          variant="ghost"
          size="xs"
          class="w-5 h-5 opacity-65 hover:opacity-100"
          onPress={p.onClose}
        />
      </View>
    );
  };

  const DockPanelFrame = (p: {
    zone: DockZone;
    tabs: string[];
    filler: boolean;
    fixedSize?: number;
    fixedAxis?: "x" | "y";
    refKey: string;
    onRef?: (node: ViewRef) => void;
  }) => {
    let menuAnchor: ViewRef | null = null;
    const frameKey = `${p.zone}:${p.refKey}`;
    const activeId = () => frontOf(dock.front(), p.tabs);
    const activePanel = () => metaOf(activeId());
    const isFocused = () => {
      const f = dock.focused();
      return f !== null && p.tabs.includes(f);
    };
    const menuId = () => `dock:${activeId()}`;

    cleanup(() => {
      panelFrameRefs.delete(frameKey);
      panelHeadRefs.delete(frameKey);
    });

    const sizeStyle = () => {
      if (p.filler || p.fixedSize === undefined) return { flexGrow: 1, flexShrink: 1, flexBasis: 0 };
      return p.fixedAxis === "x"
        ? { width: p.fixedSize, flexShrink: 1 }
        : { height: p.fixedSize, flexShrink: 1 };
    };

    return (
      <View
        ref={(n) => {
          panelFrameRefs.set(frameKey, { zone: p.zone, tabs: p.tabs, active: activeId(), node: n });
          p.onRef?.(n);
        }}
        accessibilityLabel={activePanel()?.label ?? activeId()}
        class="min-h-0 min-w-0 overflow-hidden bg-surface"
        style={sizeStyle()}
        onTouchStart={() => dock.focused.set(activeId())}
      >
        <View
          ref={(n) => panelHeadRefs.set(frameKey, n)}
          role="tablist"
          class="h-8 flex-row items-stretch justify-between border-b border-border bg-surface shrink-0"
        >
          <View class="flex-1 min-w-0 flex-row items-stretch overflow-hidden">
            {p.tabs.map((tabId) => {
              const def = metaOf(tabId);
              if (!def) return null;
              return (
                <TabItem
                  panel={def}
                  active={tabId === activeId()}
                  focused={isFocused()}
                  compact={p.tabs.length >= 3}
                  onSelect={() => dock.select(tabId)}
                  onClose={() => dock.close(tabId)}
                />
              );
            })}
          </View>
          <View ref={(n) => (menuAnchor = n)} class="shrink-0 justify-center px-1">
            {() => {
              const cur = activePanel();
              if (!cur) return null;
              return (
                <IconButton
                  accessibilityLabel={labels.optionsPanelLabel(cur.label)}
                  icon="ellipsis-vertical"
                  variant="ghost"
                  size="xs"
                  selected={dock.menu() === menuId()}
                  onPress={() => dock.menu.set(dock.menu() === menuId() ? null : menuId())}
                />
              );
            }}
          </View>
        </View>
        <View class="flex-1 min-h-0 min-w-0">
          {p.tabs.map((tabId) => {
            const def = metaOf(tabId);
            if (!def) return null;
            const mounted = signal(untracked(activeId) === tabId);
            effect(() => {
              if (activeId() === tabId && !untracked(mounted)) mounted.set(true);
            });
            return (
              <View
                class="flex-1 min-h-0 min-w-0"
                style={{ display: activeId() === tabId ? "flex" : "none" }}
              >
                {() => (mounted() ? def.render(p.zone, { placement: p.zone, close: () => dock.close(def.id) }) : null)}
              </View>
            );
          })}
        </View>
        {() => {
          const cur = activePanel();
          return cur && dock.menu() === menuId() ? (
            <PanelMenu panel={cur} grouped={p.tabs.length > 1} anchor={menuAnchor} />
          ) : null;
        }}
      </View>
    );
  };

  const DockZoneView = (p: { zone: DockZone }) => {
    const isBottom = p.zone === "bottom";
    const mainAxis: "x" | "y" = isBottom ? "x" : "y";
    const crossAxis: "x" | "y" = isBottom ? "y" : "x";
    return (
      <View
        accessibilityLabel={`${labels[p.zone]} dock`}
        class={`min-h-0 min-w-0 overflow-hidden bg-surface ${isBottom ? "flex-row" : "flex-col"}`}
        style={isBottom ? { height: dock.extent(p.zone) } : { width: dock.extent(p.zone) }}
      >
        {() => {
          const cells = dock.shown(p.zone);
          if (cells.length === 0) return null;
          const fillerAt = cells.length - 1;
          return cells.map((cell, ci) => {
            const cellKey = cell[0][0];
            const isFiller = ci === fillerAt;
            const cSize = isFiller ? undefined : dock.cellSizes()[cellKey];
            const nextCellKey = cells[ci + 1]?.[0]?.[0];
            const resizerSide: "before" | "after" = fillerAt <= ci ? "after" : "before";
            const resizerTarget = resizerSide === "before" ? cellKey : (nextCellKey ?? cellKey);
            const cellStyle = isFiller || cSize === undefined
              ? { flexGrow: 1, flexShrink: 1, flexBasis: 0 }
              : isBottom
                ? { width: cSize, flexShrink: 1 }
                : { height: cSize, flexShrink: 1 };

            return (
              <View class={`min-h-0 min-w-0 ${isBottom ? "flex-row" : "flex-col"}`} style={cellStyle}>
                {cell.length === 1 ? (
                  <DockPanelFrame
                    zone={p.zone}
                    tabs={cell[0]}
                    filler
                    refKey={cell[0].join(",")}
                    onRef={(n) => cellRefs.set(cellKey, n)}
                  />
                ) : (
                  <View
                    ref={(n) => cellRefs.set(cellKey, n)}
                    class={`flex-1 min-h-0 min-w-0 ${isBottom ? "flex-col" : "flex-row"}`}
                  >
                    {cell.map((group, gi) => {
                      const gKey = group[0];
                      const prevGKey = cell[gi - 1]?.[0];
                      const gSize = gi > 0 ? dock.splitSizes()[gKey] : undefined;
                      return (
                        <View
                          class={`min-h-0 min-w-0 ${isBottom ? "flex-col" : "flex-row"}`}
                          style={gSize !== undefined ? (isBottom ? { height: gSize, flexShrink: 1 } : { width: gSize, flexShrink: 1 }) : { flexGrow: 1, flexShrink: 1, flexBasis: 0 }}
                        >
                          {gi > 0 && prevGKey ? (
                            <InnerResizer
                              kind="split-sep"
                              targetKey={gKey}
                              beforeRef={() => groupRefs.get(prevGKey)}
                              afterRef={() => groupRefs.get(gKey)}
                              axis={crossAxis}
                              side="after"
                              label={labels.resizePanelLabel(metaOf(gKey)?.label ?? gKey)}
                            />
                          ) : null}
                          <DockPanelFrame
                            zone={p.zone}
                            tabs={group}
                            filler
                            refKey={group.join(",")}
                            onRef={(n) => groupRefs.set(gKey, n)}
                          />
                        </View>
                      );
                    })}
                  </View>
                )}
                {ci < cells.length - 1 && nextCellKey ? (
                  <InnerResizer
                    kind="cell-sep"
                    targetKey={resizerTarget}
                    beforeRef={() => cellRefs.get(cellKey)}
                    afterRef={() => cellRefs.get(nextCellKey)}
                    axis={mainAxis}
                    side={resizerSide}
                    label={labels.resizePanelLabel(metaOf(resizerTarget)?.label ?? resizerTarget)}
                  />
                ) : null}
              </View>
            );
          });
        }}
      </View>
    );
  };

  const CenterStage = () => {
    let menuAnchor: ViewRef | null = null;
    const activeCenterTab = () => {
      const tabs = dock.centerTabs();
      if (tabs.length === 0) return "main" as const;
      const cur = dock.centerActive();
      return tabs.includes(cur) ? cur : ("main" as const);
    };
    return (
      <View
        ref={(n) => (centerStageRef = n)}
        class="flex-1 min-h-0 min-w-0 bg-surface"
        onLayout={() => void syncPage()}
      >
        {() => {
          const tabs = dock.centerTabs();
          if (tabs.length === 0) return null;
          const activeTab = activeCenterTab();
          const activeDef = activeTab !== "main" ? metaOf(activeTab) : undefined;
          const menuId = activeDef ? `center:${activeDef.id}` : null;
          let mainTapOrigin: { x: number; y: number } | null = null;
          return (
            <View>
              <View
                ref={(n) => (centerHeadRef = n)}
                role="tablist"
                class="h-8 flex-row items-stretch justify-between border-b border-border bg-surface shrink-0"
              >
                <View class="flex-1 min-w-0 flex-row items-stretch overflow-hidden">
                  <View
                    ref={(n) => (centerMainTabRef = n)}
                    role="tab"
                    accessibilityLabel={centerLabel}
                    accessibilityState={{ selected: activeTab === "main" }}
                    style={{ cursor: "pointer" }}
                    class={`shrink min-w-0 px-3 flex-row items-center border-b ${
                      activeTab === "main" ? "border-primary bg-accent-surface" : "border-transparent hover:bg-muted/60"
                    }`}
                    onPress={() => dock.selectCenter("main")}
                    onTouchStart={(e: GestureResponderEvent) => {
                      mainTapOrigin = { x: e.pageX, y: e.pageY };
                    }}
                    onTouchEnd={(e: GestureResponderEvent) => {
                      const origin = mainTapOrigin;
                      mainTapOrigin = null;
                      if (origin && Math.hypot(e.pageX - origin.x, e.pageY - origin.y) < 10) {
                        dock.selectCenter("main");
                      }
                    }}
                    onTouchCancel={() => {
                      mainTapOrigin = null;
                    }}
                  >
                    <Text class={`text-[11px] font-bold tracking-wider truncate ${activeTab === "main" ? "text-foreground" : "text-muted-foreground"}`}>
                      {centerLabel.toUpperCase()}
                    </Text>
                  </View>
                  {tabs.map((tabId) => {
                    const def = metaOf(tabId);
                    if (!def) return null;
                    return (
                      <TabItem
                        panel={def}
                        active={tabId === activeTab}
                        focused={dock.focused() === tabId}
                        inCenter
                        onSelect={() => dock.selectCenter(tabId)}
                        onClose={() => dock.close(tabId)}
                      />
                    );
                  })}
                </View>
                {activeDef && menuId ? (
                  <View ref={(n) => (menuAnchor = n)} class="shrink-0 justify-center px-1">
                    <IconButton
                      accessibilityLabel={labels.optionsPanelLabel(activeDef.label)}
                      icon="ellipsis-vertical"
                      variant="ghost"
                      size="xs"
                      selected={dock.menu() === menuId}
                      onPress={() => dock.menu.set(dock.menu() === menuId ? null : menuId)}
                    />
                  </View>
                ) : null}
              </View>
              {activeDef && menuId && dock.menu() === menuId ? (
                <PanelMenu panel={activeDef} grouped={false} inCenter anchor={menuAnchor} />
              ) : null}
            </View>
          );
        }}
        <View
          class="flex-1 min-h-0 min-w-0"
          style={{ display: activeCenterTab() === "main" ? "flex" : "none" }}
        >
          {props.children}
        </View>
        {() =>
          dock.centerTabs().map((tabId) => {
            const def = metaOf(tabId);
            if (!def) return null;
            const mounted = signal(untracked(activeCenterTab) === tabId);
            effect(() => {
              if (activeCenterTab() === tabId && !untracked(mounted)) mounted.set(true);
            });
            return (
              <View
                class="flex-1 min-h-0 min-w-0"
                style={{ display: activeCenterTab() === tabId ? "flex" : "none" }}
              >
                {() => (mounted() ? def.render("right", { placement: "center", close: () => dock.close(def.id) }) : null)}
              </View>
            );
          })
        }
      </View>
    );
  };

  const FloatingWindow = (p: { panel: DockPanel }) => {
    let anchor: ViewRef | null = null;
    const box = () => dock.floatOf(p.panel.id);
    const menuId = `float:${p.panel.id}`;
    const isFocused = () => dock.focused() === p.panel.id;

    const surfaceBg = () => {
      const op = box().opacity;
      if (op <= 70) return "bg-surface/70";
      if (op <= 85) return "bg-surface/85";
      return "bg-surface";
    };

    const onFloatKey = (e: { key: string; modifiers?: { shift?: boolean } }) => {
      const id = p.panel.id;
      if (e.key === "Escape") {
        if (cancelPan()) return;
        if (dock.menu() !== null) {
          dock.menu.set(null);
          return;
        }
        dock.close(id);
        return;
      }
      const step = 16;
      const cur = dock.floatOf(id);
      const shift = Boolean(e.modifiers?.shift);
      if (e.key === "ArrowLeft") {
        dock.raise(id);
        dock.setFloat(id, shift ? { w: cur.w - step } : { x: cur.x - step }, true);
      } else if (e.key === "ArrowRight") {
        dock.raise(id);
        dock.setFloat(id, shift ? { w: cur.w + step } : { x: cur.x + step }, true);
      } else if (e.key === "ArrowUp") {
        dock.raise(id);
        dock.setFloat(id, shift ? { h: cur.h - step } : { y: cur.y - step }, true);
      } else if (e.key === "ArrowDown") {
        dock.raise(id);
        dock.setFloat(id, shift ? { h: cur.h + step } : { y: cur.y + step }, true);
      }
    };

    return (
      <View
        accessibilityLabel={labels.floatingLabel(p.panel.label)}
        class={`absolute rounded-(--radius-surface) border border-border-strong shadow-lg overflow-hidden ${surfaceBg()}`}
        style={{
          left: 0,
          top: 0,
          width: box().w,
          height: box().h,
          zIndex: 20 + box().z,
          transform: [{ translateX: box().x }, { translateY: box().y }],
        }}
        onTouchStart={() => dock.raise(p.panel.id)}
      >
        <View
          accessibilityLabel={labels.movePanelLabel(p.panel.label)}
          focusable
          class="h-8 flex-row items-stretch justify-between border-b border-border bg-surface/95 shrink-0 focus:bg-accent-surface"
          style={{ cursor: "grab" }}
          onKeyDown={onFloatKey}
          onTouchStart={() => {
            void snapshotGeometry();
            dock.raise(p.panel.id);
          }}
          onMoveShouldSetResponder={(_e, g) => Math.hypot(g.dx, g.dy) >= 6}
          onResponderTerminationRequest={() => false}
          onResponderGrant={(e: GestureResponderEvent) => {
            void snapshotGeometry();
            dock.raise(p.panel.id);
            const cur = dock.floatOf(p.panel.id);
            const grabX = e.pageX - workspacePage.x - cur.x;
            const grabY = e.pageY - workspacePage.y - cur.y;
            dock.dragging.set(p.panel.id);
            beginPan({ kind: "move", id: p.panel.id, startBox: { ...cur }, grabX, grabY, ox: e.pageX, oy: e.pageY, live: true });
            updateDragAt(p.panel.id, e.pageX - workspacePage.x, e.pageY - workspacePage.y, Boolean(e.modifiers?.shift), Boolean(e.modifiers?.control), true, { x: grabX, y: grabY });
            return true;
          }}
          onResponderMove={(e: GestureResponderEvent) => {
            if (!activePan || activePan.kind !== "move" || activePan.id !== p.panel.id) return;
            const lx = e.pageX - workspacePage.x;
            const ly = e.pageY - workspacePage.y;
            const shift = Boolean(e.modifiers?.shift);
            const ctrl = Boolean(e.modifiers?.control);
            scheduleMove(() => {
              if (!activePan || activePan.kind !== "move" || activePan.id !== p.panel.id) return;
              updateDragAt(p.panel.id, lx, ly, shift, ctrl, true, { x: activePan.grabX, y: activePan.grabY });
            });
          }}
          onResponderRelease={(e: GestureResponderEvent) => {
            const { ok, pan, target: prevTarget } = finishPan();
            if (!ok) return;
            if (prevTarget && prevTarget.kind !== "float") {
              applyDropTarget(p.panel.id, prevTarget);
            } else if (pan?.kind === "move") {
              dock.setFloat(p.panel.id, { x: pan.startBox.x + (e.pageX - pan.ox), y: pan.startBox.y + (e.pageY - pan.oy) }, true, true);
            }
          }}
          onResponderTerminate={() => {
            cancelPan();
          }}
        >
          <View role="tab" accessibilityLabel={p.panel.label} accessibilityState={{ selected: true }} class="flex-row items-center gap-1 pl-3 pr-1 border-b border-primary bg-accent-surface">
            <Text class={`text-[11px] font-bold tracking-wider ${isFocused() ? "text-primary" : "text-foreground"}`}>
              {p.panel.label.toUpperCase()}
            </Text>
            <IconButton
              accessibilityLabel={labels.closePanelLabel(p.panel.label)}
              icon="x"
              variant="ghost"
              size="xs"
              class="w-5 h-5 opacity-65 hover:opacity-100"
              onPress={() => dock.close(p.panel.id)}
            />
          </View>
          <View class="flex-1" />
          <View ref={(n) => (anchor = n)} class="shrink-0 justify-center px-1">
            <IconButton
              accessibilityLabel={labels.optionsPanelLabel(p.panel.label)}
              icon="ellipsis-vertical"
              variant="ghost"
              size="xs"
              selected={dock.menu() === menuId}
              onPress={() => dock.menu.set(dock.menu() === menuId ? null : menuId)}
            />
          </View>
        </View>
        <View class="flex-1 min-h-0 min-w-0">
          {p.panel.render("right", { placement: "float", close: () => dock.close(p.panel.id) })}
        </View>
        {GRIPS.map((edge) => (
          <View
            role={edge === "se" ? "adjustable" : undefined}
            accessibilityLabel={edge === "se" ? labels.resizePanelLabel(p.panel.label) : undefined}
            focusable={edge === "se"}
            class={`absolute ${GRIP_CLASSES[edge]}`}
            style={{ cursor: GRIP_CURSORS[edge], zIndex: 2 }}
            onKeyDown={edge === "se" ? onFloatKey : undefined}
            onStartShouldSetResponder={() => true}
            onResponderTerminationRequest={() => false}
            onResponderGrant={(e: GestureResponderEvent) => {
              void syncPage();
              dock.raise(p.panel.id);
              const cur = dock.floatOf(p.panel.id);
              beginPan({ kind: "resize", id: p.panel.id, edge, startBox: { ...cur }, ox: e.pageX, oy: e.pageY });
              return true;
            }}
            onResponderMove={(e: GestureResponderEvent) => {
              if (!activePan || activePan.kind !== "resize" || activePan.id !== p.panel.id) return;
              const px = e.pageX;
              const py = e.pageY;
              scheduleMove(() => {
                if (!activePan || activePan.kind !== "resize" || activePan.id !== p.panel.id) return;
                dock.setFloat(p.panel.id, dock.resizeFloatBox(activePan.startBox, activePan.edge, px - activePan.ox, py - activePan.oy), false, false);
              });
            }}
            onResponderRelease={(e: GestureResponderEvent) => {
              const { ok, pan } = finishPan();
              if (ok && pan?.kind === "resize") {
                dock.setFloat(p.panel.id, dock.resizeFloatBox(pan.startBox, pan.edge, e.pageX - pan.ox, e.pageY - pan.oy), false, true);
              }
            }}
            onResponderTerminate={() => {
              cancelPan();
            }}
          />
        ))}
        {() => (dock.menu() === menuId ? <PanelMenu panel={p.panel} grouped={false} floating anchor={anchor} /> : null)}
      </View>
    );
  };

  const targetBadge = (t: DropTarget): { icon: KisoIconName; text: string } | null => {
    if (t.kind === "side") return { icon: ZONE_ICONS[t.zone], text: labels[t.zone] };
    if (t.kind === "center") return { icon: "panel-top", text: labels.center };
    if (t.kind === "float") return { icon: "picture-in-picture-2", text: labels.float };
    if (t.kind === "unit") {
      if (t.zone === "center") return { icon: "layers", text: labels.joinAsTab };
      if (t.zone === "top") return { icon: "panel-top", text: labels.splitTop };
      if (t.zone === "bottom") return { icon: "panel-bottom", text: labels.splitBottom };
      if (t.zone === "left") return { icon: "panel-left", text: labels.splitLeft };
      return { icon: "panel-right", text: labels.splitRight };
    }
    return null;
  };

  return (
    <View
      accessibilityLabel="DockWorkspace"
      class="flex-1 min-h-0 min-w-0"
    >
      <View
        ref={(n) => (workspaceRef = n)}
        class="flex-1 min-h-0 flex-col"
        onLayout={(e) => {
          dock.setBounds({ x: e.bounds.origin.x, y: e.bounds.origin.y, width: e.bounds.size.width, height: e.bounds.size.height });
          void syncPage();
        }}
      >
        <View class="flex-1 min-h-0 flex-row">
          {() =>
            dock.occupied("left") ? (
              <View class="flex-row min-h-0">
                <DockZoneView zone="left" />
                <OuterResizer zone="left" />
              </View>
            ) : null
          }
          <CenterStage />
          {() =>
            dock.occupied("right") ? (
              <View class="flex-row min-h-0">
                <OuterResizer zone="right" />
                <DockZoneView zone="right" />
              </View>
            ) : null
          }
        </View>
        {() =>
          dock.occupied("bottom") ? (
            <View class="min-w-0">
              <OuterResizer zone="bottom" />
              <DockZoneView zone="bottom" />
            </View>
          ) : null
        }
        {() =>
          dock
            .floating()
            .map((id) => metaOf(id))
            .filter((p): p is DockPanel => Boolean(p && dock.isOpen(p.id)))
            .map((p) => <FloatingWindow panel={p} />)
        }
        {() => {
          const session = dragSession();
          if (!session) return null;
          const panelDef = metaOf(session.panel);
          const panelLabel = panelDef?.label ?? session.panel;
          const ws = dock.bounds();
          const stage = getStageRect();
          const cTabs = dock.centerTabs();
          const canLeft = Boolean(stage && !dock.occupied("left"));
          const canRight = Boolean(stage && !dock.occupied("right"));
          const canBottom = Boolean(ws.width > 0 && ws.height > 0 && !dock.occupied("bottom"));
          const sideGuideW = stage ? Math.max(68, Math.min(84, Math.round(stage.width * 0.16))) : 72;
          const bottomGuideH = 60;
          const floatZone = session.chip && stage ? getFloatZoneRect(stage, cTabs.length > 0) : null;

          const centerGuideRect: Rect | null =
            stage && !cTabs.includes(session.panel)
              ? (() => {
                  const insetL = !dock.occupied("left") ? sideGuideW + 16 : 12;
                  const insetR = !dock.occupied("right") ? sideGuideW + 16 : 12;
                  const insetT = floatZone ? floatZone.top - stage.top + floatZone.height + 10 : 12;
                  const insetB = !dock.occupied("bottom") ? bottomGuideH + 16 : 12;
                  const w = stage.width - insetL - insetR;
                  const h = stage.height - insetT - insetB;
                  if (w < 100 || h < 64) return null;
                  return { left: stage.left + insetL, top: stage.top + insetT, width: w, height: h };
                })()
              : null;

          return (
            <View accessibilityLabel="Dock drop zones" class="pointer-events-none absolute inset-0" style={{ zIndex: 999 }}>
              {canLeft && stage ? (
                <View
                  accessibilityLabel={`Drop zone ${labels.left}`}
                  class={`pointer-events-none absolute rounded-(--radius) border border-dashed border-border-strong bg-surface/80 items-center justify-center gap-1 ${
                    dragTarget()?.kind === "side" && (dragTarget() as Extract<DropTarget, { kind: "side" }>).zone === "left" ? "opacity-0" : "opacity-100"
                  }`}
                  style={{ left: 8, top: stage.top + 8, width: sideGuideW, height: Math.max(48, stage.height - (canBottom ? bottomGuideH + 24 : 16)) }}
                >
                  <Icon name="panel-left" size={16} tone="muted" />
                  <Text class="text-[11px] font-semibold text-muted-foreground">{labels.left}</Text>
                </View>
              ) : null}
              {canRight && stage ? (
                <View
                  accessibilityLabel={`Drop zone ${labels.right}`}
                  class={`pointer-events-none absolute rounded-(--radius) border border-dashed border-border-strong bg-surface/80 items-center justify-center gap-1 ${
                    dragTarget()?.kind === "side" && (dragTarget() as Extract<DropTarget, { kind: "side" }>).zone === "right" ? "opacity-0" : "opacity-100"
                  }`}
                  style={{ left: ws.width - sideGuideW - 8, top: stage.top + 8, width: sideGuideW, height: Math.max(48, stage.height - (canBottom ? bottomGuideH + 24 : 16)) }}
                >
                  <Icon name="panel-right" size={16} tone="muted" />
                  <Text class="text-[11px] font-semibold text-muted-foreground">{labels.right}</Text>
                </View>
              ) : null}
              {canBottom ? (
                <View
                  accessibilityLabel={`Drop zone ${labels.bottom}`}
                  class={`pointer-events-none absolute rounded-(--radius) border border-dashed border-border-strong bg-surface/80 flex-row items-center justify-center gap-1.5 ${
                    dragTarget()?.kind === "side" && (dragTarget() as Extract<DropTarget, { kind: "side" }>).zone === "bottom" ? "opacity-0" : "opacity-100"
                  }`}
                  style={{ left: 8, top: ws.height - bottomGuideH - 8, width: Math.max(80, ws.width - 16), height: bottomGuideH }}
                >
                  <Icon name="panel-bottom" size={16} tone="muted" />
                  <Text class="text-[11px] font-semibold text-muted-foreground">{labels.bottom}</Text>
                </View>
              ) : null}
              {centerGuideRect ? (
                <View
                  accessibilityLabel={`Drop zone ${labels.center}`}
                  class={`pointer-events-none absolute rounded-(--radius) border border-dashed border-border-strong bg-surface/35 items-center justify-center ${
                    dragTarget()?.kind === "center" ? "opacity-0" : "opacity-100"
                  }`}
                  style={{ left: centerGuideRect.left, top: centerGuideRect.top, width: centerGuideRect.width, height: centerGuideRect.height }}
                >
                  <View class="px-2.5 py-1 rounded-sm border border-border bg-surface/90 flex-row items-center gap-1.5">
                    <Icon name="panel-top" size={14} tone="muted" />
                    <Text class="text-[11px] font-semibold text-muted-foreground">{labels.center}</Text>
                  </View>
                </View>
              ) : null}
              {floatZone ? (
                <View
                  accessibilityLabel={`Drop zone ${labels.float}`}
                  class={`pointer-events-none absolute rounded-(--radius) border border-dashed border-border-strong bg-surface/90 flex-row items-center justify-center gap-1.5 shadow-sm ${
                    dragTarget()?.kind === "float" ? "opacity-0" : "opacity-100"
                  }`}
                  style={{ left: floatZone.left, top: floatZone.top, width: floatZone.width, height: floatZone.height }}
                >
                  <Icon name="picture-in-picture-2" size={14} tone="muted" />
                  <Text class="text-[11px] font-semibold text-muted-foreground">{labels.float}</Text>
                </View>
              ) : null}
              {() => {
                const t = dragTarget();
                if (!t) return null;
                const badge = targetBadge(t);
                if (t.kind === "tab" || t.kind === "center-tab") {
                  return (
                    <View
                      accessibilityLabel="Tab drop indicator"
                      class="pointer-events-none absolute bg-primary rounded-full"
                      style={{ left: t.rect.left, top: t.rect.top, width: t.rect.width, height: t.rect.height }}
                    />
                  );
                }
                if (t.kind === "float") {
                  return (
                    <View
                      accessibilityLabel="Float drop preview"
                      class="pointer-events-none absolute border-2 border-dashed border-primary bg-primary/15 rounded-(--radius-surface) items-center justify-center"
                      style={{
                        left: 0,
                        top: 0,
                        width: floatPreviewRect().width,
                        height: floatPreviewRect().height,
                        transform: [{ translateX: floatPreviewRect().left }, { translateY: floatPreviewRect().top }],
                      }}
                    >
                      <View class="px-3 py-1.5 rounded-sm bg-primary flex-row items-center gap-1.5 shadow-sm">
                        <Icon name="picture-in-picture-2" size={14} tone="primary-foreground" />
                        <Text class="text-[12px] font-semibold text-primary-foreground">{labels.float}</Text>
                      </View>
                    </View>
                  );
                }
                return (
                  <View
                    accessibilityLabel="Dock drop preview"
                    class="pointer-events-none absolute border-2 border-primary bg-primary/15 rounded-(--radius) items-center justify-center"
                    style={{ left: t.rect.left, top: t.rect.top, width: t.rect.width, height: t.rect.height }}
                  >
                    {badge ? (
                      <View class="px-3 py-1.5 rounded-sm bg-primary flex-row items-center gap-1.5 shadow-sm">
                        <Icon name={badge.icon} size={14} tone="primary-foreground" />
                        <Text class="text-[12px] font-semibold text-primary-foreground">{badge.text}</Text>
                      </View>
                    ) : null}
                  </View>
                );
              }}
              {session.chip ? (
                <View
                  accessibilityLabel="Drag chip"
                  class="pointer-events-none absolute px-2.5 py-1 rounded-sm border border-primary bg-elevated-surface shadow-lg flex-row items-center gap-1.5"
                  style={{
                    left: 0,
                    top: 0,
                    transform: [{ translateX: dragChipPos().x }, { translateY: dragChipPos().y }],
                  }}
                >
                  {panelDef?.icon ? <Icon name={panelDef.icon} size={13} tone="primary" /> : null}
                  <Text class="text-[11px] font-bold tracking-wider text-foreground">{panelLabel.toUpperCase()}</Text>
                </View>
              ) : null}
            </View>
          );
        }}
      </View>
      <View role="toolbar" accessibilityLabel={labels.toolbarLabel} class="h-8 px-1.5 flex-row items-center gap-1 border-t border-border bg-surface">
        {() =>
          props.panels.map((p) => {
            const on = dock.isOpen(p.id);
            const tip = dock.isFloating(p.id)
              ? labels.tooltipFloating
              : dock.isCenter(p.id)
                ? labels.tooltipCenter
                : labels.tooltipZone(dock.placeOf(p.id));
            return (
              <View tooltip={tip}>
                <Button
                  accessibilityLabel={p.label}
                  variant="ghost"
                  size="xs"
                  selected={on}
                  class={on ? "bg-accent-surface border-transparent hover:bg-accent-surface-hover" : ""}
                  onPress={() => dock.toggle(p.id)}
                >
                  {p.icon ? <Icon name={p.icon} size={14} tone={on ? "primary" : "muted"} /> : null}
                  <Text class={`text-[12px] font-medium ${on ? "text-primary" : "text-muted-foreground"}`}>{p.label}</Text>
                </Button>
              </View>
            );
          })
        }
        <View class="flex-1" />
        {props.draft ? (
          <Badge tone="warning">{labels.draft}</Badge>
        ) : props.statusLabel ? (
          <Text accessibilityLabel="Status" class="text-[12px] text-muted-foreground px-1">{props.statusLabel}</Text>
        ) : null}
        <Button label={labels.resetLayout} icon="rotate-ccw" variant="ghost" size="xs" onPress={dock.reset} />
      </View>
    </View>
  );
}
