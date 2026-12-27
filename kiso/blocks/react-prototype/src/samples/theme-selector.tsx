import { useEffect, useState } from "react";
import { ThemeSelector } from "@momoi-labs/kiso-react";

export function ThemePreference() {
  const [theme, setTheme] = useState("system");

  useEffect(() => {
    if (theme === "system") {
      delete document.documentElement.dataset.theme;
    } else {
      document.documentElement.dataset.theme = theme;
    }
  }, [theme]);

  return <ThemeSelector theme={theme} onChange={setTheme} variant="cards" />;
}
