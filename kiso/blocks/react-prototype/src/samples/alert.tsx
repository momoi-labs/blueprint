import {
  Alert,
  AlertContent,
  AlertDescription,
  AlertTitle,
} from "@momoi-labs/kiso-react";

export function BackupAlert({ onDismiss }: { onDismiss: () => void }) {
  return (
    <Alert variant="warning" onDismiss={onDismiss}>
      <AlertContent>
        <AlertTitle>The last backup is 3 days old</AlertTitle>
        <AlertDescription>
          Check the storage credentials, then run a backup again.
        </AlertDescription>
      </AlertContent>
    </Alert>
  );
}
