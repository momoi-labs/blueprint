import { useState } from "react";
import { Input, Label } from "@momoi-labs/kiso-react";

export function ProjectNameInput() {
  const [name, setName] = useState("");

  return (
    <div className="field">
      <Label htmlFor="project-name">Project name</Label>
      <Input
        id="project-name"
        name="name"
        placeholder="website-refresh"
        value={name}
        onChange={(event) => setName(event.target.value)}
      />
    </div>
  );
}
