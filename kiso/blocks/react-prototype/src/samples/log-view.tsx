import { useState } from "react";
import {
  LogView,
  LogViewLevel,
  LogViewLine,
  LogViewTime,
} from "@momoi-labs/kiso-react";

const lines = [
  { time: "09:41:02.114", level: "info", text: "Server ready on port 8000" },
  { time: "09:41:09.870", level: "warn", text: "Cache unavailable" },
  { time: "09:41:12.006", level: "error", text: "Request failed: timeout" },
] as const;

export function ServerLog() {
  const [follow, setFollow] = useState(true);

  return (
    <LogView
      aria-label="Server log"
      follow={follow}
      onFollowChange={setFollow}
    >
      {lines.map((line) => (
        <LogViewLine key={line.time}>
          <LogViewTime>{line.time}</LogViewTime>{" "}
          <LogViewLevel level={line.level}>
            {line.level.toUpperCase()}
          </LogViewLevel>{" "}
          {line.text}
        </LogViewLine>
      ))}
    </LogView>
  );
}
