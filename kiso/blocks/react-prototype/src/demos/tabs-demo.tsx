import { FormField, PanelShadow, Tabs, TabsContent, TabsList, TabsTrigger } from "@momoi-labs/kiso-react";

export function TabsDemo() {
  return (
    <div className="stack">
    <Tabs defaultValue="configuration">
      <TabsList aria-label="Project panels">
        <TabsTrigger value="configuration">Configuration</TabsTrigger>
        <TabsTrigger value="logs">Logs</TabsTrigger>
        <TabsTrigger value="metrics" disabled>
          Metrics (unavailable)
        </TabsTrigger>
      </TabsList>
      <TabsContent value="configuration">
        <FormField label="Project name" defaultValue="Website refresh" />
      </TabsContent>
      <TabsContent value="logs">
        <pre><PanelShadow />
          <code>14:14:47 [info] Project ready on port 80.</code>
        </pre>
      </TabsContent>
    </Tabs>
    <Tabs defaultValue="running">
      <TabsList variant="pills" aria-label="Live view">
        <TabsTrigger value="running" keyHint="1">Running</TabsTrigger>
        <TabsTrigger value="waiting" keyHint="2">Waiting</TabsTrigger>
        <TabsTrigger value="blocking" keyHint="3">Blocking</TabsTrigger>
      </TabsList>
      <TabsContent value="running"><p>4 queries are running.</p></TabsContent>
      <TabsContent value="waiting"><p>1 query waits for a lock.</p></TabsContent>
      <TabsContent value="blocking"><p>No query blocks another.</p></TabsContent>
    </Tabs>
    </div>
  );
}
