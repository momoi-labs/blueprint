import { platform, registerFont, signal } from "nsh";
import { applyKisoTheme, kisoThemeOptions } from "./theme";

export type KisoFontRole = "sans" | "heading" | "mono" | "serif";

export interface KisoFontSource {
  role: KisoFontRole;
  /** `asset:/` URL, remote URL, raw `Uint8Array`, or base64-encoded font bytes. */
  source: string | Uint8Array;
  /** Optional base64 indicator when `source` is a raw base64 string (not a URL). */
  encoding?: "base64";
  /**
   * Optional Linux-specific replacement source to avoid Fontconfig's
   * `48-guessfamily.conf` hijacking well-known monospace family names such as
   * `"JetBrains Mono"` with user-level `monospace` aliases.
   */
  linuxSource?: string | Uint8Array;
  /** Marks this face as the primary family name for the role (default `false`). */
  primary?: boolean;
}

const families = signal<Record<KisoFontRole, string>>({
  sans: "Inter, system-ui, sans-serif",
  heading: "Inter, system-ui, sans-serif",
  mono: "JetBrains Mono, ui-monospace, monospace",
  serif: "Newsreader, Georgia, serif",
});

const registered = signal<string[]>([]);

/** Reactive Kiso font family getters (`kisoFonts.sans`, `.heading`, `.mono`, `.serif`). */
export const kisoFonts = {
  get sans() {
    return families().sans;
  },
  get heading() {
    return families().heading;
  },
  get mono() {
    return families().mono;
  },
  get serif() {
    return families().serif;
  },
};

/** Reactive list of font family names successfully registered in this session. */
export const registeredFontFamilies = () => registered();

/** Decodes a base64 font payload to `Uint8Array` for `registerFont`. */
export function decodeBase64Font(base64: string): Uint8Array {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export interface InitKisoFontsOptions {
  /** Font faces to register before mounting the app. */
  sources: readonly KisoFontSource[];
  /**
   * When `true` (default), updates `font-sans`, `font-heading`, and `font-mono`
   * on the active Kiso theme so Tailwind `font-sans`/`font-mono` and `Editor`
   * immediately use the registered family names (including Linux mono aliases).
   */
  applyToTheme?: boolean;
}

/**
 * Registers Kiso font faces before the initial `mount(App)` so Web and native
 * hosts render with deterministic metrics on the very first frame.
 */
export async function initKisoFonts(options: InitKisoFontsOptions): Promise<string[]> {
  const isLinux = platform.os === "linux";
  const resolved = options.sources.map((entry) => {
    const raw = isLinux && entry.linuxSource ? entry.linuxSource : entry.source;
    const payload = typeof raw === "string" && entry.encoding === "base64" ? decodeBase64Font(raw) : raw;
    return { entry, payload };
  });

  const settled = await Promise.allSettled(resolved.map(({ payload }) => registerFont(payload)));
  const next = { ...families() };
  const names: string[] = [];

  settled.forEach((result, index) => {
    const { entry } = resolved[index];
    if (result.status === "rejected") {
      console.error("kiso-nsh: registerFont failed for role", entry.role, result.reason);
      return;
    }
    const family = result.value.family;
    if (entry.primary || !next[entry.role]) {
      next[entry.role] = family;
      if (entry.role === "sans" && next.heading.startsWith("Inter")) {
        next.heading = family;
      }
    }
    if (!names.includes(family)) names.push(family);
  });

  families.set(next);
  registered.set(names);

  if (options.applyToTheme !== false && names.length > 0) {
    const current = kisoThemeOptions();
    applyKisoTheme({
      ...current,
      overrides: {
        ...current.overrides,
        theme: {
          ...(current.overrides?.theme ?? {}),
          "font-sans": next.sans,
          "font-heading": next.heading,
          "font-mono": next.mono,
        },
      },
    });
  }

  return names;
}
