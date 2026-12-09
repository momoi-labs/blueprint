---
"@momoi-labs/kiso": patch
---

FormActions at the end of a padded CardContent or detail tab panel now reaches
the panel's side and bottom edges and takes its bottom corners, like
CardFooter. Before, it floated inside the panel padding with square corners.
It works with the Form as the panel's last child or inside one vertical
wrapper (`stack` or a plain `div`), and a sticky bar keeps the edge while the
panel scrolls. Actions with content after them keep the padding. In a detail
tab panel, a short wrapped form fills the panel height, so its actions rest on
the bottom edge.

Neutral FormActions now uses the CardFooter band color, `--color-muted`, in
place of the card color.
