import { useState } from "react";
import { Search } from "@momoi-labs/kiso-react";

const projects = ["Billing", "Storefront", "Website refresh"];

export function ProjectSearch() {
  const [query, setQuery] = useState("");
  const matches = projects.filter((project) =>
    project.toLowerCase().includes(query.trim().toLowerCase()),
  );

  return (
    <div className="stack">
      <Search
        aria-label="Search projects"
        placeholder="Search by name"
        value={query}
        onChange={(event) => setQuery(event.target.value)}
      />
      <p role="status">{matches.length} projects</p>
      <ul>
        {matches.map((project) => (
          <li key={project}>{project}</li>
        ))}
      </ul>
    </div>
  );
}
