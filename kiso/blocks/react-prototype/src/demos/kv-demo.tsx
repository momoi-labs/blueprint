import { Card, CardContent, KV, KVKey, KVValue } from "@momoi-labs/kiso-react";

export function KvDemo() {
  return (
    <Card>
      <CardContent>
        <KV>
          <KVKey>Owner</KVKey>
          <KVValue>Alex Morgan</KVValue>
          <KVKey>Project ID</KVKey>
          <KVValue>a1f4c9e2b7d8</KVValue>
          <KVKey>Tasks</KVKey>
          <KVValue>18 / 24</KVValue>
          <KVKey>Created</KVKey>
          <KVValue>2026-08-19T09:41:02Z</KVValue>
        </KV>
      </CardContent>
    </Card>
  );
}
