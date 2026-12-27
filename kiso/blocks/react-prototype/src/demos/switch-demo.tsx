import { useId, useState } from "react";
import { Label, Switch } from "@momoi-labs/kiso-react";

export function SwitchDemo() {
  const uid = useId();
  const [checked, setChecked] = useState(false);
  return (
    <div className="stack">
      <div className="row">
        <Switch id={uid} checked={checked} onCheckedChange={setChecked} />
        <Label htmlFor={uid}>Email notifications</Label>
      </div>
      <p className="muted t-label" role="status">
        Email notifications are {checked ? "on" : "off"}.
      </p>
      <div className="row">
        <Switch id={`${uid}-disabled`} disabled />
        <Label htmlFor={`${uid}-disabled`}>Managed by the Host</Label>
      </div>
    </div>
  );
}
