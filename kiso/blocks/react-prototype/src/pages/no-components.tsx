import { Button, EmptyState, EmptyStateActions, EmptyStateTitle } from "@momoi-labs/kiso-react";

export function NoComponents({ title, onShowAll }: { title: string; onShowAll: () => void }) {
  return (
    <EmptyState variant="no-results">
      <EmptyStateTitle>{title}</EmptyStateTitle>
      <EmptyStateActions><Button onClick={onShowAll}>Show all components</Button></EmptyStateActions>
    </EmptyState>
  );
}
