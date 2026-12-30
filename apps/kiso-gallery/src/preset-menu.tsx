import { useMemo } from "react";
import { Brush, Check, ChevronDown } from "lucide-react";
import {
  Button, DropdownMenu, DropdownMenuContent, DropdownMenuGroup, DropdownMenuItem, DropdownMenuLabel, DropdownMenuTrigger,
} from "@momoi-labs/kiso-react";
import { applyPresetLook, presetLooks, presetName, type PresetActions } from "./appearance";

export function PresetMenu({ settings, onChange, onPreset }: PresetActions) {
  const current = useMemo(() => presetName(settings), [settings]);
  return (
    <DropdownMenu modal={false}>
      <DropdownMenuTrigger asChild>
        <Button size="sm" variant="ghost" className="preset-menu-trigger" aria-label={`Preset: ${current}`} title="Change the preset of the whole site">
          <Brush className="icon" aria-hidden="true" />
          <span className="preset-menu-name truncate">{current}</span>
          <ChevronDown className="icon preset-menu-chevron" aria-hidden="true" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="preset-menu">
        <DropdownMenuLabel id="preset-menu-label">Site preset</DropdownMenuLabel>
        <DropdownMenuGroup aria-labelledby="preset-menu-label">
          {presetLooks().map((preset) => (
            <DropdownMenuItem key={preset.label} role="menuitemradio" aria-checked={preset.label === current}
              onSelect={() => applyPresetLook(preset, { settings, onChange, onPreset })}>
              <span className="grow">{preset.label}</span>
              {preset.label === current && <Check className="icon" aria-hidden="true" />}
            </DropdownMenuItem>
          ))}
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
