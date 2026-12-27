import { Dot } from "@momoi-labs/kiso-react";

export function DotDemo() {
  return (
    <div className="demo-row">
      {(["success", "warning", "danger", "info"] as const).map(
        (variant) => (
          <span className="row t-label" key={variant}>
            <Dot variant={variant} />
            {variant}
          </span>
        ),
      )}
      <span className="row success t-label">
        <Dot size="lg" pulse />
        <span className="fg">Platform healthy</span>
      </span>
    </div>
  );
}
