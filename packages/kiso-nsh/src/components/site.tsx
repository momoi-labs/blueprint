import { cleanup, createMotion, keymap, signal, Text, View, type JSX } from "nsh";
import { BrandMark, type BrandMarkProps } from "../brand-mark";
import { kisoFonts } from "../fonts";
import { Icon, type KisoIconName } from "../icons";
import { safeAreaClass } from "../platform";
import { Button, IconButton } from "./button";

export interface SiteSectionProps {
  tone?: "background" | "surface" | "accent";
  head?: JSX.Element;
  foot?: JSX.Element;
  children?: JSX.Element;
  class?: string;
}

const SECTION_BG = {
  background: "bg-background",
  surface: "bg-surface",
  accent: "bg-accent-surface",
} as const;

/** Full-width marketing / documentation band with consistent max-width container. */
export function SiteSection(props: SiteSectionProps) {
  return (
    <View class={`w-full border-b border-border ${SECTION_BG[props.tone ?? "background"]} ${props.class ?? ""}`.trim()}>
      <View class="w-full max-w-[1120px] self-center px-6 py-10 gap-6">
        {props.head}
        {props.children}
        {props.foot}
      </View>
    </View>
  );
}

export interface SiteHeadingProps {
  eyebrow?: string;
  title: string;
  description?: string;
  actions?: JSX.Element;
  class?: string;
}

/** Editorial section heading with eyebrow, display title, description, and actions. */
export function SiteHeading(props: SiteHeadingProps) {
  return (
    <View class={`gap-2 ${props.class ?? ""}`.trim()}>
      {props.eyebrow ? (
        <Text class="text-xs font-mono font-semibold text-primary">{props.eyebrow.toUpperCase()}</Text>
      ) : null}
      <Text class="text-3xl font-semibold text-foreground" style={{ fontFamily: kisoFonts.heading }}>
        {props.title}
      </Text>
      {props.description ? <Text class="text-base text-muted-foreground max-w-[640px]">{props.description}</Text> : null}
      {props.actions ? <View class="flex-row flex-wrap items-center gap-2 pt-2">{props.actions}</View> : null}
    </View>
  );
}

export interface SiteHeaderProps {
  brand: BrandMarkProps;
  links?: JSX.Element;
  actions?: JSX.Element;
  class?: string;
}

/** Site top navigation bar with safe-area top padding. */
export function SiteHeader(props: SiteHeaderProps) {
  return (
    <View class={`w-full border-b border-border bg-surface ${safeAreaClass(["top"])} ${props.class ?? ""}`.trim()}>
      <View class="h-14 w-full max-w-[1120px] self-center px-6 flex-row items-center justify-between gap-4">
        <BrandMark {...props.brand} />
        <View class="flex-row items-center gap-4">{props.links}</View>
        <View class="flex-row items-center gap-2">{props.actions}</View>
      </View>
    </View>
  );
}

export interface SiteFooterProps {
  start?: JSX.Element | string;
  end?: JSX.Element | string;
  class?: string;
}

/** Closing footer line with start and end slots. */
export function SiteFooter(props: SiteFooterProps) {
  return (
    <View class={`w-full border-t border-border bg-surface ${safeAreaClass(["bottom"])} ${props.class ?? ""}`.trim()}>
      <View class="w-full max-w-[1120px] self-center px-6 py-4 flex-row flex-wrap items-center justify-between gap-3">
        {typeof props.start === "string" ? <Text class="text-xs text-muted-foreground">{props.start}</Text> : props.start}
        {typeof props.end === "string" ? <Text class="text-xs text-muted-foreground">{props.end}</Text> : props.end}
      </View>
    </View>
  );
}

export interface FeatureItem {
  title: string;
  detail: string;
  icon?: KisoIconName;
}

