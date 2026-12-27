import {
  Card,
  Stat,
  StatDelta,
  StatFoot,
  StatHeader,
  StatLabel,
  StatValue,
} from "@momoi-labs/kiso-react";

export function StatDemo() {
  return (
    <div className="demo-grid">
      <Card>
        <Stat>
          <StatHeader>
            <StatLabel>Projects</StatLabel>
            <StatDelta variant="success">+2</StatDelta>
          </StatHeader>
          <StatValue>4</StatValue>
          <StatFoot>3 active &middot; 1 archived</StatFoot>
        </Stat>
      </Card>
      <Card>
        <Stat>
          <StatHeader>
            <StatLabel>Requests / min</StatLabel>
            <StatDelta variant="danger">-18%</StatDelta>
          </StatHeader>
          <StatValue>1,284</StatValue>
          <StatFoot>Down from 1,566 yesterday</StatFoot>
        </Stat>
      </Card>
    </div>
  );
}
