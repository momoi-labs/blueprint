import { Animated, Canvas, cleanup, colorScheme, createAnimatedValue, Easing, Image, reduceMotion, signal, token, View, type JSX } from "nsh";
import { svgDataUri } from "../icons";
import { composeKisoTheme, kisoThemeOptions, setKisoRadiusOverrides, type KisoAccent, type KisoNeutral } from "../theme";

export type KisoCornerStyle = "square" | "rounded" | "asym" | "pixel" | "soft" | "bracket" | "chamfer";
export type KisoCornerSize = "off" | "small" | "medium" | "large";
export type KisoCornerMarks = "none" | "ticks" | "brackets" | "arcs" | "diagonal";
export type KisoMarkSize = "small" | "medium" | "large";
export type KisoBorderStyle =
  | "solid"
  | "none"
  | "rail"
  | "dash"
  | "double"
  | "base"
  | "offset"
  | "manga"
  | "brush"
  | "hairline";
export type KisoShadowStyle = "auto" | "none" | "soft" | "hard";
export type KisoPanelFill = "solid" | "translucent" | "glass";
export type KisoFrameScope = "panels" | "all";
export type KisoBrandBarStyle = "compact" | "full";
export type KisoAppShellStyle = "default" | "inset";
export type KisoVisualStyle = "default" | "editorial" | "aresta";
export type KisoBackgroundStyle =
  | "solid"
  | "dots"
  | "grid"
  | "crosses"
  | "construction"
  | "guides"
  | "fibers"
  | "hatch"
  | "masu"
  | "koshi"
  | "ajiro"
  | "weave"
  | "momoi"
  | "momoi-repeat"
  | "enso"
  | "checker"
  | "glow"
  | "stripes"
  | "rings"
  | "screentone";
export type KisoBackgroundStrength = "quiet" | "visible";

export interface KisoAppearanceState {
  corners: KisoCornerStyle;
  cornerSize: KisoCornerSize;
  cornerMarks: KisoCornerMarks;
  markSize: KisoMarkSize;
  borders: KisoBorderStyle;
  shadow: KisoShadowStyle;
  outerBorders: KisoBorderStyle | "inherit";
  outerCorners: KisoCornerStyle | "inherit";
  outerMarks: KisoCornerMarks | "inherit";
  outerShadow: KisoShadowStyle | "inherit";
  frameScope: KisoFrameScope;
  panelFill: KisoPanelFill;
  brandBar: KisoBrandBarStyle;
  appShell: KisoAppShellStyle;
  visualStyle: KisoVisualStyle;
  background: KisoBackgroundStyle;
  backgroundStrength: KisoBackgroundStrength;
  hatch: boolean;
}

const appearanceState = signal<KisoAppearanceState>({
  corners: "square",
  cornerSize: "medium",
  cornerMarks: "none",
  markSize: "medium",
  borders: "solid",
  shadow: "soft",
  outerBorders: "inherit",
  outerCorners: "inherit",
  outerMarks: "inherit",
  outerShadow: "inherit",
  frameScope: "panels",
  panelFill: "solid",
  brandBar: "compact",
  appShell: "default",
  visualStyle: "default",
  background: "solid",
  backgroundStrength: "quiet",
  hatch: false,
});

/** Reactive accessor for Kiso's global visual appearance axes (matching Kiso CSS `data-*` attributes). */
export const kisoAppearance = () => appearanceState();

function computeKisoRadiusTokens(app: KisoAppearanceState): Record<string, string> {
  const scale = CORNER_SCALE[app.cornerSize];
  const expressive = isExpressiveBorder(app.borders);
  const rounded = app.corners !== "square" && app.corners !== "pixel";
  const panelBase =
    expressive || app.corners === "square" || app.corners === "pixel"
      ? 0
      : app.corners === "rounded"
        ? 16
        : app.corners === "asym"
          ? 12
          : 8;
  const controlBase =
    app.corners === "square" || app.corners === "pixel"
      ? app.frameScope === "all"
        ? 0
        : 4
      : app.corners === "rounded"
        ? 8
        : app.corners === "asym"
          ? 6
          : 4;
  const radiusMd = expressive && app.frameScope === "all" ? 0 : Math.round(controlBase * (rounded ? scale : 1) * 10) / 10;
  const radiusXs = Math.round((radiusMd / 2) * 10) / 10;
  const radiusSm = Math.round(radiusMd * 0.75 * 10) / 10;
  const radiusLg = Math.round(radiusMd * 1.25 * 10) / 10;
  const radiusSurface = Math.round(panelBase * scale * 10) / 10;
  return {
    radius: `${radiusMd}px`,
    "radius-xs": `${radiusXs}px`,
    "radius-sm": `${radiusSm}px`,
    "radius-md": `${radiusMd}px`,
    "radius-lg": `${radiusLg}px`,
    "radius-surface": `${radiusSurface}px`,
  };
}

/** Updates one or more Kiso visual appearance axes at runtime. */
export function setKisoAppearance(patch: Partial<KisoAppearanceState>): KisoAppearanceState {
  const next = { ...appearanceState(), ...patch };
  if (patch.borders !== undefined && patch.outerBorders === undefined) next.outerBorders = "inherit";
  if (patch.corners !== undefined && patch.outerCorners === undefined) next.outerCorners = "inherit";
  if (patch.cornerMarks !== undefined && patch.outerMarks === undefined) next.outerMarks = "inherit";
  if (patch.shadow !== undefined && patch.outerShadow === undefined) next.outerShadow = "inherit";
  if (patch.corners === "bracket" && patch.cornerMarks === undefined) {
    next.corners = "square";
    next.cornerMarks = "brackets";
  }
  appearanceState.set(next);
  setKisoRadiusOverrides(computeKisoRadiusTokens(next));
  return next;
}

type CanvasCtx = Parameters<NonNullable<Parameters<typeof Canvas>[0]["draw"]>>[0];

const CORNER_SCALE: Record<KisoCornerSize, number> = {
  off: 0,
  small: 0.5,
  medium: 1,
  large: 1.5,
};

const MARK_LEN: Record<KisoMarkSize, number> = {
  small: 4,
  medium: 6,
  large: 9,
};

function normalizeBorder(border: KisoBorderStyle): Exclude<KisoBorderStyle, "hairline"> {
  return border === "hairline" ? "solid" : border;
}

function isExpressiveBorder(border: KisoBorderStyle): boolean {
  return border === "manga" || border === "brush";
}

/**
 * Exact 24 glyph placements from `kiso/assets/momoi-repeat.svg` (`viewBox="0 0 576 576"`):
 * `[x, y, rotateDeg, scale, opacity]`.
 */
const MOMOI_REPEAT_GLYPHS: readonly (readonly [number, number, number, number, number])[] = [
  [469, 4, -2, 1.17, 0.99],
  [339, 17, 12, 0.84, 0.71],
  [50, 54, -4, 0.81, 0.83],
  [450, 75, 9, 1.04, 0.7],
  [254, 99, 11, 1.04, 0.71],
  [4, 126, 1, 1.18, 0.81],
  [185, 135, 0, 1.03, 0.75],
  [421, 168, -9, 0.93, 0.75],
  [134, 198, 3, 1.04, 0.95],
  [285, 220, -14, 1.13, 0.78],
  [408, 241, 13, 1.13, 0.72],
  [23, 263, -2, 1.13, 0.78],
  [354, 292, 12, 1.12, 0.73],
  [94, 318, 7, 0.9, 0.6],
  [530, 333, 5, 1.16, 0.94],
  [242, 367, 14, 0.85, 0.78],
  [372, 376, -4, 0.85, 0.61],
  [75, 413, 6, 0.97, 0.62],
  [528, 431, 0, 0.93, 0.84],
  [310, 457, -2, 1.06, 0.97],
  [155, 484, -3, 0.8, 0.89],
  [496, 511, 6, 0.82, 0.6],
  [205, 533, -7, 0.97, 0.8],
  [116, 538, 6, 0.93, 0.82],
];

