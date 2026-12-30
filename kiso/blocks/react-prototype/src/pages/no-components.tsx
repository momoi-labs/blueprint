import type { MouseEvent } from "react";
import { Button, EmptyState, EmptyStateActions, EmptyStateTitle } from "@momoi-labs/kiso-react";

export function NoComponents({ title, onShowAll }: { title: string; onShowAll: (event: MouseEvent) => void }) {
  return (
    <EmptyState variant="no-results">
      <EmptyStateTitle>{title}</EmptyStateTitle>
      <EmptyStateActions><Button asChild><a href="#components" onClick={onShowAll}>Show all components</a></Button></EmptyStateActions>
    </EmptyState>
  );
}
