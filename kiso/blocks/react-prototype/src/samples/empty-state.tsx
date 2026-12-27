import { FolderPlus } from "lucide-react";
import {
  Button,
  EmptyState,
  EmptyStateActions,
  EmptyStateDescription,
  EmptyStateIcon,
  EmptyStateTitle,
} from "@momoi-labs/kiso-react";

export function NoProjects({ onCreate }: { onCreate: () => void }) {
  return (
    <EmptyState variant="first-run">
      <EmptyStateIcon>
        <FolderPlus aria-hidden="true" />
      </EmptyStateIcon>
      <EmptyStateTitle>No projects yet</EmptyStateTitle>
      <EmptyStateDescription>
        Create a project to deploy your first application.
      </EmptyStateDescription>
      <EmptyStateActions>
        <Button variant="primary" onClick={onCreate}>
          Create project
        </Button>
      </EmptyStateActions>
    </EmptyState>
  );
}
