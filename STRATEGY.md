# Kiso terminal strategy

## Posture

Kiso gives people who know the web app the same controls and tasks in a
Rust terminal, with Tabi & Smoke as the first working example.

## Trade-offs

1. Task parity over a matching first frame. On Overview, opening a stock
   warning must select the same SKU in Products. Saving sufficient stock
   must remove the warning on return during that session.
2. Web geometry over terminal shortcuts when room permits. At matching
   dimensions, compare the header, summary, plot, legend, shipping segments,
   table, labels and corner marks separately. Record any raster differences.
3. Density over fixed positions in a small terminal. Products follows the
   React table at 640 logical pixels or less. Show name, stock and status.
   Keep SKU and price in detail. Above 640, restore both columns.
   Use the compact field set when a text pane cannot fit the full table.
4. Existing Rust components over separate shop widgets. The gallery and
   terminal use the same table and meter inputs. A new row or changed
   value must reach both views without editing a second screen definition.
5. Pixels by default over manual setup. A supported interactive terminal
   opens the store in graphics. Fall back to text without a special flag
   if the terminal cannot display images. Keep g as a manual override
   outside text entry. Existing Ratatui widget calls must keep working.

## Anti-vision

- No screenshots as the store. A product name in Needs attention opens
  the record under the pointer even after terminal zoom.
- No silent omissions. A compact table may move details to a record.
  It cannot drop the only path to the record.
- No hard-coded shop rules in the renderer. The application owns products,
  thresholds, dates and navigation. The crate handles presentation.
- No browser runtime for terminal screens. Run the Rust example with the
  gallery server stopped.
- No lost edits on a display change. Enter text in a product form, resize
  the terminal and confirm the draft and focus survive.

### Boundary decisions

- Automatic graphics on remote connections? Yes, only if the end-to-end
  terminal path supports it. If detection fails, show usable text promptly.
- Hide data for a compact screen? Only if the web table moves that field
  to detail. Retain numeric alignment, units and readable status labels.
- Browser-only actions? Use a local equivalent. Print report exports a
  print-ready file for the selected month. Show its path or a useful error.
- A separate hand-built gallery replica? No. Show output from the Rust
  renderer with the same inputs and make the data available as text.
- Spend this release on a spinning logo? No. Keep the shell stable on
  clicks and focus on completing the four store workflows.

## Profiles

| Profile | Primary job | Context / device | UI rules | Critical journeys |
| --- | --- | --- | --- | --- |
| Store operator | Resolve a stock warning and check sales | Wide terminal with keyboard and mouse | Keep the web hierarchy, visible actions and keyboard focus | J1, J2, J3, J4 |
| Compact terminal operator | Find a product while space is limited | Small pane or remote session | Follow the React fields, preserve keyboard access and fall back to text | J1, J2, J5 |
| Kiso maintainer | Compare an actual Rust screen with React | Existing web gallery | Identify the renderer and show matching data, state and theme | J5 |

## Critical journeys

### J1. Resolve a warning

The operator starts on Overview. Open SMK-0303 from Needs attention.
Change its stock from 0 to 51 and save. Return to Overview. Its reorder
point is 50, so the row must disappear. Discarding the edit must keep it.

### J2. Maintain a product

From Products, find an item by SKU and by name. Clear a no-results search.
Check the product tabs, start a new record and try a duplicate SKU.
Show the same error as React, preserve the draft and let the operator fix
it. A valid submission opens the new product and adds it once to the list.

### J3. Inspect an order count

From Charts, select a range, inspect the same date across linked charts
and verify the exact orders and returns. Close the expanded chart and
check the selected range. Reach the systems diagram with the keyboard.

### J4. Read a monthly report

From Reports, open August 2026. Verify the average order of $57.31,
the sales chart, shipping, products and Method. Return to the month list
with the same month selected. Repeat with the mouse. Export the selected
month locally and verify its figures and Method in the printable file.

### J5. Change presentation

Compare the same state in the gallery and the terminal. Resize a filtered
product list and check that names, stock, status and actions stay reachable.
After zoom and reset, open the intended row by mouse and by keyboard.
Switch modes with g. Preserve filter, selection and active page. Test a
remote session with no graphics and confirm no image codes leak into text.
Use the existing gallery to compare all four screens, the same dates and
both themes. Distinguish interactive examples from rendered previews.
