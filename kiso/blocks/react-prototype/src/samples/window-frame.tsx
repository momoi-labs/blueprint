import { WindowFrame } from "@momoi-labs/kiso-react";

export function CollectSession() {
  return (
    <WindowFrame
      variant="terminal"
      title="ssh db-prod-01"
      caption="Nothing leaves the server until you copy the file."
    >
      <pre>
        {"$ pg-probe collect --output report.json\nSaved report.json (1.2 MB)"}
      </pre>
    </WindowFrame>
  );
}
