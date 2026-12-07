---
"@momoi-labs/kiso": patch
---

Keep each corner mark's shape under Drawing sheet clearance. Ticks keep their
cross instead of turning into a reversed L, and curved brackets and diagonal
ticks now move out to the grid gap center like brackets do. Mark sizes share
one scale: every style draws a 2px, 4px, or 8px arm, and the gap to the
corner stays 2px at every size, so a larger mark grows in length without
moving away from the corner. Every style draws the same 1px line at every
size, so Large curved brackets and diagonal ticks no longer look heavier or
lighter than ticks. Legacy dots keep their earlier size and place.
