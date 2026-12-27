import { Spinner } from "@momoi-labs/kiso-react";

export function SpinnerDemo() {
  return (
    <div className="stack">
      <div className="demo-row">
        {(["sm", "md", "lg"] as const).map((size) => (
          <Spinner key={size} size={size} />
        ))}
      </div>
      <div className="demo-row">
        <Spinner label="Saving project" />
        <span>Saving project...</span>
      </div>
    </div>
  );
}
