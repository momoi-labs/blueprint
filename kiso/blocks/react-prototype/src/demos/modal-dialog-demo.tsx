import { useState } from "react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
  Button,
  Dialog,
  DialogBody,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  FormField,
} from "@momoi-labs/kiso-react";
import { DemoFeedback } from "./demo-feedback";

function TaskDialog({ onSave }: { onSave: () => void }) {
  const [open, setOpen] = useState(false);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button>Edit project</Button>
      </DialogTrigger>
      <DialogContent>
        <form
          className="dialog-scroll"
          onSubmit={(event) => {
            event.preventDefault();
            onSave();
            setOpen(false);
          }}
        >
          <DialogHeader>
            <DialogTitle>Edit project</DialogTitle>
            <DialogDescription>
              Update the example project name.
            </DialogDescription>
          </DialogHeader>
          <DialogBody>
            <FormField label="Name" defaultValue="Website refresh" required />
          </DialogBody>
          <DialogFooter>
            <DialogClose asChild>
              <Button>Cancel</Button>
            </DialogClose>
            <Button variant="primary" type="submit">
              Save changes
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function ModalDialogDemo() {
  const [message, setMessage] = useState("");
  return (
    <div className="stack">
      <div className="demo-row">
        <TaskDialog onSave={() => setMessage("Example changes saved.")} />
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button variant="destructive">Remove project</Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <div className="dialog-scroll">
              <AlertDialogHeader>
                <AlertDialogTitle>Remove "Website refresh"?</AlertDialogTitle>
                <AlertDialogDescription>
                  This removes the sample project from your workspace.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancel</AlertDialogCancel>
                <AlertDialogAction
                  variant="destructive"
                  onClick={() => setMessage("Example Project removed.")}
                >
                  Remove project
                </AlertDialogAction>
              </AlertDialogFooter>
            </div>
          </AlertDialogContent>
        </AlertDialog>
      </div>
      <DemoFeedback message={message} />
    </div>
  );
}
