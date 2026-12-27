import { Database, HardDrive, Plus } from "lucide-react";
import {
  ApplicationShell,
  Button,
  PageHeader,
  PageHeaderDescription,
  PageHeaderTitle,
  type ApplicationShellGroup,
} from "@momoi-labs/kiso-react";

const navigation: ApplicationShellGroup[] = [
  {
    label: "Data",
    destinations: [
      {
        href: "/clusters",
        label: "Clusters",
        leading: <Database className="icon" aria-hidden="true" />,
        active: true,
      },
      {
        href: "/backups",
        label: "Backups",
        leading: <HardDrive className="icon" aria-hidden="true" />,
      },
    ],
  },
];

export function ClustersApp() {
  return (
    <ApplicationShell
      collapsible
      brand={<strong>Northstar</strong>}
      navigation={navigation}
      navigationLabel="Primary"
      primaryAction={
        <Button variant="primary">
          <Plus className="icon" aria-hidden="true" />
          Create cluster
        </Button>
      }
    >
      <div className="page">
        <PageHeader>
          <PageHeaderTitle>Clusters</PageHeaderTitle>
          <PageHeaderDescription>
            PostgreSQL clusters in this workspace.
          </PageHeaderDescription>
        </PageHeader>
      </div>
    </ApplicationShell>
  );
}
