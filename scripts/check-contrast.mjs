#!/usr/bin/env node

import { readFile } from 'node:fs/promises';

const tokensPath = process.argv[2] ?? 'tokens/tokens.json';
const backgrounds = ['background', 'surface', 'elevated-surface', 'sidebar'];
const textRoles = new Map([
  ['foreground', 4.5],
  ['muted-foreground', 4.5],
  // link, not primary: since the ink/fill split, primary is the deep fill and
  // is not text-eligible on dark; the text-eligible ink is link (accent.base).
  ['link', 4.5],
  ['accent', 4.5],
  ['success', 4.5],
  ['warning', 4.5],
  ['danger', 4.5],
  ['info', 4.5],
  // Syntax roles are aliases, but code text is small, so gate them directly.
  ['code-comment', 4.5],
  ['code-keyword', 4.5],
  ['code-string', 4.5],
  ['code-constant', 4.5],
  ['code-name', 4.5],
  ['subtle-foreground', 3],
]);

const syntaxRoles = ['keyword', 'string', 'comment', 'number', 'function', 'type', 'operator', 'punctuation'];

// Roles that draw a line or a boundary rather than text: WCAG 1.4.11.
const nonTextRoles = new Map([
  ['border-strong', 3],
  ['corner-mark', 3],
  ...Array.from({ length: 5 }, (_, index) => [`chart-${index + 1}`, 3]),
]);

// A foreground role painted on top of a filled role, not on a surface. This is
// the pair that a system without a *-foreground slot gets wrong: the fill is
// applied, the text keeps the page foreground, and the control turns into an
// outline. Each pair is checked in both themes.
const fillPairs = [
  ['primary-foreground', 'primary', 4.5],
  ['primary-foreground', 'primary-hover', 4.5],
  ['danger-foreground', 'danger', 4.5],
  ['secondary-foreground', 'secondary', 4.5],
  ['selected-foreground', 'selected', 4.5],
  ['accent', 'selected', 3],
  ['card-foreground', 'card', 4.5],
  ['popover-foreground', 'popover', 4.5],
  ['danger-solid-foreground', 'danger-solid', 4.5],
  ['warning-solid-foreground', 'warning-solid', 4.5],
  ['info-solid-foreground', 'info-solid', 4.5],
  ['success-solid-foreground', 'success-solid', 4.5],
];
const chromePairs = [
  ['50', '900', 4.5],
  ['50', '950', 4.5],
  ['200', '900', 4.5],
  ['200', '950', 4.5],
  ['300', '900', 3],
  ['300', '950', 3],
  ['50', '700', 4.5],
];

function tokenAt(tokens, path) {
  const token = path.split('.').reduce((node, segment) => node?.[segment], tokens);
  if (!token || typeof token !== 'object' || !('$value' in token)) {
    throw new Error(`missing token {${path}}`);
  }
  return token;
}

// An accent theme is a layer over the default: accent.<name>.<role> replaces
// semantic.<role>, and accent.<name>.accent.<step> replaces color.accent.<step>,
// exactly as the emitted [data-accent] block overrides those custom properties.
// neutral.<name> and primary.<name> are later layers of the same kind: their
// blocks come after the accents, so they win where they restate a role.
function overridePath(tokens, path, context) {
  if (!context) return path;
  const [group, ...rest] = path.split('.');
  const exists = (candidate) => {
    const node = candidate.split('.').reduce((current, segment) => current?.[segment], tokens);
    return node && '$value' in node;
  };
  if (group === 'semantic') {
    for (const [layer, name] of [['primary', context.primary], ['neutral', context.neutral], ['accent', context.accent]]) {
      const candidate = name && `${layer}.${name}.${rest.join('.')}`;
      if (candidate && exists(candidate)) return candidate;
    }
  }
  if (group === 'color' && rest[0] === 'accent' && context.accent) {
    const candidate = `accent.${context.accent}.accent.${rest.slice(1).join('.')}`;
    if (exists(candidate)) return candidate;
  }
  return path;
}

