import { useId, useState } from "react";
import { Input, Label, ValidationMessage } from "@momoi-labs/kiso-react";

export function ValidationMessageDemo() {
  const uid = useId();
  const [value, setValue] = useState("");
  return (
    <div className="field">
      <Label htmlFor={uid}>Project name</Label>
      <Input
        id={uid}
        value={value || "My App!"}
        onChange={(event) => setValue(event.target.value)}
        aria-invalid={!/^[a-z0-9-]+$/.test(value)}
        aria-describedby={`${uid}-validation`}
      />
      {/^[a-z0-9-]+$/.test(value) ? (
        <small id={`${uid}-validation`} className="field-hint">
          This name is valid.
        </small>
      ) : (
        <ValidationMessage id={`${uid}-validation`}>
          Use lowercase letters, numbers and hyphens.
        </ValidationMessage>
      )}
    </div>
  );
}
