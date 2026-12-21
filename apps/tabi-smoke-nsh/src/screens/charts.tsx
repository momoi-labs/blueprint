import { Scroll, Text, View } from "nsh";
import {
  BarGauge,
  Chart,
  DashboardGrid,
  Diagram,
  Meter,
  PageHeader,
  pagePaddingClass,
  Sparkline,
  TimeRangeControl,
  type ChartRangeSelection,
  type LiveTimeRange,
} from "@momoi-labs/kiso-nsh";
import {
  filterActivity,
  formatActivityDay,
  SHOP_DAY_MS,
  SHOP_NOW,
  SHOP_RETENTION_MS,
  soldByCategory,
  type Product,
} from "../shop-data";

export interface ChartsScreenProps {
  products: readonly Product[];
  rangeValue: LiveTimeRange;
  resumeDuration: number;
  timeZone: string;
  onRangeValueChange: (next: LiveTimeRange) => void;
  onTimeZoneChange: (tz: string) => void;
}

const RANGE_PRESETS = [
  { label: "Last 7 days", duration: 7 * SHOP_DAY_MS },
  { label: "Last 30 days", duration: 30 * SHOP_DAY_MS },
  { label: "Last 90 days", duration: 90 * SHOP_DAY_MS },
] as const;

export function ChartsScreen(props: ChartsScreenProps) {
  const samples = () => {
    const val = props.rangeValue;
    const bounds = val.kind === "relative" ? { from: SHOP_NOW - val.duration, to: SHOP_NOW } : val;
    return filterActivity(bounds.from, bounds.to);
  };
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
          title="Charts"
          subtitle="Sales and stock in the range, and the systems behind the shop."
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
            />
          }
        />

        <DashboardGrid
          storageKey="kiso-charts-pane-layout"
          panes={[
            {
              id: "orders",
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
                  syncId="reports"
                  onRangeSelect={handleRangeSelect}
                  labels={samples().map((s) => formatActivityDay(s.timestamp, props.timeZone))}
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
              min: 3,
              render: () => <BarGauge items={categories()} max={120} />,
            },
            {
              id: "stock",
              title: "Stock by category",
              span: 8,
              min: 4,
              newRow: true,
              expandable: true,
              render: () => (
                <Chart
                  framed={false}
                  label="Units in stock by category"
                  kind="stacked-area"
                  height={190}
                  syncId="reports"
                  onRangeSelect={handleRangeSelect}
                  labels={samples().map((s) => formatActivityDay(s.timestamp, props.timeZone))}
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
              min: 3,
              render: () => (
                <View class="gap-4">
                  <Meter label="Orders shipped on time" value={96} max={100} showValue />
                  <View class="gap-1.5">
                    <Text class="text-xs font-medium text-muted-foreground">Orders per day in the range</Text>
                    <Sparkline
                      accessibilityLabel="Orders per day in the range"
                      data={samples().map((s) => s.orders)}
                      width="100%"
                      height={54}
                      fill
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
                <Diagram
                  direction="down"
                  background="dots"
                  accessibilityLabel="Shop systems: the storefront repository builds an image that runs as the web and orders services behind best-gear.ninja, with a database and a failed cache"
                  nodes={[
                    {
                      id: "route",
                      kind: "route",
                      label: "best-gear.ninja",
                      subtitle: "https://best-gear.ninja",
                      column: 0,
                    },
                    {
                      id: "repo",
                      kind: "repository",
                      label: "tabiandsmoke/storefront",
                      subtitle: "git.best-gear.ninja/storefront\nbranch: main",
                      column: 0,
                    },
                    {
                      id: "image",
                      kind: "image",
                      label: "storefront:2026.09.18",
                      subtitle: "built 18 Sep, 142 MB",
                      column: 1,
                    },
                    {
                      id: "web",
                      kind: "service",
                      accent: true,
                      label: "shop-web",
                      subtitle: "3 replicas\nport: 8000",
                      column: 2,
                    },
                    {
                      id: "worker",
                      kind: "service",
                      label: "shop-orders",
                      subtitle: "1 replica",
                      column: 2,
                    },
                    {
                      id: "db",
                      kind: "database",
                      label: "shop-db",
                      subtitle: "postgres:17\nvolume: shop-data",
                      column: 3,
                    },
                    {
                      id: "cache",
                      icon: "zap",
                      kindLabel: "Cache",
                      status: "failed",
                      label: "shop-cache",
                      subtitle: "redis:7",
                      column: 3,
                    },
                  ]}
                  edges={[
                    { from: "repo", to: "image", label: "build" },
                    { from: "route", to: "web", label: ":8000" },
                    { from: "image", to: "web", label: "deploy" },
                    { from: "image", to: "worker", label: "deploy" },
                    { from: ["web", "worker"], to: "db", label: "DATABASE_URL" },
                    { from: "web", to: "cache", label: "REDIS_URL", line: "dotted", tone: "danger" },
                  ]}
                />
              ),
            },
          ]}
        />
      </View>
    </Scroll>
  );
}
