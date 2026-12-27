import { Label, Textarea } from "@momoi-labs/kiso-react";

export function ReleaseNotes() {
  return (
    <div className="field">
      <Label htmlFor="release-notes">Release notes</Label>
      <Textarea
        id="release-notes"
        name="notes"
        rows={4}
        defaultValue="Backups now keep 14 days of history."
      />
    </div>
  );
}
