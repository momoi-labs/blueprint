import {
  Navigation,
  NavigationGroup,
  NavigationItem,
  NavigationLink,
  NavigationList,
} from "@momoi-labs/kiso-react";

export function WorkspaceNavigation() {
  return (
    <Navigation aria-label="Workspace">
      <NavigationGroup label="Data">
        <NavigationList>
          <NavigationItem>
            <NavigationLink href="/clusters" active>
              Clusters
            </NavigationLink>
          </NavigationItem>
          <NavigationItem>
            <NavigationLink href="/backups">Backups</NavigationLink>
          </NavigationItem>
        </NavigationList>
      </NavigationGroup>
      <NavigationGroup label="Account">
        <NavigationList>
          <NavigationItem>
            <NavigationLink href="/members">Members</NavigationLink>
          </NavigationItem>
        </NavigationList>
      </NavigationGroup>
    </Navigation>
  );
}
