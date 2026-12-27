import { useState } from "react";
import { ChevronDown } from "lucide-react";
import {
  Button,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@momoi-labs/kiso-react";
import { DemoFeedback } from "./demo-feedback";

export function DropdownMenuDemo() {
  const [message, setMessage] = useState("");
  return (
    <div className="stack">
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button>
            Project actions <ChevronDown className="icon icon-sm" aria-hidden="true" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent>
          <DropdownMenuLabel>Website refresh</DropdownMenuLabel>
          {["View activity", "Duplicate", "Copy link"].map((action) => (
            <DropdownMenuItem
              key={action}
              onSelect={() => setMessage(`${action} selected.`)}
            >
              {action}
            </DropdownMenuItem>
          ))}
          <DropdownMenuSeparator />
          <DropdownMenuItem
            variant="destructive"
            onSelect={() => setMessage("Remove project selected.")}
          >
            Remove project
          </DropdownMenuItem>
          <DropdownMenuItem disabled>
            Saving (unavailable)
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <DemoFeedback message={message} />
    </div>
  );
}
