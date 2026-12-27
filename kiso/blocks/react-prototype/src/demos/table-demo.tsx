import { DemoSettings, useDemoOptions } from "../demo-settings";
import { MemoryTable } from "../samples/table";
import { tableOptions } from "../table-code";

type TableOptions = { [name in keyof typeof tableOptions]: (typeof tableOptions)[name][number] };
export const tableShareOptions: Record<keyof TableOptions, readonly string[]> = tableOptions;

export function TableDemo() {
  const [{ density, frame, header }, setOptions] = useDemoOptions<TableOptions>("table", { density: "comfortable", frame: "default", header: "tinted" });
  return <div className="stack">
    <DemoSettings title="Table">
      <label className="field">Density<select className="select" value={density} onChange={event => setOptions({ density: event.target.value as typeof density })}>
        <option value="compact">Compact</option><option value="comfortable">Comfortable</option><option value="spacious">Spacious</option>
      </select></label>
      <label className="field">Frame<select className="select" value={frame} onChange={event => setOptions({ frame: event.target.value as typeof frame })}>
        <option value="default">Default</option><option value="none">None</option>
      </select></label>
      <label className="field">Header<select className="select" value={header} onChange={event => setOptions({ header: event.target.value as typeof header })}>
        <option value="tinted">Tinted</option><option value="plain">Plain</option>
      </select></label>
    </DemoSettings>
    <MemoryTable density={density} frame={frame} header={header} />
  </div>;
}
