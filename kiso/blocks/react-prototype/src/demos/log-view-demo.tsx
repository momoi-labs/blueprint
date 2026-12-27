import { useId, useState } from "react";
import {
  Button,
  Checkbox,
  Label,
  LogView,
  LogViewLevel,
  LogViewLine,
  LogViewTime,
} from "@momoi-labs/kiso-react";

type LogLine = {
  time: string;
  level: "info" | "warn" | "error";
  label: string;
  text: string;
};

const exampleLog: LogLine[] = [
  { time: "09:41:02.114", level: "info", label: "INFO ", text: "Sample service starting" },
  { time: "09:41:02.482", level: "info", label: "INFO ", text: "applying migrations" },
  { time: "09:41:03.901", level: "warn", label: "WARN ", text: "redis unavailable, falling back to the in-process queue" },
  { time: "09:41:04.120", level: "error", label: "ERROR", text: "could not open /usr/src/data: permission denied" },
  { time: "09:41:04.121", level: "error", label: "ERROR", text: "exiting with status 1" },
  { time: "09:46:04.310", level: "info", label: "INFO ", text: "restart 3/5" },
  { time: "09:46:04.998", level: "info", label: "INFO ", text: "Sample service starting" },
];

export function LogViewDemo() {
  const followId = useId();
  const [follow, setFollow] = useState(true);
  const [lines, setLines] = useState(exampleLog);
  return (
    <div className="stack-sm">
      <div className="between">
        <div className="check-label">
          <Checkbox
            id={followId}
            checked={follow}
            onCheckedChange={(next) => setFollow(next === true)}
          />
          <Label htmlFor={followId}>Follow</Label>
        </div>
        <Button
          size="sm"
          onClick={() =>
            setLines((current) => [
              ...current,
              {
                time: new Date().toTimeString().slice(0, 8),
                level: "info",
                label: "INFO ",
                text: `health check ${current.length - exampleLog.length + 1} passed`,
              },
            ])
          }
        >
          Append line
        </Button>
      </div>
      <LogView
        className="gallery-log-preview"
        follow={follow}
        onFollowChange={setFollow}
        aria-label="Example project log"
      >
        {lines.map((line, i) => (
          <LogViewLine key={`${line.time}-${i}`}>
            <LogViewTime>{line.time}</LogViewTime>
            <LogViewLevel level={line.level}>{line.label}</LogViewLevel>{" "}
            {line.text}
          </LogViewLine>
        ))}
      </LogView>
      <p className="muted t-label">
        Appending pins the view to the end while Follow is on. Scrolling away
        turns it off.
      </p>
    </div>
  );
}
