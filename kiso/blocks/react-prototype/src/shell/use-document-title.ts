import { useEffect, useState } from "react";

export function useDocumentTitle(page: string | undefined) {
  const [site] = useState(() => document.title);
  useEffect(() => {
    document.title = page ? `${page} | ${site}` : site;
  }, [page, site]);
}
