import type { ReactNode } from "react";

export function BrandLink({ home, className = "", onShowAll, children }: {
  home: boolean;
  className?: string;
  onShowAll: () => void;
  children: ReactNode;
}) {
  return (
    <a className={`brand catalog-brand${className}`} href={home ? "#intro" : "#components"} onClick={home ? undefined : onShowAll}>
      {children}
    </a>
  );
}