/** Official Kiso Ensō monochrome SVG from `kiso/assets/kiso-enso.svg`, tintable via `tint-*`. */
const KISO_ENSO_URI = svgDataUri(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">' +
    '<g fill="#000000"><g transform="scale(1.221957041 1.224880383)"><g transform="translate(0,418) scale(0.1,-0.1)">' +
    '<path d="M1960 4169 c-58 -5 -161 -20 -230 -35 -818 -170 -1472 -818 -1680 -1666 -41 -167 -54 -296 -47 -473 17 -434 167 -840 450 -1215 98 -129 319 -349 449 -446 123 -92 265 -175 388 -227 133 -56 201 -71 330 -71 106 -1 120 1 175 27 74 35 97 56 146 131 98 149 118 304 56 434 -28 60 -115 152 -174 184 -26 15 -99 41 -160 58 -280 77 -466 189 -661 394 -135 143 -227 315 -280 525 -24 97 -27 123 -27 301 0 261 29 395 134 616 201 421 571 710 1027 801 124 24 406 25 524 0 243 -51 444 -151 611 -303 202 -186 339 -394 422 -645 106 -316 101 -631 -14 -984 -73 -221 -201 -445 -377 -655 -44 -52 -78 -97 -77 -98 14 -15 279 200 366 296 68 76 40 26 -62 -111 -161 -216 -496 -510 -757 -663 -34 -20 -61 -39 -58 -41 14 -14 327 130 453 208 176 110 397 298 517 439 55 64 41 35 -32 -69 -146 -207 -522 -516 -766 -630 -45 -21 -97 -45 -116 -54 l-35 -17 40 7 c195 30 483 166 710 335 23 18 8 -2 -37 -46 -207 -204 -496 -372 -751 -436 -59 -15 -111 -30 -115 -34 -10 -11 134 2 236 20 238 42 550 188 785 366 107 81 302 271 387 378 246 309 407 683 466 1080 25 173 16 451 -21 625 -87 416 -276 777 -570 1084 -337 353 -791 572 -1269 611 -144 11 -203 11 -356 -1z"/>' +
    "</g></g></g></svg>",
);

/** Draws the current Momoi Labs `//_` mark (`36×26`, matching `kiso/assets/momoi-symbol.svg`). */
function drawMomoiGlyph(cx: CanvasCtx, color: string) {
  cx.strokeStyle = color;
  cx.lineWidth = 5.6;
  cx.lineCap = "round";
  cx.lineJoin = "round";
  cx.beginPath();
  cx.moveTo(2.8, 23.2);
  cx.lineTo(9.2, 2.8);
  cx.moveTo(14.4, 23.2);
  cx.lineTo(20.8, 2.8);
  cx.moveTo(27.2, 23.2);
  cx.lineTo(33.2, 23.2);
  cx.stroke();
}

/**
 * Traces the exact Kiso panel contour path (matching `kiso/ui.css` pixel, asym,
 * rounded, soft, square, manga, and brush polygon formulas).
 */
function traceKisoContourPath(
  cx: CanvasCtx,
  x: number,
  y: number,
  w: number,
  h: number,
  border: KisoBorderStyle,
  corner: KisoCornerStyle,
  cornerSize: KisoCornerSize,
  geomScale = 1,
) {
  const b = normalizeBorder(border);
  const scale = CORNER_SCALE[cornerSize] * geomScale;

  if (b === "manga") {
    // Exact kiso/ui.css line 3147: (0, 5px), (w - 2px, 0), (w, h), (2px, h - 3px)
    const d = geomScale;
    cx.moveTo(x, y + 5 * d);
    cx.lineTo(x + w - 2 * d, y);
    cx.lineTo(x + w, y + h);
    cx.lineTo(x + 2 * d, y + h - 3 * d);
    cx.closePath();
    return;
  }

  if (b === "brush") {
    // Exact kiso/ui.css line 3167 irregular 16-vertex hand-inked brush contour
    const d = geomScale;
    const pts: [number, number][] = [
      [x, y + 3 * d],
      [x + w * 0.18, y + 1.5 * d],
      [x + w * 0.43, y + 2 * d],
      [x + w * 0.7, y + 1.5 * d],
      [x + w, y + 2.1 * d],
      [x + w - 2 * d, y + h * 0.25],
      [x + w - 2.8 * d, y + h * 0.5],
      [x + w - 1.5 * d, y + h * 0.75],
      [x + w - 3 * d, y + h],
      [x + w * 0.7, y + h - 1.5 * d],
      [x + w * 0.43, y + h - 2 * d],
      [x + w * 0.18, y + h - 1.5 * d],
      [x, y + h - 2.1 * d],
      [x + 2 * d, y + h * 0.75],
      [x + 2.8 * d, y + h * 0.5],
      [x + 1.5 * d, y + h * 0.25],
    ];
    cx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) cx.lineTo(pts[i][0], pts[i][1]);
    cx.closePath();
    return;
  }

  if (corner === "pixel" && scale > 0) {
    // Exact kiso/ui.css line 3110: 20-vertex 2-step notched pixel classic contour
    const maxR = Math.floor(Math.min(w, h) / 3);
    const r = Math.min(maxR, Math.max(3, Math.round(12 * scale)));
    const s = Math.max(1, Math.round(4 * scale));
    cx.moveTo(x + r, y);
    cx.lineTo(x + w - r, y);
    cx.lineTo(x + w - r, y + s);
    cx.lineTo(x + w - s, y + s);
    cx.lineTo(x + w - s, y + r);
    cx.lineTo(x + w, y + r);
    cx.lineTo(x + w, y + h - r);
    cx.lineTo(x + w - s, y + h - r);
    cx.lineTo(x + w - s, y + h - s);
    cx.lineTo(x + w - r, y + h - s);
    cx.lineTo(x + w - r, y + h);
    cx.lineTo(x + r, y + h);
    cx.lineTo(x + r, y + h - s);
    cx.lineTo(x + s, y + h - s);
    cx.lineTo(x + s, y + h - r);
    cx.lineTo(x, y + h - r);
    cx.lineTo(x, y + r);
    cx.lineTo(x + s, y + r);
    cx.lineTo(x + s, y + s);
    cx.lineTo(x + r, y + s);
    cx.closePath();
    return;
  }

  if (corner === "chamfer" && scale > 0) {
    const c = Math.min(Math.floor(Math.min(w, h) / 3), Math.max(3, Math.round(10 * scale)));
    cx.moveTo(x + c, y);
    cx.lineTo(x + w - c, y);
    cx.lineTo(x + w, y + c);
    cx.lineTo(x + w, y + h - c);
    cx.lineTo(x + w - c, y + h);
    cx.lineTo(x + c, y + h);
    cx.lineTo(x, y + h - c);
    cx.lineTo(x, y + c);
    cx.closePath();
    return;
  }

  if ((corner === "rounded" || corner === "soft" || corner === "asym") && scale > 0) {
    const maxR = Math.min(w, h) / 2;
    const rTL = Math.min(
      maxR,
      corner === "rounded" ? 16 * scale : corner === "asym" ? 12 * scale : 8 * scale,
    );
    const rTR = Math.min(maxR, corner === "asym" ? rTL * 0.25 : rTL);
    const rBR = rTL;
    const rBL = rTR;
    cx.moveTo(x + rTL, y);
    cx.lineTo(x + w - rTR, y);
    if (rTR > 0) cx.quadraticCurveTo(x + w, y, x + w, y + rTR);
    cx.lineTo(x + w, y + h - rBR);
    if (rBR > 0) cx.quadraticCurveTo(x + w, y + h, x + w - rBR, y + h);
    cx.lineTo(x + rBL, y + h);
    if (rBL > 0) cx.quadraticCurveTo(x, y + h, x, y + h - rBL);
    cx.lineTo(x, y + rTL);
    if (rTL > 0) cx.quadraticCurveTo(x, y, x + rTL, y);
    cx.closePath();
    return;
  }

  cx.rect(x, y, w, h);
}

