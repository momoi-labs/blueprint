import { loadContract } from "virtual:kiso-contracts";
import type { CatalogId } from "../catalog";
import type { ContractSection } from "../contract";
import { useLoaded } from "./use-loaded";

const loadSample = import.meta.glob<string>("../samples/*.tsx", { query: "?raw", import: "default" });

export type ComponentDocs = { sections: ContractSection[]; sample: string };

export function useComponentDocs(id: CatalogId) {
  const { value: docs, failed, retry } = useLoaded<ComponentDocs>(id, async () => {
    const [contract, sample] = await Promise.all([loadContract[id](), loadSample[`../samples/${id}.tsx`]()]);
    return { sections: contract.default, sample: sample.trimEnd() };
  });
  return { docs, failed, retry };
}
