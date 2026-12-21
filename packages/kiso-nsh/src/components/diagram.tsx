import { Canvas, Scroll, signal, Text, token, View, type JSX } from "nsh";
import { Icon, type KisoIconName } from "../icons";
import { StatusBadge } from "./badge";

export type DiagramKind = "route" | "service" | "repository" | "image" | "database";
export type DiagramStatus = "running" | "stopped" | "failed";
export type DiagramDirection = "right" | "down";
export type DiagramBackground = "solid" | "dots" | "grid";
export type DiagramEdgeLine = "solid" | "dashed" | "dotted";
export type DiagramEdgeTone = "neutral" | "success" | "danger";

export interface DiagramNode {
  id: string;
  label: string;
  subtitle?: string;
  /** Stage index (`row` when `direction="down"`, `column` when `direction="right"`). */
  column: number;
  /** Semantic Kiso node kind supplying default icon, label, and accent rail. */
  kind?: DiagramKind;
  /** Optional custom eyebrow label overriding `kind` label (e.g. `"Cache"`). */
  kindLabel?: string;
  /** Optional custom Lucide icon overriding `kind` icon (e.g. `"zap"`). */
  icon?: KisoIconName;
  /** Emphasizes the primary focal node with accent border/rail. */
  accent?: boolean;
  /** Non-running status dashes the frame and adds a Kiso `StatusBadge`. */
  status?: DiagramStatus;
  /** Legacy tone override (still supported for backward compatibility). */
  tone?: "default" | "accent" | "success" | "warning" | "danger";
}

export interface DiagramEdge {
  /** Source node id or array of source node ids (fan-in). */
  from: string | readonly string[];
  to: string;
  label?: string;
  line?: DiagramEdgeLine;
  tone?: DiagramEdgeTone;
}

export interface DiagramProps {
  nodes: readonly DiagramNode[];
  edges: readonly DiagramEdge[];
  /** `"right"` (default) lays stages left-to-right; `"down"` lays stages top-to-bottom. */
  direction?: DiagramDirection;
  /** Canvas background pattern (`"dots"` default, matching Kiso React). */
  background?: DiagramBackground;
  accessibilityLabel?: string;
  class?: string;
}

interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

const KIND_META: Record<DiagramKind, { label: string; icon: KisoIconName; rail: string; iconTone: "muted" | "primary" | "info" }> = {
  route: { label: "Route", icon: "route", rail: "bg-border-strong", iconTone: "muted" },
  service: { label: "Service", icon: "server", rail: "bg-primary", iconTone: "primary" },
  repository: { label: "Git repository", icon: "git-branch", rail: "bg-primary", iconTone: "primary" },
  image: { label: "Container image", icon: "container", rail: "bg-primary", iconTone: "primary" },
  database: { label: "Database", icon: "database", rail: "bg-info", iconTone: "info" },
};

function drawArrowhead(
  cx: Parameters<NonNullable<Parameters<typeof Canvas>[0]["draw"]>>[0],
  x: number,
  y: number,
  angle: number,
  color: string,
) {
  const len = 8;
  const spread = 4.2;
  cx.save();
  cx.translate(x, y);
  cx.rotate(angle);
  cx.beginPath();
  cx.moveTo(0, 0);
  cx.lineTo(-len, -spread);
  cx.lineTo(-len, spread);
  cx.closePath();
  cx.fillStyle = color;
  cx.fill();
  cx.restore();
}

