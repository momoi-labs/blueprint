import { Scroll, Text, View, windowSize } from "nsh";
import {
  BarGauge,
  Chart,
  DashboardGrid,
  Diagram,
  Meter,
  PageHeader,
  Select,
  Sparkline,
} from "@momoi-labs/kiso-nsh";
import { sliceRange, soldByCategory, type Product, type ShopRange } from "../shop-data";

export interface ChartsScreenProps {
  products: readonly Product[];
  range: ShopRange;
  onRangeChange: (next: ShopRange) => void;
}

const RANGE_OPTIONS = [
  { value: "7d", label: "Last 7 days" },
  { value: "30d", label: "Last 30 days" },
  { value: "90d", label: "Last 90 days" },
] as const;

/** Tabi & Smoke Charts & Shop Systems screen (matching `apps/kiso-gallery/src/templates/charts.tsx`). */
export function ChartsScreen(props: ChartsScreenProps) {
  const samples = () => sliceRange(props.range);
  const categories = () => soldByCategory(props.products);
  const pad = () => (windowSize().width < 640 ? "p-4" : "p-6");

  return (
    <Scroll class="flex-1">
      <View class={`${pad()} gap-5 w-full`}>
        <PageHeader
          title="Charts"
          subtitle="Sales and stock in the range, and the systems behind the shop."
          actions={
            <Select
              accessibilityLabel="Chart range"
              value={props.range}
              onChange={(v) => {
                if (v === "7d" || v === "30d" || v === "90d") props.onRangeChange(v);
              }}
              options={RANGE_OPTIONS}
              class="w-[152px]"
            />
          }
        />

        <DashboardGrid
          panes={[
            {
              id: "orders",
              title: "Orders per day",
              span: 8,
              expandable: true,
              render: () => (
                <Chart
                  framed={false}
                  kind="line"
                  height={190}
                  labels={samples().map((s) => s.label)}
                  series={[
                    { id: "orders", label: "Orders", data: samples().map((s) => s.orders), colorIndex: 1 },
                    { id: "returns", label: "Returns", data: samples().map((s) => s.returns), colorIndex: 2 },
                  ]}
                />
              ),
            },
            {
              id: "categories",
              title: "Units sold by category",
              span: 4,
              render: () => <BarGauge items={categories()} max={120} />,
            },
            {
              id: "stock",
              title: "Stock by category",
              span: 8,
              newRow: true,
              expandable: true,
              render: () => (
                <Chart
                  framed={false}
                  kind="area"
                  height={190}
                  labels={samples().map((s) => s.label)}
                  series={[
                    { id: "throwing", label: "Throwing", data: samples().map((s) => s.throwing), colorIndex: 1 },
                    { id: "footwear", label: "Footwear", data: samples().map((s) => s.footwear), colorIndex: 2 },
                    { id: "vanishing", label: "Vanishing", data: samples().map((s) => s.vanishing), colorIndex: 3 },
                  ]}
                />
              ),
            },
            {
              id: "shipping",
              title: "Shipping",
              span: 4,
              render: () => (
                <View class="gap-4">
                  <Meter label="Orders shipped on time" value={96} max={100} tone="primary" showValue />
                  <View class="gap-1.5">
                    <Text class="text-xs font-medium text-muted-foreground">Orders per day in the range</Text>
                    <Sparkline
                      accessibilityLabel="Orders per day in the range"
                      data={samples().map((s) => s.orders)}
                      width="100%"
                      height={48}
                      colorIndex={1}
                    />
                  </View>
                </View>
              ),
            },
            {
              id: "systems",
              title: "Shop systems",
              span: 12,
              newRow: true,
              render: () => (
                <Scroll horizontal class="w-full" contentClass="min-w-full">
                  <Diagram
                    accessibilityLabel="Shop systems architecture"
                    nodes={[
                      { id: "route", label: "best-gear.ninja", subtitle: "https://best-gear.ninja", column: 0 },
                      { id: "repo", label: "tabiandsmoke/storefront", subtitle: "branch: main", column: 0 },
                      { id: "image", label: "storefront:2026.09.18", subtitle: "built 18 Sep, 142 MB", column: 1 },
                      { id: "web", label: "shop-web", subtitle: "3 replicas · port 8000", column: 2, tone: "accent" },
                      { id: "worker", label: "shop-orders", subtitle: "1 replica", column: 2 },
                      { id: "db", label: "shop-db", subtitle: "postgres:17 · shop-data", column: 3, tone: "success" },
                      { id: "cache", label: "shop-cache", subtitle: "redis:7 · failed", column: 3, tone: "danger" },
                    ]}
                    edges={[
                      { from: "repo", to: "image", label: "build" },
                      { from: "route", to: "web", label: ":8000" },
                      { from: "image", to: "web", label: "deploy" },
                      { from: "image", to: "worker", label: "deploy" },
                      { from: "web", to: "db", label: "DATABASE_URL" },
                      { from: "web", to: "cache", label: "REDIS_URL (failed)" },
                    ]}
                  />
                </Scroll>
              ),
            },
          ]}
        />
      </View>
    </Scroll>
  );
}
