import { useState } from "react";
import { Input, Label, ValidationMessage } from "@momoi-labs/kiso-react";

export function SlugInput() {
  const [slug, setSlug] = useState("Website Refresh");
  const valid = /^[a-z0-9-]+$/.test(slug);

  return (
    <div className="field">
      <Label htmlFor="slug">Project slug</Label>
      <Input
        id="slug"
        value={slug}
        aria-invalid={!valid}
        aria-describedby={valid ? undefined : "slug-error"}
        onChange={(event) => setSlug(event.target.value)}
      />
      {!valid && (
        <ValidationMessage id="slug-error">
          Use lowercase letters, numbers and hyphens.
        </ValidationMessage>
      )}
    </div>
  );
}
