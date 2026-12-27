import {
  Stat,
  StatDelta,
  StatFoot,
  StatHeader,
  StatLabel,
  StatValue,
} from "@momoi-labs/kiso-react";

export function ProjectCount() {
  return (
    <Stat>
      <StatHeader>
        <StatLabel>Projects</StatLabel>
        <StatDelta variant="success">+2</StatDelta>
      </StatHeader>
      <StatValue>4</StatValue>
      <StatFoot>3 active, 1 archived</StatFoot>
    </Stat>
  );
}
