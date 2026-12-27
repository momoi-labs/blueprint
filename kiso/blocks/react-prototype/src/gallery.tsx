import { usePaneLayout } from "./use-pane-layout";
import { BookOpen, Boxes, ChevronDown, Compass, FileText, Globe, Layers, LayoutDashboard, LayoutGrid, LayoutTemplate, ListTree, MessageSquare, PanelLeft, PanelLeftClose, PanelLeftOpen, Pencil, Plus, Search as SearchIcon, SquareArrowOutUpRight, SquareTerminal, Table2, TextCursorInput, ToggleLeft, UserRound, X, Palette, type LucideIcon } from "lucide-react";
import { VisuallyHidden } from "radix-ui";
import { StepsDemo, RadioGroupDemo, FileDropzoneDemo } from "./demos/guided-input-demo";
import { AlertDemo } from "./demos/alert-demo";
import { ToastDemo } from "./demos/toast-demo";
import { CodeBlockDemo } from "./demos/code-block-demo";
import { tsx } from "./code-highlight";
import { CodeEditorDemo } from "./demos/code-editor-demo";
import { MarkdownEditorDemo } from "./demos/markdown-editor-demo";
import { SettingsDemo } from "./demos/settings-demo";
import { OutputPanelDemo, TestRunnerDemo } from "./demos/code-output-demo";
import { DemoSettings, DemoSettingsContext, useDemoOptions } from "./demo-settings";
import { animateGalleryPanels } from "./gallery-motion";
import { useNarrow } from "./use-narrow";
import { InlineFieldsDemo } from "./demos/inline-fields-demo";
import { TableDemo } from "./demos/table-demo";
import { PaneGridDemo } from "./demos/pane-grid-demo";
// Catalogue previews. Every entry renders the published component, so the
// gallery cannot drift from what @momoi-labs/kiso-react ships.
import { FilterInputDemo } from "./demos/filter-input-demo";
import { ScopeSwitcherDemo } from "./demos/scope-switcher-demo";
import { DetailSelectDemo } from "./demos/detail-select-demo";
import { ComboboxDemo } from "./demos/combobox-demo";
import { MediaPreviewDemo } from "./demos/media-preview-demo";
import { FormDemo, FormActionsDemo } from "./demos/forms-demo";
import { MetricsDemo } from "./demos/metrics-demo";
import { DiagramDemo } from "./demos/diagram-demo";
import { StepBarDemo, StepListDemo } from "./demos/steps-demo";
import { ConsoleShellDemo, DetailPageDemo, FormPageDemo, LifecycleDemo, ListPageDemo, StatusBadgeDemo } from "./demos/screens-demo";
import { FeatureGridDemo, FeatureListDemo, PerspectiveStackDemo, SiteFooterDemo, SiteHeaderDemo, SiteHeadingDemo, SiteSectionDemo, WindowFrameDemo } from "./demos/site-demo";
import { PresenterViewDemo, SlideDemo } from "./demos/slide-demo";
import { Fragment, memo, useContext, useEffect, useId, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import {
  AccentSelector,
  type Accent,
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
  AppShell,
  AppShellMain,
  ApplicationShell,
  Badge,
  BrandMark,
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
  Button,
  PaneGrid,
  GridPane,
  Card,
  PanelShadow,
  CardContent,
  CardFooter,
  CardHeader,
  Checkbox,
  CodeBlock,
  Chip,
  ChipInput,
  ChipInputBox,
  ChipInputEmpty,
  ChipInputField,
  ChipInputList,
  ChipInputOption,
  ChipName,
  ChipOption,
  ChipOptionAdd,
  ChipRemove,
  ChipScope,
  ChipValue,
  CommandPalette,
  CommandPaletteEmpty,
  CommandPaletteGroup,
  CommandPaletteInput,
  CommandPaletteItem,
  CommandPaletteList,
  Dialog,
  DialogBody,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  Dot,
  Drawer,
  DrawerBody,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
  EmptyState,
  EmptyStateActions,
  EmptyStateDescription,
  EmptyStateTitle,
  FormField,
  Header,
  Input,
  KV,
  KVKey,
  KVValue,
  Label,
  Link,
  LogView,
  LogViewLevel,
  LogViewLine,
  LogViewTime,
  BottomNav,
  BottomNavBadge,
  BottomNavLink,
  Navigation,
  NavigationGroup,
  NavigationItem,
  NavigationLink,
  NavigationList,
  PageHeader,
  PageHeaderDescription,
  PageHeaderTitle,
  Pagination,
  PaginationNext,
  PaginationPage,
  PaginationPrevious,
  Pane,
  Popover,
  PopoverClose,
  PopoverContent,
  PopoverTrigger,
  Search,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Separator,
  Sidebar,
  SidebarBody,
  SidebarFooter,
  SidebarHeader,
  Skeleton,
  Sparkline,
  Spinner,
  Split,
  Splitter,
  Stat,
  StatDelta,
  StatFoot,
  StatHeader,
  StatLabel,
  StatValue,
  Switch,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  TerminalIcon,
  Textarea,
  ThemeSelector,
  Toasts,
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
  PasswordInput,
  ValidationMessage,
  useToast,
  accents as accentList,
} from "@momoi-labs/kiso-react";

const catalog = [
  ["steps", "Steps", "Navigation", "Explicit progress in a guided flow."],
  ["radio-group", "RadioGroup", "Forms", "Visible options with one selected value."],
  ["file-dropzone", "FileDropzone", "Forms", "Pick or drop local files."],
  ["button", "Button", "Controls", "Variants, sizes, disabled and loading."],
  [
    "icon-button",
    "IconButton",
    "Controls",
    "Compact actions with accessible names.",
  ],
  ["input", "Input", "Controls", "Default, disabled and invalid fields."],
  ["password-input", "PasswordInput", "Controls", "A masked secret with a Show/Hide action."],
  ["textarea", "Textarea", "Controls", "Multi-line text and configuration."],
  ["code-editor", "CodeEditor", "Controls", "Code with line numbers and a highlight you provide."],
  ["markdown-editor", "MarkdownEditor", "Controls", "Inline Markdown with a toolbar, variables and a live preview you render."],
  ["settings", "Settings", "Controls", "Settings as split sections, a sidebar, a filterable table or a dialog."],
  [
    "select",
    "Select",
    "Controls",
    "Single selection with keyboard navigation.",
  ],
  ["combobox", "Combobox", "Controls", "Search a long list and pick one option."],
  ["detail-select", "DetailSelect", "Controls", "Illustrated options with rich descriptions in a bounded overlay."],
  ["media-preview", "MediaPreview", "Controls", "Image thumbnails and audio you can play inside an option."],
  [
    "checkbox",
    "Checkbox",
    "Controls",
    "Checked, unchecked, mixed and disabled.",
  ],
  ["switch", "Switch", "Controls", "An immediately applied boolean setting."],
  [
    "chip-input",
    "ChipInput",
    "Controls",
    "Several structured values in one field.",
  ],
  ["filter-input", "FilterInput", "Controls", "Type conditions into editable chips, with IN lists and nested AND/OR groups."],
  ["form", "Form", "Forms", "Fields and explicit submission in one native form."],
  ["form-actions", "FormActions", "Forms", "Actions, optional feedback and sticky placement."],
  ["label", "Label", "Forms", "A visible, associated field name."],
  [
    "form-field",
    "FormField",
    "Forms",
    "Label, control, helper text and validation together.",
  ],
  ["helper-text", "HelperText", "Forms", "Instructions that remain visible."],
  [
    "validation-message",
    "ValidationMessage",
    "Forms",
    "A recoverable field error.",
  ],
  ["search", "Search", "Data", "Filter a visible collection."],
  ["badge", "Badge", "Data", "Neutral, info, success, warning and danger."],
  [
    "table",
    "Table / DataTable",
    "Data",
    "Records, native headers and row actions.",
  ],
  ["empty-state", "EmptyState", "Data", "No items and a useful next action."],
  ["stat", "Stat", "Data", "One figure and how it is moving."],
  ["sparkline", "Sparkline", "Data", "One metric's shape at cell size."],
  ["chart", "Chart", "Data", "Lines, stacked areas, gaps, and synchronized inspection."],
  ["chart-legend", "ChartLegend", "Data", "Per-series summary: minimum, maximum, average, current, or percentiles."],
  ["meter", "Meter / Progress", "Feedback", "Measured ratios and task completion."],
  ["bar-gauge", "BarGauge", "Data", "Labelled bars on a shared scale."],
  ["disclosure", "Disclosure", "Structure", "Native collapsible sections."],
  ["time-range-control", "TimeRangeControl", "Controls", "Presets and exact ranges for a run, or live ranges that follow the clock."],
  ["dashboard-grid", "DashboardGrid", "Structure", "Responsive panels on twelve columns."],
  ["pane-grid", "PaneGrid", "Structure", "Summary panes the reader resizes and moves."],
  ["kv", "KV", "Data", "Fixed facts as terms and values."],
  ["diagram", "Diagram", "Data", "How routes, services and stores connect."],
  ["dot", "Dot", "Data", "Status as a mark beside a name."],
  ["status-badge", "StatusBadge", "Data", "A status in one of three tones, pulsing while work goes."],
  ["code-block", "CodeBlock", "Data", "Read-only code with copy, diff markers and folding."],
  ["log-view", "LogView", "Data", "Streamed output that follows the tail."],
  ["output-panel", "OutputPanel", "Data", "Messages, an error and a result grid from a run of code."],
  ["test-runner", "TestRunner", "Data", "Unit-test results with filters and the have and want of a failure."],
  ["step-list", "StepList", "Data", "A run's steps with a state, a timing and an output."],
  ["step-bar", "StepBar", "Data", "The same run as one segment per step."],
  ["card", "Card", "Structure", "Header, body and footer with corner marks."],
  [
    "page-header",
    "PageHeader",
    "Structure",
    "A title, context and page actions.",
  ],
  ["lifecycle", "Lifecycle", "Structure", "A detail screen's status, verbs and destructive action."],
  ["list-page", "ListPage", "Structure", "A list screen: title, action, filters, table and count."],
  ["form-page", "FormPage", "Structure", "A create or edit screen with buttons that follow the mode."],
  ["detail-page", "DetailPage", "Structure", "A detail screen: title, action and tabs."],
  ["header", "Header", "Structure", "Shared navigation and global status."],
  ["brand-mark", "BrandMark", "Structure", "A decorative letter or product icon."],
  [
    "sidebar",
    "Sidebar",
    "Structure",
    "Grouped destinations and current location.",
  ],
  [
    "app-shell",
    "ApplicationShell",
    "Structure",
    "Console with a sidebar rail, or a single-surface top bar.",
  ],
  ["console-shell", "ConsoleShell", "Structure", "A console frame: sidebar, breadcrumb and account menu."],
  [
    "split",
    "Split / Pane / Splitter",
    "Structure",
    "List and detail either side of a resizable divider.",
  ],
  ["separator", "Separator", "Structure", "A rule between groups, either axis."],
  [
    "navigation",
    "Navigation",
    "Navigation",
    "Semantic links and active destinations.",
  ],
  ["bottom-nav", "BottomNav", "Navigation", "Main destinations in a bar at the bottom of a phone."],
  ["breadcrumb", "Breadcrumb", "Navigation", "Location within the console."],
  ["scope-switcher", "ScopeSwitcher", "Navigation", "Org, project and resource switchers in Header that keep the page."],
  ["link", "Link", "Navigation", "Navigation using a real anchor."],
  ["tabs", "Tabs", "Navigation", "Related panels with arrow-key navigation."],
  ["pagination", "Pagination", "Navigation", "Move between known pages."],
  [
    "theme-selector",
    "ThemeSelector",
    "Navigation",
    "Follow system, light and dark.",
  ],
  [
    "accent-selector",
    "AccentSelector",
    "Navigation",
    "Violet, terracotta, teal, cobalt, nocturne, tangerine, red, gold and lime.",
  ],
  ["site-section", "SiteSection", "Site", "Full-width bands of a site page, with a tone and a layout."],
  ["site-header", "SiteHeader", "Site", "A site's top bar that sticks, follows the band under it and folds into a menu."],
  ["site-heading", "SiteHeading", "Site", "A section's eyebrow, title, description and actions."],
  ["site-footer", "SiteFooter", "Site", "The page's last line: a start and an end."],
  ["feature-grid", "FeatureGrid", "Site", "Short facts side by side in joined cells."],
  ["feature-list", "FeatureList", "Site", "Facts as a list, each with a lead."],
  ["window-frame", "WindowFrame", "Site", "Window or terminal chrome around an example."],
  ["perspective-stack", "PerspectiveStack", "Site", "Pages or cards fanned in depth."],
  ["slide", "Slide", "Presentation", "A 16:9 slide that scales as one canvas, in fifteen layouts, with a stepped reveal."],
  ["presenter-view", "PresenterView", "Presentation", "The speaker's screen: current and next slide, notes and clocks."],
  ["alert", "Alert", "Feedback", "Persistent information, success and errors."],
  ["spinner", "Spinner", "Feedback", "An operation in progress."],
  ["skeleton", "Skeleton", "Feedback", "The shape of content while loading."],
  ["toast", "Toast", "Feedback", "Transient feedback with dismissal."],
  [
    "modal-dialog",
    "Modal / Dialog",
    "Overlays",
    "Task dialogs and destructive confirmations.",
  ],
  ["drawer", "Drawer", "Overlays", "A task panel at the viewport edge."],
  [
    "popover",
    "Popover",
    "Overlays",
    "Contextual content anchored to a control.",
  ],
  [
    "dropdown-menu",
    "DropdownMenu",
    "Overlays",
    "Contextual actions and keyboard focus.",
  ],
  ["tooltip", "Tooltip", "Overlays", "A nonessential hint on hover or focus."],
  [
    "command-palette",
    "CommandPalette",
    "Overlays",
    "Search commands and destinations from the keyboard.",
  ],
] as const;

type CatalogId = (typeof catalog)[number][0];

// Default panes span three columns, wide panes six, and full panes twelve.
// Demos too wide to share the page with their open options. Their options
// wait behind an "Options" link next to the description.

const catalogSize: Partial<Record<CatalogId, "wide" | "full">> = {
  textarea: "wide",
  steps: "full",
  "radio-group": "wide",
  "file-dropzone": "wide",
  select: "wide",
  combobox: "wide",
  "detail-select": "wide",
  "media-preview": "wide",
  "chip-input": "wide",
  "filter-input": "wide",
  "time-range-control": "wide",
  "form-field": "wide",
  table: "wide",
  chart: "wide",
  "chart-legend": "wide",
  "log-view": "wide",
  "output-panel": "wide",
  "test-runner": "wide",
  "step-list": "wide",
  "step-bar": "wide",
  lifecycle: "wide",
  alert: "wide",
  "dashboard-grid": "wide",
  "pane-grid": "full",
  diagram: "full",
  "page-header": "wide",
  header: "wide",
  "app-shell": "wide",
  "console-shell": "wide",
  "list-page": "wide",
  "form-page": "wide",
  "detail-page": "wide",
  split: "wide",
  breadcrumb: "wide",
  "scope-switcher": "wide",
  "site-section": "wide",
  "site-header": "wide",
  "site-heading": "wide",
  "site-footer": "wide",
  "feature-grid": "wide",
  "window-frame": "wide",
  slide: "full",
  "presenter-view": "full",
  tabs: "wide",
  pagination: "wide",
  "modal-dialog": "wide",
  drawer: "wide",
  "command-palette": "wide",
};

// Keyboard shortcuts a component adds, listed under its demo.
const shortcuts: Record<string, readonly (readonly [keys: string[], action: string])[]> = {
  "dashboard-grid": [
    [["V"], "Expand the focused panel, or the one under the pointer"],
    [["Esc", "V"], "Close the expanded panel"],
  ],
};

const snippets: Record<string, string> = {
  diagram: '<Diagram label="storefront topology" shadowStyle="hard">\n  <DiagramColumn>\n    <DiagramNode id="host" kind="route" label="Hostname" title="loja.varejo.com.br">\n      https://loja.varejo.com.br\n    </DiagramNode>\n  </DiagramColumn>\n  <DiagramColumn>\n    <DiagramNode id="repo" kind="repository" title="storefront" accent>\n      {"github.com/varejo/storefront\\nport: 8000"}\n    </DiagramNode>\n  </DiagramColumn>\n  <DiagramColumn>\n    <DiagramNode id="db" kind="database" title="varejo-prod">postgres:17</DiagramNode>\n    <DiagramNode id="cache" icon={Zap} label="Cache" title="varejo-cache" status="failed" borderStyle="dash">redis:7</DiagramNode>\n  </DiagramColumn>\n  <DiagramEdge from="host" to="repo" label=":8000" />\n  <DiagramEdge from="repo" to="db" label="DATABASE_URL" />\n  <DiagramEdge from="repo" to="cache" label="REDIS_URL" line="dotted" tone="danger" />\n</Diagram>',
  steps: '<Steps label="Progress" items={items} current={current} onStepChange={setCurrent} />',
  "radio-group": '<RadioGroup label="Format" value={format} onValueChange={setFormat} variant="tiles">\n  <RadioGroupItem value="compact" label="Compact" />\n  <RadioGroupItem value="full" label="Full" />\n</RadioGroup>',
  "password-input": '<FormField label="Password">\n  <PasswordInput name="password" />\n</FormField>',
  "code-block": '<CodeBlock terminal title="Deploy from CI" copy="command" highlight={bash}\n  code={command} />\n\n<CodeBlock diff title="Changes" highlight={yaml} code={changes} />',
  "output-panel": '<CodeEditor value={code} onChange={(event) => setCode(event.target.value)} errorLine={4} activeLine={3} />\n<OutputPanel title="Output" meta={<Badge variant="success">live</Badge>} tabs={[\n  { value: "messages", label: "Messages", content: <><OutputMessages messages={messages} /><ErrorDetail code="42P01" message={message} line={4} onJump={setErrorLine} /></> },\n  { value: "result", label: "Result", content: <ResultGrid columns={columns} rows={rows} durationLabel="4 ms" /> },\n]} />',
  "test-runner": '<TestRunner tests={results} planCount={5} durationLabel="13 ms"\n  onRerun={run} onRerunFailed={runFailed} onJump={(test) => setErrorLine(test.line)}\n  labels={{ summary: (passed, total) => `${passed}/${total} passaram` }} />',
  "settings": '<SettingsSplit>\n  <SettingsSection title="PDF output" meta={changed}>\n    <SettingsRow title="Watermark" active={on} whenInactive="disable"\n      control={(ids) => <Switch checked={on} onCheckedChange={setOn} aria-labelledby={ids.titleId} />}>\n      <FormField label="Watermark text"><Input /></FormField>\n    </SettingsRow>\n  </SettingsSection>\n</SettingsSplit>\n\n<SettingsDialogContent>\n  <DialogHeader>\n    <DialogTitle>Project settings</DialogTitle>\n    <SettingsFilterBar><Search aria-label="Filter settings" /></SettingsFilterBar>\n  </DialogHeader>\n  <DialogBody>\n    <SettingsSplit>\n      <SettingsSection title="Access" framed={false} reserveMeta={false}>\n        <SettingsRow title="Guest link lifetime" control={days}\n          origin={<><span>Workspace default: 3</span><SettingsOriginAction onClick={restore}>Restore</SettingsOriginAction></>} />\n      </SettingsSection>\n    </SettingsSplit>\n  </DialogBody>\n  <DialogFooter><DialogClose asChild><Button size="sm">Close</Button></DialogClose></DialogFooter>\n</SettingsDialogContent>',
  "markdown-editor": '<FormField label="PDF footer strip" error={errors.strip}>\n  <MarkdownEditor value={strip} onChange={(event) => setStrip(event.target.value)}\n    variables={[{ token: "{nome}", label: "Student name" }]} maxLines={3}\n    renderPreview={(value) => <InlineMarkdown source={value} />} />\n</FormField>',
  "code-editor": '<FormField label="Startup script">\n  <CodeEditor value={script} onChange={(event) => setScript(event.target.value)}\n    highlight={(code) => ({ __html: Prism.highlight(code, Prism.languages.bash, "bash") })} />\n</FormField>',
  "file-dropzone": '<FileDropzone label="Choose a file" accept=".txt" onFilesSelected={setFiles} />',

  "filter-input": `const fields: FilterField[] = [
  { key: "status", type: "text", values: ["active", "paused"] },
  { key: "region", type: "text", values: ["eu", "us"] },
  { key: "lag", type: "number" },
];
const [filters, setFilters] = useState<FilterNode[]>([]);

<FilterInput label="Find replicas" fields={fields}
  value={filters} onValueChange={setFilters} />

// Type: (status=active OR status=paused) AND region IN (eu, us)
// Only confirmed filters reach onValueChange. Query data in the product.`,
  "chip-input":
    '<ChipInput>\n  <ChipInputBox>\n    <Chip>\n      <ChipName>npm:t3</ChipName>\n      <ChipValue value="latest" onCommit={setVersion} />\n      <ChipOptions label="npm:t3 options" count={1}>\n        <FormField label="allow_builds" value={allowBuilds} onChange={...} />\n      </ChipOptions>\n      <ChipRemove aria-label="Remove npm:t3" onClick={remove} />\n    </Chip>\n    <ChipInputField value={query} onChange={...} onRemoveLast={removeLast} />\n  </ChipInputBox>\n  <ChipInputList aria-label="Dependency suggestions">\n    <ChipInputOption onSelect={add}>node</ChipInputOption>\n  </ChipInputList>\n</ChipInput>',
  "brand-mark":
    '<div className="brand">\n  <BrandMark>N</BrandMark>\n  <span>Northstar</span>\n</div>\n<div className="brand">\n  <BrandMark><TerminalIcon /></BrandMark>\n  <span>Kiso 基礎</span>\n</div>',
  button:
    '<Button variant="primary">Create project</Button>\n<Button variant="destructive">Remove</Button>\n<Button size="sm" disabled>Unavailable</Button>',
  "icon-button":
    '<Button variant="ghost" className="btn-icon" aria-label="Add project">\n  <PlusIcon aria-hidden="true" />\n</Button>',
  input: '<Input aria-label="Project name" placeholder="my-project" />',
  textarea:
    '<Label htmlFor="notes">Notes</Label>\n<Textarea id="notes" rows={4} />',
  select:
    '<Select defaultValue="English" onValueChange={setLanguage}>\n  <SelectTrigger aria-label="Language"><SelectValue /></SelectTrigger>\n  <SelectContent>\n    <SelectItem value="English">English</SelectItem>\n  </SelectContent>\n</Select>',
  combobox: '<FormField label="Setting" error={error}>\n  <Combobox\n    options={[{ value: "work_mem", label: "work_mem", note: "memory",\n      group: "Memory", description: "Memory for each sort or hash." }]}\n    value={setting} onValueChange={setSetting}\n    query={query} onQueryChange={setQuery}\n    emptyText={q => `No setting matches "${q}".`}\n    mono\n  />\n</FormField>',
  "detail-select": '<DetailSelect\n  label="Definition"\n  value={definition}\n  onValueChange={setDefinition}\n  options={[{\n    value: "image",\n    label: "Container image",\n    icon: <TerminalIcon />,\n    illustration: <ImageDiagram />,\n    description: <><p>Run a published image.</p><a href="/docs/images">Read the guide</a></>,\n  }]}\n/>',
  "media-preview": '<DetailSelect label="Voice" value={voice} onValueChange={setVoice}\n  options={voices.map(voice => ({\n    value: voice.name, label: voice.name, description: voice.about,\n    illustration: <AudioPreview src={voice.url} label={voice.name} />,\n  }))} />\n\n<div role="listbox" aria-activedescendant={activeId} onKeyDown={event => {\n  if (isPlayPreviewKey(event)) toggleAudioPreview(document.getElementById(activeId))\n}}>\n  <DetailOption role="option" size="sm" aria-selected label="dawn"\n    illustration={<ImagePreview src="/library/dawn.png" alt="" />} />\n</div>',
  checkbox:
    '<Checkbox id="platform" checked={checked} onCheckedChange={setChecked} />\n<Label htmlFor="platform">Show platform services</Label>',
  switch:
    '<Switch id="notifications" checked={on} onCheckedChange={setOn} />\n<Label htmlFor="notifications">Email notifications</Label>',
  "form": '<Form onSubmit={handleSubmit}>\n  <div className="form-body">\n    <FormField label="Project name" name="name" required />\n  </div>\n  <FormActions>\n    <Button type="submit" variant="primary">Create project</Button>\n  </FormActions>\n</Form>',
  "form-actions": '<FormActions sticky tone="warning" message="Unsaved changes.">\n  <Button type="button" onClick={discard}>Discard changes</Button>\n  <Button type="submit" variant="primary">Save changes</Button>\n</FormActions>',
  "form-field":
    '<FormField label="Compose file" hint="Docker Compose YAML." error={error}>\n  <Textarea rows={8} />\n</FormField>',
  label: '<Label htmlFor="name">Project name</Label>\n<Input id="name" />',
  "helper-text":
    '<FormField label="Name" hint="Use lowercase letters, numbers and hyphens." />',
  "validation-message":
    '<Input aria-invalid="true" aria-describedby="name-error" />\n<ValidationMessage id="name-error">\n  Use lowercase letters, numbers and hyphens.\n</ValidationMessage>',
  search:
    '<Search aria-label="Search projects" placeholder="Search by name..."\n  value={query} onChange={(e) => setQuery(e.target.value)} />',
  badge: '<Badge variant="success">Running</Badge>',
  "empty-state":
    '<EmptyState variant="first-run">\n  <EmptyStateTitle>No projects yet</EmptyStateTitle>\n  <EmptyStateDescription>Create your first project.</EmptyStateDescription>\n  <EmptyStateActions>\n    <Button variant="primary">Create project</Button>\n  </EmptyStateActions>\n</EmptyState>',
  card: "<Card>\n  <CardHeader><h2>Project</h2></CardHeader>\n  <CardContent>Configuration</CardContent>\n  <CardFooter><Button>Save</Button></CardFooter>\n</Card>",
  "page-header":
    '<PageHeader\n  actions={<Button variant="primary">Deploy application</Button>}\n>\n  <PageHeaderTitle>Your homelab</PageHeaderTitle>\n  <PageHeaderDescription>\n    Applications, machines, and images in one place.\n  </PageHeaderDescription>\n</PageHeader>',
  sidebar:
    '<ApplicationShell\n  collapsible\n  brand={brand}\n  navigation={groups}\n  collapsed={collapsed}\n  onCollapsedChange={setCollapsed}\n>\n  {page}\n</ApplicationShell>',
  navigation:
    '<Navigation aria-label="Primary">\n  <NavigationList>\n    <NavigationItem>\n      <NavigationLink href="#components/app-shell" active>Overview</NavigationLink>\n    </NavigationItem>\n  </NavigationList>\n</Navigation>',
  "bottom-nav":
    '<ApplicationShell\n  layout="topbar"\n  brand={brand}\n  header={tabs}\n  bottomNav={\n    <BottomNav aria-label="Primary">\n      <BottomNavLink href="/new" active><Plus className="icon" aria-hidden="true" /><span>New</span></BottomNavLink>\n      <BottomNavLink href="/drafts"><Pencil className="icon" aria-hidden="true" /><span>Drafts</span><BottomNavBadge>3</BottomNavBadge></BottomNavLink>\n    </BottomNav>\n  }\n>\n  {page}\n</ApplicationShell>',
  "site-section":
    '<SiteSection tone="inverse">\n  <SiteSectionBody layout="split" ratio="1:2">\n    <SiteHeading eyebrow="How it works" title="Capture there. Analyze here." />\n    <Steps ... />\n    <WindowFrame variant="terminal" title="ssh db-prod-01">{transcript}</WindowFrame>\n  </SiteSectionBody>\n</SiteSection>',
  "site-header":
    '<SiteHeader sticky brand={<a href="/">pg-probe</a>}\n  links={[<a href="#how">How it works</a>, <a href="#report">Report</a>]}\n  actions={<Button variant="primary" size="sm">Install</Button>} />',
  "site-heading":
    '<SiteHeading level={1} size="display" align="center" eyebrow="For people who work with PostgreSQL"\n  title="Your client runs one command." description="One file. One report."\n  actions={<Button variant="primary">Install pg-probe</Button>} />',
  "site-footer":
    '<SiteFooter start="© 2026 Momoi Labs">\n  <a href="https://github.com/momoi-labs">GitHub</a>\n</SiteFooter>',
  "feature-grid":
    '<FeatureGrid>\n  <FeatureGridItem title="Read-only session">One read-only connection.</FeatureGridItem>\n  <FeatureGridItem title="Inspectable">Open the file before sending it.</FeatureGridItem>\n</FeatureGrid>',
  "feature-list":
    '<FeatureList>\n  <FeatureListItem title="Cover and summary,">with a link to every chart.</FeatureListItem>\n</FeatureList>',
  "window-frame":
    '<WindowFrame variant="terminal" title="ssh db-prod-01" caption="Nothing leaves the server.">\n  {transcript}\n</WindowFrame>',
  slide:
    '<Slide layout="bullets" step={step} eyebrow="02 · Functions" title="Why write a function?"\n  deck="P01 · Functions and procedures" number={6} total={17}>\n  <FeatureList>\n    <FeatureListItem title="One round trip" data-step={1}>for logic that reads many rows.</FeatureListItem>\n  </FeatureList>\n</Slide>',
  "presenter-view":
    '<PresenterView current={<Slide {...slides[index]} />} next={<Slide {...slides[index + 1]} />}\n  notes={notes[index]} position="05 / 17" startedAt={startedAt} endsAt={endsAt}\n  onPrevious={back} onNext={forward} />',
  "perspective-stack":
    '<PerspectiveStack width="16rem">\n  <Card>Cover</Card>\n  <Card>Page 33</Card>\n</PerspectiveStack>',
  "scope-switcher":
    '<ScopeSwitcher>\n  <ScopeSegment level="Organization" value={org} options={orgs} onValueChange={switchOrg} />\n  <ScopeSegment level="Project" value={project} options={projects}\n    all={{ value: "all", label: "All projects" }} onValueChange={switchProject}\n    destinations={<ScopeDestination href="/projects">Manage projects</ScopeDestination>} />\n  <ScopeSegment level="Server" value={server} options={servers} searchable\n    all={{ value: "all", label: "All servers" }} onValueChange={switchServer} />\n</ScopeSwitcher>',
  breadcrumb:
    '<Breadcrumb>\n  <BreadcrumbList>\n    <BreadcrumbItem><BreadcrumbLink href="#">Workspace</BreadcrumbLink></BreadcrumbItem>\n    <BreadcrumbSeparator />\n    <BreadcrumbItem><BreadcrumbPage>Website refresh</BreadcrumbPage></BreadcrumbItem>\n  </BreadcrumbList>\n</Breadcrumb>',
  link: '<Link href="#components/app-shell">Open workspace</Link>\n<Link variant="standalone" href="#components/link" active>Workspace setup</Link>',
  "theme-selector": '<ThemeSelector theme={theme} onChange={setTheme} />\n<ThemeSelector variant="cards" theme={theme} onChange={setTheme} />',
  "accent-selector": "<AccentSelector accent={accent} onChange={setAccent} />",
  spinner:
    '<Spinner size="sm" />\n<Spinner label="Saving project" />',
  skeleton:
    '<div aria-busy="true" aria-label="Loading project">\n  <Skeleton variant="text" style={{ width: "45%" }} />\n  <Skeleton variant="block" style={{ height: "6rem" }} />\n</div>',
  drawer:
    '<Drawer>\n  <DrawerTrigger asChild><Button>Open drawer</Button></DrawerTrigger>\n  <DrawerContent placement="side">\n    <DrawerHeader><DrawerTitle>Edit project</DrawerTitle></DrawerHeader>\n    <DrawerBody>{form}</DrawerBody>\n  </DrawerContent>\n</Drawer>',
  "command-palette":
    '<CommandPalette open={open} onOpenChange={setOpen}>\n  <CommandPaletteInput value={query} onChange={(e) => setQuery(e.target.value)} />\n  <CommandPaletteList>\n    <CommandPaletteGroup heading="Navigation">\n      <CommandPaletteItem onSelect={openOverview}>Open overview</CommandPaletteItem>\n    </CommandPaletteGroup>\n  </CommandPaletteList>\n</CommandPalette>',
  dot: '<span className="row success t-label">\n  <Dot pulse />\n  <span className="fg">Platform healthy</span>\n</span>',
  stat: "<Stat>\n  <StatHeader>\n    <StatLabel>Projects</StatLabel>\n    <StatDelta variant=\"success\">+2</StatDelta>\n  </StatHeader>\n  <StatValue>4</StatValue>\n  <StatFoot>3 active \u00b7 1 archived</StatFoot>\n</Stat>",
  sparkline:
    '<Sparkline values={cpu} height={28} tone="primary" fill\n  label="CPU trend with a collection gap and a measured zero" />\n<Sparkline values={memory} height={18} />',
  kv: "<KV>\n  <KVKey>Owner</KVKey>\n  <KVValue>Alex Morgan</KVValue>\n</KV>",
  separator: '<Separator />\n<Separator orientation="vertical" />',
  "pane-grid": '<PaneGrid title="Summary" onLayoutChange={save}>\n  <GridPane id="url" title="Public URL" min={3} size={6}>{url}</GridPane>\n  <GridPane id="start" title="Start command" min={4} size={12} newRow>{command}</GridPane>\n</PaneGrid>',
  split: "<Split>\n  <Pane>{list}</Pane>\n  <Splitter defaultSize={42} aria-label=\"Resize the panes\" />\n  <Pane className=\"grow\">{detail}</Pane>\n</Split>",
  "step-list": '<Split>\n  <Pane>\n    <StepList label="Create run steps" steps={steps} selected={picked} onSelect={setPicked} />\n  </Pane>\n  <Splitter defaultSize={36} aria-label="Resize the steps and output panes" />\n  <Pane className="grow"><LogView follow>{lines}</LogView></Pane>\n</Split>',
  lifecycle: '<Lifecycle\n  status={<StatusBadge tone="success">Running</StatusBadge>}\n  actions={<><Button size="sm">Stop</Button><Button size="sm">Restart</Button></>}\n  destructive={<Button size="sm" variant="ghost" className="btn-danger-ghost">Remove</Button>}\n/>',
  "status-badge": '<StatusBadge tone="success">Running</StatusBadge>\n<StatusBadge tone="success" pulse>Provisioning</StatusBadge>\n<StatusBadge tone="danger">Failed</StatusBadge>\n<StatusBadge tone="neutral">Stopped</StatusBadge>\n<StatusBadge series={1} icon={Waves} pulse>Streaming</StatusBadge>\n<StatusBadge series="neutral" icon={Archive} pulse>Archiving</StatusBadge>\n<StatusBadge series={4}>Backup scheduled</StatusBadge>',
  "step-bar": '<StepBar label="Create" steps={steps} />\n<span className="mono muted">4 of 11</span>',
  "log-view": "<LogView follow={follow} onFollowChange={setFollow}>\n  <LogViewLine>\n    <LogViewTime>09:41:02.114</LogViewTime>\n    <LogViewLevel level=\"warn\">WARN </LogViewLevel> redis unavailable\n  </LogViewLine>\n</LogView>",
  "console-shell": '<ConsoleShell\n  brand={brand}\n  brandMark={mark}\n  navigation={groups}\n  breadcrumb={[{ label: "Console", href: "/" }, { label: "Clusters" }]}\n  account={{ identity, theme, onThemeChange: setTheme, onSignOut: signOut }}\n>\n  <ListPage title="Clusters" action={create} state="ready" empty={empty}>{rows}</ListPage>\n</ConsoleShell>',
  "list-page": '<ListPage\n  title="Clusters"\n  action={{ label: "Create cluster", icon: <Plus />, onClick: create }}\n  state={state}\n  empty={{ title: "No clusters yet", text: "A cluster appears here once you create one." }}\n  count="2 of 2 clusters"\n>\n  {rows}\n</ListPage>',
  "form-page": '<FormPage title="Edit cluster main" mode="edit" submitLabel="Save" onSubmit={save} onDiscard={reset} dirty={dirty} message={dirty ? "Unsaved changes." : "Saved."}>\n  <FormField label="Name" name="name" value={name} onChange={rename} />\n</FormPage>',
  "detail-page": '<DetailPage\n  title="main"\n  action={{ label: "Edit cluster", icon: <Pencil />, onClick: edit }}\n  tabs={[\n    { value: "overview", label: "Overview", content: <KV>...</KV> },\n    { value: "events", label: "Events", empty: { title: "No events yet" } },\n  ]}\n/>',
  "app-shell":
    '<ApplicationShell collapsible brand={brand} navigation={groups} header={header}>\n  <div className="page">\n    <PageHeader>\n      <PageHeaderTitle>Your homelab</PageHeaderTitle>\n      <PageHeaderDescription>Applications, machines, and images in one place.</PageHeaderDescription>\n    </PageHeader>\n    {content}\n  </div>\n</ApplicationShell>\n\n<ApplicationShell layout="topbar" brand={brand} primaryAction={action} header={chrome}>\n  {page}\n</ApplicationShell>',
};

function TaskDialog({ onSave }: { onSave: () => void }) {
  const [open, setOpen] = useState(false);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button>Edit project</Button>
      </DialogTrigger>
      <DialogContent>
        <form
          className="dialog-scroll"
          onSubmit={(event) => {
            event.preventDefault();
            onSave();
            setOpen(false);
          }}
        >
          <DialogHeader>
            <DialogTitle>Edit project</DialogTitle>
            <DialogDescription>
              Update the example project name.
            </DialogDescription>
          </DialogHeader>
          <DialogBody>
            <FormField label="Name" defaultValue="Website refresh" required />
          </DialogBody>
          <DialogFooter>
            <DialogClose asChild>
              <Button>Cancel</Button>
            </DialogClose>
            <Button variant="primary" type="submit">
              Save changes
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

const commands = [
  ["Open overview", "Navigation"],
  ["Open workspace setup", "Navigation"],
  ["Create project", "Actions"],
  ["Manage API keys", "Actions"],
] as const;

function BottomNavDemo() {
  const [current, setCurrent] = useState("New");
  return (
    <div className="gallery-bottom-nav-preview">
      <BottomNav aria-label="Example phone navigation">
        {([["New", Plus], ["Drafts", Pencil, "3"], ["Ready", FileText], ["Account", UserRound]] as const).map(([label, Icon, count]) => (
          <BottomNavLink
            key={label}
            href="#components/bottom-nav"
            active={label === current}
            onClick={() => setCurrent(label)}
          >
            <Icon className="icon" aria-hidden="true" />
            <span>{label}</span>
            {count && <BottomNavBadge>{count}</BottomNavBadge>}
          </BottomNavLink>
        ))}
      </BottomNav>
    </div>
  );
}

function CommandPaletteDemo() {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [message, setMessage] = useState("");
  const matches = commands.filter(([label]) =>
    label.toLowerCase().includes(query.trim().toLowerCase()),
  );
  return (
    <div className="stack">
      <div className="demo-row">
        <Button
          onClick={() => {
            setQuery("");
            setOpen(true);
          }}
        >
          Open command palette
        </Button>
        <p className="muted t-label gallery-keyboard-hint">
          Arrow keys move the highlight, Enter runs, Escape closes.
        </p>
      </div>
      <CommandPalette open={open} onOpenChange={setOpen}>
        <CommandPaletteInput
          placeholder="Type a command or destination..."
          aria-label="Find a command"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
        <CommandPaletteList>
          {["Navigation", "Actions"].map((group) =>
            matches.some(([, name]) => name === group) ? (
              <CommandPaletteGroup key={group} heading={group}>
                {matches
                  .filter(([, name]) => name === group)
                  .map(([label]) => (
                    <CommandPaletteItem
                      key={label}
                      onSelect={() => {
                        setMessage(`${label} selected.`);
                        setOpen(false);
                      }}
                    >
                      {label}
                    </CommandPaletteItem>
                  ))}
              </CommandPaletteGroup>
            ) : null,
          )}
          {matches.length === 0 && (
            <CommandPaletteEmpty>No matching commands.</CommandPaletteEmpty>
          )}
        </CommandPaletteList>
      </CommandPalette>
      <p className="muted t-label" role="status">
        {message}
      </p>
    </div>
  );
}

type LogLine = {
  time: string;
  level: "info" | "warn" | "error";
  label: string;
  text: string;
};

const exampleLog: LogLine[] = [
  { time: "09:41:02.114", level: "info", label: "INFO ", text: "Sample service starting" },
  { time: "09:41:02.482", level: "info", label: "INFO ", text: "applying migrations" },
  { time: "09:41:03.901", level: "warn", label: "WARN ", text: "redis unavailable, falling back to the in-process queue" },
  { time: "09:41:04.120", level: "error", label: "ERROR", text: "could not open /usr/src/data: permission denied" },
  { time: "09:41:04.121", level: "error", label: "ERROR", text: "exiting with status 1" },
  { time: "09:46:04.310", level: "info", label: "INFO ", text: "restart 3/5" },
  { time: "09:46:04.998", level: "info", label: "INFO ", text: "Sample service starting" },
];

function LogViewDemo() {
  const followId = useId();
  const [follow, setFollow] = useState(true);
  const [lines, setLines] = useState(exampleLog);
  return (
    <div className="stack-sm">
      <div className="between">
        <div className="check-label">
          <Checkbox
            id={followId}
            checked={follow}
            onCheckedChange={(next) => setFollow(next === true)}
          />
          <Label htmlFor={followId}>Follow</Label>
        </div>
        <Button
          size="sm"
          onClick={() =>
            setLines((current) => [
              ...current,
              {
                time: new Date().toTimeString().slice(0, 8),
                level: "info",
                label: "INFO ",
                text: `health check ${current.length - exampleLog.length + 1} passed`,
              },
            ])
          }
        >
          Append line
        </Button>
      </div>
      <LogView
        className="gallery-log-preview"
        follow={follow}
        onFollowChange={setFollow}
        aria-label="Example project log"
      >
        {lines.map((line, i) => (
          <LogViewLine key={`${line.time}-${i}`}>
            <LogViewTime>{line.time}</LogViewTime>
            <LogViewLevel level={line.level}>{line.label}</LogViewLevel>{" "}
            {line.text}
          </LogViewLine>
        ))}
      </LogView>
      <p className="muted t-label">
        Appending pins the view to the end while Follow is on. Scrolling away
        turns it off.
      </p>
    </div>
  );
}

// mise knowledge belongs to the product, not to Kiso. ChipInput ships the
// field; this demo ships the package manager it happens to configure.
type Dependency = {
  id: string;
  backend: string;
  name: string;
  version: string;
  options: Record<string, string>;
};

const miseBackends: [string, string][] = [
  ["npm", "npm package"],
  ["cargo", "Rust crate"],
  ["pipx", "Python application"],
  ["go", "Go module"],
  ["gem", "Ruby gem"],
  ["aqua", "aqua registry"],
  ["github", "GitHub release"],
  ["apt", "Debian package on the host"],
  ["brew", "Homebrew formula on the host"],
];

const miseRegistry: [string, string][] = [
  ["node", "Node.js"],
  ["python", "CPython"],
  ["rust", "Rust toolchain"],
  ["deno", "Deno"],
  ["bun", "Bun"],
  ["claude-code", "Claude Code"],
  ["ripgrep", "ripgrep"],
  ["jq", "jq"],
];

// apt and brew install with the host package manager, so they land in
// [bootstrap.packages] and take no build options.
const hostManagers = new Set(["apt", "brew", "dnf", "pacman", "apk"]);

const backendOptions: Record<string, string[]> = {
  npm: ["allow_builds", "allow_low_downloads"],
  cargo: ["features", "locked"],
  pipx: ["uvx"],
  github: ["version_order"],
};

const optionHints: Record<string, string> = {
  allow_builds: "node-pty, esbuild",
  allow_low_downloads: "true",
  features: "postgres, rustls",
  locked: "false",
  uvx: "true",
  version_order: "semver",
  os: "linux, macos",
  depends: "node",
  postinstall: "corepack enable",
};

function optionNames(backend: string) {
  if (hostManagers.has(backend)) return ["os"];
  return [...(backendOptions[backend] ?? []), "os", "depends", "postinstall"];
}

// mise takes these as arrays even with a single entry.
const listOptions = new Set(["allow_builds", "features", "os", "depends"]);

// The chip writes options the way mise.toml writes them, one segment each, so
// a chip can be read and typed as a single line of configuration.
function parseOption(text: string) {
  const at = text.indexOf("=");
  if (at < 1) return null;
  const name = text.slice(0, at).trim();
  const value = text
    .slice(at + 1)
    .trim()
    .replace(/^\[|\]$/g, "")
    .trim();
  return name ? { name, value } : null;
}

function tomlValue(name: string, raw: string) {
  if (raw === "true" || raw === "false") return raw;
  if (listOptions.has(name)) {
    const parts = raw.split(",").map((part) => `"${part.trim()}"`);
    return `[${parts.join(", ")}]`;
  }
  return `"${raw}"`;
}

function tomlLine(dep: Dependency) {
  const key = dep.backend ? `"${dep.id}"` : dep.id;
  const set = Object.entries(dep.options).filter(([, value]) => value.trim());
  if (!set.length) return `${key} = "${dep.version}"`;
  const options = set
    .map(([name, value]) => `${name} = ${tomlValue(name, value.trim())}`)
    .join(", ");
  return `${key} = { version = "${dep.version}", ${options} }`;
}

function miseToml(deps: Dependency[]) {
  const tools = deps.filter((dep) => !hostManagers.has(dep.backend));
  const host = deps.filter((dep) => hostManagers.has(dep.backend));
  const sections = [];
  if (tools.length) {
    sections.push(["[tools]", ...tools.map(tomlLine)].join("\n"));
  }
  if (host.length) {
    sections.push(["[bootstrap.packages]", ...host.map(tomlLine)].join("\n"));
  }
  return sections.join("\n\n") || "# No dependencies yet.";
}

function ChipInputDemo() {
  const fieldId = useId();
  const [deps, setDeps] = useState<Dependency[]>([
    { id: "node", backend: "", name: "node", version: "latest", options: {} },
    {
      id: "npm:t3",
      backend: "npm",
      name: "t3",
      version: "latest",
      options: { allow_builds: "node-pty" },
    },
    {
      id: "claude-code",
      backend: "",
      name: "claude-code",
      version: "latest",
      options: {},
    },
    {
      id: "apt:libssl-dev",
      backend: "apt",
      name: "libssl-dev",
      version: "latest",
      options: {},
    },
  ]);
  const [query, setQuery] = useState("");
  const trimmed = query.trim();

  function add(backend: string, name: string) {
    if (!name) return;
    const id = backend ? `${backend}:${name}` : name;
    setQuery("");
    setDeps((current) =>
      current.some((dep) => dep.id === id)
        ? current
        : [...current, { id, backend, name, version: "latest", options: {} }],
    );
  }

  function update(id: string, change: Partial<Dependency>) {
    setDeps((current) =>
      current.map((dep) => (dep.id === id ? { ...dep, ...change } : dep)),
    );
  }

  const known = new Set(deps.map((dep) => dep.id));
  const separator = trimmed.indexOf(":");
  let suggestions: { key: string; label: string; hint: string; select: () => void }[] = [];
  if (separator > 0) {
    const backend = trimmed.slice(0, separator);
    const name = trimmed.slice(separator + 1).trim();
    const entry = miseBackends.find(([id]) => id === backend);
    if (entry && name && !known.has(`${backend}:${name}`)) {
      suggestions = [
        {
          key: trimmed,
          label: `${backend}:${name}`,
          hint: entry[1],
          select: () => add(backend, name),
        },
      ];
    }
  } else if (trimmed) {
    const needle = trimmed.toLowerCase();
    suggestions = [
      ...miseRegistry
        .filter(([name]) => name.includes(needle) && !known.has(name))
        .map(([name, hint]) => ({
          key: name,
          label: name,
          hint,
          select: () => add("", name),
        })),
      ...miseBackends
        .filter(([id]) => id.startsWith(needle))
        .map(([id, hint]) => ({
          key: `${id}:`,
          label: `${id}:`,
          hint: `${hint}, keep typing the name`,
          select: () => setQuery(`${id}:`),
        })),
    ];
  }

  return (
    <div className="stack">
      <div className="field">
        <Label htmlFor={fieldId}>Dependencies</Label>
        <ChipInput>
          <ChipInputBox>
            {deps.map((dep) => (
                <Chip key={dep.id}>
                  {dep.backend ? <ChipScope>{dep.backend}</ChipScope> : null}
                  <ChipName>{dep.name}</ChipName>
                  <ChipValue
                    value={dep.version}
                    editLabel={`Edit ${dep.id} version, currently ${dep.version}`}
                    confirmLabel={`Confirm ${dep.id} version`}
                    onCommit={(version) => update(dep.id, { version })}
                  />
                  {Object.entries(dep.options).map(([name, value]) => (
                    <ChipOption
                      key={name}
                      name={name}
                      value={
                        listOptions.has(name)
                          ? value.split(",").map((part) => part.trim())
                          : value
                      }
                      label={dep.id}
                      onCommit={(text) => {
                        const next = { ...dep.options };
                        delete next[name];
                        const parsed = parseOption(text);
                        if (parsed?.value) next[parsed.name] = parsed.value;
                        update(dep.id, { options: next });
                      }}
                    />
                  ))}
                  <ChipOptionAdd
                    label={dep.id}
                    onCommit={(text) => {
                      const parsed = parseOption(text);
                      if (!parsed?.value) return;
                      update(dep.id, {
                        options: { ...dep.options, [parsed.name]: parsed.value },
                      });
                    }}
                  />
                  <ChipRemove
                    aria-label={`Remove ${dep.id}`}
                    onClick={() =>
                      setDeps((current) =>
                        current.filter((item) => item.id !== dep.id),
                      )
                    }
                  />
                </Chip>
            ))}
            <ChipInputField
              id={fieldId}
              value={query}
              placeholder="node, npm:t3, apt:libssl-dev..."
              onChange={(event) => setQuery(event.target.value)}
              onRemoveLast={() => setDeps((current) => current.slice(0, -1))}
              onKeyDown={(event) => {
                if (event.key !== "Enter" || event.defaultPrevented) return;
                event.preventDefault();
                const at = trimmed.indexOf(":");
                if (at > 0) add(trimmed.slice(0, at), trimmed.slice(at + 1).trim());
                else add("", trimmed);
              }}
            />
          </ChipInputBox>
          {trimmed && (
            <ChipInputList aria-label="Dependency suggestions">
              {suggestions.length ? (
                suggestions.map((suggestion) => (
                  <ChipInputOption
                    key={suggestion.key}
                    onSelect={suggestion.select}
                  >
                    <span className="mono">{suggestion.label}</span>
                    <span className="muted t-metadata">{suggestion.hint}</span>
                  </ChipInputOption>
                ))
              ) : (
                <ChipInputEmpty>
                  No match. Enter adds {trimmed} as typed.
                </ChipInputEmpty>
              )}
            </ChipInputList>
          )}
        </ChipInput>
        <small className="field-hint">
          Type a tool, or a backend such as npm:, cargo: or apt:. Enter adds it.
          Each option is its own segment, typed as name=value: allow_builds,
          features, os, depends, postinstall. A list takes its items comma
          separated. Backspace on an empty field removes the last chip.
        </small>
      </div>
      <p className="muted t-label" role="status">
        {deps.length} dependencies.
      </p>
      <pre><PanelShadow />
        <code>{miseToml(deps)}</code>
      </pre>
    </div>
  );
}

function PageHeaderDemo({ onAction }: { onAction: () => void }) {
  return (
    <div className="stack">
      <PageHeader
        actions={<Button variant="primary" onClick={onAction}>Deploy application</Button>}
      >
        <PageHeaderTitle asChild><h3>Your homelab</h3></PageHeaderTitle>
        <PageHeaderDescription>Applications, machines, and images in one place.</PageHeaderDescription>
      </PageHeader>
    </div>
  );
}

function SplitDemo() {
  const narrow = useNarrow();
  const list = <>
    <p className="t-caps">Projects</p>
    <nav aria-label="Example split list">
      <a className="nav-item" href="#components/sidebar" aria-current="page">
        <Dot variant="success" />
        Website
      </a>
      <a className="nav-item" href="#components/split">
        <Dot variant="warning" />
        Brand guide
      </a>
    </nav>
  </>;
  const detail = <>
    <p className="t-caps">Detail</p>
    <KV>
      <KVKey>Owner</KVKey>
      <KVValue>Alex Morgan</KVValue>
      <KVKey>Tasks</KVKey>
      <KVValue>18 / 24</KVValue>
    </KV>
  </>;
  // Two panes do not fit a phone; the product shows them one above the other.
  if (narrow) return (
    <div className="stack-sm">
      <div className="gallery-split-preview gallery-split-stacked">
        <div className="gallery-split-pane">{list}</div>
        <div className="gallery-split-pane">{detail}</div>
      </div>
      <p className="muted t-label">Below 700px the panes stack, without a divider.</p>
    </div>
  );
  return (
    <div className="stack-sm">
      <Split className="gallery-split-preview">
        <Pane className="gallery-split-pane">{list}</Pane>
        <Splitter
          defaultSize={42}
          aria-label="Resize the list and detail panes"
        />
        <Pane className="gallery-split-pane grow">{detail}</Pane>
      </Split>
      <p className="muted t-label">
        Drag the divider, or focus it and use the arrow keys.
      </p>
    </div>
  );
}


// Keep expensive interactive examples off the initial render until nearby.
function DeferredPreview({ enabled, children }: { enabled: boolean; children: ReactNode }) {
  const host = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(!enabled);
  useEffect(() => {
    if (!enabled || ready) return;
    if (!host.current || !("IntersectionObserver" in window)) { setReady(true); return; }
    const observer = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) {
        setReady(true);
        observer.disconnect();
      }
    }, { root: host.current.closest(".catalog-main"), rootMargin: "400px" });
    observer.observe(host.current);
    return () => observer.disconnect();
  }, [enabled, ready]);
  if (!enabled || ready) return <>{children}</>;
  return <div ref={host} className="catalog-deferred-preview" aria-label="Component preview loading" aria-busy="true"><Skeleton variant="block" /></div>;
}

