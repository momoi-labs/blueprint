import type { ReactNode } from "react";
import { Link } from "@momoi-labs/kiso-react";

export function ReleaseLink({ version, title, children }: { version: string; title?: string; children: ReactNode }) {
  return (
    <Link className="catalog-version t-label mono"
      href={`https://github.com/momoi-labs/blueprint/releases/tag/${encodeURIComponent(`@momoi-labs/kiso@${version}`)}`}
      title={title} target="_blank" rel="noreferrer">
      {children}
    </Link>
  );
}
