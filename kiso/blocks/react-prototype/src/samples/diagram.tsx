import { Zap } from "lucide-react";
import {
  Diagram,
  DiagramColumn,
  DiagramEdge,
  DiagramNode,
} from "@momoi-labs/kiso-react";

export function StorefrontTopology() {
  return (
    <Diagram label="Storefront topology" shadowStyle="hard">
      <DiagramColumn>
        <DiagramNode
          id="host"
          kind="route"
          label="Hostname"
          title="shop.example.com"
        >
          https://shop.example.com
        </DiagramNode>
      </DiagramColumn>
      <DiagramColumn>
        <DiagramNode id="repo" kind="repository" title="storefront" accent>
          {"github.com/example/storefront\nport: 8000"}
        </DiagramNode>
      </DiagramColumn>
      <DiagramColumn>
        <DiagramNode id="db" kind="database" title="storefront-db">
          postgres:17
        </DiagramNode>
        <DiagramNode
          id="cache"
          icon={Zap}
          label="Cache"
          title="storefront-cache"
          status="failed"
          borderStyle="dash"
        >
          redis:7
        </DiagramNode>
      </DiagramColumn>
      <DiagramEdge from="host" to="repo" label=":8000" />
      <DiagramEdge from="repo" to="db" label="DATABASE_URL" />
      <DiagramEdge
        from="repo"
        to="cache"
        label="REDIS_URL"
        line="dotted"
        tone="danger"
      />
    </Diagram>
  );
}
