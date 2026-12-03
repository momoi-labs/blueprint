# Presentation

A deck shown one slide at a time: a lesson, a talk or a demo. A deck is a
list of [Slides](../components/slide.md). The speaker can follow it in a
[PresenterView](../components/presenter-view.md).

## Rendering

The CSS contract is the API. A server can render a deck from Markdown to
plain HTML with the classes and data attributes in Slide, and it looks the
same as the React components. Scaling, layouts and the stepped reveal need
no JavaScript. Only moving between slides and the presenter clocks do.

- One `section.slide` per slide, with a `data-layout`.
- One visual per slide body: a list, a code block, a terminal, cards, steps,
  stats or a lab card.
- The footer carries the deck label and the position, `05 / 17`.
- A slide over its layout's limit is split in two. It never shrinks to fit.

| Layout | Use | Limit |
| --- | --- | --- |
| `title` | The opening slide. | none |
| `section` | A divider between parts. | none |
| `statement` | One idea to remember. | One sentence |
| `bullets` | Reasons, facts, a short list. | 5 items |
| `code` | Code to read. | 16 lines |
| `terminal` | A session to watch. | 14 lines |
| `split` | Two things side by side. | 2 |
| `cards` | Options to compare. | 2 to 4 |
| `steps` | An order of work. | 6 |
| `stats` | Numbers that make the point. | 2 to 4 |
| `lab` | A task for the audience. | One task |
| `recap` | What to keep. | 6 items |

## Code

Kiso ships no highlighter. A renderer paints code with syntect's
`ClassedHTMLGenerator` and `ClassStyle::Spaced`, and Kiso colors the scope
classes with the `--syntax-*` tokens. See
[CodeBlock](../components/code-block.md#highlighter-classes) for the
mapping.

## Stepped reveal

Items with `data-step` appear one at a time as the deck raises
`data-step-current` on the slide. The deck moves through the steps of a
slide before it moves to the next slide, and back in the same order.

Set `data-step-current="all"`, or leave the attribute out, to show every
step: in an overview of all slides, a handout, a search index or a
thumbnail. Print shows every step on its own.

## Keyboard

The deck owns the keymap. Kiso's components do not bind keys.

| Key | Action |
| --- | --- |
| Right arrow, Page Down, Space | Next step, or the next slide after the last step. |
| Left arrow, Page Up | Previous step, or the previous slide. |
| Home, End | First or last slide. |

Do not take these keys while focus is in a field or an editor.

## Screens

- **Audience**: the current slide alone, with `data-fit="fill"` in a
  full-screen box, so the canvas letterboxes on any screen.
- **Speaker**: a PresenterView with the current slide, the next slide, the
  notes and the clocks.
- **Overview**: slides in a grid at their container's width, with every step
  shown.

## Print

Print shows every step. A slide keeps its 16:9 canvas at the page's width
and does not break across pages.
