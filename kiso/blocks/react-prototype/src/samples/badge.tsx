import { Badge } from "@momoi-labs/kiso-react";

export function PlanBadges() {
  return (
    <div className="row">
      <Badge>Internal</Badge>
      <Badge variant="info">Beta</Badge>
      <Badge variant="warning">Trial ends soon</Badge>
    </div>
  );
}
