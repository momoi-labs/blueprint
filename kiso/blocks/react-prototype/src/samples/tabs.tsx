import {
  FormField,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@momoi-labs/kiso-react";

export function ProjectPanels() {
  return (
    <Tabs defaultValue="configuration">
      <TabsList aria-label="Project panels">
        <TabsTrigger value="configuration">Configuration</TabsTrigger>
        <TabsTrigger value="members">Members</TabsTrigger>
      </TabsList>
      <TabsContent value="configuration">
        <FormField label="Project name" defaultValue="Website refresh" />
      </TabsContent>
      <TabsContent value="members">
        <p>Alex Morgan and Sam Rivera can edit this project.</p>
      </TabsContent>
    </Tabs>
  );
}
