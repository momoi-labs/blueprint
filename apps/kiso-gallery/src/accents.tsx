import { useLayoutEffect, useRef, useState } from "react";
import "./accents.css";
import { ArestaSettingsPreview } from "./aresta-preview";
import {
  accents,
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Checkbox,
  Disclosure,
  Label,
  Switch,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  type Accent,
} from "@momoi-labs/kiso-react";

const about: Record<Accent, string> = {
  violet: "Violet is the default accent. Momoi signature pairs violet buttons with lilac links in dark mode.",
  terracotta: "Fired clay buttons deepen to brick on hover in light mode. Copper marks selected rows.",
  teal: "Deep blue-green buttons turn mint in dark mode, with dark lettering and a cool green selection.",
  cobalt: "Royal blue buttons keep white lettering in both themes. Links turn ice blue on dark panels.",
  nocturne: "The marketing site pairs muted indigo buttons with cool slate panels. Links turn periwinkle in dark mode.",
  tangerine: "Orange buttons use dark labels. Burnt orange links turn apricot in dark mode.",
  red: "Vermilion buttons draw attention to admin actions. Softer reds mark selections. Name destructive actions clearly.",
  gold: "On light paper, yellow buttons darken to amber on hover. Ochre marks the selected row in dark mode.",
  lime: "Neon green buttons keep dark labels. Links shift from olive on light paper to lime on dark panels.",
  plum: "Berry buttons turn rose in dark mode, with dark plum labels and wine-colored selections.",
  stone: "Warm gray links stay underlined. Buttons switch from dark umber to pale sandstone.",
  steel: "Blue-gray buttons keep white labels, with underlined links and blue selection marks.",
  snes: "The Super Nintendo palette uses purple buttons in light mode and lavender in dark mode.",
  pine: "Forest green buttons turn sage in dark mode. The deeper greens stay in the selected rows.",
  blueprint: "Technical drawing ink shifts from blue on light paper to pale blue on navy. Selections use a denser wash.",
  aresta: "Apple system blue from the Aresta Omarchy themes. Buttons keep white labels, and links lighten on graphite panels.",
  noren: "Cedar buttons on warm linen turn deep steel-indigo in dark mode. Links stay underlined. Pair it with the SNES neutrals.",
};

const steps = ["50", "200", "300", "400", "500", "600", "700", "800", "900", "950"];
const themes = ["light", "dark"] as const;

const checks = [
  { label: "Primary button text", fg: "primary", bg: "primary", min: 4.5 },
  { label: "Primary hover text", fg: "hover", bg: "hover", min: 4.5 },
  { label: "Link on background", fg: "link", bg: "background", min: 4.5 },
  { label: "Link on card", fg: "link", bg: "card", min: 4.5 },
  { label: "Link on popover", fg: "link", bg: "popover", min: 4.5 },
  { label: "Selected row text", fg: "selected", bg: "selected", min: 4.5 },
  { label: "Solid badge", fg: "solid", bg: "solid", min: 4.5 },
  { label: "Soft badge", fg: "soft", bg: "soft", min: 4.5 },
  { label: "Outline badge", fg: "outline", bg: "card", min: 4.5 },
  { label: "Focus ring on background", fg: "focus", bg: "background", min: 3 },
  { label: "Focus ring on card", fg: "focus", bg: "card", min: 3 },
  { label: "Strong border on card", fg: "border", bg: "card", min: 3 },
  { label: "Corner mark on background", fg: "corner", bg: "background", min: 3 },
  { label: "Selection mark", fg: "mark", bg: "selected", min: 3 },
] as const;

type Ratios = Record<string, number>;

