---
"@momoi-labs/kiso": patch
"@momoi-labs/kiso-react": patch
---

Replace 1px CSS grid row tracks in `PaneGrid` masonry flow with compressed-coordinate `grid-template-rows` tracks behind `data-masonry="tracks"` (keeping `1px` grid fallback compatibility) and non-inheriting `@property` custom properties (`--masonry-r`, `--masonry-e`, `--masonry-c`), honor `[hidden]` on `.pane-grid`, track `--pane-grid-width` only in horizontal scroll mode, synchronously re-measure masonry on prop-driven pane resizes, and observe border-box pane sizes, resolved CSS `column-gap` (including direct and percentage overrides), and direct child mutations accurately.
