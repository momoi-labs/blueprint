import {
  ChartLegend,
  type ChartSample,
  type ChartSeries,
} from "@momoi-labs/kiso-react";

const series: ChartSeries[] = [
  { key: "reads", label: "Reads" },
  { key: "writes", label: "Writes" },
];

const start = Date.UTC(2026, 8, 12, 9);

const samples: ChartSample[] = [
  { timestamp: start, values: { reads: 420, writes: 96 } },
  { timestamp: start + 60_000, values: { reads: 510, writes: 120 } },
  { timestamp: start + 120_000, values: { reads: 465, writes: 88 } },
];

export function DiskLegend() {
  return (
    <ChartLegend
      label="Disk operations per second"
      data={samples}
      series={series}
      summary={["min", "max", "avg"]}
      formatValue={(value) => value.toFixed(0)}
    />
  );
}
