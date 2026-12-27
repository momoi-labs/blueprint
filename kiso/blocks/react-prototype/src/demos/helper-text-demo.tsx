import { FormField } from "@momoi-labs/kiso-react";

export function HelperTextDemo() {
  return (
    <FormField
      label="Name"
      placeholder="Website refresh"
      hint="Lowercase letters, numbers and hyphens; at most 63 characters."
    />
  );
}
