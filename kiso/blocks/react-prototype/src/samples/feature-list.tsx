import { FeatureList, FeatureListItem } from "@momoi-labs/kiso-react";

export function ReportContents() {
  return (
    <FeatureList>
      <FeatureListItem title="Cover and summary,">
        with a link to every chart.
      </FeatureListItem>
      <FeatureListItem title="Slow queries,">
        with the plan of each one.
      </FeatureListItem>
    </FeatureList>
  );
}
