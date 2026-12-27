import { KV, KVKey, KVValue } from "@momoi-labs/kiso-react";

export function ClusterFacts() {
  return (
    <KV>
      <KVKey>Owner</KVKey>
      <KVValue>Alex Morgan</KVValue>
      <KVKey>Version</KVKey>
      <KVValue>PostgreSQL 17</KVValue>
      <KVKey>Region</KVKey>
      <KVValue>eu-west-3</KVValue>
    </KV>
  );
}
