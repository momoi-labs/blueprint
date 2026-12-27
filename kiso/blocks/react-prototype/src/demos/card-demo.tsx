import { useState } from "react";
import {
  Button,
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  FormField,
  Stat,
  StatFoot,
  StatLabel,
  StatValue,
} from "@momoi-labs/kiso-react";
import { DemoFeedback } from "./demo-feedback";

export function CardDemo() {
  const [message, setMessage] = useState("");
  return (
    <div className="demo-grid">
      <Card>
        <CardHeader>
          <h3 className="t-h3">Project</h3>
          <p className="muted t-label">A reusable panel composition.</p>
        </CardHeader>
        <CardContent>
          <FormField label="Name" defaultValue="Website refresh" />
        </CardContent>
        <CardFooter>
          <Button
            variant="primary"
            onClick={() => setMessage("Card saved.")}
          >
            Save
          </Button>
        </CardFooter>
      </Card>
      <Card>
        <Stat>
          <StatLabel>Active projects</StatLabel>
          <StatValue>2</StatValue>
          <StatFoot>All projects on track</StatFoot>
        </Stat>
      </Card>
      <DemoFeedback message={message} />
    </div>
  );
}
