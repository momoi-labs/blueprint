import { useId, useState } from "react";
import { Label, Textarea } from "@momoi-labs/kiso-react";

export function TextareaDemo() {
  const uid = useId();
  const [value, setValue] = useState("");
  return (
    <div className="field">
      <Label htmlFor={uid}>Operator notes</Label>
      <Textarea
        id={uid}
        rows={4}
        controlSize="xl"
        value={value}
        onChange={(event) => setValue(event.target.value)}
        placeholder="Optional context for this Project..."
      />
      <small className="field-hint">{value.length} characters</small>
    </div>
  );
}
