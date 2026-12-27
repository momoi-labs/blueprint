import { FormField, Textarea } from "@momoi-labs/kiso-react";
import { InlineFieldsDemo } from "./inline-fields-demo";

export function FormFieldDemo() {
  return (
    <div className="stack">
      <InlineFieldsDemo />
      <FormField label="Compose file" hint="Docker Compose YAML." error="Image is required.">
        <Textarea rows={5} defaultValue={"services:\n  web:\n    image: ''"} />
      </FormField>
    </div>
  );
}
