import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react";
import { readdirSync, readFileSync } from "node:fs";

const kiso = JSON.parse(readFileSync(new URL("../../packages/kiso/package.json", import.meta.url), "utf8"));

// Kiso's contracts in reading order, as paths under kiso/. Catalog folders
// list their README first, then each contract by name.
const kisoDir = new URL("../../kiso/", import.meta.url);
const catalog = (dir: string) => [
  `docs/${dir}/README.md`,
  ...readdirSync(new URL(`docs/${dir}/`, kisoDir))
    .filter(name => name.endsWith(".md") && name !== "README.md")
    .sort()
    .map(name => `docs/${dir}/${name}`),
];
const contracts = () => [
  "README.md",
  "AGENTS.md",
  ...["brand", "principles", "voice-and-tone", "tokens", "accessibility", "data-interfaces", "terminal-interfaces", "evolution"]
    .map(name => `docs/${name}.md`),
  ...catalog("components"),
  ...catalog("patterns"),
];

// Serves every Kiso contract as one plain-text file at /llms-full.txt, so an
// agent can load the whole system in one request.
function llmsFull(): Plugin {
  const render = () => [
    `# Kiso\n\nKiso is the Momoi Labs design system. This file joins every Kiso contract on the main branch, which can be ahead of the last release, ${kiso.version}. Each contract starts with its source path; relative links resolve from it.`,
    ...contracts().map(path => `Source: https://github.com/momoi-labs/blueprint/blob/main/kiso/${path}\n\n${readFileSync(new URL(path, kisoDir), "utf8").trim()}`),
  ].join("\n\n---\n\n") + "\n";
  return {
    name: "kiso-llms-full",
    configureServer(server) {
      server.middlewares.use("/llms-full.txt", (_req, res) => {
        res.setHeader("Content-Type", "text/plain; charset=utf-8");
        res.end(render());
      });
    },
    generateBundle() {
      this.emitFile({ type: "asset", fileName: "llms-full.txt", source: render() });
    },
  };
}

function splitTopLevel(str: string, sep: string): string[] {
  const parts: string[] = [];
  let depth = 0;
  let start = 0;
  for (let i = 0; i < str.length; i++) {
    const ch = str[i];
    if (ch === "(" || ch === "[") depth++;
    else if (ch === ")" || ch === "]") depth--;
    else if (ch === sep && depth === 0) {
      parts.push(str.slice(start, i));
      start = i + 1;
    }
  }
  parts.push(str.slice(start));
  return parts;
}

// Compute CSS selector specificity [ids, classes/attrs/pseudos, tags] for simple/complex selectors.
function specificity(sel: string): [number, number, number] {
  let a = 0, b = 0, c = 0;
  let i = 0;
  const s = sel.trim();
  while (i < s.length) {
    const ch = s[i];
    if (ch === "[") {
      b++;
      const end = s.indexOf("]", i);
      i = end < 0 ? s.length : end + 1;
    } else if (ch === "#") {
      a++;
      i++;
      while (i < s.length && /[a-zA-Z0-9_-]/.test(s[i])) i++;
    } else if (ch === ".") {
      b++;
      i++;
      while (i < s.length && /[a-zA-Z0-9_-]/.test(s[i])) i++;
    } else if (ch === ":") {
      const isPseudoEl = s[i + 1] === ":";
      i += isPseudoEl ? 2 : 1;
      const start = i;
      while (i < s.length && /[a-zA-Z0-9_-]/.test(s[i])) i++;
      const name = s.slice(start, i).toLowerCase();
      if (s[i] === "(") {
        let depth = 1;
        const innerStart = i + 1;
        i++;
        while (i < s.length && depth > 0) {
          if (s[i] === "(") depth++;
          else if (s[i] === ")") depth--;
          i++;
        }
        const inner = s.slice(innerStart, i - 1);
        if (name === "where") {
          // :where() always contributes 0 specificity.
        } else if (name === "is" || name === "not" || name === "has") {
          let best: [number, number, number] = [0, 0, 0];
          for (const branch of splitTopLevel(inner, ",")) {
            const sp = specificity(branch);
            if (sp[0] > best[0] || (sp[0] === best[0] && (sp[1] > best[1] || (sp[1] === best[1] && sp[2] > best[2])))) best = sp;
          }
          a += best[0]; b += best[1]; c += best[2];
        } else {
          b++;
        }
      } else if (isPseudoEl || name === "before" || name === "after" || name === "first-line" || name === "first-letter") {
        c++;
      } else {
        b++;
      }
    } else if (/[a-zA-Z]/.test(ch)) {
      c++;
      while (i < s.length && /[a-zA-Z0-9_-]/.test(s[i])) i++;
    } else {
      i++;
    }
  }
  return [a, b, c];
}

