import {
  ApplicationShell,
  Badge,
  BrandMark,
  Button,
  Dot,
  PageHeader,
  PageHeaderDescription,
  PageHeaderTitle,
  Separator,
  TerminalIcon,
} from "@momoi-labs/kiso-react";
import { DemoSettings, useDemoOptions } from "../demo-settings";
import { useDesktop } from "../shell/use-desktop";
import { useHeaderDemoOptions } from "./header-demo-options";

export const applicationShellShareOptions = { togglePlacement: ["sidebar", "header"] };

export function AppShellDemo() {
  const [{ togglePlacement }, setOptions] = useDemoOptions<{ togglePlacement: "sidebar" | "header" }>("applicationShell", { togglePlacement: "sidebar" });
  const desktop = useDesktop();
  const [{ variant: headerVariant, size: headerSize }] = useHeaderDemoOptions();
  return (
    <div className="stack">
      <DemoSettings title="ApplicationShell"><label className="field">Sidebar toggle placement<select className="select" value={togglePlacement} disabled={!desktop} onChange={event => setOptions({ togglePlacement: event.target.value as typeof togglePlacement })}><option value="sidebar">Sidebar</option><option value="header">Header</option></select></label></DemoSettings>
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
