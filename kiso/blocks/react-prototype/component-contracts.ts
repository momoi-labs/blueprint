import { existsSync, readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { marked, type Token, type Tokens } from "marked";
import type { Plugin } from "vite";
import { catalog } from "./src/catalog.ts";
import type { ContractBlock, ContractSection, ContractSectionId, ContractText, Pattern } from "./src/contract.ts";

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

function blockReader(file: string, linkTo: (href: string) => string) {
  const unsupported = (token: Token): never => {
    throw new Error(`${file}: cannot show "${token.type}" markdown: ${token.raw.trim().slice(0, 80)}`);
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
    if (token.type === "blockquote") return [{ type: "quote", blocks: block(token.tokens ?? []) }];
    if (token.type === "list") return [{ type: "list", ordered: token.ordered, items: (token as Tokens.List).items.map(item => block(item.tokens)) }];
    if (token.type === "table") {
      const { header, rows } = token as Tokens.Table;
      return [{ type: "table", head: header.map(cell => text(cell.tokens)), rows: rows.map(row => row.map(cell => text(cell.tokens))) }];
    }
    return unsupported(token);
  });
  return block;
}

export function readContract(id: string, markdown = readFileSync(contractFile(id), "utf8")): ContractSection[] {
  const block = blockReader(`${id}.md`, href => {
    const url = new URL(href, contractUrl(id));
    const target = catalogIds.find(other => contractUrl(other) === `${url.origin}${url.pathname}`);
    return target && target !== id ? `#components/${target}` : url.href;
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

const patternDir = new URL("../../docs/patterns/", import.meta.url);
const patternFile = (id: string) => fileURLToPath(new URL(`${id}.md`, patternDir));
const patternUrl = (id: string) => `https://github.com/momoi-labs/blueprint/blob/main/kiso/docs/patterns/${id}.md`;
const slug = (heading: string) => heading.trim().toLowerCase().replace(/[^\w\s-]/g, "").replace(/\s/g, "-");
const storyReference = /^User stor(y|ies) #/;

export const patternIds: string[] = readdirSync(patternDir)
  .filter(name => name.endsWith(".md") && name !== "README.md")
  .map(name => name.slice(0, -3))
  .sort();

const headings = (markdown: string, depth: number) =>
  marked.lexer(markdown).filter((token): token is Tokens.Heading => token.type === "heading" && token.depth === depth);

export function patternTitle(id: string, markdown = readFileSync(patternFile(id), "utf8")): string {
  const [title] = headings(markdown, 1);
  if (!title) throw new Error(`patterns/${id}.md has no title`);
  return title.text;
}

export function readPattern(id: string, markdown = readFileSync(patternFile(id), "utf8")): Pattern {
  const block = blockReader(`patterns/${id}.md`, href => {
    const url = new URL(href, patternUrl(id));
    const page = `${url.origin}${url.pathname}`;
    const component = catalogIds.find(other => contractUrl(other) === page);
    if (component) return `#components/${component}`;
    const pattern = patternIds.find(other => patternUrl(other) === page);
    if (!pattern) return url.href;
    const target = pattern === id ? markdown : readFileSync(patternFile(pattern), "utf8");
    const section = headings(target, 2).some(heading => slug(heading.text) === url.hash.slice(1));
    return `#patterns/${pattern}${section ? `/${url.hash.slice(1)}` : ""}`;
  });
  const lead: Token[] = [];
  const sections: { id: string; title: string; tokens: Token[] }[] = [];
  for (const token of marked.lexer(markdown)) {
    if (token.type === "heading" && token.depth === 1) continue;
    if (token.type === "paragraph" && storyReference.test(token.text)) continue;
    if (token.type === "heading" && token.depth === 2) sections.push({ id: slug(token.text), title: token.text, tokens: [] });
    else (sections.at(-1)?.tokens ?? lead).push(token);
  }
  return {
    lead: block(lead),
    sections: sections.map(({ tokens, ...section }) => ({ ...section, blocks: block(tokens) })),
  };
}

const mapModule = "virtual:kiso-contracts";
const contractModule = "virtual:kiso-contract/";
const patternMapModule = "virtual:kiso-patterns";
const patternModule = "virtual:kiso-pattern/";

const loaders = (ids: string[], module: string) =>
  `{${ids.map(id => `${JSON.stringify(id)}: () => import("${module}${id}")`).join(",")}}`;

export function componentContracts(): Plugin {
  return {
    name: "kiso-component-contracts",
    buildStart() {
      const problems = checkContracts();
      if (problems.length) this.error(`Component contracts are incomplete:\n${problems.join("\n")}`);
    },
    resolveId(source) {
      if ([mapModule, patternMapModule].includes(source) || source.startsWith(contractModule) || source.startsWith(patternModule)) return `\0${source}`;
    },
    load(resolved) {
      if (resolved === `\0${mapModule}`) return `export const loadContract = ${loaders(catalogIds, contractModule)};`;
      if (resolved === `\0${patternMapModule}`) {
        const titles = Object.fromEntries(patternIds.map(id => [id, patternTitle(id)]));
        return `export const patternTitles = ${JSON.stringify(titles)};\nexport const loadPattern = ${loaders(patternIds, patternModule)};`;
      }
      if (resolved.startsWith(`\0${contractModule}`)) {
        const id = resolved.slice(contractModule.length + 1);
        this.addWatchFile(contractFile(id));
        return `export default ${JSON.stringify(readContract(id))};`;
      }
      if (resolved.startsWith(`\0${patternModule}`)) {
        const id = resolved.slice(patternModule.length + 1);
        this.addWatchFile(patternFile(id));
        return `export default ${JSON.stringify(readPattern(id))};`;
      }
    },
  };
}
