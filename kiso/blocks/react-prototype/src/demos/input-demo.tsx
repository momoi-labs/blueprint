import { useId } from "react";
import { FormField, Input, Label, ValidationMessage } from "@momoi-labs/kiso-react";

export function InputDemo() {
  const uid = useId();
  return (
    <div className="demo-grid">
      <FormField label="Project name" placeholder="my-project" />
      <FormField label="Large input" placeholder="Sample value" controlSize="xl" />
      <FormField
        label="Disabled input"
        defaultValue="Inherited from workspace"
        disabled
      />
      <div className="field">
        <Label htmlFor={uid}>Invalid input</Label>
        <Input
          id={uid}
          defaultValue="My App!"
          aria-invalid="true"
          aria-describedby={`${uid}-error`}
        />
        <ValidationMessage id={`${uid}-error`}>
          Use lowercase letters, numbers and hyphens.
        </ValidationMessage>
      </div>
    </div>
  );
}
