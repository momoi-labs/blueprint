import { useState } from "react";
import {
  BarGauge,
  Chart,
  DashboardGrid,
  DashboardPanel,
  Meter,
  type PaneGridLayout,
} from "@momoi-labs/kiso-react";

const start = Date.UTC(2026, 8, 12, 9);

const samples = [18, 24, 41, 38, 27, 22].map((user, index) => ({
  timestamp: start + index * 60_000,
  values: { user },
}));

export function DatabaseDashboard() {
  const [layout, setLayout] = useState<PaneGridLayout>();

  return (
    <DashboardGrid
      aria-label="Database metrics"
      layout={layout}
      onLayoutChange={setLayout}
    >
      <DashboardPanel id="cpu" title="CPU (%)" size={8} min={4} expandable>
        <Chart
          label="CPU (%)"
          data={samples}
          series={[{ key: "user", label: "User" }]}
          timeZone="UTC"
          legend="inline"
        />
      </DashboardPanel>
      <DashboardPanel id="connections" title="Connections" size={4} min={3}>
        <Meter label="Connections" value={64} max={100} />
      </DashboardPanel>
      <DashboardPanel id="memory" title="Memory" size={12} min={4} newRow>
        <BarGauge
          label="Memory by process (MiB)"
          max={1024}
          rows={[
            { key: "postgres", label: "PostgreSQL", value: 768 },
            { key: "probe", label: "pg-probe", value: 96 },
          ]}
        />
      </DashboardPanel>
    </DashboardGrid>
  );
}
