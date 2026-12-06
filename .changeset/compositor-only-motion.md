---
"@momoi-labs/kiso": minor
"@momoi-labs/kiso-react": minor
---

Keep Kiso motion on the compositor. The Tabs underline, Segmented and
ThemeSelector chip, Sidebar rail, and navigation row marker now move at once
instead of animating `inset`, which forced a layout on every frame. The
running StepList pulse animates `scale` and `opacity` on a pseudo-element
instead of `box-shadow`. A slide body enters on `--motion-duration-fast`, and
the heading no longer animates, so a slide change starts one animation. Button
color transitions run only on hover, so a theme change or a dialog does not
start one per button. The patterned app-shell canvas contains its layout and
paint.
