import { Navigation, NavigationItem, NavigationLink, NavigationList } from "@momoi-labs/kiso-react";

export function NavigationDemo() {
  return (
    <Navigation aria-label="Example navigation">
      <NavigationList className="nav-row">
        {[
          ["Overview", "#components/navigation"],
          ["Workspace setup", "#components/link"],
          ["API keys", "#components/breadcrumb"],
        ].map(([label, href], i) => (
          <NavigationItem key={label}>
            <NavigationLink href={href} active={i === 0}>
              {label}
            </NavigationLink>
          </NavigationItem>
        ))}
      </NavigationList>
    </Navigation>
  );
}
