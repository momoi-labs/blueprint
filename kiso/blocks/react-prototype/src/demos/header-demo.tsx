import {
  Badge,
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
  Header,
} from "@momoi-labs/kiso-react";
import { DemoOptionBar } from "../demo-settings";
import { useHeaderDemoOptions } from "./header-demo-options";

export function HeaderDemo() {
  const [{ variant: headerVariant, size: headerSize }, setHeaderOptions] = useHeaderDemoOptions();
  return (
    <div className="stack">
    <DemoOptionBar title="Header">
      <label className="field">Variant<select className="select" value={headerVariant} onChange={event => setHeaderOptions({ variant: event.target.value as typeof headerVariant })}><option value="default">Default</option><option value="plain">Plain</option><option value="floating">Floating</option></select></label>
      <label className="field">Size<select className="select" value={headerSize} onChange={event => setHeaderOptions({ size: event.target.value as typeof headerSize })}><option value="compact">Compact</option><option value="default">Default</option><option value="editorial">Editorial</option></select></label>
    </DemoOptionBar>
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
}
