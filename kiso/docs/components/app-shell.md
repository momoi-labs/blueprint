# AppShell

## Purpose

AppShell places persistent [Sidebar](sidebar.md) navigation and an optional
context panel beside the main application content. It owns the page columns,
not navigation or panel state.
ApplicationShell composes the standard frame when a product wants the complete
shared chrome — either a console with a rail, or a single-surface top bar.

## Anatomy

Console with rail (default):

```
AppShell
├── Sidebar
├── AppShellMain
│   ├── Header or PageHeader (optional)
│   └── page content
└── AppShellPanel (optional)
```

Single-surface top bar (`layout="topbar"`):

```
AppShell[data-layout="topbar"]
└── AppShellMain
    ├── Header (brand, primaryAction, header)
    └── page content
```

The console slots are direct children. AppShell is a `div`; AppShellMain is a
`main` with `min-width: 0`, so wide tables and log lines cannot push the
Sidebar off screen. Sidebar owns its header, body, and footer.

ApplicationShell takes `brand`, optional `primaryAction`, optional `header`,
and page content. The default `layout="sidebar"` also takes navigation groups
and optional `footer`. A destination contains `href`, `label`, optional
`active`, optional `onClick`, and optional leading or trailing content. The
caller still decides the current destination and whether a destination follows
its link or changes a view in place.

```tsx
<ApplicationShell
  brand={<ProductBrand />}
  navigation={[{
    label: "Applications",
    destinations: apps.map((app) => ({
      href: `#app-${app.id}`,
      label: app.name,
      active: app.id === currentId,
      onClick: () => open(app.id),
    })),
  }]}
  header={<CurrentLocation />}
  footer={<ProductSettings />}
>
  {page}
</ApplicationShell>
```

```tsx
<ApplicationShell
  layout="topbar"
  brand={<ProductBrand />}
  primaryAction={<CreateProject />}
  header={<BoardChrome />}
>
  {page}
</ApplicationShell>
```

When `onClick` is present, ApplicationShell prevents link navigation and calls
it. Without `onClick`, the destination remains a normal link. Use
`navigationLabel` to distinguish this navigation landmark when the default
`Primary` label is not specific enough.

### Optional sidebar collapse

Set `collapsible` to add a toggle to the sidebar header by default.
Use `togglePlacement="header"` to place the same control at the start of the
main header. If the header slot is empty, the shell creates a header for the
toggle. Omitting `togglePlacement`, or choosing `"sidebar"`, keeps the existing
placement. The option only applies to collapsible sidebar layouts.

Both positions retain the same label, `aria-controls`, `aria-expanded` and
focus recovery. There is exactly one toggle; do not hide an internal control
with CSS. Both positions hide it at the existing narrow breakpoint. The sidebar starts
expanded; `defaultCollapsed` changes that initial state. `collapsed` and
`onCollapsedChange` provide controlled state when the product needs to store
the user's preference. Navigation updates do not reset the state. Kiso does
not write to browser storage.

```tsx
<ApplicationShell
  collapsible
  collapsed={sidebarCollapsed}
  onCollapsedChange={setSidebarCollapsed}
  brand={<ProductBrand />}
  navigation={groups}
>
  {page}
</ApplicationShell>
```

Use each destination's `leading` slot for its icon. Collapsed destinations keep
their accessible labels and active indication; destinations without icons keep
visible text. The collapsed header retains the toggle. Primary action, group
labels, trailing content, and footer are hidden, and expanding brings them
back. The open brand is hidden too. Pass `brandMark` to keep the brand's mark
in the rail: the mark is the expand control, named "Expand sidebar", and hover
or focus shows the expand icon in its place. These props apply only to
`layout="sidebar"`.

```tsx
<ApplicationShell
  collapsible
  shellLayout
  brand={<ProductBrand />}
  brandMark={<BrandMark>H</BrandMark>}
  primaryAction={<CreateProject />}
  navigation={groups}
>
  {page}
