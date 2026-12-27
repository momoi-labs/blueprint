import { useEffect, useRef, useState, type ReactNode } from "react";
import { Skeleton } from "@momoi-labs/kiso-react";

// Keep expensive interactive examples off the initial render until nearby.
export function DeferredPreview({ enabled, children }: { enabled: boolean; children: ReactNode }) {
  const host = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(!enabled);
  useEffect(() => {
    if (!enabled || ready) return;
    if (!host.current || !("IntersectionObserver" in window)) { setReady(true); return; }
    const observer = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) {
        setReady(true);
        observer.disconnect();
      }
    }, { root: host.current.closest(".catalog-main"), rootMargin: "400px" });
    observer.observe(host.current);
    return () => observer.disconnect();
  }, [enabled, ready]);
  if (!enabled || ready) return <>{children}</>;
  return <div ref={host} className="catalog-deferred-preview" aria-label="Component preview loading" aria-busy="true"><Skeleton variant="block" /></div>;
}
