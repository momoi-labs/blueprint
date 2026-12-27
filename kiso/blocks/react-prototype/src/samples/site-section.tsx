import {
  FeatureList,
  FeatureListItem,
  SiteHeading,
  SiteSection,
  SiteSectionBody,
  WindowFrame,
} from "@momoi-labs/kiso-react";

export function HowItWorks() {
  return (
    <SiteSection id="how-it-works" tone="inverse">
      <SiteSectionBody layout="split" ratio="1:2">
        <SiteHeading
          eyebrow="How it works"
          title="Capture there. Analyze here."
          description="The server never sends data by itself."
        />
        <WindowFrame variant="terminal" title="ssh db-prod-01">
          <pre>$ pg-probe collect --output report.json</pre>
        </WindowFrame>
      </SiteSectionBody>
      <FeatureList>
        <FeatureListItem title="Read-only session,">
          with one connection to the database.
        </FeatureListItem>
      </FeatureList>
    </SiteSection>
  );
}
