import { useState } from "react";
import { FormField, FormPage } from "@momoi-labs/kiso-react";

export function EditClusterPage() {
  const [saved, setSaved] = useState("main");
  const [name, setName] = useState(saved);
  const dirty = name !== saved;

  return (
    <div className="page">
      <FormPage
        title={`Edit cluster ${saved}`}
        mode="edit"
        submitLabel="Save"
        dirty={dirty}
        message={dirty ? "Unsaved changes." : "All changes saved."}
        onDiscard={() => setName(saved)}
        onSubmit={(event) => {
          event.preventDefault();
          setSaved(name);
        }}
      >
        <FormField
          label="Name"
          name="name"
          value={name}
          onChange={(event) => setName(event.target.value)}
        />
      </FormPage>
    </div>
  );
}
