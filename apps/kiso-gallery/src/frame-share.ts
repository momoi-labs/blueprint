import type { AppearanceSettings } from "./appearance-settings";
import { readShare, shareParam } from "./appearance-share";
import { demoSchema } from "./appearance-share-ui";
import { sharedProjectSettings } from "./project-config";

export function applyFrameShare(params: URLSearchParams): AppearanceSettings | null {
  const code = params.get(shareParam);
  if (code === null) return null;
  const result = readShare(code, window.kisoAppearance, demoSchema);
  const look = result?.project
    ? sharedProjectSettings(result.project, window.kisoAppearance)
    : result?.settings ?? null;
  return look ? window.kisoAppearance.apply(look) : null;
}
