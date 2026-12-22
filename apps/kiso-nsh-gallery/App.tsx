import { mount, Scroll, signal, Text, View } from "nsh";
import {
  AccentSelector,
  activeAppearancePresetName,
  Alert,
  AlertDialog,
  AppearanceSettings,
  Badge,
  BarGauge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Chart,
  Checkbox,
  ChipInput,
  CodeBlock,
  CodeEditor,
  Combobox,
  CommandPalette,
  ConsoleShell,
  createDock,
  createOmarchyThemeOverrides,
  hasOmarchyOverrides,
  withoutOmarchyOverrides,
  isPhoneViewport,
  createThemeController,
  createToastController,
  DashboardGrid,
  DetailSelect,
  Diagram,
  Dialog,
  Disclosure,
  DockWorkspace,
  Dot,
  Drawer,
  DropdownMenu,
  DropdownMenuItem,
  DropdownMenuSeparator,
  EmptyState,
  FeatureGrid,
  FilterInput,
  FormField,
  Hatch,
  Icon,
  IconButton,
  Input,
  KV,
  Lifecycle,
  ListPage,
  loadBundledKisoFonts,
  LogView,
  MarkdownEditor,
  Meter,
  NoticeBar,
  OutputPanel,
  PageAction,
  PageHeader,
  PasswordInput,
  Popover,
  PresenterView,
  RadioGroup,
  registeredFontFamilies,
  ScopeSwitcher,
  Search,
  Select,
  Separator,
  SettingsRow,
  Slider,
  Stepper,
  Kbd,
  KbdGroup,
  SettingsSection,
  Skeleton,
  Sparkline,
  Spinner,
  Stat,
  StatusBadge,
  StepBar,
  StepList,
  Steps,
  Switch,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  Tabs,
  TestRunner,
  Textarea,
  ThemeSelector,
  TimeRangeControl,
  Toaster,
  Tooltip,
  WindowFrame,
  type DockPanel,
  type FilterToken,
  type KisoAccent,
  type KisoColorSchemePreference,
  type NavItem,
  type TimeRangePreset,
} from "@momoi-labs/kiso-nsh";

const env = (globalThis as { process?: { env?: Record<string, string | undefined> } }).process?.env ?? {};
const forcedTheme = env.KISO_GALLERY_THEME === "light" || env.KISO_GALLERY_THEME === "dark" ? env.KISO_GALLERY_THEME : undefined;
const initialAccent = (env.KISO_GALLERY_ACCENT as KisoAccent | undefined) ?? "pine";

const OMARCHY_PALETTES = [
  { name: "Aresta Light", background: "#ffffff", foreground: "#272727", accent: "#007aff" },
  { name: "Aresta Dark", background: "#1e1e1e", foreground: "#dddddd", accent: "#0a84ff" },
  { name: "Nosferatu Light", background: "#f5f4ee", foreground: "#2d2a26", accent: "#8c6d46" },
] as const;

const themeCtrl = createThemeController({
  accent: initialAccent,
  forcedPreference: forcedTheme,
  storageKey: "kiso-nsh-gallery-theme",
});

const toasts = createToastController();

const NAV_ITEMS: NavItem[] = [
  { id: "controls", label: "Controls", icon: "sliders-horizontal" },
  { id: "data", label: "Data & Charts", icon: "layout-grid" },
  { id: "code", label: "Code & Lab", icon: "code-xml", badge: "2", badgeTone: "warning" },
  { id: "pages", label: "Pages & Deck", icon: "presentation" },
  { id: "overlays", label: "Overlays", icon: "bell", badge: "1", badgeTone: "danger" },
];

const SAMPLE_SQL = [
  "CREATE OR REPLACE FUNCTION greet(name text)",
  "RETURNS text LANGUAGE plpgsql AS $$",
  "BEGIN",
  "  -- Kiso syntax tokens across Web and GTK 4",
  "  RETURN 'Hello, ' || name;",
  "END;",
  "$$;",
].join("\n");

