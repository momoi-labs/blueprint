import { Scroll, Text, View, windowSize } from "nsh";
import {
  BarGauge,
  Button,
  Chart,
  DashboardGrid,
  Link,
  Meter,
  PageHeader,
  Select,
  StatGroup,
  StatusBadge,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@momoi-labs/kiso-nsh";
import {
  productTone,
  sliceRange,
  soldByCategory,
  stockState,
  type Product,
  type ShopRange,
} from "../shop-data";

export interface DashboardScreenProps {
  products: readonly Product[];
  range: ShopRange;
  onRangeChange: (next: ShopRange) => void;
  onRefresh: () => void;
  onOpenProduct: (sku: string) => void;
  onViewAllProducts: () => void;
}

const RANGE_OPTIONS = [
  { value: "7d", label: "Last 7 days" },
  { value: "30d", label: "Last 30 days" },
  { value: "90d", label: "Last 90 days" },
] as const;

const KPI_CARDS = [
  { label: "Revenue", value: "$18,420", delta: "+12.4%", tone: "success" as const, context: "$2,030 more than August" },
  { label: "Orders", value: "312", delta: "+9.1%", tone: "success" as const, context: "26 more than August" },
  { label: "Average order", value: "$59.04", delta: "+3.0%", tone: "success" as const, context: "$1.73 more than August" },
  { label: "Shipped on time", value: "96%", delta: "+2%", tone: "success" as const, context: "Above the 95% target" },
] as const;

/** Tabi & Smoke Overview dashboard (matching `apps/kiso-gallery/src/templates/dashboard.tsx`). */
export function DashboardScreen(props: DashboardScreenProps) {
  const samples = () => sliceRange(props.range);
  const attention = () => props.products.filter((p) => stockState(p) !== "In stock");
  const categories = () => soldByCategory(props.products);
  const pad = () => (windowSize().width < 640 ? "p-4" : "p-6");

  return (
    <Scroll class="flex-1">
      <View class={`${pad()} gap-5 w-full`}>
        <PageHeader
          title="Overview"
          subtitle="Sales and orders this month, and the products to restock."
          actions={
            <View class="flex-row flex-wrap items-center gap-2">
              <Select
                accessibilityLabel="Date range"
                value={props.range}
                onChange={(v) => {
                  if (v === "7d" || v === "30d" || v === "90d") props.onRangeChange(v);
                }}
                options={RANGE_OPTIONS}
                class="w-[152px]"
              />
              <Button label="Refresh" icon="refresh-cw" size="sm" onPress={props.onRefresh} />
            </View>
          }
        />

        <StatGroup items={KPI_CARDS} />

        <DashboardGrid
          panes={[
            {
              id: "activity",
              title: "Orders per day",
              span: 8,
              expandable: true,
              render: () => (
                <Chart
                  framed={false}
                  kind="line"
                  height={190}
                  summary={["avg", "current"]}
                  labels={samples().map((s) => s.label)}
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
              render: () => (
                <View class="gap-4">
                  <Meter label="Orders shipped on time" value={96} max={100} tone="primary" showValue />
                  <View class="gap-1.5">
                    <Text class="text-xs font-medium text-muted-foreground">Units sold by category</Text>
                    <BarGauge items={categories()} max={120} />
                  </View>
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
