---
"@momoi-labs/kiso": patch
"@momoi-labs/kiso-react": patch
---

Original ticks under Drawing sheet now mark only the outer edge of a panel
group. Each group corner gets one corner tick, and each gutter gets one short
tick where it meets the outer edge. Crossings inside the group stay clear, so
the grid no longer shows T and + marks between panels. `AppShellMain` measures
the groups and treats a `data-frame="none"` block as one panel, so an
unframed table under a heading gets one tick above the heading and none at the
table top. A heading between two grids starts a new group, so each grid keeps
its own corners. Other mark styles do not change, and panels outside `AppShellMain`
keep their four corner ticks.
