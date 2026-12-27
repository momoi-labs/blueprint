import { useState } from "react";
import {
  ScopeDestination,
  ScopeSegment,
  ScopeSwitcher,
} from "@momoi-labs/kiso-react";

const organizations = [
  { value: "northstar", label: "Northstar" },
  { value: "acme", label: "Acme" },
];

const projects = [
  { value: "storefront", label: "Storefront", description: "3 servers" },
  { value: "billing", label: "Billing", description: "1 server" },
];

export function WorkspaceScope() {
  const [organization, setOrganization] = useState("northstar");
  const [project, setProject] = useState("all");

  return (
    <ScopeSwitcher aria-label="Workspace scope">
      <ScopeSegment
        level="Organization"
        value={organization}
        options={organizations}
        onValueChange={setOrganization}
      />
      <ScopeSegment
        level="Project"
        value={project}
        options={projects}
        all={{ value: "all", label: "All projects" }}
        searchable
        onValueChange={setProject}
        destinations={
          <ScopeDestination href="/projects">Manage projects</ScopeDestination>
        }
      />
    </ScopeSwitcher>
  );
}