export function traceKisoContour(
  cx: CanvasCtx,
  x: number,
  y: number,
  w: number,
  h: number,
  border: KisoBorderStyle,
  corner: KisoCornerStyle,
  cornerSize: KisoCornerSize,
  geomScale = 1,
) {
  cx.beginPath();
  traceKisoContourPath(cx, x, y, w, h, border, corner, cornerSize, geomScale);
}

function clipOutsideContour(
  cx: CanvasCtx,
  x: number,
  y: number,
  w: number,
  h: number,
  border: KisoBorderStyle,
  corner: KisoCornerStyle,
  cornerSize: KisoCornerSize,
  geomScale = 1,
) {
  const pad = Math.ceil(FRAME_BLEED * geomScale) + 24;
  cx.beginPath();
  cx.rect(x - pad, y - pad, w + pad * 2, h + pad * 2);
  traceKisoContourPath(cx, x, y, w, h, border, corner, cornerSize, geomScale);
  cx.clip("evenodd");
}

interface DrawPanelFrameOptions {
  x: number;
  y: number;
  w: number;
  h: number;
  border: KisoBorderStyle;
  corner: KisoCornerStyle;
  cornerSize: KisoCornerSize;
  cornerMarks: KisoCornerMarks;
  markSize: KisoMarkSize;
  shadow: KisoShadowStyle;
  panelFill: KisoPanelFill;
  cardColor: string;
  borderColor: string;
  borderStrongColor: string;
  fgColor: string;
  cornerMarkColor: string;
  shadowContactColor: string;
  geomScale?: number;
}

/**
 * Draws a complete Kiso panel frame matching `kiso/ui.css`:
 * contour-matched shadow + solid/glass paper fill + exact border stroke +
 * outside corner registration marks.
 */
export function drawKisoPanelFrame(cx: CanvasCtx, o: DrawPanelFrameOptions) {
  const b = normalizeBorder(o.border);
  const gs = o.geomScale ?? 1;
  const x = Math.round(o.x);
  const y = Math.round(o.y);
  const w = Math.round(o.w);
  const h = Math.round(o.h);
  if (w <= 2 || h <= 2) return;

  const isHard = o.shadow === "hard" || (o.shadow === "auto" && b === "offset");
  const isSoft = o.shadow === "soft";
  const isTransparent = o.cardColor === "transparent";
  const paperAlpha = o.panelFill === "glass" ? 0.72 : o.panelFill === "translucent" ? 0.88 : 1;

  if (isHard) {
    const dx = b === "rail" ? -3 * gs : b === "base" ? 0 : 3 * gs;
    const dy = b === "rail" ? 0 : 3 * gs;
    cx.save();
    clipOutsideContour(cx, x, y, w, h, b, o.corner, o.cornerSize, gs);
    traceKisoContour(cx, x + dx, y + dy, w, h, b, o.corner, o.cornerSize, gs);
    cx.fillStyle = o.shadowContactColor;
    cx.fill();
    cx.restore();
  } else if (isSoft && b !== "none") {
    cx.save();
    clipOutsideContour(cx, x, y, w, h, b, o.corner, o.cornerSize, gs);
    cx.shadowColor = o.shadowContactColor;
    cx.shadowBlur = 10 * gs;
    cx.shadowOffsetX = 0;
    cx.shadowOffsetY = 2.5 * gs;
    traceKisoContour(cx, x, y, w, h, b, o.corner, o.cornerSize, gs);
    cx.fillStyle = isTransparent ? o.fgColor : o.cardColor;
    cx.fill();
    cx.restore();
  }

  if (b === "offset") {
    cx.save();
    clipOutsideContour(cx, x, y, w, h, b, o.corner, o.cornerSize, gs);
    traceKisoContour(cx, x + 3 * gs, y + 3 * gs, w, h, b, o.corner, o.cornerSize, gs);
    cx.fillStyle = o.borderStrongColor;
    cx.globalAlpha = 0.45;
    cx.fill();
    cx.restore();
  } else if (b === "rail") {
    cx.save();
    clipOutsideContour(cx, x, y, w, h, b, o.corner, o.cornerSize, gs);
    traceKisoContour(cx, x - 3 * gs, y, w, h, b, o.corner, o.cornerSize, gs);
    cx.fillStyle = o.borderStrongColor;
    cx.fill();
    cx.restore();
  } else if (b === "base") {
    cx.save();
    clipOutsideContour(cx, x, y, w, h, b, o.corner, o.cornerSize, gs);
    traceKisoContour(cx, x, y + 3 * gs, w, h, b, o.corner, o.cornerSize, gs);
    cx.fillStyle = o.borderStrongColor;
    cx.fill();
    cx.restore();
  }

  if (!isTransparent) {
    cx.save();
    traceKisoContour(cx, x, y, w, h, b, o.corner, o.cornerSize, gs);
    cx.fillStyle = o.cardColor;
    cx.globalAlpha = paperAlpha;
    cx.fill();
    cx.restore();
  }

  // 3. Border outline (half-pixel snapped for razor-sharp 1px hairlines)
  if (b !== "none") {
    cx.save();
    if (b === "manga") {
      traceKisoContour(cx, x + 0.5, y + 0.5, w - 1, h - 1, b, o.corner, o.cornerSize, gs);
      cx.strokeStyle = o.fgColor;
      cx.lineWidth = Math.max(1.5, 2.2 * gs);
      cx.lineJoin = "miter";
      cx.stroke();
    } else if (b === "brush") {
      traceKisoContour(cx, x + 0.5, y + 0.5, w - 1, h - 1, b, o.corner, o.cornerSize, gs);
      cx.strokeStyle = o.fgColor;
      cx.lineWidth = Math.max(1.8, 2.8 * gs);
      cx.lineJoin = "round";
      cx.stroke();
    } else if (b === "dash") {
      traceKisoContour(cx, x + 0.5, y + 0.5, w - 1, h - 1, b, o.corner, o.cornerSize, gs);
      cx.strokeStyle = o.borderStrongColor;
      cx.lineWidth = 1;
      cx.setLineDash([Math.max(3, 5 * gs), Math.max(2, 3 * gs)]);
      cx.stroke();
    } else if (b === "double") {
      traceKisoContour(cx, x + 0.5, y + 0.5, w - 1, h - 1, b, o.corner, o.cornerSize, gs);
      cx.strokeStyle = o.borderColor;
      cx.lineWidth = 1;
      cx.stroke();
      const ins = Math.max(2.5, Math.round(3.5 * gs));
      if (w > ins * 2 + 4 && h > ins * 2 + 4) {
        traceKisoContour(cx, x + ins + 0.5, y + ins + 0.5, w - ins * 2 - 1, h - ins * 2 - 1, b, o.corner, o.cornerSize, gs);
        cx.strokeStyle = o.borderColor;
        cx.lineWidth = 1;
        cx.stroke();
      }
    } else {
      // solid, rail, base, offset
      traceKisoContour(cx, x + 0.5, y + 0.5, w - 1, h - 1, b, o.corner, o.cornerSize, gs);
      cx.strokeStyle = b === "offset" ? o.borderStrongColor : o.borderColor;
      cx.lineWidth = 1;
      cx.stroke();
    }
    cx.restore();
  }

  // 4. Outside corner registration marks (exact Kiso pairing rules)
  const marks = o.cornerMarks;
  const arcsBlocked = marks === "arcs" && (isExpressiveBorder(b) || o.corner === "pixel");
  const bracketsBlocked = marks === "brackets" && b === "brush";
  if (b !== "none" && marks !== "none" && !arcsBlocked && !bracketsBlocked) {
    const len = Math.max(3, Math.round(MARK_LEN[o.markSize] * gs));
    const gap = Math.max(2, Math.round(3 * gs));
    const corners: [number, number, number, number][] = [
      [x, y, 1, 1],
      [x + w, y, -1, 1],
      [x, y + h, 1, -1],
      [x + w, y + h, -1, -1],
    ];
    cx.save();
    cx.strokeStyle = o.cornerMarkColor;
    cx.lineWidth = 1;
    cx.lineCap = "square";
    cx.beginPath();
    for (const [cx0, cy0, sx, sy] of corners) {
      if (marks === "ticks") {
        cx.moveTo(cx0 - sx * (gap + len), cy0 + 0.5 * sy);
        cx.lineTo(cx0 - sx * gap, cy0 + 0.5 * sy);
        cx.moveTo(cx0 + 0.5 * sx, cy0 - sy * (gap + len));
        cx.lineTo(cx0 + 0.5 * sx, cy0 - sy * gap);
      } else if (marks === "diagonal") {
        cx.moveTo(cx0 - sx * (gap + len), cy0 - sy * (gap + len));
        cx.lineTo(cx0 - sx * gap, cy0 - sy * gap);
      } else if (marks === "brackets") {
        const ox = cx0 - sx * gap + 0.5 * sx;
        const oy = cy0 - sy * gap + 0.5 * sy;
        cx.moveTo(ox, oy + sy * len);
        cx.lineTo(ox, oy);
        cx.lineTo(ox + sx * len, oy);
      } else if (marks === "arcs") {
        const ox = cx0 - sx * gap;
        const oy = cy0 - sy * gap;
        cx.moveTo(ox, oy + sy * len);
        cx.quadraticCurveTo(ox, oy, ox + sx * len, oy);
      }
    }
    cx.stroke();
    cx.restore();
  }
}

