import { Skeleton } from "@momoi-labs/kiso-react";

export function ProjectLoading() {
  return (
    <div className="stack" role="status" aria-label="Loading project">
      <Skeleton variant="text" style={{ width: "45%" }} />
      <Skeleton variant="text" />
      <Skeleton variant="block" style={{ height: "6rem" }} />
    </div>
  );
}
