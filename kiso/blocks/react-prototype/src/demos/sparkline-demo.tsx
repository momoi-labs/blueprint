import {
  Card,
  Sparkline,
  Stat,
  StatDelta,
  StatHeader,
  StatLabel,
  StatValue,
} from "@momoi-labs/kiso-react";

export function SparklineDemo() {
  const cpu = [40, 44, 42, 48, null, null, 50, 55, 0, 58, 56, 60, 58, 62];
  const rows = [
    { name: "web", values: [12, 14, 13, 16, 18, 17, 21, 24, 23, 27] },
    { name: "db", values: [30, 28, 29, 24, 22, 23, 18, 16, 14, 12] },
    { name: "cache", values: [8, 9, 8, 10, 9, 11, 10, 9, 10, 9] },
  ];
  return (
    <div className="stack-sm">
      <Card>
        <Stat>
          <StatHeader>
            <StatLabel>CPU</StatLabel>
            <StatDelta variant="warning">62%</StatDelta>
          </StatHeader>
          <StatValue>62%</StatValue>
          <Sparkline
            values={cpu}
            height={48}
            min={0}
            max={100}
            tone="primary"
            label="CPU trend with a collection gap and a measured zero"
          />
        </Stat>
      </Card>
      <div className="demo-row">
        {rows.map((row) => (
          <div className="row t-label" key={row.name}>
            <span style={{ width: 72, flex: "none" }}>
              <Sparkline values={row.values} height={18} min={0} max={100} />
            </span>
            {row.name}
          </div>
        ))}
      </div>
      <p className="muted t-label">
        The rows share one scale, so the shapes compare honestly.
      </p>
      <div className="row t-label">
        <span style={{ width: 72, flex: "none" }}>
          <Sparkline values={[42]} height={18} min={0} max={100} />
        </span>
        one sample draws nothing
      </div>
    </div>
  );
}