export function App() {
  const section = signal<string>(env.KISO_GALLERY_SECTION ?? "controls");
  const scope = signal("prod-sa");
  const followTeacher = signal(true);
  const preferenceBeforePalette = signal<KisoColorSchemePreference | undefined>(undefined);
  const acceptTerms = signal(false);
  const windowOpacity = signal(90);
  const borderWidth = signal(2);
  const blurBehind = signal(false);
  const density = signal<"comfortable" | "compact">("comfortable");
  const deployMode = signal<"canary" | "bluegreen">("canary");
  const selectedRegion = signal<string | null>("sa-east-1");
  const comboValues = signal<string[]>(["pg19"]);
  const chips = signal<string[]>(["postgres", "nsh"]);
  const filters = signal<FilterToken[]>([{ field: "status", operator: "=", value: "ready" }]);
  const searchQuery = signal("");
  const detailPick = signal<string | null>("primary");
  const nameValue = signal("kiso-cluster-01");
  const secretValue = signal("s3cr3t-token");
  const notesValue = signal("Production PostgreSQL 19 node.");
  const activeTab = signal("overview");
  const activeStep = signal("s2");
  const timeRange = signal<TimeRangePreset>("1h");
  const liveRange = signal(true);
  const sql = signal(SAMPLE_SQL);
  const markdown = signal("# Kiso Markdown\n\nLive preview with **native** `TextView`.");
  const showErrorLine = signal(true);
  const dialogOpen = signal(false);
  const alertDialogOpen = signal(false);
  const commandOpen = signal(false);
  const drawerOpen = signal(false);
  const lookOpen = signal(false);
  const popoverOpen = signal(false);
  const menuOpen = signal(false);

  const dock = createDock(
    () => ({
      outline: { zone: "left", open: true },
      lab: { zone: "right", open: true },
      logs: { zone: "bottom", open: false },
    }),
    () => ({ left: "outline", right: "lab", bottom: "logs" }),
  );

  const dockPanels: DockPanel[] = [
    {
      id: "outline",
      label: "Outline",
      icon: "list-tree",
      render: () => (
        <View class="p-3 gap-2">
          <Text class="text-sm font-medium text-foreground">1. Bundled Inter & Mono</Text>
          <Text class="text-sm text-muted-foreground">2. OKLCH tinted neutrals</Text>
          <Text class="text-sm text-muted-foreground">3. Floating dock panels</Text>
        </View>
      ),
    },
    {
      id: "lab",
      label: "SQL Lab",
      icon: "database",
      render: () => (
        <View class="flex-1 p-3 gap-2 min-h-0">
          <View class="flex-row items-center justify-between gap-2">
            <StatusBadge tone="success">PostgreSQL 19 · Local</StatusBadge>
            <Switch label="Error line" checked={showErrorLine()} onChange={(v) => showErrorLine.set(v)} />
          </View>
          <CodeEditor
            accessibilityLabel="SQL Editor"
            language="sql"
            value={sql()}
            onChange={(v) => sql.set(v)}
            errorLine={showErrorLine() ? 4 : null}
            errorMessage="Sample diagnostic on line 5"
          />
          <OutputPanel
            title="Diagnostics"
            rows={[
              { kind: "notice", code: "00000", message: "function greet(text) replaced", location: "line 1" },
              { kind: "error", code: "P0501", message: "expected greeting suffix", hint: "append '!'", location: "line 5" },
            ]}
            rawText={"NOTICE:  00000: function greet(text) replaced\nERROR:  P0501: expected greeting suffix"}
          />
        </View>
      ),
    },
    {
      id: "logs",
      label: "Logs",
      icon: "terminal",
      render: () => (
        <LogView
          class="flex-1 border-0"
          lines={[
            { timestamp: "19:30:01", level: "info", text: "Connected to local PostgreSQL 19" },
            { timestamp: "19:30:02", level: "warn", text: "NOTICE 00000: function greet replaced" },
            { timestamp: "19:30:03", level: "error", text: "ERROR P0501: sample assertion failure" },
          ]}
        />
      ),
    },
  ];

  const renderControls = () => (
    <Scroll class="flex-1">
      <View class="p-6 gap-5 max-w-[960px]">
        <PageHeader
          title="Kiso NSH Controls"
          subtitle={`Fonts: ${registeredFontFamilies().join(", ") || "system"} · 98/98 Kiso modules.`}
          actions={
            <View class="flex-row items-center gap-2">
              <Button label="Command" icon="search" variant="default" onPress={() => commandOpen.set(true)} />
              <Button
                label="Notify"
                icon="bell"
                variant="default"
                onPress={() => toasts.show({ title: "Saved settings", description: "Tokens synced across targets.", tone: "success" })}
              />
              <Button
                label="Run check"
                icon="play"
                variant="primary"
                onPress={() => toasts.show({ title: "All checks green", tone: "info" })}
              />
            </View>
          }
        />

        <Card>
          <CardHeader>
            <CardTitle>Theme & Accent Selectors</CardTitle>
            <CardDescription>Compact and cards ThemeSelector, 16 accents with live miniature UI preview, and Look drawer.</CardDescription>
          </CardHeader>
          <CardContent>
            <View class="gap-4">
              <ThemeSelector variant="cards" value={themeCtrl.preference()} onChange={(p) => themeCtrl.setPreference(p)} />
              <Separator />
              <AccentSelector
                preview
                value={themeCtrl.accent()}
                onChange={(a) => themeCtrl.setAccent(a)}
              />
            </View>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Buttons, Badges & Toggles</CardTitle>
          </CardHeader>
          <CardContent>
            <View class="flex-row flex-wrap items-center gap-2">
              <Button label="Default" variant="default" />
              <Button label="Primary" variant="primary" icon="check" />
              <Button label="Secondary" variant="secondary" />
              <Button label="Ghost" variant="ghost" />
              <Button label="Danger" variant="danger" icon="trash-2" />
              <Button label="Disabled" variant="default" disabled />
              <Tooltip content="Workspace preferences">
                <IconButton accessibilityLabel="Settings" icon="settings" variant="default" />
              </Tooltip>
            </View>
            <Separator />
            <View class="flex-row flex-wrap items-center gap-2">
              <Badge tone="neutral">Neutral</Badge>
              <Badge tone="accent" icon="lightbulb">Accent</Badge>
              <Badge tone="success" icon="circle-check">Ready</Badge>
              <Badge tone="warning" icon="triangle-alert">Preview</Badge>
              <Badge tone="danger" icon="circle-x">Failed</Badge>
              <Badge tone="info" icon="info">Info</Badge>
              <StatusBadge tone="success">PostgreSQL 19 · Local</StatusBadge>
              <StatusBadge tone="warning" pulse>Syncing</StatusBadge>
            </View>
            <Separator />
            <View class="flex-row flex-wrap items-center gap-6">
              <Switch label="Follow instructor" checked={followTeacher()} onChange={(v) => followTeacher.set(v)} />
              <Checkbox label="Confirm deployment" checked={acceptTerms()} onChange={(v) => acceptTerms.set(v)} />
            </View>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Form & Filter Controls</CardTitle>
          </CardHeader>
          <CardContent>
            <View class="gap-4">
              <FormField label="Cluster name" required hint="Lowercase alphanumeric and hyphens.">
                {(describedBy) => (
                  <Input
                    accessibilityLabel="Cluster name"
                    accessibilityDescribedBy={describedBy()}
                    value={nameValue()}
                    onChange={(v) => nameValue.set(v)}
                  />
                )}
              </FormField>
              <FormField label="API Token">
                <PasswordInput accessibilityLabel="API Token" value={secretValue()} onChange={(v) => secretValue.set(v)} />
              </FormField>
              <FormField label="Region">
                <Select
                  accessibilityLabel="Region"
                  value={selectedRegion()}
                  onChange={(v) => selectedRegion.set(v)}
                  options={[
                    { value: "sa-east-1", label: "São Paulo (sa-east-1)" },
                    { value: "us-east-1", label: "Virginia (us-east-1)" },
                    { value: "eu-central-1", label: "Frankfurt (eu-central-1)" },
                  ]}
                />
              </FormField>
              <FormField label="Engines (Combobox)">
                <Combobox
                  accessibilityLabel="Engines"
                  multiple
                  value={comboValues()}
                  onChange={(v) => comboValues.set(v)}
                  options={[
                    { value: "pg19", label: "PostgreSQL 19" },
                    { value: "pg18", label: "PostgreSQL 18" },
                    { value: "sqlite", label: "SQLite 3" },
                  ]}
                />
              </FormField>
              <FormField label="Tags (ChipInput)">
                <ChipInput values={chips()} suggestions={["replica", "ha", "backup"]} onChange={(v) => chips.set(v)} />
              </FormField>
              <FormField label="Filters (FilterInput)">
                <FilterInput tokens={filters()} onChange={(v) => filters.set(v)} />
              </FormField>
              <FormField label="Topology (DetailSelect)">
                <DetailSelect
                  value={detailPick()}
                  onChange={(v) => detailPick.set(v)}
                  options={[
                    { value: "primary", title: "Primary + Replica", description: "Async standby in second AZ", badge: "HA", icon: "database" },
                    { value: "single", title: "Single Node", description: "Local development instance", icon: "terminal" },
                  ]}
                />
              </FormField>
              <FormField label="Density">
                <RadioGroup
                  variant="segmented"
                  accessibilityLabel="Density"
                  value={density()}
                  onChange={(v) => density.set(v)}
                  options={[
                    { value: "comfortable", label: "Comfortable" },
                    { value: "compact", label: "Compact" },
                  ]}
                  class="max-w-[260px]"
                />
              </FormField>
              <FormField label="Strategy">
                <RadioGroup
                  variant="tile"
                  orientation="horizontal"
                  accessibilityLabel="Strategy"
                  value={deployMode()}
                  onChange={(v) => deployMode.set(v)}
                  options={[
                    { value: "canary", label: "Canary", description: "Gradual traffic shift", icon: "radio" },
                    { value: "bluegreen", label: "Blue / Green", description: "Instant cutover", icon: "refresh-cw" },
                  ]}
                />
              </FormField>
              <FormField label="Notes">
                <Textarea accessibilityLabel="Notes" rows={2} value={notesValue()} onChange={(v) => notesValue.set(v)} />
              </FormField>
            </View>
          </CardContent>
        </Card>
      </View>
    </Scroll>
  );

  const renderData = () => (
    <Scroll class="flex-1">
      <View class="p-6 gap-5 max-w-[1040px]">
        <PageHeader
          title="Data, Charts & Diagrams"
          subtitle="Native Canvas charts, sparklines, diagrams, tables, and time-range controls."
          actions={<TimeRangeControl value={timeRange()} onChange={(v) => timeRange.set(v)} live={liveRange()} onLiveChange={(v) => liveRange.set(v)} />}
        />
        <StepBar label="Course progress" total={4} done={[true, true, false, false]} active={2} />
        <Steps
          activeId={activeStep()}
          onSelect={(id) => activeStep.set(id)}
          steps={[
            { id: "s1", title: "1 · Schema", state: "done" },
            { id: "s2", title: "2 · Functions", state: "active" },
            { id: "s3", title: "3 · Final review", state: "pending" },
          ]}
        />
        <Tabs
          variant="underline"
          value={activeTab()}
          onChange={(id) => activeTab.set(id)}
          items={[
            { id: "overview", label: "Overview", icon: "layout-grid" },
            { id: "metrics", label: "Metrics", icon: "timer", badge: "3" },
            { id: "empty", label: "Empty", icon: "folder" },
          ]}
        >
          {() =>
            activeTab() === "overview" ? (
              <View class="gap-4">
                <View class="flex-row flex-wrap gap-3">
                  <Stat label="Throughput" value="14.2k/s" delta="+8.4%" tone="success" context="Last 15 min" class="flex-1 min-w-[180px]" />
                  <Stat label="P99 Latency" value="4.8 ms" delta="-1.2 ms" tone="info" context="PostgreSQL 19" class="flex-1 min-w-[180px]" />
                  <Stat label="Errors" value="0.02%" delta="+0.01%" tone="warning" context="Within SLO" class="flex-1 min-w-[180px]" />
                </View>
                <Chart
                  title="Query Throughput"
                  kind="area"
                  labels={["19:00", "19:30"]}
                  series={[
                    { id: "reads", label: "Reads", data: [42, 48, 51, 47, 63, 72, 68, 79], colorIndex: 1, unit: "k" },
                    { id: "writes", label: "Writes", data: [14, 18, 16, 21, 24, 22, 27, 30], colorIndex: 2, unit: "k" },
                  ]}
                />
                <Diagram
                  nodes={[
                    { id: "client", label: "NSH Client", subtitle: "Web / GTK 4", column: 0, tone: "accent" },
                    { id: "api", label: "Edge API", subtitle: "TLS 1.3", column: 1 },
                    { id: "pg", label: "PostgreSQL 19", subtitle: "Primary", column: 2, tone: "success" },
                  ]}
                  edges={[
                    { from: "client", to: "api", label: "HTTPS" },
                    { from: "api", to: "pg", label: "pgwire" },
                  ]}
                />
                <Table accessibilityLabel="Lessons">
                  <TableHeader>
                    <TableRow>
                      <TableHead>Code</TableHead>
                      <TableHead>Title</TableHead>
                      <TableHead>Trend</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead numeric>Exercises</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    <TableRow>
                      <TableCell mono>P01</TableCell>
                      <TableCell>Functions in PostgreSQL</TableCell>
                      <TableCell><Sparkline data={[3, 5, 4, 7, 9, 8, 10]} colorIndex={2} /></TableCell>
                      <TableCell><StatusBadge tone="success">Published</StatusBadge></TableCell>
                      <TableCell numeric>4 / 4</TableCell>
                    </TableRow>
                    <TableRow>
                      <TableCell mono>P02</TableCell>
                      <TableCell>Transactions & Isolation</TableCell>
                      <TableCell><Sparkline data={[2, 2, 4, 3, 6, 5, 7]} colorIndex={1} /></TableCell>
                      <TableCell><Badge tone="warning">Preview</Badge></TableCell>
                      <TableCell numeric>1 / 3</TableCell>
                    </TableRow>
                  </TableBody>
                </Table>
              </View>
            ) : activeTab() === "metrics" ? (
              <DashboardGrid
                panes={[
                  {
                    id: "quota",
                    title: "Storage & Compute",
                    span: 6,
                    render: () => (
                      <View class="gap-3">
                        <Meter label="Storage quota" value={68} showValue tone="primary" />
                        <BarGauge
                          items={[
                            { label: "CPU", value: 42, display: "42%", tone: "success" },
                            { label: "Memory", value: 76, display: "76%", tone: "warning" },
                            { label: "Disk IOPS", value: 88, display: "88%", tone: "danger" },
                          ]}
                        />
                      </View>
                    ),
                  },
                  {
                    id: "facts",
                    title: "Cluster Facts",
                    span: 6,
                    render: () => (
                      <KV
                        items={[
                          { label: "Engine", value: "PostgreSQL 19.0", mono: true },
                          { label: "Region", value: "sa-east-1", mono: true },
                          {
                            label: "Icons loaded",
                            value: (
                              <View class="flex-row items-center gap-1">
                                <Icon name="check" size={14} tone="success" />
                                <Text class="text-sm text-foreground">Tinted SVG</Text>
                              </View>
                            ),
                          },
                        ]}
                      />
                    ),
                  },
                ]}
              />
            ) : (
              <Card>
                <CardContent>
                  <EmptyState icon="folder" title="No snapshots yet" description="Snapshots appear automatically once scheduled backups run." />
                  <Hatch height={28} class="border border-border" />
                  <View class="flex-row items-center gap-4">
                    <Spinner label="Checking replication" />
                    <View class="flex-1 gap-1.5">
                      <Skeleton height={12} width="60%" />
                      <Skeleton height={12} width="40%" />
                    </View>
                  </View>
                </CardContent>
              </Card>
            )
          }
        </Tabs>
      </View>
    </Scroll>
  );

  const renderCode = () => (
    <DockWorkspace dock={dock} panels={dockPanels} statusLabel="Revision 0.1.0">
      <Scroll class="flex-1">
        <View class="p-6 gap-4">
          <PageHeader
            title="Code, Markdown & Lab"
            subtitle="CodeEditor, MarkdownEditor, TestRunner, OutputPanel, and DockWorkspace."
            actions={<Button label="Float SQL Lab" icon="maximize-2" size="sm" onPress={() => dock.floatAt("lab")} />}
          />
          <CodeBlock title="theme.json" language="json" code={'{\n  "theme": "./node_modules/@momoi-labs/kiso-nsh/tokens/theme.json"\n}'} />
          <MarkdownEditor value={markdown()} onChange={(v) => markdown.set(v)} defaultMode="split" />
          <TestRunner
            title="pgTAP Assertions"
            cases={[
              { id: "t1", name: "greet('Kiso') returns greeting", status: "pass", duration: "1.2 ms" },
              { id: "t2", name: "handles NULL input safely", status: "fail", duration: "0.8 ms", message: "expected 'Hello, guest', got NULL" },
            ]}
            onRun={() => toasts.show({ title: "Running pgTAP suite", tone: "info" })}
          />
        </View>
      </Scroll>
    </DockWorkspace>
  );

  const renderPages = () => (
    <ListPage
      title="Pages, Settings & Presentation"
      subtitle="Console ListPage, Lifecycle, SettingsSection, StepList, WindowFrame, and PresenterView."
      action={<PageAction label="New cluster" icon="plus" onPress={() => toasts.show("Create cluster")} />}
      filters={<Search value={searchQuery()} onChange={(v) => searchQuery.set(v)} placeholder="Filter sections…" />}
      count="4 blocks"
    >
      <View class="gap-4">
        <Lifecycle
          status="Running"
          tone="success"
          pulse
          actions={<Button label="Restart" icon="refresh-cw" size="sm" />}
          destructive={<Button label="Destroy" icon="trash-2" size="sm" variant="danger" onPress={() => alertDialogOpen.set(true)} />}
        />
        <SettingsSection title="Omarchy theme" note="Derived from the background, foreground and accent in colors.toml.">
          <SettingsRow
            title="Palette"
            description="Apply an Omarchy palette through createOmarchyThemeOverrides."
            control={
              <View class={`flex-row flex-wrap justify-end gap-2 ${isPhoneViewport() ? "max-w-[180px]" : ""}`.trim()}>
                {OMARCHY_PALETTES.map((palette) => (
                  <Button
                    label={palette.name}
                    size="sm"
                    onPress={() => {
                      const { mode, light, dark } = createOmarchyThemeOverrides(palette);
                      if (!hasOmarchyOverrides(themeCtrl.overrides())) preferenceBeforePalette.set(themeCtrl.preference());
                      themeCtrl.setOverrides({ light, dark });
                      themeCtrl.setPreference(mode);
                    }}
                  />
                ))}
                <Button
                  label="Reset palette"
                  size="sm"
                  variant="ghost"
                  onPress={() => {
                    const previous = hasOmarchyOverrides(themeCtrl.overrides()) ? preferenceBeforePalette() : undefined;
                    themeCtrl.setOverrides(withoutOmarchyOverrides(themeCtrl.overrides()));
                    if (previous) themeCtrl.setPreference(previous);
                    preferenceBeforePalette.set(undefined);
                  }}
                />
              </View>
            }
          />
        </SettingsSection>
        <SettingsSection
          title="Runtime Preferences"
          description="Synced natively across desktop, web, and mobile."
          note="Changes apply immediately on every platform."
        >
          <SettingsRow
            title="Follow instructor"
            description="Jump automatically when the live slide changes."
            control={<Switch checked={followTeacher()} onChange={(v) => followTeacher.set(v)} />}
          />
          <SettingsRow
            title="Window opacity"
            description="Transparency of inactive windows."
            control={
              <Slider
                class="w-40"
                value={windowOpacity()}
                min={50}
                max={100}
                unit="%"
                showValue
                accessibilityLabel="Window opacity"
                onChange={(v) => windowOpacity.set(v)}
              />
            }
          />
          <SettingsRow
            title="Border width"
            description="Window border thickness."
            control={
              <Stepper value={borderWidth()} min={0} max={4} unit="px" accessibilityLabel="Border width" onChange={(v) => borderWidth.set(v)} />
            }
          />
          <SettingsRow
            title="Close window"
            description="Keyboard shortcut."
            control={
              <View class="flex-row items-center gap-2">
                <KbdGroup keys={["Super", "W"]} />
                <Kbd>Esc</Kbd>
              </View>
            }
          />
          <SettingsRow
            title="Blur behind windows"
            description="Needs a compositor with blur support."
            disabled
            control={<Switch label="Blur" disabled checked={blurBehind()} onChange={(v) => blurBehind.set(v)} accessibilityLabel="Blur behind windows" />}
          />
          <SettingsRow
            title="OKLCH tinted canvas"
            description="Tint dark surfaces using the active accent's hue."
            control={
              <Switch
                checked={themeCtrl.neutral() === "tinted"}
                onChange={(v) => themeCtrl.setNeutral(v ? "tinted" : "default")}
              />
            }
          />
        </SettingsSection>
        <StepList
          items={[
            { id: "1", label: "Generate NSH tokens", state: "done", duration: "42 ms" },
            { id: "2", label: "Verify 98/98 kiso-react modules", state: "done", duration: "18 ms" },
          ]}
        />
        <Disclosure title="Advanced build details">
          <Text class="text-sm text-muted-foreground">Single TSX source compiled natively for Web, GTK 4, AppKit, Win32, iOS, and Android.</Text>
        </Disclosure>
        <WindowFrame title="kiso-nsh · Slide Deck" kind="window">
          <View class="p-4">
            <PresenterView
              slides={[
                {
                  id: "s1",
                  title: "Kiso on Native Shell",
                  notes: "Demonstrates 1:1 token parity between Web and Linux GTK 4.",
                  render: () => (
                    <FeatureGrid
                      items={[
                        { title: "Single source", detail: "Generated from tokens/tokens.json", icon: "code" },
                        { title: "Native views", detail: "GTK 4, AppKit, Win32, UIKit, DOM", icon: "monitor" },
                      ]}
                    />
                  ),
                },
                {
                  id: "s2",
                  title: "Zero raw colors",
                  notes: "Enforced automatically by @momoi-labs/kiso-check.",
                  render: () => <Text class="text-base text-foreground">All 74 semantic tokens + 15 accents verified.</Text>,
                },
              ]}
            />
          </View>
        </WindowFrame>
      </View>
    </ListPage>
  );

  const renderOverlays = () => (
    <Scroll class="flex-1">
      <View class="p-6 gap-4 max-w-[720px]">
        <PageHeader title="Alerts & Overlays" subtitle="Subtle and Loud alerts with tape, Popover, DropdownMenu, Dialog, Drawer, and CommandPalette." />
        <Alert tone="info" title="System update" description="NSH 0.10.0 runtime verified on Web and Linux GTK 4." />
        <Alert tone="success" title="Token parity passed" description="All 74 semantic roles + 15 OKLCH tinted neutrals match tokens/tokens.json." />
        <Alert variant="loud" tape tone="warning" title="Scheduled maintenance" description="Primary failover window starts at 02:00 UTC." />
        <Alert variant="loud" tape animated pulse tone="danger" title="Replication lag critical" description="Replica lag exceeded 30s threshold." />
        <View class="flex-row flex-wrap items-center gap-2">
          <Button label="Open Dialog" variant="primary" onPress={() => dialogOpen.set(true)} />
          <Button label="Open AlertDialog" variant="danger" onPress={() => alertDialogOpen.set(true)} />
          <Button label="Command Palette" icon="search" onPress={() => commandOpen.set(true)} />
          <Button label="Open Drawer" onPress={() => drawerOpen.set(true)} />
          <Popover
            open={popoverOpen()}
            onOpenChange={(v) => popoverOpen.set(v)}
            trigger={<Button label="Popover" trailingIcon="chevron-down" />}
          >
            <View class="gap-1 w-[200px]">
              <Text class="text-sm font-medium text-popover-foreground">Anchored Popover</Text>
              <Text class="text-xs text-muted-foreground">Positioned natively with Escape dismissal.</Text>
            </View>
          </Popover>
          <DropdownMenu
            open={menuOpen()}
            onOpenChange={(v) => menuOpen.set(v)}
            trigger={<Button label="Actions" trailingIcon="chevron-down" />}
          >
            <DropdownMenuItem label="Duplicate" icon="copy" onSelect={() => toasts.show("Duplicated")} />
            <DropdownMenuItem label="Download" icon="download" onSelect={() => toasts.show("Downloading")} />
            <DropdownMenuSeparator />
            <DropdownMenuItem label="Delete" icon="trash-2" destructive onSelect={() => toasts.show({ title: "Deleted", tone: "danger" })} />
          </DropdownMenu>
        </View>
      </View>
    </Scroll>
  );

  return (
    <View class="relative flex-1 bg-background">
      <ConsoleShell
        brand={{ preset: "kiso", name: "Kiso NSH" }}
        navItems={NAV_ITEMS}
        activeNavId={section()}
        onSelectNav={(id) => section.set(id)}
        breadcrumbs={[
          { label: "Blueprint", onPress: () => section.set("controls") },
          { label: "kiso-nsh" },
          { label: NAV_ITEMS.find((n) => n.id === section())?.label ?? "Controls" },
        ]}
        headerActions={
          <View class="flex-row items-center gap-2">
            <ScopeSwitcher
              activeId={scope()}
              onSelect={(id) => scope.set(id)}
              scopes={[
                { id: "prod-sa", label: "prod-sa-east", kind: "prod" },
                { id: "staging", label: "staging-us", kind: "stage" },
              ]}
            />
            <Button
              size="sm"
              variant="default"
              accessibilityLabel={`Look: ${activeAppearancePresetName(themeCtrl)}`}
              onPress={() => lookOpen.set(true)}
            >
              <Dot tone="accent" size={7} />
              <Text class="text-xs font-medium text-foreground max-w-[120px] truncate">
                {() => activeAppearancePresetName(themeCtrl)}
              </Text>
            </Button>
          </View>
        }
        user={{ name: "Sebastian Webber", email: "seba@momoi-labs.dev" }}
        themePreference={themeCtrl.preference()}
        onThemePreferenceChange={(p) => themeCtrl.setPreference(p)}
        banner={
          <NoticeBar
            tone="accent"
            message="Kiso NSH **0.1.0** — 98/98 Kiso modules + bundled `Inter` & `JetBrains Mono` fonts."
          />
        }
      >
        {() => {
          const cur = section();
          if (cur === "data") return renderData();
          if (cur === "code") return renderCode();
          if (cur === "pages") return renderPages();
          if (cur === "overlays") return renderOverlays();
          return renderControls();
        }}
      </ConsoleShell>

      <Drawer open={lookOpen()} onOpenChange={(o) => lookOpen.set(o)} side="right" title="Look" class="w-[360px]">
        <AppearanceSettings controller={themeCtrl} />
      </Drawer>
      <Dialog
        open={dialogOpen()}
        onOpenChange={(v) => dialogOpen.set(v)}
        title="Confirm release"
        description="Publish @momoi-labs/kiso-nsh to npm with provenance?"
        footer={
          <View class="flex-row gap-2">
            <Button label="Cancel" onPress={() => dialogOpen.set(false)} />
            <Button
              label="Confirm"
              variant="primary"
              onPress={() => {
                dialogOpen.set(false);
                toasts.show({ title: "Release confirmed", tone: "success" });
              }}
            />
          </View>
        }
      >
        <Text class="text-sm text-foreground">All headless, Web, and GTK 4 checks passed.</Text>
      </Dialog>

      <AlertDialog
        open={alertDialogOpen()}
        onOpenChange={(v) => alertDialogOpen.set(v)}
        title="Destroy cluster?"
        description="This action cannot be undone."
        confirmLabel="Destroy"
        destructive
        onConfirm={() => toasts.show({ title: "Cluster destroyed (demo)", tone: "danger" })}
      />

      <CommandPalette
        open={commandOpen()}
        onOpenChange={(v) => commandOpen.set(v)}
        actions={[
          { id: "go-controls", label: "Go to Controls", group: "Navigation", onSelect: () => section.set("controls") },
          { id: "go-data", label: "Go to Data & Charts", group: "Navigation", onSelect: () => section.set("data") },
          { id: "go-code", label: "Go to Code & Lab", group: "Navigation", onSelect: () => section.set("code") },
          { id: "theme-dark", label: "Switch to Dark Mode", group: "Theme", onSelect: () => themeCtrl.setPreference("dark") },
          { id: "theme-tinted", label: "Enable OKLCH Tinted Canvas", group: "Theme", onSelect: () => themeCtrl.setNeutral("tinted") },
        ]}
      />

      <Drawer open={drawerOpen()} onOpenChange={(v) => drawerOpen.set(v)} title="Inspector">
        <KV
          items={[
            { label: "Package", value: "@momoi-labs/kiso-nsh", mono: true },
            { label: "Accent", value: themeCtrl.accent(), mono: true },
            { label: "Neutral", value: themeCtrl.neutral(), mono: true },
          ]}
        />
      </Drawer>

      <Toaster controller={toasts} />
    </View>
  );
}

async function boot() {
  try {
    await loadBundledKisoFonts();
  } catch (err) {
    console.error("loadBundledKisoFonts failed", err);
  }
  mount(App);
}

void boot();
