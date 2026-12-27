import { Button, Link } from "@momoi-labs/kiso-react";

export function LinkDemo() {
  return (
    <div className="stack">
      <div className="demo-row">
        <Link href="#components/link">Open workspace</Link>
        <Link href="#components/table">View Brand guide</Link>
      </div>
      <div className="demo-row">
        <Link variant="standalone" href="#components/link" active>
          Current destination
        </Link>
        <Link variant="standalone" href="#components/navigation">
          Another destination
        </Link>
      </div>
      <Button asChild variant="primary">
        <a href="#components">A link with Button weight</a>
      </Button>
    </div>
  );
}
