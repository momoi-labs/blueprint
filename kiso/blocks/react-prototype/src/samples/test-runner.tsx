import { useState } from "react";
import { TestRunner, type TestResult } from "@momoi-labs/kiso-react";

const firstRun: TestResult[] = [
  { id: "columns", name: "Table has the right columns", status: "pass", durationMs: 3 },
  {
    id: "total",
    name: "Total includes tax",
    status: "fail",
    durationMs: 5,
    have: "100.00",
    want: "120.00",
  },
];

export function ExerciseTests() {
  const [tests, setTests] = useState(firstRun);

  return (
    <TestRunner
      tests={tests}
      planCount={2}
      durationLabel="8 ms"
      onRerun={() => setTests(firstRun)}
      defaultExpanded={["total"]}
    />
  );
}