</ApplicationShell>
```

A hand-composed Sidebar gets the same rail mark from a Button that holds
`<span className="sidebar-rail-mark">` and an icon with class
`sidebar-rail-open`.

### Shell layout

`shellLayout` applies the [shell layout pattern](../patterns/shell-layout.md)
from 1024px:

- The Header and the sidebar header share one bar height,
  `--app-shell-bar-height`. Both are border-box with no block padding, so the
  bottom lines meet in every `variant`.
- The brand starts at `--app-shell-brand-inset` from the sidebar edge: in the
  open sidebar, in the rail, and in a `layout="topbar"` Header. The inset
  centres a `--size-control-sm` mark in the rail.
- The sidebar header has a `--color-accent-surface` fill and a
  `--color-primary` stripe on its bottom edge, `--app-shell-brand-stripe`
  thick. The stripe is an inset shadow, so the bar keeps its height. The brand
  centres in the space above the stripe. `data-brand-stripe="none"` removes
  it. See [Brand stripe](#brand-stripe).
- Navigation icons start under the centre of the mark and keep their place
  when the sidebar collapses.
- `primaryAction` moves out of the bar into `.sidebar-actions`, below it. Content
  below the brand row does not grow the bar.
- With `headerVariant="floating"`, the brand moves into the floating Header,
  which spans the screen. The sidebar starts below it and the rail has no mark.
- Below 1024px the phone Header shows `brandMark`, or the brand when there is
  no `brandMark`.

Without `shellLayout`, the shell keeps its earlier geometry.

### Console shell

`ConsoleShell` is the console's ApplicationShell with the choices made: a
`shellLayout`, a collapsible sidebar, the toggle in the Header,
`phoneNavigation="bottom"` and `headerVariant="default"`.

```tsx
<ConsoleShell
  brand={<Lockup />}
  brandMark={<Mark />}
  navigation={groups}
  breadcrumb={[{ label: "Console", href: "/" }, { label: "Clusters" }]}
  account={{ identity: email, theme, onThemeChange, onSignOut, href: "/account" }}
>
  <ListPage …/>
</ConsoleShell>
```

- The Header holds `.app-shell-breadcrumb`, then the account button. Below
  700px the breadcrumb shows its last item only.
- The account button opens a Popover, `.app-shell-account`: the identity,
  an Account link when `account.href` is set, a ThemeSelector,
  `account.language` when set, and Sign out. Escape closes it and returns
  focus to the button.
- The children render inside the one `.page`. A screen does not add its own.

The control uses the current appearance tokens. It does not choose a border
style, corner shape, accent, or theme for the product.

### Optional context panel

Place `AppShellPanel` after `AppShellMain` for settings, an inspector, or
contextual tools. It renders an `aside` at the inline end, opposite Sidebar.
Give it an accessible name with `aria-label` or `aria-labelledby`.
ApplicationShell accepts the same element through its `panel` slot in either
layout.

`hidden` removes the panel and its column from view while keeping its children
mounted. A direct Sidebar with `hidden` also releases its whole column.
Either side can hide independently. Sidebar's existing `collapsed` mode still
keeps a compact navigation rail.

```tsx
<AppShell>
  <Sidebar hidden={!navigationOpen}>{navigation}</Sidebar>
  <AppShellMain>{header}{page}</AppShellMain>
  <AppShellPanel hidden={!settingsOpen} aria-label="Settings">
    {settings}
  </AppShellPanel>
</AppShell>
```

The caller owns open state and toggle Buttons. Keep the toggles outside the
regions they hide, connect them with `aria-controls` and `aria-expanded`, and
return focus to the matching toggle before hiding a focused region. The panel
does not trap focus or close when the user interacts with the main content.
Closing it must not discard form values.

`AppShellPanelToggle` is a Button with required `aria-controls` and
`aria-expanded` props. Its default `placement="header"` stays in normal flow.
`placement="floating"` puts it halfway down the viewport's inline end. While
expanded, it follows the panel's outer edge; while closed, it returns to the
viewport edge. Use floating placement in a full-page shell. Embedded previews
should keep header placement.

Place the toggle in AppShellMain, directly or inside its Header, outside the
panel it controls. Floating placement reserves a strip beside the main content
so the button cannot cover content, actions, or its scrollbar. The strip stays
available while the panel is closed and disappears with header placement.
On narrow screens the strip and button use the minimum touch width. Prefer an
icon with an accessible name there.

Reuse the same Button to open and close. It retains native Enter/Space behavior and
accepts a custom label and children. On narrow screens, floating placement
stays at the viewport edge; applications adapting the panel to a Drawer use
the Drawer's close control while its modal overlay is open.

```tsx
<AppShellPanelToggle
  placement="floating"
  aria-controls="settings-panel"
  aria-expanded={settingsOpen}
  onClick={() => setSettingsOpen(open => !open)}
