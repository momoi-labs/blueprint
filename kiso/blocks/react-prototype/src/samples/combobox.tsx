import { useState } from "react";
import { Combobox, FormField, type ComboboxOption } from "@momoi-labs/kiso-react";

const settings: ComboboxOption[] = [
  {
    value: "work_mem",
    label: "work_mem",
    group: "Memory",
    description: "Memory for each sort or hash.",
  },
  {
    value: "shared_buffers",
    label: "shared_buffers",
    group: "Memory",
    description: "Memory for the shared page cache.",
  },
  {
    value: "max_wal_size",
    label: "max_wal_size",
    group: "Write-ahead log",
    description: "WAL size that starts a checkpoint.",
  },
];

export function SettingPicker() {
  const [setting, setSetting] = useState<string | null>("work_mem");

  return (
    <FormField label="PostgreSQL setting">
      <Combobox
        mono
        options={settings}
        value={setting}
        onValueChange={setSetting}
        emptyText={(query) => `No setting matches "${query}".`}
      />
    </FormField>
  );
}
