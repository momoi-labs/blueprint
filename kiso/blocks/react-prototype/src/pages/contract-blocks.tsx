import { Fragment } from "react";
import { CodeBlock, Kbd, Link, Table, TableBody, TableCell, TableFrame, TableHead, TableHeader, TableRow } from "@momoi-labs/kiso-react";
import { tsx } from "../code-highlight";
import type { ContractBlock, ContractText } from "../contract";

function plain(content: ContractText[]): string {
  return content.map((part) => typeof part === "string" ? part : "text" in part ? part.text : plain(part.content)).join("");
}

function Text({ content, keys = false }: { content: ContractText[]; keys?: boolean }) {
  return content.map((part, index) => {
    if (typeof part === "string") return <Fragment key={index}>{part}</Fragment>;
    if (part.type === "code") return keys ? <Kbd key={index}>{part.text}</Kbd> : <code key={index}>{part.text}</code>;
    if (part.type === "link") return <Link key={index} href={part.href}><Text content={part.content} keys={keys} /></Link>;
    const Mark = part.type;
    return <Mark key={index}><Text content={part.content} keys={keys} /></Mark>;
  });
}

function ContractTable({ head, rows, label }: { head: ContractText[][]; rows: ContractText[][][]; label: string }) {
  const keyColumns = head.map((cell) => plain(cell).startsWith("Key"));
  return (
    <TableFrame className="contract-table">
      <Table aria-label={label}>
        <TableHeader>
          <TableRow>{head.map((cell, index) => <TableHead key={index}><Text content={cell} /></TableHead>)}</TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((row, index) => (
            <TableRow key={index}>
              {row.map((cell, column) => <TableCell key={column}><Text content={cell} keys={keyColumns[column]} /></TableCell>)}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </TableFrame>
  );
}

function ListItem({ blocks, label }: { blocks: ContractBlock[]; label: string }) {
  const [first, ...rest] = blocks;
  return (
    <li>
      {first?.type === "paragraph" ? <Text content={first.content} /> : first && <ContractBlocks blocks={[first]} label={label} />}
      {rest.length > 0 && <ContractBlocks blocks={rest} label={label} />}
    </li>
  );
}

export function ContractBlocks({ blocks, label }: { blocks: ContractBlock[]; label: string }) {
  return blocks.map((block, index) => {
    if (block.type === "table") return <ContractTable key={index} head={block.head} rows={block.rows} label={label} />;
    if (block.type === "code") return <CodeBlock key={index} code={block.text} highlight={tsx} copy="example" />;
    if (block.type === "quote") return <blockquote key={index}><ContractBlocks blocks={block.blocks} label={label} /></blockquote>;
    if (block.type === "list") {
      const List = block.ordered ? "ol" : "ul";
      return <List key={index}>{block.items.map((item, position) => <ListItem key={position} blocks={item} label={label} />)}</List>;
    }
    if (block.type === "heading") return <h3 key={index} className="t-h3"><Text content={block.content} /></h3>;
    return <p key={index}><Text content={block.content} /></p>;
  });
}
