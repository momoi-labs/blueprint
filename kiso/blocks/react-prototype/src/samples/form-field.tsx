import { useState } from "react";
import { FormField, Textarea } from "@momoi-labs/kiso-react";

export function ComposeFile() {
  const [source, setSource] = useState("services:\n  web:\n    image: nginx:1.29");
  const error = source.includes("services:")
    ? undefined
    : "Add a services: section.";

  return (
    <FormField label="Compose file" hint="Docker Compose YAML." error={error}>
      <Textarea
        rows={8}
        value={source}
        onChange={(event) => setSource(event.target.value)}
      />
    </FormField>
  );
}