/>
```

The panel width defaults to `--size-sidebar`. Set `--app-shell-panel-width`
on the host shell to allocate a different width. On desktop it stays at the
top of the viewport and scrolls within its own column. At 1023px and below,
it stacks after the main content with a maximum height of 50vh. Applications
that need an overlay on narrow screens can render the same controls in
[Drawer](drawer.md), with its modal focus and dismissal behavior.

## Variants

`layout="sidebar"` (default) mounts Sidebar with brand and primary action in
SidebarHeader, navigation in SidebarBody, and optional footer. The optional
`header` slot stays in the main column.

`layout="topbar"` omits Sidebar entirely. Brand, optional primary action, and
the optional `header` slot render together in Header. Do not pass `navigation`
or `footer` in this mode — there is no rail to host them.

Compose [Header](header.md) and [PageHeader](page-header.md) inside the main
slot as the page requires when using AppShell directly.

### Inset content

`variant="inset"` adds space around the shell and a border around its main
content. `variant="default"` keeps the existing edge-to-edge layout. Both
AppShell and ApplicationShell accept this option, independently of `layout`.

Set `data-app-shell="inset"` on `html` to choose the frame across an
application. Omit `variant` to follow that preference. An explicit `variant`
overrides it for one shell. Without either setting, the default stays
edge-to-edge. On the gallery's Theme page, set it under Layout > Shell >
Application frame.

### Outer frame

`data-app-shell-outer` on `html` sets the space around an inset frame. It has
no effect on the default variant.

| Value | Result |
| --- | --- |
| `auto` (or omitted) | `full` from 700px wide, `none` below 700px. |
| `full` | The full frame at every width: `--spacing-lg` around it, its border and its corners. |
| `compact` | `--spacing-sm` around the frame, at half the corner size. |
| `none` | No outer space, border, corners or corner marks. The main area meets the screen edges, as in the default variant. |

The 700px breakpoint is a fixed media query. CSS custom properties cannot drive
media queries, so set the attribute to choose another behavior. With a
background style, `full` keeps its usual extra `--spacing-lg` canvas margin,
`compact` replaces both with one `--spacing-sm`, and `none` removes both.
Panels inside the main area keep their own frames in every mode. On the
gallery's Theme page, set it under Layout > Shell > Outer spacing.

### Shell bottom

`data-shell-bottom` on `html` sets how an inset frame meets the bottom of its
shell. A top-level shell ends at the viewport, and a nested shell, such as a
preview, ends at its own bottom edge. It has no effect on the default variant.

| Value | Result |
| --- | --- |
| `default` (or omitted) | The outer space, bottom border, bottom corners, shadow and bottom corner marks stay. |
| `fill` | The main area runs to the bottom edge of its shell. On a phone, a top-level shell stops at the top of the BottomNav, and a nested shell still runs to its own bottom edge. Its bottom corners are square and it has no bottom border. The shell clips the shadow and the bottom corner marks. |

`data-shell-bottom-style` marks that edge. It applies only with `fill`.

| Value | Result |
| --- | --- |
| `none` (or omitted) | No mark. |
| `fade` | The page content fades out over `--spacing-2xl` at the bottom, to show that more content follows. |

On the gallery's Theme page, set them under Layout > Shell > Shell bottom and
Bottom style.

### Shell right

`data-shell-right` on `html` sets how an inset frame meets the inline-end edge
of its shell. It has no effect on the default variant.

| Value | Result |
| --- | --- |
| `default` (or omitted) | The outer space, end border, end corners, shadow and end corner marks stay. |
| `fill` | The shell has no outer space at its inline-end edge. The main area runs to that edge. Its end corners are square and it has no end border. The shell clips the shadow and the end corner marks. From 1024px, a visible AppShellPanel takes the edge, and the main area keeps its frame beside it. A main area that reserves space for a floating panel toggle also keeps its frame. |

`fill` combines with `data-shell-bottom="fill"`. On the gallery's Theme page,
set it under Layout > Shell > Shell right.

### Brand bar

`data-brand-bar` on `html` sets how the console brand bar meets the main top
bar. It applies from 1024px wide to shells with a `data-shell-layout`, such as
ConsoleShell.

| Value | Result |
| --- | --- |
| `separate` (or omitted) | The bar stays in the sidebar column, with its own rounded corner in an inset frame. |
| `full` | On both `default` and `inset` shells, the 2px `--color-primary` brand stripe runs continuously edge-to-edge across the brand header and the top bar. In an inset frame, the brand bar fill also spans the full row behind the top bar, the top bar gains a soft contact shadow, and on patterned backgrounds the sidebar meets the main panel while the canvas margin stays on the other sides. |

On the gallery's Theme page, set it under Layout > Shell > Brand bar.

### Brand stripe

`data-brand-stripe` on `html` sets the line under the sidebar brand header. It
applies from 1024px wide to shells with a `data-shell-layout`, open or
collapsed.

| Value | Result |
| --- | --- |
| `accent` (or omitted) | A 2px `--color-primary` stripe. With `data-brand-bar="full"`, it runs continuously across both the brand header and the top bar at the same bottom edge on both `default` and `inset` shells. |
| `none` | No stripe. The header keeps its 1px `--color-border` bottom border, matching the top bar's 1px `--color-border` line on both `default` and `inset` shells. |

Both values keep the bar height, so the brand header and the top bar keep a
shared bottom edge. On the gallery's Theme page, set it under Layout > Shell >
Brand stripe.

An embedded preview can mark its content wrapper with
`data-slot="app-shell-main"` to receive the frame without nesting main landmarks.

The inset frame uses the current Theme settings for border style, corner
size, and corner marks. Colors follow the active theme and palette. It does
not force rounded corners. The surrounding area uses `--color-sidebar`; the
main area uses `--color-background` and `--color-border`. With a patterned
background, the surrounding area uses the canvas paper instead
(`--color-background`, or the accent surface with accent paper), so the canvas
reads as one surface and only the frame border separates the inside from the
outside. The sidebar and the side panel take the same paper.
The main frame and its outer corner marks paint above both adjacent rails.

```tsx
<ApplicationShell
  variant="inset"
  collapsible
  brand={<ProductBrand />}
  navigation={groups}
