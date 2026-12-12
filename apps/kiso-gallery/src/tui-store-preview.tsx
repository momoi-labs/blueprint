import { useState, type CSSProperties, type ReactNode } from "react";
import { Alert, AlertContent, AlertDescription, AlertTitle, Button, Disclosure, RadioGroup, RadioGroupItem } from "@momoi-labs/kiso-react";
import { Info } from "lucide-react";
import { useNarrow } from "../../../kiso/blocks/react-prototype/src/use-narrow";
import metadata from "./generated/tui-pixels/index.json";
import textUrl from "./generated/tui-pixels/text.json?url";
import { TuiScreen, useTuiGallery, useTuiMode } from "./tui-gallery";

const pictures = import.meta.glob<string>("./generated/tui-pixels/*.png", { query: "?url", import: "default", eager: true });
const captions = import.meta.glob<string>("./generated/tui-pixels/*.txt", { query: "?raw", import: "default", eager: true });

const storeRun = `cargo run --release --locked --manifest-path crates/tui-kiso/Cargo.toml --example screens -- --as-of ${metadata.date}`;

export function TuiStorePreview({
  id, title, theme, frame,
}: {
  id: string;
  title: string;
  theme: string;
  frame: (mode: "light" | "dark", size: readonly [number, number]) => ReactNode;
}) {
  const narrow = useNarrow();
  const [preferred, setPreferred] = useState<"compact" | "wide">();
  const [display, setDisplay] = useState("pixels");
  const [compare, setCompare] = useState(false);
  const size = preferred ?? (narrow ? "compact" : "wide");
  const mode = useTuiMode(theme);
  const data = useTuiGallery(display === "text", textUrl);
  const entry = metadata.screens.find(screen => screen.id === id);
  if (!entry) return null;
  const [width, height] = entry[size];
  const png = pictures[`./generated/tui-pixels/${id}-${size}-${mode}.png`];
  const text = captions[`./generated/tui-pixels/${id}.txt`];
  const frameSize = size === "wide" ? [1280, 800] as const : [390, 844] as const;
  const geometry = {
    "--terminal-width": `${width}px`,
    "--terminal-ratio": `${frameSize[0]} / ${frameSize[1]}`,
    "--terminal-pixels": width,
  } as CSSProperties;
  return (
    <div className="layout-terminal" data-size={size} data-compare={compare || undefined} style={geometry}>
      <div className="row-wrap layout-scene-controls">
        <RadioGroup label="Terminal display" variant="segmented" className="layout-terminal-mode" value={display} onValueChange={setDisplay}>
          <RadioGroupItem value="pixels" label="Pixels" />
          <RadioGroupItem value="text" label="Text" />
        </RadioGroup>
        <RadioGroup label="Terminal width" variant="segmented" className="layout-scene" value={size}
          onValueChange={value => setPreferred(value === "compact" ? "compact" : "wide")}>
          <RadioGroupItem value="wide" label="Wide" />
          <RadioGroupItem value="compact" label="Compact" />
        </RadioGroup>
        <Button size="sm" aria-pressed={compare} onClick={() => setCompare(value => !value)}>Compare with React</Button>
      </div>
      <p className="layout-terminal-explanation t-label muted" role="note">
        The store starts in pixels with Kitty or Sixel and opens in text automatically otherwise. Press <kbd>g</kbd> to switch when graphics are supported.
      </p>
      <div className="layout-terminal-views">
        <Alert className="layout-terminal-note" variant="info" appearance="rail" role="note">
          <Info className="icon" aria-hidden="true" />
          <AlertContent>
            <AlertTitle>Pixels by default</AlertTitle>
            <AlertDescription>The store starts in pixels when your terminal supports Kitty or Sixel graphics. Press <kbd>g</kbd> to switch modes.</AlertDescription>
          </AlertContent>
        </Alert>
        <div className="layout-terminal-viewport" data-mode={display} key={id} tabIndex={0} role="region" aria-label={`Rust terminal preview of ${title}`}>
          {display === "pixels" ? <img src={png} width={width} height={height} alt="" />
            : <TuiScreen data={data} page={id} state={size} accent="stone" theme={mode} fitWidth />}
        </div>
        <Alert className="layout-terminal-note" variant="info" appearance="rail" role="note">
          <Info className="icon" aria-hidden="true" />
          <AlertContent>
            <AlertTitle>Automatic text fallback</AlertTitle>
            <AlertDescription>Without graphics support, the same store opens in text automatically. Use Text to preview it.</AlertDescription>
          </AlertContent>
        </Alert>
        {compare && frame(mode, frameSize)}
      </div>
      <p className="t-label muted">Rust preview. Stone accent and SNES palette. Sample date {metadata.date}.{compare && " The React screen is interactive."}</p>
      <Disclosure summary="Read the terminal text">
        <pre className="layout-terminal-transcript">{text}</pre>
      </Disclosure>
      <p className="muted t-label">Run the interactive store in your terminal.</p>
      <pre className="tui-run"><code>{storeRun}</code></pre>
    </div>
  );
}
