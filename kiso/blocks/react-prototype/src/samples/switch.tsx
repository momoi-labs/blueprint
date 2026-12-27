import { useState } from "react";
import { Label, Switch } from "@momoi-labs/kiso-react";

export function EmailNotifications() {
  const [enabled, setEnabled] = useState(true);

  return (
    <div className="check-label">
      <Switch
        id="email-notifications"
        checked={enabled}
        onCheckedChange={setEnabled}
      />
      <Label htmlFor="email-notifications">Email notifications</Label>
    </div>
  );
}
