import { useEffect, useState } from "react";
import { Button, Spinner } from "@momoi-labs/kiso-react";
import { DemoFeedback } from "./demo-feedback";

export function ButtonDemo() {
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  useEffect(() => {
    if (!loading) return;
    const timer = setTimeout(() => {
      setLoading(false);
      setMessage("Example saved.");
    }, 900);
    return () => clearTimeout(timer);
  }, [loading]);
  return (
    <div className="stack">
      <div className="demo-row">
        {(["default", "primary", "destructive", "ghost"] as const).map(
          (variant) => (
            <Button
              key={variant}
              variant={variant}
              onClick={() => setMessage(`${variant} button activated.`)}
            >
              {variant}
            </Button>
          ),
        )}
      </div>
      <div className="demo-row">
        {(["xs", "sm", "md", "lg", "xl"] as const).map((size) => (
          <Button
            key={size}
            size={size}
            onClick={() => setMessage(`Size ${size} activated.`)}
          >
            {size}
          </Button>
        ))}
      </div>
      <div className="demo-row">
        <Button presentation="tile" size="xl" description="Run an immediate action." onClick={() => setMessage("Tile activated.")}>Choose this option</Button>
        <Button disabled>Disabled</Button>
        <Button
          variant="primary"
          disabled={loading}
          aria-busy={loading}
          onClick={() => setLoading(true)}
        >
          {loading && <Spinner size="sm" />}
          {loading ? "Saving..." : "Test loading"}
        </Button>
      </div>
      <DemoFeedback message={message} />
    </div>
  );
}