/** Joined hairline cells displaying short product facts side by side. */
export function FeatureGrid(props: { items: readonly FeatureItem[]; class?: string }) {
  return (
    <View class={`flex-row flex-wrap border-t border-l border-border ${props.class ?? ""}`.trim()}>
      {props.items.map((item) => (
        <View class="flex-1 min-w-[220px] p-4 border-r border-b border-border bg-card gap-1.5">
          {item.icon ? <Icon name={item.icon} size={16} tone="primary" /> : null}
          <Text class="text-base font-semibold text-foreground">{item.title}</Text>
          <Text class="text-sm text-muted-foreground">{item.detail}</Text>
        </View>
      ))}
    </View>
  );
}

/** Vertical list of lead + detail facts. */
export function FeatureList(props: { items: readonly FeatureItem[]; class?: string }) {
  return (
    <View class={`gap-3 ${props.class ?? ""}`.trim()}>
      {props.items.map((item) => (
        <View class="flex-row items-start gap-2.5">
          {item.icon ? (
            <View class="pt-0.5 shrink-0">
              <Icon name={item.icon} size={15} tone="primary" />
            </View>
          ) : null}
          <View class="flex-1 min-w-0 gap-0.5">
            <Text class="text-sm font-semibold text-foreground">{item.title}</Text>
            <Text class="text-sm text-muted-foreground">{item.detail}</Text>
          </View>
        </View>
      ))}
    </View>
  );
}

export interface WindowFrameProps {
  title?: string;
  kind?: "window" | "terminal";
  children?: JSX.Element;
  class?: string;
}

/** Window or terminal chrome framing a product showcase. */
export function WindowFrame(props: WindowFrameProps) {
  return (
    <View class={`border border-border bg-card rounded-(--radius) overflow-hidden shadow-md ${props.class ?? ""}`.trim()}>
      <View class="h-8 px-3 border-b border-border bg-surface flex-row items-center gap-2">
        <View class="flex-row items-center gap-1.5">
          <View class="w-2.5 h-2.5 rounded-full bg-border-strong" />
          <View class="w-2.5 h-2.5 rounded-full bg-border-strong" />
          <View class="w-2.5 h-2.5 rounded-full bg-border-strong" />
        </View>
        {props.title ? (
          <Text class={`text-xs text-muted-foreground ml-2 truncate ${props.kind === "terminal" ? "font-mono" : ""}`}>
            {props.title}
          </Text>
        ) : null}
      </View>
      <View class="min-h-0">{props.children}</View>
    </View>
  );
}

export interface PerspectiveStackProps {
  items: readonly JSX.Element[];
  offset?: number;
  class?: string;
}

/** Fanned layered stack of cards/pages conveying depth. */
export function PerspectiveStack(props: PerspectiveStackProps) {
  const step = props.offset ?? 10;
  return (
    <View class={`relative ${props.class ?? ""}`.trim()} style={{ paddingBottom: Math.max(0, props.items.length - 1) * step }}>
      {props.items.map((item, idx) => (
        <View
          class={idx === props.items.length - 1 ? "relative" : "absolute inset-x-0 top-0"}
          style={{
            transform: [{ translateY: idx * step }, { scale: 1 - (props.items.length - 1 - idx) * 0.03 }],
            opacity: 1 - (props.items.length - 1 - idx) * 0.16,
            zIndex: idx + 1,
          }}
        >
          {item}
        </View>
      ))}
    </View>
  );
}

export interface SlideProps {
  title?: string;
  eyebrow?: string;
  footerLeft?: string;
  footerRight?: string;
  blackout?: boolean;
  scale?: number;
  children?: JSX.Element;
  class?: string;
}

