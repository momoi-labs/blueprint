import { useDemoOptions } from "../demo-settings";

export const headerShareOptions = { variant: ["default", "plain", "floating"], size: ["compact", "default", "editorial"] };

export function useHeaderDemoOptions() {
  return useDemoOptions<{ variant: "default" | "plain" | "floating"; size: "compact" | "default" | "editorial" }>("header", { variant: "default", size: "default" });
}
