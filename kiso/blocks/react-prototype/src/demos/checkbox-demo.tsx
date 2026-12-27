import { useId, useState } from "react";
import { Checkbox, Label } from "@momoi-labs/kiso-react";

export function CheckboxDemo() {
  const uid = useId();
  const [value, setValue] = useState("");
  const [checked, setChecked] = useState(false);
  return (
    <div className="stack">
      {[
        {
          label: "Show platform services",
          state: checked,
          disabled: false,
        },
        {
          label: "Mixed selection",
          state: "indeterminate" as const,
          disabled: false,
        },
        { label: "Inherited setting", state: true, disabled: true },
      ].map((item, i) => (
        <div className="row" key={item.label}>
          <Checkbox
            id={`${uid}-${i}`}
            checked={
              i === 1
                ? value === "mixed-changed"
                  ? true
                  : item.state
                : item.state
            }
            disabled={item.disabled}
            onCheckedChange={(v) =>
              i === 0 ? setChecked(v === true) : setValue("mixed-changed")
            }
          />
          <Label htmlFor={`${uid}-${i}`}>{item.label}</Label>
        </div>
      ))}
    </div>
  );
}