function drawRoundedPolyline(
  cx: Parameters<NonNullable<Parameters<typeof Canvas>[0]["draw"]>>[0],
  pts: readonly [number, number][],
  radius = 8,
) {
  if (pts.length < 2) return;
  cx.beginPath();
  cx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length - 1; i += 1) {
    const prev = pts[i - 1];
    const curr = pts[i];
    const next = pts[i + 1];
    const d1 = Math.hypot(curr[0] - prev[0], curr[1] - prev[1]);
    const d2 = Math.hypot(next[0] - curr[0], next[1] - curr[1]);
    const r = Math.min(radius, d1 * 0.45, d2 * 0.45);
    if (r < 1) {
      cx.lineTo(curr[0], curr[1]);
      continue;
    }
    const p1x = curr[0] - ((curr[0] - prev[0]) / d1) * r;
    const p1y = curr[1] - ((curr[1] - prev[1]) / d1) * r;
    const p2x = curr[0] + ((next[0] - curr[0]) / d2) * r;
    const p2y = curr[1] + ((next[1] - curr[1]) / d2) * r;
    cx.lineTo(p1x, p1y);
    cx.quadraticCurveTo(curr[0], curr[1], p2x, p2y);
  }
  const last = pts[pts.length - 1];
  cx.lineTo(last[0], last[1]);
  cx.stroke();
}

function drawLabelPill(
  cx: Parameters<NonNullable<Parameters<typeof Canvas>[0]["draw"]>>[0],
  x: number,
  y: number,
  text: string,
  tone: DiagramEdgeTone,
) {
  cx.save();
  cx.font = "11px monospace";
  const padX = 6;
  const h = 18;
  const w = Math.max(24, cx.measureText(text).width + padX * 2);
  const rx = x - w / 2;
  const ry = y - h / 2;
  const r = 4;

  cx.beginPath();
  cx.moveTo(rx + r, ry);
  cx.lineTo(rx + w - r, ry);
  cx.quadraticCurveTo(rx + w, ry, rx + w, ry + r);
  cx.lineTo(rx + w, ry + h - r);
  cx.quadraticCurveTo(rx + w, ry + h, rx + w - r, ry + h);
  cx.lineTo(rx + r, ry + h);
  cx.quadraticCurveTo(rx, ry + h, rx, ry + h - r);
  cx.lineTo(rx, ry + r);
  cx.quadraticCurveTo(rx, ry, rx + r, ry);
  cx.closePath();

  cx.fillStyle = tone === "danger" ? token("danger-surface") : tone === "success" ? token("success-surface") : token("card");
  cx.fill();
  cx.strokeStyle = tone === "danger" ? token("danger-border") : tone === "success" ? token("success-border") : token("border");
  cx.lineWidth = 1;
  cx.stroke();

  cx.fillStyle = tone === "danger" ? token("danger") : tone === "success" ? token("success") : token("muted-foreground");
  cx.textAlign = "center";
  cx.textBaseline = "middle";
  cx.fillText(text, x, y + 0.5);
  cx.restore();
}

/**
 * Directional architecture diagram with real routed `<Canvas>` vector edges,
 * arrowheads, dashed/dotted connectors, pill labels, dot-grid background, and
 * typed Kiso node cards (matching `@momoi-labs/kiso-react` `Diagram`).
 */
