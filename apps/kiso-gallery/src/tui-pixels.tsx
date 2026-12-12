import { useEffect, useState, type CSSProperties, type ReactNode } from "react";
import { Button, Disclosure, RadioGroup, RadioGroupItem } from "@momoi-labs/kiso-react";
import metadata from "./generated/tui-pixels/index.json";
import { useNarrow } from "../../../kiso/blocks/react-prototype/src/use-narrow";

const pictures = import.meta.glob<string>("./generated/tui-pixels/*.png", { query: "?url", import: "default", eager: true });
const captions = import.meta.glob<string>("./generated/tui-pixels/*.txt", { query: "?raw", import: "default", eager: true });

export const storeRun = `cargo run --release --locked --manifest-path crates/tui-kiso/Cargo.toml --example screens -- --as-of ${metadata.date}`;

function usePixelTheme(theme: string) {
  const [systemDark, setSystemDark] = useState(() => matchMedia("(prefers-color-scheme: dark)").matches);
  useEffect(() => {
    const query = matchMedia("(prefers-color-scheme: dark)");
    const onChange = () => setSystemDark(query.matches);
    query.addEventListener("change", onChange);
    return () => query.removeEventListener("change", onChange);
  }, []);
  return theme === "dark" || (theme === "system" && systemDark) ? "dark" : "light";
}

export function TuiPixels({
  id, title, theme, frame,
}: {
  id: string;
  title: string;
  theme: string;
  frame: (mode: "light" | "dark", size: readonly [number, number]) => ReactNode;
}) {
  const narrow = useNarrow();
  const [preferred, setPreferred] = useState<"compact" | "wide">();
  const [compare, setCompare] = useState(false);
  const size = preferred ?? (narrow ? "compact" : "wide");
  const mode = usePixelTheme(theme);
  const entry = metadata.screens.find(screen => screen.id === id);
  if (!entry) return null;
  const [width, height] = entry[size];
  const png = pictures[`./generated/tui-pixels/${id}-${size}-${mode}.png`];
  const text = captions[`./generated/tui-pixels/${id}.txt`];
  const frameSize = size === "wide" ? [1280, 800] as const : [390, 844] as const;
  return (
    <div className="layout-pixels">
      <div className="row-wrap layout-scene-controls">
        <RadioGroup label="Terminal width" variant="segmented" className="layout-scene" value={size}
          onValueChange={value => setPreferred(value === "compact" ? "compact" : "wide")}>
          <RadioGroupItem value="wide" label="Wide" />
          <RadioGroupItem value="compact" label="Compact" />
        </RadioGroup>
        <Button size="sm" aria-pressed={compare} onClick={() => setCompare(value => !value)}>Compare with React</Button>
      </div>
      <p className="t-label muted">Rust preview. Rendered by tui-kiso with the Stone accent and SNES palette. {compare ? "The React screen is interactive." : ""}</p>
      <div className="layout-pixels-views" data-compare={compare || undefined}
        style={compare ? { "--comparison-width": `${width}px`, "--comparison-ratio": `${frameSize[0]} / ${frameSize[1]}` } as CSSProperties : undefined}>
        <div className="layout-pixels-image hatch" tabIndex={0} role="region" aria-label={`Rust pixel preview of ${title}`}>
          <img src={png} width={width} height={height} alt="" />
        </div>
        {compare && frame(mode, frameSize)}
      </div>
      <Disclosure summary="Read the terminal text">
        <pre className="layout-pixels-text">{text}</pre>
      </Disclosure>
      <p className="muted t-label">Run the interactive store in your terminal.</p>
      <pre className="tui-run"><code>{storeRun}</code></pre>
    </div>
  );
}
