import {
  Label,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@momoi-labs/kiso-react";

export function RegionSelect() {
  return (
    <div className="field">
      <Label htmlFor="region">Region</Label>
      <Select name="region" defaultValue="eu-west-3">
        <SelectTrigger id="region">
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="eu-west-3">Paris</SelectItem>
          <SelectItem value="sa-east-1">São Paulo</SelectItem>
          <SelectItem value="us-east-1">Virginia</SelectItem>
        </SelectContent>
      </Select>
    </div>
  );
}
