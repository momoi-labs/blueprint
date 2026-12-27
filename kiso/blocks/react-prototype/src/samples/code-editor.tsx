import { useState } from "react";
import { CodeEditor, FormField } from "@momoi-labs/kiso-react";

const initial = `#!/bin/sh
set -eu
npm run migrate
npm start`;

export function StartupScript() {
  const [script, setScript] = useState(initial);
  const missingShebang = !script.startsWith("#!");

  return (
    <FormField
      label="Startup script"
      hint="Runs each time the container starts."
      error={missingShebang ? "Start the script with #!/bin/sh." : undefined}
    >
      <CodeEditor
        rows={8}
        spellCheck={false}
        value={script}
        errorLine={missingShebang ? 1 : undefined}
        onChange={(event) => setScript(event.target.value)}
      />
    </FormField>
  );
}
