import type { FormEvent } from "react";
import { Button, Form, FormActions, FormField } from "@momoi-labs/kiso-react";

export function CreateProjectForm({
  onCreate,
}: {
  onCreate: (name: string) => void;
}) {
  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    onCreate(String(data.get("name")));
  }

  return (
    <Form onSubmit={handleSubmit}>
      <div className="form-body">
        <FormField
          label="Project name"
          hint="Use lowercase letters, numbers and hyphens."
          name="name"
          pattern="[a-z0-9\-]+"
          required
        />
      </div>
      <FormActions>
        <Button type="submit" variant="primary">
          Create project
        </Button>
      </FormActions>
    </Form>
  );
}
