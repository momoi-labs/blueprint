import { CodeBlock, Toasts } from "@momoi-labs/kiso-react";

const command = "npx pg-probe collect --output report.json";

const changes = ` services:
   web:
-    image: storefront:2.4.0
+    image: storefront:2.4.1`;

export function DeployInstructions() {
  return (
    <Toasts>
      <div className="stack">
        <CodeBlock
          terminal
          title="Collect a report"
          copy="command"
          code={command}
        />
        <CodeBlock diff title="compose.yaml" code={changes} />
      </div>
    </Toasts>
  );
}
