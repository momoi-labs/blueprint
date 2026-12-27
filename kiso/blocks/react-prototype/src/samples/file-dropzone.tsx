import { useState } from "react";
import { Upload } from "lucide-react";
import { FileDropzone } from "@momoi-labs/kiso-react";

export function ReportUpload() {
  const [file, setFile] = useState<File | null>(null);

  return (
    <div className="stack">
      <FileDropzone
        label="Choose a pg-probe report"
        description="One JSON file, created by the pg-probe command."
        icon={<Upload className="icon" aria-hidden="true" />}
        accept=".json"
        onFilesSelected={([selected]) => setFile(selected ?? null)}
      />
      <p role="status">{file ? `${file.name} is ready.` : "No file selected."}</p>
    </div>
  );
}
