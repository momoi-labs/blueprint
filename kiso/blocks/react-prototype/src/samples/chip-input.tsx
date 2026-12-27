import { useState } from "react";
import {
  Chip,
  ChipInput,
  ChipInputBox,
  ChipInputEmpty,
  ChipInputField,
  ChipInputList,
  ChipInputOption,
  ChipName,
  ChipRemove,
} from "@momoi-labs/kiso-react";

const runtimes = ["node", "python", "go", "rust"];

export function RuntimeInput() {
  const [selected, setSelected] = useState(["node"]);
  const [query, setQuery] = useState("");
  const matches = runtimes.filter(
    (runtime) => !selected.includes(runtime) && runtime.includes(query.trim()),
  );

  return (
    <ChipInput>
      <ChipInputBox>
        {selected.map((runtime) => (
          <Chip key={runtime}>
            <ChipName>{runtime}</ChipName>
            <ChipRemove
              aria-label={`Remove ${runtime}`}
              onClick={() =>
                setSelected(selected.filter((item) => item !== runtime))
              }
            />
          </Chip>
        ))}
        <ChipInputField
          aria-label="Add a runtime"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          onRemoveLast={() => setSelected(selected.slice(0, -1))}
        />
      </ChipInputBox>
      <ChipInputList aria-label="Available runtimes">
        {matches.map((runtime) => (
          <ChipInputOption
            key={runtime}
            onSelect={() => {
              setSelected([...selected, runtime]);
              setQuery("");
            }}
          >
            {runtime}
          </ChipInputOption>
        ))}
        {matches.length === 0 && (
          <ChipInputEmpty>No runtime matches.</ChipInputEmpty>
        )}
      </ChipInputList>
    </ChipInput>
  );
}
