import { useId } from "react";
import { Input, Label } from "@momoi-labs/kiso-react";

export function LabelDemo() {
  const uid = useId();
  return (
    <div className="field">
      <Label htmlFor={uid}>Project name</Label>
      <Input id={uid} placeholder="Click the label to focus this field" />
    </div>
  );
}
