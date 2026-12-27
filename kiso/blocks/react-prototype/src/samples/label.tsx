import { Input, Label } from "@momoi-labs/kiso-react";

export function OwnerEmail() {
  return (
    <div className="field">
      <Label htmlFor="owner-email">Owner email</Label>
      <Input id="owner-email" name="owner" type="email" autoComplete="email" />
    </div>
  );
}
