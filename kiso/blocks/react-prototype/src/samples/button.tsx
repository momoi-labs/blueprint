import { Button } from "@momoi-labs/kiso-react";

export function ProjectActions({
  onCreate,
  onImport,
}: {
  onCreate: () => void;
  onImport: () => void;
}) {
  return (
    <div className="row">
      <Button variant="primary" onClick={onCreate}>
        Create project
      </Button>
      <Button onClick={onImport}>Import project</Button>
    </div>
  );
}
