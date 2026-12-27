import { Button, SiteHeader } from "@momoi-labs/kiso-react";

export function ProductHeader() {
  return (
    <SiteHeader
      sticky
      brand={<a href="/">pg-probe</a>}
      links={
        <>
          <a href="#how-it-works">How it works</a>
          <a href="#report">Report</a>
        </>
      }
      actions={
        <Button asChild variant="primary" size="sm">
          <a href="/install">Install</a>
        </Button>
      }
    />
  );
}