export const headerShareOptions = { variant: ["default", "plain", "floating"], size: ["compact", "default", "editorial"] };
function useHeaderDemoOptions() {
  return useDemoOptions<{ variant: "default" | "plain" | "floating"; size: "compact" | "default" | "editorial" }>("header", { variant: "default", size: "default" });
}
export const applicationShellShareOptions = { togglePlacement: ["sidebar", "header"] };
function AppShellDemo() {
  const [{ togglePlacement }, setOptions] = useDemoOptions<{ togglePlacement: "sidebar" | "header" }>("applicationShell", { togglePlacement: "sidebar" });
  const [{ variant: headerVariant, size: headerSize }] = useHeaderDemoOptions();
  return (
    <div className="stack">
      <DemoSettings title="ApplicationShell"><label className="field">Sidebar toggle placement<select className="select" value={togglePlacement} onChange={event => setOptions({ togglePlacement: event.target.value as typeof togglePlacement })}><option value="sidebar">Sidebar</option><option value="header">Header</option></select></label></DemoSettings>
      <ApplicationShell
        collapsible
        togglePlacement={togglePlacement}
        headerVariant={headerVariant}
        headerSize={headerSize}
        className="gallery-shell-preview gallery-shell-editorial"
        brand={
          <div className="brand">
            <BrandMark>
              <TerminalIcon />
            </BrandMark>
            <span className="t-label">Kiso 基礎</span>
          </div>
        }
        navigation={[{
          destinations: [
            { href: "#components/app-shell", active: true, label: "Overview", leading: <TerminalIcon /> },
            { href: "#components/sidebar", label: "Projects", leading: <TerminalIcon /> },
          ],
        }]}
        navigationLabel="Example shell navigation"
        header={
          <>
            <nav className="breadcrumb" aria-label="Example shell breadcrumb">
              <a href="#components/app-shell">Workspace</a>
              <span aria-hidden="true">/</span>
              <span aria-current="page">Overview</span>
            </nav>
            <span className="row success t-label">
              <Dot pulse />
              <span className="fg">Healthy</span>
            </span>
          </>
        }
      >
        <div className="gallery-shell-page">
          <PageHeader>
            <PageHeaderTitle asChild><h3>Your homelab</h3></PageHeaderTitle>
            <PageHeaderDescription>Applications, machines, and images in one place.</PageHeaderDescription>
          </PageHeader>
          <div className="stack-sm">
            <div className="between"><span>grafana</span><Badge variant="success">Running</Badge></div>
            <Separator />
            <div className="between"><span>paperless</span><Badge variant="warning">Degraded</Badge></div>
          </div>
        </div>
      </ApplicationShell>
      <ApplicationShell
        layout="topbar"
        headerVariant={headerVariant}
        headerSize={headerSize}
        className="gallery-shell-preview"
        brand={
          <div className="brand">
            <BrandMark>
              <TerminalIcon />
            </BrandMark>
            <span className="t-label">Organizeitor</span>
          </div>
        }
        primaryAction={
          <Button variant="primary" size="sm">
            Create project
          </Button>
        }
        header={
          <span className="muted t-label grow">Board chrome in the top bar</span>
        }
      >
        <div className="gallery-shell-page">
          <h3 className="t-h3">Board</h3>
          <p className="muted t-label">Single-surface layout without a rail.</p>
        </div>
      </ApplicationShell>
    </div>
  );
}

