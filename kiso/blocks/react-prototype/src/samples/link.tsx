import { Link } from "@momoi-labs/kiso-react";

export function BackupNotice() {
  return (
    <div className="stack">
      <p>
        The last backup finished at 09:41. Read the{" "}
        <Link href="/docs/restore">restore guide</Link> before you change it.
      </p>
      <Link variant="standalone" href="/backups">
        View all backups
      </Link>
    </div>
  );
}
