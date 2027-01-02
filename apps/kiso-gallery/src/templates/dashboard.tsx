import { useState } from "react";
import { RefreshCw } from "lucide-react";
import {
  BarGauge,
  Button,
  Card,
  Chart,
  DashboardGrid,
  DashboardPanel,
  Link,
  Meter,
  PageHeader,
  PageHeaderTitle,
  Stat,
  StatDelta,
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
import { usePaneLayout } from "../../../../kiso/blocks/react-prototype/src/use-pane-layout";
import { crudPath } from "./crud";
import { StockBadge, modified, type ShopSettings, sales, salesSeries, shopHref, soldByCategory, stockState, useReportRange, whole, type Product } from "./shop-data";

/* The overview follows the dashboard pattern: the range in the page header,
   a cluster of metrics, panels the reader can move and resize, and a short
   "needs attention" table that links into the products list. */
export function DashboardLayout({ products, settings, go, open }: { products: Product[]; settings: ShopSettings; go: (path: string) => void; open: (sku: string) => void }) {
  const target = Number(settings.onTimeTarget);
  const onTarget = 96 >= target;
  const paneLayout = usePaneLayout("kiso-overview-pane-layout");
  const range = useReportRange();
  const attention = products.filter(product => stockState(product) !== "In stock");
  const [announcement, setAnnouncement] = useState("");
  const refresh = () => {
    range.refresh();
    setAnnouncement(current => current === "Overview refreshed." ? "Overview refreshed again." : "Overview refreshed.");
  };
  return (
    <>
      <PageHeader actions={<div className="btn-group">
        {range.control}
        <Button onClick={refresh}><RefreshCw className="icon icon-sm" aria-hidden="true" /> Refresh</Button>
      </div>}>
        <PageHeaderTitle>Overview</PageHeaderTitle>
      </PageHeader>
      <Card className="layout-stats">
        {[
          ["Revenue", "$18,420", "+12.4%", "$2,030 more than August"],
          ["Orders", "312", "+9.1%", "26 more than August"],
          ["Average order", "$59.04", "+3.0%", "$1.73 more than August"],
          ["Shipped on time", "96%", "+2%", `${onTarget ? "Above" : "Below"} the ${target}% target`],
        ].map(([label, value, delta, detail]) => (
          <Stat key={label}>
            <StatHeader>
              <StatLabel>{label}</StatLabel>
              <StatDelta variant={label === "Shipped on time" && !onTarget ? "warning" : "success"}>{delta}</StatDelta>
            </StatHeader>
            <StatValue>{value}</StatValue>
            <StatFoot>{detail}</StatFoot>
          </Stat>
        ))}
      </Card>
      <DashboardGrid aria-label="Shop activity" {...paneLayout}>
        <DashboardPanel id="activity" title="Orders per day" size={8} min={4} expandable className="flush-chart">
          <Chart label="Orders per day" data={range.within(sales)} series={salesSeries} min={0} summary={["avg", "current"]}
            formatTime={range.formatDay} formatValue={whole} onRangeSelect={range.select} />
        </DashboardPanel>
        <DashboardPanel id="delivery" title="Shipping" size={4} min={3}>
          <div className="stack">
            <Meter label="Orders shipped on time" value={96} max={100} valueText="96%" />
            <p className="t-label muted">Units sold by category</p>
            <BarGauge label="Units sold by category" rows={soldByCategory(products)} max={120} />
          </div>
        </DashboardPanel>
        <DashboardPanel id="attention" title="Needs attention" size={12} newRow frame="none"
          actions={<Link className="t-label" href={shopHref(crudPath("list"))} onClick={event => { event.preventDefault(); go(crudPath("list")); }}>View all products</Link>}>
          <TableFrame>
            <Table aria-label="Products that need attention">
              <TableHeader><TableRow><TableHead>Product</TableHead><TableHead className="cell-secondary">SKU</TableHead><TableHead className="num cell-secondary">Reorder at</TableHead><TableHead className="num">In stock</TableHead><TableHead>Status</TableHead></TableRow></TableHeader>
              <TableBody>
                {attention.map(product => (
                  <TableRow key={product.sku}>
                    <TableCell>
                      <Link href={`${shopHref(crudPath("detail"))}?sku=${product.sku}`} onClick={event => { if (modified(event)) return; event.preventDefault(); open(product.sku); }}>{product.name}</Link>
                    </TableCell>
                    <TableCell className="mono cell-secondary">{product.sku}</TableCell>
                    <TableCell className="num cell-secondary">{product.reorder}</TableCell>
                    <TableCell className="num">{product.stock}</TableCell>
                    <TableCell><StockBadge product={product} /></TableCell>
                  </TableRow>
                ))}
                {attention.length === 0 && <TableRow><TableCell colSpan={5} className="muted">Every product is above its reorder point.</TableCell></TableRow>}
              </TableBody>
            </Table>
            <div className="table-footer"><span>{attention.length} of {products.length} products need attention</span></div>
          </TableFrame>
        </DashboardPanel>
      </DashboardGrid>
      <p className="sr-only" role="status">{announcement}</p>
    </>
  );
}
