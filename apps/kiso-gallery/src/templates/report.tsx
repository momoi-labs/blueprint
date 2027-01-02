import { Printer } from "lucide-react";
import {
  Button,
  Card,
  Chart,
  DashboardGrid,
  DashboardPanel,
  Disclosure,
  Meter,
  PageHeader,
  PageHeaderDescription,
  PageHeaderTitle,
  Stat,
  StatFoot,
  StatHeader,
  StatLabel,
  StatValue,
  Table,
  TableBody,
  TableCell,
  TableFrame,
  TableHead,
  TableHeader,
  TableRow,
} from "@momoi-labs/kiso-react";
import { StockBadge, money, salesSeries, shopDefaults, storefrontOrigin, workingDayNames, type MonthlyReport, type Product, type ShopSettings } from "./shop-data";

const reportDay = (value: number) => new Date(value).toISOString().slice(5, 10);

export function ReportLayout({ report, products, settings }: { report: MonthlyReport; products: Product[]; settings: ShopSettings }) {
  const target = Number(settings.onTimeTarget);
  const host = settings.domain === shopDefaults.domain ? "" : ` · ${storefrontOrigin(settings.domain).host}`;
  const daily = Array.from({ length: report.days }, (_, index) => ({
    timestamp: report.start + index * 86_400_000,
    values: {
      orders: Math.round(report.orders / report.days + Math.sin(index / 2) * 3),
      returns: Math.round(1 + Math.cos(index / 3)),
    },
  }));
  const sold = [...products].sort((first, second) => second.sold - first.sold);
  return (
    <>
      <div className="report-head">
      <PageHeader
        actions={
          <Button size="sm" onClick={() => window.print()}>
            <Printer className="icon icon-sm" aria-hidden="true" /> Print report
          </Button>
        }
      >
        <p className="report-kicker">Shop report</p>
        <PageHeaderTitle>Tabi & Smoke, {report.month}</PageHeaderTitle>
        <PageHeaderDescription>Back office · {report.period} · prepared on {report.prepared}{host}</PageHeaderDescription>
      </PageHeader>
      </div>
      <div className="report">
        <p>
          The shop took {report.orders} orders for {report.revenue} in revenue.
          {report.onTime >= target ? ` Shipping stayed above the ${target}% target for the whole month.` : ` Shipping fell below the ${target}% target this month.`}
        </p>
        <section aria-labelledby="report-summary">
          <h2 id="report-summary">Summary</h2>
          <Card className="layout-stats">
            {[
              ["Revenue", report.revenue, "After refunds, before tax"],
              ["Orders", String(report.orders), "Paid orders in the month"],
              ["Average order", report.average, "Revenue for each order"],
              ["Shipped on time", `${report.onTime}%`, `The target is ${target}%`],
            ].map(([label, value, detail]) => (
              <Stat key={label}>
                <StatHeader>
                  <StatLabel>{label}</StatLabel>
                </StatHeader>
                <StatValue>{value}</StatValue>
                <StatFoot>{detail}</StatFoot>
              </Stat>
            ))}
          </Card>
        </section>
        <Disclosure summary="Sales" open>
          <DashboardGrid aria-label="Sales" static>
            <DashboardPanel id="orders" title="Orders per day">
              <p className="muted">Orders paid and returned each day of the month.</p>
              <div>
                <Chart label="Orders per day" data={daily} series={salesSeries} min={0}
                  summary={["p50", "p95", "current"]} formatTime={reportDay} formatValue={(value) => value.toFixed(0)} />
              </div>
            </DashboardPanel>
            <DashboardPanel id="shipping" title="Shipping">
              <Meter label="Orders shipped on time" value={report.onTime} max={100} valueText={`${report.onTime}%`} />
            </DashboardPanel>
          </DashboardGrid>
        </Disclosure>
        <section aria-labelledby="report-products">
          <h2 id="report-products">Products</h2>
          <DashboardGrid aria-label="Product sales table" static>
            <DashboardPanel id="products" title="Products by units sold" frame="none">
              <TableFrame>
                <Table aria-label="Products by units sold">
                  <TableHeader>
                    <TableRow>
                      <TableHead>Product</TableHead>
                      <TableHead className="cell-secondary">SKU</TableHead>
                      <TableHead className="cell-secondary">Category</TableHead>
                      <TableHead className="num cell-secondary">Price</TableHead>
                      <TableHead className="num">Sold</TableHead>
                      <TableHead>Stock</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {sold.map((product) => (
                      <TableRow key={product.sku}>
                        <TableCell>{product.name}</TableCell>
                        <TableCell className="mono cell-secondary">{product.sku}</TableCell>
                        <TableCell className="cell-secondary">{product.category}</TableCell>
                        <TableCell className="num cell-secondary">{money(product.price)}</TableCell>
                        <TableCell className="num">{product.sold}</TableCell>
                        <TableCell><StockBadge product={product} /></TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </TableFrame>
            </DashboardPanel>
          </DashboardGrid>
        </section>
        <Disclosure summary="Method" open>
          <p>
            Counts come from the order system at midnight {settings.timezone} each day. An order
            counts as on time when it ships within {workingDayNames[settings.workingDays]}.
          </p>
        </Disclosure>
      </div>
    </>
  );
}
