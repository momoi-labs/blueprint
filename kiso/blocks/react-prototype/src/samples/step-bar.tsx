import { StepBar, type StepItem } from "@momoi-labs/kiso-react";

const steps: StepItem[] = [
  { key: "pull", label: "Pull image", state: "done" },
  { key: "migrate", label: "Run migrations", state: "running" },
  { key: "start", label: "Start server", state: "pending" },
];

export function DeployProgress() {
  const done = steps.filter((step) => step.state === "done").length;

  return (
    <div className="stack">
      <StepBar label="Deploy progress" steps={steps} />
      <p>
        {done} of {steps.length} steps done
      </p>
    </div>
  );
}
