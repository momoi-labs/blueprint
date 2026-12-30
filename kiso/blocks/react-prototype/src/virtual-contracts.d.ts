declare module "virtual:kiso-contracts" {
  export const loadContract: Record<import("./catalog").CatalogId, () => Promise<{ default: import("./contract").ContractSection[] }>>;
}

declare module "virtual:kiso-patterns" {
  export const patternTitles: Record<string, string>;
  export const loadPattern: Record<string, () => Promise<{ default: import("./contract").Pattern }>>;
}
