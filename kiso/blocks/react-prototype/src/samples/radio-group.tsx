import { useState } from "react";
import { RadioGroup, RadioGroupItem } from "@momoi-labs/kiso-react";

export function BackupSchedule() {
  const [schedule, setSchedule] = useState("daily");

  return (
    <RadioGroup
      label="Backup schedule"
      description="Backups run at 02:00 in the cluster time zone."
      name="schedule"
      value={schedule}
      onValueChange={setSchedule}
    >
      <RadioGroupItem value="hourly" label="Hourly" description="Keeps 24 backups" />
      <RadioGroupItem value="daily" label="Daily" description="Keeps 14 backups" />
      <RadioGroupItem value="weekly" label="Weekly" description="Keeps 8 backups" />
    </RadioGroup>
  );
}
