import { Database, HardDrive } from "lucide-react";
import {
  AppShell,
  AppShellMain,
  Navigation,
  NavigationItem,
  NavigationLink,
  NavigationList,
  Sidebar,
  SidebarBody,
  SidebarFooter,
  SidebarHeader,
} from "@momoi-labs/kiso-react";

export function ClusterSidebar() {
  return (
    <AppShell>
      <Sidebar aria-label="Sidebar">
        <SidebarHeader>
          <strong>Northstar</strong>
        </SidebarHeader>
        <SidebarBody>
          <Navigation aria-label="Primary">
            <NavigationList>
              <NavigationItem>
                <NavigationLink href="/clusters" active>
                  <Database className="icon" aria-hidden="true" />
                  <span>Clusters</span>
                </NavigationLink>
              </NavigationItem>
              <NavigationItem>
                <NavigationLink href="/backups">
                  <HardDrive className="icon" aria-hidden="true" />
                  <span>Backups</span>
                </NavigationLink>
              </NavigationItem>
            </NavigationList>
          </Navigation>
        </SidebarBody>
        <SidebarFooter>alex@example.com</SidebarFooter>
      </Sidebar>
      <AppShellMain>
        <h1>Clusters</h1>
      </AppShellMain>
    </AppShell>
  );
}
