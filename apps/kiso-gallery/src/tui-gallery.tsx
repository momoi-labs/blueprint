import { useEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from "react";
import {
  Badge, Card, FormField, Navigation, NavigationItem, NavigationLink, NavigationList, RadioGroup, RadioGroupItem, Select, SelectContent, SelectItem,
  SelectTrigger, SelectValue,
} from "@momoi-labs/kiso-react";
import galleryUrl from "./generated/tui-gallery.json?url";

// The tui-kiso gallery, written by `cargo run --manifest-path
// crates/tui-kiso/Cargo.toml --example gallery -- --json <file>`. Each
// state is drawn in every theme and names its colors by token, so the
// screen follows the site's accent and theme. The colors are the theme's
// own values, as a terminal shows them, whatever the page around it sets.

/** A token name, a share of the primary to chart-1 gradient, a color for
 *  each theme, a fixed color, or the terminal's own (null). */
type Paint = null | string | { mix: number } | (string | null)[];
/** Bold, italic or underline, or one value for each theme. */
type Flag = boolean | boolean[];
type Style = { fg: Paint; bg: Paint; bold?: Flag; italic?: Flag; underline?: Flag };
/** Text, its style, and the cells it takes. */
type Run = [text: string, style: number, cells: number];
type State = {
  id: string;
  label: string;
  size: [number, number];
  /** The style of the terminal's own colors, as the state's theme sets them. */
  screen: number;
  rows: Run[][];
  /** Rows whose text changes with the theme, such as the accent's name. */
  variants?: Record<string, Record<string, Run[]>>;
  /** The page after each `j` that scrolls it: the rows that change. */
  scroll?: Frame[];
  /** The sidebar's component names: row, column, width, and page. */
  links?: [y: number, x: number, width: number, page: number][];
};
type Frame = { rows: Record<string, Run[]>; variants?: Record<string, Record<string, Run[]>> };
type Page = { id: string; name: string; about: string; states: State[] };
export type TuiData = { themes: string[]; tokens: Record<string, Record<string, string>>; styles: Style[]; pages: Page[] };

/** The gallery, fetched the first time the TUI page opens. */
export function useTuiGallery(active: boolean, url: string = galleryUrl): TuiData | "failed" | null {
  const [data, setData] = useState<TuiData | "failed" | null>(null);
  const load = active && data === null;
  useEffect(() => {
    if (!load) return;
    let live = true;
    fetch(url)
      .then((response) => (response.ok ? response.json() : Promise.reject(response.status)))
      .then((gallery: TuiData) => live && setData(gallery))
      .catch(() => live && setData("failed"));
    return () => {
      live = false;
    };
  }, [load, url]);
  return data;
}

/** Light or dark, with "system" read from the browser. */
export function useTuiMode(theme: string): "light" | "dark" {
  const query = "(prefers-color-scheme: dark)";
  const [system, setSystem] = useState(() => matchMedia(query).matches);
  useEffect(() => {
    const media = matchMedia(query);
    const update = () => setSystem(media.matches);
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);
  if (theme === "light" || theme === "dark") return theme;
  return system ? "dark" : "light";
}

function color(paint: Paint, theme: number, tokens: Record<string, string>): string | undefined {
  if (paint === null) return undefined;
  if (typeof paint === "string") return paint.startsWith("#") ? paint : tokens[paint];
  if (Array.isArray(paint)) return paint[theme] ?? undefined;
  return `color-mix(in oklab, ${tokens.primary}, ${tokens["chart-1"]} ${(paint.mix * 100).toFixed(1)}%)`;
}

function on(flag: Flag | undefined, theme: number): boolean {
  return Array.isArray(flag) ? flag[theme] : flag === true;
}

// Box drawing and block characters are drawn with CSS, as modern terminals
// draw them, so lines meet across cells whatever the font has. A run of one
// of these that repeats is one element.
const DRAWN = "─━│└├╭╮╯╰╱╲╳▀▄█▌▐▗▖▝▘░";
const REPEATS = "─━│╱╲╳▀▄█░";

/** The text of a run, with each drawn character apart. */
function parts(text: string, cells: number): (string | [string, number])[] {
  const chars = [...text];
  // A wide character takes two cells; such a run stays text.
  if (chars.length !== cells) return [text];
  const out: (string | [string, number])[] = [];
  for (const char of chars) {
    const last = out[out.length - 1];
    if (!DRAWN.includes(char)) {
      if (typeof last === "string") out[out.length - 1] = last + char;
      else out.push(char);
    } else if (Array.isArray(last) && last[0] === char && REPEATS.includes(char)) last[1] += 1;
    else out.push([char, 1]);
  }
  return out;
}

/** The gallery's styles in the site's accent and theme, and the theme's name. */
function useTuiStyles(data: TuiData | "failed" | null, accent: string, theme: string): { name: string; styles: CSSProperties[] } {
  const mode = useTuiMode(theme);
  const name = `${accent}-${mode}`;
  const themeIndex = data && data !== "failed" ? Math.max(0, data.themes.indexOf(name)) : 0;
  const tokens = data && data !== "failed" ? data.tokens[data.themes[themeIndex]] : {};
  const styles = useMemo(
    () =>
      data && data !== "failed"
        ? data.styles.map(
            (style): CSSProperties => ({
              color: color(style.fg, themeIndex, tokens),
              backgroundColor: color(style.bg, themeIndex, tokens),
              fontWeight: on(style.bold, themeIndex) ? 700 : undefined,
              fontStyle: on(style.italic, themeIndex) ? "italic" : undefined,
              textDecoration: on(style.underline, themeIndex) ? "underline" : undefined,
            }),
          )
        : [],
    [data, themeIndex, tokens],
  );
  return { name, styles };
}

/** The rows of a screen, drawn as a terminal. */
function TuiTerm({ rows, width, style, styles, fitWidth, children }: { rows: Run[][]; width: number; style: CSSProperties; styles: CSSProperties[]; fitWidth?: boolean; children?: ReactNode }) {
  const cellWidth = (cells: number) => fitWidth ? `calc(${cells} * var(--tui-cell))` : `${cells}ch`;
  return (
    <div className="tui-term" style={{ "--tui-cols": width, ...style } as CSSProperties} aria-hidden="true">
      {rows.map((row, y) => (
        <div className="tui-row" key={y}>
          {row.map(([text, style, cells], i) => (
            <span key={i} style={{ ...styles[style], width: cellWidth(cells) }}>
              {parts(text, cells).map((part, j) =>
                typeof part === "string" ? (
                  part
                ) : (
                  <span key={j} className="tui-drawn" data-char={part[0]} style={{ width: cellWidth(part[1]) }} />
                ),
              )}
            </span>
          ))}
        </div>
      ))}
      {children}
    </div>
  );
}

/** What a screen reader reads: the screen's text, line by line, without
 *  the lines and blocks drawn around it. */
function screenText(rows: Run[][]): string {
  const drawnChars = new RegExp(`[${DRAWN}]`, "g");
  return rows
    .map((row) => row.map(([text]) => text).join("").replace(drawnChars, " ").replace(/ {3,}/g, "  ").trim())
    .filter(Boolean)
    .join("\n");
}

/** One screen of a gallery file, as it is: no keys, no scroll, no links. */
export function TuiScreen({
  data,
  page: pageId,
  state: stateId,
  accent,
  theme,
  fitWidth,
}: {
  data: TuiData | "failed" | null;
  page: string;
  state: string;
  accent: string;
  theme: string;
  fitWidth?: boolean;
}) {
  const { name, styles } = useTuiStyles(data, accent, theme);
  if (data === "failed") return <p className="muted">The terminal screens did not load. Reload the page to try again.</p>;
  if (data === null) return <p className="muted" role="status">Loading the terminal screens...</p>;
  const page = data.pages.find((p) => p.id === pageId) ?? data.pages[0];
  const state = page.states.find((s) => s.id === stateId) ?? page.states[0];
  const [width, height] = state.size;
  const rows = state.rows.map((row, y) => state.variants?.[name]?.[y] ?? row);
  return (
    <div className="tui-screen" role="group" aria-roledescription="terminal screen" aria-label={`${page.name}, ${state.label}: in a terminal at ${width} by ${height}`}>
      <TuiTerm rows={rows} width={width} style={styles[state.screen]} styles={styles} fitWidth={fitWidth} />
      <pre className="tui-text">{screenText(rows)}</pre>
    </div>
  );
}

const vectorFiles = import.meta.glob<string>("./generated/tui-gallery.vectors/*.gz", { query: "?url", import: "default", eager: true });
const fonts = import.meta.glob<string>("../../../crates/tui-kiso/src/graphics/fonts/*.ttf", { query: "?inline", import: "default" });

async function vectorFonts() {
  const rules = await Promise.all(Object.entries(fonts).map(async ([path, load]) => {
    const weight = path.match(/-(\d+)-normal/)?.[1];
    const family = path.includes("jetbrains") ? "JetBrains Mono" : "Inter";
    return `@font-face{font-family:"${family}";font-weight:${weight};src:url("${await load()}")}`;
  }));
  return `<style>${rules.join("")}</style>`;
}

async function loadVectors(name: string, signal: AbortSignal) {
  const file = vectorFiles[`./generated/tui-gallery.vectors/${name}.gz`];
  if (!file) throw new Error("Missing terminal theme");
  const response = await fetch(file, { signal });
  if (!response.ok || !response.body) throw new Error("Missing terminal previews");
  const body = await response.blob();
  const signature = new Uint8Array(await body.slice(0, 2).arrayBuffer());
  const decoded = signature[0] === 0x1f && signature[1] === 0x8b
    ? await new Response(body.stream().pipeThrough(new DecompressionStream("gzip"))).text()
    : await body.text();
  const rows = decoded.trim().split("\n");
  const frames = new Map<string, unknown>(rows.map(row => JSON.parse(row)));
  return { name, frames, fonts: await vectorFonts() };
}

function useVectors(enabled: boolean, name: string) {
  const [loaded, setLoaded] = useState<Awaited<ReturnType<typeof loadVectors>>>();
  const [failed, setFailed] = useState("");
  useEffect(() => {
    if (!enabled || loaded?.name === name) return;
    const controller = new AbortController();
    setFailed("");
    loadVectors(name, controller.signal).then(
      value => { if (!controller.signal.aborted) setLoaded(value); },
      () => { if (!controller.signal.aborted) setFailed(name); },
    );
    return () => controller.abort();
  }, [name, enabled, loaded?.name]);
  return failed === name ? "failed" : loaded?.name === name ? loaded : undefined;
}

function VectorScreen({ svg, fonts, width, height, children, onError }: {
  svg: string; fonts: string; width: number; height: number; children: ReactNode; onError: () => void;
}) {
  const [src, setSrc] = useState<string>();
  const imageRef = useRef<HTMLImageElement>(null);
  useEffect(() => {
    const image = new Blob([svg.replace(/<\/svg>$/, () => fonts + "</svg>")], { type: "image/svg+xml" });
    const url = URL.createObjectURL(image);
    setSrc(url);
    return () => URL.revokeObjectURL(url);
  }, [svg, fonts]);
  return (
    <div className="tui-vector" aria-hidden="true" style={{ minWidth: width * 6 }}>
      <img key={src} ref={imageRef} src={src} width={width * 9} height={height * 18} alt=""
        onError={event => {
          if (src && event.currentTarget === imageRef.current && event.currentTarget.src === src) onError();
        }}
      />
      {children}
    </div>
  );
}

export function TuiGallery({
  route,
  data,
  accent,
  theme,
}: {
  route: string;
  data: TuiData | "failed" | null;
  accent: string;
  theme: string;
}) {
  const { name, styles } = useTuiStyles(data, accent, theme);
  // The screen takes the focus whenever a TUI page opens, so its keys work
  // at once. It runs before the shell's own focus move, which then leaves
  // it, as the screen keeps focus.
  const screenRef = useRef<HTMLDivElement>(null);
  const switched = useRef(false);
  const [pixels, setPixels] = useState(true);
  const [broken, setBroken] = useState("");
  function selectPixels(next: boolean) {
    if (next) setBroken("");
    setPixels(next);
  }
  const vectors = useVectors(pixels && !!data && data !== "failed", name);
  const shown = (route === "tui" || route.startsWith("tui/")) && data !== null && data !== "failed";
  useEffect(() => {
    if (shown) screenRef.current?.focus({ preventScroll: true });
  }, [shown, route]);
  // How far the page on the screen is scrolled, for the state it was
  // scrolled in; another state starts at the top.
  const [scrolled, setScrolled] = useState({ at: "", top: 0 });
  // The wheel over the screen scrolls its page, as a terminal does, until
  // the page ends; then it scrolls the site. React's wheel handler is
  // passive, so it is added here, and reads the screen from a ref.
  const wheel = useRef<{ can: (direction: number) => boolean; by: (lines: number) => void }>({ can: () => false, by: () => {} });
  useEffect(() => {
    const element = screenRef.current;
    if (!element) return;
    // About three lines for a notch of the wheel, as in a terminal.
    const line = 30;
    let rest = 0;
    const onWheel = (event: WheelEvent) => {
      const delta = event.deltaMode === 0 ? event.deltaY : event.deltaY * line;
      if (!wheel.current.can(Math.sign(delta))) {
        rest = 0;
        return;
      }
      event.preventDefault();
      rest += delta;
      const lines = Math.trunc(rest / line);
      if (lines === 0) return;
      rest -= lines * line;
      wheel.current.by(lines);
    };
    element.addEventListener("wheel", onWheel, { passive: false });
    return () => element.removeEventListener("wheel", onWheel);
  }, [shown]);
  if (data === "failed") return <p className="muted">The terminal gallery did not load. Reload the page to try again.</p>;
  if (data === null) return <p className="muted" role="status">Loading the terminal gallery...</p>;

  const pages = data.pages;
  const [, pageId, stateId] = route.split("/");
  const pageIndex = Math.max(0, pages.findIndex((page) => page.id === pageId));
  const page = pages[pageIndex];
  const stateIndex = Math.max(0, page.states.findIndex((state) => state.id === stateId));
  const state = page.states[stateIndex];
  const href = (p: number, s: number) => {
    const target = pages[p];
    return s === 0 ? `#tui/${target.id}` : `#tui/${target.id}/${target.states[s].id}`;
  };

  const key = `${page.id}/${state.id}`;
  const frames = state.scroll ?? [];
  const top = scrolled.at === key ? scrolled.top : 0;
  /** Scrolls the page on the screen by `lines`, within its ends. */
  const scrollBy = (lines: number) => setScrolled({ at: key, top: Math.min(frames.length, Math.max(0, top + lines)) });
  wheel.current = { can: (direction) => (direction > 0 ? top < frames.length : direction < 0 && top > 0), by: scrollBy };

  // As in the gallery itself: j/k scroll the page, ↑↓ go through the
  // components, and ←→ or h/l through the states of one.
  function onKeyDown(event: KeyboardEvent) {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key === "g") {
      event.preventDefault();
      selectPixels(!pixels);
      return;
    }
    if (event.key === "j" || event.key === "k") {
      event.preventDefault();
      scrollBy(event.key === "j" ? 1 : -1);
      return;
    }
    const up: [number, number] = [Math.max(0, pageIndex - 1), 0];
    const down: [number, number] = [Math.min(pages.length - 1, pageIndex + 1), 0];
    const left: [number, number] = [pageIndex, Math.max(0, stateIndex - 1)];
    const right: [number, number] = [pageIndex, Math.min(page.states.length - 1, stateIndex + 1)];
    const keys: Record<string, [number, number]> = { ArrowUp: up, ArrowDown: down, ArrowLeft: left, h: left, ArrowRight: right, l: right };
    const to = keys[event.key];
    if (!to) return;
    event.preventDefault();
    window.location.replace(href(...to));
  }

  const [width, height] = state.size;
  const frame = top > 0 ? frames[top - 1] : undefined;
  const rows = state.rows.map(
    (row, y) => frame?.variants?.[name]?.[y] ?? frame?.rows[y] ?? state.variants?.[name]?.[y] ?? row,
  );
  const text = screenText(rows);
  const imageKey = `${name}/${key}/${top}`;
  const images = vectors && vectors !== "failed" ? vectors.frames.get(state.id) : undefined;
  const svg: unknown = Array.isArray(images) ? images[top] : undefined;
  const showPixels = pixels && vectors && vectors !== "failed" && typeof svg === "string" && svg.length > 0 && broken !== imageKey;
  const links = state.links?.map(([y, x, cells, target]) => (
    <a
      key={y}
      className="tui-link"
      href={href(target, 0)}
      tabIndex={-1}
      data-page={pages[target].id}
      style={showPixels
        ? { top: `${100 * y / height}%`, left: `${100 * x / width}%`, width: `${100 * cells / width}%`, height: `${100 / height}%` }
        : { top: `calc(0.65em + ${y * 1.3}em)`, left: `calc(1ch + ${x}ch)`, width: `${cells}ch` }}
    />
  ));
  const screen = (
    <div
      ref={screenRef}
      className="tui-screen"
      role="group"
      aria-roledescription="terminal screen"
      tabIndex={0}
      data-keeps-focus
      data-route-focus
      aria-label={`${page.name}, ${state.label}: the tui-kiso gallery at ${width} by ${height}`}
      aria-keyshortcuts="ArrowUp ArrowDown ArrowLeft ArrowRight j k g"
      onKeyDown={onKeyDown}
    >
      {showPixels ? (
        <VectorScreen key={imageKey} svg={svg} fonts={vectors.fonts} width={width} height={height} onError={() => setBroken(imageKey)}>
          {links}
        </VectorScreen>
      ) : (
        <TuiTerm rows={rows} width={width} style={styles[state.screen]} styles={styles}>{links}</TuiTerm>
      )}
      <pre className="tui-text">{text}</pre>
    </div>
  );

  return (
    <section className="tui-gallery" aria-label={page.name}>
      <div className="layout-preview-caption tui-caption">
        <Select value={page.id} onValueChange={id => { switched.current = true; window.location.hash = `tui/${id}`; }}>
          <FormField label="Screen" layout="inline" id="tui-screen"><SelectTrigger><SelectValue /></SelectTrigger></FormField>
          <SelectContent onCloseAutoFocus={event => {
            if (!switched.current) return;
            switched.current = false;
            event.preventDefault();
            screenRef.current?.focus({ preventScroll: true });
          }}>
            {pages.map(({ id, name: label }) => <SelectItem key={id} value={id}>{label}</SelectItem>)}
          </SelectContent>
        </Select>
        {page.states.length > 1 && (
          <Navigation aria-label={`${page.name} states`}>
            <NavigationList className="nav-row">
              {page.states.map((s, i) => (
                <NavigationItem key={s.id}>
                  <NavigationLink href={href(pageIndex, i)} active={i === stateIndex} data-keeps-focus>
                    {s.label}
                  </NavigationLink>
                </NavigationItem>
              ))}
            </NavigationList>
          </Navigation>
        )}
        <div className="tui-renderer row-wrap">
          <RadioGroup label="Terminal rendering" variant="segmented" className="layout-scene"
            value={pixels ? "pixels" : "text"} onValueChange={value => selectPixels(value === "pixels")}>
            <RadioGroupItem value="pixels" label="Pixels" onClick={() => { if (pixels) selectPixels(true); }} />
            <RadioGroupItem value="text" label="Text" />
          </RadioGroup>
          <Badge variant="neutral">Snapshot</Badge>
        </div>
      </div>
      {pixels && !showPixels && (
        <p className="muted t-label" role="status">
          {vectors ? "Pixel preview unavailable. Showing text." : "Loading pixel preview..."}
        </p>
      )}
      <Card className="tui-frame">
        <div className="tui-stage hatch">{screen}</div>
      </Card>
      <p className="muted t-label">
        <kbd className="kbd">↑</kbd> <kbd className="kbd">↓</kbd> component, <kbd className="kbd">←</kbd>{" "}
        <kbd className="kbd">→</kbd> state, <kbd className="kbd">j</kbd> <kbd className="kbd">k</kbd> scroll, <kbd className="kbd">g</kbd> switch rendering
      </p>
      <pre className="tui-run">
        <code>cargo run --release --locked --manifest-path crates/tui-kiso/Cargo.toml --example gallery -- --page {page.name}{pixels ? "" : " --text"}</code>
      </pre>
    </section>
  );
}
