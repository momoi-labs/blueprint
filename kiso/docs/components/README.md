# Kiso component catalog

Kiso documents each component in a Markdown contract covering anatomy, states,
accessibility, usage, and token consumption. Contracts include a Radix/shadcn
behavioral reference where one exists.

## Nucleus

- [RadioGroup](radio-group.md): Selects one value from visible standard, tile or segmented options.
- [FileDropzone](file-dropzone.md): Selects local files through a native picker or drop target.

- [Alert](alert.md): Communicates persistent in-page information, success, warnings, or errors.
- [Badge](badge.md): Labels status or compact metadata without becoming an action.
- [Button](button.md): Triggers a visible, text-labeled action without changing the URL.
- [Card](card.md): Groups related content and actions with visual separation.
- [Checkbox](checkbox.md): Toggles an option in a list or selects multiple values.
- [ChipInput](chip-input.md): Collects several structured values in one field, each with its own options.
- [CodeBlock](code-block.md): Shows read-only code with a title, copy, line numbers, diff markers and a highlight the product provides.
- [CodeEditor](code-editor.md): Edits code in a native textarea, with line numbers and a highlight the product provides, plus error and active line marks.
- [MarkdownEditor](markdown-editor.md): Edits short inline Markdown in a native textarea, with a format toolbar, variable completion and a preview the product renders.
- [Form](form.md): Composes fields and explicit submission actions in a native form.
- [FormActions](form-actions.md): Groups form actions and optional feedback, with inline or sticky placement.
- [FormField](form-field.md): Composes Label, a form control, HelperText, and ValidationMessage with consistent ID and ARIA wiring.
- [HelperText](helper-text.md): Provides persistent, non-error context for a form control.
- [IconButton](icon-button.md): Triggers a compact icon-only action with a required accessible name.
- [Input](input.md): Collects a single-line text-like value.
- [PasswordInput](password-input.md): Collects a secret, masked by default, with a Show/Hide action.
- [Label](label.md): Gives a form control its visible, programmatically associated name.
- [Link](link.md): Navigates to a URL while preserving native link behavior.
- [Settings](settings.md): Builds settings pages as split sections, a sidebar with a section menu, or a filterable parameter table, with rows that disable or hide their body.
- [Select](select.md): Chooses one value from a predefined set of options.
- [Combobox](combobox.md): Chooses one value from a long list by typing part of its name or description.
- [DetailSelect](detail-select.md): Chooses one value from illustrated options with rich explanations.
- [DetailOption](detail-option.md): Lays out an illustrated option in a list the product owns, such as an autocomplete.
- [MediaPreview](media-preview.md): Shows an image thumbnail or plays a short sound inside an option.
- [Skeleton](skeleton.md): Preserves known layout while its content is loading.
- [Spinner](spinner.md): Signals indeterminate work when the final layout is not represented.
- [Slider](slider.md): Picks one number from a bounded range by dragging a thumb.
- [Stepper](stepper.md): Changes a small bounded integer one step at a time.
- [Switch](switch.md): Changes one immediately applied boolean setting.
- [Kbd](kbd.md): Shows a key or a shortcut chord as keycaps.
- [Textarea](textarea.md): Collects multi-line free-form text.
- [ThemeSelector](theme-selector.md): Chooses between following the system colour scheme, forcing light, or forcing dark.
- [AccentSelector](accent-selector.md): Chooses which accent the interface uses: violet, terracotta, teal, cobalt, nocturne, tangerine, red, gold, lime, plum, stone, steel, snes, pine, blueprint, aresta, or noren.
- [Tooltip](tooltip.md): Adds nonessential pointer or keyboard context as progressive enhancement.

## Site

- [SiteSection](site-section.md): A full-width band of a site page, with a head, a body, a foot, a tone and a layout.
- [SiteHeader](site-header.md): A site's top bar that sticks, follows the band under it and folds into a menu.
- [SiteHeading](site-heading.md): A section's eyebrow, title, description and actions.
- [SiteFooter](site-footer.md): The last line of a site page: a start and an end.
- [FeatureGrid](feature-grid.md): Short facts side by side in joined cells.
- [FeatureList](feature-list.md): Facts as a list, each with a lead and its detail.
- [WindowFrame](window-frame.md): Window or terminal chrome around an example of a product.
- [PerspectiveStack](perspective-stack.md): Pages or cards fanned in depth.
- [ValidationMessage](validation-message.md): Explains a field-level validation error and how to fix it.

## Presentation

- [Slide](slide.md): A 1920 by 1080 canvas that scales as one picture, with layouts and a stepped reveal.
- [PresenterView](presenter-view.md): The speaker's screen: the current and next slides, notes, clocks and controls.

## Data

- [Chart](chart.md): Framed lines and stacked areas with synchronized inspection and exact values.
- [ChartLegend](chart-legend.md): Tabular series summaries.
- [Meter / Progress](meter.md): Measurements against limits and task completion.
- [BarGauge](bar-gauge.md): Labelled bars on a shared scale.

