import { useState, type ReactNode } from "react";
import { FormField, MarkdownEditor, type MarkdownVariable } from "@momoi-labs/kiso-react";

const variables: MarkdownVariable[] = [
  { token: "{nome}", label: "Student name" },
  { token: "{email}", label: "Student email" },
  { token: "{turma}", label: "Class code" },
  { token: "{data}", label: "Issue date" },
  { token: "{var.docs_url}", label: "Docs link" },
];

const inline = /(\*\*[^*]+\*\*)|(\*[^*]+\*)|(`[^`]+`)|(\[[^\]]+\]\([^)]+\))/g;

function preview(value: string): ReactNode {
  if (!value) return <span className="muted">Empty strip</span>;
  return value.split(/\r\n?|\n/).map((line, index) => {
    const out: ReactNode[] = [];
    let last = 0;
    for (const match of line.matchAll(inline)) {
      const at = match.index ?? 0;
      if (at > last) out.push(line.slice(last, at));
      const text = match[0];
      if (match[1]) out.push(<strong key={at}>{text.slice(2, -2)}</strong>);
      else if (match[2]) out.push(<em key={at}>{text.slice(1, -1)}</em>);
      else if (match[3]) out.push(<code key={at}>{text.slice(1, -1)}</code>);
      else out.push(<a key={at} href="#markdown-editor">{text.slice(1, text.indexOf("]"))}</a>);
      last = at + text.length;
    }
    out.push(line.slice(last));
    return <div key={index}>{out}</div>;
  });
}

export function MarkdownEditorDemo() {
  const [strip, setStrip] = useState("Study guide for **{nome}**\nClass {turma} · `v2`");
  const lines = strip === "" ? 0 : strip.replace(/\r\n?/g, "\n").split("\n").length;
  return <div className="demo-grid">
    <FormField label="PDF footer strip" hint="Inline Markdown and variables. Up to 3 lines."
      error={lines > 3 ? "The strip takes at most 3 lines." : undefined}>
      <MarkdownEditor value={strip} onChange={event => setStrip(event.target.value)} variables={variables}
        maxLines={3} renderPreview={preview} previewMeta="Ana Souza · PG-2026.2" />
    </FormField>
    <FormField label="Lesson notice">
      <MarkdownEditor defaultValue="Read the *slides* before class." features={["bold", "italic", "link"]} />
    </FormField>
    <FormField label="Disabled strip" hint="Locked at the organization level.">
      <MarkdownEditor defaultValue="Managed by **{nome}**" variables={variables} renderPreview={preview} disabled />
    </FormField>
  </div>;
}
