import { useCallback, useMemo, type Dispatch, type ReactNode, type SetStateAction } from "react";
import { DemoOptionsContext, DemoPairingContext, type DemoChoiceProps, type DemoOptions } from "../../../kiso/blocks/react-prototype/src/demo-settings";
import { useNarrow } from "../../../kiso/blocks/react-prototype/src/use-narrow";
import type { AppearanceSettings } from "./appearance-settings";

export function GallerySettings({ children, settings, onChange, demos, onDemosChange }: {
  children: ReactNode;
  settings: AppearanceSettings;
  onChange: (patch: Partial<AppearanceSettings>) => void;
  demos: DemoOptions;
  onDemosChange: Dispatch<SetStateAction<DemoOptions>>;
}) {
  const narrow = useNarrow();
  const onPage = <T extends string>(own: T, phone: "inherit" | T) => narrow && phone !== "inherit" ? phone : own;
  const pageBorder = onPage(settings.borderStyle, settings.phoneBorderStyle);
  const pageCorner = onPage(settings.cornerStyle, settings.phoneCornerStyle);
  const pageMarks = onPage(settings.cornerMarks, settings.phoneCornerMarks);
  const pageShadow = onPage(settings.shadowStyle, settings.phoneShadowStyle);
  const pageBackground = settings.diagramBackgroundStyle !== "inherit" ? settings.diagramBackgroundStyle
    : onPage(settings.backgroundStyle, settings.phoneBackgroundStyle);
  // The same pairing rules as the Main style section, against the values the
  // nodes will take: the demo's own choice, or the page's when inherited.
  const unavailable = useCallback(({ kind, options, with: other }: DemoChoiceProps) => {
    const border = other?.border ?? pageBorder;
    const corner = other?.corner ?? pageCorner;
    const elevated = (other?.shadow ?? pageShadow) === "auto";
    const marked = settings.markScope !== "outer" && (other?.marks ?? pageMarks) !== "none";
    const drawsNothing = (kind === "marks" && (border === "none" || settings.markScope === "outer"))
      || (kind === "shadow" && (settings.frameScope === "outer" || (settings.shadowScope !== "all" && !elevated)))
      || (kind === "size" && (corner === "square" || (corner === "pixel" && ["manga", "brush"].includes(border))))
      || (kind === "strength" && (other?.background ?? pageBackground) === "solid");
    if (drawsNothing) return options.map(([key]) => key);
    const pixelBorder = (value: string) => ["solid", "none", "manga", "brush"].includes(value);
    return options.map(([key]) => key).filter(key =>
      (kind === "marks" && ((key === "arcs" && (["manga", "brush"].includes(border) || corner === "pixel")) || (key === "brackets" && border === "brush")))
      || (kind === "corner" && key === "pixel" && !["solid", "none"].includes(border))
      || (kind === "border" && corner === "pixel" && !pixelBorder(key))
      || (kind === "border" && key === "offset" && !elevated && (!marked || settings.markClearance === "sheet")));
  }, [pageBorder, pageCorner, pageMarks, pageShadow, pageBackground, settings.frameScope, settings.markScope, settings.shadowScope, settings.markClearance]);
  // Demo options live here, so Share carries them. Unset drops the key.
  const setOptions = useCallback((scope: string, patch: Record<string, string | undefined>) => {
    if (scope === "header") {
      onChange({
        ...(patch.variant ? { headerVariant: patch.variant as AppearanceSettings["headerVariant"] } : {}),
        ...(patch.size ? { headerSize: patch.size as AppearanceSettings["headerSize"] } : {}),
      });
      return;
    }
    onDemosChange(current => {
      const next = { ...current[scope], ...patch };
      for (const key of Object.keys(next)) if (next[key] === undefined) delete next[key];
      return { ...current, [scope]: next as Record<string, string> };
    });
  }, [onDemosChange, onChange]);
  const optionsContext = useMemo(() => ({ options: { ...demos, header: { variant: settings.headerVariant, size: settings.headerSize } }, setOptions, look: { cornerStyle: pageCorner, cornerSize: settings.cornerSize } }), [demos, setOptions, settings.headerVariant, settings.headerSize, pageCorner, settings.cornerSize]);

  return <DemoOptionsContext.Provider value={optionsContext}>
    <DemoPairingContext.Provider value={unavailable}>{children}</DemoPairingContext.Provider>
  </DemoOptionsContext.Provider>;
}
