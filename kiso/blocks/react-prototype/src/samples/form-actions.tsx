import { useState } from "react";
import { Button, Form, FormActions, FormField } from "@momoi-labs/kiso-react";

export function ProjectNameForm() {
  const [saved, setSaved] = useState("website-refresh");
  const [name, setName] = useState(saved);
  const dirty = name !== saved;

  return (
    <Form
      onSubmit={(event) => {
        event.preventDefault();
        setSaved(name);
      }}
    >
      <div className="form-body">
        <FormField
          label="Project name"
          value={name}
          onChange={(event) => setName(event.target.value)}
        />
      </div>
      <FormActions
        sticky
        tone={dirty ? "warning" : "neutral"}
        message={dirty ? "Unsaved changes." : "All changes saved."}
      >
        <Button type="button" disabled={!dirty} onClick={() => setName(saved)}>
          Discard changes
        </Button>
        <Button type="submit" variant="primary" disabled={!dirty}>
          Save changes
        </Button>
      </FormActions>
    </Form>
  );
}
