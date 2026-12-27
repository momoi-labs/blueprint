import { Disclosure } from "@momoi-labs/kiso-react";

export function ReportSections() {
  return (
    <div className="stack">
      <Disclosure summary="Operating system" open>
        <p>Ubuntu 24.04 with 8 CPUs and 32 GB of memory.</p>
      </Disclosure>
      <Disclosure summary="Database">
        <p>PostgreSQL 17 with 64 of 100 connections in use.</p>
      </Disclosure>
    </div>
  );
}
