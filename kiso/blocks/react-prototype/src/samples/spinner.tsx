import { Button, Spinner } from "@momoi-labs/kiso-react";

export function SaveButton({ saving }: { saving: boolean }) {
  return (
    <Button type="submit" variant="primary" disabled={saving}>
      {saving && <Spinner size="sm" label="Saving project" />}
      Save project
    </Button>
  );
}
