import { useState } from "react";
import { Box, GitBranch } from "lucide-react";
import { DetailSelect, type DetailSelectOption } from "@momoi-labs/kiso-react";

const sources: DetailSelectOption[] = [
  {
    value: "image",
    label: "Container image",
    icon: <Box className="icon" aria-hidden="true" />,
    illustration: <Box size={48} aria-hidden="true" />,
    description: "Runs an image that your registry already holds.",
  },
  {
    value: "repository",
    label: "Git repository",
    icon: <GitBranch className="icon" aria-hidden="true" />,
    illustration: <GitBranch size={48} aria-hidden="true" />,
    description: "Builds the default branch each time you push.",
  },
];

export function SourceSelect() {
  const [source, setSource] = useState("image");

  return (
    <DetailSelect
      label="Application source"
      options={sources}
      value={source}
      onValueChange={setSource}
    />
  );
}
