import { Meter, Progress } from "@momoi-labs/kiso-react";

export function ServerCapacity() {
  return (
    <div className="stack">
      <Meter
        label="Connections"
        value={64}
        max={100}
        valueText="64 of 100 connections"
      />
      <Progress label="Restoring backup" value={42} />
    </div>
  );
}