>
  <div className="page">
    <PageHeader variant="editorial">
      <PageHeaderTitle>Your homelab</PageHeaderTitle>
      <PageHeaderDescription>
        Applications, machines, and images in one place.
      </PageHeaderDescription>
    </PageHeader>
    {content}
  </div>
</ApplicationShell>
```

PageHeader's variant controls the heading. AppShell's variant controls the
frame. Either can be used alone.

## Sizes

The Sidebar column uses `--size-sidebar`; the main column takes the remaining
width with a zero minimum. The shell has a minimum height of one viewport.
The collapsed rail leaves room for touch targets and navigation padding.
At widths of 1023px or less, a sidebar layout becomes one column.
ApplicationShell moves the Sidebar into a Drawer that opens from a menu
button at the start of the Header. The Drawer holds the brand, the primary
action, the navigation with labels, and the footer, and it closes when a
destination is picked. Pass `drawerOpen` and `onDrawerOpenChange` to close it
from a control the Drawer cannot see, such as a menu that opens in a portal,
or mark such a control with `data-shell-navigate`. The Drawer renders the brand,
primary action and footer again rather than moving the sidebar's instances,
so keep any state they hold in the product (a controlled value) for the
Drawer and the sidebar to agree. An AppShell laid out by
hand stacks the Sidebar above the content instead, with a scrollable body and
a maximum height of 40vh. The desktop collapse toggle is hidden in both, and
resizing back to desktop restores the collapse state.

`layout="topbar"` is a single main column at every width. It does not rely on
the 1023px media query to collapse a sidebar track.

The inset variant reserves `--spacing-lg` around the shell within its viewport
height, or the space its [outer frame](#outer-frame) setting chooses. On desktop, a top-level inset shell keeps its frame, header, and sidebar
in place while its page container scrolls. Wrap page content in one container,
such as `.page`, beside the optional Header. This keeps the top border and
corner marks visible during scrolling. Embedded shells keep their natural
height. On narrow screens the document scrolls as in the default variant.
Below 700px the frame is removed unless `data-app-shell-outer` keeps it.

### Phone navigation

Below 1024px ApplicationShell's sidebar layout opens its navigation in a
Drawer, as described under Sizes. `phoneNavigation="bottom"` puts the same
destinations in a [BottomNav](bottom-nav.md) below 700px instead: each
destination's `leading` content is its icon, and a string or number in
`trailing` is its badge. Other `trailing` content, such as a
[Dot](dot.md), sits where the badge would. The Header shows the brand, and the menu button
is hidden. `primaryAction` moves to the Header, after the brand and at its
end, so it is visible on every screen whatever the number of destinations;
the Drawer that held it cannot open. Keep it compact there, as an icon
button or a short label. A menu passed as `primaryAction` opens from the
Header. Between 700px and 1023px the Drawer stays and holds
`primaryAction` as before. The
default, `phoneNavigation="drawer"`, uses the Drawer at every width below
1024px. The bar holds five destinations. With more, it shows the first four
and a More button; More opens a bottom sheet with the other destinations,
in their groups, and the footer.

`layout="topbar"` has no navigation groups. Pass a BottomNav to its
`bottomNav` slot. When AppShell is laid out by hand, place the BottomNav as a
direct child of AppShell after AppShellMain. In both cases the shell reserves
bottom space for the bar, and above 700px the bar does not render, so keep
the same destinations in the Header.

### Breakpoints

| Width | What changes |
| --- | --- |
| 1023px and below | The sidebar becomes a Drawer or stacks above main. Tabs with `sections` become section headers. |
| 720px and below | Lifecycle moves its verbs to a sheet. |
| 699px and below | The inset frame meets the screen edges unless `data-app-shell-outer` keeps it. BottomNav shows. The Momoi watermark shrinks to 64px. |

These are fixed media queries. CSS custom properties cannot drive media
queries, so a product changes the result with the documented attributes and
props, not with a breakpoint token.

## States

The shell stays in place while page content loads, fails, or becomes empty.
Those states belong inside AppShellMain. There is no disabled or active shell.

## Accessibility

- Use one main landmark for the page. Do not nest another `main` inside
  AppShellMain.
- Give the Sidebar's navigation an accessible name and provide a skip link to
  the main content.
- Keep navigation available when the Sidebar is hidden. ApplicationShell's
  phone Drawer is a dialog named "Navigation"; it traps focus while open and
  returns it to the menu button when it closes. AppShell on its own does not
  create a mobile menu or manage its focus.
- A top-bar layout has no Sidebar navigation landmark; put destinations in the
  Header or elsewhere in the product chrome.
- The collapse Button names its action and exposes `aria-expanded` and
  `aria-controls`. If collapsing would hide the focused control, focus moves
  to the toggle. Enter and Space activate it through native Button behavior.

### Keyboard

No shell keymap. Tab follows the controls in DOM order; navigation and Drawer
retain their own keyboard behavior.

## Terminal

In a terminal, AppShell is `tui-kiso` `AppShell`. It draws nothing, like
`Grid`: it takes the screen `Rect` and returns the areas for the app bar,
the sidebar, the page and the footer. The app draws a widget in each one:
`Header`, `Sidebar`, the page and `KeyHints`.

| Screen | Terminal form |
| --- | --- |
| Under 80 by 24 | `too_small()` is true. Draw `message()`, a centered "Terminal too small", and nothing else. |
| Under 100 columns | The sidebar collapses: there is no `sidebar` area and `collapsed` is true. A key opens it as an `overlay` on its side; draw it last with `paint_overlay`. |
| 100 columns and more | The sidebar sits beside the page, four columns from it. |
| Sidebar side | `.side(Side::Left)` or `.side(Side::Right)`, the crate option. |
| Page width | `.page_width(PageWidth::Full)`, the default, or `PageWidth::Contained`: at most 88 columns, six grid tracks. |
| Page alignment | `.page_align(PageAlign::Start)`, `Center` or `End` places a contained page in the free columns. |

The screen keeps two columns on each side, or the columns `.margin(n)`
asks for; with 1, the rail of a card takes the first column of the screen.
The footer is the last row. With
`.header(true)`, the app bar is the first row and one blank row follows.
The page keeps two columns for its scrollbar. When the page would get fewer
than 60 columns, the sidebar collapses too. Every area is inside the
screen, whatever its size. The web variants (inset, floating, canvas) are
not drawn; the terminal has one form. See
[terminal interfaces](../terminal-interfaces.md).

## When to use

- An application with persistent navigation beside a changing page.
- A console containing tables, detail panes, and logs in its main column.
- A single-surface product whose chrome is one top bar (`layout="topbar"`).
- Use ApplicationShell when the product follows one of the two standard frames.
- Use AppShell directly when its Sidebar or Header composition differs.

## When NOT to use

- A standalone login or centered form. Use [Card](card.md) within the page.
- Two resizable content panes. Use [Split](split.md) inside the main content.
- Hiding a required rail with CSS. Prefer `layout="topbar"` or AppShell
  composed without Sidebar.

## Radix/shadcn mapping

No dedicated Radix primitive. Compose Sidebar and a semantic main region.
AppShell supplies Kiso's column layout; it does not add a Sidebar provider,
routing, or collapse state. ApplicationShell owns optional collapse state, or
accepts it from the product.

## Canvas appearance

The [appearance attributes](../tokens.md#frames-scopes-and-backgrounds) style
an inset main frame independently from its inner panels. AppShell owns one
background behind its content column. The background excludes the navigation
and context panel and follows their expanded or hidden state.

Momoi uses the symbol alone, with equal edge insets and the same frame margin
as other patterns. Translucent fill changes background paint only. Text, fields and
portalled overlays stay opaque. An embedded AppShell does not repeat the
background unless it has `data-background-canvas`.

The CSS works with the existing direct-child anatomy. No React provider,
extra wrapper, or gallery stylesheet is required.

`data-paper-tone="accent"` tints the canvas, cards and application rails with the current accent
surface. `data-background-placement` selects `inside`, `outside` or `both`.

`data-chrome-tone="solid"` paints the sidebar, the top bar and the navigation
drawer with the accent's 900 step in light and its 950 step in dark. The
chrome uses dark color scheme and light accent ink: `accent-50` text,
`accent-200` muted text, `accent-700` selection, hover and borders, `accent-800`
muted fills. Main keeps the page theme. On the sidebar, solid wins over
`data-paper-tone="accent"`. The default is `surface`, which keeps the theme
surfaces.
Translucent panel fill works with every background; text and native fields
remain opaque. Outside patterns keep an opaque main backing, except for the
Momoi signature that can extend behind translucent content.

### Aresta visual style

`data-visual-style="aresta"` gives the shell macOS System Settings chrome. From
1024px the sidebar floats inside the window with a small inset, a 1px hairline
and a 15px radius, clipping its contents to the rounded frame. When collapsed,
the floating rail narrows to a compact track with centered square icon pills
(expanding to `--size-touch-min` on coarse pointers), a centered brand mark
that keeps its horizontal alignment on expand/collapse, and centered 20px
hairline dividers between navigation groups. Its header drops the accent fill
and divider to match the frameless top bar. The active nav item is a solid
`primary` pill with `primary-foreground` text instead of the side stripe (with
high-contrast trailing badge fills for active items), main column topbar and
page inline spacing balance the floating rail inset symmetrically at 20px on
both sides from 1024px, and expanded nav groups are separated by space instead
of rules. Put
`.aresta-history` around two round ghost buttons for back and forward, and wrap
a nav icon in `.aresta-icon-badge` for the colored square. Settings sections
show their title above a 12px rounded card with inset row dividers.

In `kiso-nsh`, `AppShell` takes `sidebarHeader` for a slot above the nav, such
as a search field, and each `NavItem` takes `iconElement` for a custom icon
such as the colored square. Without `brand` or `sidebarHeader`, the Aresta
sidebar skips its empty header bar.

## Header variants

`headerVariant="plain"` forwards to Header in sidebar and topbar layouts.
It removes only the header fill and separator, including in inset frames.
`headerVariant="floating"` detaches the bar with a margin, rounded corners,
and a contact shadow, and pins it below the viewport top. Its shadow follows
`data-shadow-style`; see [Header](header.md#variants). Omission keeps the
existing header treatment.

`ApplicationShell` forwards `headerVariant` and `headerSize` to its Header in both layouts. Omit them to inherit the document Header preferences.
