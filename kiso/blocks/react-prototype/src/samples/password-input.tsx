import { FormField, PasswordInput } from "@momoi-labs/kiso-react";

export function DatabasePassword() {
  return (
    <FormField label="Database password" hint="Use at least 12 characters.">
      <PasswordInput
        name="password"
        autoComplete="new-password"
        minLength={12}
        required
      />
    </FormField>
  );
}
