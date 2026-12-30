import { ArrowUpRight } from "lucide-react";
import { VisuallyHidden } from "radix-ui";
import { Link } from "@momoi-labs/kiso-react";

export const repositoryUrl = "https://github.com/momoi-labs/blueprint";
const packageName = "@momoi-labs/kiso-react";

export function RepositoryLink() {
  return (
    <Link className="catalog-external t-label" href={repositoryUrl} target="_blank" rel="noreferrer">
      GitHub<ArrowUpRight className="icon icon-sm" aria-hidden="true" />
      <VisuallyHidden.Root>(opens in a new tab)</VisuallyHidden.Root>
    </Link>
  );
}

export function ReleaseLink({ version, full = false }: { version: string; full?: boolean }) {
  return (
    <Link
      className="catalog-external t-label"
      href={`${repositoryUrl}/releases/tag/${encodeURIComponent(`${packageName}@${version}`)}`}
      aria-label={`${packageName} ${version} release notes (opens in a new tab)`}
      title={`${packageName} ${version} release notes`}
      target="_blank"
      rel="noreferrer"
    >
      {full ? packageName : "kiso-react"} {version}
    </Link>
  );
}
