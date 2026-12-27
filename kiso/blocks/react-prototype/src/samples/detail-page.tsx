import { Pencil } from "lucide-react";
import {
  DetailPage,
  KV,
  KVKey,
  KVValue,
  StatusBadge,
} from "@momoi-labs/kiso-react";

export function ClusterPage() {
  return (
    <div className="page">
      <DetailPage
        title="main"
        action={{
          label: "Edit cluster",
          href: "/clusters/main/edit",
          icon: <Pencil className="icon" aria-hidden="true" />,
        }}
        tabsLabel="Cluster sections"
        tabs={[
          {
            value: "overview",
            label: "Overview",
            content: (
              <KV>
                <KVKey>State</KVKey>
                <KVValue>
                  <StatusBadge tone="success">Ready</StatusBadge>
                </KVValue>
                <KVKey>Region</KVKey>
                <KVValue>eu-west-3</KVValue>
              </KV>
            ),
          },
          {
            value: "events",
            label: "Events",
            empty: {
              title: "No events yet",
              text: "Events appear here when the cluster changes.",
            },
          },
        ]}
      />
    </div>
  );
}
