import {
  Sparkline,
  Stat,
  StatHeader,
  StatLabel,
  StatValue,
} from "@momoi-labs/kiso-react";

const cpu = [12, 18, 15, null, null, 31, 26, 22, 28, 24];

export function CpuTrend() {
  return (
    <Stat>
      <StatHeader>
        <StatLabel>CPU</StatLabel>
      </StatHeader>
      <StatValue>24%</StatValue>
      <Sparkline
        values={cpu}
        min={0}
        max={100}
        height={28}
        tone="primary"
        fill
        label="CPU use in the last 10 minutes, with a two minute gap"
      />
    </Stat>
  );
}
