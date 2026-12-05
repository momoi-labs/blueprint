---
"@momoi-labs/kiso": minor
"@momoi-labs/kiso-react": minor
---

Add slide and presenter primitives for decks, ready for projectors and print.

- `.slide` draws a 1920 by 1080 canvas that scales as one picture across fifteen `data-layout` values: `title`, `section`, `statement`, `bullets`, `code`, `terminal`, `split`, `cards`, `steps`, `stats`, `lab`, `recap`, `image`, `media` and `gallery` (with `data-image-fit="contain"`, `data-side="right"` and `data-caption="off"`).
- Items with `data-step` reveal in CSS as `data-step-current` rises, and `.code-block-line[data-highlight]` marks active lines with a link band, bar and line number while muting inactive lines at 4.5:1 or higher. `data-step-current="all"` and print show every step, and each slide prints on its own 16:9 landscape page with colors preserved.
- New `--slide-*` tokens (`--slide-display-size` through `--slide-padding-inline`, `--slide-surface`, `--slide-panel`, `--slide-recessed`) size and paint the canvas with a 28px body floor, and `--syntax-*` tokens provide paired light and dark palettes for syntect scopes, gated at 4.5:1 across all accents and neutrals (with light `string`, `number` and `function` 10% darker than `pine-700`, `tangerine-700` and `cobalt-700`).
- `.presenter-view` lays out the speaker's screen and stacks cleanly below 640px. `@momoi-labs/kiso-react` exports `Slide` and `PresenterView`.
