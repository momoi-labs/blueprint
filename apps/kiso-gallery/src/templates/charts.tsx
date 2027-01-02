import { AlertCircle, Zap } from "lucide-react";
import {
  BarGauge,
  Chart,
  DashboardGrid,
  DashboardPanel,
  Diagram,
  DiagramColumn,
  DiagramEdge,
  DiagramEdgeKey,
  DiagramFact,
  DiagramGroup,
  DiagramNode,
  Meter,
  PageHeader,
  PageHeaderTitle,
  Sparkline,
} from "@momoi-labs/kiso-react";
import { usePaneLayout } from "../../../../kiso/blocks/react-prototype/src/use-pane-layout";
import { sales, salesSeries, shopDefaults, soldByCategory, stock, stockSeries, storefrontOrigin, useReportRange, whole, type Product, type ShopSettings } from "./shop-data";

export function ChartsLayout({ products, settings }: { products: Product[]; settings: ShopSettings }) {
  const origin = storefrontOrigin(settings.domain);
  const degraded = settings.degradedAlerts;
  const target = Number(settings.onTimeTarget);
  const paneLayout = usePaneLayout("kiso-charts-pane-layout");
  const { control, within, formatDay, select } = useReportRange();
  const shown = within(sales);
  return (
    <>
      <PageHeader actions={control}>
        <PageHeaderTitle>Charts</PageHeaderTitle>
      </PageHeader>
      <DashboardGrid aria-label="Sales and stock charts" {...paneLayout}>
        <DashboardPanel id="orders" title="Orders per day" size={8} min={4} expandable className="flush-chart">
          <Chart label="Orders per day" data={shown} series={salesSeries} min={0} syncId="reports"
            formatTime={formatDay} formatValue={whole} onRangeSelect={select} />
        </DashboardPanel>
        <DashboardPanel id="categories" title="Units sold by category" size={4} min={3}>
          <BarGauge label="Units sold by category" rows={soldByCategory(products)} max={120} />
        </DashboardPanel>
        <DashboardPanel id="stock" title="Stock by category" size={8} min={4} newRow expandable className="flush-chart">
          <Chart label="Units in stock by category" variant="stacked-area" data={within(stock)} series={stockSeries} min={0} syncId="reports"
            formatTime={formatDay} formatValue={whole} onRangeSelect={select} />
        </DashboardPanel>
        <DashboardPanel id="shipping" title="Shipping" size={4} min={3}>
          <div className="stack">
            <Meter label="Orders shipped on time" value={96} max={100}
              valueText={target === Number(shopDefaults.onTimeTarget) ? "96%" : `96% · ${96 >= target ? "above" : "below"} ${target}% target`} />
            <p className="t-label muted">Orders per day in the range</p>
            <Sparkline values={shown.map(sample => sample.values.orders)} height={48} min={0} tone="primary" fill
              label="Orders per day in the range" />
          </div>
        </DashboardPanel>
        <DashboardPanel id="systems" title="Shop systems" size={12} newRow>
          <Diagram direction="right" className="shop-systems"
            label={`Shop systems: the storefront repository builds an image that deploys to the web and orders services behind ${origin.host}, which use a database and ${degraded ? "a failed" : "a"} cache`}
            footer={<div className="systems-key">
              <DiagramEdgeKey series={1}>Build &amp; deploy</DiagramEdgeKey>
              {degraded && <span className="systems-notice"><AlertCircle className="icon icon-sm" aria-hidden="true" />1 degraded: shop-cache (redis:7)</span>}
            </div>}>
            <DiagramColumn>
              <DiagramNode id="route" kind="route" title={origin.host}>
                <DiagramFact label="Origin">{origin.protocol}</DiagramFact>
                <DiagramFact label="Target">shop-web</DiagramFact>
              </DiagramNode>
              <DiagramNode id="repo" kind="repository" title="tabiandsmoke/storefront">
                <DiagramFact label="Branch">main</DiagramFact>
                <DiagramFact label="Host">git.best-gear.ninja</DiagramFact>
              </DiagramNode>
            </DiagramColumn>
            <DiagramColumn>
              <DiagramNode id="image" kind="image" title="storefront:2026.09.18">
                <DiagramFact label="Built">18 Sep</DiagramFact>
                <DiagramFact label="Size">142 MB</DiagramFact>
              </DiagramNode>
            </DiagramColumn>
            <DiagramColumn>
              <DiagramGroup label="Runtime" title="production">
                <DiagramNode id="web" kind="service" title="shop-web" accent>
                  <DiagramFact label="Replicas">3</DiagramFact>
                  <DiagramFact label="Port">:8000</DiagramFact>
                </DiagramNode>
                <DiagramNode id="worker" kind="service" title="shop-orders">
                  <DiagramFact label="Replicas">1</DiagramFact>
                  <DiagramFact label="Role">worker</DiagramFact>
                </DiagramNode>
              </DiagramGroup>
            </DiagramColumn>
            <DiagramColumn>
              <DiagramGroup label="Data" title="stateful">
                <DiagramNode id="cache" icon={Zap} label="Cache" title="shop-cache" status={degraded ? "failed" : undefined} borderStyle={degraded ? "dash" : undefined}>
                  <DiagramFact label="Engine">redis:7</DiagramFact>
                </DiagramNode>
                <DiagramNode id="db" kind="database" title="shop-db">
                  <DiagramFact label="Engine">postgres:17</DiagramFact>
                  <DiagramFact label="Volume">shop-data</DiagramFact>
                </DiagramNode>
              </DiagramGroup>
            </DiagramColumn>
            <DiagramEdge from="repo" to="image" label="build" series={1} />
            <DiagramEdge from="route" to="web" label=":8000" />
            <DiagramEdge from="image" to="web" series={1} />
            <DiagramEdge from="image" to="worker" label="deploy" series={1} />
            <DiagramEdge from="web" to="cache" label="REDIS_URL" line="dotted" tone={degraded ? "danger" : undefined} />
            <DiagramEdge from={["web", "worker"]} to="db" label="DATABASE_URL" />
          </Diagram>
        </DashboardPanel>
      </DashboardGrid>
    </>
  );
}
