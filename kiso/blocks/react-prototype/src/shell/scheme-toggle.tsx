import { useSyncExternalStore } from "react";
import { Moon, Sun } from "lucide-react";
import { Button } from "@momoi-labs/kiso-react";

const systemDark = () => matchMedia("(prefers-color-scheme: dark)");

function subscribe(listener: () => void) {
  const media = systemDark();
  media.addEventListener("change", listener);
  return () => media.removeEventListener("change", listener);
}

export function SchemeToggle({ theme, onThemeChange }: { theme: string; onThemeChange: (theme: string) => void }) {
  const system = useSyncExternalStore(subscribe, () => systemDark().matches);
  const dark = theme === "system" ? system : theme === "dark";
  const Icon = dark ? Sun : Moon;
  return (
    <Button className="btn-icon catalog-scheme" size="sm" variant="ghost" aria-label="Dark mode" aria-pressed={dark}
      title={dark ? "Switch to light" : "Switch to dark"} onClick={() => onThemeChange(dark ? "light" : "dark")}>
      <Icon className="icon" aria-hidden="true" />
    </Button>
  );
}
