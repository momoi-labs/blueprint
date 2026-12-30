// Kiso component gallery: a throwaway preview of @momoi-labs/kiso-react.
import { StrictMode, useEffect, useMemo, useState } from "react";
import { createRoot } from "react-dom/client";
import { DemoOptionsContext, type DemoOptions } from "./demo-settings";
import { ComponentGallery } from "./gallery";
import { AccentSelector, Toasts, type Accent } from "@momoi-labs/kiso-react";
import "@momoi-labs/kiso-react/styles.css";
import "./gallery.css";
import "./shell/shell.css";

function App() {
  const [route, setRoute] = useState(
    () => window.location.hash.slice(1) || "components",
  );
  const [theme, setTheme] = useState("system");
  const [accent, setAccent] = useState<Accent>("violet");
  const [options, setOptions] = useState<DemoOptions>({});
  const demoOptions = useMemo(() => ({
    options,
    setOptions: (scope: string, patch: Record<string, string | undefined>) => setOptions((current) => ({
      ...current,
      [scope]: Object.fromEntries(Object.entries({ ...current[scope], ...patch }).filter(([, value]) => value !== undefined)) as Record<string, string>,
    })),
  }), [options]);

  useEffect(() => {
    const navigate = () =>
      setRoute(window.location.hash.slice(1) || "components");
    window.addEventListener("hashchange", navigate);
    return () => window.removeEventListener("hashchange", navigate);
  }, []);

  useEffect(() => {
    if (theme === "system") delete document.documentElement.dataset.theme;
    else document.documentElement.dataset.theme = theme;
  }, [theme]);

  useEffect(() => {
    document.documentElement.dataset.accent = accent;
  }, [accent]);

  return (
    <DemoOptionsContext.Provider value={demoOptions}>
      <ComponentGallery
        route={route}
        theme={theme}
        onThemeChange={setTheme}
        accent={accent}
        onAccentChange={setAccent}
        tools={<AccentSelector accent={accent} onChange={setAccent} preview={false} />}
      />
    </DemoOptionsContext.Provider>
  );
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <Toasts><App /></Toasts>
  </StrictMode>,
);
