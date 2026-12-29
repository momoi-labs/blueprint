// Generated from tokens/build/nsh/themes.json by scripts/generate-nsh-assets.mjs. Do not edit.

export type KisoAccent = "violet" | "terracotta" | "teal" | "cobalt" | "nocturne" | "tangerine" | "red" | "gold" | "lime" | "plum" | "stone" | "steel" | "snes" | "pine" | "blueprint" | "aresta" | "noren";
export type KisoNeutral = "default" | "zinc" | "snes" | "polygon" | "tinted" | "aresta";
export type KisoPrimaryStyle = "accent" | "contrast";
export type KisoTypeface = "default" | "dm-sans";

export interface KisoNshSyntaxToken {
  color?: string;
  font_style?: "italic" | "normal";
  font_weight?: number;
}

export interface KisoNshModeVars {
  [key: string]: string | number | Record<string, KisoNshSyntaxToken> | undefined;
  syntax?: Record<string, KisoNshSyntaxToken>;
}

export interface KisoNshTheme {
  cssVars: {
    theme: Record<string, string | number>;
    light: KisoNshModeVars;
    dark: KisoNshModeVars;
  };
}

export interface KisoNshAxisDelta {
  theme?: Record<string, string | number>;
  light?: KisoNshModeVars;
  dark?: KisoNshModeVars;
}

export interface KisoNshThemeCatalog {
  base: KisoNshTheme;
  accents: Record<KisoAccent, KisoNshAxisDelta>;
  neutrals: Record<Exclude<KisoNeutral, "default">, KisoNshAxisDelta>;
  tintedByAccent: Record<KisoAccent, KisoNshAxisDelta>;
  primaries: Record<Exclude<KisoPrimaryStyle, "accent">, KisoNshAxisDelta>;
  typefaces: Record<Exclude<KisoTypeface, "default">, KisoNshAxisDelta>;
}