/** Whether the active Kiso appearance needs the vector `<Canvas>` frame painter vs fast native border. */
export function kisoNeedsVectorFrame(overrideShadow?: boolean, overrideMarks?: boolean): boolean {
  const app = kisoAppearance();
  const b = normalizeBorder(app.borders);
  if (overrideShadow || overrideMarks) return true;
  if (b !== "solid") return true;
  if (app.corners !== "square") return true;
  if (app.cornerMarks !== "none") return true;
  if (app.shadow === "hard") return true;
  return false;
}

/** Reactive Tailwind radius utility (for non-vector fallback surfaces). */
export function kisoPanelRadiusClass(): string {
  const app = kisoAppearance();
  if (app.corners === "rounded") {
    if (app.cornerSize === "small") return "rounded-md";
    if (app.cornerSize === "large") return "rounded-2xl";
    return "rounded-xl";
  }
  if (app.corners === "soft") {
    if (app.cornerSize === "small") return "rounded-xs";
    if (app.cornerSize === "large") return "rounded-lg";
    return "rounded-(--radius-surface)";
  }
  return "rounded-none";
}

/** Reactive Tailwind border utility (fast-path fallback). */
export function kisoPanelBorderClass(): string {
  const app = kisoAppearance();
  if (app.borders === "none") return "border-0";
  return "border border-border";
}

/** Reactive Tailwind shadow utility (fast-path fallback). */
export function kisoPanelShadowClass(): string {
  const app = kisoAppearance();
  return app.shadow === "soft" ? "shadow-sm" : "";
}

/** Reactive Tailwind surface fill utility (`solid`, `translucent`, or `glass`). */
export function kisoPanelFillClass(): string {
  const app = kisoAppearance();
  if (app.panelFill === "glass") return "bg-card/75";
  if (app.panelFill === "translucent") return "bg-card/90";
  return "bg-card";
}

export interface KisoPanelSurfaceProps {
  accessibilityLabel?: string;
  testID?: string;
  cornerMarks?: boolean;
  shadow?: boolean;
  /** `"panel"` (default) uses inner panel rules; `"outer"` resolves `outer*` overrides (e.g. inset AppShell frame). */
  scope?: "panel" | "outer";
  /** Optional custom fill token (e.g. `"background"` for inset AppShell main frame; default `"card"`). */
  surfaceToken?: "card" | "background" | "transparent";
  clipContent?: boolean;
  children?: JSX.Element;
  class?: string;
  contentClass?: string;
}

const FRAME_BLEED = 14;

function resolveFrameAxes(app: KisoAppearanceState, scope: "panel" | "outer") {
  if (scope !== "outer") {
    return {
      borders: app.borders,
      corners: app.corners,
      cornerMarks: app.cornerMarks,
      shadow: app.shadow,
    };
  }
  return {
    borders: app.outerBorders !== "inherit" ? app.outerBorders : app.borders,
    corners: app.outerCorners !== "inherit" ? app.outerCorners : app.corners,
    cornerMarks: app.outerMarks !== "inherit" ? app.outerMarks : app.cornerMarks,
    shadow: app.outerShadow !== "inherit" ? app.outerShadow : app.shadow,
  };
}

export function KisoPanelSurface(props: KisoPanelSurfaceProps) {
  const scope = props.scope ?? "panel";
  const useVector = () => {
    const app = kisoAppearance();
    const axes = resolveFrameAxes(app, scope);
    if (props.shadow || props.cornerMarks) return true;
    if (normalizeBorder(axes.borders) !== "solid") return true;
    if (axes.corners !== "square") return true;
    if (axes.cornerMarks !== "none") return true;
    if (axes.shadow === "hard") return true;
    if (props.surfaceToken === "transparent" && axes.shadow !== "none") return true;
    return false;
  };

  return (
    <View
      testID={props.testID}
      accessibilityLabel={props.accessibilityLabel}
      class={`relative ${props.class ?? ""}`.trim()}
    >
      {() =>
        useVector() ? (
          <View
            class="pointer-events-none absolute"
            style={{ top: -FRAME_BLEED, left: -FRAME_BLEED, right: -FRAME_BLEED, bottom: -FRAME_BLEED }}
          >
            <Canvas
              style={{ width: "100%", height: "100%" }}
              draw={(cx, { width, height }) => {
                void colorScheme();
                void kisoThemeOptions();
                const app = kisoAppearance();
                const axes = resolveFrameAxes(app, scope);
                const pw = width - FRAME_BLEED * 2;
                const ph = height - FRAME_BLEED * 2;
                if (pw <= 2 || ph <= 2) return;
                const marks: KisoCornerMarks =
                  props.cornerMarks === true
                    ? axes.cornerMarks === "none"
                      ? "brackets"
                      : axes.cornerMarks
                    : props.cornerMarks === false
                      ? "none"
                      : axes.cornerMarks;
                const shadow: KisoShadowStyle = props.shadow ? "hard" : axes.shadow;
                const fillColor =
                  props.surfaceToken === "transparent"
                    ? "transparent"
                    : props.surfaceToken === "background"
                      ? token("background")
                      : token("card");
                drawKisoPanelFrame(cx, {
                  x: FRAME_BLEED,
                  y: FRAME_BLEED,
                  w: pw,
                  h: ph,
                  border: axes.borders,
                  corner: axes.corners,
                  cornerSize: app.cornerSize,
                  cornerMarks: marks,
                  markSize: app.markSize,
                  shadow,
                  panelFill: props.surfaceToken === "transparent" ? "solid" : app.panelFill,
                  cardColor: fillColor,
                  borderColor: token("border"),
                  borderStrongColor: token("border-strong"),
                  fgColor: token("foreground"),
                  cornerMarkColor: token("corner-mark"),
                  shadowContactColor: token("shadow-contact"),
                  geomScale: 1,
                });
              }}
            />
          </View>
        ) : null
      }
      <View
        class={`relative flex-1 min-w-0 ${
          useVector()
            ? ""
            : `${
                props.surfaceToken === "transparent"
                  ? ""
                  : props.surfaceToken === "background"
                    ? "bg-background"
                    : kisoPanelFillClass()
              } ${kisoPanelBorderClass()} ${kisoPanelRadiusClass()} ${kisoPanelShadowClass()}`
        } ${props.clipContent && !useVector() ? "overflow-hidden" : ""} ${props.contentClass ?? ""}`.trim()}
      >
        {props.children}
      </View>
    </View>
  );
}

