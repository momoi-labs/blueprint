import { useState } from "react";
import { Checkbox, Label } from "@momoi-labs/kiso-react";

export function PlatformServices() {
  const [visible, setVisible] = useState(false);

  return (
    <div className="row">
      <Checkbox
        id="platform-services"
        checked={visible}
        onCheckedChange={(checked) => setVisible(checked === true)}
      />
      <Label htmlFor="platform-services">Show platform services</Label>
    </div>
  );
}
