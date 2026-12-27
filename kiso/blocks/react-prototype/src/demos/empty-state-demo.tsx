import { useState } from "react";
import { Button, Card, EmptyState, EmptyStateActions, EmptyStateDescription, EmptyStateTitle } from "@momoi-labs/kiso-react";
import { DemoFeedback } from "./demo-feedback";

export function EmptyStateDemo() {
  const [message, setMessage] = useState("");
  return (
    <Card>
      <EmptyState variant="first-run">
        <EmptyStateTitle>No projects yet</EmptyStateTitle>
        <EmptyStateDescription>
          Create your first project to organize your work.
        </EmptyStateDescription>
        <EmptyStateActions>
          <Button
            variant="primary"
            onClick={() => setMessage("Create project activated.")}
          >
            Create project
          </Button>
        </EmptyStateActions>
      </EmptyState>
      <DemoFeedback message={message} />
    </Card>
  );
}
