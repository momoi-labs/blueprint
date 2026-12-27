import { Plus } from "lucide-react";
import {
  ListPage,
  StatusBadge,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@momoi-labs/kiso-react";

const clusters = [
  { name: "main", state: "Ready", tone: "success" },
  { name: "staging", state: "Stopped", tone: "neutral" },
] as const;

export function ClustersPage() {
  return (
    <div className="page">
      <ListPage
        title="Clusters"
        action={{
          label: "Create cluster",
          href: "/clusters/new",
          icon: <Plus className="icon" aria-hidden="true" />,
        }}
        state={clusters.length ? "ready" : "empty"}
        empty={{
          title: "No clusters yet",
          text: "A cluster appears here once you create one.",
        }}
        count={`${clusters.length} clusters`}
      >
        <TableHeader>
          <TableRow>
            <TableHead>Name</TableHead>
            <TableHead>State</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {clusters.map((cluster) => (
            <TableRow key={cluster.name}>
              <TableCell>{cluster.name}</TableCell>
              <TableCell>
                <StatusBadge tone={cluster.tone}>{cluster.state}</StatusBadge>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </ListPage>
    </div>
  );
}
