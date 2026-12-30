export type ContractText =
  | string
  | { type: "code"; text: string }
  | { type: "strong" | "em"; content: ContractText[] }
  | { type: "link"; href: string; content: ContractText[] };

export type ContractBlock =
  | { type: "paragraph" | "heading"; content: ContractText[] }
  | { type: "list"; ordered: boolean; items: ContractBlock[][] }
  | { type: "quote"; blocks: ContractBlock[] }
  | { type: "code"; language: string; text: string }
  | { type: "table"; head: ContractText[][]; rows: ContractText[][][] };

export type ContractSectionId = "when-to-use" | "when-not-to-use" | "variants" | "accessibility" | "keyboard";

export type ContractSection = { id: ContractSectionId; title: string; blocks: ContractBlock[] };

export type Pattern = { lead: ContractBlock[]; sections: { id: string; title: string; blocks: ContractBlock[] }[] };