/** Presentation slide canvas supporting scaling, header/footer chrome, blackout mode, and Kiso `slide-enter` motion. */
export function Slide(props: SlideProps) {
  const enter = createMotion({ enter: "fadeInUp", duration: 150 });
  if (props.blackout) {
    return <View accessibilityLabel="Blackout slide" class={`w-full aspect-[16/9] bg-tape ${props.class ?? ""}`.trim()} />;
  }
  return (
    <View
      accessibilityLabel={props.title ?? "Slide"}
      class={`w-full aspect-[16/9] border border-border bg-card p-6 justify-between overflow-hidden ${props.class ?? ""}`.trim()}
      style={props.scale && props.scale !== 1 ? { transform: [{ scale: props.scale }] } : undefined}
    >
      <View class="gap-1.5">
        {props.eyebrow ? <Text class="text-xs font-mono text-primary">{props.eyebrow.toUpperCase()}</Text> : null}
        {props.title ? (
          <Text class="text-2xl font-semibold text-foreground" style={{ fontFamily: kisoFonts.serif }}>
            {props.title}
          </Text>
        ) : null}
      </View>
      <View class="flex-1 justify-center py-3" style={enter.style}>
        {props.children}
      </View>
      {props.footerLeft || props.footerRight ? (
        <View class="flex-row items-center justify-between pt-2 border-t border-border">
          <Text class="text-xs font-mono text-muted-foreground">{props.footerLeft ?? ""}</Text>
          <Text class="text-xs font-mono text-muted-foreground tabular-nums">{props.footerRight ?? ""}</Text>
        </View>
      ) : null}
    </View>
  );
}

export interface PresenterSlide {
  id: string;
  title: string;
  notes?: string;
  render: () => JSX.Element;
}

export interface PresenterViewProps {
  slides: readonly PresenterSlide[];
  initialIndex?: number;
  class?: string;
}

/** Speaker presenter deck with current slide stage, keyboard controls (←/→/Space/B), progress bar, and speaker notes. */
export function PresenterView(props: PresenterViewProps) {
  const index = signal(props.initialIndex ?? 0);
  const blackout = signal(false);
  const current = () => props.slides[Math.max(0, Math.min(props.slides.length - 1, index()))];
  const prev = () => index.set(Math.max(0, index() - 1));
  const next = () => index.set(Math.min(props.slides.length - 1, index() + 1));
  const pct = () => (props.slides.length > 0 ? Math.round(((index() + 1) / props.slides.length) * 100) : 0);

  const unbind = keymap.bind({
    arrowleft: prev,
    arrowright: next,
    space: next,
    b: () => blackout.set(!blackout()),
  });
  cleanup(unbind);

  return (
    <View class={`gap-3 ${props.class ?? ""}`.trim()}>
      {() => {
        const slide = current();
        if (!slide) return null;
        return (
          <Slide
            title={slide.title}
            blackout={blackout()}
            footerLeft={slide.title.toUpperCase()}
            footerRight={`${String(index() + 1).padStart(2, "0")} / ${String(props.slides.length).padStart(2, "0")}`}
          >
            {slide.render()}
          </Slide>
        );
      }}
      <View class="h-1 w-full bg-muted rounded-full overflow-hidden">
        <View class="h-full bg-primary rounded-full" style={{ width: `${pct()}%` }} />
      </View>
      <View class="flex-row items-center justify-between gap-2 px-3 py-2 border border-border bg-surface rounded-(--radius)">
        <View class="flex-row items-center gap-1.5">
          <IconButton accessibilityLabel="Previous slide" icon="chevron-left" size="xs" variant="default" disabled={index() <= 0} onPress={prev} />
          <Text class="text-xs font-mono text-foreground tabular-nums px-1">
            {() => `${index() + 1} / ${props.slides.length}`}
          </Text>
          <IconButton
            accessibilityLabel="Next slide"
            icon="chevron-right"
            size="xs"
            variant="default"
            disabled={index() >= props.slides.length - 1}
            onPress={next}
          />
        </View>
        <Button
          label={blackout() ? "Restore screen" : "Blackout"}
          size="xs"
          variant={blackout() ? "primary" : "ghost"}
          onPress={() => blackout.set(!blackout())}
        />
      </View>
      {() =>
        current()?.notes ? (
          <View class="p-3 border border-border bg-card gap-1">
            <Text class="text-xs font-semibold text-muted-foreground">SPEAKER NOTES</Text>
            <Text class="text-sm text-foreground">{current()!.notes}</Text>
          </View>
        ) : null
      }
    </View>
  );
}
