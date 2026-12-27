import { StatusBadge } from "@momoi-labs/kiso-react";

const status = {
  running: { tone: "success", label: "Running" },
  failed: { tone: "danger", label: "Failed" },
  stopped: { tone: "neutral", label: "Stopped" },
} as const;

export function ApplicationStatus({ state }: { state: keyof typeof status }) {
  const { tone, label } = status[state];

  return <StatusBadge tone={tone}>{label}</StatusBadge>;
}
