import { Animated, Canvas, cleanup, createAnimatedValue, Easing, Image, reduceMotion, signal, token, View, type JSX } from "nsh";
import { svgDataUri } from "../icons";

export type KisoCornerStyle = "square" | "rounded" | "chamfer" | "pixel" | "bracket";
export type KisoBorderStyle = "hairline" | "manga" | "brush";

export interface KisoAppearanceState {
  corners: KisoCornerStyle;
  borders: KisoBorderStyle;
  hatch: boolean;
}

const appearanceState = signal<KisoAppearanceState>({
  corners: "square",
  borders: "hairline",
  hatch: false,
});

/** Reactive accessor for Kiso's global visual appearance axes (corners, borders, hatch). */
export const kisoAppearance = () => appearanceState();

/** Updates one or more Kiso visual appearance axes at runtime. */
export function setKisoAppearance(patch: Partial<KisoAppearanceState>): KisoAppearanceState {
  const next = { ...appearanceState(), ...patch };
  appearanceState.set(next);
  return next;
}

export interface CornerMarksProps {
  style?: "bracket" | "crop" | "pixel" | "chamfer";
  size?: number;
  class?: string;
}

/**
 * Draws Kiso's four-corner registration / bracket / chamfer marks over a
 * positioned surface using `--corner-mark`.
 */
export function CornerMarks(props: CornerMarksProps) {
  const variant = () => props.style ?? "bracket";
  const sz = props.size ?? 8;

  if (variant() === "chamfer") {
    return (
      <View class={`pointer-events-none absolute inset-0 ${props.class ?? ""}`.trim()}>
        <Canvas
          class="flex-1 w-full h-full"
          draw={(cx, { width, height }) => {
            const c = sz;
            cx.strokeStyle = token("corner-mark");
            cx.lineWidth = 1.5;
            cx.beginPath();
            cx.moveTo(0, c);
            cx.lineTo(c, 0);
            cx.moveTo(width - c, 0);
            cx.lineTo(width, c);
            cx.moveTo(width, height - c);
            cx.lineTo(width - c, height);
            cx.moveTo(c, height);
            cx.lineTo(0, height - c);
            cx.stroke();
          }}
        />
      </View>
    );
  }

  if (variant() === "pixel") {
    const pxSize = Math.max(4, Math.round(sz / 2));
    return (
      <View class={`pointer-events-none absolute inset-0 ${props.class ?? ""}`.trim()}>
        <View class="absolute top-0 left-0 bg-corner-mark" style={{ width: pxSize, height: pxSize }} />
        <View class="absolute top-0 right-0 bg-corner-mark" style={{ width: pxSize, height: pxSize }} />
        <View class="absolute bottom-0 left-0 bg-corner-mark" style={{ width: pxSize, height: pxSize }} />
        <View class="absolute bottom-0 right-0 bg-corner-mark" style={{ width: pxSize, height: pxSize }} />
      </View>
    );
  }

  // Bracket / crop registration ticks
  return (
    <View class={`pointer-events-none absolute inset-0 ${props.class ?? ""}`.trim()}>
      <View class="absolute top-0 left-0 border-t-2 border-l-2 border-corner-mark" style={{ width: sz, height: sz }} />
      <View class="absolute top-0 right-0 border-t-2 border-r-2 border-corner-mark" style={{ width: sz, height: sz }} />
      <View class="absolute bottom-0 left-0 border-b-2 border-l-2 border-corner-mark" style={{ width: sz, height: sz }} />
      <View class="absolute bottom-0 right-0 border-b-2 border-r-2 border-corner-mark" style={{ width: sz, height: sz }} />
    </View>
  );
}

export interface PanelShadowProps {
  /** Offset distance in points (default `3` for manga, `2` for subtle). */
  offset?: number;
  tone?: "hairline" | "manga";
  children?: JSX.Element;
  class?: string;
}

/**
 * Kiso offset panel shadow layer supporting crisp architectural / manga hard
 * drop shadows without distorting inner content or borders.
 */
export function PanelShadow(props: PanelShadowProps) {
  const mode = () => props.tone ?? (kisoAppearance().borders === "manga" ? "manga" : "hairline");
  const offset = props.offset ?? (mode() === "manga" ? 4 : 2);
  return (
    <View class={`relative ${props.class ?? ""}`.trim()}>
      <View
        class={`pointer-events-none absolute inset-0 ${mode() === "manga" ? "bg-foreground" : "bg-shadow-contact"}`}
        style={{ transform: [{ translateX: offset }, { translateY: offset }] }}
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
  /** Pulses the emblem gently (`scale 1 → 1.14 → 1`), disabled automatically when `reduceMotion()` is active. */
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