function luminance(pixel: Uint8ClampedArray) {
  const [r, g, b] = Array.from(pixel, channel => {
    const value = channel / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function measure(sample: HTMLElement) {
  const style = (selector: string, pseudo?: string) => getComputedStyle(sample.querySelector(selector)!, pseudo);
  const elements = {
    background: getComputedStyle(sample),
    card: style(".card"),
    popover: style("[data-probe=popover]"),
    primary: style(".btn-primary"),
    hover: style(".accent-sample-hover"),
    selected: style("tr[aria-selected]"),
    solid: style(".badge-solid"),
    soft: style(".accent-sample-badge"),
    outline: style(".badge-outline"),
    link: style("a"),
  };
  const inks = {
    ...elements,
    focus: { color: style(".accent-sample-focus").outlineColor },
    mark: { color: style("tr[aria-selected] td", "::before").borderInlineStartColor },
    border: { color: elements.outline.borderTopColor },
    corner: { color: elements.popover.borderTopColor },
  };
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 1;
  const context = canvas.getContext("2d", { willReadFrequently: true })!;
  const paint = (color: string) => {
    context.fillStyle = color;
    context.fillRect(0, 0, 1, 1);
  };
  const read = () => luminance(context.getImageData(0, 0, 1, 1).data);
  return Object.fromEntries(checks.map(({ label, fg, bg }) => {
    context.clearRect(0, 0, 1, 1);
    paint(elements.background.backgroundColor);
    if (bg !== "background" && bg !== "popover") paint(elements.card.backgroundColor);
    if (bg !== "background" && bg !== "card") paint(elements[bg].backgroundColor);
    const paper = read();
    paint(inks[fg].color);
    const ink = read();
    return [label, (Math.max(ink, paper) + 0.05) / (Math.min(ink, paper) + 0.05)];
  }));
}

function AccentSample({ accent, theme, onMeasure }: {
  accent: Accent;
  theme: (typeof themes)[number];
  onMeasure: (ratios: Ratios) => void;
}) {
  const sample = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const update = () => onMeasure(measure(sample.current!));
    const forced = matchMedia("(forced-colors: active)");
    update();
    forced.addEventListener("change", update);
    return () => forced.removeEventListener("change", update);
  }, [onMeasure]);
  const id = `accent-${accent}-${theme}`;

  return (
    <div ref={sample} className="accent-sample" data-accent={accent} data-theme={theme} data-background-style="momoi-repeat">
      <p className="t-label accent-sample-theme">{theme === "light" ? "Light" : "Dark"}</p>
      <Card>
        <CardHeader><CardTitle>Deploy pipeline</CardTitle></CardHeader>
        <CardContent className="stack-sm">
          <p>Last run finished in 3m 12s. <a href="#accents">View logs</a> or read the <a href="#accents">runbook</a>.</p>
          <div className="accent-sample-row">
            <Button variant="primary" size="sm">Deploy</Button>
            <Button variant="primary" size="sm" className="accent-sample-hover">Hover</Button>
            <Button size="sm">Cancel</Button>
            <Button size="sm" className="accent-sample-focus">Focused</Button>
          </div>
          <div className="accent-sample-row">
            <Badge className="badge-solid">Live</Badge>
            <Badge className="accent-sample-badge">Beta</Badge>
            <Badge className="badge-outline">v2.4</Badge>
            <span className="accent-sample-field">
              <Checkbox id={`${id}-notify`} defaultChecked />
              <Label htmlFor={`${id}-notify`}>Notify team</Label>
            </span>
            <Switch aria-label="Auto deploy" defaultChecked />
          </div>
          <Table>
            <TableBody>
              <TableRow className="accent-sample-row-hover"><TableCell>Overview</TableCell><TableCell className="muted">hover</TableCell></TableRow>
              <TableRow aria-selected="true"><TableCell>Deployments</TableCell><TableCell className="muted">selected</TableCell></TableRow>
              <TableRow><TableCell>Settings</TableCell><TableCell /></TableRow>
            </TableBody>
          </Table>
        </CardContent>
      </Card>
      <div className="accent-sample-scale" aria-label={`${accent} scale`} role="img">
        {steps.map((step) => <span key={step}><span style={{ background: `var(--color-accent-${step})` }} />{step}</span>)}
      </div>
      <span hidden data-probe="popover" style={{ backgroundColor: "var(--color-popover)", borderColor: "var(--color-corner-mark)" }} />
    </div>
  );
}

function AccentSection({ accent }: { accent: Accent }) {
  const [ratios, setRatios] = useState<Partial<Record<(typeof themes)[number], Ratios>>>({});
  const [measure] = useState(() => Object.fromEntries(themes.map((theme) => [
    theme,
    (next: Ratios) => setRatios((current) => ({ ...current, [theme]: next })),
  ])) as Record<(typeof themes)[number], (ratios: Ratios) => void>);
  const name = `${accent[0].toUpperCase()}${accent.slice(1)}`;

  return (
    <section className="accents-section" aria-labelledby={`accents-${accent}`}>
      <div className="accent-heading">
        <h2 id={`accents-${accent}`} className="t-h3">{name}</h2>
        <code>data-accent="{accent}"</code>
        <p className="muted">{about[accent]}</p>
      </div>
      <div className="accents-pair">
        {themes.map((theme) => <AccentSample key={theme} accent={accent} theme={theme} onMeasure={measure[theme]} />)}
      </div>
      {accent === "aresta" && <div className="accents-pair">{themes.map((theme) => <ArestaSettingsPreview key={theme} theme={theme} />)}</div>}
      <Disclosure summary="Contrast">
        <Table>
          <TableHeader><TableRow><TableHead>Check</TableHead><TableHead>Light</TableHead><TableHead>Dark</TableHead></TableRow></TableHeader>
          <TableBody>
            {checks.map((check) => (
              <TableRow key={check.label}>
                <TableCell>{check.label} <span className="muted">(at least {check.min}:1)</span></TableCell>
                {themes.map((theme) => {
                  const ratio = ratios[theme]?.[check.label];
                  return <TableCell key={theme} className="mono">
                    {ratio === undefined ? "-" : <Badge variant={ratio >= check.min ? "success" : "danger"}>{ratio.toFixed(2)}:1</Badge>}
                  </TableCell>;
                })}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Disclosure>
    </section>
  );
}

export function Accents() {
  return <div className="accents-page">{accents.map((accent) => <AccentSection key={accent} accent={accent} />)}</div>;
}
