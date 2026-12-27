import { FormField, PasswordInput } from "@momoi-labs/kiso-react";

export function PasswordInputDemo() {
  return (
    <div className="demo-grid">
      <FormField label="Password" hint="At least 12 characters.">
        <PasswordInput name="password" defaultValue="correct-horse-battery" />
      </FormField>
      <FormField label="API key" error="This key was not accepted.">
        <PasswordInput name="api_key" defaultValue="sk-l1Il0O-example"
          labels={{ showName: "Show API key", hideName: "Hide API key", shown: "Your API key is visible", hidden: "Your API key is hidden" }} />
      </FormField>
      <FormField label="Disabled password">
        <PasswordInput defaultValue="unavailable" disabled />
      </FormField>
    </div>
  );
}