const Demo = memo(function Demo({
  id,
  theme,
  onThemeChange,
  accent,
  onAccentChange,
  usage,
}: {
  id: string;
  theme: string;
  onThemeChange: (theme: string) => void;
  accent: string;
  onAccentChange: (accent: Accent) => void;
  usage: boolean;
}) {
  const uid = useId();
  const [value, setValue] = useState("");
  const [checked, setChecked] = useState(false);
  const [{ variant: headerVariant, size: headerSize }, setHeaderOptions] = useHeaderDemoOptions();
  const [page, setPage] = useState(1);
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  useEffect(() => {
    if (!loading) return;
    const timer = setTimeout(() => {
      setLoading(false);
      setMessage("Example saved.");
    }, 900);
    return () => clearTimeout(timer);
  }, [loading]);
  const feedback = (
    <p className="muted t-label" role="status">
      {message}
    </p>
  );

  switch (id) {
    case "steps": return <StepsDemo />;
    case "radio-group": return <RadioGroupDemo />;
    case "file-dropzone": return <FileDropzoneDemo />;
    case "button":
      return (
        <div className="stack">
          <div className="demo-row">
            {(["default", "primary", "destructive", "ghost"] as const).map(
              (variant) => (
                <Button
                  key={variant}
                  variant={variant}
                  onClick={() => setMessage(`${variant} button activated.`)}
                >
                  {variant}
                </Button>
              ),
            )}
          </div>
          <div className="demo-row">
            {(["xs", "sm", "md", "lg", "xl"] as const).map((size) => (
              <Button
                key={size}
                size={size}
                onClick={() => setMessage(`Size ${size} activated.`)}
              >
                {size}
              </Button>
            ))}
          </div>
          <div className="demo-row">
            <Button presentation="tile" size="xl" description="Run an immediate action." onClick={() => setMessage("Tile activated.")}>Choose this option</Button>
            <Button disabled>Disabled</Button>
            <Button
              variant="primary"
              disabled={loading}
              aria-busy={loading}
              onClick={() => setLoading(true)}
            >
              {loading && <Spinner size="sm" />}
              {loading ? "Saving..." : "Test loading"}
            </Button>
          </div>
          {feedback}
        </div>
      );
    case "icon-button":
      return (
        <div className="stack">
          <div className="demo-row">
            <Button
              className="btn-icon"
              variant="primary"
              aria-label="Add project"
              onClick={() => setMessage("Add project activated.")}
            >
              <Plus className="icon icon-sm" aria-hidden="true" />
            </Button>
            <Button
              className="btn-icon"
              variant="ghost"
              aria-label="Add another project"
              onClick={() => setMessage("Ghost action activated.")}
            >
              <Plus className="icon icon-sm" aria-hidden="true" />
            </Button>
            <Button
              className="btn-icon"
              disabled
              aria-label="Add project unavailable"
            >
              <Plus className="icon icon-sm" aria-hidden="true" />
            </Button>
          </div>
          {feedback}
        </div>
      );
    case "input":
      return (
        <div className="demo-grid">
          <FormField label="Project name" placeholder="my-project" />
          <FormField label="Large input" placeholder="Sample value" controlSize="xl" />
          <FormField
            label="Disabled input"
            defaultValue="Inherited from workspace"
            disabled
          />
          <div className="field">
            <Label htmlFor={uid}>Invalid input</Label>
            <Input
              id={uid}
              defaultValue="My App!"
              aria-invalid="true"
              aria-describedby={`${uid}-error`}
            />
            <ValidationMessage id={`${uid}-error`}>
              Use lowercase letters, numbers and hyphens.
            </ValidationMessage>
          </div>
        </div>
      );
    case "password-input":
      return (
        <div className="demo-grid">
          <FormField label="Password" hint="At least 12 characters.">
            <PasswordInput name="password" defaultValue="correct-horse-battery" />
          </FormField>
          <FormField label="API key" error="This key was not accepted.">
            <PasswordInput name="api_key" defaultValue="sk-l1Il0O-example"
              labels={{ showName: "Show API key", hideName: "Hide API key", shown: "Your API key is visible", hidden: "Your API key is hidden" }} />
          </FormField>
          <FormField label="Disabled password">
            <PasswordInput defaultValue="unavailable" disabled />
          </FormField>
        </div>
      );
    case "textarea":
      return (
        <div className="field">
          <Label htmlFor={uid}>Operator notes</Label>
          <Textarea
            id={uid}
            rows={4}
            controlSize="xl"
            value={value}
            onChange={(event) => setValue(event.target.value)}
            placeholder="Optional context for this Project..."
          />
          <small className="field-hint">{value.length} characters</small>
        </div>
      );
    case "code-block":
      return <CodeBlockDemo />;
    case "site-section": return <SiteSectionDemo />;
    case "site-header": return <SiteHeaderDemo />;
    case "site-heading": return <SiteHeadingDemo />;
    case "site-footer": return <SiteFooterDemo />;
    case "feature-grid": return <FeatureGridDemo />;
    case "feature-list": return <FeatureListDemo />;
    case "window-frame": return <WindowFrameDemo />;
    case "perspective-stack": return <PerspectiveStackDemo />;
    case "slide": return <SlideDemo />;
    case "presenter-view": return <PresenterViewDemo />;
    case "code-editor":
      return <CodeEditorDemo />;
    case "markdown-editor":
      return <MarkdownEditorDemo />;
    case "settings":
      return <SettingsDemo />;
    case "output-panel": return <OutputPanelDemo />;
    case "test-runner": return <TestRunnerDemo />;
    case "chip-input":
      return <ChipInputDemo />;
    case "filter-input":
      return <FilterInputDemo />;
    case "select":
      return (
        <div className="stack">
          <Label htmlFor={uid}>Language</Label>
          <div className="demo-row">
            <Select defaultValue="English" onValueChange={setValue}>
              <SelectTrigger id={uid} controlSize="xl" className="gallery-select-trigger">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {["English", "Português", "日本語"].map((option) => (
                  <SelectItem key={option} value={option}>
                    {option}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button disabled>Inherited suffix</Button>
          </div>
          <p className="muted t-label" role="status">
            Selected: {value || "English"}
          </p>
        </div>
      );
    case "combobox":
      return <ComboboxDemo />;
    case "detail-select":
      return <DetailSelectDemo />;
    case "media-preview":
      return <MediaPreviewDemo />;
    case "checkbox":
      return (
        <div className="stack">
          {[
            {
              label: "Show platform services",
              state: checked,
              disabled: false,
            },
            {
              label: "Mixed selection",
              state: "indeterminate" as const,
              disabled: false,
            },
            { label: "Inherited setting", state: true, disabled: true },
          ].map((item, i) => (
            <div className="row" key={item.label}>
              <Checkbox
                id={`${uid}-${i}`}
                checked={
                  i === 1
                    ? value === "mixed-changed"
                      ? true
                      : item.state
                    : item.state
                }
                disabled={item.disabled}
                onCheckedChange={(v) =>
                  i === 0 ? setChecked(v === true) : setValue("mixed-changed")
                }
              />
              <Label htmlFor={`${uid}-${i}`}>{item.label}</Label>
            </div>
          ))}
        </div>
      );
    case "switch":
      return (
        <div className="stack">
          <div className="row">
            <Switch id={uid} checked={checked} onCheckedChange={setChecked} />
            <Label htmlFor={uid}>Email notifications</Label>
          </div>
          <p className="muted t-label" role="status">
            Email notifications are {checked ? "on" : "off"}.
          </p>
          <div className="row">
            <Switch id={`${uid}-disabled`} disabled />
            <Label htmlFor={`${uid}-disabled`}>Managed by the Host</Label>
          </div>
        </div>
      );
    case "label":
      return (
        <div className="field">
          <Label htmlFor={uid}>Project name</Label>
          <Input id={uid} placeholder="Click the label to focus this field" />
        </div>
      );
    case "form":
      return <FormDemo />;
    case "form-actions":
      return <FormActionsDemo />;
    case "form-field":
      return (
        <div className="stack">
          <InlineFieldsDemo />
          <FormField label="Compose file" hint="Docker Compose YAML." error="Image is required.">
            <Textarea rows={5} defaultValue={"services:\n  web:\n    image: ''"} />
          </FormField>
        </div>
      );
    case "helper-text":
      return (
        <FormField
          label="Name"
          placeholder="Website refresh"
          hint="Lowercase letters, numbers and hyphens; at most 63 characters."
        />
      );
    case "validation-message":
      return (
        <div className="field">
          <Label htmlFor={uid}>Project name</Label>
          <Input
            id={uid}
            value={value || "My App!"}
            onChange={(event) => setValue(event.target.value)}
            aria-invalid={!/^[a-z0-9-]+$/.test(value)}
            aria-describedby={`${uid}-validation`}
          />
          {/^[a-z0-9-]+$/.test(value) ? (
            <small id={`${uid}-validation`} className="field-hint">
              This name is valid.
            </small>
          ) : (
            <ValidationMessage id={`${uid}-validation`}>
              Use lowercase letters, numbers and hyphens.
            </ValidationMessage>
          )}
        </div>
      );
    case "search": {
      const matchingProjects = ["Website", "Brand guide", "Website refresh"].filter(
        (name) => name.toLowerCase().includes(value.toLowerCase()),
      );
      return (
        <div className="stack">
          <Search
            aria-label="Search example projects"
            placeholder="Search by name..."
            value={value}
            onChange={(event) => setValue(event.target.value)}
          />
          <ul className="gallery-results">
            {matchingProjects.map((name) => (
              <li key={name}>{name}</li>
            ))}
          </ul>
          {matchingProjects.length === 0 && <p className="muted">No matching projects.</p>}
        </div>
      );
    }
    case "badge":
      return (
        <div className="demo-row">
          {(["neutral", "info", "success", "warning", "danger"] as const).map(
            (variant) => (
              <Badge key={variant} variant={variant}>
                <Dot />
                {variant}
              </Badge>
            ),
          )}
        </div>
      );
    case "table":
      return <TableDemo />;
    case "empty-state":
      return (
        <Card>
          <EmptyState variant="first-run">
            <EmptyStateTitle>No projects yet</EmptyStateTitle>
            <EmptyStateDescription>
              Create your first project to organize your work.
            </EmptyStateDescription>
            <EmptyStateActions>
              <Button
                variant="primary"
                onClick={() => setMessage("Create project activated.")}
              >
                Create project
              </Button>
            </EmptyStateActions>
          </EmptyState>
          {feedback}
        </Card>
      );
    case "card":
      return (
        <div className="demo-grid">
          <Card>
            <CardHeader>
              <h3 className="t-h3">Project</h3>
              <p className="muted t-label">A reusable panel composition.</p>
            </CardHeader>
            <CardContent>
              <FormField label="Name" defaultValue="Website refresh" />
            </CardContent>
            <CardFooter>
              <Button
                variant="primary"
                onClick={() => setMessage("Card saved.")}
              >
                Save
              </Button>
            </CardFooter>
          </Card>
          <Card>
            <Stat>
              <StatLabel>Active projects</StatLabel>
              <StatValue>2</StatValue>
              <StatFoot>All projects on track</StatFoot>
            </Stat>
          </Card>
          {feedback}
        </div>
      );
    case "page-header":
      return <PageHeaderDemo onAction={() => setMessage("Deploy application activated.")} />;
    case "header":
      return (
        <div className="stack">
        <label className="field">Variant<select className="select" value={headerVariant} onChange={event => setHeaderOptions({ variant: event.target.value as typeof headerVariant })}><option value="default">Default</option><option value="plain">Plain</option><option value="floating">Floating</option></select></label>
        <label className="field">Size<select className="select" value={headerSize} onChange={event => setHeaderOptions({ size: event.target.value as typeof headerSize })}><option value="compact">Compact</option><option value="default">Default</option><option value="editorial">Editorial</option></select></label>
        <Header variant={headerVariant} size={headerSize} className="gallery-header-preview">
          <Breadcrumb aria-label="Example header breadcrumb">
            <BreadcrumbList>
              <BreadcrumbItem>
                <BreadcrumbLink href="#components/header">
                  Workspace
                </BreadcrumbLink>
              </BreadcrumbItem>
              <BreadcrumbSeparator />
              <BreadcrumbItem>
                <BreadcrumbPage>Overview</BreadcrumbPage>
              </BreadcrumbItem>
            </BreadcrumbList>
          </Breadcrumb>
          <span className="grow" />
          <Badge variant="success">Healthy</Badge>
        </Header>
        </div>
      );
    case "brand-mark":
      return (
        <div className="demo-row">
          <div className="brand">
            <BrandMark>N</BrandMark>
            <span className="t-label">Northstar</span>
          </div>
          <div className="brand">
            <BrandMark>
              <TerminalIcon />
            </BrandMark>
            <span className="t-label">Kiso 基礎</span>
          </div>
        </div>
      );
    case "sidebar":
      return (
        <ApplicationShell
          collapsible
          className="gallery-shell-preview"
          brand={<div className="brand"><BrandMark><TerminalIcon /></BrandMark><span className="t-label">Kiso 基礎</span></div>}
          navigationLabel="Example sidebar"
          navigation={[{
            destinations: [{ href: "#components/sidebar", active: true, label: "Overview", leading: <TerminalIcon /> }],
          }, {
            label: "Projects",
            destinations: ["Website", "Brand guide"].map(label => ({ href: "#components/sidebar", label, leading: <TerminalIcon /> })),
          }]}
          footer={<ThemeSelector theme={theme} onChange={onThemeChange} />}
        >
          <div className="gallery-shell-page">
            <h3 className="t-h3">Workspace</h3>
            <p className="muted t-label">Collapse the sidebar to make room for the page.</p>
          </div>
        </ApplicationShell>
      );
    case "navigation":
      return (
        <Navigation aria-label="Example navigation">
          <NavigationList className="nav-row">
            {[
              ["Overview", "#components/navigation"],
              ["Workspace setup", "#components/link"],
              ["API keys", "#components/breadcrumb"],
            ].map(([label, href], i) => (
              <NavigationItem key={label}>
                <NavigationLink href={href} active={i === 0}>
                  {label}
                </NavigationLink>
              </NavigationItem>
            ))}
          </NavigationList>
        </Navigation>
      );
    case "bottom-nav":
      return (
        <BottomNavDemo />
      );
    case "scope-switcher":
      return <ScopeSwitcherDemo />;
    case "breadcrumb":
      return (
        <Breadcrumb aria-label="Example breadcrumb">
          <BreadcrumbList>
            <BreadcrumbItem>
              <BreadcrumbLink href="#components">Workspace</BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              <BreadcrumbLink href="#components/table">
                Projects
              </BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              <BreadcrumbPage>Website refresh</BreadcrumbPage>
            </BreadcrumbItem>
          </BreadcrumbList>
        </Breadcrumb>
      );
    case "link":
      return (
        <div className="stack">
          <div className="demo-row">
            <Link href="#components/link">Open workspace</Link>
            <Link href="#components/table">View Brand guide</Link>
          </div>
          <div className="demo-row">
            <Link variant="standalone" href="#components/link" active>
              Current destination
            </Link>
            <Link variant="standalone" href="#components/navigation">
              Another destination
            </Link>
          </div>
          <Button asChild variant="primary">
            <a href="#components">A link with Button weight</a>
          </Button>
        </div>
      );
    case "tabs":
      return (
        <div className="stack">
        <Tabs defaultValue="configuration">
          <TabsList aria-label="Project panels">
            <TabsTrigger value="configuration">Configuration</TabsTrigger>
            <TabsTrigger value="logs">Logs</TabsTrigger>
            <TabsTrigger value="metrics" disabled>
              Metrics (unavailable)
            </TabsTrigger>
          </TabsList>
          <TabsContent value="configuration">
            <FormField label="Project name" defaultValue="Website refresh" />
          </TabsContent>
          <TabsContent value="logs">
            <pre><PanelShadow />
              <code>14:14:47 [info] Project ready on port 80.</code>
            </pre>
          </TabsContent>
        </Tabs>
        <Tabs defaultValue="running">
          <TabsList variant="pills" aria-label="Live view">
            <TabsTrigger value="running" keyHint="1">Running</TabsTrigger>
            <TabsTrigger value="waiting" keyHint="2">Waiting</TabsTrigger>
            <TabsTrigger value="blocking" keyHint="3">Blocking</TabsTrigger>
          </TabsList>
        </Tabs>
        </div>
      );
    case "pagination":
      return (
        <div className="stack">
          <Pagination aria-label="Example pagination">
            <PaginationPrevious
              disabled={page === 1}
              onClick={() => setPage(page - 1)}
            />
            {[1, 2, 3].map((n) => (
              <PaginationPage
                key={n}
                active={page === n}
                onClick={() => setPage(n)}
              >
                {n}
              </PaginationPage>
            ))}
            <PaginationNext
              disabled={page === 3}
              onClick={() => setPage(page + 1)}
            />
          </Pagination>
          <p className="muted t-label" role="status">
            Page {page} of 3 / records {(page - 1) * 10 + 1} to {page * 10}
          </p>
        </div>
      );
    case "theme-selector":
      return (
        <div className="gallery-theme-preview">
          <ThemeSelector theme={theme} onChange={onThemeChange} />
          <ThemeSelector variant="cards" theme={theme} onChange={onThemeChange} />
          <p className="muted t-label">
            This control updates the whole gallery.
          </p>
        </div>
      );
    case "accent-selector":
      return (
        <div className="gallery-theme-preview">
          <AccentSelector accent={accent} onChange={onAccentChange} />
          <p className="muted t-label">
            This control updates the whole gallery, layouts included.
          </p>
        </div>
      );
    case "alert":
      return <AlertDemo usage={usage} />;
    case "spinner":
      return (
        <div className="stack">
          <div className="demo-row">
            {(["sm", "md", "lg"] as const).map((size) => (
              <Spinner key={size} size={size} />
            ))}
          </div>
          <div className="demo-row">
            <Spinner label="Saving project" />
            <span>Saving project...</span>
          </div>
        </div>
      );
    case "skeleton":
      return (
        <div
          className="stack-sm"
          aria-busy="true"
          aria-label="Loading project"
        >
          <Skeleton variant="text" className="gallery-skeleton-title" />
          <Skeleton variant="text" />
          <Skeleton variant="block" className="gallery-skeleton-block" />
          <span className="muted t-label">Loading project details...</span>
        </div>
      );
    case "toast":
      return (
        <ToastDemo usage={usage} />
      );
    case "modal-dialog":
      return (
        <div className="stack">
          <div className="demo-row">
            <TaskDialog onSave={() => setMessage("Example changes saved.")} />
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button variant="destructive">Remove project</Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <div className="dialog-scroll">
                  <AlertDialogHeader>
                    <AlertDialogTitle>Remove "Website refresh"?</AlertDialogTitle>
                    <AlertDialogDescription>
                      This removes the sample project from your workspace.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                    <AlertDialogAction
                      variant="destructive"
                      onClick={() => setMessage("Example Project removed.")}
                    >
                      Remove project
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </div>
              </AlertDialogContent>
            </AlertDialog>
          </div>
          {feedback}
        </div>
      );
    case "drawer":
      return (
        <div className="demo-row">
          {(["side", "bottom"] as const).map((placement) => (
            <Drawer key={placement}>
              <DrawerTrigger asChild>
                <Button>Open {placement} drawer</Button>
              </DrawerTrigger>
              <DrawerContent placement={placement}>
                <DrawerHeader>
                  <DrawerTitle>Edit project</DrawerTitle>
                  <DrawerDescription>
                    Update the example project name.
                  </DrawerDescription>
                </DrawerHeader>
                <DrawerBody>
                  <FormField label="Name" defaultValue="Website refresh" />
                </DrawerBody>
                <DrawerFooter>
                  <DrawerClose asChild>
                    <Button>Close</Button>
                  </DrawerClose>
                </DrawerFooter>
              </DrawerContent>
            </Drawer>
          ))}
        </div>
      );
    case "popover":
      return (
        <Popover>
          <PopoverTrigger asChild>
            <Button>Project details</Button>
          </PopoverTrigger>
          <PopoverContent>
            <h3 className="t-h3">Project information</h3>
            <KV>
              <KVKey>Name</KVKey>
              <KVValue>Website refresh</KVValue>
              <KVKey>Owner</KVKey>
              <KVValue>Alex Morgan</KVValue>
            </KV>
            <PopoverClose asChild>
              <Button size="sm">Close</Button>
            </PopoverClose>
          </PopoverContent>
        </Popover>
      );
    case "dropdown-menu":
      return (
        <div className="stack">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button>
                Project actions <ChevronDown className="icon icon-sm" aria-hidden="true" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent>
              <DropdownMenuLabel>Website refresh</DropdownMenuLabel>
              {["View activity", "Duplicate", "Copy link"].map((action) => (
                <DropdownMenuItem
                  key={action}
                  onSelect={() => setMessage(`${action} selected.`)}
                >
                  {action}
                </DropdownMenuItem>
              ))}
              <DropdownMenuSeparator />
              <DropdownMenuItem
                variant="destructive"
                onSelect={() => setMessage("Remove project selected.")}
              >
                Remove project
              </DropdownMenuItem>
              <DropdownMenuItem disabled>
                Saving (unavailable)
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
          {feedback}
        </div>
      );
    case "tooltip":
      return (
        <TooltipProvider>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button>Email notifications</Button>
            </TooltipTrigger>
            <TooltipContent>
              Receive an email when a project you follow changes.
            </TooltipContent>
          </Tooltip>
        </TooltipProvider>
      );
    case "command-palette":
      return <CommandPaletteDemo />;
    case "app-shell":
      return <AppShellDemo />;
    case "split":
      return <SplitDemo />;
    case "separator":
      return (
        <div className="stack-sm">
          <p className="t-label">Configuration</p>
          <Separator />
          <p className="t-label">Danger zone</p>
          <div className="row">
            <span className="t-label">Running</span>
            <Separator orientation="vertical" />
            <span className="t-label">18 days</span>
            <Separator orientation="vertical" />
            <span className="t-label">2 restarts</span>
          </div>
        </div>
      );
    case "stat":
      return (
        <div className="demo-grid">
          <Card>
            <Stat>
              <StatHeader>
                <StatLabel>Projects</StatLabel>
                <StatDelta variant="success">+2</StatDelta>
              </StatHeader>
              <StatValue>4</StatValue>
              <StatFoot>3 active &middot; 1 archived</StatFoot>
            </Stat>
          </Card>
          <Card>
            <Stat>
              <StatHeader>
                <StatLabel>Requests / min</StatLabel>
                <StatDelta variant="danger">-18%</StatDelta>
              </StatHeader>
              <StatValue>1,284</StatValue>
              <StatFoot>Down from 1,566 yesterday</StatFoot>
            </Stat>
          </Card>
        </div>
      );
    case "sparkline": {
      const cpu = [40, 44, 42, 48, null, null, 50, 55, 0, 58, 56, 60, 58, 62];
      const rows = [
        { name: "web", values: [12, 14, 13, 16, 18, 17, 21, 24, 23, 27] },
        { name: "db", values: [30, 28, 29, 24, 22, 23, 18, 16, 14, 12] },
        { name: "cache", values: [8, 9, 8, 10, 9, 11, 10, 9, 10, 9] },
      ];
      return (
        <div className="stack-sm">
          <Card>
            <Stat>
              <StatHeader>
                <StatLabel>CPU</StatLabel>
                <StatDelta variant="warning">62%</StatDelta>
              </StatHeader>
              <StatValue>62%</StatValue>
              <Sparkline
                values={cpu}
                height={48}
                min={0}
                max={100}
                tone="primary"
                label="CPU trend with a collection gap and a measured zero"
              />
            </Stat>
          </Card>
          <div className="demo-row">
            {rows.map((row) => (
              <div className="row t-label" key={row.name}>
                <span style={{ width: 72, flex: "none" }}>
                  <Sparkline values={row.values} height={18} min={0} max={100} />
                </span>
                {row.name}
              </div>
            ))}
          </div>
          <p className="muted t-label">
            The rows share one scale, so the shapes compare honestly.
          </p>
          <div className="row t-label">
            <span style={{ width: 72, flex: "none" }}>
              <Sparkline values={[42]} height={18} min={0} max={100} />
            </span>
            one sample draws nothing
          </div>
        </div>
      );
    }
    case "kv":
      return (
        <Card>
          <CardContent>
            <KV>
              <KVKey>Owner</KVKey>
              <KVValue>Alex Morgan</KVValue>
              <KVKey>Project ID</KVKey>
              <KVValue>a1f4c9e2b7d8</KVValue>
              <KVKey>Tasks</KVKey>
              <KVValue>18 / 24</KVValue>
              <KVKey>Created</KVKey>
              <KVValue>2026-08-19T09:41:02Z</KVValue>
            </KV>
          </CardContent>
        </Card>
      );
    case "dot":
      return (
        <div className="demo-row">
          {(["success", "warning", "danger", "info"] as const).map(
            (variant) => (
              <span className="row t-label" key={variant}>
                <Dot variant={variant} />
                {variant}
              </span>
            ),
          )}
          <span className="row success t-label">
            <Dot size="lg" pulse />
            <span className="fg">Platform healthy</span>
          </span>
        </div>
      );
    case "chart":
    case "chart-legend":
    case "meter":
    case "bar-gauge":
    case "disclosure":
    case "time-range-control":
    case "dashboard-grid":
      return <MetricsDemo component={id} />;
    case "pane-grid":
      return <PaneGridDemo />;
    case "diagram":
      return <DiagramDemo />;
    case "log-view":
      return <LogViewDemo />;
    case "step-list":
      return <StepListDemo />;
    case "step-bar":
      return <StepBarDemo />;
    case "lifecycle":
      return <LifecycleDemo />;
    case "console-shell":
      return <ConsoleShellDemo />;
    case "list-page":
      return <ListPageDemo />;
    case "form-page":
      return <FormPageDemo />;
    case "detail-page":
      return <DetailPageDemo />;
    case "status-badge":
      return <StatusBadgeDemo />;
    default:
      return null;
  }
});

// The sidebar's icons, which the collapsed rail keeps.
const categoryIcons: Record<string, LucideIcon> = {
  all: LayoutGrid, Navigation: Compass, Forms: TextCursorInput, Controls: ToggleLeft, Data: Table2,
  Feedback: MessageSquare, Structure: LayoutTemplate, Site: Globe, Overlays: Layers,
};

function CategoryIcon({ category }: { category: string }) {
  const Icon = categoryIcons[category] ?? LayoutGrid;
  return <Icon className="icon" />;
}

// Wide cards go first so the small ones fill the columns left over.
function sizeRank(size: "wide" | "full" | undefined) {
  return size === "full" ? 0 : size === "wide" ? 1 : 2;
}

// The appearance settings write data-app-shell and data-header-variant on the
// root element. The shell layout follows them.
function subscribeRootLook(listener: () => void) {
  const observer = new MutationObserver(listener);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-app-shell", "data-header-variant"] });
  return () => observer.disconnect();
}
function readRootLook() {
  const { appShell = "", headerVariant = "" } = document.documentElement.dataset;
  return `${appShell} ${headerVariant}`;
}
function useRootLook() {
  return useSyncExternalStore(subscribeRootLook, readRootLook).split(" ");
}

export function ComponentGallery({
  route,
  version,
  theme,
  onThemeChange,
  accent,
  onAccentChange,
  example,
  examples = [],
  terminal,
  terminalPages = [],
  intro,
  accents,
  generator,
  settingsEnabled = false,
  panel,
  tools,
  brand,
}: {
  route: string;
  version?: string;
  theme: string;
  onThemeChange: (theme: string) => void;
  accent: string;
  onAccentChange: (accent: Accent) => void;
  example?: ReactNode;
  examples?: readonly { id: string; label: string }[];
  /** The TUI page, at #tui, and its pages for the navigation. */
  terminal?: ReactNode;
  terminalPages?: readonly { id: string; label: string }[];
  intro?: ReactNode;
  /** The accents page, at #accents. */
  accents?: ReactNode;
  generator?: ReactNode;
  settingsEnabled?: boolean;
  panel?: ReactNode;
  tools?: ReactNode;
  brand?: ReactNode;
}) {
  const paneLayout = usePaneLayout("kiso-gallery-pane-layout");
  const demoSettings = useContext(DemoSettingsContext);
  const [optionsLinkTarget, setOptionsLinkTarget] = useState<HTMLSpanElement | null>(null);
  // One open state for every section page. Home has no sidebar.
  const [navigationCollapsed, setNavigationCollapsed] = useState(false);
  const [desktop, setDesktop] = useState(() => matchMedia("(min-width: 1024px)").matches);
  useEffect(() => {
    const media = matchMedia("(min-width: 1024px)");
    const update = () => setDesktop(media.matches);
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);
  const [search, setSearch] = useState("");
  const [group, setGroup] = useState("all");
  const [menuOpen, setMenuOpen] = useState(false);
  // On a phone the header is one row: brand, search and settings. The pages
  // move to a BottomNav; Browse opens the navigation drawer.
  const phone = useNarrow();
  const [searching, setSearching] = useState(false);
  const content = useRef<HTMLDivElement>(null);

  const selected = route.split("/")[1] || "all";
  const showingExample = (route === "examples" || route === "example" || route.startsWith("example/")) && example !== undefined;
  const showingIntro = route === "intro" && intro !== undefined;
  const showingTerminal = (route === "tui" || route.startsWith("tui/")) && terminal !== undefined;
  const showingAccents = route === "accents" && accents !== undefined;
  const showingGenerator = route === "theme" && generator !== undefined;
  const showingPage = showingAccents || showingGenerator;
  // The logo follows the header variant. A floating header is a full-width
  // pill that holds the logo on every page; any other header leaves it to the
  // sidebar header. On an inset home with a non-floating header, the bar
  // leaves the card and spans the page on the outer surface.
  const [appShell, headerVariant] = useRootLook();
  const floating = headerVariant === "floating";
  const homeBar = desktop && showingIntro && appShell === "inset" && !floating;
  const pageBar = desktop && (floating || homeBar);
  // With a contained page, the home bar's row follows the home content
  // column. The column is measured, not recomputed in CSS, so the intro's
  // edge-to-edge bleed, the card border and a classic scrollbar all count.
  useEffect(() => {
    if (!homeBar) return;
    const gallery = document.querySelector<HTMLElement>(".component-gallery");
    if (!gallery) return;
    let wrap: Element | null = null;
    let frame = 0;
    const measure = () => {
      frame = 0;
      const next = gallery.querySelector(".studio-landing .studio-wrap");
      if (next !== wrap) { if (wrap) resize.unobserve(wrap); wrap = next; if (wrap) resize.observe(wrap); }
      const bar = gallery.querySelector(":scope > .catalog-header");
      if (!wrap || !bar) return;
      const b = bar.getBoundingClientRect(), w = wrap.getBoundingClientRect(), cs = getComputedStyle(wrap);
      gallery.style.setProperty("--catalog-col-start", `${w.left + parseFloat(cs.paddingLeft) - b.left}px`);
      gallery.style.setProperty("--catalog-col-end", `${b.right - (w.right - parseFloat(cs.paddingRight))}px`);
    };
    const schedule = () => { if (!frame) frame = requestAnimationFrame(measure); };
    const resize = new ResizeObserver(schedule);
    resize.observe(gallery);
    const mutations = new MutationObserver(schedule);
    mutations.observe(gallery, { childList: true, subtree: true, attributes: true, attributeFilter: ["hidden"] });
    mutations.observe(document.documentElement, { attributes: true, attributeFilter: ["data-page-width", "data-page-align"] });
    measure();
    return () => {
      cancelAnimationFrame(frame); resize.disconnect(); mutations.disconnect();
      gallery.style.removeProperty("--catalog-col-start"); gallery.style.removeProperty("--catalog-col-end");
    };
  }, [homeBar]);
  const browsing = !showingExample && !showingIntro && !showingTerminal && !showingPage && selected === "all";
  const groups = Array.from(new Set(catalog.map((entry) => entry[2])));
  const entries = catalog.filter((entry) =>
    entry[1].toLowerCase().includes(search.trim().toLowerCase()),
  );
  const visible = browsing
    ? entries
        .filter((entry) => group === "all" || entry[2] === group)
        .sort((a, b) => sizeRank(catalogSize[a[0]]) - sizeRank(catalogSize[b[0]]))
    : showingTerminal
    // A TUI page shares names with components, such as table; its hidden
    // catalog draws nothing, so no demo opens its options.
    ? []
    : catalog.filter((entry) => entry[0] === selected);
  const CatalogGrid = browsing ? PaneGrid : "div";
  const CatalogPane = browsing ? GridPane : "section";

  function showAll() {
    setSearch("");
    setGroup("all");
    content.current?.querySelector<HTMLHeadingElement>("h1")?.focus();
    window.location.hash = "components";
  }

  // Moving focus to the new page's heading is for in-app navigation only; on
  // first load the document starts unfocused like any other page.
  const previousRoute = useRef(route);
  useEffect(() => {
    if (previousRoute.current === route) return;
    previousRoute.current = route;
    // A control that changes the route in place keeps the focus.
    if (
      document.activeElement?.getAttribute("aria-label") === "Find a component" ||
      document.activeElement?.getAttribute("role") === "tab" ||
      document.activeElement?.hasAttribute("data-keeps-focus")
    )
      return;
    setMenuOpen(false);
    content.current?.scrollTo({ top: 0, left: 0, behavior: "instant" });
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
    content.current?.querySelector<HTMLHeadingElement>("h1")?.focus({ preventScroll: true });
  }, [route]);

  const current = catalog.find((entry) => entry[0] === selected);
  const categories: [string, string, number][] = [
    ["all", "All components", catalog.length],
    ...groups.map((category): [string, string, number] => [
      category,
      category,
      catalog.filter((entry) => entry[2] === category).length,
    ]),
  ];

  function showGroup(category: string) {
    setSearch("");
    setGroup(category);
    window.location.hash = "components";
  }

  const destinations = showingTerminal ? (
    <Navigation aria-label="Terminal components">
      <NavigationGroup label="TUI">
        <NavigationList>
          {terminalPages.map((page, index) => (
            <NavigationItem key={page.id}>
              <NavigationLink
                href={`#tui/${page.id}`}
                className="sidebar-link-with-icon"
                title={page.label}
                active={selected === page.id || (selected === "all" && index === 0)}
              >
                <span className="sidebar-link-icon" aria-hidden="true"><SquareTerminal className="icon" /></span>
                <span className="sidebar-link-label grow truncate">{page.label}</span>
              </NavigationLink>
            </NavigationItem>
          ))}
        </NavigationList>
      </NavigationGroup>
    </Navigation>
  ) : showingAccents ? (
    <Navigation aria-label="Accents">
      <NavigationGroup label="Accents">
        <NavigationList>
          {accentList.map((name) => (
            <NavigationItem key={name}>
              <NavigationLink
                href="#accents"
                className="sidebar-link-with-icon"
                title={name}
                onClick={(event) => {
                  event.preventDefault();
                  document.getElementById(`accents-${name}`)?.scrollIntoView({ block: "start" });
                }}
              >
                <span className="sidebar-link-icon" aria-hidden="true"><Palette className="icon" /></span>
                <span className="sidebar-link-label grow truncate">{name[0].toUpperCase() + name.slice(1)}</span>
              </NavigationLink>
            </NavigationItem>
          ))}
        </NavigationList>
      </NavigationGroup>
    </Navigation>
  ) : showingExample && examples.length > 0 ? (
    <Navigation aria-label="Example layouts">
      <NavigationGroup label="Layouts">
        <NavigationList>
          {examples.map((layout) => (
            <NavigationItem key={layout.id}>
              <NavigationLink
                href={`#example/${layout.id}`}
                className="sidebar-link-with-icon"
                title={layout.label}
                active={selected === layout.id}
              >
                <span className="sidebar-link-icon" aria-hidden="true"><LayoutDashboard className="icon" /></span>
                <span className="sidebar-link-label grow truncate">{layout.label}</span>
              </NavigationLink>
            </NavigationItem>
          ))}
        </NavigationList>
      </NavigationGroup>
    </Navigation>
  ) : (
    <Navigation aria-label="Component categories">
      <NavigationGroup label="Explore components">
        <NavigationList>
          {categories.map(([category, label, count]) => (
            <NavigationItem key={category}>
              <NavigationLink
                href="#components"
                active={browsing && group === category}
                className="sidebar-link-with-icon"
                title={label}
                onClick={(event) => {
                  event.preventDefault();
                  if (category === "all") showAll();
                  else showGroup(category);
                }}
              >
                <span className="sidebar-link-icon" aria-hidden="true"><CategoryIcon category={category} /></span>
                <span className="sidebar-link-label grow truncate">{label}</span>
                <span className="sidebar-link-trailing"><Badge variant="neutral">{count}</Badge></span>
              </NavigationLink>
            </NavigationItem>
          ))}
        </NavigationList>
      </NavigationGroup>
    </Navigation>
  );

  const brandMark = brand ?? (<span>Kiso <span className="catalog-kanji" lang="ja">基礎</span></span>);
  const brandLink = (
    <a className="brand catalog-brand" href={intro !== undefined ? "#intro" : "#components"} onClick={intro !== undefined ? undefined : showAll}>
      {brandMark}
    </a>
  );
  const toggleNavigation = () => animateGalleryPanels(".catalog-sidebar", () => setNavigationCollapsed(value => !value));

  const navigationDrawer = (
    <DrawerContent id="component-navigation-drawer" placement="side" className="app-shell-drawer catalog-sheet" aria-describedby={undefined}>
            <DrawerHeader>
              <VisuallyHidden.Root asChild><DrawerTitle>{showingTerminal ? "TUI" : showingGenerator ? "Theme generator" : showingAccents ? "Accents" : showingExample && examples.length > 0 ? "Layouts" : "Categories"}</DrawerTitle></VisuallyHidden.Root>
              {brandLink}
              <DrawerClose asChild><Button className="btn-icon catalog-quiet-icon" size="sm" variant="ghost" aria-label="Close navigation" title="Close navigation"><X className="icon" aria-hidden="true" /></Button></DrawerClose>
            </DrawerHeader>
            <DrawerBody
              onClick={(event) => {
                if ((event.target as Element).closest("a[href]")) setMenuOpen(false);
              }}
            >
              {destinations}
              {/* The bottom bar has no room for a fifth page. */}
              {((terminal !== undefined && !showingTerminal) || (accents !== undefined && !showingAccents) || (generator !== undefined && !showingGenerator)) && (
                <Navigation aria-label="More pages">
                  <NavigationList>
                    {terminal !== undefined && !showingTerminal && (
                      <NavigationItem>
                        <NavigationLink href="#tui">TUI gallery</NavigationLink>
                      </NavigationItem>
                    )}
                    {accents !== undefined && !showingAccents && (
                      <NavigationItem>
                        <NavigationLink href="#accents">
                          Accents
                        </NavigationLink>
                      </NavigationItem>
                    )}
                    {generator !== undefined && !showingGenerator && (
                      <NavigationItem>
                        <NavigationLink href="#theme">Theme generator</NavigationLink>
                      </NavigationItem>
                    )}
                  </NavigationList>
                </Navigation>
              )}
              {version && <Link className="catalog-version t-label mono"
                href={`https://github.com/momoi-labs/blueprint/releases/tag/${encodeURIComponent(`@momoi-labs/kiso@${version}`)}`}
                target="_blank" rel="noreferrer">
                Kiso v{version} release notes
              </Link>}
            </DrawerBody>
          </DrawerContent>
  );

  const topBar = (
        <Header className="catalog-header" data-catalog-bar={pageBar ? "page" : undefined}>
          {searching ? <>
            <Search
              aria-label="Find a component"
              placeholder="Find a component..."
              autoFocus
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                window.location.hash = "components";
              }}
              onKeyDown={(e) => { if (e.key === "Escape") setSearching(false); }}
            />
            <Button className="btn-icon" size="sm" variant="ghost" aria-label="Close search" onClick={() => setSearching(false)}>
              <X className="icon" aria-hidden="true" />
            </Button>
          </> : <>
          <div className="catalog-header-identity">
            {!phone && <Drawer open={!desktop && menuOpen} onOpenChange={setMenuOpen}><DrawerTrigger asChild><Button
              className="catalog-menu btn-icon"
              size="sm"
              variant="ghost"
              aria-label={menuOpen ? "Close navigation" : "Open navigation"}
              aria-controls="component-navigation-drawer"
              aria-expanded={menuOpen}
            >
              <PanelLeft className="icon" aria-hidden="true" />
            </Button></DrawerTrigger>{!desktop && navigationDrawer}</Drawer>}
          {/* From 1024px the brand lives in the sidebar header, except on home
              and in a floating pill. */}
          {(!desktop || pageBar || showingIntro) && (
            <a className="brand catalog-brand catalog-header-brand" href={intro !== undefined ? "#intro" : "#components"} onClick={intro !== undefined ? undefined : showAll}>
              {brandMark}
            </a>
          )}
          </div>
          {!phone && <Navigation aria-label="Preview pages">
            <NavigationList className="nav-row">
              <NavigationItem>
                <NavigationLink href="#components" active={!showingExample && !showingIntro && !showingTerminal && !showingPage} onClick={showAll}>
                  Components <Badge variant="info">New</Badge>
                </NavigationLink>
              </NavigationItem>
              {example !== undefined && (
                <NavigationItem>
                  <NavigationLink href="#example" active={showingExample}>Layouts</NavigationLink>
                </NavigationItem>
              )}
              {terminal !== undefined && (
                <NavigationItem>
                  <NavigationLink href="#tui" active={showingTerminal}>TUI</NavigationLink>
                </NavigationItem>
              )}
              {accents !== undefined && (
                <NavigationItem>
                  <NavigationLink href="#accents" active={showingAccents}>
                    Accents
                  </NavigationLink>
                </NavigationItem>
              )}
              {generator !== undefined && (
                <NavigationItem>
                  <NavigationLink href="#theme" active={showingGenerator}>Theme</NavigationLink>
                </NavigationItem>
              )}
            </NavigationList>
          </Navigation>}
          <div className="catalog-tools">
            {!phone && <Button className="catalog-compact-search btn-icon" size="sm" variant="ghost" aria-label="Open component search" onClick={() => setSearching(true)}><SearchIcon className="icon" aria-hidden="true" /></Button>}
            {version && !phone && <Link className="catalog-version t-label mono"
              href={`https://github.com/momoi-labs/blueprint/releases/tag/${encodeURIComponent(`@momoi-labs/kiso@${version}`)}`}
              title={`Kiso ${version} release notes`} target="_blank" rel="noreferrer">
              v{version}
            </Link>}
            {phone ? (
              <Button className="btn-icon" size="sm" variant="ghost" aria-label="Find a component" onClick={() => setSearching(true)}>
                <SearchIcon className="icon" aria-hidden="true" />
              </Button>
            ) : <Search
              aria-label="Find a component"
              placeholder="Find a component..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                window.location.hash = "components";
              }}
            />}
            {!settingsEnabled && <AccentSelector accent={accent} onChange={onAccentChange} preview={false} />}
            {showingIntro && !settingsEnabled && <ThemeSelector theme={theme} onChange={onThemeChange} />}
            {tools}
          </div>
          </>}
        </Header>
  );

  return (
    <AppShell
      className={`component-gallery${showingIntro ? " catalog-landing" : ""}`}
      data-catalog-layout={showingIntro ? "home" : "section"}
    >
      {pageBar && topBar}
      {!phone && <Sidebar
        id="component-navigation"
        // Narrow navigation lives in the drawer instead of taking a grid row.
        // Home has no sidebar.
        hidden={!desktop || showingIntro || showingGenerator}
        // Closed, the sidebar is Kiso's icon rail.
        collapsed={navigationCollapsed}
        className="catalog-sidebar"
      >
        {/* The brand and the toggle share the top bar's height and bottom line.
            In a floating pill the brand is in the bar, so only the toggle stays. */}
        <SidebarHeader className="sidebar-header-collapsible catalog-sidebar-header">
          {!floating && <div className="sidebar-expanded-content">{brandLink}</div>}
          {/* One button in both states, so focus stays on it. In the rail it
              shows the mark, and hover or focus turns it into the expand icon. */}
          <Button className="catalog-sidebar-toggle btn-icon catalog-quiet-icon" size="sm" variant="ghost"
            aria-label={navigationCollapsed ? "Expand navigation" : "Collapse navigation"}
            title={navigationCollapsed ? "Expand navigation" : "Collapse navigation"}
            aria-expanded={!navigationCollapsed} aria-controls="component-navigation"
            onClick={toggleNavigation}>
            {navigationCollapsed ? <>
              {!floating && <span className="sidebar-rail-mark" aria-hidden="true">{brandMark}</span>}
              <PanelLeftOpen className="icon sidebar-rail-open" aria-hidden="true" />
            </> : <PanelLeftClose className="icon" aria-hidden="true" />}
          </Button>
        </SidebarHeader>
        <SidebarBody>
          {destinations}
        </SidebarBody>
        {!settingsEnabled && <SidebarFooter className="sidebar-expanded-content">
          <ThemeSelector theme={theme} onChange={onThemeChange} />
        </SidebarFooter>}
      </Sidebar>}
      <AppShellMain>
        {!pageBar && topBar}
        <div ref={content} className={`catalog-main ${showingIntro ? "catalog-intro" : showingExample ? "catalog-layouts" : showingTerminal ? "catalog-tui" : showingGenerator ? "catalog-generator" : showingAccents ? "catalog-accents" : browsing ? "catalog-browse" : "catalog-detail"}`}>
        {!showingIntro && !showingGenerator && <div className="catalog-heading">
          {!browsing && !showingExample && !showingTerminal && !showingPage && (
            <Breadcrumb aria-label="Component location">
              <BreadcrumbList>
                <BreadcrumbItem>
                  <BreadcrumbLink href="#components" onClick={showAll}>Components</BreadcrumbLink>
                </BreadcrumbItem>
                {current && (
                  <>
                    <BreadcrumbSeparator />
                    <BreadcrumbItem>
                      <BreadcrumbLink
                        href="#components"
                        onClick={(event) => {
                          event.preventDefault();
                          showGroup(current[2]);
                        }}
                      >
                        {current[2]}
                      </BreadcrumbLink>
                    </BreadcrumbItem>
                  </>
                )}
                <BreadcrumbSeparator />
                <BreadcrumbItem>
                  <BreadcrumbPage>{current?.[1] ?? "Not found"}</BreadcrumbPage>
                </BreadcrumbItem>
              </BreadcrumbList>
            </Breadcrumb>
          )}
          <PageHeader
            actions={
              showingExample || showingTerminal || showingPage ? undefined : browsing ? (
                <p className="muted t-label" role="status">
                  {visible.length} {visible.length === 1 ? "component" : "components"}
                </p>
              ) : current ? (
                <Badge variant="success">Shared React</Badge>
              ) : undefined
            }
          >
            <PageHeaderTitle tabIndex={-1}>
              {showingExample
                ? "Layouts"
                : showingTerminal
                ? "TUI gallery"
                : showingAccents
                ? "Accents"
                : browsing
                ? group === "all" ? "Component gallery" : group
                : current?.[1] || "Component not found"}
            </PageHeaderTitle>
            <PageHeaderDescription>
              {showingExample
                ? "Templates by use case, built from Kiso components. Open one to see its states, copy its code and read about its components."
                : showingTerminal
                ? "Kiso in a terminal, drawn by tui-kiso with ratatui."
                : showingAccents
                ? "Every accent in light and dark, on the shipped tokens. Contrast is read from the rendered colors."
                : browsing
                ? "Components in action. Built for your next interface."
                : current?.[3] ?? "Preview, states and usage."}
              {!browsing && !showingExample && !showingTerminal && !showingPage && demoSettings && <>{" "}<span ref={setOptionsLinkTarget} /></>}
            </PageHeaderDescription>
          </PageHeader>
        </div>}
        {intro !== undefined && <div hidden={!showingIntro}>{intro}</div>}
        {example !== undefined && <div hidden={!showingExample}>{example}</div>}
        {terminal !== undefined && <div hidden={!showingTerminal}>{terminal}</div>}
        {showingGenerator ? generator : showingAccents && accents}
        <CatalogGrid {...(browsing ? { ...paneLayout, pack: true, flow: "masonry" as const } : {})} className={browsing ? "catalog-pane-grid" : "catalog-sections"} aria-label="Components" hidden={showingExample || showingIntro || showingTerminal || showingPage}>
          {visible.map(([id, name, category, description]) => (
            <CatalogPane
              id={id}
              title={name}
              {...(browsing ? {
                size: catalogSize[id] === "full" ? 12 : catalogSize[id] === "wide" ? 6 : 3,
                min: catalogSize[id] ? 4 : 3,
                actions: <a className="link t-label catalog-open" href={`#components/${id}`} target="_blank" rel="noopener noreferrer" aria-label={`Open ${name} in a new tab`}>
                  Open<SquareArrowOutUpRight className="icon icon-sm" aria-hidden="true" />
                </a>,
              } : {})}
              className={browsing ? "catalog-pane" : "catalog-section"}
              key={id}
              data-size={browsing ? catalogSize[id] : undefined}
              aria-label={browsing ? undefined : name}
            >
              {browsing && <p className="muted t-label">{description}{id === "pane-grid" && demoSettings && <>{" "}<span ref={setOptionsLinkTarget} /></>}</p>}
              <div className="catalog-preview">
                <DemoSettingsContext.Provider value={browsing && id !== "pane-grid" ? null : demoSettings && { ...demoSettings, linkTarget: optionsLinkTarget }}>
                <DeferredPreview enabled={browsing}>
                <Demo
                  id={id}
                  theme={theme}
                  onThemeChange={onThemeChange}
                  accent={accent}
                  onAccentChange={onAccentChange}
                  usage={!browsing}
                />
                </DeferredPreview>
                </DemoSettingsContext.Provider>
              {!browsing && shortcuts[id] && (
                <section className="catalog-shortcuts" aria-labelledby={`${id}-shortcuts`}>
                  <h2 id={`${id}-shortcuts`} className="t-h3">Shortcuts</h2>
                  <dl className="kv">
                    {shortcuts[id].map(([keys, action]) => <Fragment key={action}>
                      <dt>{keys.map((key, index) => <Fragment key={key}>{index > 0 && " or "}<kbd className="kbd">{key}</kbd></Fragment>)}</dt>
                      <dd>{action}</dd>
                    </Fragment>)}
                  </dl>
                </section>
              )}
              {!browsing && snippets[id] && (
                <details className="catalog-code">
                  <summary>Usage example</summary>
                  <CodeBlock code={snippets[id]} highlight={tsx} title="React / TSX" copy="example" />
                </details>
              )}
              </div>
            </CatalogPane>
          ))}
        </CatalogGrid>
        {!showingExample && !showingIntro && !showingTerminal && !showingPage && visible.length === 0 && (
          <EmptyState variant="no-results">
            <EmptyStateTitle>{browsing ? "No matching components" : "Component not found"}</EmptyStateTitle>
            <EmptyStateActions><Button onClick={showAll}>Show all components</Button></EmptyStateActions>
          </EmptyState>
        )}
        <p className="muted t-label catalog-footnote" hidden={showingIntro || showingTerminal || showingGenerator}>
          {showingExample
            ? "Visual examples only. Actions do not save or send data."
            : showingAccents
            ? "Contrast is WCAG 2 ratio, measured in this browser."
            : "Preview only. All actions use sample data."}
        </p>
        </div>
      </AppShellMain>
      {panel}
      {phone && <>
        <BottomNav aria-label="Preview pages">
          {intro !== undefined && <BottomNavLink href="#intro" active={showingIntro}>
            <span className="bottom-nav-icon" aria-hidden="true"><BookOpen className="icon" /></span>
            <span>Intro</span>
          </BottomNavLink>}
          <BottomNavLink href="#components" active={!showingExample && !showingIntro && !showingTerminal && !showingPage} onClick={showAll}>
            <span className="bottom-nav-icon" aria-hidden="true"><Boxes className="icon" /></span>
            <span>Components</span>
          </BottomNavLink>
          {example !== undefined && <BottomNavLink href="#example" active={showingExample}>
            <span className="bottom-nav-icon" aria-hidden="true"><LayoutDashboard className="icon" /></span>
            <span>Layouts</span>
          </BottomNavLink>}
          <Drawer open={menuOpen} onOpenChange={setMenuOpen}><BottomNavLink asChild>
            <DrawerTrigger asChild><button type="button" aria-haspopup="dialog" aria-expanded={menuOpen}>
              <span className="bottom-nav-icon" aria-hidden="true"><ListTree className="icon" /></span>
              <span>Browse</span>
            </button></DrawerTrigger>
          </BottomNavLink>{navigationDrawer}</Drawer>
        </BottomNav>
      </>}

    </AppShell>
  );
}
