import { FeatureGrid, FeatureGridItem } from "@momoi-labs/kiso-react";

export function ProductPromises() {
  return (
    <FeatureGrid>
      <FeatureGridItem title="Read-only session" titleAs="h3">
        The command opens one read-only connection.
      </FeatureGridItem>
      <FeatureGridItem title="Nothing hidden" titleAs="h3">
        Open the file and read it before you send it.
      </FeatureGridItem>
      <FeatureGridItem title="No agent" titleAs="h3">
        Nothing keeps running on the server.
      </FeatureGridItem>
    </FeatureGrid>
  );
}
