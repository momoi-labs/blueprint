import { useId, useState } from "react";
import {
  Button,
  Label,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@momoi-labs/kiso-react";

export function SelectDemo() {
  const uid = useId();
  const [value, setValue] = useState("");
  return (
    <div className="stack">
      <Label htmlFor={uid}>Language</Label>
      <div className="demo-row">
        <Select defaultValue="English" onValueChange={setValue}>
          <SelectTrigger id={uid} controlSize="xl" className="gallery-select-trigger">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {["English", "Português", "日本語"].map((option) => (
              <SelectItem key={option} value={option}>
                {option}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Button disabled>Inherited suffix</Button>
      </div>
      <p className="muted t-label" role="status">
        Selected: {value || "English"}
      </p>
    </div>
  );
}
