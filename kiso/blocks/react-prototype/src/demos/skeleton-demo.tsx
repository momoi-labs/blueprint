import { Skeleton } from "@momoi-labs/kiso-react";

export function SkeletonDemo() {
  return (
    <div
      className="stack-sm"
      aria-busy="true"
      aria-label="Loading project"
    >
      <Skeleton variant="text" className="gallery-skeleton-title" />
      <Skeleton variant="text" />
      <Skeleton variant="block" className="gallery-skeleton-block" />
      <span className="muted t-label">Loading project details...</span>
    </div>
  );
}
