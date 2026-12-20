import { Scroll, Text, View, windowSize } from "nsh";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Chart,
  Disclosure,
  Link,
  Meter,
  PageHeader,
  StatGroup,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@momoi-labs/kiso-nsh";
import {
  money,
  REPORTS,
  SHOP_NAME,
  stockState,
  type MonthlyReport,
  type Product,
} from "../shop-data";

export function ReportsListScreen(props: { onOpenReport: (reportId: string) => void }) {
  const pad = () => (windowSize().width < 640 ? "p-4" : "p-6");
  return (
    <Scroll class="flex-1">
      <View class={`${pad()} gap-4 w-full`}>
        <PageHeader
          title="Reports"
          subtitle="One report for each closed month. Open a month to read or print it."
        />
        <Table
          accessibilityLabel="Monthly reports"
          minWidth={540}
          footer={`${REPORTS.length} reports`}
        >
          <TableHeader>
            <TableRow>
              <TableHead weight={1.6}>Month</TableHead>
              <TableHead numeric weight={0.8}>Orders</TableHead>
              <TableHead numeric weight={1}>Revenue</TableHead>
              <TableHead numeric weight={1.1}>Shipped on time</TableHead>
              <TableHead weight={1}>Prepared</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {REPORTS.map((report) => (
              <TableRow onPress={() => props.onOpenReport(report.id)}>
                <TableCell weight={1.6}>
                  <Link label={report.month} onPress={() => props.onOpenReport(report.id)} />
                </TableCell>
                <TableCell numeric weight={0.8}>{String(report.orders)}</TableCell>
                <TableCell numeric weight={1}>{report.revenue}</TableCell>
                <TableCell numeric weight={1.1}>{`${report.onTime}%`}</TableCell>
                <TableCell weight={1}>{report.prepared}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </View>
    </Scroll>
  );
}

function stockBadgeTone(state: string) {
  if (state === "In stock") return "success" as const;
  if (state === "Low stock") return "warning" as const;
  return "danger" as const;
}

export function MonthlyReportScreen(props: {
  report: MonthlyReport;
  products: readonly Product[];
  onPrint: () => void;
}) {
  const pad = () => (windowSize().width < 640 ? "p-4" : "p-6");
  const daily = () =>
    Array.from({ length: props.report.days }, (_, index) => {
      const ts = props.report.start + index * 86_400_000;
      return {
        label: new Date(ts).toISOString().slice(5, 10),
        orders: Math.round(props.report.orders / props.report.days + Math.sin(index / 2) * 3),
        returns: Math.round(1 + Math.cos(index / 3)),
      };
    });

  const sold = () => [...props.products].sort((a, b) => b.sold - a.sold);

  return (
    <Scroll class="flex-1">
      <View class={`${pad()} gap-5 max-w-[960px] w-full`}>
        <View class="gap-1">
          <Text class="text-xs font-mono font-semibold text-primary">SHOP REPORT</Text>
          <PageHeader
            title={`${SHOP_NAME}, ${props.report.month}`}
            subtitle={`Back office · ${props.report.period} · prepared on ${props.report.prepared}`}
            actions={<Button label="Print report" icon="printer" size="sm" onPress={props.onPrint} />}
          />
        </View>

        <Text class="text-sm text-foreground">
          {`The shop took ${props.report.orders} orders for ${props.report.revenue} in revenue. ${
            props.report.onTime >= 95
              ? "Shipping stayed above the 95% target for the whole month."
              : "Shipping fell below the 95% target this month."
          }`}
        </Text>

        <View class="gap-2">
          <Text class="text-base font-semibold text-foreground">Summary</Text>
          <StatGroup
            items={[
              { label: "Revenue", value: props.report.revenue, context: "After refunds, before tax" },
              { label: "Orders", value: String(props.report.orders), context: "Paid orders in the month" },
              { label: "Average order", value: props.report.average, context: "Revenue for each order" },
              { label: "Shipped on time", value: `${props.report.onTime}%`, context: "The target is 95%" },
            ]}
          />
        </View>

        <Disclosure title="Sales" defaultOpen>
          <View class="gap-4 pt-2">
            <Card>
              <CardHeader>
                <CardTitle>Orders per day</CardTitle>
              </CardHeader>
              <CardContent class="gap-2">
                <Text class="text-xs text-muted-foreground">Orders paid and returned each day of the month.</Text>
                <Chart
                  framed={false}
                  kind="line"
                  height={170}
                  labels={daily().map((d) => d.label)}
                  series={[
                    { id: "orders", label: "Orders", data: daily().map((d) => d.orders), colorIndex: 1 },
                    { id: "returns", label: "Returns", data: daily().map((d) => d.returns), colorIndex: 2 },
                  ]}
                />
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle>Shipping</CardTitle>
              </CardHeader>
              <CardContent>
                <Meter label="Orders shipped on time" value={props.report.onTime} max={100} tone="primary" showValue />
              </CardContent>
            </Card>
          </View>
        </Disclosure>

        <View class="gap-2">
          <Text class="text-base font-semibold text-foreground">Products by units sold</Text>
          <Table accessibilityLabel="Products by units sold" minWidth={600}>
            <TableHeader>
              <TableRow>
                <TableHead weight={2}>Product</TableHead>
                <TableHead weight={1}>SKU</TableHead>
                <TableHead weight={1}>Category</TableHead>
                <TableHead numeric weight={0.8}>Price</TableHead>
                <TableHead numeric weight={0.7}>Sold</TableHead>
                <TableHead minWidth={112}>Stock</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {sold().map((product) => {
                const state = stockState(product);
                return (
                  <TableRow>
                    <TableCell weight={2}>{product.name}</TableCell>
                    <TableCell mono weight={1}>{product.sku}</TableCell>
                    <TableCell weight={1}>{product.category}</TableCell>
                    <TableCell numeric weight={0.8}>{money(product.price)}</TableCell>
                    <TableCell numeric weight={0.7}>{String(product.sold)}</TableCell>
                    <TableCell minWidth={112}>
                      <Badge tone={stockBadgeTone(state)}>{state}</Badge>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </View>

        <Disclosure title="Method">
          <Text class="text-sm text-muted-foreground pt-1">
            Counts come from the order system at midnight UTC each day. An order counts as on time when it ships within two working days.
          </Text>
        </Disclosure>
      </View>
    </Scroll>
  );
}
