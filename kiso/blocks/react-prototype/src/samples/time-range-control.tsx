import { useState } from "react";
import { TimeRangeControl, type TimeRange } from "@momoi-labs/kiso-react";

const run: TimeRange = {
  from: Date.UTC(2026, 8, 12, 9),
  to: Date.UTC(2026, 8, 12, 9, 30),
};

export function RunTimeRange() {
  const [range, setRange] = useState(run);

  return (
    <TimeRangeControl
      label="Run time range"
      bounds={run}
      value={range}
      onValueChange={setRange}
      timeZone="UTC"
    />
  );
}
