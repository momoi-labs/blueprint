import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  Badge, Button, Card, CardContent, CardHeader, CodeBlock, FeatureGrid, FeatureGridItem, FeatureList, FeatureListItem,
  PresenterView, Slide, Stat, StatFoot, StatLabel, StatValue, Steps, WindowFrame, type SlideLayout, type SlideProps,
} from "@momoi-labs/kiso-react";
import slideDoc from "../../../../docs/components/slide.md?raw";
import { syntaxSamples } from "./syntax-samples";

const deck = "P01 · Functions and procedures";
const total = 17;
const sql = syntaxSamples.sql;
const highlight = (html: string) => () => ({ __html: html });

const layoutExamples = (slideDoc.split("## Layouts")[1] ?? "").split("## Sizes")[0]!
  .split("```html\n").slice(1).map(block => block.split("\n```")[0]!);
const highlightExample = { __html: (slideDoc.split("### Stepped code highlight")[1] ?? "").split("```html\n")[1]?.split("\n```")[0] ?? "" };

function picture(from: string, to: string, hill: string) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="1000" viewBox="0 0 160 100"><defs><linearGradient id="g" x2="0" y2="1"><stop stop-color="${from}"/><stop offset="1" stop-color="${to}"/></linearGradient></defs><rect width="160" height="100" fill="url(#g)"/><circle cx="118" cy="34" r="12" fill="#fff8e0"/><path d="M0 78Q40 58 80 74T160 70V100H0Z" fill="${hill}"/></svg>`;
  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
}
const pictures = [picture("#5fa8d3", "#f6d6a8", "#1b4965"), picture("#f6a6b2", "#7b5ea7", "#3b2f5c"),
  picture("#9ad1a3", "#f3e9c6", "#2f6b4f"), picture("#e8b07a", "#fbe3c4", "#7a3e1d")];

const reactSlides: (SlideProps & { layout: SlideLayout; body?: ReactNode; [data: `data-${string}`]: string })[] = [
  { layout: "title", "aria-label": "Functions and procedures", titleAs: "h1", eyebrow: "PostgreSQL for developers · P01",
    title: "Functions and procedures", subline: "Logic that runs next to the data, and when to keep it there.", number: 1 },
  { layout: "section", "aria-label": "Functions", eyebrow: "Part 02", title: "Functions", number: 4 },
  { layout: "statement", "aria-label": "What a function is", eyebrow: "02 · Functions",
    body: <p>A function is a query with a name, arguments and a return type.</p>, number: 5 },
  { layout: "bullets", "aria-label": "Why write a function", eyebrow: "02 · Functions", title: "Why write a function?", number: 6,
    body: <FeatureList>
      <FeatureListItem title="One round trip">for logic that reads many rows.</FeatureListItem>
      <FeatureListItem title="One definition">that every client shares.</FeatureListItem>
      <FeatureListItem title="Permissions">on the function, not on each table.</FeatureListItem>
      <FeatureListItem title="Plans">that the server caches between calls.</FeatureListItem>
    </FeatureList> },
  { layout: "code", "aria-label": "A function that sums open orders", eyebrow: "02 · Functions", title: "A function that sums open orders", number: 7,
    body: <CodeBlock title="open_total.sql" lineNumbers code={sql.code} highlight={highlight(sql.html)} /> },
  { layout: "terminal", "aria-label": "Calling the function", eyebrow: "02 · Functions", title: "Calling it from psql", number: 8,
    body: <WindowFrame variant="terminal" title="psql shop">{"shop=# SELECT open_total(42);\n open_total\n------------\n     318.40\n(1 row)\n\nshop=# "}<span className="terminal-cursor" /></WindowFrame> },
  { layout: "split", "aria-label": "Function or procedure", eyebrow: "03 · Procedures", title: "Function or procedure?", number: 9,
    body: <>
      <FeatureList>
        <FeatureListItem title="A function">returns a value and runs inside the caller's transaction.</FeatureListItem>
        <FeatureListItem title="A procedure">returns nothing and can commit.</FeatureListItem>
      </FeatureList>
      <CodeBlock code="CALL archive_orders(30);" highlight={highlight('<span class="keyword other DML sql">CALL</span> archive_orders(<span class="constant numeric sql">30</span>);')} />
    </> },
  { layout: "cards", "aria-label": "Three languages", eyebrow: "02 · Functions", title: "Three languages", number: 10,
    body: <FeatureGrid>
      <FeatureGridItem title="SQL">One query. The planner can inline it.</FeatureGridItem>
      <FeatureGridItem title="PL/pgSQL">Variables, loops and exceptions.</FeatureGridItem>
      <FeatureGridItem title="C">An extension, for the hot path.</FeatureGridItem>
    </FeatureGrid> },
  { layout: "steps", "aria-label": "From draft to production", eyebrow: "04 · Shipping", title: "From draft to production", number: 11,
    body: <Steps label="Release steps" responsive={false} items={[
      { id: "write", label: "Write", description: "In a migration file.", status: "completed" },
      { id: "test", label: "Test", description: "With pgTAP.", status: "completed" },
      { id: "review", label: "Review", description: "The plan, with EXPLAIN.", status: "completed" },
      { id: "deploy", label: "Deploy", description: "In one transaction.", status: "completed" },
    ]} /> },
  { layout: "stats", "aria-label": "What inlining saves", eyebrow: "02 · Functions", title: "What inlining saves", number: 12,
    body: <>
      <Stat className="card"><StatLabel>Round trips</StatLabel><StatValue>1</StatValue><StatFoot>down from 12</StatFoot></Stat>
      <Stat className="card"><StatLabel>Latency</StatLabel><StatValue>4 ms</StatValue><StatFoot>p95, down from 38 ms</StatFoot></Stat>
      <Stat className="card"><StatLabel>Rows sent</StatLabel><StatValue>1</StatValue><StatFoot>down from 9,400</StatFoot></Stat>
    </> },
  { layout: "lab", "aria-label": "Lab: write open_total", eyebrow: "Lab", title: "Write open_total", number: 13,
    body: <Card>
      <CardHeader><Badge variant="info">15 minutes</Badge></CardHeader>
      <CardContent>
        <FeatureList>
          <FeatureListItem>Create <code>open_total(customer_id)</code> in SQL.</FeatureListItem>
          <FeatureListItem>Return 0 for a customer without orders.</FeatureListItem>
          <FeatureListItem>Mark it <code>STABLE</code> and check the plan with EXPLAIN.</FeatureListItem>
        </FeatureList>
      </CardContent>
    </Card> },
  { layout: "recap", "aria-label": "Recap", eyebrow: "Recap", title: "What to keep", number: 17,
    body: <FeatureGrid>
      <FeatureGridItem title="Names">A function names a query.</FeatureGridItem>
      <FeatureGridItem title="SQL first">The planner inlines it.</FeatureGridItem>
      <FeatureGridItem title="Volatility">STABLE when it only reads.</FeatureGridItem>
      <FeatureGridItem title="Procedures">When the work must commit.</FeatureGridItem>
      <FeatureGridItem title="Grants">On the function, not the table.</FeatureGridItem>
      <FeatureGridItem title="Tests">pgTAP, in the migration.</FeatureGridItem>
    </FeatureGrid> },
  { layout: "image", "data-image-fit": "contain", "aria-label": "The plan, whole", eyebrow: "02 · Functions", title: "The plan, whole", number: 14,
    body: <p><img src={pictures[0]} alt="A hill under a clear sky" /></p> },
  { layout: "media", "data-side": "right", "aria-label": "Where the function runs", eyebrow: "02 · Functions", title: "Where the function runs", number: 15,
    body: <>
      <p><img src={pictures[1]} alt="Hills at dusk" /></p>
      <FeatureList>
        <FeatureListItem title="In the server">next to the rows it reads.</FeatureListItem>
        <FeatureListItem title="In one transaction">with the caller.</FeatureListItem>
      </FeatureList>
    </> },
  { layout: "gallery", "aria-label": "Four places to run logic", eyebrow: "02 · Functions", title: "Four places to run logic", number: 16,
    body: <>
      {["In the client", "In a service", "In a worker", "In the database"].map((caption, index) =>
        <figure key={caption}><img src={pictures[index]} alt="" /><figcaption>{caption}</figcaption></figure>)}
    </> },
];

function DeckSlide({ body, ...props }: (typeof reactSlides)[number]) {
  return <Slide deck={deck} total={total} {...props}>{body}</Slide>;
}

const revealItems = [
  ["One round trip", "for logic that reads many rows."],
  ["One definition", "that every client shares."],
  ["Permissions", "on the function, not on each table."],
  ["Plans", "that the server caches between calls."],
] as const;

function RevealSlide({ step }: { step: number | "all" }) {
  return <Slide layout="bullets" step={step} aria-label="Why write a function" eyebrow="02 · Functions"
    title="Why write a function?" deck={deck} number={6} total={total}>
    <FeatureList>
      {revealItems.map(([title, text], index) => <FeatureListItem key={title} title={title} data-step={index + 1}>{text}</FeatureListItem>)}
    </FeatureList>
  </Slide>;
}

function HighlightDemo() {
  const [step, setStep] = useState<number | "all">(1);
  const ref = useRef<HTMLDivElement>(null);
  const count = 2;
  const at = step === "all" ? count : step;
  useEffect(() => { ref.current?.querySelector(".slide")?.setAttribute("data-step-current", String(step)); }, [step]);
  return <section className="stack-sm" data-demo="highlight" aria-label="Stepped code highlight">
    <h3 className="t-h3">Stepped code highlight</h3>
    <div className="row-wrap" role="group" aria-label="Highlight controls">
      <Button size="sm" onClick={() => setStep(Math.max(0, at - 1))} disabled={at === 0}>Previous step</Button>
      <Button size="sm" onClick={() => setStep(Math.min(count, at + 1))} disabled={at === count}>Next step</Button>
      <Button size="sm" variant="ghost" onClick={() => setStep("all")}>Show all</Button>
      <span className="muted" aria-live="polite">data-step-current="{String(step)}"</span>
    </div>
    <div ref={ref} dangerouslySetInnerHTML={highlightExample} />
  </section>;
}

export function SlideDemo() {
  const [step, setStep] = useState<number | "all">(1);
  const count = revealItems.length;
  const at = step === "all" ? count : step;
  return <div className="stack slide-demo">
    <section className="stack-sm" data-demo="reveal" aria-label="Stepped reveal">
      <h3 className="t-h3">Stepped reveal</h3>
      <div className="row-wrap" role="group" aria-label="Reveal controls">
        <Button size="sm" onClick={() => setStep(Math.max(0, at - 1))} disabled={at === 0}>Previous step</Button>
        <Button size="sm" onClick={() => setStep(Math.min(count, at + 1))} disabled={at === count}>Next step</Button>
        <Button size="sm" variant="ghost" onClick={() => setStep("all")}>Show all</Button>
        <span className="muted" aria-live="polite">data-step-current="{String(step)}"</span>
      </div>
      <RevealSlide step={step} />
    </section>
    <HighlightDemo />
    <section className="stack-sm" data-demo="syntax" aria-label="Syntax colours">
      <h3 className="t-h3">Syntax colours from syntect</h3>
      <div className="slide-demo-grid">
        {Object.entries(syntaxSamples).map(([name, sample]) =>
          <CodeBlock key={name} title={name} code={sample.code} highlight={highlight(sample.html)} />)}
      </div>
    </section>
    <section className="stack-sm" data-demo="react" aria-label="Layouts through React">
      <h3 className="t-h3">Layouts through React</h3>
      <div className="slide-demo-grid">
        {reactSlides.map(slide => <DeckSlide key={slide.layout} {...slide} />)}
      </div>
    </section>
    <section className="stack-sm" data-demo="html" aria-label="Layouts from plain HTML">
      <h3 className="t-h3">Layouts from plain HTML</h3>
      <div className="slide-demo-grid">
        {layoutExamples.map((html, index) => <div key={index} className="slide-demo-html" dangerouslySetInnerHTML={{ __html: html }} />)}
      </div>
    </section>
  </div>;
}

export function PresenterViewDemo() {
  const [index, setIndex] = useState(4);
  const [startedAt] = useState(() => Date.now() - 12 * 60_000 - 4_000);
  const [endsAt] = useState(() => Date.now() + 32 * 60_000 + 56_000);
  const slide = (i: number) => reactSlides[i] && <DeckSlide key={reactSlides[i]!.layout} {...reactSlides[i]!} />;
  return <PresenterView
    current={slide(index)} next={slide(index + 1)}
    notes="Ask who has written a function before. Then open the plan and point at the single round trip."
    position={`${String(reactSlides[index]!.number).padStart(2, "0")} / ${total}`}
    startedAt={startedAt} endsAt={endsAt}
    onPrevious={index > 0 ? () => setIndex(index - 1) : undefined}
    onNext={index < reactSlides.length - 1 ? () => setIndex(index + 1) : undefined} />;
}