type BackgroundSegment = readonly [x1: number, y1: number, x2: number, y2: number];

const BACKGROUND_TILES: Partial<
  Record<KisoBackgroundStyle, { w: number; h: number; crisp: boolean; segments: readonly BackgroundSegment[] }>
> = {
  masu: {
    w: 40,
    h: 40,
    crisp: true,
    segments: [
      [4, 4, 35, 4], [4, 34, 35, 34], [4, 4, 4, 35], [34, 4, 34, 35],
      [0, 14, 15, 14], [14, 0, 14, 15], [24, 0, 24, 15], [24, 14, 40, 14],
      [0, 24, 15, 24], [14, 24, 14, 40], [24, 24, 24, 40], [24, 24, 40, 24],
    ],
  },
  koshi: {
    w: 32,
    h: 48,
    crisp: true,
    segments: [
      [8, 0, 8, 48], [24, 0, 24, 48], [8, 12, 24, 12], [24, 36, 32, 36], [0, 36, 8, 36],
    ],
  },
  ajiro: {
    w: 20,
    h: 40,
    crisp: false,
    segments: [
      [1, -1, 21, 19], [-1, 17, 4, 22], [-1, 27, 14, 12], [5, 41, 21, 25],
      [7, -1, 4, 2], [14, 32, 21, 39], [-1, 37, 3, 41],
    ],
  },
  weave: {
    w: 32,
    h: 32,
    crisp: true,
    segments: [
      [2, 4, 14, 4], [2, 8, 14, 8], [2, 12, 14, 12], [20, 2, 20, 14], [24, 2, 24, 14], [28, 2, 28, 14],
      [4, 18, 4, 30], [8, 18, 8, 30], [12, 18, 12, 30], [18, 20, 30, 20], [18, 24, 30, 24], [18, 28, 30, 28],
    ],
  },
};

/**
 * Draws all 19 procedural Kiso backgrounds with exact `kiso/ui.css` dimensions,
 * positions, colors, and opacities (`enso` renders the official SVG asset).
 */
