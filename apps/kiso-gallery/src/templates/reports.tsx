import {
  Link,
  PageHeader,
  PageHeaderTitle,
  Table,
  TableBody,
  TableCell,
  TableFrame,
  TableHead,
  TableHeader,
  TableRow,
} from "@momoi-labs/kiso-react";
import { reports, shopHref } from "./shop-data";

export function ReportsLayout({ go }: { go: (path: string) => void }) {
  return <>
    <PageHeader>
      <PageHeaderTitle>Reports</PageHeaderTitle>
    </PageHeader>
    <TableFrame data-fill="false">
      <Table aria-label="Monthly reports">
        <TableHeader>
          <TableRow>
            <TableHead>Month</TableHead>
            <TableHead className="num">Orders</TableHead>
            <TableHead className="num">Revenue</TableHead>
            <TableHead className="num cell-secondary">Shipped on time</TableHead>
            <TableHead className="cell-secondary">Prepared</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {reports.map(report => (
            <TableRow key={report.id}>
              <TableCell>
                <Link href={shopHref(`report/${report.id}`)} onClick={event => { event.preventDefault(); go(`report/${report.id}`); }}>{report.month}</Link>
              </TableCell>
              <TableCell className="num">{report.orders}</TableCell>
              <TableCell className="num">{report.revenue}</TableCell>
              <TableCell className="num cell-secondary">{report.onTime}%</TableCell>
              <TableCell className="cell-secondary">{report.prepared}</TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
      <div className="table-footer"><span>{reports.length} reports</span></div>
    </TableFrame>
  </>;
}
