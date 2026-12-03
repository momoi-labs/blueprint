---
"@momoi-labs/kiso": minor
"@momoi-labs/kiso-react": minor
---

Add slide primitives for decks. `.slide` is a 1920 by 1080 canvas that scales as one picture, with twelve layouts set by `data-layout`: title, section, statement, bullets, code, terminal, split, cards, steps, stats, lab and recap. Items with `data-step` appear as `data-step-current` rises, in CSS only; `data-step-current="all"` and print show every step. New `--slide-*` tokens size the canvas, and `--syntax-*` tokens color the scope classes that syntect writes inside `.code-block`. `.presenter-view` lays out the speaker's screen. kiso-react adds `Slide` and `PresenterView`.
