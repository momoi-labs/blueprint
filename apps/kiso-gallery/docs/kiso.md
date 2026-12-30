# Kiso in the gallery

## Contracts

- This is the design system's own workspace gallery, not an external consumer.
- `@momoi-labs/kiso` and `@momoi-labs/kiso-react` are local workspaces.
- Contracts: repository `kiso/`. Components: `packages/kiso-react/`.

## Paths

- Screens and product components: `apps/kiso-gallery/src/`.
- Shared catalog: `kiso/blocks/react-prototype/src/`.
- Product CSS: `app.css`, `appearance.css`, `gallery-settings.css`,
  `intro.css`, `landing.css`, `accents.css`, `theme-generator.css` and
  `start/` under `apps/kiso-gallery/src/`.
- Shared catalog CSS: `kiso/blocks/react-prototype/src/gallery.css`.

## Product components

- `KisoBrand` renders the approved horizontal lockup with outlined text.
- `TopBar` holds the six pages, the search, the presets, light or dark, GitHub
  and the version. `PageMenu` holds the pages on a phone.
- `SiteSearch` finds pages, and components by name and purpose.
- `PresetMenu` lists the 12 presets. It is not modal, so the page stays
  available to assistive technology while it is open.
- `GallerySettings` keeps the demo options, so Share carries them.
- `LookSettings` owns the appearance controls in tabs. `ThemeGenerator` renders
  it.
- `Start` holds the React and coding agent paths. `FirstScreen` is both the
  rendered result and the code that the reader copies.
- `ComponentNavigation` lists the 91 components by group with a filter. The
  sidebar and the phone drawer both render it.
- `ComponentIndex` lists the name and purpose of each component, with its own
  filter and count.
- `ComponentPage` shows a component's demo with its options, its sample, the
  rules read from its contract at build time, and links to its neighbours.
- `DemoSettings` is the bar of options above a demo.
- `ThemeGenerator` owns the Generator and Accents sections, the large preview,
  Reset, Share, Import and Export.
- `TuiStorePreview` shows pixel and text output from the Rust store at wide and compact sizes with an optional React comparison.
- `ShopMark` is the Tabi & Smoke seal, traced from the approved raster as one path in `currentColor` with cutouts, so it follows the theme. `small` drops the frame and the cloud for 16 px.

## Product rules

The Kiso symbol follows `--color-accent-base`. The wordmark follows
`--color-foreground`. Keep its outlines in sync with `docs/brand/`.
The lockup sits directly in the top bar link, without a BrandMark tile.
New visits and Reset use the complete Kiso classic preset. Saved preferences
remain in effect until reset.
The lockup is 24 px high. Home has no page header, because its first screen
states what Kiso is.
Full width landing bands let Home reach past the frame of an inset shell. They
change nothing in the default shell.
Canvas offers the centered Kiso enso background.
The layout examples use the full page width on every page of the application,
so the content starts at the same place beside the sidebar.
In a list, `.cell-secondary` marks a column that the detail view repeats. At
640 px and below these columns are removed, and the identifier and the status
stay, as the table contract asks.

## Pattern choices

| Screen | Pattern |
| --- | --- |
| Gallery shell | Application shell |
| Home | One live store in a window with a preset switch, beside the install command and two actions. Stacks on a phone. No marketing pattern contract yet. |
| Start | Numbered steps in two tabs, React and Coding agent. The React path shows the running first screen inside its step. No documentation pattern contract yet. |
| Pattern guide | Documentation page: the guide text, with links to the layouts that use it and to its source. |
| Landing layout | Compact landing composition. Uses page layout as a width reference. No marketing pattern contract yet. |
| Components index | Name and purpose list by group with a filter and a count. No catalog pattern contract yet. |
| Component page | Documentation page: demo, code, then the contract sections, with a section list beside it. The list wraps above the demo on a phone. No documentation pattern contract yet. |
| Theme | Gallery page that fills the viewport: the standard page heading with Reset, Share, Import and Export, two sections (Generator and Accents), then a settings card that scrolls by itself and a live preview card that fills the rest. Both cards wear the current look. Stacks below 900px. No tool pattern contract yet. |
| Layout examples | One application, Tabi & Smoke, on ConsoleShell: login, dashboard, report and CRUD patterns with ListPage, FormPage and DetailPage. The landing page stays apart: the public page of the same shop, on its own landing composition, and its sign in opens the login. |

## Exceptions

None.

## Terminal store

The ConsoleShell examples map to the same four pages in the Rust store.
TUI opens in Pixels on store pages. The Pixels and Text previews use the
same Rust state, sample date, Stone accent, and SNES palette. They use the
same viewport at a given size. Login keeps its dedicated text preview. The
paired React frame uses the sample date and theme of the Rust preview. Run
the Cargo command below the preview to use the interactive terminal store.

At 640 logical pixels or below, Products keeps the name, stock and status
in the table. Product detail keeps the SKU and price. At 641 pixels,
the table shows all five columns.

## Verify

1. Install with `npm ci` at the repository root, using Node 24 or later.
2. Run `npm run build:gallery`.
3. Run `npm run gallery` and open `http://127.0.0.1:5175`.
4. Change accent and theme. Check the brand on Intro and Components at desktop
   and phone widths.
5. Open Overview, Products, Charts and Reports in Layout examples. Choose
   TUI, switch between Pixels and Text, and turn on Compare with React.
   Check both terminal widths and themes. Open August 2026 and confirm the
   $57.31 average order.
