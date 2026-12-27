import { useState } from "react";
import { Plus } from "lucide-react";
import { Button } from "@momoi-labs/kiso-react";
import { DemoFeedback } from "./demo-feedback";

export function IconButtonDemo() {
  const [message, setMessage] = useState("");
  return (
    <div className="stack">
      <div className="demo-row">
        <Button
          className="btn-icon"
          variant="primary"
          aria-label="Add project"
          onClick={() => setMessage("Add project activated.")}
        >
          <Plus className="icon icon-sm" aria-hidden="true" />
        </Button>
        <Button
          className="btn-icon"
          variant="ghost"
          aria-label="Add another project"
          onClick={() => setMessage("Ghost action activated.")}
        >
          <Plus className="icon icon-sm" aria-hidden="true" />
        </Button>
        <Button
          className="btn-icon"
          disabled
          aria-label="Add project unavailable"
        >
          <Plus className="icon icon-sm" aria-hidden="true" />
        </Button>
      </div>
      <DemoFeedback message={message} />
    </div>
  );
}
