import { Button, Toasts, useToast } from "@momoi-labs/kiso-react";

function SaveButton() {
  const notify = useToast();

  return (
    <Button
      variant="primary"
      onClick={() =>
        notify("success", "Changes saved", "Your project has been updated.")
      }
    >
      Save changes
    </Button>
  );
}

export function ProjectEditor() {
  return (
    <Toasts>
      <SaveButton />
    </Toasts>
  );
}