export function Diagram(props: DiagramProps) {
  const direction = () => props.direction ?? "right";
  const background = () => props.background ?? "dots";

  // Plain mutable maps for layout measurements (zero per-pixel reactive thrashing)
  const stageBoxes = new Map<number, Box>();
  const nodeLocalBoxes = new Map<string, { stage: number; box: Box }>();
  const drawTick = signal(0);
  let pendingTimer: ReturnType<typeof setTimeout> | null = null;

  const scheduleRedraw = () => {
    if (pendingTimer) return;
    pendingTimer = setTimeout(() => {
      pendingTimer = null;
      drawTick.set(drawTick() + 1);
    }, 16);
  };

  const recordStage = (stage: number, b: Box) => {
    const prev = stageBoxes.get(stage);
    if (prev && Math.abs(prev.x - b.x) < 0.5 && Math.abs(prev.y - b.y) < 0.5 && Math.abs(prev.w - b.w) < 0.5 && Math.abs(prev.h - b.h) < 0.5) {
      return;
    }
    stageBoxes.set(stage, b);
    scheduleRedraw();
  };

  const recordNode = (id: string, stage: number, b: Box) => {
    const prev = nodeLocalBoxes.get(id)?.box;
    if (prev && Math.abs(prev.x - b.x) < 0.5 && Math.abs(prev.y - b.y) < 0.5 && Math.abs(prev.w - b.w) < 0.5 && Math.abs(prev.h - b.h) < 0.5) {
      return;
    }
    nodeLocalBoxes.set(id, { stage, box: b });
    scheduleRedraw();
  };

  const resolvedBox = (id: string): Box | null => {
    const entry = nodeLocalBoxes.get(id);
    if (!entry) return null;
    const stageBox = stageBoxes.get(entry.stage);
    if (!stageBox) return entry.box;
    return {
      x: stageBox.x + entry.box.x,
      y: stageBox.y + entry.box.y,
      w: entry.box.w,
      h: entry.box.h,
    };
  };

  const stages = () => {
    const map = new Map<number, DiagramNode[]>();
    for (const node of props.nodes) {
      const list = map.get(node.column) ?? [];
      list.push(node);
      map.set(node.column, list);
    }
    return [...map.entries()].sort((a, b) => a[0] - b[0]);
  };

  const renderNodeCard = (node: DiagramNode, stage: number): JSX.Element => {
    const meta = node.kind ? KIND_META[node.kind] : undefined;
    const iconName = node.icon ?? meta?.icon;
    const kindLabel = node.kindLabel ?? meta?.label;
    const isFailed = node.status === "failed" || node.tone === "danger";
    const isStopped = node.status === "stopped";
    const isAccent = node.accent || node.tone === "accent";

    const borderClass = isFailed
      ? "border-danger-border border-dashed bg-card"
      : isAccent
        ? "border-primary bg-card"
        : node.tone === "success"
          ? "border-success-border bg-card"
          : node.tone === "warning"
            ? "border-warning-border bg-card"
            : "border-border bg-card";

    const railClass = isFailed
      ? "bg-danger"
      : isAccent
        ? "bg-primary"
        : meta?.rail ?? (node.tone === "success" ? "bg-success" : "bg-border-strong");

    const lines = node.subtitle ? node.subtitle.split("\n") : [];

    return (
      <View
        onLayout={(e) =>
          recordNode(node.id, stage, {
            x: e.bounds.origin.x,
            y: e.bounds.origin.y,
            w: e.bounds.size.width,
            h: e.bounds.size.height,
          })
        }
        class={`relative rounded-(--radius-surface) border overflow-hidden shadow-xs min-w-[188px] max-w-[260px] ${borderClass}`}
      >
        <View class={`absolute left-0 top-0 bottom-0 w-1 ${railClass}`} />
        <View class="pl-3.5 pr-3 py-2.5 gap-1">
          {kindLabel || isFailed || isStopped ? (
            <View class="flex-row items-center justify-between gap-2">
              <View class="flex-row items-center gap-1.5 min-w-0">
                {iconName ? (
                  <Icon
                    name={iconName}
                    size={13}
                    tone={isFailed ? "danger" : isAccent ? "primary" : meta?.iconTone ?? "muted"}
                  />
                ) : null}
                {kindLabel ? (
                  <Text class="text-[11px] font-medium text-muted-foreground truncate">{kindLabel}</Text>
                ) : null}
              </View>
              {isFailed ? (
                <StatusBadge tone="danger">Failed</StatusBadge>
              ) : isStopped ? (
                <StatusBadge tone="neutral">Stopped</StatusBadge>
              ) : null}
            </View>
          ) : null}
          <Text class="text-sm font-semibold text-foreground">{node.label}</Text>
          {lines.map((line) => (
            <Text class="text-xs font-mono text-muted-foreground">{line}</Text>
          ))}
        </View>
      </View>
    );
  };

  return (
    <Scroll horizontal fadingEdgeLength={16} class={`w-full ${props.class ?? ""}`.trim()} contentClass="min-w-full">
      <View
        accessibilityLabel={props.accessibilityLabel ?? "Architecture diagram"}
        class="relative w-full min-w-[460px] rounded-(--radius-surface) border border-border bg-surface overflow-hidden"
      >
        <Canvas
          class="absolute inset-0"
          style={{ width: "100%", height: "100%" }}
          draw={(cx, { width, height }) => {
            // Subscribe to layout updates
            void drawTick();

            // 1. Subtle background dot / grid pattern matching Kiso Diagram
            const bg = background();
            if (bg === "dots") {
              cx.fillStyle = token("border");
              const step = 16;
              for (let y = 12; y < height; y += step) {
                for (let x = 12; x < width; x += step) {
                  cx.fillRect(x, y, 1.5, 1.5);
                }
              }
            } else if (bg === "grid") {
              cx.strokeStyle = token("border");
              cx.lineWidth = 0.5;
              const step = 20;
              for (let x = step; x < width; x += step) {
                cx.beginPath();
                cx.moveTo(x, 0);
                cx.lineTo(x, height);
                cx.stroke();
              }
              for (let y = step; y < height; y += step) {
                cx.beginPath();
                cx.moveTo(0, y);
                cx.lineTo(width, y);
                cx.stroke();
              }
            }

            // 2. Expand fan-in edges & group ports per node side to prevent overlap
            const expanded: { from: string; to: string; label?: string; line: DiagramEdgeLine; tone: DiagramEdgeTone }[] = [];
            for (const edge of props.edges) {
              const sources = Array.isArray(edge.from) ? edge.from : [edge.from];
              sources.forEach((src, sIdx) => {
                expanded.push({
                  from: src,
                  to: edge.to,
                  label: sIdx === 0 ? edge.label : undefined,
                  line: edge.line ?? "solid",
                  tone: edge.tone ?? "neutral",
                });
              });
            }

            const outCounts = new Map<string, number>();
            const inCounts = new Map<string, number>();
            for (const e of expanded) {
              outCounts.set(e.from, (outCounts.get(e.from) ?? 0) + 1);
              inCounts.set(e.to, (inCounts.get(e.to) ?? 0) + 1);
            }
            const outSeen = new Map<string, number>();
            const inSeen = new Map<string, number>();

            const isDown = direction() === "down";
            const labelQueue: { x: number; y: number; text: string; tone: DiagramEdgeTone }[] = [];

            // 3. Draw routed orthogonal rounded connectors
            expanded.forEach((e, idx) => {
              const a = resolvedBox(e.from);
              const b = resolvedBox(e.to);
              if (!a || !b) return;

              const oi = outSeen.get(e.from) ?? 0;
              outSeen.set(e.from, oi + 1);
              const oc = outCounts.get(e.from) ?? 1;

              const ii = inSeen.get(e.to) ?? 0;
              inSeen.set(e.to, ii + 1);
              const ic = inCounts.get(e.to) ?? 1;

              const strokeColor =
                e.tone === "danger"
                  ? token("danger")
                  : e.tone === "success"
                    ? token("success")
                    : token("border-strong");

              cx.save();
              cx.strokeStyle = strokeColor;
              cx.lineWidth = e.tone === "danger" ? 1.75 : 1.5;
              if (e.line === "dashed") cx.setLineDash([6, 4]);
              else if (e.line === "dotted") cx.setLineDash([2.5, 3.5]);
              else cx.setLineDash([]);

              let pts: [number, number][];
              let labelX = 0;
              let labelY = 0;
              let endAngle = 0;

              if (isDown) {
                const startX = a.x + (a.w * (oi + 1)) / (oc + 1);
                const startY = a.y + a.h;
                const endX = b.x + (b.w * (ii + 1)) / (ic + 1);
                const endY = b.y - 1;
                const dy = endY - startY;

                // Check if jumping over an intermediate stage (e.g. route -> web across image)
                const skipsStage = dy > 110;
                if (skipsStage) {
                  // Route cleanly along the outer left/right gutter without crossing middle card
                  const goLeft = startX <= width / 2;
                  const gutterX = goLeft
                    ? Math.max(16, Math.min(a.x, b.x) - 24)
                    : Math.min(width - 16, Math.max(a.x + a.w, b.x + b.w) + 24);
                  const stepOut = startY + 18;
                  const stepIn = endY - 22;
                  pts = [
                    [startX, startY],
                    [startX, stepOut],
                    [gutterX, stepOut],
                    [gutterX, stepIn],
                    [endX, stepIn],
                    [endX, endY - 4],
                  ];
                  labelX = gutterX;
                  labelY = (stepOut + stepIn) / 2;
                } else {
                  // Spread horizontal connector lanes so crossing edges & pills stay cleanly separated
                  const laneFraction = 0.28 + ((idx % 3) * 0.22);
                  const midY = startY + dy * laneFraction;
                  pts =
                    Math.abs(startX - endX) < 3
                      ? [
                          [startX, startY],
                          [endX, endY - 4],
                        ]
                      : [
                          [startX, startY],
                          [startX, midY],
                          [endX, midY],
                          [endX, endY - 4],
                        ];
                  labelX = Math.abs(startX - endX) < 3 ? startX : startX + (endX - startX) * (e.tone === "danger" ? 0.62 : 0.42);
                  labelY = Math.abs(startX - endX) < 3 ? (startY + endY) / 2 : midY;
                }
                endAngle = Math.PI / 2;
                drawRoundedPolyline(cx, pts, 8);
                cx.setLineDash([]);
                drawArrowhead(cx, endX, endY, endAngle, strokeColor);
              } else {
                const startX = a.x + a.w;
                const startY = a.y + (a.h * (oi + 1)) / (oc + 1);
                const endX = b.x - 1;
                const endY = b.y + (b.h * (ii + 1)) / (ic + 1);
                const dx = endX - startX;
                const midX = startX + dx * (0.5 + ((idx % 3) - 1) * 0.06);
                pts =
                  Math.abs(startY - endY) < 3
                    ? [
                        [startX, startY],
                        [endX - 4, endY],
                      ]
                    : [
                        [startX, startY],
                        [midX, startY],
                        [midX, endY],
                        [endX - 4, endY],
                      ];
                labelX = Math.abs(startY - endY) < 3 ? (startX + endX) / 2 : midX;
                labelY = Math.abs(startY - endY) < 3 ? startY - 11 : (startY + endY) / 2;
                endAngle = 0;
                drawRoundedPolyline(cx, pts, 8);
                cx.setLineDash([]);
                drawArrowhead(cx, endX, endY, endAngle, strokeColor);
              }

              cx.restore();

              if (e.label) {
                labelQueue.push({ x: labelX, y: labelY, text: e.label, tone: e.tone });
              }
            });

            // 4. Draw all pill labels on top of connector strokes
            for (const lbl of labelQueue) {
              drawLabelPill(cx, lbl.x, lbl.y, lbl.text, lbl.tone);
            }
          }}
        />

        <View
          class={
            direction() === "down"
              ? "p-8 gap-12 items-center w-full"
              : "p-6 flex-row items-center justify-center gap-14 w-full"
          }
        >
          {stages().map(([stage, list]) => (
            <View
              accessibilityLabel={`Stage ${stage}`}
              onLayout={(e) =>
                recordStage(stage, {
                  x: e.bounds.origin.x,
                  y: e.bounds.origin.y,
                  w: e.bounds.size.width,
                  h: e.bounds.size.height,
                })
              }
              class={direction() === "down" ? "flex-row flex-wrap items-stretch justify-center gap-10" : "gap-5"}
            >
              {list.map((node) => renderNodeCard(node, stage))}
            </View>
          ))}
        </View>
      </View>
    </Scroll>
  );
}
