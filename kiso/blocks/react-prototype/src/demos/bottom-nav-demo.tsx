import { useState } from "react";
import { FileText, Pencil, Plus, UserRound } from "lucide-react";
import { BottomNav, BottomNavBadge, BottomNavLink } from "@momoi-labs/kiso-react";

export function BottomNavDemo() {
  const [current, setCurrent] = useState("New");
  return (
    <div className="gallery-bottom-nav-preview">
      <BottomNav aria-label="Example phone navigation">
        {([["New", Plus], ["Drafts", Pencil, "3"], ["Ready", FileText], ["Account", UserRound]] as const).map(([label, Icon, count]) => (
          <BottomNavLink
            key={label}
            href="#components/bottom-nav"
            active={label === current}
            onClick={() => setCurrent(label)}
          >
            <Icon className="icon" aria-hidden="true" />
            <span>{label}</span>
            {count && <BottomNavBadge>{count}</BottomNavBadge>}
          </BottomNavLink>
        ))}
      </BottomNav>
    </div>
  );
}
