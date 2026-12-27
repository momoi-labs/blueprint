import { BrandMark, TerminalIcon } from "@momoi-labs/kiso-react";

export function BrandMarkDemo() {
  return (
    <div className="demo-row">
      <div className="brand">
        <BrandMark>N</BrandMark>
        <span className="t-label">Northstar</span>
      </div>
      <div className="brand">
        <BrandMark>
          <TerminalIcon />
        </BrandMark>
        <span className="t-label">Kiso 基礎</span>
      </div>
    </div>
  );
}
