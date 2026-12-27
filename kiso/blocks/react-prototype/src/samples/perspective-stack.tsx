import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  PerspectiveStack,
} from "@momoi-labs/kiso-react";

export function ReportPages() {
  return (
    <PerspectiveStack width="16rem">
      <Card>
        <CardHeader>
          <CardTitle>Database review</CardTitle>
        </CardHeader>
        <CardContent>September 2026</CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>Slow queries</CardTitle>
        </CardHeader>
        <CardContent>12 queries use 80% of the time.</CardContent>
      </Card>
    </PerspectiveStack>
  );
}
