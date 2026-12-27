import { Plus } from "lucide-react";
import { Button } from "@momoi-labs/kiso-react";

export function AddProjectButton({ onAdd }: { onAdd: () => void }) {
  return (
    <Button
      variant="ghost"
      className="btn-icon"
      aria-label="Add project"
      onClick={onAdd}
    >
      <Plus className="icon" aria-hidden="true" />
    </Button>
  );
}