function drawBackgroundPattern(
  cx: CanvasCtx,
  width: number,
  height: number,
  mode: KisoBackgroundStyle,
  visible: boolean,
  isDark: boolean,
  ink: string,
  accentSoft: string,
  line: string,
  lineSubtle: string,
  scale = 1,
) {
  if (width <= 0 || height <= 0 || mode === "solid" || mode === "enso") return;
  const baseOpacity = visible ? 0.22 : 0.14;

  if (mode === "dots") {
    // kiso/ui.css: radial-gradient(circle, border-strong 1px, transparent 1px), size 24x24
    const step = Math.max(7, Math.round(24 * scale));
    const r = Math.max(0.9, 1.15 * Math.min(1, scale * 1.4));
    cx.save();
    cx.fillStyle = line;
    cx.globalAlpha = baseOpacity;
    for (let y = Math.round(step / 2); y < height; y += step) {
      for (let x = Math.round(step / 2); x < width; x += step) {
        cx.beginPath();
        cx.arc(x, y, r, 0, Math.PI * 2);
        cx.fill();
      }
    }
    cx.restore();
    return;
  }

  if (mode === "screentone") {
    // kiso/ui.css: 8x8 staggered halftone dots masked by radial gradient at top-right corner
    const step = Math.max(4, Math.round(8 * scale));
    const maskW = Math.min(width * 0.48, 360 * scale);
    const maskH = Math.min(height * 0.58, 320 * scale);
    const r = Math.max(0.8, 1.1 * Math.min(1, scale * 1.2));
    cx.save();
    cx.fillStyle = line;
    for (let y = 0; y < maskH; y += step) {
      for (let x = width - maskW; x < width; x += step) {
        for (const [ox, oy] of [[step * 0.25, step * 0.25], [step * 0.75, step * 0.75]]) {
          const px = x + ox;
          const py = y + oy;
          const nx = (width - px) / Math.max(1, maskW);
          const ny = py / Math.max(1, maskH);
          const dist = Math.sqrt(nx * nx + ny * ny);
          if (dist >= 0.82) continue;
          const fade = dist <= 0.42 ? 1 - (dist / 0.42) * 0.35 : 0.65 * (1 - (dist - 0.42) / 0.4);
          cx.globalAlpha = baseOpacity * Math.max(0, fade);
          cx.beginPath();
          cx.arc(px, py, r, 0, Math.PI * 2);
          cx.fill();
        }
      }
    }
    cx.restore();
    return;
  }

  if (mode === "grid") {
    // kiso/ui.css: 24x24 border-strong lines, half-cell vertical offset
    const step = Math.max(8, Math.round(24 * scale));
    cx.save();
    cx.strokeStyle = line;
    cx.globalAlpha = baseOpacity;
    cx.lineWidth = 1;
    for (let x = 0.5; x < width; x += step) {
      cx.beginPath();
      cx.moveTo(x, 0);
      cx.lineTo(x, height);
      cx.stroke();
    }
    for (let y = Math.round(step / 2) + 0.5; y < height; y += step) {
      cx.beginPath();
      cx.moveTo(0, y);
      cx.lineTo(width, y);
      cx.stroke();
    }
    cx.restore();
    return;
  }

  if (mode === "crosses") {
    // kiso/ui.css: 32x32 tile with 6px '+' mark in border-strong
    const step = Math.max(12, Math.round(32 * scale));
    const arm = Math.max(2, Math.round(3 * Math.min(1, scale * 1.4)));
    cx.save();
    cx.strokeStyle = line;
    cx.globalAlpha = baseOpacity;
    cx.lineWidth = 1;
    cx.beginPath();
    for (let y = Math.round(step / 2); y < height; y += step) {
      for (let x = Math.round(step / 2); x < width; x += step) {
        cx.moveTo(x - arm, y + 0.5);
        cx.lineTo(x + arm + 1, y + 0.5);
        cx.moveTo(x + 0.5, y - arm);
        cx.lineTo(x + 0.5, y + arm + 1);
      }
    }
    cx.stroke();
    cx.restore();
    return;
  }

  if (mode === "construction") {
    // kiso/ui.css: 96px major grid in border-strong + 24px minor grid in border
    const minor = Math.max(6, Math.round(24 * scale));
    const major = minor * 4;
    cx.save();
    cx.globalAlpha = baseOpacity;
    cx.lineWidth = 1;
    cx.strokeStyle = lineSubtle;
    cx.beginPath();
    for (let x = 0.5; x < width; x += minor) {
      cx.moveTo(x, 0);
      cx.lineTo(x, height);
    }
    for (let y = 0.5; y < height; y += minor) {
      cx.moveTo(0, y);
      cx.lineTo(width, y);
    }
    cx.stroke();

    cx.strokeStyle = line;
    cx.beginPath();
    for (let x = 0.5; x < width; x += major) {
      cx.moveTo(x, 0);
      cx.lineTo(x, height);
    }
    for (let y = 0.5; y < height; y += major) {
      cx.moveTo(0, y);
      cx.lineTo(width, y);
    }
    cx.stroke();
    cx.restore();
    return;
  }

  if (mode === "guides") {
    // kiso/ui.css: 24px inset margin lines + dashed center crosshairs
    const m = Math.max(4, Math.round(24 * scale));
    cx.save();
    cx.strokeStyle = line;
    cx.globalAlpha = baseOpacity;
    cx.lineWidth = 0.8;
    cx.beginPath();
    cx.moveTo(m + 0.5, 0); cx.lineTo(m + 0.5, height);
    cx.moveTo(width - m - 0.5, 0); cx.lineTo(width - m - 0.5, height);
    cx.moveTo(0, m + 0.5); cx.lineTo(width, m + 0.5);
    cx.moveTo(0, height - m - 0.5); cx.lineTo(width, height - m - 0.5);
    cx.stroke();

    cx.setLineDash([12 * scale, 5 * scale, 2 * scale, 5 * scale]);
    cx.beginPath();
    cx.moveTo(Math.round(width / 2) + 0.5, 0);
    cx.lineTo(Math.round(width / 2) + 0.5, height);
    cx.moveTo(0, Math.round(height / 2) + 0.5);
    cx.lineTo(width, Math.round(height / 2) + 0.5);
    cx.stroke();
    cx.restore();
    return;
  }

  if (mode === "fibers") {
    // kiso/ui.css: 100x80 tile with 4 organic paper fiber strokes
    const tw = Math.max(24, Math.round(100 * scale));
    const th = Math.max(20, Math.round(80 * scale));
    const s = tw / 100;
    cx.save();
    cx.strokeStyle = line;
    cx.globalAlpha = baseOpacity;
    cx.lineWidth = 0.8;
    cx.beginPath();
    for (let ty = 0; ty < height; ty += th) {
      for (let tx = 0; tx < width; tx += tw) {
        cx.moveTo(tx + 8 * s, ty + 12 * s); cx.lineTo(tx + 13 * s, ty + 13 * s);
        cx.moveTo(tx + 62 * s, ty + 20 * s); cx.lineTo(tx + 66 * s, ty + 18 * s);
        cx.moveTo(tx + 30 * s, ty + 64 * s); cx.lineTo(tx + 36 * s, ty + 65 * s);
        cx.moveTo(tx + 78 * s, ty + 47 * s); cx.lineTo(tx + 81 * s, ty + 49 * s);
      }
    }
    cx.stroke();
    cx.restore();
    return;
  }

  if (mode === "hatch") {
    const step = Math.max(4, 8 * scale) * Math.SQRT2;
    cx.save();
    cx.strokeStyle = line;
    cx.globalAlpha = baseOpacity;
    cx.lineWidth = 1;
    cx.beginPath();
    for (let x = width + height - step + Math.SQRT1_2; x > 0; x -= step) {
      cx.moveTo(x, 0);
      cx.lineTo(x - height, height);
    }
    cx.stroke();
    cx.restore();
    return;
  }

  const tile = BACKGROUND_TILES[mode];
  if (tile) {
    const s = Math.max(0.5, scale);
    const at = (value: number) => (tile.crisp ? Math.round(value * s) : value * s);
    cx.save();
    cx.strokeStyle = line;
    cx.globalAlpha = baseOpacity;
    cx.lineWidth = 1;
    cx.beginPath();
    for (let ty = 0; ty < height; ty += tile.h * s) {
      for (let tx = 0; tx < width; tx += tile.w * s) {
        for (const [x1, y1, x2, y2] of tile.segments) {
          const dx = tile.crisp && x1 === x2 ? 0.5 : 0;
          const dy = tile.crisp && y1 === y2 ? 0.5 : 0;
          cx.moveTo(tx + at(x1) + dx, ty + at(y1) + dy);
          cx.lineTo(tx + at(x2) + dx, ty + at(y2) + dy);
        }
      }
    }
    cx.stroke();
    cx.restore();
    return;
  }

  if (mode === "momoi") {
    const targetW = Math.min(160 * scale, Math.max(16, width - 16 * scale));
    const gScale = targetW / 36;
    const targetH = 26 * gScale;
    const pad = Math.max(4, 8 * scale);
    cx.save();
    cx.translate(width - targetW - pad, height - targetH - pad);
    cx.scale(gScale, gScale);
    cx.globalAlpha = baseOpacity * (isDark ? 1 : 0.65);
    drawMomoiGlyph(cx, ink);
    cx.restore();
    return;
  }

  if (mode === "momoi-repeat") {
    const tile = Math.max(64, Math.round(576 * scale));
    const k = tile / 576;
    const mult = baseOpacity * (isDark ? 1 : 0.65);
    cx.save();
    for (let ty = 0; ty < height + tile; ty += tile) {
      for (let tx = 0; tx < width + tile; tx += tile) {
        for (const [gx, gy, deg, gs, op] of MOMOI_REPEAT_GLYPHS) {
          cx.save();
          cx.translate(tx + gx * k, ty + gy * k);
          cx.scale(k, k);
          cx.translate(18, 13);
          cx.rotate((deg * Math.PI) / 180);
          cx.translate(-18, -13);
          cx.scale(gs, gs);
          cx.globalAlpha = op * mult;
          drawMomoiGlyph(cx, ink);
          cx.restore();
        }
      }
    }
    cx.restore();
    return;
  }

  if (mode === "checker") {
    // kiso/ui.css: 14px checkerboard (7x7 squares) in border-strong at 22% light / 30% dark
    const sq = Math.max(4, Math.round(7 * scale));
    cx.save();
    cx.fillStyle = line;
    cx.globalAlpha = isDark ? 0.24 : 0.18;
    for (let row = 0, y = 0; y < height; row++, y += sq) {
      for (let col = 0, x = 0; x < width; col++, x += sq) {
        if ((row + col) % 2 === 0) cx.fillRect(x, y, sq, sq);
      }
    }
    cx.restore();
    return;
  }

  if (mode === "stripes") {
    // kiso/ui.css: repeating-linear-gradient(45deg, bg-strong 0 3px, transparent 3px 64px)
    const step = Math.max(12, Math.round(64 * scale));
    const lw = Math.max(1.2, 3 * scale);
    cx.save();
    cx.strokeStyle = line;
    cx.globalAlpha = (visible ? 1 : 0.35) * 0.45;
    cx.lineWidth = lw;
    for (let x = -height; x < width + height; x += step) {
      cx.beginPath();
      cx.moveTo(x, height);
      cx.lineTo(x + height, 0);
      cx.stroke();
    }
    cx.restore();
    return;
  }

  if (mode === "rings") {
    // kiso/ui.css: repeating-radial-gradient(circle at 0% 0%, bg-strong 0 2px, transparent 2px 72px)
    const step = Math.max(12, Math.round(72 * scale));
    const lw = Math.max(1, 2 * scale);
    const maxR = Math.hypot(width, height) + step;
    cx.save();
    cx.strokeStyle = line;
    cx.globalAlpha = (visible ? 1 : 0.35) * 0.45;
    cx.lineWidth = lw;
    for (let r = step; r < maxR; r += step) {
      cx.beginPath();
      cx.arc(0, 0, r, 0, Math.PI * 2);
      cx.stroke();
    }
    cx.restore();
    return;
  }

  if (mode === "glow") {
    // Exact kiso/ui.css lines 4491-4511: 8-point multi-tone radial accent wash
    const mult = visible ? 0.55 : 0.28;
    const blobs: readonly [number, number, number, string, number][] = [
      [0.06, 0.08, 0.55, ink, 0.48],
      [0.78, 0.14, 0.48, accentSoft, 0.44],
      [0.3, 0.38, 0.52, accentSoft, 0.48],
      [0.92, 0.42, 0.44, ink, 0.42],
      [0.12, 0.64, 0.5, accentSoft, 0.44],
      [0.64, 0.78, 0.48, ink, 0.46],
      [0.88, 0.96, 0.55, accentSoft, 0.44],
      [0.46, 0.1, 0.44, accentSoft, 0.42],
    ];
    const baseR = Math.max(width, height);
    cx.save();
    for (const [fx, fy, fr, col, a] of blobs) {
      const gx = width * fx;
      const gy = height * fy;
      const gr = baseR * fr;
      const g = cx.createRadialGradient(gx, gy, 0, gx, gy, gr);
      g.addColorStop(0, col);
      g.addColorStop(0.72, "transparent");
      g.addColorStop(1, "transparent");
      cx.globalAlpha = (isDark ? a * 0.6 : a) * mult;
      cx.fillStyle = g;
      cx.fillRect(0, 0, width, height);
    }
    cx.restore();
  }
}

