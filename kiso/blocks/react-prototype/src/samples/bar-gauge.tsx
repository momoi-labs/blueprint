import { BarGauge } from "@momoi-labs/kiso-react";

const processes = [
  { key: "postgres", label: "PostgreSQL", value: 768 },
  { key: "probe", label: "pg-probe", value: 96 },
  { key: "exporter", label: "Exporter", value: null },
];

export function MemoryByProcess() {
  return (
    <BarGauge
      label="Memory by process"
      rows={processes}
      max={1024}
      formatValue={(value) => `${value} MiB`}
    />
  );
}
