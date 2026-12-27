import { useState } from "react";
import { StepList, type StepItem } from "@momoi-labs/kiso-react";

const steps: StepItem[] = [
  { key: "pull", label: "Pull image", state: "done", meta: "4 s" },
  { key: "migrate", label: "Run migrations", state: "running" },
  { key: "start", label: "Start server", state: "pending" },
];

export function DeployLog() {
  const [selected, setSelected] = useState("migrate");

  return (
    <StepList
      label="Deploy steps"
      steps={steps}
      selected={selected}
      onSelect={setSelected}
    />
  );
}
