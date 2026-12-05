# Slide

## Purpose

Slide is one page of a deck: a lesson, a talk or a demo. It is a fixed 1920
by 1080 canvas that scales as one picture to the width of its container. The
text never reflows, so a slide reads the same on a projector, in a presenter
view and on a phone.

The CSS contract is the API. Plain HTML from a server renderer and the React
`Slide` produce the same markup. Nothing needs JavaScript: scaling, layouts,
the stepped reveal, the stepped code highlight and print are CSS only.

## Anatomy

```
Slide: section.slide[data-layout][data-step-current]
└── canvas: .slide-canvas, 1920 by 1080
    ├── header (optional): .site-heading
    │   ├── eyebrow: .site-heading-eyebrow
    │   ├── title: .site-heading-title
    │   └── subline: .site-heading-description
    ├── body (optional): .slide-body, one visual
    └── footer (optional): .slide-footer, a span for the deck label, then one for "NN / NN"
```

```tsx
<Slide layout="code" aria-label="A function that sums open orders"
  eyebrow="02 · Functions" title="A function that sums open orders"
  deck="P01 · Functions and procedures" number={5} total={17}>
  <CodeBlock title="open_total.sql" code={sql} highlight={sql => ({ __html: html })} />
</Slide>
```

| Prop | Default | Behavior |
| --- | --- | --- |
| `layout` | none | Sets `data-layout`. Without it, the body reads as bullets. |
| `step` | none | Sets `data-step-current`, a number or `"all"`. See [Stepped reveal](#stepped-reveal). |
| `fit` | `width` | `width` sizes the slide from its container's width at 16:9. `fill` fills the container's box and letterboxes the canvas (`data-fit="fill"`). |
| `eyebrow`, `title`, `subline` | none | The header. `titleAs` picks the title element, `h2` by default. |
| `deck` | none | The deck label at the start of the footer. Without it, the start stays empty and the position stays at the end. |
| `number`, `total` | none | The position at the end of the footer, padded to two digits: `05 / 17`. |

The body takes Kiso components as they are: FeatureList, CodeBlock,
WindowFrame, FeatureGrid, Steps, Stat, Card and Badge. Components in the body
scale up by `--slide-body-size` over `--type-size-body`, so their body text
lands on `--slide-body-size` and their spacing keeps its proportions.

## Layouts

`data-layout` on `.slide` arranges the canvas. Every example below is
complete HTML that renders with `ui.css` and the token stylesheet.

| `data-layout` | Body | Limit |
| --- | --- | --- |
| `title` | Optional image or BrandMark | none |
| `section` | none | none |
| `statement` | One `p` | One sentence |
| `bullets` | FeatureList | 5 items |
| `code` | CodeBlock | 16 lines |
| `terminal` | WindowFrame, `terminal` variant | 14 lines |
| `split` | Two children, side by side | 2 |
| `cards` | FeatureGrid, in one row | 2 to 4 items |
| `steps` | Steps | 6 steps |
| `stats` | Stat cards, in one row | 2 to 4 |
| `lab` | Card with a Badge | One task |
| `recap` | FeatureGrid, numbered | 6 items |
| `image` | One `img` | One image |
| `media` | One `img`, then a FeatureList or prose | 3 items |
| `gallery` | `figure` items, each an `img` and a `figcaption` | 2 to 4 images. 1 renders like `media`, 5 to 9 wrap in 3 columns |

The body is centered in the height under the header in every layout. When it
is taller than that height, it starts under the header instead. Code and
terminal frames end at their last line.
A slide over its limit does not shrink to fit. Split it into two slides.

### title

The opening slide: the title at `--slide-display-size`, centered in height.

```html
<section class="slide" data-layout="title" aria-roledescription="slide" aria-label="Functions and procedures">
  <div class="slide-canvas">
    <div class="site-heading">
      <p class="site-heading-eyebrow">PostgreSQL for developers · P01</p>
      <h1 class="site-heading-title">Functions and procedures</h1>
      <p class="site-heading-description">Logic that runs next to the data, and when to keep it there.</p>
    </div>
    <footer class="slide-footer"><span>P01 · Functions and procedures</span><span>01 / 17</span></footer>
  </div>
</section>
```

### section

A divider between parts of a deck: a short rule in `--color-link` and the
title at `--slide-display-size`.

```html
<section class="slide" data-layout="section" aria-roledescription="slide" aria-label="Functions">
  <div class="slide-canvas">
    <div class="site-heading">
      <p class="site-heading-eyebrow">Part 02</p>
      <h2 class="site-heading-title">Functions</h2>
    </div>
    <footer class="slide-footer"><span>P01 · Functions and procedures</span><span>04 / 17</span></footer>
  </div>
</section>
```

### statement

One sentence at `--slide-display-size` in the heading font.

```html
<section class="slide" data-layout="statement" aria-roledescription="slide" aria-label="What a function is">
  <div class="slide-canvas">
    <div class="site-heading"><p class="site-heading-eyebrow">02 · Functions</p></div>
    <div class="slide-body"><p>A function is a query with a name, arguments and a return type.</p></div>
    <footer class="slide-footer"><span>P01 · Functions and procedures</span><span>05 / 17</span></footer>
  </div>
</section>
```

### bullets

The default. A slide without `data-layout` looks the same.

```html
<section class="slide" data-layout="bullets" aria-roledescription="slide" aria-label="Why write a function">
  <div class="slide-canvas">
    <div class="site-heading">
      <p class="site-heading-eyebrow">02 · Functions</p>
      <h2 class="site-heading-title">Why write a function?</h2>
    </div>
    <div class="slide-body">
      <ul class="feature-list">
        <li><span class="feature-list-title">One round trip</span> for logic that reads many rows.</li>
        <li><span class="feature-list-title">One definition</span> that every client shares.</li>
        <li><span class="feature-list-title">Permissions</span> on the function, not on each table.</li>
        <li><span class="feature-list-title">Plans</span> that the server caches between calls.</li>
      </ul>
    </div>
    <footer class="slide-footer"><span>P01 · Functions and procedures</span><span>06 / 17</span></footer>
  </div>
</section>
```

### code

A CodeBlock with `--slide-code-size` text at line height 1.5. Code and
terminal slides use two thirds of `--slide-gap` between rows, so with a
one-line title up to 16 lines fit, with line numbers too (`lineNumbers`, or a
`.code-block-number` span at the start of each line). The spans are real
syntect output; see [CodeBlock](code-block.md#highlighter-classes). To walk
through the code a few lines at a time, see
[Stepped code highlight](#stepped-code-highlight).

```html
<section class="slide" data-layout="code" aria-roledescription="slide" aria-label="A function that sums open orders">
  <div class="slide-canvas">
    <div class="site-heading">
      <p class="site-heading-eyebrow">02 · Functions</p>
      <h2 class="site-heading-title">A function that sums open orders</h2>
    </div>
    <div class="slide-body">
      <figure class="code-block">
        <figcaption class="code-block-header"><span class="code-block-title">open_total.sql</span></figcaption>
        <pre><code><span class="code-block-line"><span class="comment line double-dash sql"><span class="punctuation definition comment sql">--</span> Sum of a customer&#39;s open orders</span></span>
<span class="code-block-line"><span class="meta create sql"><span class="keyword other create sql">CREATE</span> <span class="keyword other sql">FUNCTION</span> <span class="entity name function sql">open_total</span></span>(customer_id <span class="storage type sql">integer</span>)</span>
<span class="code-block-line">RETURNS <span class="storage type sql">numeric</span></span>
<span class="code-block-line">LANGUAGE sql STABLE</span>
<span class="code-block-line"><span class="keyword other alias sql">AS</span> $$</span>
<span class="code-block-line">  <span class="keyword other DML sql">SELECT</span> coalesce(<span class="support function aggregate sql">sum</span>(amount), <span class="constant numeric sql">0</span>)</span>
<span class="code-block-line">  <span class="keyword other DML sql">FROM</span> orders</span>
<span class="code-block-line">  <span class="keyword other DML sql">WHERE</span> customer <span class="keyword operator comparison sql">=</span> customer_id</span>
<span class="code-block-line">    <span class="keyword other DML sql">AND</span> status <span class="keyword operator comparison sql">=</span> <span class="string quoted single sql"><span class="punctuation definition string begin sql">&#39;</span>open<span class="punctuation definition string end sql">&#39;</span></span>;</span>
<span class="code-block-line">$$;</span></code></pre>
      </figure>
    </div>
    <footer class="slide-footer"><span>P01 · Functions and procedures</span><span>07 / 17</span></footer>
  </div>
</section>
```

### terminal

A WindowFrame in its `terminal` variant, with `--slide-code-size` text. Up to
14 lines fit with a one-line title.

```html
<section class="slide" data-layout="terminal" aria-roledescription="slide" aria-label="Calling the function">
  <div class="slide-canvas">
    <div class="site-heading">
      <p class="site-heading-eyebrow">02 · Functions</p>
      <h2 class="site-heading-title">Calling it from psql</h2>
    </div>
    <div class="slide-body">
      <figure class="window-frame" data-variant="terminal">
        <div class="card">
          <div class="window-frame-bar"><span class="window-frame-dots" aria-hidden="true"><i></i><i></i><i></i></span><span class="window-frame-title">psql shop</span></div>
          <div class="window-frame-body"><span class="terminal-dim">shop=#</span> <span class="terminal-strong">SELECT open_total(42);</span>
 open_total
------------
     318.40
(1 row)

<span class="terminal-dim">shop=#</span> <span class="terminal-cursor"></span></div>
        </div>
      </figure>
    </div>
    <footer class="slide-footer"><span>P01 · Functions and procedures</span><span>08 / 17</span></footer>
  </div>
</section>
```

### split

Two children side by side, in equal columns. When both are panels, such as
code and a preview slide, they share one height. A column that holds only an
image, as `p > img` on its own or in a `.stack`, becomes a panel too, with the
image centered in it. That panel takes the same shadow as a code block, so
both panels sit at one elevation.

```html
<section class="slide" data-layout="split" aria-roledescription="slide" aria-label="Function or procedure">
  <div class="slide-canvas">
    <div class="site-heading">
      <p class="site-heading-eyebrow">03 · Procedures</p>
      <h2 class="site-heading-title">Function or procedure?</h2>
    </div>
    <div class="slide-body">
      <ul class="feature-list">
        <li><span class="feature-list-title">A function</span> returns a value and runs inside the caller's transaction.</li>
        <li><span class="feature-list-title">A procedure</span> returns nothing and can commit.</li>
      </ul>
      <figure class="code-block">
        <pre><code><span class="code-block-line"><span class="keyword other DML sql">CALL</span> archive_orders(<span class="constant numeric sql">30</span>);</span></code></pre>
      </figure>
    </div>
    <footer class="slide-footer"><span>P01 · Functions and procedures</span><span>09 / 17</span></footer>
  </div>
</section>
```

### cards

A FeatureGrid with its cells in one row, 2 to 4 of them, centered in the
body. Each cell holds one group: a small number in `--color-muted-foreground`,
then the title and the text. The cells in the row share one height.

```html
<section class="slide" data-layout="cards" aria-roledescription="slide" aria-label="Three languages">
  <div class="slide-canvas">
    <div class="site-heading">
      <p class="site-heading-eyebrow">02 · Functions</p>
      <h2 class="site-heading-title">Three languages</h2>
    </div>
    <div class="slide-body">
      <div class="card feature-grid">
        <div class="feature-grid-cells" role="list">
          <div class="feature-grid-item" role="listitem"><h3 class="feature-grid-title">SQL</h3><div class="feature-grid-description">One query. The planner can inline it.</div></div>
          <div class="feature-grid-item" role="listitem"><h3 class="feature-grid-title">PL/pgSQL</h3><div class="feature-grid-description">Variables, loops and exceptions.</div></div>
          <div class="feature-grid-item" role="listitem"><h3 class="feature-grid-title">C</h3><div class="feature-grid-description">An extension, for the hot path.</div></div>
        </div>
      </div>
    </div>
    <footer class="slide-footer"><span>P01 · Functions and procedures</span><span>10 / 17</span></footer>
  </div>
</section>
```

### steps

Steps, up to 6. The step state text is hidden on a slide. Each step label is
36px semibold, above a 32px description. A description balances its lines,
so no line ends on one lone word.

```html
<section class="slide" data-layout="steps" aria-roledescription="slide" aria-label="From draft to production">
  <div class="slide-canvas">
    <div class="site-heading">
      <p class="site-heading-eyebrow">04 · Shipping</p>
      <h2 class="site-heading-title">From draft to production</h2>
    </div>
    <div class="slide-body">
      <nav class="steps" aria-label="Release steps" data-orientation="horizontal">
        <ol class="steps-list">
          <li data-state="completed"><div class="steps-item"><span class="steps-marker" aria-hidden="true">1</span><span class="steps-copy"><span class="steps-label">Write</span><span class="steps-description">In a migration file.</span></span></div></li>
          <li data-state="completed"><div class="steps-item"><span class="steps-marker" aria-hidden="true">2</span><span class="steps-copy"><span class="steps-label">Test</span><span class="steps-description">With pgTAP.</span></span></div></li>
          <li data-state="completed"><div class="steps-item"><span class="steps-marker" aria-hidden="true">3</span><span class="steps-copy"><span class="steps-label">Review</span><span class="steps-description">The plan, with EXPLAIN.</span></span></div></li>
          <li data-state="completed"><div class="steps-item"><span class="steps-marker" aria-hidden="true">4</span><span class="steps-copy"><span class="steps-label">Deploy</span><span class="steps-description">In one transaction.</span></span></div></li>
        </ol>
      </nav>
    </div>
    <footer class="slide-footer"><span>P01 · Functions and procedures</span><span>11 / 17</span></footer>
  </div>
</section>
```

### stats

Stat cards in one row, 2 to 4 of them, with the value at
`--slide-display-size` for 2 cards and `--slide-title-size` for 3 or 4. A
value never wraps, and every value sits on one baseline, even when a label
takes two lines. Keep a value to about 12 characters with 2 or 3 cards and 8
with 4, so it fits its card. Each card centers its label and value, so no
card has an empty half.

```html
<section class="slide" data-layout="stats" aria-roledescription="slide" aria-label="What inlining saves">
  <div class="slide-canvas">
    <div class="site-heading">
      <p class="site-heading-eyebrow">02 · Functions</p>
      <h2 class="site-heading-title">What inlining saves</h2>
    </div>
    <div class="slide-body">
      <div class="card stat"><span class="stat-label">Round trips</span><span class="stat-value">1</span><span class="stat-foot">down from 12</span></div>
      <div class="card stat"><span class="stat-label">Latency</span><span class="stat-value">4 ms</span><span class="stat-foot">p95, down from 38 ms</span></div>
      <div class="card stat"><span class="stat-label">Rows sent</span><span class="stat-value">1</span><span class="stat-foot">down from 9,400</span></div>
    </div>
    <footer class="slide-footer"><span>P01 · Functions and procedures</span><span>12 / 17</span></footer>
  </div>
</section>
```

### lab

One task for the class: a Card with a Badge for the time box. A Badge above
a card title sits 16px above it, the same gap as the eyebrow above a slide
title.

```html
<section class="slide" data-layout="lab" aria-roledescription="slide" aria-label="Lab: write open_total">
  <div class="slide-canvas">
    <div class="site-heading">
      <p class="site-heading-eyebrow">Lab</p>
      <h2 class="site-heading-title">Write open_total</h2>
    </div>
    <div class="slide-body">
      <div class="card">
        <div class="card-header"><span class="badge badge-neutral">15 minutes</span></div>
        <div class="card-body">
          <ul class="feature-list">
            <li>Create <code>open_total(customer_id)</code> in SQL.</li>
            <li>Return 0 for a customer without orders.</li>
            <li>Mark it <code>STABLE</code> and check the plan with EXPLAIN.</li>
          </ul>
        </div>
      </div>
    </div>
    <footer class="slide-footer"><span>P01 · Functions and procedures</span><span>13 / 17</span></footer>
  </div>
</section>
```

### recap

A FeatureGrid with numbered cells, up to 6, three to a row. Two or four cells
sit two to a row. With five, the last two share the second row.

```html
<section class="slide" data-layout="recap" aria-roledescription="slide" aria-label="Recap">
  <div class="slide-canvas">
    <div class="site-heading">
      <p class="site-heading-eyebrow">Recap</p>
      <h2 class="site-heading-title">What to keep</h2>
    </div>
    <div class="slide-body">
      <div class="card feature-grid">
        <div class="feature-grid-cells" role="list">
          <div class="feature-grid-item" role="listitem"><h3 class="feature-grid-title">Names</h3><div class="feature-grid-description">A function names a query.</div></div>
          <div class="feature-grid-item" role="listitem"><h3 class="feature-grid-title">SQL first</h3><div class="feature-grid-description">The planner inlines it.</div></div>
          <div class="feature-grid-item" role="listitem"><h3 class="feature-grid-title">Volatility</h3><div class="feature-grid-description">STABLE when it only reads.</div></div>
          <div class="feature-grid-item" role="listitem"><h3 class="feature-grid-title">Procedures</h3><div class="feature-grid-description">When the work must commit.</div></div>
          <div class="feature-grid-item" role="listitem"><h3 class="feature-grid-title">Grants</h3><div class="feature-grid-description">On the function, not the table.</div></div>
          <div class="feature-grid-item" role="listitem"><h3 class="feature-grid-title">Tests</h3><div class="feature-grid-description">pgTAP, in the migration.</div></div>
        </div>
      </div>
    </div>
    <footer class="slide-footer"><span>P01 · Functions and procedures</span><span>17 / 17</span></footer>
  </div>
</section>
```

### image

One image fills the canvas from edge to edge. The header and the footer sit
in a caption band at the bottom, on a scrim of `--slide-surface` at 96%, so
the eyebrow, the title and the footer keep 4.5:1 over any image, white or
black. The body holds one `img`, on its own or in a `p`, with an `alt`.

| Attribute on `.slide` | Values | Behavior |
| --- | --- | --- |
| `data-image-fit` | `cover` (default, or no attribute), `contain` | `cover` crops the image to fill the canvas. `contain` shows the whole image above the band, centered on the canvas fill, with the panel edge, radius and shadow on the image itself. Use it for a screenshot or a diagram. |
| `data-caption` | `off` | Hides the band. The title stays in the accessibility tree, and the footer is not shown. |

With `data-caption="off"`, set `aria-label` on the slide, since nothing on
the canvas names it.

```html
<section class="slide" data-layout="image" aria-roledescription="slide" aria-label="Close to the data">
  <div class="slide-canvas">
    <div class="site-heading">
      <p class="site-heading-eyebrow">02 · Functions</p>
      <h2 class="site-heading-title">Close to the data</h2>
    </div>
    <div class="slide-body">
      <p><img src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='100' viewBox='0 0 160 100'%3E%3Cdefs%3E%3ClinearGradient id='g' x2='0' y2='1'%3E%3Cstop stop-color='%235fa8d3'/%3E%3Cstop offset='1' stop-color='%23f6d6a8'/%3E%3C/linearGradient%3E%3C/defs%3E%3Crect width='160' height='100' fill='url(%23g)'/%3E%3Ccircle cx='118' cy='34' r='12' fill='%23fff8e0'/%3E%3Cpath d='M0 78Q40 58 80 74T160 70V100H0Z' fill='%231b4965'/%3E%3C/svg%3E" alt="A hill under a clear sky"></p>
    </div>
    <footer class="slide-footer"><span>P01 · Functions and procedures</span><span>14 / 17</span></footer>
  </div>
</section>
```

### media

One image fills one half of the canvas, from the side edge to the middle and
from the top edge down to the footer. The other half holds the header and the
body text, with the normal slide padding. The text starts at the top: the body
sits one 48px gap below the header, as on a content slide. The footer runs the
full width of the canvas, at the same place as on every other layout, so it
does not move from slide to slide. Put the `img` first in the body, on its own
or in a `p`, then a FeatureList or a short paragraph.

| Attribute on `.slide` | Values | Behavior |
| --- | --- | --- |
| `data-side` | `left` (default, or no attribute), `right` | The half that holds the image. |
| `data-image-fit` | `cover` (default, or no attribute), `contain` | `cover` crops the image to fill its half. `contain` shows the whole image centered in its half, inside the slide padding and above the footer, with the panel edge, radius and shadow on the image itself. |

```html
<section class="slide" data-layout="media" aria-roledescription="slide" aria-label="Where the function runs">
  <div class="slide-canvas">
    <div class="site-heading">
      <p class="site-heading-eyebrow">02 · Functions</p>
      <h2 class="site-heading-title">Where the function runs</h2>
    </div>
    <div class="slide-body">
      <p><img src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='100' viewBox='0 0 160 100'%3E%3Cdefs%3E%3ClinearGradient id='g' x2='0' y2='1'%3E%3Cstop stop-color='%23f6a6b2'/%3E%3Cstop offset='1' stop-color='%237b5ea7'/%3E%3C/linearGradient%3E%3C/defs%3E%3Crect width='160' height='100' fill='url(%23g)'/%3E%3Ccircle cx='118' cy='34' r='12' fill='%23fff8e0'/%3E%3Cpath d='M0 78Q40 58 80 74T160 70V100H0Z' fill='%233b2f5c'/%3E%3C/svg%3E" alt="Hills at dusk"></p>
      <ul class="feature-list">
        <li><span class="feature-list-title">In the server</span>, next to the rows it reads.</li>
        <li><span class="feature-list-title">In one transaction</span> with the caller.</li>
      </ul>
    </div>
    <footer class="slide-footer"><span>P01 · Functions and procedures</span><span>15 / 17</span></footer>
  </div>
</section>
```

### gallery

Two to four images under the header, each in a `figure` with a short
`figcaption`. Every image is 16:10, the shape of an app screenshot, with the
panel radius, edge and shadow. Two, three or four images sit in one row, and
two or three share the full body width in equal columns. Each image takes its
column width or the body height, whichever is smaller, and the row centers in
the body. At 1920, three images are 528 by 330 each and four are 384 by 240,
larger than the 369 by 231 of a 2 by 2 grid. Captions are body text, centered
under their image, at most two lines, and wrap so that no line ends on one
short word.

`data-image-fit="contain"` keeps each image whole at its own ratio, with the
panel edge on the image itself, so a 16:9 or a portrait screenshot is never
cropped. The image takes at most its column width and the row height, and
never grows above its natural size. At 1920, three 3:4 phone screenshots of
780 by 1040 are 395 by 525 each. Use `contain` for portrait images: `cover`
crops them to 16:10.

Other counts render as a fallback:

| Images | Layout |
| --- | --- |
| 1 | Like `media`: the image takes one half, and `data-side` and `data-image-fit` work the same way. The caption sits in the text half. |
| 5 or 6 | 3 columns and 2 rows. The last row starts at the left. |
| 7 to 9 | 3 columns and 3 rows, with small images. |
| 10 or more | Not supported. Split the images over two slides. |

```html
<section class="slide" data-layout="gallery" aria-roledescription="slide" aria-label="Three places to run logic">
  <div class="slide-canvas">
    <div class="site-heading">
      <p class="site-heading-eyebrow">02 · Functions</p>
      <h2 class="site-heading-title">Three places to run logic</h2>
    </div>
    <div class="slide-body">
      <figure><img src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='100' viewBox='0 0 160 100'%3E%3Cdefs%3E%3ClinearGradient id='g' x2='0' y2='1'%3E%3Cstop stop-color='%235fa8d3'/%3E%3Cstop offset='1' stop-color='%23f6d6a8'/%3E%3C/linearGradient%3E%3C/defs%3E%3Crect width='160' height='100' fill='url(%23g)'/%3E%3Ccircle cx='118' cy='34' r='12' fill='%23fff8e0'/%3E%3Cpath d='M0 78Q40 58 80 74T160 70V100H0Z' fill='%231b4965'/%3E%3C/svg%3E" alt=""><figcaption>In the client</figcaption></figure>
      <figure><img src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='100' viewBox='0 0 160 100'%3E%3Cdefs%3E%3ClinearGradient id='g' x2='0' y2='1'%3E%3Cstop stop-color='%239ad1a3'/%3E%3Cstop offset='1' stop-color='%23f3e9c6'/%3E%3C/linearGradient%3E%3C/defs%3E%3Crect width='160' height='100' fill='url(%23g)'/%3E%3Ccircle cx='118' cy='34' r='12' fill='%23fff8e0'/%3E%3Cpath d='M0 78Q40 58 80 74T160 70V100H0Z' fill='%232f6b4f'/%3E%3C/svg%3E" alt=""><figcaption>In a service</figcaption></figure>
      <figure><img src="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='100' viewBox='0 0 160 100'%3E%3Cdefs%3E%3ClinearGradient id='g' x2='0' y2='1'%3E%3Cstop stop-color='%23e8b07a'/%3E%3Cstop offset='1' stop-color='%23fbe3c4'/%3E%3C/linearGradient%3E%3C/defs%3E%3Crect width='160' height='100' fill='url(%23g)'/%3E%3Ccircle cx='118' cy='34' r='12' fill='%23fff8e0'/%3E%3Cpath d='M0 78Q40 58 80 74T160 70V100H0Z' fill='%237a3e1d'/%3E%3C/svg%3E" alt=""><figcaption>In the database</figcaption></figure>
    </div>
    <footer class="slide-footer"><span>P01 · Functions and procedures</span><span>16 / 17</span></footer>
  </div>
</section>
```

### Images from a renderer

The body markup above is the whole contract, and the layouts find their
images with descendant selectors. A renderer may wrap the body content in an
element with `display: contents`, as keiko's `.slide-html` does. Each layout
overrides `max-block-size`, `block-size` and `object-fit` on its images, so a
generic `.slide-body img` rule in the app does not change them. With
`contain`, an image never grows above its natural size, so give a screenshot
at least the size it takes on the canvas. The `image`
and `media` bodies fade in without the 6px rise, so the image never leaves
the canvas edge.

## Sizes

The canvas is 1920 by 1080 canvas pixels. The slide tokens are canvas
pixels and do not change with the viewport.

| Token | Value | Use |
| --- | --- | --- |
| `--slide-display-size` | 112px | Title of a `title` or `section` slide, and a statement. |
| `--slide-title-size` | 72px | Slide title, in `--type-weight-bold`. |
| `--slide-body-size` | 32px | Body text, subline and card text. |
| `--slide-code-size` | 24px | CodeBlock text over 8 lines, at line height 1.5. |
| `--slide-small-size` | 28px | Terminal text and CodeBlock text of 8 lines or fewer. Labels in the body: code and terminal titles, badges, stat labels and footnotes, the numbers on `cards` and `recap` cells. |
| `--slide-meta-size` | 22px | Eyebrow and footer. |
| `--slide-padding` | 96px | Space between the top and bottom canvas edges and the content. |
| `--slide-padding-inline` | 120px | Space between the left and right canvas edges and the content. |
| `--slide-gap` | 48px | Space between the header, body and footer, and between body columns. |
| `--slide-surface` | `elevated-surface` in light, `surface` in dark | Canvas fill. |
| `--slide-panel` | `surface` in light, `elevated-surface` in dark | Fill of cards, stats and recap cells. |
| `--slide-recessed` | `background` | Fill of code and terminal frames. |

Cards, code frames, a preview slide and an image panel in the body have an
edge mixed half from `--color-muted-foreground` and half from
`--color-border-strong`, so each panel reads against the canvas at 4.5:1 or
more. A terminal frame keeps its dark fill, and its edge takes that mix from
the page's color scheme, so it reads at 4.5:1 on a light canvas too.
The dividers between the cells of a cards or recap grid take the same mix,
so they read as clearly as the outer edge. So does the edge of each image in
a gallery.

No text in the body reads smaller than `--slide-small-size`, so a slide stays
legible from the back of a room.

The canvas scales by the smaller of its container's width over 1920 and
height over 1080, with container query units. With the default `fit`, the
slide is 16:9 at its container's width. With `data-fit="fill"`, the slide
takes its container's height as well and the canvas centers in it, with
`--color-muted` bars on the sides that are left over.

## States

### Stepped reveal

Mark items with `data-step="N"`, from 1. Set `data-step-current` on the
`.slide` to the last step to show. Items with a higher step are hidden with
`opacity` and `visibility`, so they keep their box and the slide does not
move as they appear. Steps from 1 to 12 are supported.

```html
<section class="slide" data-layout="bullets" data-step-current="2" aria-roledescription="slide" aria-label="Why write a function">
  <div class="slide-canvas">
    <div class="site-heading"><h2 class="site-heading-title">Why write a function?</h2></div>
    <div class="slide-body">
      <ul class="feature-list">
        <li data-step="1">One round trip.</li>
        <li data-step="2">One definition.</li>
        <li data-step="3">Permissions on the function.</li>
      </ul>
    </div>
  </div>
</section>
```

| `data-step-current` | Shows |
| --- | --- |
| `0` | No step. |
| `N` | Steps 1 to N. |
| `all`, or no attribute | Every step. This is the show-all hook for an overview, a handout or a search index. |

An item fades in and rises a quarter of its font size over
`--motion-duration-normal` (200ms). With reduced motion the token is 0s, so
the item appears at once. Print shows every step, whatever
`data-step-current` says. The reveal fits bullets, steps, cards and recap.
In Steps, the connector to a hidden step stays hidden with it.

### Stepped code highlight

Mark each `.code-block-line` with `data-highlight`, a space-separated list of
the steps where the line is active. While `data-step-current` on an ancestor,
usually the `.slide`, names one of those steps, the active lines stay crisp
on a full-width band of `--color-link` at 8% with a 2px `--color-link` bar
at their start, their line numbers in `--color-link` and their token colors
mixed 15% toward `--color-foreground` (comments 40%), so they keep 4.5:1 on
the band, and every other line of that
code block turns one gray, `--color-muted-foreground`. A deck tool
turns `highlight="2-4|6-9"` into `data-highlight="1"` on lines 2 to 4 and
`data-highlight="2"` on lines 6 to 9. Steps 1 to 12 are supported, and the
same steps drive any `data-step` reveal on the slide.

```html
<section class="slide" data-layout="code" data-step-current="1" aria-roledescription="slide" aria-label="Reading open_total">
  <div class="slide-canvas">
    <div class="site-heading">
      <p class="site-heading-eyebrow">02 · Functions</p>
      <h2 class="site-heading-title">Reading open_total</h2>
    </div>
    <div class="slide-body">
      <figure class="code-block" style="--code-block-digits: 2">
        <figcaption class="code-block-header"><span class="code-block-title">open_total.sql</span></figcaption>
        <pre><code><span class="code-block-line"><span class="code-block-number" aria-hidden="true">1</span><span class="comment line double-dash sql"><span class="punctuation definition comment sql">--</span> Sum of a customer&#39;s open orders</span></span>
<span class="code-block-line" data-highlight="1"><span class="code-block-number" aria-hidden="true">2</span><span class="keyword other create sql">CREATE</span> <span class="keyword other sql">FUNCTION</span> <span class="entity name function sql">open_total</span>(customer_id <span class="storage type sql">integer</span>)</span>
<span class="code-block-line" data-highlight="1"><span class="code-block-number" aria-hidden="true">3</span>RETURNS <span class="storage type sql">numeric</span></span>
<span class="code-block-line" data-highlight="1"><span class="code-block-number" aria-hidden="true">4</span>LANGUAGE sql STABLE</span>
<span class="code-block-line"><span class="code-block-number" aria-hidden="true">5</span><span class="keyword other alias sql">AS</span> $$</span>
<span class="code-block-line" data-highlight="2"><span class="code-block-number" aria-hidden="true">6</span>  <span class="keyword other DML sql">SELECT</span> coalesce(<span class="support function aggregate sql">sum</span>(amount), <span class="constant numeric sql">0</span>)</span>
<span class="code-block-line" data-highlight="2"><span class="code-block-number" aria-hidden="true">7</span>  <span class="keyword other DML sql">FROM</span> orders</span>
<span class="code-block-line" data-highlight="2"><span class="code-block-number" aria-hidden="true">8</span>  <span class="keyword other DML sql">WHERE</span> customer <span class="keyword operator comparison sql">=</span> customer_id</span>
<span class="code-block-line" data-highlight="2"><span class="code-block-number" aria-hidden="true">9</span>    <span class="keyword other DML sql">AND</span> status <span class="keyword operator comparison sql">=</span> <span class="string quoted single sql"><span class="punctuation definition string begin sql">&#39;</span>open<span class="punctuation definition string end sql">&#39;</span></span>;</span>
<span class="code-block-line"><span class="code-block-number" aria-hidden="true">10</span>$$;</span></code></pre>
      </figure>
    </div>
    <footer class="slide-footer"><span>P01 · Functions and procedures</span><span>07 / 17</span></footer>
  </div>
</section>
```

| `data-step-current` | Lines |
| --- | --- |
| `N`, and a line lists `N` | That line is crisp, the rest of its code block dims. |
| `0`, `all`, or no attribute | Every line is crisp. |

A code block without any `data-highlight` line never dims. The dim fades
over `--motion-duration-normal`, which is 0s with reduced motion. Print shows
every line crisp. A dimmed line reads at 4.5:1 or more on its code surface in
both themes, so it stays legible on a projector. The active lines keep their
syntax colors, the bar and link-colored line numbers, so they stand out from
the one gray in both themes, not by hue alone.

### Entrance

When a slide enters the page, its header and body fade in and rise 6px over
`--motion-duration-normal`. The body of an `image` or `media` slide only
fades in. The footer stays still. A deck that swaps slides
in place renders each slide as a new element, with a React `key` per slide,
so the entrance plays on every slide. Reduced motion and print show the slide
at once.

When the deck goes back to an earlier slide, or shows slides as thumbnails
or an overview grid, set `data-step-current="all"` on those slides, so every
step shows and no code line dims.

### Print

Each `.slide` prints on its own 13.333 by 7.5 inch landscape page (16:9),
named `slide`, with no margin, with every step shown and every code line
crisp. `print-color-adjust: exact` keeps the canvas fill and the syntax
colours. Print the slides as direct children of the page body, so nothing
outside them takes a page of its own.

## Accessibility

The root is a `section` with `aria-roledescription="slide"` and an
`aria-label`, usually the title. The canvas scales with a transform, so
assistive technology reads the text as it is, and browser zoom enlarges the
slide's container. A hidden step is hidden from assistive technology too,
because it has `visibility: hidden`. Colours are Kiso's text roles, so text
keeps 4.5:1 in both themes. Buttons on the canvas, such as Copy on a code
block, keep their slide size on a coarse pointer: the canvas scales as one
picture, so the 44px floor would move the slide content and still not reach
44px on screen.

### Keyboard

No keymap. A deck that moves between slides or steps with keys owns that
keymap; see [Presentation](../patterns/presentation.md#keyboard).

## When to use

- A lesson, a talk or a demo shown one screen at a time.
- A slide preview in an editor or a list of slides.

## When NOT to use

- A site page that scrolls. Use [SiteSection](site-section.md).
- A report read in order and printed. Use the [Report](../patterns/report.md)
  pattern.
- An image carousel. A slide is text first.

## Radix/shadcn mapping

No Radix or shadcn primitive. The header is [SiteHeading](site-heading.md)'s
markup, and the body takes Kiso components as they are.
