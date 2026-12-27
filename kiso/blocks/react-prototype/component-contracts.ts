import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { marked, type Token, type Tokens } from "marked";
import type { Plugin } from "vite";
import { catalog } from "./src/catalog.ts";
import type { ContractBlock, ContractSection, ContractSectionId, ContractText } from "./src/contract.ts";

const contractFile = (id: string) => fileURLToPath(new URL(`../../docs/components/${id}.md`, import.meta.url));
const contractUrl = (id: string) => `https://github.com/momoi-labs/blueprint/blob/main/kiso/docs/components/${id}.md`;

export const catalogIds: string[] = catalog.map(([id]) => id);

const sectionTitles: Record<ContractSectionId, string> = {
  "when-to-use": "When to use",
  "when-not-to-use": "When not to use",
  variants: "Variants",
  accessibility: "Accessibility",
  keyboard: "Keyboard",
};
const required: ContractSectionId[] = ["when-to-use", "when-not-to-use", "accessibility"];

function sectionOf(heading: string): ContractSectionId | undefined {
  if (/^when to use$/i.test(heading)) return "when-to-use";
  if (/^when not to use$/i.test(heading)) return "when-not-to-use";
  if (/\baccessibility\b/i.test(heading)) return "accessibility";
  if (/^(keyboard|shortcuts)\b/i.test(heading)) return "keyboard";
  if (/\bvariants?\b/i.test(heading)) return "variants";
}

export function readContract(id: string, markdown = readFileSync(contractFile(id), "utf8")): ContractSection[] {
  const linkTo = (href: string) => {
    const url = new URL(href, contractUrl(id));
    const target = catalogIds.find(other => contractUrl(other) === `${url.origin}${url.pathname}`);
    return target && target !== id ? `#components/${target}` : url.href;
  };
  const unsupported = (token: Token): never => {
    throw new Error(`${id}.md: cannot show "${token.type}" markdown: ${token.raw.trim().slice(0, 80)}`);
  };
  const text = (tokens: Token[] = []): ContractText[] => tokens.flatMap((token): ContractText[] => {
    if (token.type === "text") return "tokens" in token && token.tokens ? text(token.tokens) : [token.text];
    if (token.type === "escape") return [token.text];
    if (token.type === "codespan") return [{ type: "code", text: token.text }];
    if (token.type === "strong" || token.type === "em") return [{ type: token.type, content: text(token.tokens) }];
    if (token.type === "link") return [{ type: "link", href: linkTo(token.href), content: text(token.tokens) }];
    if (token.type === "br") return [" "];
    return unsupported(token);
  });
  const block = (tokens: Token[]): ContractBlock[] => tokens.flatMap((token): ContractBlock[] => {
    if (token.type === "space") return [];
    if (token.type === "paragraph" || token.type === "text") return [{ type: "paragraph", content: text(token.tokens) }];
    if (token.type === "heading") return [{ type: "heading", content: text(token.tokens) }];
    if (token.type === "code") return [{ type: "code", language: token.lang ?? "", text: token.text }];
    if (token.type === "list") return [{ type: "list", ordered: token.ordered, items: (token as Tokens.List).items.map(item => block(item.tokens)) }];
    if (token.type === "table") {
      const { header, rows } = token as Tokens.Table;
      return [{ type: "table", head: header.map(cell => text(cell.tokens)), rows: rows.map(row => row.map(cell => text(cell.tokens))) }];
    }
    return unsupported(token);
  });

  const found = new Map<ContractSectionId, Token[]>();
  let current: Token[] | undefined;
  let parent: Token[] | undefined;
  for (const token of marked.lexer(markdown)) {
    if (token.type === "heading" && token.depth <= 2) {
      const section = token.depth === 2 ? sectionOf(token.text) : undefined;
      parent = section && found.get(section);
      if (section && !parent) found.set(section, parent = []);
      else if (parent) parent.push(token);
      current = parent;
    } else if (token.type === "heading" && token.depth === 3 && parent) {
      if (/^keyboard$/i.test(token.text)) {
        current = found.get("keyboard") ?? [];
        found.set("keyboard", current);
      } else {
        current = parent;
        current.push(token);
      }
    } else current?.push(token);
  }
  return (Object.keys(sectionTitles) as ContractSectionId[])
    .map(section => ({ id: section, title: sectionTitles[section], blocks: block(found.get(section) ?? []) }))
    .filter(section => section.blocks.length > 0);
}

export function checkContracts(read = (id: string) => existsSync(contractFile(id)) ? readFileSync(contractFile(id), "utf8") : undefined) {
  return catalogIds.flatMap(id => {
    const markdown = read(id);
    if (markdown === undefined) return [`${id}: no contract at kiso/docs/components/${id}.md`];
    const sections = readContract(id, markdown).map(section => section.id);
    return required.filter(section => !sections.includes(section)).map(section => `${id}: kiso/docs/components/${id}.md has no "${sectionTitles[section]}" section`);
  });
}

const mapModule = "virtual:kiso-contracts";
const contractModule = "virtual:kiso-contract/";

export function componentContracts(): Plugin {
  return {
    name: "kiso-component-contracts",
    buildStart() {
      const problems = checkContracts();
      if (problems.length) this.error(`Component contracts are incomplete:\n${problems.join("\n")}`);
    },
    resolveId(source) {
      if (source === mapModule || source.startsWith(contractModule)) return `\0${source}`;
    },
    load(resolved) {
      if (resolved === `\0${mapModule}`) {
        return `export const loadContract = {${catalogIds.map(id => `${JSON.stringify(id)}: () => import("${contractModule}${id}")`).join(",")}};`;
      }
      if (!resolved.startsWith(`\0${contractModule}`)) return;
      const id = resolved.slice(contractModule.length + 1);
      this.addWatchFile(contractFile(id));
      return `export default ${JSON.stringify(readContract(id))};`;
    },
  };
}