- [CommandPalette](command-palette.md): Searches and runs global actions or navigation from a keyboard-first overlay.
- [Diagram](diagram.md): Draws how routes, services and stores connect, as columns or rows of typed nodes joined by edges.
- [Dot](dot.md): Adds a decorative status mark beside readable text.
- [DropdownMenu](dropdown-menu.md): Presents contextual actions anchored to a specific object or trigger.
- [EmptyState](empty-state.md): Replaces an empty collection with an explanation and optional next action.
- [FilterInput](filter-input.md): Turns typed conditions into editable field/operator/value chips, with IN lists and nested AND/OR groups.
- [KV](kv.md): Describes one object through named facts.
- [LogView](log-view.md): Displays scrollable log output with follow-tail behavior.
- [OutputPanel](output-panel.md): Shows the output of a run: messages, a structured error and a typed result grid, in tabs.
- [TestRunner](test-runner.md): Lists unit-test results with a summary, filters and the have and want of each failure.
- [Search](search.md): Filters visible content such as a list or table.
- [Sparkline](sparkline.md): Draws the shape of one metric series at cell size.
- [Stat](stat.md): Presents a named metric with optional change and context.
- [StatusBadge](status-badge.md): Says a record's state in one of three tones, pulsing while work goes.
- [StepBar](step-bar.md): Summarises a run as one segment per step, coloured by state.
- [StepList](step-list.md): Lists a run's steps with a state, a label, a timing, and an output.
- [Table / DataTable](table.md): Presents structured records with optional sorting, selection, filtering, and pagination.

## Navigation and structure

- [Steps](steps.md): Shows explicit progress and available navigation in a guided flow.

- [Disclosure](disclosure.md): Native collapsible sections.
- [TimeRangeControl](time-range-control.md): Presets and exact ranges for a collected run, or live ranges that follow the wall clock.
- [DashboardGrid](dashboard-grid.md): Metric panels the reader moves, resizes and expands, on PaneGrid.
- [PaneGrid / GridPane](pane-grid.md): Summary panes on twelve columns that the reader resizes and moves, saved by the product.

- [AppShell / ApplicationShell](app-shell.md): Provides columns, an optional AppShellPanel with a header or floating toggle, or the complete shared application frame.
- [ConsoleShell](console-shell.md): A console frame with a collapsible sidebar, a breadcrumb and an account menu around one page.
- [BrandMark](brand-mark.md): Decorative letter or icon beside a product name.
- [BottomNav](bottom-nav.md): Puts a phone's main destinations in a bar fixed to the bottom edge.
- [Breadcrumb](breadcrumb.md): Shows the current location within a hierarchy.
- [ScopeSwitcher](scope-switcher.md): Shows and switches the current organization, project and resource in Header, keeping the page.
- [Header](header.md): Composes persistent application navigation and global actions.
- [DetailPage](detail-page.md): A detail screen body with a title, an optional action and tabs, each with content or an empty state.
- [FormPage](form-page.md): A create or edit screen body with a form in a card and FormActions that follow the mode.
- [Lifecycle](lifecycle.md): Groups a detail screen's status, verbs, and destructive action in one row.
- [ListPage](list-page.md): A list screen body with a title, one action, filters, a table and a count, with loading and empty states.
- [Navigation](navigation.md): Provides a generic semantic container for destination links.
- [PageHeader](page-header.md): Composes a page title, optional subtitle, and page-scoped action Buttons.
- [Pagination](pagination.md): Moves through known pages while exposing the current position.
- [Separator](separator.md): Marks a visual or semantic boundary in either orientation.
- [Sidebar](sidebar.md): Organizes persistent navigation into optionally collapsible sections.
- [Split / Pane / Splitter](split.md): Allocates width between related panes with pointer and keyboard resizing.
- [Tabs](tabs.md): Switches among related content panels within the same page context.

## Overlay

- [Drawer](drawer.md): Presents a viewport-adaptive panel, including a mobile alternative to Modal/Dialog.
- [Modal / Dialog](modal-dialog.md): Blocks the page for a focused task that requires attention or a decision.
- [Popover](popover.md): Shows rich, interactive contextual content anchored to a trigger.
- [Toast](toast.md): Reports transient system feedback without replacing in-page status or field errors.

## Required compositions

- [Form](form.md) with explicit submission includes fields and [FormActions](form-actions.md).

- [FormField](form-field.md) composes [Label](label.md) + [Input](input.md) (or another form control) + [HelperText](helper-text.md) + [ValidationMessage](validation-message.md).
- [ApplicationShell](app-shell.md) composes [Sidebar](sidebar.md) + [Navigation](navigation.md) + [Header](header.md) + page content, or a top-bar-only frame with brand in [Header](header.md).
- [Header](header.md) composes [Link](link.md) + [IconButton](icon-button.md) + optional [DropdownMenu](dropdown-menu.md) + optional [ScopeSwitcher](scope-switcher.md).
- [Table / DataTable](table.md) composes [EmptyState](empty-state.md), [Skeleton](skeleton.md), and [Pagination](pagination.md) for empty, loading, and paged states.
- [PageHeader](page-header.md) composes a title + optional subtitle + [Buttons](button.md).
- [ConsoleShell](console-shell.md) composes [ApplicationShell](app-shell.md) + [Breadcrumb](breadcrumb.md) + [Popover](popover.md) + [ThemeSelector](theme-selector.md).
- [ListPage](list-page.md), [FormPage](form-page.md) and [DetailPage](detail-page.md) compose [PageHeader](page-header.md) with [Table](table.md), [Form](form.md) + [FormActions](form-actions.md), or [Tabs](tabs.md), and [EmptyState](empty-state.md).