export const KISO_NSH_THEMES: KisoNshThemeCatalog = {
  "base": {
    "cssVars": {
      "theme": {
        "radius": "4px",
        "radius-xs": "2px",
        "radius-sm": "3px",
        "radius-md": "4px",
        "radius-lg": "5px",
        "radius-surface": "0px",
        "font-sans": "Inter, system-ui, sans-serif",
        "font-heading": "Inter, system-ui, sans-serif",
        "font-mono": "JetBrains Mono, ui-monospace, monospace",
        "text-xs": "11px",
        "text-xs--line-height": "1.5",
        "text-sm": "12px",
        "text-sm--line-height": "1.5",
        "text-base": "14px",
        "text-base--line-height": "1.5",
        "text-lg": "16px",
        "text-lg--line-height": "1.2",
        "text-xl": "18px",
        "text-xl--line-height": "1.2",
        "text-2xl": "22px",
        "text-2xl--line-height": "1.2",
        "text-3xl": "30px",
        "text-3xl--line-height": "1.2"
      },
      "light": {
        "background": "#f4f2ee",
        "surface": "#faf9f7",
        "elevated-surface": "#ffffff",
        "foreground": "#1b1a1e",
        "muted-foreground": "#5f5b57",
        "subtle-foreground": "#8a857f",
        "border": "#e0dcd6",
        "primary": "#5b3fc4",
        "accent": "#f7f4ff",
        "success": "#0c6b43",
        "warning": "#7a5000",
        "danger": "#ad2f29",
        "info": "#15559e",
        "focus": "#5b3fc4",
        "disabled": "#b6b2ae",
        "card": "#faf9f7",
        "card-foreground": "#1b1a1e",
        "popover": "#ffffff",
        "popover-foreground": "#1b1a1e",
        "muted": "#f4f2ee",
        "sidebar": "#faf9f7",
        "sidebar-border": "#e0dcd6",
        "border-strong": "#8a857f",
        "input": "#e0dcd6",
        "primary-foreground": "#ffffff",
        "primary-hover": "#46309e",
        "link": "#5b3fc4",
        "accent-surface": "#f7f4ff",
        "accent-surface-hover": "#ede8fd",
        "selected": "#ded5fb",
        "selected-foreground": "#1b1a1e",
        "secondary": "#e0dcd6",
        "secondary-foreground": "#1b1a1e",
        "secondary-hover": "#b6b2ae",
        "ring": "#5b3fc4",
        "disabled-surface": "#f4f2ee",
        "skeleton": "#e0dcd6",
        "overlay": "rgba(0, 0, 0, 0.4)",
        "hatch": "#e0dcd6",
        "corner-mark": "#8a857f",
        "shadow-hairline": "rgba(0, 0, 0, 0.05)",
        "shadow-contact": "rgba(0, 0, 0, 0.08)",
        "success-surface": "rgba(12, 107, 67, 0.1)",
        "success-border": "rgba(12, 107, 67, 0.3)",
        "warning-surface": "rgba(122, 80, 0, 0.1)",
        "warning-border": "rgba(122, 80, 0, 0.3)",
        "danger-surface": "rgba(173, 47, 41, 0.1)",
        "danger-border": "rgba(173, 47, 41, 0.3)",
        "info-surface": "rgba(21, 85, 158, 0.1)",
        "info-border": "rgba(21, 85, 158, 0.3)",
        "danger-foreground": "#ffffff",
        "success-on-dark": "#5bd295",
        "warning-on-dark": "#efc05b",
        "danger-on-dark": "#f5807f",
        "info-on-dark": "#75c4fa",
        "danger-solid": "#ad2f29",
        "danger-solid-foreground": "#ffffff",
        "warning-solid": "#f2c230",
        "warning-solid-foreground": "#151411",
        "info-solid": "#2563b5",
        "info-solid-foreground": "#ffffff",
        "success-solid": "#1f7340",
        "success-solid-foreground": "#ffffff",
        "tape": "#000000",
        "code-comment": "#5f5b57",
        "code-keyword": "#15559e",
        "code-string": "#0c6b43",
        "code-constant": "#7a5000",
        "code-name": "#46309e",
        "chart-1": "#5b3fc4",
        "chart-2": "#0c6b43",
        "chart-3": "#7a5000",
        "chart-4": "#15559e",
        "chart-5": "#ad2f29",
        "accent-ink": "#46309e",
        "accent-foreground": "#1b1a1e",
        "destructive": "#ad2f29",
        "destructive-foreground": "#ffffff",
        "sidebar-foreground": "#1b1a1e",
        "sidebar-primary": "#5b3fc4",
        "sidebar-primary-foreground": "#ffffff",
        "sidebar-accent": "#f7f4ff",
        "sidebar-accent-foreground": "#1b1a1e",
        "sidebar-ring": "#5b3fc4",
        "log-surface": "#131217",
        "log-foreground": "#e0dcd6",
        "log-muted": "#8a857f",
        "syntax": {
          "comment": {
            "color": "#5f5b57",
            "font_style": "italic"
          },
          "keyword": {
            "color": "#6552b8"
          },
          "string": {
            "color": "#1c684f"
          },
          "number": {
            "color": "#854c01"
          },
          "title": {
            "color": "#2059aa"
          },
          "attribute": {
            "color": "#9b3c80"
          },
          "type": {
            "color": "#9b3c80"
          },
          "operator": {
            "color": "#1b1a1e"
          }
        }
      },
      "dark": {
        "background": "#211f1c",
        "surface": "#2d2b28",
        "elevated-surface": "#3a3834",
        "foreground": "#eeece9",
        "muted-foreground": "#aba9a5",
        "subtle-foreground": "#94928e",
        "border": "#494744",
        "primary": "#684bb5",
        "accent": "#2d2843",
        "success": "#5bd295",
        "warning": "#efc05b",
        "danger": "#f5807f",
        "info": "#75c4fa",
        "focus": "#a793f4",
        "disabled": "#494744",
        "card": "#2d2b28",
        "card-foreground": "#eeece9",
        "popover": "#3a3834",
        "popover-foreground": "#eeece9",
        "muted": "#3a3834",
        "sidebar": "#151411",
        "sidebar-border": "#494744",
        "border-strong": "#94928e",
        "input": "#494744",
        "primary-foreground": "#f7f5fe",
        "primary-hover": "#7458c3",
        "link": "#a793f4",
        "accent-surface": "#2d2843",
        "accent-surface-hover": "#3a3356",
        "selected": "#49406d",
        "selected-foreground": "#eeece9",
        "secondary": "#3a3834",
        "secondary-foreground": "#eeece9",
        "secondary-hover": "#494744",
        "ring": "#a793f4",
        "disabled-surface": "#2d2b28",
        "skeleton": "#3a3834",
        "overlay": "rgba(0, 0, 0, 0.6)",
        "hatch": "#3a3834",
        "corner-mark": "#94928e",
        "shadow-hairline": "rgba(0, 0, 0, 0.3)",
        "shadow-contact": "rgba(0, 0, 0, 0.4)",
        "success-surface": "rgba(91, 210, 149, 0.12)",
        "success-border": "rgba(91, 210, 149, 0.35)",
        "warning-surface": "rgba(239, 192, 91, 0.12)",
        "warning-border": "rgba(239, 192, 91, 0.35)",
        "danger-surface": "rgba(245, 128, 127, 0.12)",
        "danger-border": "rgba(245, 128, 127, 0.35)",
        "info-surface": "rgba(117, 196, 250, 0.12)",
        "info-border": "rgba(117, 196, 250, 0.35)",
        "danger-foreground": "#151411",
        "success-on-dark": "#5bd295",
        "warning-on-dark": "#efc05b",
        "danger-on-dark": "#f5807f",
        "info-on-dark": "#75c4fa",
        "danger-solid": "#ad2f29",
        "danger-solid-foreground": "#ffffff",
        "warning-solid": "#f2c230",
        "warning-solid-foreground": "#151411",
        "info-solid": "#2563b5",
        "info-solid-foreground": "#ffffff",
        "success-solid": "#1f7340",
        "success-solid-foreground": "#ffffff",
        "tape": "#000000",
        "code-comment": "#aba9a5",
        "code-keyword": "#75c4fa",
        "code-string": "#5bd295",
        "code-constant": "#efc05b",
        "code-name": "#ded5fb",
        "chart-1": "#a793f4",
        "chart-2": "#5bd295",
        "chart-3": "#efc05b",
        "chart-4": "#75c4fa",
        "chart-5": "#f5807f",
        "accent-ink": "#ded5fb",
        "accent-foreground": "#eeece9",
        "destructive": "#f5807f",
        "destructive-foreground": "#151411",
        "sidebar-foreground": "#eeece9",
        "sidebar-primary": "#684bb5",
        "sidebar-primary-foreground": "#f7f5fe",
        "sidebar-accent": "#2d2843",
        "sidebar-accent-foreground": "#eeece9",
        "sidebar-ring": "#a793f4",
        "log-surface": "#131217",
        "log-foreground": "#e0dcd6",
        "log-muted": "#8a857f",
        "syntax": {
          "comment": {
            "color": "#aba9a5",
            "font_style": "italic"
          },
          "keyword": {
            "color": "#c4b4f5"
          },
          "string": {
            "color": "#a7c97a"
          },
          "number": {
            "color": "#f1b27a"
          },
          "title": {
            "color": "#9bc2fb"
          },
          "attribute": {
            "color": "#eea7d6"
          },
          "type": {
            "color": "#eea7d6"
          },
          "operator": {
            "color": "#eeece9"
          }
        }
      }
    }
  },
  "accents": {
    "violet": {},
    "terracotta": {
      "light": {
        "primary": "#923b29",
        "accent": "#fcf1e9",
        "focus": "#923b29",
        "primary-hover": "#712a20",
        "link": "#923b29",
        "accent-surface": "#fcf1e9",
        "accent-surface-hover": "#f7dfce",
        "selected": "#edc4a8",
        "ring": "#923b29",
        "code-name": "#783100",
        "accent-ink": "#783100",
        "sidebar-primary": "#923b29",
        "sidebar-accent": "#fcf1e9",
        "sidebar-ring": "#923b29"
      },
      "dark": {
        "primary": "#9e412c",
        "accent": "#39231e",
        "focus": "#faab85",
        "primary-foreground": "#fef4f0",
        "primary-hover": "#b34d32",
        "link": "#faab85",
        "accent-surface": "#39231e",
        "accent-surface-hover": "#4c2e25",
        "selected": "#66382a",
        "ring": "#faab85",
        "code-name": "#f9d2be",
        "accent-ink": "#f9d2be",
        "sidebar-primary": "#9e412c",
        "sidebar-primary-foreground": "#fef4f0",
        "sidebar-accent": "#39231e",
        "sidebar-ring": "#faab85"
      }
    },
    "teal": {
      "light": {
        "primary": "#006165",
        "accent": "#e7f8f6",
        "focus": "#006165",
        "primary-hover": "#004950",
        "link": "#006165",
        "accent-surface": "#e7f8f6",
        "accent-surface-hover": "#ccf1e9",
        "selected": "#a3e1d7",
        "ring": "#006165",
        "code-name": "#00564e",
        "accent-ink": "#00564e",
        "sidebar-primary": "#006165",
        "sidebar-accent": "#e7f8f6",
        "sidebar-ring": "#006165"
      },
      "dark": {
        "primary": "#22c6b4",
        "accent": "#092f34",
        "focus": "#55e0cf",
        "primary-foreground": "#002723",
        "primary-hover": "#6cdeca",
        "link": "#55e0cf",
        "accent-surface": "#092f34",
        "accent-surface-hover": "#0e4043",
        "selected": "#105354",
        "ring": "#55e0cf",
        "code-name": "#b6e7e0",
        "accent-ink": "#b6e7e0",
        "sidebar-primary": "#22c6b4",
        "sidebar-primary-foreground": "#002723",
        "sidebar-accent": "#092f34",
        "sidebar-ring": "#55e0cf"
      }
    },
    "cobalt": {
      "light": {
        "primary": "#1647be",
        "accent": "#eef4ff",
        "focus": "#1647be",
        "primary-hover": "#103792",
        "link": "#1647be",
        "accent-surface": "#eef4ff",
        "accent-surface-hover": "#dae7ff",
        "selected": "#bacfff",
        "ring": "#1647be",
        "code-name": "#00449b",
        "accent-ink": "#00449b",
        "sidebar-primary": "#1647be",
        "sidebar-accent": "#eef4ff",
        "sidebar-ring": "#1647be"
      },
      "dark": {
        "primary": "#204bcc",
        "accent": "#172846",
        "focus": "#94baff",
        "primary-foreground": "#f2f7ff",
        "primary-hover": "#305fe0",
        "link": "#94baff",
        "accent-surface": "#172846",
        "accent-surface-hover": "#203964",
        "selected": "#284783",
        "ring": "#94baff",
        "code-name": "#c7ddfe",
        "accent-ink": "#c7ddfe",
        "sidebar-primary": "#204bcc",
        "sidebar-primary-foreground": "#f2f7ff",
        "sidebar-accent": "#172846",
        "sidebar-ring": "#94baff"
      }
    },
    "nocturne": {
      "light": {
        "background": "#f2f3f8",
        "surface": "#ffffff",
        "foreground": "#1b1c24",
        "muted-foreground": "#4d4954",
        "subtle-foreground": "#6a6572",
        "border": "#ded9e4",
        "primary": "#484d82",
        "accent": "#f3f5fb",
        "focus": "#484d82",
        "disabled": "#b1b2bb",
        "card": "#ffffff",
        "card-foreground": "#1b1c24",
        "popover-foreground": "#1b1c24",
        "muted": "#ebe7f0",
        "sidebar": "#ffffff",
        "sidebar-border": "#ded9e4",
        "border-strong": "#84858d",
        "input": "#ded9e4",
        "primary-hover": "#3f4380",
        "link": "#484d82",
        "accent-surface": "#f3f5fb",
        "accent-surface-hover": "#e8eaf7",
        "selected": "#d1d5e7",
        "selected-foreground": "#1b1c24",
        "secondary": "#dadce5",
        "secondary-foreground": "#1b1c24",
        "secondary-hover": "#b1b2bb",
        "ring": "#484d82",
        "disabled-surface": "#f1f2f8",
        "skeleton": "#dadce5",
        "hatch": "#dadce5",
        "corner-mark": "#84858d",
        "code-comment": "#4d4954",
        "code-name": "#3f4380",
        "accent-ink": "#3f4380",
        "accent-foreground": "#1b1c24",
        "sidebar-foreground": "#1b1c24",
        "sidebar-primary": "#484d82",
        "sidebar-accent": "#f3f5fb",
        "sidebar-accent-foreground": "#1b1c24",
        "sidebar-ring": "#484d82",
        "syntax": {
          "comment": {
            "color": "#4d4954",
            "font_style": "italic"
          },
          "keyword": {
            "color": "#6552b8"
          },
          "string": {
            "color": "#1c684f"
          },
          "number": {
            "color": "#854c01"
          },
          "title": {
            "color": "#2059aa"
          },
          "attribute": {
            "color": "#9b3c80"
          },
          "type": {
            "color": "#9b3c80"
          },
          "operator": {
            "color": "#1b1c24"
          }
        }
      },
      "dark": {
        "background": "#161826",
        "surface": "#232532",
        "elevated-surface": "#292b31",
        "foreground": "#e9e9ed",
        "muted-foreground": "#9a9aa6",
        "subtle-foreground": "#74747f",
        "border": "#3f424d",
        "primary": "#4c518f",
        "accent": "#272a3d",
        "focus": "#b4bce7",
        "disabled": "#454752",
        "card": "#232532",
        "card-foreground": "#e9e9ed",
        "popover": "#292b31",
        "popover-foreground": "#e9e9ed",
        "muted": "#292b31",
        "sidebar": "#0d0e1b",
        "sidebar-border": "#3f424d",
        "border-strong": "#8f919f",
        "input": "#3f424d",
        "primary-hover": "#60669d",
        "link": "#b4bce7",
        "accent-surface": "#272a3d",
        "accent-surface-hover": "#32364f",
        "selected": "#42455c",
        "selected-foreground": "#e9e9ed",
        "secondary": "#363743",
        "secondary-foreground": "#e9e9ed",
        "secondary-hover": "#454752",
        "ring": "#b4bce7",
        "disabled-surface": "#292b35",
        "skeleton": "#363743",
        "hatch": "#363743",
        "corner-mark": "#8f919f",
        "code-comment": "#9a9aa6",
        "code-name": "#d5d9f0",
        "accent-ink": "#d5d9f0",
        "accent-foreground": "#e9e9ed",
        "sidebar-foreground": "#e9e9ed",
        "sidebar-primary": "#4c518f",
        "sidebar-accent": "#272a3d",
        "sidebar-accent-foreground": "#e9e9ed",
        "sidebar-ring": "#b4bce7",
        "syntax": {
          "comment": {
            "color": "#9a9aa6",
            "font_style": "italic"
          },
          "keyword": {
            "color": "#c4b4f5"
          },
          "string": {
            "color": "#a7c97a"
          },
          "number": {
            "color": "#f1b27a"
          },
          "title": {
            "color": "#9bc2fb"
          },
          "attribute": {
            "color": "#eea7d6"
          },
          "type": {
            "color": "#eea7d6"
          },
          "operator": {
            "color": "#e9e9ed"
          }
        }
      }
    },
    "tangerine": {
      "light": {
        "primary": "#ff8a1f",
        "accent": "#fdf3eb",
        "focus": "#893800",
        "primary-foreground": "#1b1a1e",
        "primary-hover": "#f57415",
        "link": "#893800",
        "accent-surface": "#fdf3eb",
        "accent-surface-hover": "#fce7d6",
        "selected": "#ffc698",
        "ring": "#893800",
        "code-name": "#6d3d02",
        "accent-ink": "#6d3d02",
        "sidebar-primary": "#ff8a1f",
        "sidebar-primary-foreground": "#1b1a1e",
        "sidebar-accent": "#fdf3eb",
        "sidebar-ring": "#893800"
      },
      "dark": {
        "primary": "#ff8a1f",
        "accent": "#362718",
        "focus": "#ffb57b",
        "primary-foreground": "#1b1a1e",
        "primary-hover": "#ffac60",
        "link": "#ffb57b",
        "accent-surface": "#362718",
        "accent-surface-hover": "#47311c",
        "selected": "#633816",
        "ring": "#ffb57b",
        "code-name": "#f8d3b3",
        "accent-ink": "#f8d3b3",
        "sidebar-primary": "#ff8a1f",
        "sidebar-primary-foreground": "#1b1a1e",
        "sidebar-accent": "#362718",
        "sidebar-ring": "#ffb57b"
      }
    },
    "red": {
      "light": {
        "primary": "#c92a10",
        "accent": "#f5ede6",
        "focus": "#a8220b",
        "primary-hover": "#ab220b",
        "link": "#ad220a",
        "accent-surface": "#f5ede6",
        "accent-surface-hover": "#ece1d7",
        "selected": "#f5d1c6",
        "selected-foreground": "#5c1104",
        "ring": "#c92a10",
        "code-name": "#661b0c",
        "accent-ink": "#661b0c",
        "sidebar-primary": "#c92a10",
        "sidebar-accent": "#f5ede6",
        "sidebar-ring": "#a8220b"
      },
      "dark": {
        "primary": "#d12b10",
        "accent": "#2b140e",
        "focus": "#ff8566",
        "primary-foreground": "#ffffff",
        "primary-hover": "#d8351b",
        "link": "#ff8a70",
        "accent-surface": "#2b140e",
        "accent-surface-hover": "#381a12",
        "selected": "#60261e",
        "selected-foreground": "#ffe4dc",
        "ring": "#f26444",
        "code-name": "#e8a28e",
        "accent-ink": "#e8a28e",
        "sidebar-primary": "#d12b10",
        "sidebar-primary-foreground": "#ffffff",
        "sidebar-accent": "#2b140e",
        "sidebar-ring": "#ff8566"
      }
    },
    "gold": {
      "light": {
        "primary": "#f2c438",
        "accent": "#fff9e6",
        "focus": "#735000",
        "primary-foreground": "#1b1a1e",
        "primary-hover": "#e7af17",
        "link": "#735000",
        "accent-surface": "#fff9e6",
        "accent-surface-hover": "#fae9b1",
        "selected": "#f1d481",
        "ring": "#735000",
        "code-name": "#654700",
        "accent-ink": "#654700",
        "sidebar-primary": "#f2c438",
        "sidebar-primary-foreground": "#1b1a1e",
        "sidebar-accent": "#fff9e6",
        "sidebar-ring": "#735000"
      },
      "dark": {
        "primary": "#f2c438",
        "accent": "#292418",
        "focus": "#ffd45c",
        "primary-foreground": "#1b1a1e",
        "primary-hover": "#ffda66",
        "link": "#ffd45c",
        "accent-surface": "#292418",
        "accent-surface-hover": "#372d19",
        "selected": "#473100",
        "ring": "#ffd45c",
        "code-name": "#f4dfa0",
        "accent-ink": "#f4dfa0",
        "sidebar-primary": "#f2c438",
        "sidebar-primary-foreground": "#1b1a1e",
        "sidebar-accent": "#292418",
        "sidebar-ring": "#ffd45c"
      }
    },
    "lime": {
      "light": {
        "primary": "#b8f536",
        "accent": "#f4fbdc",
        "focus": "#405e09",
        "primary-foreground": "#1b1a1e",
        "primary-hover": "#a1df16",
        "link": "#405e09",
        "accent-surface": "#f4fbdc",
        "accent-surface-hover": "#e5f5bc",
        "selected": "#c7e883",
        "ring": "#405e09",
        "code-name": "#3f5300",
        "accent-ink": "#3f5300",
        "sidebar-primary": "#b8f536",
        "sidebar-primary-foreground": "#1b1a1e",
        "sidebar-accent": "#f4fbdc",
        "sidebar-ring": "#405e09"
      },
      "dark": {
        "primary": "#b8f536",
        "accent": "#2b3418",
        "focus": "#c5fa69",
        "primary-foreground": "#1b1a1e",
        "primary-hover": "#ceff70",
        "link": "#c5fa69",
        "accent-surface": "#2b3418",
        "accent-surface-hover": "#37441e",
        "selected": "#435521",
        "ring": "#c5fa69",
        "code-name": "#cee999",
        "accent-ink": "#cee999",
        "sidebar-primary": "#b8f536",
        "sidebar-primary-foreground": "#1b1a1e",
        "sidebar-accent": "#2b3418",
        "sidebar-ring": "#c5fa69"
      }
    },
    "plum": {
      "light": {
        "primary": "#81255f",
        "accent": "#fbf0f3",
        "focus": "#81255f",
        "primary-hover": "#631943",
        "link": "#81255f",
        "accent-surface": "#fbf0f3",
        "accent-surface-hover": "#f5dce5",
        "selected": "#eebdd3",
        "ring": "#81255f",
        "code-name": "#74285f",
        "accent-ink": "#74285f",
        "sidebar-primary": "#81255f",
        "sidebar-accent": "#fbf0f3",
        "sidebar-ring": "#81255f"
      },
      "dark": {
        "primary": "#db89b4",
        "accent": "#351e30",
        "focus": "#f4a5cc",
        "primary-foreground": "#350d2a",
        "primary-hover": "#efadcf",
        "link": "#f4a5cc",
        "accent-surface": "#351e30",
        "accent-surface-hover": "#482841",
        "selected": "#613153",
        "ring": "#f4a5cc",
        "code-name": "#f7cce7",
        "accent-ink": "#f7cce7",
        "sidebar-primary": "#db89b4",
        "sidebar-primary-foreground": "#350d2a",
        "sidebar-accent": "#351e30",
        "sidebar-ring": "#f4a5cc"
      }
    },
    "stone": {
      "light": {
        "primary": "#514436",
        "accent": "#ede9e2",
        "focus": "#584a3c",
        "primary-hover": "#3b3028",
        "link": "#584a3c",
        "accent-surface": "#ede9e2",
        "accent-surface-hover": "#e4dfd7",
        "selected": "#d8ccbb",
        "ring": "#584a3c",
        "code-name": "#4e4a43",
        "accent-ink": "#4e4a43",
        "sidebar-primary": "#514436",
        "sidebar-accent": "#ede9e2",
        "sidebar-ring": "#584a3c"
      },
      "dark": {
        "primary": "#dccab5",
        "accent": "#3a342e",
        "focus": "#d3c1ad",
        "primary-foreground": "#1b1a1e",
        "primary-hover": "#f0e3d3",
        "link": "#d3c1ad",
        "accent-surface": "#3a342e",
        "accent-surface-hover": "#443f37",
        "selected": "#584837",
        "ring": "#d3c1ad",
        "code-name": "#dfdad4",
        "accent-ink": "#dfdad4",
        "sidebar-primary": "#dccab5",
        "sidebar-primary-foreground": "#1b1a1e",
        "sidebar-accent": "#3a342e",
        "sidebar-ring": "#d3c1ad"
      }
    },
    "steel": {
      "light": {
        "primary": "#2b4e6a",
        "accent": "#e5ecf3",
        "focus": "#305473",
        "primary-hover": "#1e354c",
        "link": "#305473",
        "accent-surface": "#e5ecf3",
        "accent-surface-hover": "#dae2ec",
        "selected": "#bfd5e6",
        "ring": "#305473",
        "code-name": "#3e4c5a",
        "accent-ink": "#3e4c5a",
        "sidebar-primary": "#2b4e6a",
        "sidebar-accent": "#e5ecf3",
        "sidebar-ring": "#305473"
      },
      "dark": {
        "primary": "#375a78",
        "accent": "#2a343e",
        "focus": "#a4c9e7",
        "primary-foreground": "#f5f6f8",
        "primary-hover": "#466d8d",
        "link": "#a4c9e7",
        "accent-surface": "#2a343e",
        "accent-surface-hover": "#333e4b",
        "selected": "#304c64",
        "ring": "#a4c9e7",
        "code-name": "#d1dce8",
        "accent-ink": "#d1dce8",
        "sidebar-primary": "#375a78",
        "sidebar-primary-foreground": "#f5f6f8",
        "sidebar-accent": "#2a343e",
        "sidebar-ring": "#a4c9e7"
      }
    },
    "snes": {
      "light": {
        "background": "#e8e5db",
        "surface": "#f0ede3",
        "elevated-surface": "#f6f3ea",
        "foreground": "#2a2822",
        "muted-foreground": "#63605a",
        "subtle-foreground": "#7a766e",
        "border": "#cfcbbe",
        "primary": "#5a3bb5",
        "accent": "#eceaf0",
        "focus": "#5a3bb5",
        "disabled": "#b8b5ab",
        "card": "#f0ede3",
        "card-foreground": "#2a2822",
        "popover": "#f6f3ea",
        "popover-foreground": "#2a2822",
        "muted": "#e6e3d8",
        "sidebar": "#f0ede3",
        "sidebar-border": "#cfcbbe",
        "border-strong": "#7a766c",
        "input": "#cfcbbe",
        "primary-hover": "#462cad",
        "link": "#5a3bb5",
        "accent-surface": "#eceaf0",
        "accent-surface-hover": "#dedbe4",
        "selected": "#cfcdd8",
        "selected-foreground": "#2a2822",
        "secondary": "#dcdfd8",
        "secondary-foreground": "#2a2822",
        "secondary-hover": "#b8b5ab",
        "ring": "#5a3bb5",
        "disabled-surface": "#e8e5db",
        "skeleton": "#dcdfd8",
        "hatch": "#dcdfd8",
        "corner-mark": "#7a766c",
        "code-comment": "#63605a",
        "code-name": "#462cad",
        "accent-ink": "#462cad",
        "accent-foreground": "#2a2822",
        "sidebar-foreground": "#2a2822",
        "sidebar-primary": "#5a3bb5",
        "sidebar-accent": "#eceaf0",
        "sidebar-accent-foreground": "#2a2822",
        "sidebar-ring": "#5a3bb5",
        "syntax": {
          "comment": {
            "color": "#63605a",
            "font_style": "italic"
          },
          "keyword": {
            "color": "#6552b8"
          },
          "string": {
            "color": "#1c684f"
          },
          "number": {
            "color": "#854c01"
          },
          "title": {
            "color": "#2059aa"
          },
          "attribute": {
            "color": "#9b3c80"
          },
          "type": {
            "color": "#9b3c80"
          },
          "operator": {
            "color": "#2a2822"
          }
        }
      },
      "dark": {
        "background": "#292824",
        "surface": "#32312c",
        "elevated-surface": "#3a3933",
        "foreground": "#e7e3d8",
        "muted-foreground": "#bcb8ad",
        "subtle-foreground": "#aaa598",
        "border": "#555249",
        "primary": "#b5a1ee",
        "accent": "#262047",
        "focus": "#a99bea",
        "disabled": "#48463f",
        "card": "#32312c",
        "card-foreground": "#e7e3d8",
        "popover": "#3a3933",
        "popover-foreground": "#e7e3d8",
        "muted": "#3b3a34",
        "sidebar": "#24231f",
        "sidebar-border": "#555249",
        "border-strong": "#999385",
        "input": "#555249",
        "primary-foreground": "#211733",
        "primary-hover": "#c5b4f4",
        "link": "#a99bea",
        "accent-surface": "#262047",
        "accent-surface-hover": "#322a5c",
        "selected": "#3e3a55",
        "selected-foreground": "#e7e3d8",
        "secondary": "#3b3a34",
        "secondary-foreground": "#e7e3d8",
        "secondary-hover": "#48463f",
        "ring": "#a99bea",
        "disabled-surface": "#32312c",
        "skeleton": "#3b3a34",
        "hatch": "#3b3a34",
        "corner-mark": "#999385",
        "code-comment": "#bcb8ad",
        "code-name": "#cfcdd8",
        "accent-ink": "#cfcdd8",
        "accent-foreground": "#e7e3d8",
        "sidebar-foreground": "#e7e3d8",
        "sidebar-primary": "#b5a1ee",
        "sidebar-primary-foreground": "#211733",
        "sidebar-accent": "#262047",
        "sidebar-accent-foreground": "#e7e3d8",
        "sidebar-ring": "#a99bea",
        "syntax": {
          "comment": {
            "color": "#bcb8ad",
            "font_style": "italic"
          },
          "keyword": {
            "color": "#c4b4f5"
          },
          "string": {
            "color": "#a7c97a"
          },
          "number": {
            "color": "#f1b27a"
          },
          "title": {
            "color": "#9bc2fb"
          },
          "attribute": {
            "color": "#eea7d6"
          },
          "type": {
            "color": "#eea7d6"
          },
          "operator": {
            "color": "#e7e3d8"
          }
        }
      }
    },
    "pine": {
      "light": {
        "primary": "#0b3d3b",
        "accent": "#e8f3de",
        "focus": "#0b3d3b",
        "primary-hover": "#155843",
        "link": "#0b3d3b",
        "accent-surface": "#e8f3de",
        "accent-surface-hover": "#dcedcf",
        "selected": "#bfdba3",
        "ring": "#0b3d3b",
        "code-name": "#16524b",
        "accent-ink": "#16524b",
        "sidebar-primary": "#0b3d3b",
        "sidebar-accent": "#e8f3de",
        "sidebar-ring": "#0b3d3b"
      },
      "dark": {
        "primary": "#a7c97a",
        "accent": "#17392e",
        "focus": "#c2dca0",
        "primary-foreground": "#1b1a1e",
        "primary-hover": "#bde294",
        "link": "#c2dca0",
        "accent-surface": "#17392e",
        "accent-surface-hover": "#214a38",
        "selected": "#225844",
        "ring": "#c2dca0",
        "code-name": "#c8e0b4",
        "accent-ink": "#c8e0b4",
        "sidebar-primary": "#a7c97a",
        "sidebar-primary-foreground": "#1b1a1e",
        "sidebar-accent": "#17392e",
        "sidebar-ring": "#c2dca0"
      }
    },
    "blueprint": {
      "light": {
        "background": "#e9e9e1",
        "surface": "#f1f1eb",
        "elevated-surface": "#f8f8f3",
        "foreground": "#243b53",
        "muted-foreground": "#4a6076",
        "subtle-foreground": "#53697e",
        "border": "#9fb0c2",
        "primary": "#295e9c",
        "accent": "#e1e9f0",
        "success": "#2a6b52",
        "warning": "#7f5412",
        "danger": "#a03a3a",
        "info": "#295e9c",
        "focus": "#295e9c",
        "disabled": "#9fb0c2",
        "card": "#f1f1eb",
        "card-foreground": "#243b53",
        "popover": "#f8f8f3",
        "popover-foreground": "#243b53",
        "muted": "#dddfd8",
        "sidebar": "#f1f1eb",
        "sidebar-border": "#9fb0c2",
        "border-strong": "#70829a",
        "input": "#70829a",
        "primary-foreground": "#f8f8f3",
        "primary-hover": "#1d4977",
        "link": "#295e9c",
        "accent-surface": "#e1e9f0",
        "accent-surface-hover": "#cfd9e2",
        "selected": "#b6cee2",
        "selected-foreground": "#243b53",
        "secondary": "#dddfd8",
        "secondary-foreground": "#243b53",
        "secondary-hover": "#c8d2dd",
        "ring": "#295e9c",
        "disabled-surface": "#e9e9e1",
        "skeleton": "#c8d2dd",
        "overlay": "rgba(36, 59, 83, 0.4)",
        "hatch": "#c8d2dd",
        "corner-mark": "#70829a",
        "shadow-hairline": "rgba(0, 0, 0, 0)",
        "success-surface": "rgba(42, 107, 82, 0.12)",
        "success-border": "rgba(42, 107, 82, 0.35)",
        "warning-surface": "rgba(127, 84, 18, 0.12)",
        "warning-border": "rgba(127, 84, 18, 0.35)",
        "danger-surface": "rgba(160, 58, 58, 0.12)",
        "danger-border": "rgba(160, 58, 58, 0.35)",
        "info-surface": "rgba(41, 94, 156, 0.12)",
        "info-border": "rgba(41, 94, 156, 0.35)",
        "code-comment": "#4a6076",
        "code-keyword": "#295e9c",
        "code-string": "#2a6b52",
        "code-constant": "#7f5412",
        "code-name": "#00449b",
        "accent-ink": "#00449b",
        "accent-foreground": "#243b53",
        "destructive": "#a03a3a",
        "sidebar-foreground": "#243b53",
        "sidebar-primary": "#295e9c",
        "sidebar-primary-foreground": "#f8f8f3",
        "sidebar-accent": "#e1e9f0",
        "sidebar-accent-foreground": "#243b53",
        "sidebar-ring": "#295e9c",
        "syntax": {
          "comment": {
            "color": "#4a6076",
            "font_style": "italic"
          },
          "keyword": {
            "color": "#6552b8"
          },
          "string": {
            "color": "#1c684f"
          },
          "number": {
            "color": "#854c01"
          },
          "title": {
            "color": "#2059aa"
          },
          "attribute": {
            "color": "#9b3c80"
          },
          "type": {
            "color": "#9b3c80"
          },
          "operator": {
            "color": "#243b53"
          }
        }
      },
      "dark": {
        "background": "#192a41",
        "surface": "#1d2e46",
        "elevated-surface": "#263a53",
        "foreground": "#d8e4f0",
        "muted-foreground": "#91a9c1",
        "subtle-foreground": "#7f97b1",
        "border": "#4a6282",
        "primary": "#79aeec",
        "accent": "#1b3451",
        "success": "#81c5ae",
        "warning": "#e5c078",
        "danger": "#e59494",
        "info": "#79aeec",
        "focus": "#79aeec",
        "disabled": "#4a6282",
        "card": "#1d2e46",
        "card-foreground": "#d8e4f0",
        "popover": "#263a53",
        "popover-foreground": "#d8e4f0",
        "muted": "#142338",
        "sidebar": "#1d2e46",
        "sidebar-border": "#4a6282",
        "border-strong": "#7088a4",
        "input": "#7088a4",
        "primary-foreground": "#142338",
        "primary-hover": "#a1cdf9",
        "link": "#79aeec",
        "accent-surface": "#1b3451",
        "accent-surface-hover": "#2b4668",
        "selected": "#30537c",
        "selected-foreground": "#d8e4f0",
        "secondary": "#263a53",
        "secondary-foreground": "#d8e4f0",
        "secondary-hover": "#344962",
        "ring": "#79aeec",
        "disabled-surface": "#1d2e46",
        "skeleton": "#344962",
        "overlay": "rgba(10, 18, 30, 0.6)",
        "hatch": "#344962",
        "corner-mark": "#7088a4",
        "shadow-hairline": "rgba(0, 0, 0, 0)",
        "success-surface": "rgba(129, 197, 174, 0.12)",
        "success-border": "rgba(129, 197, 174, 0.35)",
        "warning-surface": "rgba(229, 192, 120, 0.12)",
        "warning-border": "rgba(229, 192, 120, 0.35)",
        "danger-surface": "rgba(229, 148, 148, 0.12)",
        "danger-border": "rgba(229, 148, 148, 0.35)",
        "info-surface": "rgba(121, 174, 236, 0.12)",
        "info-border": "rgba(121, 174, 236, 0.35)",
        "code-comment": "#91a9c1",
        "code-keyword": "#79aeec",
        "code-string": "#81c5ae",
        "code-constant": "#e5c078",
        "code-name": "#c7ddfe",
        "accent-ink": "#c7ddfe",
        "accent-foreground": "#d8e4f0",
        "destructive": "#e59494",
        "sidebar-foreground": "#d8e4f0",
        "sidebar-primary": "#79aeec",
        "sidebar-primary-foreground": "#142338",
        "sidebar-accent": "#1b3451",
        "sidebar-accent-foreground": "#d8e4f0",
        "sidebar-ring": "#79aeec",
        "syntax": {
          "comment": {
            "color": "#91a9c1",
            "font_style": "italic"
          },
          "keyword": {
            "color": "#c4b4f5"
          },
          "string": {
            "color": "#a7c97a"
          },
          "number": {
            "color": "#f1b27a"
          },
          "title": {
            "color": "#9bc2fb"
          },
          "attribute": {
            "color": "#eea7d6"
          },
          "type": {
            "color": "#eea7d6"
          },
          "operator": {
            "color": "#d8e4f0"
          }
        }
      }
    },
    "aresta": {
      "light": {
        "primary": "#0066d6",
        "accent": "#eaf3ff",
        "focus": "#0056b8",
        "primary-hover": "#0055b3",
        "link": "#0056b8",
        "accent-surface": "#eaf3ff",
        "accent-surface-hover": "#d6e8ff",
        "selected": "#b3d7ff",
        "ring": "#0056b8",
        "code-name": "#004ea8",
        "accent-ink": "#004ea8",
        "sidebar-primary": "#0066d6",
        "sidebar-accent": "#eaf3ff",
        "sidebar-ring": "#0056b8"
      },
      "dark": {
        "primary": "#0a6fd9",
        "accent": "#13263d",
        "focus": "#62afff",
        "primary-foreground": "#ffffff",
        "primary-hover": "#0862c4",
        "link": "#62afff",
        "accent-surface": "#13263d",
        "accent-surface-hover": "#1a3352",
        "selected": "#1f3d63",
        "ring": "#62afff",
        "code-name": "#a6ceff",
        "accent-ink": "#a6ceff",
        "sidebar-primary": "#0a6fd9",
        "sidebar-primary-foreground": "#ffffff",
        "sidebar-accent": "#13263d",
        "sidebar-ring": "#62afff"
      }
    },
    "noren": {
      "light": {
        "primary": "#514436",
        "accent": "#e6e0d5",
        "focus": "#584a3c",
        "primary-hover": "#3b3028",
        "link": "#584a3c",
        "accent-surface": "#e6e0d5",
        "accent-surface-hover": "#ddd6c8",
        "selected": "#d8ccbb",
        "ring": "#584a3c",
        "code-name": "#4e4a43",
        "accent-ink": "#4e4a43",
        "sidebar-primary": "#514436",
        "sidebar-accent": "#e6e0d5",
        "sidebar-ring": "#584a3c"
      },
      "dark": {
        "primary": "#375a78",
        "accent": "#27374a",
        "danger": "#f57993",
        "focus": "#a4c9e7",
        "primary-foreground": "#f5f6f8",
        "primary-hover": "#466d8d",
        "link": "#a4c9e7",
        "accent-surface": "#27374a",
        "accent-surface-hover": "#30445b",
        "selected": "#304c64",
        "ring": "#a4c9e7",
        "danger-surface": "#3a222a",
        "danger-border": "rgba(245, 121, 147, 0.3)",
        "code-name": "#d1dce8",
        "accent-ink": "#d1dce8",
        "destructive": "#f57993",
        "sidebar-primary": "#375a78",
        "sidebar-primary-foreground": "#f5f6f8",
        "sidebar-accent": "#27374a",
        "sidebar-ring": "#a4c9e7"
      }
    }
  },
  "neutrals": {
    "zinc": {
      "light": {
        "background": "#f4f4f5",
        "surface": "#fafafa",
        "foreground": "#18181b",
        "muted-foreground": "#52525b",
        "subtle-foreground": "#71717a",
        "border": "#e4e4e7",
        "disabled": "#a1a1aa",
        "card": "#fafafa",
        "card-foreground": "#18181b",
        "popover-foreground": "#18181b",
        "muted": "#e4e4e7",
        "sidebar": "#fafafa",
        "sidebar-border": "#e4e4e7",
        "border-strong": "#8a8a93",
        "input": "#e4e4e7",
        "selected-foreground": "#18181b",
        "secondary": "#e4e4e7",
        "secondary-foreground": "#18181b",
        "secondary-hover": "#d4d4d8",
        "disabled-surface": "#f4f4f5",
        "skeleton": "#e4e4e7",
        "hatch": "#e4e4e7",
        "corner-mark": "#8a8a93",
        "code-comment": "#52525b",
        "accent-foreground": "#18181b",
        "sidebar-foreground": "#18181b",
        "sidebar-accent-foreground": "#18181b",
        "syntax": {
          "comment": {
            "color": "#52525b",
            "font_style": "italic"
          },
          "keyword": {
            "color": "#6552b8"
          },
          "string": {
            "color": "#1c684f"
          },
          "number": {
            "color": "#854c01"
          },
          "title": {
            "color": "#2059aa"
          },
          "attribute": {
            "color": "#9b3c80"
          },
          "type": {
            "color": "#9b3c80"
          },
          "operator": {
            "color": "#18181b"
          }
        }
      },
      "dark": {
        "background": "#09090b",
        "surface": "#111113",
        "elevated-surface": "#18181b",
        "foreground": "#fafafa",
        "muted-foreground": "#a1a1aa",
        "subtle-foreground": "#8b8b94",
        "border": "#27272a",
        "disabled": "#3f3f46",
        "card": "#111113",
        "card-foreground": "#fafafa",
        "popover": "#18181b",
        "popover-foreground": "#fafafa",
        "muted": "#1c1c1f",
        "sidebar": "#050506",
        "sidebar-border": "#27272a",
        "border-strong": "#6b6b75",
        "input": "#27272a",
        "selected-foreground": "#fafafa",
        "secondary": "#1c1c1f",
        "secondary-foreground": "#fafafa",
        "secondary-hover": "#27272a",
        "disabled-surface": "#111113",
        "skeleton": "#1c1c1f",
        "hatch": "#1c1c1f",
        "corner-mark": "#6b6b75",
        "code-comment": "#a1a1aa",
        "accent-foreground": "#fafafa",
        "sidebar-foreground": "#fafafa",
        "sidebar-accent-foreground": "#fafafa",
        "syntax": {
          "comment": {
            "color": "#a1a1aa",
            "font_style": "italic"
          },
          "keyword": {
            "color": "#c4b4f5"
          },
          "string": {
            "color": "#a7c97a"
          },
          "number": {
            "color": "#f1b27a"
          },
          "title": {
            "color": "#9bc2fb"
          },
          "attribute": {
            "color": "#eea7d6"
          },
          "type": {
            "color": "#eea7d6"
          },
          "operator": {
            "color": "#fafafa"
          }
        }
      }
    },
    "snes": {
      "light": {
        "background": "#e8e5db",
        "surface": "#f0ede3",
        "elevated-surface": "#f6f3ea",
        "foreground": "#2a2822",
        "muted-foreground": "#63605a",
        "subtle-foreground": "#7a766e",
        "border": "#cfcbbe",
        "disabled": "#b8b5ab",
        "card": "#f0ede3",
        "card-foreground": "#2a2822",
        "popover": "#f6f3ea",
        "popover-foreground": "#2a2822",
        "muted": "#e6e3d8",
        "sidebar": "#f0ede3",
        "sidebar-border": "#cfcbbe",
        "border-strong": "#7a766c",
        "input": "#cfcbbe",
        "selected-foreground": "#2a2822",
        "secondary": "#dcdfd8",
        "secondary-foreground": "#2a2822",
        "secondary-hover": "#b8b5ab",
        "disabled-surface": "#e8e5db",
        "skeleton": "#dcdfd8",
        "hatch": "#dcdfd8",
        "corner-mark": "#7a766c",
        "code-comment": "#63605a",
        "accent-foreground": "#2a2822",
        "sidebar-foreground": "#2a2822",
        "sidebar-accent-foreground": "#2a2822",
        "syntax": {
          "comment": {
            "color": "#63605a",
            "font_style": "italic"
          },
          "keyword": {
            "color": "#6552b8"
          },
          "string": {
            "color": "#1c684f"
          },
          "number": {
            "color": "#854c01"
          },
          "title": {
            "color": "#2059aa"
          },
          "attribute": {
            "color": "#9b3c80"
          },
          "type": {
            "color": "#9b3c80"
          },
          "operator": {
            "color": "#2a2822"
          }
        }
      },
      "dark": {
        "background": "#292824",
        "surface": "#32312c",
        "elevated-surface": "#383731",
        "foreground": "#e7e3d8",
        "muted-foreground": "#bcb8ad",
        "subtle-foreground": "#aaa598",
        "border": "#555249",
        "disabled": "#48463f",
        "card": "#32312c",
        "card-foreground": "#e7e3d8",
        "popover": "#383731",
        "popover-foreground": "#e7e3d8",
        "muted": "#3b3a34",
        "sidebar": "#24231f",
        "sidebar-border": "#555249",
        "border-strong": "#999385",
        "input": "#555249",
        "selected-foreground": "#e7e3d8",
        "secondary": "#3b3a34",
        "secondary-foreground": "#e7e3d8",
        "secondary-hover": "#48463f",
        "disabled-surface": "#32312c",
        "skeleton": "#3b3a34",
        "hatch": "#3b3a34",
        "corner-mark": "#999385",
        "code-comment": "#bcb8ad",
        "accent-foreground": "#e7e3d8",
        "sidebar-foreground": "#e7e3d8",
        "sidebar-accent-foreground": "#e7e3d8",
        "syntax": {
          "comment": {
            "color": "#bcb8ad",
            "font_style": "italic"
          },
          "keyword": {
            "color": "#c4b4f5"
          },
          "string": {
            "color": "#a7c97a"
          },
          "number": {
            "color": "#f1b27a"
          },
          "title": {
            "color": "#9bc2fb"
          },
          "attribute": {
            "color": "#eea7d6"
          },
          "type": {
            "color": "#eea7d6"
          },
          "operator": {
            "color": "#e7e3d8"
          }
        }
      }
    },
    "polygon": {
      "light": {
        "background": "#dfe1e6",
        "surface": "#eaecef",
        "elevated-surface": "#f4f5f8",
        "foreground": "#1b1e26",
        "muted-foreground": "#4d5362",
        "subtle-foreground": "#656b7b",
        "border": "#b8bdc8",
        "disabled": "#a9aeb9",
        "card": "#eaecef",
        "card-foreground": "#1b1e26",
        "popover": "#f4f5f8",
        "popover-foreground": "#1b1e26",
        "muted": "#dcdfe5",
        "sidebar": "#e5e7ec",
        "sidebar-border": "#b8bdc8",
        "border-strong": "#686e7d",
        "input": "#b8bdc8",
        "selected-foreground": "#1b1e26",
        "secondary": "#d6d9e0",
        "secondary-foreground": "#1b1e26",
        "secondary-hover": "#c6cad3",
        "disabled-surface": "#dfe1e6",
        "skeleton": "#d6d9e0",
        "hatch": "#d6d9e0",
        "corner-mark": "#686e7d",
        "code-comment": "#4d5362",
        "accent-foreground": "#1b1e26",
        "sidebar-foreground": "#1b1e26",
        "sidebar-accent-foreground": "#1b1e26",
        "syntax": {
          "comment": {
            "color": "#4d5362",
            "font_style": "italic"
          },
          "keyword": {
            "color": "#6552b8"
          },
          "string": {
            "color": "#1c684f"
          },
          "number": {
            "color": "#854c01"
          },
          "title": {
            "color": "#2059aa"
          },
          "attribute": {
            "color": "#9b3c80"
          },
          "type": {
            "color": "#9b3c80"
          },
          "operator": {
            "color": "#1b1e26"
          }
        }
      },
      "dark": {
        "background": "#181a20",
        "surface": "#21242c",
        "elevated-surface": "#2a2e38",
        "foreground": "#e4e7ef",
        "muted-foreground": "#a6adbe",
        "subtle-foreground": "#8a91a4",
        "border": "#3e4352",
        "disabled": "#3e4352",
        "card": "#21242c",
        "card-foreground": "#e4e7ef",
        "popover": "#2a2e38",
        "popover-foreground": "#e4e7ef",
        "muted": "#262a33",
        "sidebar": "#121419",
        "sidebar-border": "#3e4352",
        "border-strong": "#858c9f",
        "input": "#3e4352",
        "selected-foreground": "#e4e7ef",
        "secondary": "#2a2e38",
        "secondary-foreground": "#e4e7ef",
        "secondary-hover": "#343947",
        "disabled-surface": "#21242c",
        "skeleton": "#2a2e38",
        "hatch": "#2a2e38",
        "corner-mark": "#858c9f",
        "code-comment": "#a6adbe",
        "accent-foreground": "#e4e7ef",
        "sidebar-foreground": "#e4e7ef",
        "sidebar-accent-foreground": "#e4e7ef",
        "syntax": {
          "comment": {
            "color": "#a6adbe",
            "font_style": "italic"
          },
          "keyword": {
            "color": "#c4b4f5"
          },
          "string": {
            "color": "#a7c97a"
          },
          "number": {
            "color": "#f1b27a"
          },
          "title": {
            "color": "#9bc2fb"
          },
          "attribute": {
            "color": "#eea7d6"
          },
          "type": {
            "color": "#eea7d6"
          },
          "operator": {
            "color": "#e4e7ef"
          }
        }
      }
    },
    "tinted": {
      "light": {
        "background": "#e9e9e1",
        "surface": "#f1f1eb",
        "elevated-surface": "#f8f8f3",
        "foreground": "#3b3451",
        "muted-foreground": "#5f5975",
        "subtle-foreground": "#67627d",
        "border": "#afaac1",
        "disabled": "#afaac1",
        "card": "#f1f1eb",
        "card-foreground": "#3b3451",
        "popover": "#f8f8f3",
        "popover-foreground": "#3b3451",
        "muted": "#dddfd8",
        "sidebar": "#e2e2d8",
        "sidebar-border": "#afaac1",
        "border-strong": "#7b7691",
        "input": "#7b7691",
        "selected-foreground": "#3b3451",
        "secondary": "#dddfd8",
        "secondary-foreground": "#3b3451",
        "secondary-hover": "#d1cfdc",
        "disabled-surface": "#e9e9e1",
        "skeleton": "#d1cfdc",
        "hatch": "#d1cfdc",
        "corner-mark": "#7b7691",
        "code-comment": "#5f5975",
        "accent-foreground": "#3b3451",
        "sidebar-foreground": "#3b3451",
        "sidebar-accent-foreground": "#3b3451",
        "syntax": {
          "comment": {
            "color": "#5f5975",
            "font_style": "italic"
          },
          "keyword": {
            "color": "#6552b8"
          },
          "string": {
            "color": "#1c684f"
          },
          "number": {
            "color": "#854c01"
          },
          "title": {
            "color": "#2059aa"
          },
          "attribute": {
            "color": "#9b3c80"
          },
          "type": {
            "color": "#9b3c80"
          },
          "operator": {
            "color": "#3b3451"
          }
        }
      },
      "dark": {
        "background": "#2b243f",
        "surface": "#2f2944",
        "elevated-surface": "#37304d",
        "foreground": "#e3e0ef",
        "muted-foreground": "#ada8c6",
        "subtle-foreground": "#958faf",
        "border": "#625a7f",
        "disabled": "#625a7f",
        "card": "#2f2944",
        "card-foreground": "#e3e0ef",
        "popover": "#37304d",
        "popover-foreground": "#e3e0ef",
        "muted": "#241e36",
        "sidebar": "#241e36",
        "sidebar-border": "#625a7f",
        "border-strong": "#8780a2",
        "input": "#8780a2",
        "selected-foreground": "#e3e0ef",
        "secondary": "#37304d",
        "secondary-foreground": "#e3e0ef",
        "secondary-hover": "#46405d",
        "disabled-surface": "#2f2944",
        "skeleton": "#46405d",
        "hatch": "#46405d",
        "corner-mark": "#8780a2",
        "code-comment": "#ada8c6",
        "accent-foreground": "#e3e0ef",
        "sidebar-foreground": "#e3e0ef",
        "sidebar-accent-foreground": "#e3e0ef",
        "syntax": {
          "comment": {
            "color": "#ada8c6",
            "font_style": "italic"
          },
          "keyword": {
            "color": "#c4b4f5"
          },
          "string": {
            "color": "#a7c97a"
          },
          "number": {
            "color": "#f1b27a"
          },
          "title": {
            "color": "#9bc2fb"
          },
          "attribute": {
            "color": "#eea7d6"
          },
          "type": {
            "color": "#eea7d6"
          },
          "operator": {
            "color": "#e3e0ef"
          }
        }
      }
    },
    "aresta": {
      "light": {
        "background": "#ffffff",
        "surface": "#f4f5f5",
        "foreground": "#272727",
        "muted-foreground": "#5c5c5c",
        "subtle-foreground": "#6e6e6e",
        "border": "#e3e3e3",
        "disabled": "#a6a6a6",
        "card": "#f4f5f5",
        "card-foreground": "#272727",
        "popover-foreground": "#272727",
        "muted": "#ececec",
        "sidebar": "#f4f5f5",
        "sidebar-border": "#e3e3e3",
        "border-strong": "#8a8a8a",
        "input": "#8a8a8a",
        "selected-foreground": "#272727",
        "secondary": "#e5e5e5",
        "secondary-foreground": "#272727",
        "secondary-hover": "#d6d6d6",
        "disabled-surface": "#f4f5f5",
        "skeleton": "#ececec",
        "hatch": "#ececec",
        "corner-mark": "#8a8a8a",
        "code-comment": "#5c5c5c",
        "accent-foreground": "#272727",
        "sidebar-foreground": "#272727",
        "sidebar-accent-foreground": "#272727",
        "syntax": {
          "comment": {
            "color": "#5c5c5c",
            "font_style": "italic"
          },
          "keyword": {
            "color": "#6552b8"
          },
          "string": {
            "color": "#1c684f"
          },
          "number": {
            "color": "#854c01"
          },
          "title": {
            "color": "#2059aa"
          },
          "attribute": {
            "color": "#9b3c80"
          },
          "type": {
            "color": "#9b3c80"
          },
          "operator": {
            "color": "#272727"
          }
        }
      },
      "dark": {
        "background": "#1e1e1e",
        "surface": "#292929",
        "elevated-surface": "#323232",
        "foreground": "#dddddd",
        "muted-foreground": "#a6a6a6",
        "subtle-foreground": "#8f8f8f",
        "border": "#3a3a3a",
        "disabled": "#575757",
        "card": "#292929",
        "card-foreground": "#dddddd",
        "popover": "#323232",
        "popover-foreground": "#dddddd",
        "muted": "#343434",
        "sidebar": "#292929",
        "sidebar-border": "#3a3a3a",
        "border-strong": "#7d7d7d",
        "input": "#7d7d7d",
        "selected-foreground": "#dddddd",
        "secondary": "#343434",
        "secondary-foreground": "#dddddd",
        "secondary-hover": "#3f3f3f",
        "disabled-surface": "#292929",
        "skeleton": "#343434",
        "hatch": "#343434",
        "corner-mark": "#7d7d7d",
        "code-comment": "#a6a6a6",
        "accent-foreground": "#dddddd",
        "sidebar-foreground": "#dddddd",
        "sidebar-accent-foreground": "#dddddd",
        "syntax": {
          "comment": {
            "color": "#a6a6a6",
            "font_style": "italic"
          },
          "keyword": {
            "color": "#c4b4f5"
          },
          "string": {
            "color": "#a7c97a"
          },
          "number": {
            "color": "#f1b27a"
          },
          "title": {
            "color": "#9bc2fb"
          },
          "attribute": {
            "color": "#eea7d6"
          },
          "type": {
            "color": "#eea7d6"
          },
          "operator": {
            "color": "#dddddd"
          }
        }
      }
    }
  },
  "tintedByAccent": {
    "violet": {
      "light": {
        "background": "#e9e9e1",
        "surface": "#f1f1eb",
        "elevated-surface": "#f8f8f3",
        "foreground": "#3b3451",
        "muted-foreground": "#5f5975",
        "subtle-foreground": "#67627d",
        "border": "#afaac1",
        "disabled": "#afaac1",
        "card": "#f1f1eb",
        "card-foreground": "#3b3451",
        "popover": "#f8f8f3",
        "popover-foreground": "#3b3451",
        "muted": "#dddfd8",
        "sidebar": "#e2e2d8",
        "sidebar-border": "#afaac1",
        "border-strong": "#7b7691",
        "input": "#7b7691",
        "selected-foreground": "#3b3451",
        "secondary": "#dddfd8",
        "secondary-foreground": "#3b3451",
        "secondary-hover": "#d1cfdc",
        "disabled-surface": "#e9e9e1",
        "skeleton": "#d1cfdc",
        "hatch": "#d1cfdc",
        "corner-mark": "#7b7691",
        "code-comment": "#5f5975",
        "accent-foreground": "#3b3451",
        "sidebar-foreground": "#3b3451",
        "sidebar-accent-foreground": "#3b3451",
        "syntax": {
          "comment": {
            "color": "#5f5975",
            "font_style": "italic"
          },
          "keyword": {
            "color": "#6552b8"
          },
          "string": {
            "color": "#1c684f"
          },
          "number": {
            "color": "#854c01"
          },
          "title": {
            "color": "#2059aa"
          },
          "attribute": {
            "color": "#9b3c80"
          },
          "type": {
            "color": "#9b3c80"
          },
          "operator": {
            "color": "#3b3451"
          }
        }
      },
      "dark": {
        "background": "#2b243f",
        "surface": "#2f2944",
        "elevated-surface": "#37304d",
        "foreground": "#e3e0ef",
        "muted-foreground": "#ada8c6",
        "subtle-foreground": "#958faf",
        "border": "#625a7f",
        "disabled": "#625a7f",
        "card": "#2f2944",
        "card-foreground": "#e3e0ef",
        "popover": "#37304d",
        "popover-foreground": "#e3e0ef",
        "muted": "#241e36",
        "sidebar": "#241e36",
        "sidebar-border": "#625a7f",
        "border-strong": "#8780a2",
        "input": "#8780a2",
        "selected-foreground": "#e3e0ef",
        "secondary": "#37304d",
        "secondary-foreground": "#e3e0ef",
        "secondary-hover": "#46405d",
        "disabled-surface": "#2f2944",
        "skeleton": "#46405d",
        "hatch": "#46405d",
        "corner-mark": "#8780a2",
        "code-comment": "#ada8c6",
        "accent-foreground": "#e3e0ef",
        "sidebar-foreground": "#e3e0ef",
        "sidebar-accent-foreground": "#e3e0ef",
        "syntax": {
          "comment": {
            "color": "#ada8c6",
            "font_style": "italic"
          },
          "keyword": {
            "color": "#c4b4f5"
          },
          "string": {
            "color": "#a7c97a"
          },
          "number": {
            "color": "#f1b27a"
          },
          "title": {
            "color": "#9bc2fb"
          },
          "attribute": {
            "color": "#eea7d6"
          },
          "type": {
            "color": "#eea7d6"
          },
          "operator": {
            "color": "#e3e0ef"
          }
        }
      }
    },
    "terracotta": {
      "light": {
        "background": "#e9e9e1",
        "surface": "#f1f1eb",
        "elevated-surface": "#f8f8f3",
        "foreground": "#4f3121",
        "muted-foreground": "#735648",
        "subtle-foreground": "#7c5f51",
        "border": "#c0a89d",
        "disabled": "#c0a89d",
        "card": "#f1f1eb",
        "card-foreground": "#4f3121",
        "popover": "#f8f8f3",
        "popover-foreground": "#4f3121",
        "muted": "#dddfd8",
        "sidebar": "#e2e2d8",
        "sidebar-border": "#c0a89d",
        "border-strong": "#907365",
        "input": "#907365",
        "selected-foreground": "#4f3121",
        "secondary": "#dddfd8",
        "secondary-foreground": "#4f3121",
        "secondary-hover": "#dccdc6",
        "disabled-surface": "#e9e9e1",
        "skeleton": "#dccdc6",
        "hatch": "#dccdc6",
        "corner-mark": "#907365",
        "code-comment": "#735648",
        "accent-foreground": "#4f3121",
        "sidebar-foreground": "#4f3121",
        "sidebar-accent-foreground": "#4f3121",
        "syntax": {
          "comment": {
            "color": "#735648",
            "font_style": "italic"
          },
          "keyword": {
            "color": "#6552b8"
          },
          "string": {
            "color": "#1c684f"
          },
          "number": {
            "color": "#854c01"
          },
          "title": {
            "color": "#2059aa"
          },
          "attribute": {
            "color": "#9b3c80"
          },
          "type": {
            "color": "#9b3c80"
          },
          "operator": {
            "color": "#4f3121"
          }
        }
      },
      "dark": {
        "background": "#3d2213",
        "surface": "#412617",
        "elevated-surface": "#4a2d1e",
        "foreground": "#efded7",
        "muted-foreground": "#c5a595",
        "subtle-foreground": "#ad8c7c",
        "border": "#7c5643",
        "disabled": "#7c5643",
        "card": "#412617",
        "card-foreground": "#efded7",
        "popover": "#4a2d1e",
        "popover-foreground": "#efded7",
        "muted": "#341b0e",
        "sidebar": "#341b0e",
        "sidebar-border": "#7c5643",
        "border-strong": "#a07d6b",
        "input": "#a07d6b",
        "selected-foreground": "#efded7",
        "secondary": "#4a2d1e",
        "secondary-foreground": "#efded7",
        "secondary-hover": "#5b3d2d",
        "disabled-surface": "#412617",
        "skeleton": "#5b3d2d",
        "hatch": "#5b3d2d",
        "corner-mark": "#a07d6b",
        "code-comment": "#c5a595",
        "accent-foreground": "#efded7",
        "sidebar-foreground": "#efded7",
        "sidebar-accent-foreground": "#efded7",
        "syntax": {
          "comment": {
            "color": "#c5a595",
            "font_style": "italic"
          },
          "keyword": {
            "color": "#c4b4f5"
          },
          "string": {
            "color": "#a7c97a"
          },
          "number": {
            "color": "#f1b27a"
          },
          "title": {
            "color": "#9bc2fb"
          },
          "attribute": {
            "color": "#eea7d6"
          },
          "type": {
            "color": "#eea7d6"
          },
          "operator": {
            "color": "#efded7"
          }
        }
      }
    },
    "teal": {
      "light": {
        "background": "#e9e9e1",
        "surface": "#f1f1eb",
        "elevated-surface": "#f8f8f3",
        "foreground": "#13423c",
        "muted-foreground": "#3f6661",
        "subtle-foreground": "#4a6f69",
        "border": "#98b5b0",
        "disabled": "#98b5b0",
        "card": "#f1f1eb",
        "card-foreground": "#13423c",
        "popover": "#f8f8f3",
        "popover-foreground": "#13423c",
        "muted": "#dddfd8",
        "sidebar": "#e2e2d8",
        "sidebar-border": "#98b5b0",
        "border-strong": "#5e837d",
        "input": "#5e837d",
        "selected-foreground": "#13423c",
        "secondary": "#dddfd8",
        "secondary-foreground": "#13423c",
        "secondary-hover": "#c4d5d2",
        "disabled-surface": "#e9e9e1",
        "skeleton": "#c4d5d2",
        "hatch": "#c4d5d2",
        "corner-mark": "#5e837d",
        "code-comment": "#3f6661",
        "accent-foreground": "#13423c",
        "sidebar-foreground": "#13423c",
        "sidebar-accent-foreground": "#13423c",
        "syntax": {
          "comment": {
            "color": "#3f6661",
            "font_style": "italic"
          },
          "keyword": {
            "color": "#6552b8"
          },
          "string": {
            "color": "#1c684f"
          },
          "number": {
            "color": "#854c01"
          },
          "title": {
            "color": "#2059aa"
          },
          "attribute": {
            "color": "#9b3c80"
          },
          "type": {
            "color": "#9b3c80"
          },
          "operator": {
            "color": "#13423c"
          }
        }
      },
      "dark": {
        "background": "#02312c",
        "surface": "#063531",
        "elevated-surface": "#0f3e39",
        "foreground": "#d4e7e4",
        "muted-foreground": "#8eb6b0",
        "subtle-foreground": "#749e98",
        "border": "#356b65",
        "disabled": "#356b65",
        "card": "#063531",
        "card-foreground": "#d4e7e4",
        "popover": "#0f3e39",
        "popover-foreground": "#d4e7e4",
        "muted": "#002925",
        "sidebar": "#002925",
        "sidebar-border": "#356b65",
        "border-strong": "#629089",
        "input": "#629089",
        "selected-foreground": "#d4e7e4",
        "secondary": "#0f3e39",
        "secondary-foreground": "#d4e7e4",
        "secondary-hover": "#214e48",
        "disabled-surface": "#063531",
        "skeleton": "#214e48",
        "hatch": "#214e48",
        "corner-mark": "#629089",
        "code-comment": "#8eb6b0",
        "accent-foreground": "#d4e7e4",
        "sidebar-foreground": "#d4e7e4",
        "sidebar-accent-foreground": "#d4e7e4",
        "syntax": {
          "comment": {
            "color": "#8eb6b0",
            "font_style": "italic"
          },
          "keyword": {
            "color": "#c4b4f5"
          },
          "string": {
            "color": "#a7c97a"
          },
          "number": {
            "color": "#f1b27a"
          },
          "title": {
            "color": "#9bc2fb"
          },
          "attribute": {
            "color": "#eea7d6"
          },
          "type": {
            "color": "#eea7d6"
          },
          "operator": {
            "color": "#d4e7e4"
          }
        }
      }
    },
    "cobalt": {
      "light": {
        "background": "#e9e9e1",
        "surface": "#f1f1eb",
        "elevated-surface": "#f8f8f3",
        "foreground": "#283a54",
        "muted-foreground": "#4e5f77",
        "subtle-foreground": "#57677f",
        "border": "#a2afc3",
        "disabled": "#a2afc3",
        "card": "#f1f1eb",
        "card-foreground": "#283a54",
        "popover": "#f8f8f3",
        "popover-foreground": "#283a54",
        "muted": "#dddfd8",
        "sidebar": "#e2e2d8",
        "sidebar-border": "#a2afc3",
        "border-strong": "#6b7b94",
        "input": "#6b7b94",
        "selected-foreground": "#283a54",
        "secondary": "#dddfd8",
        "secondary-foreground": "#283a54",
        "secondary-hover": "#c9d1dd",
        "disabled-surface": "#e9e9e1",
        "skeleton": "#c9d1dd",
        "hatch": "#c9d1dd",
        "corner-mark": "#6b7b94",
        "code-comment": "#4e5f77",
        "accent-foreground": "#283a54",
        "sidebar-foreground": "#283a54",
        "sidebar-accent-foreground": "#283a54",
        "syntax": {
          "comment": {
            "color": "#4e5f77",
            "font_style": "italic"
          },
          "keyword": {
            "color": "#6552b8"
          },
          "string": {
            "color": "#1c684f"
          },
          "number": {
            "color": "#854c01"
          },
          "title": {
            "color": "#2059aa"
          },
          "attribute": {
            "color": "#9b3c80"
          },
          "type": {
            "color": "#9b3c80"
          },
          "operator": {
            "color": "#283a54"
          }
        }
      },
      "dark": {
        "background": "#1a2a41",
        "surface": "#1e2e46",
        "elevated-surface": "#25364f",
        "foreground": "#dae3f1",
        "muted-foreground": "#9baec9",
        "subtle-foreground": "#8396b2",
        "border": "#4b6282",
        "disabled": "#4b6282",
        "card": "#1e2e46",
        "card-foreground": "#dae3f1",
        "popover": "#25364f",
        "popover-foreground": "#dae3f1",
        "muted": "#142338",
        "sidebar": "#142338",
        "sidebar-border": "#4b6282",
        "border-strong": "#7387a5",
        "input": "#7387a5",
        "selected-foreground": "#dae3f1",
        "secondary": "#25364f",
        "secondary-foreground": "#dae3f1",
        "secondary-hover": "#344660",
        "disabled-surface": "#1e2e46",
        "skeleton": "#344660",
        "hatch": "#344660",
        "corner-mark": "#7387a5",
        "code-comment": "#9baec9",
        "accent-foreground": "#dae3f1",
        "sidebar-foreground": "#dae3f1",
        "sidebar-accent-foreground": "#dae3f1",
        "syntax": {
          "comment": {
            "color": "#9baec9",
            "font_style": "italic"
          },
          "keyword": {
            "color": "#c4b4f5"
          },
          "string": {
            "color": "#a7c97a"
          },
          "number": {
            "color": "#f1b27a"
          },
          "title": {
            "color": "#9bc2fb"
          },
          "attribute": {
            "color": "#eea7d6"
          },
          "type": {
            "color": "#eea7d6"
          },
          "operator": {
            "color": "#dae3f1"
          }
        }
      }
    },
    "nocturne": {
      "light": {
        "background": "#e9e9e1",
        "surface": "#f1f1eb",
        "elevated-surface": "#f8f8f3",
        "foreground": "#34374e",
        "muted-foreground": "#595c72",
        "subtle-foreground": "#62657a",
        "border": "#aaadbe",
        "disabled": "#aaadbe",
        "card": "#f1f1eb",
        "card-foreground": "#34374e",
        "popover": "#f8f8f3",
        "popover-foreground": "#34374e",
        "muted": "#dddfd8",
        "sidebar": "#e2e2d8",
        "sidebar-border": "#aaadbe",
        "border-strong": "#75798e",
        "input": "#75798e",
        "selected-foreground": "#34374e",
        "secondary": "#dddfd8",
        "secondary-foreground": "#34374e",
        "secondary-hover": "#ced0db",
        "disabled-surface": "#e9e9e1",
        "skeleton": "#ced0db",
        "hatch": "#ced0db",
        "corner-mark": "#75798e",
        "code-comment": "#595c72",
        "accent-foreground": "#34374e",
        "sidebar-foreground": "#34374e",
        "sidebar-accent-foreground": "#34374e",
        "syntax": {
          "comment": {
            "color": "#595c72",
            "font_style": "italic"
          },
          "keyword": {
            "color": "#6552b8"
          },
          "string": {
            "color": "#1c684f"
          },
          "number": {
            "color": "#854c01"
          },
          "title": {
            "color": "#2059aa"
          },
          "attribute": {
            "color": "#9b3c80"
          },
          "type": {
            "color": "#9b3c80"
          },
          "operator": {
            "color": "#34374e"
          }
        }
      },
      "dark": {
        "background": "#25273c",
        "surface": "#292c41",
        "elevated-surface": "#313349",
        "foreground": "#dfe1ed",
        "muted-foreground": "#a7abc2",
        "subtle-foreground": "#8f93ab",
        "border": "#5a5e7b",
        "disabled": "#5a5e7b",
        "card": "#292c41",
        "card-foreground": "#dfe1ed",
        "popover": "#313349",
        "popover-foreground": "#dfe1ed",
        "muted": "#1f2133",
        "sidebar": "#1f2133",
        "sidebar-border": "#5a5e7b",
        "border-strong": "#80849e",
        "input": "#80849e",
        "selected-foreground": "#dfe1ed",
        "secondary": "#313349",
        "secondary-foreground": "#dfe1ed",
        "secondary-hover": "#40435a",
        "disabled-surface": "#292c41",
        "skeleton": "#40435a",
        "hatch": "#40435a",
        "corner-mark": "#80849e",
        "code-comment": "#a7abc2",
        "accent-foreground": "#dfe1ed",
        "sidebar-foreground": "#dfe1ed",
        "sidebar-accent-foreground": "#dfe1ed",
        "syntax": {
          "comment": {
            "color": "#a7abc2",
            "font_style": "italic"
          },
          "keyword": {
            "color": "#c4b4f5"
          },
          "string": {
            "color": "#a7c97a"
          },
          "number": {
            "color": "#f1b27a"
          },
          "title": {
            "color": "#9bc2fb"
          },
          "attribute": {
            "color": "#eea7d6"
          },
          "type": {
            "color": "#eea7d6"
          },
          "operator": {
            "color": "#dfe1ed"
          }
        }
      }
    },
    "tangerine": {
      "light": {
        "background": "#e9e9e1",
        "surface": "#f1f1eb",
        "elevated-surface": "#f8f8f3",
        "foreground": "#4c331c",
        "muted-foreground": "#705843",
        "subtle-foreground": "#79614d",
        "border": "#bdaa9a",
        "disabled": "#bdaa9a",
        "card": "#f1f1eb",
        "card-foreground": "#4c331c",
        "popover": "#f8f8f3",
        "popover-foreground": "#4c331c",
        "muted": "#dddfd8",
        "sidebar": "#e2e2d8",
        "sidebar-border": "#bdaa9a",
        "border-strong": "#8d7561",
        "input": "#8d7561",
        "selected-foreground": "#4c331c",
        "secondary": "#dddfd8",
        "secondary-foreground": "#4c331c",
        "secondary-hover": "#dacec4",
        "disabled-surface": "#e9e9e1",
        "skeleton": "#dacec4",
        "hatch": "#dacec4",
        "corner-mark": "#8d7561",
        "code-comment": "#705843",
        "accent-foreground": "#4c331c",
        "sidebar-foreground": "#4c331c",
        "sidebar-accent-foreground": "#4c331c",
        "syntax": {
          "comment": {
            "color": "#705843",
            "font_style": "italic"
          },
          "keyword": {
            "color": "#6552b8"
          },
          "string": {
            "color": "#1c684f"
          },
          "number": {
            "color": "#854c01"
          },
          "title": {
            "color": "#2059aa"
          },
          "attribute": {
            "color": "#9b3c80"
          },
          "type": {
            "color": "#9b3c80"
          },
          "operator": {
            "color": "#4c331c"
          }
        }
      },
      "dark": {
        "background": "#3a240e",
        "surface": "#3f2812",
        "elevated-surface": "#482f19",
        "foreground": "#ede0d4",
        "muted-foreground": "#c1a790",
        "subtle-foreground": "#aa8e77",
        "border": "#79593d",
        "disabled": "#79593d",
        "card": "#3f2812",
        "card-foreground": "#ede0d4",
        "popover": "#482f19",
        "popover-foreground": "#ede0d4",
        "muted": "#321d09",
        "sidebar": "#321d09",
        "sidebar-border": "#79593d",
        "border-strong": "#9c7f66",
        "input": "#9c7f66",
        "selected-foreground": "#ede0d4",
        "secondary": "#482f19",
        "secondary-foreground": "#ede0d4",
        "secondary-hover": "#583f28",
        "disabled-surface": "#3f2812",
        "skeleton": "#583f28",
        "hatch": "#583f28",
        "corner-mark": "#9c7f66",
        "code-comment": "#c1a790",
        "accent-foreground": "#ede0d4",
        "sidebar-foreground": "#ede0d4",
        "sidebar-accent-foreground": "#ede0d4",
        "syntax": {
          "comment": {
            "color": "#c1a790",
            "font_style": "italic"
          },
          "keyword": {
            "color": "#c4b4f5"
          },
          "string": {
            "color": "#a7c97a"
          },
          "number": {
            "color": "#f1b27a"
          },
          "title": {
            "color": "#9bc2fb"
          },
          "attribute": {
            "color": "#eea7d6"
          },
          "type": {
            "color": "#eea7d6"
          },
          "operator": {
            "color": "#ede0d4"
          }
        }
      }
    },
    "red": {
      "light": {
        "background": "#e9e9e1",
        "surface": "#f1f1eb",
        "elevated-surface": "#f8f8f3",
        "foreground": "#502f27",
        "muted-foreground": "#75554d",
        "subtle-foreground": "#7d5e56",
        "border": "#c1a7a1",
        "disabled": "#c1a7a1",
        "card": "#f1f1eb",
        "card-foreground": "#502f27",
        "popover": "#f8f8f3",
        "popover-foreground": "#502f27",
        "muted": "#dddfd8",
        "sidebar": "#e2e2d8",
        "sidebar-border": "#c1a7a1",
        "border-strong": "#91726a",
        "input": "#91726a",
        "secondary": "#dddfd8",
        "secondary-foreground": "#502f27",
        "secondary-hover": "#ddcdc9",
        "disabled-surface": "#e9e9e1",
        "skeleton": "#ddcdc9",
        "hatch": "#ddcdc9",
        "corner-mark": "#91726a",
        "code-comment": "#75554d",
        "accent-foreground": "#502f27",
        "sidebar-foreground": "#502f27",
        "sidebar-accent-foreground": "#502f27",
        "syntax": {
          "comment": {
            "color": "#75554d",
            "font_style": "italic"
          },
          "keyword": {
            "color": "#6552b8"
          },
          "string": {
            "color": "#1c684f"
          },
          "number": {
            "color": "#854c01"
          },
          "title": {
            "color": "#2059aa"
          },
          "attribute": {
            "color": "#9b3c80"
          },
          "type": {
            "color": "#9b3c80"
          },
          "operator": {
            "color": "#502f27"
          }
        }
      },
      "dark": {
        "background": "#3e2019",
        "surface": "#43241d",
        "elevated-surface": "#4c2c24",
        "foreground": "#f0ded9",
        "muted-foreground": "#c7a39a",
        "subtle-foreground": "#af8a82",
        "border": "#7e544a",
        "disabled": "#7e544a",
        "card": "#43241d",
        "card-foreground": "#f0ded9",
        "popover": "#4c2c24",
        "popover-foreground": "#f0ded9",
        "muted": "#351a14",
        "sidebar": "#351a14",
        "sidebar-border": "#7e544a",
        "border-strong": "#a27b71",
        "input": "#a27b71",
        "secondary": "#4c2c24",
        "secondary-foreground": "#f0ded9",
        "secondary-hover": "#5d3b33",
        "disabled-surface": "#43241d",
        "skeleton": "#5d3b33",
        "hatch": "#5d3b33",
        "corner-mark": "#a27b71",
        "code-comment": "#c7a39a",
        "accent-foreground": "#f0ded9",
        "sidebar-foreground": "#f0ded9",
        "sidebar-accent-foreground": "#f0ded9",
        "syntax": {
          "comment": {
            "color": "#c7a39a",
            "font_style": "italic"
          },
          "keyword": {
            "color": "#c4b4f5"
          },
          "string": {
            "color": "#a7c97a"
          },
          "number": {
            "color": "#f1b27a"
          },
          "title": {
            "color": "#9bc2fb"
          },
          "attribute": {
            "color": "#eea7d6"
          },
          "type": {
            "color": "#eea7d6"
          },
          "operator": {
            "color": "#f0ded9"
          }
        }
      }
    },
    "gold": {
      "light": {
        "background": "#e9e9e1",
        "surface": "#f1f1eb",
        "elevated-surface": "#f8f8f3",
        "foreground": "#443818",
        "muted-foreground": "#685d40",
        "subtle-foreground": "#70654a",
        "border": "#b6ad97",
        "disabled": "#b6ad97",
        "card": "#f1f1eb",
        "card-foreground": "#443818",
        "popover": "#f8f8f3",
        "popover-foreground": "#443818",
        "muted": "#dddfd8",
        "sidebar": "#e2e2d8",
        "sidebar-border": "#b6ad97",
        "border-strong": "#84795e",
        "input": "#84795e",
        "selected-foreground": "#443818",
        "secondary": "#dddfd8",
        "secondary-foreground": "#443818",
        "secondary-hover": "#d6d0c3",
        "disabled-surface": "#e9e9e1",
        "skeleton": "#d6d0c3",
        "hatch": "#d6d0c3",
        "corner-mark": "#84795e",
        "code-comment": "#685d40",
        "accent-foreground": "#443818",
        "sidebar-foreground": "#443818",
        "sidebar-accent-foreground": "#443818",
        "syntax": {
          "comment": {
            "color": "#685d40",
            "font_style": "italic"
          },
          "keyword": {
            "color": "#6552b8"
          },
          "string": {
            "color": "#1c684f"
          },
          "number": {
            "color": "#854c01"
          },
          "title": {
            "color": "#2059aa"
          },
          "attribute": {
            "color": "#9b3c80"
          },
          "type": {
            "color": "#9b3c80"
          },
          "operator": {
            "color": "#443818"
          }
        }
      },
      "dark": {
        "background": "#332809",
        "surface": "#372c0d",
        "elevated-surface": "#403414",
        "foreground": "#e8e2d3",
        "muted-foreground": "#b7ac8d",
        "subtle-foreground": "#a09374",
        "border": "#6e5f38",
        "disabled": "#6e5f38",
        "card": "#372c0d",
        "card-foreground": "#e8e2d3",
        "popover": "#403414",
        "popover-foreground": "#e8e2d3",
        "muted": "#2b2105",
        "sidebar": "#2b2105",
        "sidebar-border": "#6e5f38",
        "border-strong": "#928462",
        "input": "#928462",
        "selected-foreground": "#e8e2d3",
        "secondary": "#403414",
        "secondary-foreground": "#e8e2d3",
        "secondary-hover": "#504424",
        "disabled-surface": "#372c0d",
        "skeleton": "#504424",
        "hatch": "#504424",
        "corner-mark": "#928462",
        "code-comment": "#b7ac8d",
        "accent-foreground": "#e8e2d3",
        "sidebar-foreground": "#e8e2d3",
        "sidebar-accent-foreground": "#e8e2d3",
        "syntax": {
          "comment": {
            "color": "#b7ac8d",
            "font_style": "italic"
          },
          "keyword": {
            "color": "#c4b4f5"
          },
          "string": {
            "color": "#a7c97a"
          },
          "number": {
            "color": "#f1b27a"
          },
          "title": {
            "color": "#9bc2fb"
          },
          "attribute": {
            "color": "#eea7d6"
          },
          "type": {
            "color": "#eea7d6"
          },
          "operator": {
            "color": "#e8e2d3"
          }
        }
      }
    },
    "lime": {
      "light": {
        "background": "#e9e9e1",
        "surface": "#f1f1eb",
        "elevated-surface": "#f8f8f3",
        "foreground": "#323e20",
        "muted-foreground": "#576347",
        "subtle-foreground": "#606b50",
        "border": "#a8b29c",
        "disabled": "#a8b29c",
        "card": "#f1f1eb",
        "card-foreground": "#323e20",
        "popover": "#f8f8f3",
        "popover-foreground": "#323e20",
        "muted": "#dddfd8",
        "sidebar": "#e2e2d8",
        "sidebar-border": "#a8b29c",
        "border-strong": "#747f64",
        "input": "#747f64",
        "selected-foreground": "#323e20",
        "secondary": "#dddfd8",
        "secondary-foreground": "#323e20",
        "secondary-hover": "#cdd3c6",
        "disabled-surface": "#e9e9e1",
        "skeleton": "#cdd3c6",
        "hatch": "#cdd3c6",
        "corner-mark": "#747f64",
        "code-comment": "#576347",
        "accent-foreground": "#323e20",
        "sidebar-foreground": "#323e20",
        "sidebar-accent-foreground": "#323e20",
        "syntax": {
          "comment": {
            "color": "#576347",
            "font_style": "italic"
          },
          "keyword": {
            "color": "#6552b8"
          },
          "string": {
            "color": "#1c684f"
          },
          "number": {
            "color": "#854c01"
          },
          "title": {
            "color": "#2059aa"
          },
          "attribute": {
            "color": "#9b3c80"
          },
          "type": {
            "color": "#9b3c80"
          },
          "operator": {
            "color": "#323e20"
          }
        }
      },
      "dark": {
        "background": "#232e12",
        "surface": "#273216",
        "elevated-surface": "#2f3a1d",
        "foreground": "#dee5d6",
        "muted-foreground": "#a5b294",
        "subtle-foreground": "#8d9a7b",
        "border": "#586742",
        "disabled": "#586742",
        "card": "#273216",
        "card-foreground": "#dee5d6",
        "popover": "#2f3a1d",
        "popover-foreground": "#dee5d6",
        "muted": "#1d260d",
        "sidebar": "#1d260d",
        "sidebar-border": "#586742",
        "border-strong": "#7d8c6a",
        "input": "#7d8c6a",
        "selected-foreground": "#dee5d6",
        "secondary": "#2f3a1d",
        "secondary-foreground": "#dee5d6",
        "secondary-hover": "#3e4a2c",
        "disabled-surface": "#273216",
        "skeleton": "#3e4a2c",
        "hatch": "#3e4a2c",
        "corner-mark": "#7d8c6a",
        "code-comment": "#a5b294",
        "accent-foreground": "#dee5d6",
        "sidebar-foreground": "#dee5d6",
        "sidebar-accent-foreground": "#dee5d6",
        "syntax": {
          "comment": {
            "color": "#a5b294",
            "font_style": "italic"
          },
          "keyword": {
            "color": "#c4b4f5"
          },
          "string": {
            "color": "#a7c97a"
          },
          "number": {
            "color": "#f1b27a"
          },
          "title": {
            "color": "#9bc2fb"
          },
          "attribute": {
            "color": "#eea7d6"
          },
          "type": {
            "color": "#eea7d6"
          },
          "operator": {
            "color": "#dee5d6"
          }
        }
      }
    },
    "plum": {
      "light": {
        "background": "#e9e9e1",
        "surface": "#f1f1eb",
        "elevated-surface": "#f8f8f3",
        "foreground": "#4b2e41",
        "muted-foreground": "#6f5466",
        "subtle-foreground": "#785d6e",
        "border": "#bda6b4",
        "disabled": "#bda6b4",
        "card": "#f1f1eb",
        "card-foreground": "#4b2e41",
        "popover": "#f8f8f3",
        "popover-foreground": "#4b2e41",
        "muted": "#dddfd8",
        "sidebar": "#e2e2d8",
        "sidebar-border": "#bda6b4",
        "border-strong": "#8c7182",
        "input": "#8c7182",
        "selected-foreground": "#4b2e41",
        "secondary": "#dddfd8",
        "secondary-foreground": "#4b2e41",
        "secondary-hover": "#daccd4",
        "disabled-surface": "#e9e9e1",
        "skeleton": "#daccd4",
        "hatch": "#daccd4",
        "corner-mark": "#8c7182",
        "code-comment": "#6f5466",
        "accent-foreground": "#4b2e41",
        "sidebar-foreground": "#4b2e41",
        "sidebar-accent-foreground": "#4b2e41",
        "syntax": {
          "comment": {
            "color": "#6f5466",
            "font_style": "italic"
          },
          "keyword": {
            "color": "#6552b8"
          },
          "string": {
            "color": "#1c684f"
          },
          "number": {
            "color": "#854c01"
          },
          "title": {
            "color": "#2059aa"
          },
          "attribute": {
            "color": "#9b3c80"
          },
          "type": {
            "color": "#9b3c80"
          },
          "operator": {
            "color": "#4b2e41"
          }
        }
      },
      "dark": {
        "background": "#392031",
        "surface": "#3e2335",
        "elevated-surface": "#472b3d",
        "foreground": "#eddde7",
        "muted-foreground": "#c0a2b5",
        "subtle-foreground": "#a9899d",
        "border": "#77536b",
        "disabled": "#77536b",
        "card": "#3e2335",
        "card-foreground": "#eddde7",
        "popover": "#472b3d",
        "popover-foreground": "#eddde7",
        "muted": "#311a29",
        "sidebar": "#311a29",
        "sidebar-border": "#77536b",
        "border-strong": "#9b7a8f",
        "input": "#9b7a8f",
        "selected-foreground": "#eddde7",
        "secondary": "#472b3d",
        "secondary-foreground": "#eddde7",
        "secondary-hover": "#573a4d",
        "disabled-surface": "#3e2335",
        "skeleton": "#573a4d",
        "hatch": "#573a4d",
        "corner-mark": "#9b7a8f",
        "code-comment": "#c0a2b5",
        "accent-foreground": "#eddde7",
        "sidebar-foreground": "#eddde7",
        "sidebar-accent-foreground": "#eddde7",
        "syntax": {
          "comment": {
            "color": "#c0a2b5",
            "font_style": "italic"
          },
          "keyword": {
            "color": "#c4b4f5"
          },
          "string": {
            "color": "#a7c97a"
          },
          "number": {
            "color": "#f1b27a"
          },
          "title": {
            "color": "#9bc2fb"
          },
          "attribute": {
            "color": "#eea7d6"
          },
          "type": {
            "color": "#eea7d6"
          },
          "operator": {
            "color": "#eddde7"
          }
        }
      }
    },
    "stone": {
      "light": {
        "background": "#e9e9e1",
        "surface": "#f1f1eb",
        "elevated-surface": "#f8f8f3",
        "foreground": "#3c3935",
        "muted-foreground": "#605d5a",
        "subtle-foreground": "#696663",
        "border": "#b0adab",
        "disabled": "#b0adab",
        "card": "#f1f1eb",
        "card-foreground": "#3c3935",
        "popover": "#f8f8f3",
        "popover-foreground": "#3c3935",
        "muted": "#dddfd8",
        "sidebar": "#e2e2d8",
        "sidebar-border": "#b0adab",
        "border-strong": "#7d7a77",
        "input": "#7d7a77",
        "selected-foreground": "#3c3935",
        "secondary": "#dddfd8",
        "secondary-foreground": "#3c3935",
        "secondary-hover": "#d2d0cf",
        "disabled-surface": "#e9e9e1",
        "skeleton": "#d2d0cf",
        "hatch": "#d2d0cf",
        "corner-mark": "#7d7a77",
        "code-comment": "#605d5a",
        "accent-foreground": "#3c3935",
        "sidebar-foreground": "#3c3935",
        "sidebar-accent-foreground": "#3c3935",
        "syntax": {
          "comment": {
            "color": "#605d5a",
            "font_style": "italic"
          },
          "keyword": {
            "color": "#6552b8"
          },
          "string": {
            "color": "#1c684f"
          },
          "number": {
            "color": "#854c01"
          },
          "title": {
            "color": "#2059aa"
          },
          "attribute": {
            "color": "#9b3c80"
          },
          "type": {
            "color": "#9b3c80"
          },
          "operator": {
            "color": "#3c3935"
          }
        }
      },
      "dark": {
        "background": "#2c2926",
        "surface": "#302d2a",
        "elevated-surface": "#383532",
        "foreground": "#e3e2e0",
        "muted-foreground": "#afaca8",
        "subtle-foreground": "#979490",
        "border": "#63605b",
        "disabled": "#63605b",
        "card": "#302d2a",
        "card-foreground": "#e3e2e0",
        "popover": "#383532",
        "popover-foreground": "#e3e2e0",
        "muted": "#25221f",
        "sidebar": "#25221f",
        "sidebar-border": "#63605b",
        "border-strong": "#888581",
        "input": "#888581",
        "selected-foreground": "#e3e2e0",
        "secondary": "#383532",
        "secondary-foreground": "#e3e2e0",
        "secondary-hover": "#474441",
        "disabled-surface": "#302d2a",
        "skeleton": "#474441",
        "hatch": "#474441",
        "corner-mark": "#888581",
        "code-comment": "#afaca8",
        "accent-foreground": "#e3e2e0",
        "sidebar-foreground": "#e3e2e0",
        "sidebar-accent-foreground": "#e3e2e0",
        "syntax": {
          "comment": {
            "color": "#afaca8",
            "font_style": "italic"
          },
          "keyword": {
            "color": "#c4b4f5"
          },
          "string": {
            "color": "#a7c97a"
          },
          "number": {
            "color": "#f1b27a"
          },
          "title": {
            "color": "#9bc2fb"
          },
          "attribute": {
            "color": "#eea7d6"
          },
          "type": {
            "color": "#eea7d6"
          },
          "operator": {
            "color": "#e3e2e0"
          }
        }
      }
    },
    "steel": {
      "light": {
        "background": "#e9e9e1",
        "surface": "#f1f1eb",
        "elevated-surface": "#f8f8f3",
        "foreground": "#343a41",
        "muted-foreground": "#585e65",
        "subtle-foreground": "#61676e",
        "border": "#aaaeb4",
        "disabled": "#aaaeb4",
        "card": "#f1f1eb",
        "card-foreground": "#343a41",
        "popover": "#f8f8f3",
        "popover-foreground": "#343a41",
        "muted": "#dddfd8",
        "sidebar": "#e2e2d8",
        "sidebar-border": "#aaaeb4",
        "border-strong": "#757b82",
        "input": "#757b82",
        "selected-foreground": "#343a41",
        "secondary": "#dddfd8",
        "secondary-foreground": "#343a41",
        "secondary-hover": "#ced1d4",
        "disabled-surface": "#e9e9e1",
        "skeleton": "#ced1d4",
        "hatch": "#ced1d4",
        "corner-mark": "#757b82",
        "code-comment": "#585e65",
        "accent-foreground": "#343a41",
        "sidebar-foreground": "#343a41",
        "sidebar-accent-foreground": "#343a41",
        "syntax": {
          "comment": {
            "color": "#585e65",
            "font_style": "italic"
          },
          "keyword": {
            "color": "#6552b8"
          },
          "string": {
            "color": "#1c684f"
          },
          "number": {
            "color": "#854c01"
          },
          "title": {
            "color": "#2059aa"
          },
          "attribute": {
            "color": "#9b3c80"
          },
          "type": {
            "color": "#9b3c80"
          },
          "operator": {
            "color": "#343a41"
          }
        }
      },
      "dark": {
        "background": "#242a30",
        "surface": "#282e35",
        "elevated-surface": "#30363d",
        "foreground": "#dfe3e6",
        "muted-foreground": "#a6adb5",
        "subtle-foreground": "#8e959d",
        "border": "#59616a",
        "disabled": "#59616a",
        "card": "#282e35",
        "card-foreground": "#dfe3e6",
        "popover": "#30363d",
        "popover-foreground": "#dfe3e6",
        "muted": "#1e2329",
        "sidebar": "#1e2329",
        "sidebar-border": "#59616a",
        "border-strong": "#7f868f",
        "input": "#7f868f",
        "selected-foreground": "#dfe3e6",
        "secondary": "#30363d",
        "secondary-foreground": "#dfe3e6",
        "secondary-hover": "#3f464d",
        "disabled-surface": "#282e35",
        "skeleton": "#3f464d",
        "hatch": "#3f464d",
        "corner-mark": "#7f868f",
        "code-comment": "#a6adb5",
        "accent-foreground": "#dfe3e6",
        "sidebar-foreground": "#dfe3e6",
        "sidebar-accent-foreground": "#dfe3e6",
        "syntax": {
          "comment": {
            "color": "#a6adb5",
            "font_style": "italic"
          },
          "keyword": {
            "color": "#c4b4f5"
          },
          "string": {
            "color": "#a7c97a"
          },
          "number": {
            "color": "#f1b27a"
          },
          "title": {
            "color": "#9bc2fb"
          },
          "attribute": {
            "color": "#eea7d6"
          },
          "type": {
            "color": "#eea7d6"
          },
          "operator": {
            "color": "#dfe3e6"
          }
        }
      }
    },
    "snes": {
      "light": {
        "background": "#e9e9e1",
        "surface": "#f1f1eb",
        "elevated-surface": "#f8f8f3",
        "foreground": "#383552",
        "muted-foreground": "#5c5a76",
        "subtle-foreground": "#65637e",
        "border": "#adabc1",
        "disabled": "#adabc1",
        "card": "#f1f1eb",
        "card-foreground": "#383552",
        "popover": "#f8f8f3",
        "popover-foreground": "#383552",
        "muted": "#dddfd8",
        "sidebar": "#e2e2d8",
        "sidebar-border": "#adabc1",
        "border-strong": "#797792",
        "input": "#797792",
        "selected-foreground": "#383552",
        "secondary": "#dddfd8",
        "secondary-foreground": "#383552",
        "secondary-hover": "#d0cfdd",
        "disabled-surface": "#e9e9e1",
        "skeleton": "#d0cfdd",
        "hatch": "#d0cfdd",
        "corner-mark": "#797792",
        "code-comment": "#5c5a76",
        "accent-foreground": "#383552",
        "sidebar-foreground": "#383552",
        "sidebar-accent-foreground": "#383552",
        "syntax": {
          "comment": {
            "color": "#5c5a76",
            "font_style": "italic"
          },
          "keyword": {
            "color": "#6552b8"
          },
          "string": {
            "color": "#1c684f"
          },
          "number": {
            "color": "#854c01"
          },
          "title": {
            "color": "#2059aa"
          },
          "attribute": {
            "color": "#9b3c80"
          },
          "type": {
            "color": "#9b3c80"
          },
          "operator": {
            "color": "#383552"
          }
        }
      },
      "dark": {
        "background": "#292540",
        "surface": "#2d2945",
        "elevated-surface": "#34314d",
        "foreground": "#e1e0f0",
        "muted-foreground": "#aba8c7",
        "subtle-foreground": "#9390b0",
        "border": "#5f5b80",
        "disabled": "#5f5b80",
        "card": "#2d2945",
        "card-foreground": "#e1e0f0",
        "popover": "#34314d",
        "popover-foreground": "#e1e0f0",
        "muted": "#221f37",
        "sidebar": "#221f37",
        "sidebar-border": "#5f5b80",
        "border-strong": "#8481a3",
        "input": "#8481a3",
        "selected-foreground": "#e1e0f0",
        "secondary": "#34314d",
        "secondary-foreground": "#e1e0f0",
        "secondary-hover": "#44415e",
        "disabled-surface": "#2d2945",
        "skeleton": "#44415e",
        "hatch": "#44415e",
        "corner-mark": "#8481a3",
        "code-comment": "#aba8c7",
        "accent-foreground": "#e1e0f0",
        "sidebar-foreground": "#e1e0f0",
        "sidebar-accent-foreground": "#e1e0f0",
        "syntax": {
          "comment": {
            "color": "#aba8c7",
            "font_style": "italic"
          },
          "keyword": {
            "color": "#c4b4f5"
          },
          "string": {
            "color": "#a7c97a"
          },
          "number": {
            "color": "#f1b27a"
          },
          "title": {
            "color": "#9bc2fb"
          },
          "attribute": {
            "color": "#eea7d6"
          },
          "type": {
            "color": "#eea7d6"
          },
          "operator": {
            "color": "#e1e0f0"
          }
        }
      }
    },
    "pine": {
      "light": {
        "background": "#e9e9e1",
        "surface": "#f1f1eb",
        "elevated-surface": "#f8f8f3",
        "foreground": "#274029",
        "muted-foreground": "#4d654f",
        "subtle-foreground": "#576d58",
        "border": "#a2b4a2",
        "disabled": "#a2b4a2",
        "card": "#f1f1eb",
        "card-foreground": "#274029",
        "popover": "#f8f8f3",
        "popover-foreground": "#274029",
        "muted": "#dddfd8",
        "sidebar": "#e2e2d8",
        "sidebar-border": "#a2b4a2",
        "border-strong": "#6b816c",
        "input": "#6b816c",
        "selected-foreground": "#274029",
        "secondary": "#dddfd8",
        "secondary-foreground": "#274029",
        "secondary-hover": "#c9d4c9",
        "disabled-surface": "#e9e9e1",
        "skeleton": "#c9d4c9",
        "hatch": "#c9d4c9",
        "corner-mark": "#6b816c",
        "code-comment": "#4d654f",
        "accent-foreground": "#274029",
        "sidebar-foreground": "#274029",
        "sidebar-accent-foreground": "#274029",
        "syntax": {
          "comment": {
            "color": "#4d654f",
            "font_style": "italic"
          },
          "keyword": {
            "color": "#6552b8"
          },
          "string": {
            "color": "#1c684f"
          },
          "number": {
            "color": "#854c01"
          },
          "title": {
            "color": "#2059aa"
          },
          "attribute": {
            "color": "#9b3c80"
          },
          "type": {
            "color": "#9b3c80"
          },
          "operator": {
            "color": "#274029"
          }
        }
      },
      "dark": {
        "background": "#19301b",
        "surface": "#1c341e",
        "elevated-surface": "#243c26",
        "foreground": "#dae6da",
        "muted-foreground": "#9bb49c",
        "subtle-foreground": "#829d83",
        "border": "#4a6a4c",
        "disabled": "#4a6a4c",
        "card": "#1c341e",
        "card-foreground": "#dae6da",
        "popover": "#243c26",
        "popover-foreground": "#dae6da",
        "muted": "#132815",
        "sidebar": "#132815",
        "sidebar-border": "#4a6a4c",
        "border-strong": "#728e73",
        "input": "#728e73",
        "selected-foreground": "#dae6da",
        "secondary": "#243c26",
        "secondary-foreground": "#dae6da",
        "secondary-hover": "#334c35",
        "disabled-surface": "#1c341e",
        "skeleton": "#334c35",
        "hatch": "#334c35",
        "corner-mark": "#728e73",
        "code-comment": "#9bb49c",
        "accent-foreground": "#dae6da",
        "sidebar-foreground": "#dae6da",
        "sidebar-accent-foreground": "#dae6da",
        "syntax": {
          "comment": {
            "color": "#9bb49c",
            "font_style": "italic"
          },
          "keyword": {
            "color": "#c4b4f5"
          },
          "string": {
            "color": "#a7c97a"
          },
          "number": {
            "color": "#f1b27a"
          },
          "title": {
            "color": "#9bc2fb"
          },
          "attribute": {
            "color": "#eea7d6"
          },
          "type": {
            "color": "#eea7d6"
          },
          "operator": {
            "color": "#dae6da"
          }
        }
      }
    },
    "blueprint": {
      "light": {
        "foreground": "#283a54",
        "muted-foreground": "#4e5f77",
        "subtle-foreground": "#57677f",
        "border": "#a2afc3",
        "disabled": "#a2afc3",
        "card-foreground": "#283a54",
        "popover-foreground": "#283a54",
        "sidebar": "#e2e2d8",
        "sidebar-border": "#a2afc3",
        "border-strong": "#6b7b94",
        "input": "#6b7b94",
        "selected-foreground": "#283a54",
        "secondary-foreground": "#283a54",
        "secondary-hover": "#c9d1dd",
        "skeleton": "#c9d1dd",
        "hatch": "#c9d1dd",
        "corner-mark": "#6b7b94",
        "code-comment": "#4e5f77",
        "accent-foreground": "#283a54",
        "sidebar-foreground": "#283a54",
        "sidebar-accent-foreground": "#283a54",
        "syntax": {
          "comment": {
            "color": "#4e5f77",
            "font_style": "italic"
          },
          "keyword": {
            "color": "#6552b8"
          },
          "string": {
            "color": "#1c684f"
          },
          "number": {
            "color": "#854c01"
          },
          "title": {
            "color": "#2059aa"
          },
          "attribute": {
            "color": "#9b3c80"
          },
          "type": {
            "color": "#9b3c80"
          },
          "operator": {
            "color": "#283a54"
          }
        }
      },
      "dark": {
        "background": "#1a2a41",
        "surface": "#1e2e46",
        "elevated-surface": "#25364f",
        "foreground": "#dae3f1",
        "muted-foreground": "#9baec9",
        "subtle-foreground": "#8396b2",
        "border": "#4b6282",
        "disabled": "#4b6282",
        "card": "#1e2e46",
        "card-foreground": "#dae3f1",
        "popover": "#25364f",
        "popover-foreground": "#dae3f1",
        "sidebar": "#142338",
        "sidebar-border": "#4b6282",
        "border-strong": "#7387a5",
        "input": "#7387a5",
        "selected-foreground": "#dae3f1",
        "secondary": "#25364f",
        "secondary-foreground": "#dae3f1",
        "secondary-hover": "#344660",
        "disabled-surface": "#1e2e46",
        "skeleton": "#344660",
        "hatch": "#344660",
        "corner-mark": "#7387a5",
        "code-comment": "#9baec9",
        "accent-foreground": "#dae3f1",
        "sidebar-foreground": "#dae3f1",
        "sidebar-accent-foreground": "#dae3f1",
        "syntax": {
          "comment": {
            "color": "#9baec9",
            "font_style": "italic"
          },
          "keyword": {
            "color": "#c4b4f5"
          },
          "string": {
            "color": "#a7c97a"
          },
          "number": {
            "color": "#f1b27a"
          },
          "title": {
            "color": "#9bc2fb"
          },
          "attribute": {
            "color": "#eea7d6"
          },
          "type": {
            "color": "#eea7d6"
          },
          "operator": {
            "color": "#dae3f1"
          }
        }
      }
    },
    "aresta": {
      "light": {
        "background": "#e9e9e1",
        "surface": "#f1f1eb",
        "elevated-surface": "#f8f8f3",
        "foreground": "#273a53",
        "muted-foreground": "#4c5f77",
        "subtle-foreground": "#56687f",
        "border": "#a1afc2",
        "disabled": "#a1afc2",
        "card": "#f1f1eb",
        "card-foreground": "#273a53",
        "popover": "#f8f8f3",
        "popover-foreground": "#273a53",
        "muted": "#dddfd8",
        "sidebar": "#e2e2d8",
        "sidebar-border": "#a1afc2",
        "border-strong": "#6a7c93",
        "input": "#6a7c93",
        "selected-foreground": "#273a53",
        "secondary": "#dddfd8",
        "secondary-foreground": "#273a53",
        "secondary-hover": "#c9d2dd",
        "disabled-surface": "#e9e9e1",
        "skeleton": "#c9d2dd",
        "hatch": "#c9d2dd",
        "corner-mark": "#6a7c93",
        "code-comment": "#4c5f77",
        "accent-foreground": "#273a53",
        "sidebar-foreground": "#273a53",
        "sidebar-accent-foreground": "#273a53",
        "syntax": {
          "comment": {
            "color": "#4c5f77",
            "font_style": "italic"
          },
          "keyword": {
            "color": "#6552b8"
          },
          "string": {
            "color": "#1c684f"
          },
          "number": {
            "color": "#854c01"
          },
          "title": {
            "color": "#2059aa"
          },
          "attribute": {
            "color": "#9b3c80"
          },
          "type": {
            "color": "#9b3c80"
          },
          "operator": {
            "color": "#273a53"
          }
        }
      },
      "dark": {
        "background": "#182a41",
        "surface": "#1c2e46",
        "elevated-surface": "#23364f",
        "foreground": "#d9e3f0",
        "muted-foreground": "#9aaec8",
        "subtle-foreground": "#8196b1",
        "border": "#496282",
        "disabled": "#496282",
        "card": "#1c2e46",
        "card-foreground": "#d9e3f0",
        "popover": "#23364f",
        "popover-foreground": "#d9e3f0",
        "muted": "#132338",
        "sidebar": "#132338",
        "sidebar-border": "#496282",
        "border-strong": "#7188a4",
        "input": "#7188a4",
        "selected-foreground": "#d9e3f0",
        "secondary": "#23364f",
        "secondary-foreground": "#d9e3f0",
        "secondary-hover": "#324660",
        "disabled-surface": "#1c2e46",
        "skeleton": "#324660",
        "hatch": "#324660",
        "corner-mark": "#7188a4",
        "code-comment": "#9aaec8",
        "accent-foreground": "#d9e3f0",
        "sidebar-foreground": "#d9e3f0",
        "sidebar-accent-foreground": "#d9e3f0",
        "syntax": {
          "comment": {
            "color": "#9aaec8",
            "font_style": "italic"
          },
          "keyword": {
            "color": "#c4b4f5"
          },
          "string": {
            "color": "#a7c97a"
          },
          "number": {
            "color": "#f1b27a"
          },
          "title": {
            "color": "#9bc2fb"
          },
          "attribute": {
            "color": "#eea7d6"
          },
          "type": {
            "color": "#eea7d6"
          },
          "operator": {
            "color": "#d9e3f0"
          }
        }
      }
    },
    "noren": {
      "light": {
        "background": "#e9e9e1",
        "surface": "#f1f1eb",
        "elevated-surface": "#f8f8f3",
        "foreground": "#3c3935",
        "muted-foreground": "#605d5a",
        "subtle-foreground": "#696663",
        "border": "#b0adab",
        "disabled": "#b0adab",
        "card": "#f1f1eb",
        "card-foreground": "#3c3935",
        "popover": "#f8f8f3",
        "popover-foreground": "#3c3935",
        "muted": "#dddfd8",
        "sidebar": "#e2e2d8",
        "sidebar-border": "#b0adab",
        "border-strong": "#7d7a77",
        "input": "#7d7a77",
        "selected-foreground": "#3c3935",
        "secondary": "#dddfd8",
        "secondary-foreground": "#3c3935",
        "secondary-hover": "#d2d0cf",
        "disabled-surface": "#e9e9e1",
        "skeleton": "#d2d0cf",
        "hatch": "#d2d0cf",
        "corner-mark": "#7d7a77",
        "code-comment": "#605d5a",
        "accent-foreground": "#3c3935",
        "sidebar-foreground": "#3c3935",
        "sidebar-accent-foreground": "#3c3935",
        "syntax": {
          "comment": {
            "color": "#605d5a",
            "font_style": "italic"
          },
          "keyword": {
            "color": "#6552b8"
          },
          "string": {
            "color": "#1c684f"
          },
          "number": {
            "color": "#854c01"
          },
          "title": {
            "color": "#2059aa"
          },
          "attribute": {
            "color": "#9b3c80"
          },
          "type": {
            "color": "#9b3c80"
          },
          "operator": {
            "color": "#3c3935"
          }
        }
      },
      "dark": {
        "background": "#242a30",
        "surface": "#282e35",
        "elevated-surface": "#30363d",
        "foreground": "#dfe3e6",
        "muted-foreground": "#a6adb5",
        "subtle-foreground": "#8e959d",
        "border": "#59616a",
        "disabled": "#59616a",
        "card": "#282e35",
        "card-foreground": "#dfe3e6",
        "popover": "#30363d",
        "popover-foreground": "#dfe3e6",
        "muted": "#1e2329",
        "sidebar": "#1e2329",
        "sidebar-border": "#59616a",
        "border-strong": "#7f868f",
        "input": "#7f868f",
        "selected-foreground": "#dfe3e6",
        "secondary": "#30363d",
        "secondary-foreground": "#dfe3e6",
        "secondary-hover": "#3f464d",
        "disabled-surface": "#282e35",
        "skeleton": "#3f464d",
        "hatch": "#3f464d",
        "corner-mark": "#7f868f",
        "code-comment": "#a6adb5",
        "accent-foreground": "#dfe3e6",
        "sidebar-foreground": "#dfe3e6",
        "sidebar-accent-foreground": "#dfe3e6",
        "syntax": {
          "comment": {
            "color": "#a6adb5",
            "font_style": "italic"
          },
          "keyword": {
            "color": "#c4b4f5"
          },
          "string": {
            "color": "#a7c97a"
          },
          "number": {
            "color": "#f1b27a"
          },
          "title": {
            "color": "#9bc2fb"
          },
          "attribute": {
            "color": "#eea7d6"
          },
          "type": {
            "color": "#eea7d6"
          },
          "operator": {
            "color": "#dfe3e6"
          }
        }
      }
    }
  },
  "primaries": {
    "contrast": {
      "light": {
        "primary": "var(--foreground)",
        "primary-hover": "var(--muted-foreground)",
        "primary-foreground": "var(--background)",
        "sidebar-primary": "var(--foreground)",
        "sidebar-primary-foreground": "var(--background)"
      },
      "dark": {
        "primary": "var(--foreground)",
        "primary-hover": "var(--muted-foreground)",
        "primary-foreground": "var(--background)",
        "sidebar-primary": "var(--foreground)",
        "sidebar-primary-foreground": "var(--background)"
      }
    }
  },
  "typefaces": {
    "dm-sans": {
      "theme": {
        "font-sans": "DM Sans, Inter, system-ui, sans-serif",
        "font-heading": "DM Sans, Inter, system-ui, sans-serif"
      }
    }
  }
};
