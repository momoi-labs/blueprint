import { Badge, Dot } from "@momoi-labs/kiso-react";

export function BadgeDemo() {
  return (
    <div className="demo-row">
      {(["neutral", "info", "success", "warning", "danger"] as const).map(
        (variant) => (
          <Badge key={variant} variant={variant}>
            <Dot />
            {variant}
          </Badge>
        ),
      )}
    </div>
  );
}
