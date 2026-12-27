import {
  Chart,
  type ChartSample,
  type ChartSeries,
} from "@momoi-labs/kiso-react";

const series: ChartSeries[] = [
  { key: "user", label: "User" },
  { key: "system", label: "System" },
];

const start = Date.UTC(2026, 8, 12, 9);

const samples: ChartSample[] = [
  [18, 6],
  [24, 8],
  [41, 12],
  [38, 11],
  [27, 9],
  [22, 7],
].map(([user = null, system = null], index) => ({
  timestamp: start + index * 60_000,
  values: { user, system },
}));

export function CpuChart() {
  return (
    <Chart
      label="CPU by state"
      data={samples}
      series={series}
      min={0}
      max={100}
      timeZone="UTC"
      formatValue={(value) => `${value.toFixed(0)}%`}
      summary={["avg", "max", "current"]}
    />
  );
}
