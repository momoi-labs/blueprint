import type { AppearanceSettings } from "./appearance-settings";
import { readShare, shareParam } from "./appearance-share";
import { demoSchema } from "./appearance-share-ui";
import { projectPreviewDefaults, settingsFromProject } from "./project-config";

export function applyFrameShare(params: URLSearchParams): AppearanceSettings | null {
  const code = params.get(shareParam);
  if (code === null) return null;
  const result = readShare(code, window.kisoAppearance, demoSchema);
  const look = result?.project
    ? settingsFromProject(result.project, projectPreviewDefaults(window.kisoAppearance.options, window.kisoAppearance.read(window.kisoAppearance.defaults)))
    : result?.settings ?? null;
  return look ? window.kisoAppearance.apply(look) : null;
}
