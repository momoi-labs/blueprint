import { useEffect, useState } from "react";
import { loadContract } from "virtual:kiso-contracts";
import type { CatalogId } from "../catalog";
import type { ContractSection } from "../contract";

const loadSample = import.meta.glob<string>("../samples/*.tsx", { query: "?raw", import: "default" });

export type ComponentDocs = { sections: ContractSection[]; sample: string };

export function useComponentDocs(id: CatalogId) {
  const [docs, setDocs] = useState<ComponentDocs>();
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let current = true;
    setFailed(false);
    Promise.all([loadContract[id](), loadSample[`../samples/${id}.tsx`]()]).then(
      ([contract, sample]) => { if (current) setDocs({ sections: contract.default, sample: sample.trimEnd() }); },
      () => { if (current) setFailed(true); },
    );
    return () => { current = false; };
  }, [id, attempt]);

  return { docs, failed, retry: () => setAttempt((value) => value + 1) };
}
