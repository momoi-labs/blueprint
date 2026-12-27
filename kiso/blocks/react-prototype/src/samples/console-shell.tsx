import { Database, Network, Plus } from "lucide-react";
import {
  ConsoleShell,
  ListPage,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@momoi-labs/kiso-react";

export function ClusterConsole({
  theme,
  onThemeChange,
  onSignOut,
}: {
  theme: string;
  onThemeChange: (theme: string) => void;
  onSignOut: () => void;
}) {
  return (
    <ConsoleShell
      brand={<strong>Console</strong>}
      brandMark={<Database className="icon" aria-hidden="true" />}
      navigationLabel="Primary"
      navigation={[
        {
          destinations: [
            {
              href: "/clusters",
              label: "Clusters",
              leading: <Network className="icon" aria-hidden="true" />,
              active: true,
            },
          ],
        },
      ]}
      breadcrumb={[{ label: "Console", href: "/" }, { label: "Clusters" }]}
      account={{
        identity: "alex@example.com",
        theme,
        onThemeChange,
        onSignOut,
      }}
    >
      <ListPage
        title="Clusters"
        action={{
          label: "Create cluster",
          href: "/clusters/new",
          icon: <Plus className="icon" aria-hidden="true" />,
        }}
        state="ready"
        empty={{ title: "No clusters yet" }}
        count="1 cluster"
      >
        <TableHeader>
          <TableRow>
            <TableHead>Name</TableHead>
            <TableHead>Region</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          <TableRow>
            <TableCell>storefront-db</TableCell>
            <TableCell>eu-west-3</TableCell>
          </TableRow>
        </TableBody>
      </ListPage>
    </ConsoleShell>
  );
}
