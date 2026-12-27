import { Button, Lifecycle, StatusBadge } from "@momoi-labs/kiso-react";

export function ApplicationLifecycle({
  onStop,
  onRestart,
  onRemove,
}: {
  onStop: () => void;
  onRestart: () => void;
  onRemove: () => void;
}) {
  return (
    <Lifecycle
      status={<StatusBadge tone="success">Running</StatusBadge>}
      actionsLabel="Application actions"
      actions={
        <>
          <Button size="sm" onClick={onStop}>
            Stop
          </Button>
          <Button size="sm" onClick={onRestart}>
            Restart
          </Button>
        </>
      }
      destructive={
        <Button
          size="sm"
          variant="ghost"
          className="btn-danger-ghost"
          onClick={onRemove}
        >
          Remove
        </Button>
      }
    />
  );
}
