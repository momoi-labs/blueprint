import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@momoi-labs/kiso-react";

export function ProjectCard({ onOpen }: { onOpen: () => void }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h2>Website refresh</h2>
        </CardTitle>
        <CardDescription>Updated 2 hours ago</CardDescription>
      </CardHeader>
      <CardContent>
        <p>New product pages and a shorter checkout.</p>
      </CardContent>
      <CardFooter>
        <Button onClick={onOpen}>Open project</Button>
      </CardFooter>
    </Card>
  );
}
