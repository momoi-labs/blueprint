import {
  Table,
  TableBody,
  TableCell,
  TableFrame,
  TableHead,
  TableHeader,
  TableRow,
} from "@momoi-labs/kiso-react";

const settings = [
  { name: "shared_buffers", current: "4 GB", recommended: "8 GB" },
  { name: "work_mem", current: "16 MB", recommended: "32 MB" },
];

export function MemoryTable() {
  return (
    <TableFrame>
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Setting</TableHead>
            <TableHead>Current</TableHead>
            <TableHead>Recommended</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {settings.map((setting) => (
            <TableRow key={setting.name}>
              <TableCell>{setting.name}</TableCell>
              <TableCell>{setting.current}</TableCell>
              <TableCell>{setting.recommended}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </TableFrame>
  );
}
