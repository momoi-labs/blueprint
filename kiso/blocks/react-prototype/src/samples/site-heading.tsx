import { Button, SiteHeading } from "@momoi-labs/kiso-react";

export function ProductIntro() {
  return (
    <SiteHeading
      level={1}
      size="display"
      align="center"
      eyebrow="For people who work with PostgreSQL"
      title="Your client runs one command."
      description="You receive one file with everything the review needs."
      actions={
        <Button asChild variant="primary">
          <a href="/install">Install pg-probe</a>
        </Button>
      }
    />
  );
}
