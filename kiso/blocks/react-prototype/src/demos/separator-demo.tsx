import { Separator } from "@momoi-labs/kiso-react";

export function SeparatorDemo() {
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
}
