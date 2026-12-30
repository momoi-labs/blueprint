import type { MouseEvent, ReactNode } from "react";

export function BrandLink({ home, onShowAll, children }: { home: boolean; onShowAll: (event: MouseEvent) => void; children: ReactNode }) {
  return (
    <a className="brand catalog-brand" href={home ? "#intro" : "#components"} onClick={home ? undefined : onShowAll}>
      {children}
    </a>
  );
}
