import { useState } from "react";
import {
  Badge, PageHeader, PageHeaderDescription, PageHeaderTitle, Search,
  Table, TableBody, TableCell, TableFrame, TableHead, TableHeader, TableRow,
} from "@momoi-labs/kiso-react";

const products = [
  { name: "Shuriken", stock: 182, status: "In stock", tone: "success" },
  { name: "Grappling hook", stock: 9, status: "Low stock", tone: "warning" },
  { name: "Smoke bomb", stock: 0, status: "Out of stock", tone: "danger" },
] as const;

export default function App() {
  const [query, setQuery] = useState("");
  const term = query.trim().toLowerCase();
  const shown = products.filter(({ name }) => name.toLowerCase().includes(term));

  return (
    <main className="page">
      <PageHeader>
        <PageHeaderTitle>Products</PageHeaderTitle>
        <PageHeaderDescription>What is on the shelf today.</PageHeaderDescription>
      </PageHeader>
      <Search
        aria-label="Search products"
        placeholder="Search by name"
        value={query}
        onChange={event => setQuery(event.target.value)}
      />
      <TableFrame data-fill="false">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Product</TableHead>
              <TableHead className="num">Stock</TableHead>
              <TableHead>Status</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {shown.map(({ name, stock, status, tone }) => (
              <TableRow key={name}>
                <TableCell>{name}</TableCell>
                <TableCell className="num">{stock}</TableCell>
                <TableCell><Badge variant={tone}>{status}</Badge></TableCell>
              </TableRow>
            ))}
            {shown.length === 0 && (
              <TableRow><TableCell colSpan={3}>No product matches this search.</TableCell></TableRow>
            )}
          </TableBody>
        </Table>
      </TableFrame>
    </main>
  );
}
