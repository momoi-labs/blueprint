import { useEffect, useState } from "react";
import { AccentSelector, type Accent } from "@momoi-labs/kiso-react";

const options: Accent[] = ["violet", "teal", "cobalt", "gold"];

export function AccentPreference() {
  const [accent, setAccent] = useState<Accent>("violet");

  useEffect(() => {
    document.documentElement.dataset.accent = accent;
  }, [accent]);

  return (
    <AccentSelector accent={accent} options={options} onChange={setAccent} />
  );
}
