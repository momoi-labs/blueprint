import { Button, PageHeader, PageHeaderDescription, PageHeaderTitle } from "@momoi-labs/kiso-react";

export function PageHeaderDemo() {
  return (
    <div className="stack">
      <PageHeader
        actions={<Button variant="primary">Deploy application</Button>}
      >
        <PageHeaderTitle asChild><h3>Your homelab</h3></PageHeaderTitle>
        <PageHeaderDescription>Applications, machines, and images in one place.</PageHeaderDescription>
      </PageHeader>
    </div>
  );
}
