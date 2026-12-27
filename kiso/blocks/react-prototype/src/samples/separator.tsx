import { Link, Separator } from "@momoi-labs/kiso-react";

export function AccountLinks() {
  return (
    <div className="stack">
      <p>Alex Morgan</p>
      <Separator />
      <div className="row">
        <Link href="/profile">Profile</Link>
        <Separator orientation="vertical" />
        <Link href="/billing">Billing</Link>
      </div>
    </div>
  );
}
