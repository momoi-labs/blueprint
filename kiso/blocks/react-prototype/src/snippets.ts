export const snippets: Record<string, string> = {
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
