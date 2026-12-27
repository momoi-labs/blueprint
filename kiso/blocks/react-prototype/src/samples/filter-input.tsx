import { useState } from "react";
import {
  FilterInput,
  type FilterField,
  type FilterNode,
} from "@momoi-labs/kiso-react";

const fields: FilterField[] = [
  { key: "status", type: "text", values: ["active", "paused"] },
  { key: "region", type: "text", values: ["eu", "us"] },
  { key: "lag", type: "number" },
];

export function ReplicaFilter() {
  const [filters, setFilters] = useState<FilterNode[]>([
    {
      kind: "condition",
      field: "status",
      operator: "=",
      value: "active",
      join: "AND",
    },
  ]);

  return (
    <FilterInput
      label="Find replicas"
      fields={fields}
      value={filters}
      onValueChange={setFilters}
    />
  );
}
