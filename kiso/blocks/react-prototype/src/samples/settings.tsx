import { useState } from "react";
import {
  FormField,
  Input,
  SettingsLayout,
  SettingsRow,
  SettingsSection,
  Switch,
} from "@momoi-labs/kiso-react";

export function PdfSettings() {
  const [watermark, setWatermark] = useState(true);
  const [text, setText] = useState("Draft");

  return (
    <SettingsLayout variant="split">
      <SettingsSection
        title="PDF output"
        description="Applies to every report you export."
      >
        <SettingsRow
          title="Watermark"
          description="Prints a text behind each page."
          active={watermark}
          whenInactive="disable"
          control={(ids) => (
            <Switch
              checked={watermark}
              onCheckedChange={setWatermark}
              aria-labelledby={ids.titleId}
              aria-describedby={ids.descriptionId}
            />
          )}
        >
          <FormField label="Watermark text">
            <Input
              value={text}
              onChange={(event) => setText(event.target.value)}
            />
          </FormField>
        </SettingsRow>
      </SettingsSection>
    </SettingsLayout>
  );
}
