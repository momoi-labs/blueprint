import { Scroll, Text, View } from "nsh";
import {
  BarGauge,
  Chart,
  DashboardGrid,
  Link,
  Meter,
  PageHeader,
  pagePaddingClass,
  StatGroup,
  StatusBadge,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  TimeRangeControl,
  type ChartRangeSelection,
  type LiveTimeRange,
} from "@momoi-labs/kiso-nsh";
import {
  filterActivity,
  formatActivityDay,
  productTone,
  SHOP_DAY_MS,
  SHOP_NOW,
  SHOP_RETENTION_MS,
  soldByCategory,
  stockState,
  type Product,
} from "../shop-data";

export interface DashboardScreenProps {
  products: readonly Product[];
  rangeValue: LiveTimeRange;
  resumeDuration: number;
  timeZone: string;
  onRangeValueChange: (next: LiveTimeRange) => void;
  onTimeZoneChange: (tz: string) => void;
  onRefresh: () => void;
  onOpenProduct: (sku: string) => void;
  onViewAllProducts: () => void;
}

const RANGE_PRESETS = [
  { label: "Last 7 days", duration: 7 * SHOP_DAY_MS },
  { label: "Last 30 days", duration: 30 * SHOP_DAY_MS },
  { label: "Last 90 days", duration: 90 * SHOP_DAY_MS },
] as const;

const KPI_CARDS = [
  { label: "Revenue", value: "$18,420", delta: "+12.4%", tone: "success" as const, context: "$2,030 more than August" },
  { label: "Orders", value: "312", delta: "+9.1%", tone: "success" as const, context: "26 more than August" },
  { label: "Average order", value: "$59.04", delta: "+3.0%", tone: "success" as const, context: "$1.73 more than August" },
  { label: "Shipped on time", value: "96%", delta: "+2%", tone: "success" as const, context: "Above the 95% target" },
] as const;

export function DashboardScreen(props: DashboardScreenProps) {
  const samples = () => {
    const val = props.rangeValue;
    const bounds = val.kind === "relative" ? { from: SHOP_NOW - val.duration, to: SHOP_NOW } : val;
    return filterActivity(bounds.from, bounds.to);
  };
  const attention = () => props.products.filter((p) => stockState(p) !== "In stock");
  const categories = () => soldByCategory(props.products);

  const handleRangeSelect = (sel: ChartRangeSelection) => {
    const list = samples();
    const fromSample = list[sel.fromIndex];
    const toSample = list[sel.toIndex];
    if (!fromSample || !toSample || fromSample.timestamp >= toSample.timestamp) return;
    props.onRangeValueChange({ kind: "absolute", from: fromSample.timestamp, to: toSample.timestamp });
  };

  return (
    <Scroll class="flex-1">
      <View class={`${pagePaddingClass()} gap-5 w-full`}>
        <PageHeader
          title="Overview"
          subtitle="Sales and orders this month, and the products to restock."
          actions={
            <TimeRangeControl
              mode="live"
              value={props.rangeValue}
              now={SHOP_NOW}
              maxDuration={SHOP_RETENTION_MS}
              resumeDuration={props.resumeDuration}
              presets={RANGE_PRESETS}
              timeZone={props.timeZone}
              onTimeZoneChange={props.onTimeZoneChange}
              onValueChange={props.onRangeValueChange}
              onRefresh={props.onRefresh}
            />
          }
        />

        <StatGroup items={KPI_CARDS} />

        <DashboardGrid
          storageKey="kiso-overview-pane-layout"
          panes={[
            {
              id: "activity",
              title: "Orders per day",
              span: 8,
              min: 4,
              expandable: true,
              render: () => (
                <Chart
                  framed={false}
                  label="Orders per day"
                  kind="line"
                  height={190}
                  summary={["avg", "current"]}
                  labels={samples().map((s) => formatActivityDay(s.timestamp, props.timeZone))}
                  onRangeSelect={handleRangeSelect}
                  series={[
                    { id: "orders", label: "Orders", data: samples().map((s) => s.orders), colorIndex: 1 },
                    { id: "returns", label: "Returns", data: samples().map((s) => s.returns), colorIndex: 2 },
                  ]}
                />
              ),
            },
            {
              id: "delivery",
              title: "Shipping",
              span: 4,
              min: 3,
              render: () => (
                <View class="gap-4">
                  <Meter label="Orders shipped on time" value={96} max={100} showValue />
                  <BarGauge items={categories()} max={120} />
                </View>
              ),
            },
            {
              id: "attention",
              title: "Needs attention",
              span: 12,
              newRow: true,
              frame: "none",
              actions: <Link label="View all products" onPress={props.onViewAllProducts} />,
              render: () => (
                <Table
                  accessibilityLabel="Products that need attention"
                  footer={`${attention().length} of ${props.products.length} products need attention`}
                >
                  <TableHeader>
                    <TableRow>
                      <TableHead weight={2}>Product</TableHead>
                      <TableHead secondary>SKU</TableHead>
                      <TableHead numeric secondary>Reorder at</TableHead>
                      <TableHead numeric weight={0.8}>In stock</TableHead>
                      <TableHead minWidth={112}>Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {() =>
                      attention().length === 0 ? (
                        <TableRow>
                          <TableCell>Every product is above its reorder point.</TableCell>
                        </TableRow>
                      ) : (
                        attention().map((product) => (
                          <TableRow onPress={() => props.onOpenProduct(product.sku)}>
                            <TableCell weight={2}>
                              <Link label={product.name} onPress={() => props.onOpenProduct(product.sku)} />
                            </TableCell>
                            <TableCell mono secondary>{product.sku}</TableCell>
                            <TableCell numeric secondary>{String(product.reorder)}</TableCell>
                            <TableCell numeric weight={0.8}>{String(product.stock)}</TableCell>
                            <TableCell minWidth={112}>
                              <StatusBadge tone={productTone(product)}>{stockState(product)}</StatusBadge>
                            </TableCell>
                          </TableRow>
                        ))
                      )
                    }
                  </TableBody>
                </Table>
              ),
            },
          ]}
        />
      </View>
    </Scroll>
  );
}
