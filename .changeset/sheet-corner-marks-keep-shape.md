---
"@momoi-labs/kiso": patch
---

Fix corner mark shapes under Drawing sheet clearance. Ticks join their two
arms where the frame's edge lines cross, so they read as a corner instead of
two loose lines. Curved brackets keep their shape and move out to the grid
gap center like brackets do. Diagonal ticks start where the gap center lines
cross and point at their own panel, so four panels form one X and no mark
reaches into a neighbour. Mark sizes share one scale: every style draws a
2px, 4px, or 8px arm, and the gap to the corner stays 2px at every size, so
a larger mark grows in length without moving away from the corner. Every
style draws the same 1px line at every size. Small diagonal ticks no longer
look thin, and Large or rounded curved brackets no longer look thick. Legacy
dots keep their earlier size and place.
