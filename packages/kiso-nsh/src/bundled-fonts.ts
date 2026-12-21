import { initKisoFonts } from "./fonts";
import { BUNDLED_KISO_FONT_SOURCES } from "./generated/bundled-fonts";

export { BUNDLED_KISO_FONT_SOURCES };

/**
 * Registers Kiso's bundled OFL font faces (`Inter` 400–700 + `JetBrains Mono`
 * 400–700, automatically using the Fontconfig-safe `"Kiso Mono"` family on
 * Linux GTK 4) before `mount(App)`.
 */
export function loadBundledKisoFonts(options?: { applyToTheme?: boolean }): Promise<string[]> {
  return initKisoFonts({
    sources: BUNDLED_KISO_FONT_SOURCES,
    applyToTheme: options?.applyToTheme ?? true,
  });
}
