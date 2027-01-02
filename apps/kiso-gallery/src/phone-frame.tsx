import { StrictMode, Suspense, lazy, useCallback, useEffect, useState } from "react";
import { AppShell, AppShellMain, Toasts } from "@momoi-labs/kiso-react";
import { flushSync } from "react-dom";
import { createRoot, type Root } from "react-dom/client";
import { legacyDefaults, type AppearanceSettings } from "./appearance-settings";
import { ShopApp, readShopPath, shopPages } from "./templates/shop";
import "@momoi-labs/kiso-react/styles.css";
import "./app.css";

const Storefront = lazy(() => import("./templates/storefront").then(m => ({ default: m.Storefront })));

const ownShell = (route: string) => ["dashboard", "crud", "charts", "reports", "report", "settings"].includes(route.split("/")[1] ?? "login");

function PhoneFrameView({ initialFrameLook }: { initialFrameLook: AppearanceSettings | null }) {
  const [frameLook, setFrameLook] = useState<AppearanceSettings | null>(initialFrameLook);
  const [route, setRoute] = useState(() => window.location.hash.slice(1));
  const [settings, setSettings] = useState<AppearanceSettings>(() => initialFrameLook ?? window.kisoAppearance.read());

  useEffect(() => {
    const navigate = () => {
      const next = window.location.hash.slice(1);
      setRoute(next);
      try {
        const outer = window.parent.location;
        if (window.parent !== window && next.startsWith("example/") && outer.hash.startsWith("#example/") && outer.hash !== `#${next}`) outer.hash = next;
      } catch {
        return;
      }
    };
    const appearance = (event: StorageEvent) => {
      if (!frameLook && (event.key === null || event.key === "kiso-gallery-appearance")) {
        setSettings(window.kisoAppearance.apply(window.kisoAppearance.read()));
      }
    };
    if (!frameLook) setSettings(window.kisoAppearance.apply(window.kisoAppearance.read()));
    window.addEventListener("hashchange", navigate);
    window.addEventListener("storage", appearance);
    return () => {
      window.removeEventListener("hashchange", navigate);
      window.removeEventListener("storage", appearance);
    };
  }, [frameLook]);

  const onThemeChange = useCallback((theme: string) => {
    setSettings(current => {
      const next = { ...current, theme } as AppearanceSettings;
      if (frameLook) {
        const applied = window.kisoAppearance.apply(next);
        setFrameLook(applied);
        return applied;
      }
      return window.kisoAppearance.save(next);
    });
  }, [frameLook]);

  const onNavigate = useCallback((next: string) => {
    const nextRoute = `example/${next}`;
    setRoute(nextRoute);
    window.location.replace(`#${nextRoute}`);
  }, []);

  const isLanding = route.split("/")[1] === "landing";
  const path = route.split("/").slice(1).join("/");
  const at = readShopPath(path);
  const label = shopPages.find(([value]) => value === at.page)![1];
  const example = isLanding
    ? <section aria-label="Landing page"><div className="layout-preview"><Suspense fallback={null}><Storefront /></Suspense></div></section>
    : <div data-page-width="full" className="layout-example-shell"><div className="layout-preview"><ShopApp path={path} onNavigate={onNavigate} theme={settings.theme} onThemeChange={onThemeChange} /></div></div>;

  return ownShell(route)
    ? <div className="layout-phone-document">{example}</div>
    : <AppShell className="layout-phone-document" data-layout="topbar"><AppShellMain>{example}</AppShellMain></AppShell>;
}

export async function mountPhoneFrame(root: Root = createRoot(document.getElementById("root")!), params: URLSearchParams = new URLSearchParams(window.location.search)) {
  let initialFrameLook: AppearanceSettings | null = null;
  const comparison = params.get("terminal-comparison");
  if (comparison === "light" || comparison === "dark") {
    initialFrameLook = window.kisoAppearance.apply({
      ...legacyDefaults,
      theme: comparison, accent: "stone", neutral: "snes",
      appShell: "default", appShellOuter: "auto", headerVariant: "default", brandStripe: "none",
      cornerStyle: "square", cornerMarks: "ticks", cornerSize: "small",
      outerBorderStyle: "solid", outerCornerStyle: "inherit",
      outerCornerMarks: "inherit", outerShadowStyle: "inherit",
      markScope: "panels", markClearance: "sheet", shadowScope: "first",
      backgroundStyle: "guides", backgroundStrength: "visible", backgroundPlacement: "inside",
      typeface: "inter", technicalText: "mono", progressStyle: "segmented",
      shadowStyle: "none", chartPalette: "mono", chartLine: "straight", chartFill: "none",
      chartLayout: "standard", chartLegend: "table",
    });
  }

  if (params.has("look")) {
    const { applyFrameShare } = await import("./frame-share");
    initialFrameLook = applyFrameShare(params);
  }
  flushSync(() => {
    root.render(
      <StrictMode>
        <Toasts><PhoneFrameView initialFrameLook={initialFrameLook} /></Toasts>
      </StrictMode>,
    );
  });
}

if (typeof document !== "undefined" && new URLSearchParams(window.location.search).has("phone-frame")) {
  void mountPhoneFrame();
}