export interface BackgroundCanvasProps {
  style?: KisoBackgroundStyle;
  strength?: KisoBackgroundStrength;
  class?: string;
}

/**
 * Full-bleed Kiso background canvas supporting all 20 official `data-background-style`
 * modes (`solid`, `dots`, `grid`, `crosses`, `construction`, `guides`, `fibers`,
 * `hatch`, `masu`, `koshi`, `ajiro`, `weave`, `momoi`, `momoi-repeat`, `enso`, `checker`, `glow`, `stripes`, `rings`, `screentone`).
 */
export function BackgroundCanvas(props: BackgroundCanvasProps) {
  const bgStyle = () => props.style ?? kisoAppearance().background;
  const bgStrength = () => props.strength ?? kisoAppearance().backgroundStrength;

  return (
    <>
      {() => {
        const mode = bgStyle();
        if (mode === "solid") return null;
        if (mode === "enso") {
          const visible = bgStrength() === "visible";
          return (
            <View class={`pointer-events-none absolute inset-0 items-center justify-center overflow-hidden ${props.class ?? ""}`.trim()}>
              <Image
                src={KISO_ENSO_URI}
                class={`object-contain tint-primary ${visible ? "opacity-25" : "opacity-15"}`}
                style={{ width: "65%", height: "65%" }}
              />
            </View>
          );
        }
        return (
          <View class={`pointer-events-none absolute inset-0 overflow-hidden ${props.class ?? ""}`.trim()}>
            <Canvas
              style={{ width: "100%", height: "100%" }}
              draw={(cx, { width, height }) => {
                const isDark = colorScheme() === "dark";
                void kisoThemeOptions();
                const activeMode = bgStyle();
                const visible = bgStrength() === "visible";
                const ink = token("primary");
                const accentSoft = token("link");
                const line = token("border-strong");
                const lineSubtle = token("border");
                drawBackgroundPattern(cx, width, height, activeMode, visible, isDark, ink, accentSoft, line, lineSubtle, 1);
              }}
            />
          </View>
        );
      }}
    </>
  );
}

export interface BackgroundPreviewCanvasProps {
  background: KisoBackgroundStyle;
  strength?: KisoBackgroundStrength;
  accent?: KisoAccent;
  neutral?: KisoNeutral;
  width?: number;
  height?: number;
  class?: string;
}

/** Miniature swatch preview for all 20 Kiso background styles (parity with Kiso Gallery `BackgroundPreview`). */
export function BackgroundPreviewCanvas(props: BackgroundPreviewCanvasProps) {
  const w = props.width ?? 48;
  const h = props.height ?? 34;
  if (props.background === "enso") {
    return (
      <View
        class={`rounded-xs border border-border bg-background items-center justify-center overflow-hidden shrink-0 ${props.class ?? ""}`.trim()}
        style={{ width: w, height: h }}
      >
        <Image src={KISO_ENSO_URI} class="object-contain tint-primary opacity-40" style={{ width: h - 6, height: h - 6 }} />
      </View>
    );
  }
  return (
    <View
      class={`rounded-xs border border-border overflow-hidden shrink-0 ${props.class ?? ""}`.trim()}
      style={{ width: w, height: h }}
    >
      <Canvas
        style={{ width: w, height: h }}
        draw={(cx, { width, height }) => {
          const isDark = colorScheme() === "dark";
          const scheme = isDark ? "dark" : "light";
          const opts = kisoThemeOptions();
          const composed = composeKisoTheme({
            accent: props.accent ?? opts.accent,
            neutral: props.neutral ?? opts.neutral,
          });
          const vars = composed.cssVars[scheme];
          const bg = String(vars.background ?? token("background"));
          const ink = String(vars.primary ?? token("primary"));
          const link = String(vars.link ?? ink);
          const line = String(vars["border-strong"] ?? token("border-strong"));
          const lineSubtle = String(vars.border ?? line);
          cx.fillStyle = bg;
          cx.fillRect(0, 0, width, height);
          const scale = props.background === "momoi-repeat" ? 0.14 : props.background === "momoi" ? 0.16 : 0.35;
          drawBackgroundPattern(
            cx,
            width,
            height,
            props.background,
            (props.strength ?? "visible") === "visible",
            isDark,
            ink,
            link,
            line,
            lineSubtle,
            scale,
          );
        }}
      />
    </View>
  );
}

export interface PanelPreviewCanvasProps {
  border?: KisoBorderStyle;
  corner?: KisoCornerStyle;
  cornerSize?: KisoCornerSize;
  cornerMarks?: KisoCornerMarks;
  markSize?: KisoMarkSize;
  shadow?: KisoShadowStyle;
  background?: KisoBackgroundStyle;
  accent?: KisoAccent;
  neutral?: KisoNeutral;
  width?: number;
  height?: number;
  class?: string;
}

/**
 * Miniature panel geometry preview drawn with the exact same `drawKisoPanelFrame`
 * engine used by live `Card`, `StatGroup`, `Table`, and `AppShell` inset frames.
 */
export function PanelPreviewCanvas(props: PanelPreviewCanvasProps) {
  const w = props.width ?? 48;
  const h = props.height ?? 34;
  return (
    <View
      class={`rounded-xs overflow-hidden shrink-0 ${props.class ?? ""}`.trim()}
      style={{ width: w, height: h }}
    >
      <Canvas
        style={{ width: w, height: h }}
        draw={(cx, { width, height }) => {
          const isDark = colorScheme() === "dark";
          const scheme = isDark ? "dark" : "light";
          const opts = kisoThemeOptions();
          const composed = composeKisoTheme({
            accent: props.accent ?? opts.accent,
            neutral: props.neutral ?? opts.neutral,
          });
          const vars = composed.cssVars[scheme];
          const bg = String(vars.background ?? token("background"));
          const card = String(vars.card ?? token("card"));
          const fg = String(vars.foreground ?? token("foreground"));
          const mutedFg = String(vars["muted-foreground"] ?? token("muted-foreground"));
          const borderColor = String(vars["border-strong"] ?? token("border-strong"));
          const borderSubtle = String(vars.border ?? borderColor);
          const primary = String(vars.primary ?? token("primary"));
          const link = String(vars.link ?? primary);
          const shadowContact = String(vars["shadow-contact"] ?? borderColor);
          const cornerMark = String(vars["corner-mark"] ?? fg);

          cx.fillStyle = bg;
          cx.fillRect(0, 0, width, height);
          if (props.background && props.background !== "solid") {
            const bgScale = props.background === "momoi-repeat" ? 0.14 : 0.34;
            drawBackgroundPattern(cx, width, height, props.background, true, isDark, primary, link, borderColor, borderSubtle, bgScale);
          }

          const padX = Math.round(width * 0.17);
          const padY = Math.round(height * 0.2);
          const pw = width - padX * 2;
          const ph = height - padY * 2;

          drawKisoPanelFrame(cx, {
            x: padX,
            y: padY,
            w: pw,
            h: ph,
            border: props.border ?? "solid",
            corner: props.corner ?? "square",
            cornerSize: props.cornerSize ?? "medium",
            cornerMarks: props.cornerMarks ?? "none",
            markSize: props.markSize ?? "medium",
            shadow: props.shadow ?? "none",
            panelFill: "solid",
            cardColor: card,
            borderColor,
            borderStrongColor: fg,
            fgColor: fg,
            cornerMarkColor: cornerMark,
            shadowContactColor: shadowContact,
            geomScale: 0.45,
          });

          cx.save();
          cx.fillStyle = props.accent ? primary : fg;
          cx.globalAlpha = 0.78;
          cx.fillRect(padX + 5, padY + 6, Math.max(6, Math.round(pw * 0.54)), 2.2);
          cx.fillStyle = mutedFg;
          cx.globalAlpha = 0.65;
          cx.fillRect(padX + 5, padY + 11, Math.max(4, Math.round(pw * 0.36)), 1.8);
          cx.restore();
        }}
      />
    </View>
  );
}

