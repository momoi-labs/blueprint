import { FeatureList, FeatureListItem, Slide } from "@momoi-labs/kiso-react";

export function FunctionsSlide({ step = "all" }: { step?: number | "all" }) {
  return (
    <Slide
      layout="bullets"
      step={step}
      eyebrow="02 · Functions"
      title="Why write a function?"
      deck="Functions and procedures"
      number={6}
      total={17}
    >
      <FeatureList>
        <FeatureListItem title="One round trip" data-step={1}>
          for logic that reads many rows.
        </FeatureListItem>
        <FeatureListItem title="One place" data-step={2}>
          for a rule that many applications share.
        </FeatureListItem>
      </FeatureList>
    </Slide>
  );
}
