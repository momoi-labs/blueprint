import { useState } from "react";
import {
  FormField,
  MarkdownEditor,
  type MarkdownVariable,
} from "@momoi-labs/kiso-react";

const variables: MarkdownVariable[] = [
  { token: "{customer}", label: "Customer name" },
  { token: "{due_date}", label: "Due date" },
];

export function InvoiceMessage() {
  const [message, setMessage] = useState(
    "Hello {customer}, your invoice is due on **{due_date}**.",
  );

  return (
    <FormField label="Invoice message" hint="Sent with every invoice.">
      <MarkdownEditor
        name="message"
        value={message}
        variables={variables}
        features={["bold", "italic", "link"]}
        maxLines={5}
        onChange={(event) => setMessage(event.target.value)}
      />
    </FormField>
  );
}
