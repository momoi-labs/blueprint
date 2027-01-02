import { StrictMode, useEffect, useState } from "react";
import { AppShell, AppShellMain, Toasts } from "@momoi-labs/kiso-react";
import { flushSync } from "react-dom";
import { createRoot, type Root } from "react-dom/client";
import type { AppearanceSettings } from "./appearance-settings";
import { LayoutExamples } from "./layout-examples";
import "@momoi-labs/kiso-react/styles.css";
import "./app.css";

const ownShell = (route: string) => ["dashboard", "crud", "products", "charts", "reports", "report", "settings"].includes(route.split("/")[1] ?? "login");

function StandaloneView({ initialFrameLook }: { initialFrameLook: AppearanceSettings | null }) {
  const [frameLook, setFrameLook] = useState<AppearanceSettings | null>(initialFrameLook);
  const [route, setRoute] = useState(() => window.location.hash.slice(1));
  const [settings, setSettings] = useState<AppearanceSettings>(() => initialFrameLook ?? window.kisoAppearance.read());

  useEffect(() => {
    const navigate = () => setRoute(window.location.hash.slice(1));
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

  const onThemeChange = (theme: string) => {
    const next = { ...settings, theme } as AppearanceSettings;
    if (frameLook) {
      const applied = window.kisoAppearance.apply(next);
      setFrameLook(applied);
      setSettings(applied);
    } else {
      setSettings(window.kisoAppearance.save(next));
    }
  };
  const page = <div className="layout-standalone">
    <LayoutExamples route={route} accent={settings.accent} theme={settings.theme} onThemeChange={onThemeChange} />
  </div>;
  return !ownShell(route)
    ? <AppShell className="layout-standalone-shell" data-layout="topbar"><AppShellMain>{page}</AppShellMain></AppShell>
    : page;
}

export async function mountStandalone(root: Root = createRoot(document.getElementById("root")!), params: URLSearchParams = new URLSearchParams(window.location.search)) {
  let initialFrameLook: AppearanceSettings | null = null;
  if (params.has("look")) {
    const { applyFrameShare } = await import("./frame-share");
    initialFrameLook = applyFrameShare(params);
  }
  flushSync(() => {
    root.render(
      <StrictMode>
        <Toasts><StandaloneView initialFrameLook={initialFrameLook} /></Toasts>
      </StrictMode>,
    );
  });
}

if (typeof document !== "undefined" && new URLSearchParams(window.location.search).has("frame")) {
  void mountStandalone();
}
