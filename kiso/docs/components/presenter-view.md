# PresenterView

## Purpose

PresenterView is the speaker's screen while a deck plays elsewhere. It shows
the current slide, the next one, the speaker notes, the time spent and,
with an end time, the time left. Previous and Next move the deck.

## Anatomy

```
PresenterView: .presenter-view
├── bar: .presenter-view-bar
│   ├── timers: .presenter-view-timers
│   │   ├── elapsed: .presenter-view-timer > .presenter-view-clock
│   │   └── remaining (optional): .presenter-view-timer > .presenter-view-clock
│   └── controls: .presenter-view-controls, Previous, position, Next
├── current: .presenter-view-current, a Slide
├── next: .presenter-view-next, a label and a Slide or .presenter-view-end
└── notes (optional): .presenter-view-notes
```

```tsx
<PresenterView
  current={<Slide layout="code" step={step} {...slides[index]} />}
  next={slides[index + 1] && <Slide {...slides[index + 1]} />}
  notes={notes[index]} position="05 / 17"
  startedAt={startedAt} endsAt={endsAt}
  onPrevious={index > 0 ? back : undefined} onNext={forward} />
```

| Prop | Default | Behavior |
| --- | --- | --- |
| `current` | required | The slide on screen, usually a [Slide](slide.md) with its current step. |
| `next` | none | The next slide. Without it, the region reads "End of deck". |
| `notes` | none | Speaker notes. A string becomes one paragraph; nodes render as they are. |
| `position` | none | Text between the controls, such as `05 / 17`. |
| `startedAt` | mount time | When the talk started. The elapsed clock counts from it. |
| `endsAt` | none | When the talk must end. Shows a countdown that turns `--color-danger` and negative after the end. |
| `onPrevious`, `onNext` | none | Move the deck. A control without a handler is disabled. |
| `labels` | English | Text for `elapsed`, `remaining`, `next`, `end`, `notes`, `previous` and `advance`. |

The clocks tick once a second on the client. A server render shows `00:00`
and `--:--` until the page hydrates.

Plain HTML gets the same layout. The product writes the clock text and wires
the buttons. On the last slide, the next region holds
`<div class="presenter-view-end">End of deck</div>` instead of a slide.

```html
<div class="presenter-view">
  <div class="presenter-view-bar">
    <div class="presenter-view-timers">
      <p class="presenter-view-timer"><span class="presenter-view-label">Elapsed</span><time class="presenter-view-clock" role="timer" datetime="PT0H12M4S">12:04</time></p>
      <p class="presenter-view-timer"><span class="presenter-view-label">Remaining</span><time class="presenter-view-clock" role="timer" datetime="PT0H32M56S">32:56</time></p>
    </div>
    <div class="presenter-view-controls">
      <button type="button" class="btn btn-outline">Previous</button>
      <span class="presenter-view-position">05 / 17</span>
      <button type="button" class="btn btn-primary">Next</button>
    </div>
  </div>
  <div class="presenter-view-current"><section class="slide">…</section></div>
  <div class="presenter-view-next">
    <p class="presenter-view-label">Next slide</p>
    <section class="slide">…</section>
  </div>
  <section class="presenter-view-notes" aria-label="Notes">
    <p class="presenter-view-label" aria-hidden="true">Notes</p>
    <p>Ask who has written a function before. Then show the plan.</p>
  </section>
</div>
```

## Variants

None.

## Sizes

Wide, the current slide takes two thirds and the next slide and the notes
share the last third, under a bar with the clocks and the controls. Under
640px of container width, the regions stack: current slide, bar, notes, next
slide. There the position takes its own line above the controls, and the two
buttons share the row under it. The clocks use `--font-mono` at `--type-size-h1` with tabular
figures; labels use `--type-size-metadata` in capitals; notes use
`--type-size-body-large`.

## States

| State | Behavior |
| --- | --- |
| Running | The elapsed clock counts up from `startedAt`. |
| Overrun | Past `endsAt`, the countdown shows a negative time in `--color-danger` and carries `data-overrun`. |
| First or last slide | The product leaves out `onPrevious` or `onNext`, and that control is disabled. |
| Last slide | Without `next`, the next region reads "End of deck". |

## Accessibility

The clocks are `time` elements with `role="timer"` and an ISO 8601 duration
in `datetime`. A timer is not announced as it ticks. The controls are
Buttons with visible text. The notes region is a `section` named by its
label. Each slide keeps its own `aria-label`.

### Keyboard

No keymap of its own: Tab reaches Previous and Next. A deck that moves with
arrow keys owns that keymap; see
[Presentation](../patterns/presentation.md#keyboard).

## When to use

- The speaker's screen during a talk or a lesson.
- A rehearsal view with notes and a time box.

## When NOT to use

- The audience's screen. Show the [Slide](slide.md) alone, with
  `data-fit="fill"`.
- Editing a deck. A presenter view only plays.

## Radix/shadcn mapping

No Radix or shadcn primitive. The controls are Kiso's [Button](button.md).
