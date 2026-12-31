import { useRef, useState } from "react";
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

const initialSessions = [
  { id: "workstation", host: "workstation-eu", detail: "Paired Dec 9, 2026 · 4 scopes" },
  { id: "laptop", host: "laptop-home", detail: "Paired Dec 29, 2026 · 4 scopes" },
] as const;

function NestedSessionsDialog({ onRevoke }: { onRevoke: (host: string) => void }) {
  const [open, setOpen] = useState(false);
  const [sessions, setSessions] = useState<readonly (typeof initialSessions)[number][]>(initialSessions);
  const [pending, setPending] = useState<(typeof initialSessions)[number] | null>(null);
  const revokeButtons = useRef(new Map<string, HTMLButtonElement>());
  const doneButton = useRef<HTMLButtonElement>(null);
  const returnFocusTo = useRef<string | null>(null);

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (!next) {
          setPending(null);
          setSessions(initialSessions);
        }
      }}
    >
      <DialogTrigger asChild>
        <Button>Manage sessions</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Active sessions</DialogTitle>
          <DialogDescription>
            Separate sessions linked to this workspace.
          </DialogDescription>
        </DialogHeader>
        <DialogBody>
          {sessions.length === 0 ? (
            <p className="muted t-label">No active sessions remain.</p>
          ) : (
            <div className="stack-sm">
              {sessions.map((session) => (
                <div key={session.id} className="between">
                  <div className="stack-xs grow">
                    <span>{session.host}</span>
                    <span className="muted t-label">{session.detail}</span>
                  </div>
                  <Button
                    size="sm"
                    variant="destructive"
                    ref={(node) => {
                      if (node) revokeButtons.current.set(session.id, node);
                      else revokeButtons.current.delete(session.id);
                    }}
                    onClick={() => {
                      returnFocusTo.current = session.id;
                      setPending(session);
                    }}
                  >
                    Revoke
                  </Button>
                </div>
              ))}
            </div>
          )}
          <AlertDialog open={pending !== null} onOpenChange={(next) => { if (!next) setPending(null); }}>
            <AlertDialogContent
              onCloseAutoFocus={(event) => {
                event.preventDefault();
                const id = returnFocusTo.current;
                returnFocusTo.current = null;
                const target = (id && revokeButtons.current.get(id)) || doneButton.current;
                target?.focus();
              }}
            >
              <AlertDialogHeader>
                <AlertDialogTitle>
                  {pending ? `Revoke session on ${pending.host}?` : "Revoke session?"}
                </AlertDialogTitle>
                <AlertDialogDescription>
                  It needs a new pairing link to connect again.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancel</AlertDialogCancel>
                <AlertDialogAction
                  variant="destructive"
                  onClick={() => {
                    if (!pending) return;
                    const host = pending.host;
                    const index = sessions.findIndex((item) => item.id === pending.id);
                    const survivor = sessions[index + 1] ?? sessions[index - 1];
                    returnFocusTo.current = survivor ? survivor.id : null;
                    setSessions((current) => current.filter((item) => item.id !== pending.id));
                    setPending(null);
                    onRevoke(host);
                  }}
                >
                  Revoke
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </DialogBody>
        <DialogFooter>
          <DialogClose asChild>
            <Button ref={doneButton}>Done</Button>
          </DialogClose>
        </DialogFooter>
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
        <NestedSessionsDialog
          onRevoke={(host) => setMessage(`Session on ${host} revoked.`)}
        />
      </div>
      <DemoFeedback message={message} />
    </div>
  );
}