export interface CornerMarksProps {
  style?: "bracket" | "crop" | "pixel" | "chamfer" | KisoCornerMarks;
  size?: number;
  class?: string;
}

/** Standalone corner marks overlay component. */
export function CornerMarks(props: CornerMarksProps) {
  const variant = () => props.style ?? "brackets";
  const sz = () => props.size ?? 8;
  return (
    <View class={`pointer-events-none absolute -inset-2 ${props.class ?? ""}`.trim()}>
      <Canvas
        style={{ width: "100%", height: "100%" }}
        draw={(cx, { width, height }) => {
          void colorScheme();
          void kisoThemeOptions();
          const v = variant();
          const mark: KisoCornerMarks =
            v === "bracket" || v === "brackets"
              ? "brackets"
              : v === "ticks" || v === "crop"
                ? "ticks"
                : v === "arcs"
                  ? "arcs"
                  : v === "diagonal"
                    ? "diagonal"
                    : "brackets";
          const pad = 8;
          const pw = width - pad * 2;
          const ph = height - pad * 2;
          if (pw <= 2 || ph <= 2) return;
          const s = sz();
          const markSize: KisoMarkSize = s <= 5 ? "small" : s >= 9 ? "large" : "medium";
          drawKisoPanelFrame(cx, {
            x: pad,
            y: pad,
            w: pw,
            h: ph,
            border: "solid",
            corner: "square",
            cornerSize: "medium",
            cornerMarks: mark,
            markSize,
            shadow: "none",
            panelFill: "solid",
            cardColor: "transparent",
            borderColor: "transparent",
            borderStrongColor: "transparent",
            fgColor: token("foreground"),
            cornerMarkColor: token("corner-mark"),
            shadowContactColor: "transparent",
            geomScale: 1,
          });
        }}
      />
    </View>
  );
}

export interface PanelShadowProps {
  offset?: number;
  tone?: "hairline" | "manga";
  children?: JSX.Element;
  class?: string;
}

/** Offset panel shadow layer supporting architectural / manga hard drop shadows. */
export function PanelShadow(props: PanelShadowProps) {
  const mode = () => props.tone ?? (kisoAppearance().borders === "manga" ? "manga" : "hairline");
  const offset = () => props.offset ?? (mode() === "manga" ? 4 : 3);
  return (
    <View class={`relative ${props.class ?? ""}`.trim()}>
      <View
        class={`pointer-events-none absolute inset-0 ${mode() === "manga" ? "bg-foreground" : "bg-shadow-contact"}`}
        style={{ transform: [{ translateX: offset() }, { translateY: offset() }] }}
      />
      <View class="relative">{props.children}</View>
    </View>
  );
}

export interface HatchProps {
  spacing?: number;
  height?: number;
  class?: string;
  children?: JSX.Element;
}

/** 45-degree blueprint drafting hatch surface painted natively via `<Canvas>` + `token("hatch")`. */
export function Hatch(props: HatchProps) {
  const step = props.spacing ?? 8;
  return (
    <View class={`relative overflow-hidden ${props.class ?? ""}`.trim()} style={props.height ? { height: props.height } : undefined}>
      <Canvas
        class="pointer-events-none absolute inset-0 w-full h-full"
        draw={(cx, { width, height }) => {
          void colorScheme();
          void kisoThemeOptions();
          cx.strokeStyle = token("hatch");
          cx.lineWidth = 1;
          cx.beginPath();
          for (let x = -height; x < width + height; x += step) {
            cx.moveTo(x, height);
            cx.lineTo(x + height, 0);
          }
          cx.stroke();
        }}
      />
      <View class="relative">{props.children}</View>
    </View>
  );
}

export type LoudSeverity = "info" | "success" | "warning" | "error";

function loudMarkSvg(shape: string, mark: string): string {
  return svgDataUri(
    '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24">' +
      '<mask id="m" maskUnits="userSpaceOnUse" x="0" y="0" width="24" height="24">' +
      '<rect width="24" height="24" fill="white"/>' +
      `<g fill="none" stroke="black" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">${mark}</g>` +
      "</mask>" +
      `<g mask="url(#m)" fill="#000000" stroke="#000000" stroke-width="1.5" stroke-linejoin="round">${shape}</g>` +
      "</svg>",
  );
}

const LOUD_MARK_SVGS: Record<LoudSeverity, string> = {
  error: loudMarkSvg(
    '<circle cx="12" cy="12" r="10"/>',
    '<path d="M12 7.5v5"/><path d="M12 16.5h.01"/>',
  ),
  warning: loudMarkSvg(
    '<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3"/>',
    '<path d="M12 9v4"/><path d="M12 17h.01"/>',
  ),
  info: loudMarkSvg(
    '<circle cx="12" cy="12" r="10"/>',
    '<path d="M12 16.5v-5"/><path d="M12 7.5h.01"/>',
  ),
  success: loudMarkSvg(
    '<circle cx="12" cy="12" r="10"/>',
    '<path d="m8 12 3 3 5-5.5"/>',
  ),
};

const LOUD_MARK_TINT: Record<LoudSeverity, string> = {
  error: "tint-danger-solid-foreground",
  warning: "tint-warning-solid-foreground",
  info: "tint-info-solid-foreground",
  success: "tint-success-solid-foreground",
};

export interface LoudMarkProps {
  variant: LoudSeverity;
  size?: number;
  pulse?: boolean;
  class?: string;
}

/** High-emphasis status emblem used in loud Kiso alerts (parity with `kiso-react` `LoudMark`). */
export function LoudMark(props: LoudMarkProps) {
  const size = props.size ?? 20;
  const scale = createAnimatedValue(1);
  if (props.pulse && !reduceMotion()) {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(scale, { toValue: 1.14, duration: 480, easing: Easing.out(Easing.cubic) }),
        Animated.timing(scale, { toValue: 1, duration: 480, easing: Easing.inOut(Easing.cubic) }),
        Animated.delay(640),
      ]),
    );
    loop.start();
    cleanup(() => loop.stop());
  }
  return (
    <View style={props.pulse ? { transform: [{ scale }] } : undefined}>
      <Image
        src={LOUD_MARK_SVGS[props.variant]}
        class={`${LOUD_MARK_TINT[props.variant]} ${props.class ?? ""}`.trim()}
        style={{ width: size, height: size }}
      />
    </View>
  );
}
