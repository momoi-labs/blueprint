import { mount, signal, View } from "nsh";
import {
  AccentSelector,
  Badge,
  ConsoleShell,
  createThemeController,
  createToastController,
  loadBundledKisoFonts,
  Separator,
  Toaster,
  type BreadcrumbItem,
  type NavItem,
} from "@momoi-labs/kiso-nsh";
import { ChartsScreen } from "./src/screens/charts";
import { DashboardScreen } from "./src/screens/dashboard";
import { LoginScreen } from "./src/screens/login";
import {
  ProductCreateScreen,
  ProductDetailScreen,
  ProductEditScreen,
  ProductsListScreen,
  type DetailTab,
  type ProductView,
} from "./src/screens/products";
import { MonthlyReportScreen, ReportsListScreen } from "./src/screens/reports";
import {
  INITIAL_PRODUCTS,
  REPORTS,
  SHOP_NAME,
  SHOP_SEAL_SVG,
  SHOP_SUBTITLE,
  stockState,
  type Product,
  type ShopRange,
} from "./src/shop-data";

type ShopSection = "dashboard" | "products" | "charts" | "reports" | "report" | "login";

const themeCtrl = createThemeController({ accent: "violet", neutral: "default" });

export function App() {
  const section = signal<ShopSection>("dashboard");
  const productView = signal<ProductView>("list");
  const detailTab = signal<DetailTab>("overview");
  const products = signal<Product[]>([...INITIAL_PRODUCTS]);
  const selectedSku = signal<string>(INITIAL_PRODUCTS[0].sku);
  const selectedReportId = signal<string>(REPORTS[0].id);
  const range = signal<ShopRange>("30d");
  const userEmail = signal("aki@best-gear.ninja");
  const toasts = createToastController();

  const currentProduct = () => products().find((p) => p.sku === selectedSku()) ?? products()[0];
  const currentReport = () => REPORTS.find((r) => r.id === selectedReportId()) ?? REPORTS[0];
  const needsRestock = () => products().some((p) => stockState(p) !== "In stock");

  const openProduct = (sku: string) => {
    selectedSku.set(sku);
    detailTab.set("overview");
    productView.set("detail");
    section.set("products");
  };

  const openProductsList = () => {
    productView.set("list");
    section.set("products");
  };

  const openReport = (id: string) => {
    selectedReportId.set(id);
    section.set("report");
  };

  const navItems = (): NavItem[] => [
    { id: "dashboard", label: "Overview", icon: "layout-dashboard", group: "Shop" },
    {
      id: "products",
      label: "Products",
      icon: "package",
      group: "Shop",
      dot: needsRestock() ? "warning" : undefined,
    },
    { id: "charts", label: "Charts", icon: "chart-line", group: "Insights" },
    { id: "reports", label: "Reports", icon: "file-text", group: "Insights" },
  ];

  const breadcrumbs = (): BreadcrumbItem[] => {
    const sec = section();
    const base: BreadcrumbItem = { label: "Back office", onPress: () => section.set("dashboard") };
    if (sec === "dashboard") return [base, { label: "Overview" }];
    if (sec === "charts") return [base, { label: "Charts" }];
    if (sec === "reports") return [base, { label: "Reports" }];
    if (sec === "report") {
      return [
        base,
        { label: "Reports", onPress: () => section.set("reports") },
        { label: currentReport().month },
      ];
    }
    const pv = productView();
    const prod = currentProduct();
    if (pv === "list") return [base, { label: "Products" }];
    if (pv === "create") return [base, { label: "Products", onPress: openProductsList }, { label: "New product" }];
    if (pv === "edit") {
      return [
        base,
        { label: "Products", onPress: openProductsList },
        { label: prod.name, onPress: () => openProduct(prod.sku) },
        { label: "Edit" },
      ];
    }
    return [base, { label: "Products", onPress: openProductsList }, { label: prod.name }];
  };

  const activeNavId = () => (section() === "report" ? "reports" : section());

  return (
    <View class="flex-1 bg-background">
      {() =>
        section() === "login" ? (
          <LoginScreen
            onSignedIn={(email) => {
              userEmail.set(email);
              section.set("dashboard");
              toasts.show({ title: "Signed in", description: `Welcome back, ${email}`, tone: "success" });
            }}
            onResetNotice={() =>
              toasts.show({ title: "Password reset", description: "Ask the shop owner for a reset link.", tone: "info" })
            }
          />
        ) : (
          <ConsoleShell
            accessibilityLabel={`${SHOP_NAME} back office`}
            brand={{ svg: SHOP_SEAL_SVG, name: SHOP_NAME, subtitle: SHOP_SUBTITLE, size: 26 }}
            navItems={navItems()}
            activeNavId={activeNavId()}
            onSelectNav={(id) => {
              if (id === "products") openProductsList();
              else section.set(id as ShopSection);
            }}
            breadcrumbs={breadcrumbs()}
            headerActions={<Badge tone="neutral">Shop open</Badge>}
            user={{ name: "Aki Morino", email: userEmail() }}
            themePreference={themeCtrl.preference()}
            onThemePreferenceChange={(pref) => themeCtrl.setPreference(pref)}
            onSignOut={() => section.set("login")}
            accountMenuExtra={
              <View class="gap-2">
                <Separator />
                <AccentSelector
                  value={themeCtrl.accent()}
                  accents={["pine", "violet", "cobalt", "teal", "terracotta", "gold"]}
                  onChange={(a) => themeCtrl.setAccent(a)}
                />
              </View>
            }
          >
            {() => {
              const sec = section();
              if (sec === "dashboard") {
                return (
                  <DashboardScreen
                    products={products()}
                    range={range()}
                    onRangeChange={(next) => range.set(next)}
                    onRefresh={() => toasts.show({ title: "Metrics refreshed", description: "Latest orders synced.", tone: "info" })}
                    onOpenProduct={openProduct}
                    onViewAllProducts={openProductsList}
                  />
                );
              }
              if (sec === "charts") {
                return (
                  <ChartsScreen
                    products={products()}
                    range={range()}
                    onRangeChange={(next) => range.set(next)}
                  />
                );
              }
              if (sec === "reports") {
                return <ReportsListScreen onOpenReport={openReport} />;
              }
              if (sec === "report") {
                return (
                  <MonthlyReportScreen
                    report={currentReport()}
                    products={products()}
                    onPrint={() =>
                      toasts.show({
                        title: "Report ready to print",
                        description: `${SHOP_NAME}, ${currentReport().month}`,
                        tone: "success",
                      })
                    }
                  />
                );
              }

              const pv = productView();
              if (pv === "create") {
                return (
                  <ProductCreateScreen
                    takenSkus={products().map((p) => p.sku)}
                    onCancel={openProductsList}
                    onCreate={(created) => {
                      products.set([created, ...products()]);
                      openProduct(created.sku);
                      toasts.show({ title: "Product created", description: `${created.name} (${created.sku})`, tone: "success" });
                    }}
                  />
                );
              }
              if (pv === "edit") {
                return (
                  <ProductEditScreen
                    product={currentProduct()}
                    onCancel={() => productView.set("detail")}
                    onSave={(sku, next) => {
                      products.set(products().map((p) => (p.sku === sku ? next : p)));
                      toasts.show({ title: "Product saved", description: `${next.name} updated.`, tone: "success" });
                    }}
                  />
                );
              }
              if (pv === "detail") {
                return (
                  <ProductDetailScreen
                    product={currentProduct()}
                    tab={detailTab()}
                    onTabChange={(t) => detailTab.set(t)}
                    onEdit={() => productView.set("edit")}
                  />
                );
              }
              return (
                <ProductsListScreen
                  products={products()}
                  onCreate={() => productView.set("create")}
                  onOpen={openProduct}
                />
              );
            }}
          </ConsoleShell>
        )
      }
      <Toaster controller={toasts} />
    </View>
  );
}

void loadBundledKisoFonts().finally(() => {
  mount(App);
});
