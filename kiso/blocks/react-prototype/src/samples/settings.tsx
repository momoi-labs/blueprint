import { useState } from "react";
import {
  Button,
  Dialog,
  DialogBody,
  DialogClose,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  FormField,
  Input,
  SettingsDialogContent,
  SettingsLayout,
  SettingsOriginAction,
  SettingsRow,
  SettingsSection,
  SettingsSplit,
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

export function ProjectSettingsDialog() {
  const inherited = 3;
  const [days, setDays] = useState(7);

  return (
    <Dialog>
      <DialogTrigger asChild>
        <Button>Open project settings</Button>
      </DialogTrigger>
      <SettingsDialogContent>
        <DialogHeader>
          <DialogTitle>Project settings</DialogTitle>
          <DialogDescription>
            What you change here applies to this project only.
          </DialogDescription>
        </DialogHeader>
        <DialogBody>
          <SettingsSplit>
            <SettingsSection title="Access" framed={false} reserveMeta={false}>
              <SettingsRow
                title="Guest link lifetime"
                description="Days until a new link stops working."
                origin={
                  days === inherited ? (
                    "Workspace default"
                  ) : (
                    <>
                      <span>Workspace default: {inherited}</span>
                      <SettingsOriginAction onClick={() => setDays(inherited)}>
                        Restore
                      </SettingsOriginAction>
                    </>
                  )
                }
                control={(ids) => (
                  <Input
                    type="number"
                    min={1}
                    max={90}
                    value={days}
                    aria-labelledby={ids.titleId}
                    aria-describedby={ids.descriptionId}
                    onChange={(event) => {
                      const next = event.target.valueAsNumber;
                      if (next > 0) setDays(next);
                    }}
                  />
                )}
              />
            </SettingsSection>
          </SettingsSplit>
        </DialogBody>
        <DialogFooter>
          <DialogClose asChild>
            <Button size="sm">Close</Button>
          </DialogClose>
        </DialogFooter>
      </SettingsDialogContent>
    </Dialog>
  );
}
