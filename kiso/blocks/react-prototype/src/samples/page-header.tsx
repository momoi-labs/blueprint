import {
  Button,
  PageHeader,
  PageHeaderDescription,
  PageHeaderTitle,
} from "@momoi-labs/kiso-react";

export function ApplicationsHeader({ onDeploy }: { onDeploy: () => void }) {
  return (
    <PageHeader
      actions={
        <Button variant="primary" onClick={onDeploy}>
          Deploy application
        </Button>
      }
    >
      <PageHeaderTitle>Applications</PageHeaderTitle>
      <PageHeaderDescription>
        Everything that runs in this workspace.
      </PageHeaderDescription>
    </PageHeader>
  );
}