function resolveToken(tokens, path, theme, accent, chain = []) {
  if (chain.includes(path)) {
    throw new Error(`circular token reference: ${[...chain, path].join(' -> ')}`);
  }

  path = overridePath(tokens, path, accent);
  const token = tokenAt(tokens, path);
  const tint = token.$extensions?.['com.momoi-labs.kiso']?.tint?.[theme];
  if (tint) return tinted(resolveToken(tokens, 'color.accent.500', theme, accent, [...chain, path]), tint);
  const value = token.$extensions?.mode?.[theme] ?? token.$value;
  if (typeof value === 'string') {
    const reference = value.match(/^\{([^{}]+)\}$/);
    if (reference) return resolveToken(tokens, reference[1], theme, accent, [...chain, path]);
    if (/^#[\da-f]{3}([\da-f]{3})?$/i.test(value)) return value;
  }
  if (value && typeof value === 'object' && /^#[\da-f]{3}([\da-f]{3})?$/i.test(value.hex)) {
    return value.hex;
  }

  throw new Error(`unsupported color value for {${path}} in theme=${theme}`);
}

const TINT_REFERENCE_CHROMA = 0.1;

function tinted(accentHex, [lightness, chroma]) {
  const [r, g, b] = rgb(accentHex).map(linear);
  const [l, m, s] = [
    0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b,
    0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b,
    0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b,
  ].map(Math.cbrt);
  const a = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s;
  const bb = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s;
  const hue = Math.atan2(bb, a);
  const c = Math.min(chroma, Math.hypot(a, bb) * chroma / TINT_REFERENCE_CHROMA);
  const [la, ma, sa] = [
    lightness + 0.3963377774 * c * Math.cos(hue) + 0.2158037573 * c * Math.sin(hue),
    lightness - 0.1055613458 * c * Math.cos(hue) - 0.0638541728 * c * Math.sin(hue),
    lightness - 0.0894841775 * c * Math.cos(hue) - 1.291485548 * c * Math.sin(hue),
  ].map((value) => value ** 3);
  const channels = [
    4.0767416621 * la - 3.3077115913 * ma + 0.2309699292 * sa,
    -1.2684380046 * la + 2.6097574011 * ma - 0.3413193965 * sa,
    -0.0041960863 * la - 0.7034186147 * ma + 1.707614701 * sa,
  ];
  return '#' + channels
    .map((value) => Math.round(Math.min(1, Math.max(0, gamma(value))) * 255).toString(16).padStart(2, '0'))
    .join('');
}

const linear = (channel) => (channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4);
const gamma = (channel) => (channel <= 0.0031308 ? 12.92 * channel : 1.055 * channel ** (1 / 2.4) - 0.055);

function rgb(hex) {
  const digits = hex.slice(1);
  const expanded = digits.length === 3
    ? [...digits].map((digit) => digit + digit).join('')
    : digits;
  return [0, 2, 4].map((offset) => Number.parseInt(expanded.slice(offset, offset + 2), 16) / 255);
}

function luminance(hex) {
  const channels = rgb(hex).map(linear);
  return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
}

function contrast(first, second) {
  const [lighter, darker] = [luminance(first), luminance(second)].sort((a, b) => b - a);
  return (lighter + 0.05) / (darker + 0.05);
}

function roleColor(tokens, role, theme, accent) {
  return resolveToken(tokens, `semantic.${role}`, theme, accent);
}

async function main() {
  const tokens = JSON.parse(await readFile(tokensPath, 'utf8'));
  const failures = [];
  const names = (group) => [undefined, ...Object.keys(tokens[group] ?? {}).filter((key) => !key.startsWith('$'))];
  const accents = names('accent');
  const contexts = accents.flatMap((accent) => names('neutral').flatMap((neutral) => names('primary').map((primary) => ({ accent, neutral, primary }))));

  for (const accent of contexts) for (const theme of ['dark', 'light']) {
    const where = `theme=${theme}${accent.accent ? ` accent=${accent.accent}` : ''}${accent.neutral ? ` neutral=${accent.neutral}` : ''}${accent.primary ? ` primary=${accent.primary}` : ''}`;
    for (const [role, minimum] of textRoles) {
      for (const background of backgrounds) {
        const ratio = contrast(
          roleColor(tokens, role, theme, accent),
          roleColor(tokens, background, theme, accent),
        );
        if (ratio < minimum) {
          failures.push(
            `role=${role} ${where} bg=${background} ratio=${ratio.toFixed(2)}:1 (need ${minimum}:1)`,
          );
        }
      }
    }

    for (const role of syntaxRoles) {
      for (const background of backgrounds) {
        const ratio = contrast(
          resolveToken(tokens, `syntax.${role}`, theme, accent),
          roleColor(tokens, background, theme, accent),
        );
        if (ratio < 4.5) {
          failures.push(
            `syntax=${role} ${where} bg=${background} ratio=${ratio.toFixed(2)}:1 (need 4.5:1)`,
          );
        }
      }
    }

    for (const [role, minimum] of nonTextRoles) {
      for (const background of backgrounds) {
        const ratio = contrast(
          roleColor(tokens, role, theme, accent),
          roleColor(tokens, background, theme, accent),
        );
        if (ratio < minimum) {
          failures.push(
            `role=${role} ${where} bg=${background} ratio=${ratio.toFixed(2)}:1 (need ${minimum}:1)`,
          );
        }
      }
    }

    for (const [role, fill, minimum] of fillPairs) {
      const ratio = contrast(roleColor(tokens, role, theme, accent), roleColor(tokens, fill, theme, accent));
      if (ratio < minimum) {
        failures.push(
          `role=${role} ${where} on=${fill} ratio=${ratio.toFixed(2)}:1 (need ${minimum}:1)`,
        );
      }
    }

    const focusRatio = contrast(
      roleColor(tokens, 'focus', theme, accent),
      roleColor(tokens, 'background', theme, accent),
    );
    if (focusRatio < 3) {
      failures.push(
        `role=focus ${where} bg=background ratio=${focusRatio.toFixed(2)}:1 (need 3:1)`,
      );
    }
  }

  for (const accent of accents) for (const [step, fill, minimum] of chromePairs) {
    const context = { accent };
    const ratio = contrast(
      resolveToken(tokens, `color.accent.${step}`, 'light', context),
      resolveToken(tokens, `color.accent.${fill}`, 'light', context),
    );
    if (ratio < minimum) {
      failures.push(
        `chrome=solid${accent ? ` accent=${accent}` : ''} accent-${step} on=accent-${fill} ratio=${ratio.toFixed(2)}:1 (need ${minimum}:1)`,
      );
    }
  }

  if (failures.length > 0) {
    console.error(`AA contrast check failed (${failures.length} combinations):`);
    for (const failure of failures) console.error(`- ${failure}`);
    process.exitCode = 1;
    return;
  }

  console.log(
    `AA contrast check passed: ${textRoles.size * backgrounds.length * 2} text, `
    + `${syntaxRoles.length * backgrounds.length * 2} syntax, `
    + `${nonTextRoles.size * backgrounds.length * 2} non-text, ${fillPairs.length * 2} on-fill `
    + `and 2 focus combinations across dark and light themes, for ${contexts.length} accent, neutral and primary combinations; `
    + `${chromePairs.length * accents.length} solid chrome combinations.`,
  );
}

main().catch((error) => {
  console.error(`AA contrast check could not run: ${error.message}`);
  process.exitCode = 1;
});
