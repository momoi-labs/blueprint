declare module "virtual:kiso-contracts" {
  import type { CatalogId } from "./catalog";
  import type { ContractSection } from "./contract";
  export const loadContract: Record<CatalogId, () => Promise<{ default: ContractSection[] }>>;
}