function expandForBlinkBucketing(sel: string): string[] {
  sel = sel.trim();
  // Only expand inset-shell :is() when .app-shell has no preceding ancestor selector,
  // because an ancestor attribute (e.g. [data-brand-bar=full]) and [data-app-shell=inset]
  // frequently live on the same <html> element.
  const insetPats: [string, string, string][] = [
    [
      ".app-shell[data-shell-layout]:is([data-variant=inset],:where([data-app-shell=inset]) :not([data-variant]))",
      ".app-shell[data-shell-layout][data-variant=inset]",
      ":where([data-app-shell=inset]) .app-shell[data-shell-layout]:not([data-variant])",
    ],
    [
      ".app-shell:is([data-variant=inset],:where([data-app-shell=inset]) :not([data-variant]))",
      ".app-shell[data-variant=inset]",
      ":where([data-app-shell=inset]) .app-shell:not([data-variant])",
    ],
  ];
  for (const [pat, repA, repB] of insetPats) {
    if (sel.startsWith(pat)) {
      const post = sel.slice(pat.length);
      return [
        ...expandForBlinkBucketing(`${repA}${post}`),
        ...expandForBlinkBucketing(`${repB}${post}`),
      ];
    }
  }

  let depth = 0;
  let lastComb = -1;
  for (let i = 0; i < sel.length; i++) {
    const ch = sel[i];
    if (ch === "(" || ch === "[") depth++;
    else if (ch === ")" || ch === "]") depth--;
    else if (depth === 0 && (ch === " " || ch === ">" || ch === "+" || ch === "~")) lastComb = i;
  }
  const prefix = sel.slice(0, lastComb + 1);
  const rc = sel.slice(lastComb + 1);
  const m = rc.match(/^(:is|:where)\(/i);
  if (!m) return [sel];
  let d = 0;
  let closeIdx = -1;
  for (let i = m[0].length - 1; i < rc.length; i++) {
    if (rc[i] === "(") d++;
    else if (rc[i] === ")") {
      d--;
      if (d === 0) { closeIdx = i; break; }
    }
  }
  if (closeIdx < 0) return [sel];
  const fn = m[1].toLowerCase();
  const inner = rc.slice(m[0].length, closeIdx);
  const suffix = rc.slice(closeIdx + 1);
  const branches = splitTopLevel(inner, ",").map(s => s.trim()).filter(Boolean);
  if (branches.length <= 1) return [sel];
  // Never expand :is()/:where() when a prefix combinator or complex branch would
  // alter ancestor-element identity (same-element ancestor attributes).
  if (prefix.trim().length > 0 && branches.some(b => /[\s>+~]/.test(b))) return [sel];

  if (fn === ":where") {
    return branches.map(b => `${prefix}:where(${b})${suffix}`);
  }
  // For :is(), only expand when every branch has identical specificity and no
  // combinators, guaranteeing exact cascade equivalence while letting Blink
  // hash each branch into its class/tag bucket.
  if (branches.some(b => /[\s>+~]/.test(b))) return [sel];
  const specs = branches.map(specificity);
  const first = specs[0]!;
  if (specs.some(sp => sp[0] !== first[0] || sp[1] !== first[1] || sp[2] !== first[2])) return [sel];
  const out: string[] = [];
  for (const branch of branches) {
    out.push(...expandForBlinkBucketing(`${prefix}${branch}${suffix}`));
  }
  return out;
}

function optimizeCssForBlink(css: string): string {
  function processBlock(str: string): string {
    let res = "";
    let pos = 0;
    while (pos < str.length) {
      const open = str.indexOf("{", pos);
      if (open < 0) { res += str.slice(pos); break; }
      const header = str.slice(pos, open);
      let depth = 1;
      let j = open + 1;
      while (j < str.length && depth > 0) {
        if (str[j] === "{") depth++;
        else if (str[j] === "}") depth--;
        j++;
      }
      const inner = str.slice(open + 1, j - 1);
      const trimmed = header.trim();
      if (/^@(media|supports|container|layer)\b/.test(trimmed)) {
        res += `${header}{${processBlock(inner)}}`;
      } else if (trimmed.startsWith("@")) {
        res += str.slice(pos, j);
      } else {
        const sels = splitTopLevel(header, ",");
        const nextSels: string[] = [];
        for (const s of sels) nextSels.push(...expandForBlinkBucketing(s));
        res += `${nextSels.join(",")}{${inner}}`;
      }
      pos = j;
    }
    return res;
  }
  return processBlock(css);
}

// Expands rightmost :is()/:where() lists and complex inset-shell :is() branches
// at build time so Blink hashes rules into class/tag buckets instead of scanning
// them universally on every element during UpdateLayoutTree.
function bucketCssSelectors(): Plugin {
  return {
    name: "kiso-bucket-css-selectors",
    enforce: "post",
    generateBundle(_options, bundle) {
      for (const asset of Object.values(bundle)) {
        if (asset.type === "asset" && asset.fileName.endsWith(".css") && typeof asset.source === "string") {
          asset.source = optimizeCssForBlink(asset.source);
        }
      }
    },
  };
}

// Replaces the single dev main.tsx entry in dist/index.html with a synchronous
// mode dispatcher that loads only the active entry (phone-frame, standalone, or
// full gallery) before window.onload so tests and browsers never race mount.
function splitEntryDispatch(): Plugin {
  return {
    name: "kiso-split-entry-dispatch",
    enforce: "post",
    generateBundle(_options, bundle) {
      const entries: Record<string, { js: string; css: string[] }> = {};
      // Collect CSS in post-order (dependencies first, then the entry's own CSS)
      // so tokens.css + ui.css always precede gallery overrides in the cascade.
      const collectCss = (fileName: string, seen = new Set<string>()): string[] => {
        if (seen.has(fileName)) return [];
        seen.add(fileName);
        const chunk = bundle[fileName];
        if (!chunk || chunk.type !== "chunk") return [];
        const css = new Set<string>();
        for (const imp of chunk.imports) {
          for (const c of collectCss(imp, seen)) css.add(c);
        }
        for (const c of chunk.viteMetadata?.importedCss ?? []) css.add(c);
        return [...css];
      };
      for (const chunk of Object.values(bundle)) {
        if (chunk.type === "chunk" && chunk.isEntry && (chunk.name === "phone" || chunk.name === "standalone" || chunk.name === "gallery")) {
          entries[chunk.name] = { js: `/${chunk.fileName}`, css: collectCss(chunk.fileName).map(c => `/${c}`) };
        }
      }
      const htmlAsset = bundle["index.html"];
      if (!htmlAsset || htmlAsset.type !== "asset" || typeof htmlAsset.source !== "string") return;
      if (!entries.phone || !entries.standalone || !entries.gallery) return;
      const manifest = JSON.stringify(entries);
      const loader = `<script>(function(){var e=${manifest},p=new URLSearchParams(location.search),k=p.has("phone-frame")?"phone":p.has("frame")?"standalone":"gallery",m=e[k];for(var i=0;i<m.css.length;i++){var l=document.createElement("link");l.rel="stylesheet";l.href=m.css[i];document.head.appendChild(l);}var s=document.createElement("script");s.type="module";s.src=m.js;document.head.appendChild(s);})();</script>`;
      htmlAsset.source = htmlAsset.source
        .replace(/<script type="module"[^>]*src="\/assets\/index-[^"]+"[^>]*><\/script>\s*/g, "")
        .replace(/<link rel="modulepreload"[^>]*>\s*/g, "")
        .replace("</head>", `  ${loader}\n  </head>`);
    },
  };
}

export default defineConfig({
  plugins: [react(), llmsFull(), bucketCssSelectors(), splitEntryDispatch()],
  define: { "import.meta.env.VITE_KISO_VERSION": JSON.stringify(kiso.version) },
  build: {
    rolldownOptions: {
      input: {
        index: "index.html",
        phone: "src/phone-frame.tsx",
        standalone: "src/standalone-app.tsx",
        gallery: "src/gallery-app.tsx",
      },
    },
  },
});
