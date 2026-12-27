import { useState } from "react";
import { Steps, type StepsItem } from "@momoi-labs/kiso-react";

const items: StepsItem[] = [
  {
    id: "source",
    label: "Source",
    description: "Choose a repository",
    status: "completed",
    navigable: true,
  },
  { id: "build", label: "Build", description: "Set the start command" },
  { id: "review", label: "Review", description: "Check and deploy" },
];

export function DeploySteps() {
  const [current, setCurrent] = useState("build");

  return (
    <Steps
      label="Deploy progress"
      items={items}
      current={current}
      onStepChange={setCurrent}
    />
  );
}
