import { useState } from "react";
import { Search } from "@momoi-labs/kiso-react";

export function SearchDemo() {
  const [value, setValue] = useState("");
  const matchingProjects = ["Website", "Brand guide", "Website refresh"].filter(
    (name) => name.toLowerCase().includes(value.toLowerCase()),
  );
  return (
    <div className="stack">
      <Search
        aria-label="Search example projects"
        placeholder="Search by name..."
        value={value}
        onChange={(event) => setValue(event.target.value)}
      />
      <ul className="gallery-results">
        {matchingProjects.map((name) => (
          <li key={name}>{name}</li>
        ))}
      </ul>
      {matchingProjects.length === 0 && <p className="muted">No matching projects.</p>}
    </div>
  );
}
