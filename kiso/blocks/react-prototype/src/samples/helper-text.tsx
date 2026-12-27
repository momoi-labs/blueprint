import { FormField } from "@momoi-labs/kiso-react";

export function ProjectSlug() {
  return (
    <FormField
      label="Project slug"
      name="slug"
      hint="Use lowercase letters, numbers and hyphens."
    />
  );
}
