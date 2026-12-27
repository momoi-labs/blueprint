import { Bell, Database, Settings } from "lucide-react";
import {
  BottomNav,
  BottomNavBadge,
  BottomNavLink,
} from "@momoi-labs/kiso-react";

export function PhoneNavigation() {
  return (
    <BottomNav aria-label="Primary">
      <BottomNavLink href="/clusters" active>
        <Database className="icon" aria-hidden="true" />
        <span>Clusters</span>
      </BottomNavLink>
      <BottomNavLink href="/alerts">
        <Bell className="icon" aria-hidden="true" />
        <span>Alerts</span>
        <BottomNavBadge>3</BottomNavBadge>
      </BottomNavLink>
      <BottomNavLink href="/settings">
        <Settings className="icon" aria-hidden="true" />
        <span>Settings</span>
      </BottomNavLink>
    </BottomNav>
  );
}
