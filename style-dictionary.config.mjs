import StyleDictionary from 'style-dictionary';

// Order matters: light-dark() takes the light value first.
const MODES = ['light', 'dark'];
// Must match the $extensions key in tokens/tokens.json: { "$extensions": { "com.momoi-labs.kiso": { "fontVariantNumeric": ... } } }.
const NAMESPACE = 'com.momoi-labs.kiso';

// accent.<name>.<role> overrides the same custom property that semantic.<role>
// declares, and accent.<name>.accent.<step> the one color.accent.<step> declares,
// so a [data-accent] block only has to remap names that already exist.
// neutral.<name>, primary.<name> and typeface.<name> are further axes of the
// same kind: each group becomes one [data-<axis>="<name>"] block. Later axes win
// over earlier ones on the same element, so a neutral replaces an accent's own
// canvas and a primary style replaces its fill.
const AXES = [
  ['accent', 'data-accent', 'color'],
  ['neutral', 'data-neutral', 'color'],
  ['primary', 'data-primary', 'color'],
  ['typeface', 'data-typeface', ''],
];
const AXIS = new Map(AXES.map(([group, attribute, prefix]) => [group, { attribute, prefix }]));
const varName = (path) => {
  if (path[0] === 'semantic') return '--color-' + path.slice(1).join('-');
  if (AXIS.has(path[0])) return '--' + [AXIS.get(path[0]).prefix, ...path.slice(2)].filter(Boolean).join('-');
  return '--' + path.join('-');
};
const TINT_REFERENCE_CHROMA = 0.1;
const tintCss = ([lightness, chroma]) =>
  'oklch(from var(--color-accent-500) ' + lightness + ' min(' + chroma + ', calc(c * ' + +(chroma / TINT_REFERENCE_CHROMA).toFixed(4) + ')) h)';

// Exact sRGB <-> OKLCH conversion used to precompute CSS relative-color
// `neutral.tinted` values per accent for runtimes without CSS relative colors (nsh).
function hexToSrgb(hex) {
  const clean = hex.replace('#', '');
  return [0, 2, 4].map((i) => parseInt(clean.slice(i, i + 2), 16) / 255);
}
function srgbToLinear(c) {
  return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
}
function linearToSrgb(c) {
  const clamped = Math.max(0, Math.min(1, c));
  return clamped <= 0.0031308 ? 12.92 * clamped : 1.055 * Math.pow(clamped, 1 / 2.4) - 0.055;
}
function srgbHexToOklch(hex) {
  const [r, g, b] = hexToSrgb(hex).map(srgbToLinear);
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  const L = 0.2104542553 * l + 0.7936177850 * m - 0.0040720468 * s;
  const a = 1.9779984951 * l - 2.4285922050 * m + 0.4505937099 * s;
  const b2 = 0.0259040371 * l + 0.7827717662 * m - 0.8086757660 * s;
  const C = Math.hypot(a, b2);
  const h = Math.atan2(b2, a);
  return [L, C, h];
}
function oklchToSrgbHex(L, C, h) {
  const a = C * Math.cos(h);
  const b = C * Math.sin(h);
  const l_ = L + 0.3963377774 * a + 0.2158037573 * b;
  const m_ = L - 0.1055613458 * a - 0.0638541728 * b;
  const s_ = L - 0.0894841775 * a - 1.2914855480 * b;
  const l = l_ * l_ * l_;
  const m = m_ * m_ * m_;
  const s = s_ * s_ * s_;
  const r = +4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s;
  const g = -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s;
  const b2 = -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s;
  return '#' + [r, g, b2].map((c) => Math.round(linearToSrgb(c) * 255).toString(16).padStart(2, '0')).join('');
}
function resolveTintHex(accent500Hex, [lightness, chroma]) {
  const [, c0, h0] = srgbHexToOklch(accent500Hex);
  const C = Math.min(chroma, c0 * (chroma / TINT_REFERENCE_CHROMA));
  return oklchToSrgbHex(lightness, C, h0);
}
const isRef = (v) => typeof v === 'string' && v.trim().startsWith('{');
const refVar = (ref) => 'var(' + varName(ref.replace(/[{}]/g, '').trim().split('.')) + ')';
const fail = (msg) => { throw new Error(msg); };

const colorCss = (c) => {
  if (!c || typeof c !== 'object') return fail('color must be an object, got ' + JSON.stringify(c));
  if (c.hex && (c.alpha === undefined || c.alpha === 1)) return c.hex;
  if (c.colorSpace === 'srgb' && Array.isArray(c.components) && c.components.length === 3) {
    const [r, g, b] = c.components.map((n) => Math.round(n * 255));
    return 'rgba(' + r + ', ' + g + ', ' + b + ', ' + (c.alpha ?? 1) + ')';
  }
  return fail('unsupported color value: ' + JSON.stringify(c));
};

const unitValueCss = (v) => {
  if (!v || typeof v !== 'object' || typeof v.value !== 'number' || typeof v.unit !== 'string') {
    return fail('dimension/duration must be { value, unit }, got ' + JSON.stringify(v));
  }
  return String(v.value) + v.unit;
};

const fontFamilyCss = (v) => (Array.isArray(v) ? v.join(', ') : String(v));

const cubicBezierCss = (v) => {
  if (!Array.isArray(v) || v.length !== 4 || !v.every((n) => typeof n === 'number')) {
    return fail('cubicBezier must be an array of 4 numbers, got ' + JSON.stringify(v));
  }
  return 'cubic-bezier(' + v.join(', ') + ')';
};

const shadowCss = (v) => {
  if (!v || typeof v !== 'object') return fail('shadow must be an object, got ' + JSON.stringify(v));
  // The shadow colour is a token in its own right (color.shadow.*), so it
  // arrives here as an alias and must stay a var() indirection.
  const color = isRef(v.color) ? refVar(v.color) : colorCss(v.color);
  return ['offsetX', 'offsetY', 'blur', 'spread'].map((k) => unitValueCss(v[k])).concat(color).join(' ');
};

// Serialize a value by its DTCG $type (not by JavaScript shape heuristics).
const render = (value, type) => {
  if (isRef(value)) return refVar(value);
  switch (type) {
    case 'color': return colorCss(value);
    case 'dimension':
    case 'duration': return unitValueCss(value);
    case 'fontFamily': return fontFamilyCss(value);
    case 'fontWeight':
    case 'number': return value;
    case 'cubicBezier': return cubicBezierCss(value);
    case 'shadow': return shadowCss(value);
    default: return fail('unsupported $type ' + type);
  }
};

// DTCG's $type enum has no angle, so hatch.angle is a number whose CSS unit
// rides in the namespaced extension. Without this the SCSS and TypeScript
// artifacts ship a bare `45` where a gradient needs `45deg`.
StyleDictionary.registerTransform({
  name: 'kiso/unit-extension',
  type: 'value',
  transitive: true,
  filter: (token) => Boolean(token.$extensions?.[NAMESPACE]?.unit),
  transform: (token) => String(token.$value) + token.$extensions[NAMESPACE].unit
});

StyleDictionary.registerTransform({
  name: 'kiso/duration-css',
  type: 'value',
  transitive: true,
  filter: (token) => token.$type === 'duration',
  transform: (token) => unitValueCss(token.$value)
});

function* walk(node, path = []) { for (const [key, value] of Object.entries(node)) { if (!value || typeof value !== 'object' || key.startsWith('$')) continue; if ('$value' in value) yield { path: [...path, key], token: value }; else yield* walk(value, [...path, key]); } }

const valueForMode = (token, mode) => token.$extensions?.mode?.[mode] ?? token.$value;
const block = (selector, entries) => selector + ' {\n' + entries.map(([n, v]) => '  ' + n + ': ' + v + ';').join('\n') + '\n}';

// [DTCG member, CSS custom-property suffix] pairs for typography composites.
const TYPOGRAPHY_MEMBERS = [
  ['fontFamily', 'font-family'],
  ['fontSize', 'font-size'],
  ['fontWeight', 'font-weight'],
  ['letterSpacing', 'letter-spacing'],
  ['lineHeight', 'line-height']
];
const TYPOGRAPHY_TYPES = { fontFamily: 'fontFamily', fontSize: 'dimension', fontWeight: 'fontWeight', letterSpacing: 'dimension', lineHeight: 'number' };

StyleDictionary.registerFormat({
  name: 'css/kiso-themes',
  format: ({ dictionary }) => {
    const tokens = [...walk(dictionary.tokens)];

    // token.original holds the pre-resolution values, so alias references
    // survive Style Dictionary's parse-time resolution and are emitted as
    // var() indirections, required for mode-aware primitives (e.g. the ink
    // roles --color-link and --color-focus flowing from --color-accent-base).
    // Typography composites (type.role.*) expand to one custom property per
    // DTCG sub-property.
    const expanded = [];
    let globalFontVariantNumeric;
    for (const { path, token } of tokens) {
      const src = token.original || token;
      const type = token.$type || src.$type;
      if (type === 'typography') {
        for (const [member, suffix] of TYPOGRAPHY_MEMBERS) {
          expanded.push({ path: [...path, suffix], value: (mode) => render(src.$value[member], TYPOGRAPHY_TYPES[member]) });
        }
        const fontVariantNumeric = src.$extensions?.[NAMESPACE]?.fontVariantNumeric;
        if (fontVariantNumeric) globalFontVariantNumeric = globalFontVariantNumeric ?? fontVariantNumeric;
      } else {
        // DTCG has no angle type, so hatch.angle is a number carrying its CSS
        // unit in the namespaced extension.
        const unit = src.$extensions?.[NAMESPACE]?.unit ?? '';
        expanded.push({ path, value: (mode) => render(valueForMode(src, mode), type) + unit, tint: src.$extensions?.[NAMESPACE]?.tint });
      }
    }

    // font-variant-numeric has no DTCG string token type and is not a
    // typography member, so it lives as a namespaced extension on the role
    // that uses it (type.role.numeric) and is emitted as the single global
    // --font-variant-numeric feature token.
    if (globalFontVariantNumeric) expanded.push({ path: ['font', 'variant-numeric'], value: (mode) => globalFontVariantNumeric });

    // Every custom property is declared exactly once. A token whose two modes
    // differ is emitted as CSS light-dark(), which resolves against the
    // inherited color-scheme — so "follow the OS" needs no media query and no
    // JS, and an explicit choice only has to flip color-scheme.
    const declare = ({ path, value }) => {
      const [light, dark] = MODES.map((mode) => value(mode));
      return [varName(path), light === dark ? dark : 'light-dark(' + light + ', ' + dark + ')'];
    };
    const rendered = expanded.filter(({ path }) => !AXIS.has(path[0])).map(declare);

    // An accent theme is a second axis over the same properties: each
    // accent.<name> group becomes one [data-accent="<name>"] block that
    // restates only the roles that follow the hue. Values still use
    // light-dark(), so an accent and a theme compose without a cross product.
    const accents = new Map();
    for (const [group, { attribute }] of AXIS) for (const entry of expanded.filter(({ path }) => path[0] === group)) {
      const selector = '[' + attribute + '="' + entry.path[1] + '"]';
      if (!accents.has(selector)) accents.set(selector, []);
      accents.get(selector).push(declare(entry));
    }
    // A var() in a custom property resolves where the property is declared, so
    // :root's --color-link keeps the default ink under a nested [data-accent].
    // Restate every root property that reads, directly or through another,
    // one the accent remaps, so a container takes the accent as <html> does.
    const restated = new Map();
    const axis = (selector) => selector.slice(1, selector.indexOf('='));
    const owned = new Map();
    for (const [selector, entries] of accents) {
      if (!owned.has(axis(selector))) owned.set(axis(selector), new Set());
      for (const [name] of entries) owned.get(axis(selector)).add(name);
    }
    for (const [selector, entries] of accents) {
      const remapped = new Set(entries.map(([name]) => name));
      restated.set(selector, []);
      let grew = true;
      while (grew) {
        grew = false;
        for (const [name, value] of rendered) {
          if (remapped.has(name) || ![...value.matchAll(/var\((--[\w-]+)\)/g)].some(([, ref]) => remapped.has(ref))) continue;
          (owned.get(axis(selector)).has(name) ? entries : restated.get(selector)).push([name, value]);
          remapped.add(name);
          grew = true;
        }
      }
    }

    const tinted = new Map();
    for (const entry of expanded.filter(({ tint }) => tint)) {
      const selector = '[' + AXIS.get(entry.path[0]).attribute + '="' + entry.path[1] + '"]';
      if (!tinted.has(selector)) tinted.set(selector, []);
      tinted.get(selector).push(declare({ path: entry.path, value: (mode) => entry.tint[mode] ? tintCss(entry.tint[mode]) : entry.value(mode) }));
    }

    const reducedMotion = tokens
      .filter(({ path }) => path[0] === 'motion' && path[1] === 'duration')
      .map(({ path }) => [varName(path), '0s']);

    const out = [
      '/* Kiso design tokens — generated from tokens/tokens.json. Do not edit. */',
      block(':root', [['color-scheme', 'light dark'], ...rendered]),
      block('[data-theme="light"]', [['color-scheme', 'light']]),
      block('[data-theme="dark"]', [['color-scheme', 'dark']]),
      block(':where([data-theme])', rendered.filter(([name, value]) => name.endsWith('-base') && value.startsWith('light-dark('))),
      ...[...restated].filter(([, entries]) => entries.length).map(([selector, entries]) => block(selector, entries)),
      ...[...accents].map(([selector, entries]) => block(selector, entries)),
      ...[...tinted].map(([selector, entries]) => '@supports (color: oklch(from red l c h)) {\n' + block(selector, entries).split('\n').map((l) => '  ' + l).join('\n') + '\n}')
    ];
    if (reducedMotion.length) {
      const mediaBody = block(':root', reducedMotion).split('\n').map((l) => '  ' + l).join('\n');
      out.push('@media (prefers-reduced-motion: reduce) {\n' + mediaBody + '\n}');
    }
    return out.join('\n\n') + '\n';
  }
});

// A terminal cannot read CSS custom properties, so the Rust crate gets every
// theme resolved to plain sRGB: the default accent and each accent.<name>, in
// both modes. Resolution follows the CSS cascade: under an accent, a
// semantic.<role> or color.accent.<step> reference takes the accent's
// override when it has one. Roles with alpha are left out, because a terminal
// cell cannot blend.
StyleDictionary.registerFormat({
  name: 'rust/kiso-themes',
  format: ({ dictionary }) => {
    const byPath = new Map();
    for (const { path, token } of walk(dictionary.tokens)) byPath.set(path.join('.'), token.original || token);
    const lookup = (key) => byPath.get(key) ?? fail('unknown token ' + key);

    const resolve = (key, mode, accent) => {
      const path = key.split('.');
      if (accent && path[0] === 'semantic' && byPath.has(['accent', accent, path[1]].join('.'))) {
        key = ['accent', accent, path[1]].join('.');
      } else if (accent && path[0] === 'color' && path[1] === 'accent' && byPath.has(['accent', accent, 'accent', path[2]].join('.'))) {
        key = ['accent', accent, 'accent', path[2]].join('.');
      }
      const value = valueForMode(lookup(key), mode);
      return isRef(value) ? resolve(value.replace(/[{}]/g, '').trim(), mode, accent) : value;
    };

    const rgb = (c) => {
      if (c.hex && c.hex.length === 7) return [1, 3, 5].map((i) => parseInt(c.hex.slice(i, i + 2), 16));
      return c.components.map((n) => Math.round(n * 255));
    };
    const opaque = (c) => c && typeof c === 'object' && (c.alpha === undefined || c.alpha === 1);

    const accents = Object.keys(dictionary.tokens.accent ?? {});
    const themes = [{ name: '', accent: undefined }, ...accents.map((name) => ({ name, accent: name }))]
      .flatMap((t) => MODES.map((mode) => ({ ...t, mode })));

    const roles = Object.keys(dictionary.tokens.semantic)
      .filter((role) => themes.every((t) => opaque(resolve('semantic.' + role, t.mode, t.accent))));

    const field = (role) => role.replace(/-/g, '_');
    const constName = (t) => [t.name, t.mode].filter(Boolean).join('_').toUpperCase();
    const hex = (n) => '0x' + n.toString(16).padStart(2, '0');
    const doc = (text, indent) => text ? indent + '/// ' + text + '\n' : '';

    const struct = roles.map((role) => doc(lookup('semantic.' + role).$description, '    ') + '    pub ' + field(role) + ': Rgb,').join('\n');
    const consts = themes.map((t) => {
      const what = (t.name ? 'The ' + t.name + ' accent' : 'The default accent') + ', ' + t.mode + ' mode.';
      const body = roles.map((role) => '    ' + field(role) + ': [' + rgb(resolve('semantic.' + role, t.mode, t.accent)).map(hex).join(', ') + '],').join('\n');
      return '/// ' + what + '\npub const ' + constName(t) + ': Theme = Theme {\n' + body + '\n};';
    });

    return [
      '// Kiso design tokens, generated from tokens/tokens.json. Do not edit.',
      '/// The opaque semantic colors of one Kiso theme, as sRGB.\n#[derive(Clone, Copy, Debug, PartialEq, Eq)]\npub struct Theme {\n' + struct + '\n}',
      ...consts
    ].join('\n\n') + '\n';
  }
});

const buildPath = 'tokens/build/';

// Native Shell (nsh) consumes shadcn-style `cssVars` (`theme`, `light`, `dark`)
// plus arbitrary custom semantic tokens and a `syntax` group. Emit both the
// default drop-in `theme.json` and a composable `themes.json` covering every
// Kiso axis (`accent`, `neutral`, `primary`, `typeface`) so apps and
// `@momoi-labs/kiso-nsh` stay 100% synchronized with `tokens/tokens.json`.
function createNshResolver(tokens) {
  const byPath = new Map();
  for (const { path, token } of walk(tokens)) byPath.set(path.join('.'), token.original || token);
  const lookup = (key) => byPath.get(key) ?? fail('unknown token ' + key);

  const resolveRaw = (key, mode, overrides = {}) => {
    const path = key.split('.');
    const { accent, neutral, primary, typeface } = overrides;
    if (primary && path[0] === 'semantic' && byPath.has(['primary', primary, path[1]].join('.'))) {
      key = ['primary', primary, path[1]].join('.');
    } else if (neutral && path[0] === 'semantic' && byPath.has(['neutral', neutral, path[1]].join('.'))) {
      key = ['neutral', neutral, path[1]].join('.');
    } else if (accent && path[0] === 'semantic' && byPath.has(['accent', accent, path[1]].join('.'))) {
      key = ['accent', accent, path[1]].join('.');
    } else if (accent && path[0] === 'color' && path[1] === 'accent' && byPath.has(['accent', accent, 'accent', path[2]].join('.'))) {
      key = ['accent', accent, 'accent', path[2]].join('.');
    } else if (typeface && path[0] === 'font' && byPath.has(['typeface', typeface, 'font', path[1]].join('.'))) {
      key = ['typeface', typeface, 'font', path[1]].join('.');
    }
    const token = lookup(key);
    const value = valueForMode(token, mode);
    if (isRef(value)) {
      return resolveRaw(value.replace(/[{}]/g, '').trim(), mode, overrides);
    }
    return { value, type: token.$type };
  };

  const resolveCss = (key, mode, overrides = {}) => {
    const { value, type, token } = resolveRawWithMeta(key, mode, overrides);
    const tint = token?.$extensions?.[NAMESPACE]?.tint?.[mode];
    if (tint && overrides.neutral === 'tinted') {
      const accent500 = resolveRaw('color.accent.500', mode, overrides).value;
      if (accent500?.hex) return resolveTintHex(accent500.hex, tint);
    }
    return render(value, type);
  };

  const resolveRawWithMeta = (key, mode, overrides = {}) => {
    const path = key.split('.');
    const { accent, neutral, primary, typeface } = overrides;
    if (primary && path[0] === 'semantic' && byPath.has(['primary', primary, path[1]].join('.'))) {
      key = ['primary', primary, path[1]].join('.');
    } else if (neutral && path[0] === 'semantic' && byPath.has(['neutral', neutral, path[1]].join('.'))) {
      key = ['neutral', neutral, path[1]].join('.');
    } else if (accent && path[0] === 'semantic' && byPath.has(['accent', accent, path[1]].join('.'))) {
      key = ['accent', accent, path[1]].join('.');
    } else if (accent && path[0] === 'color' && path[1] === 'accent' && byPath.has(['accent', accent, 'accent', path[2]].join('.'))) {
      key = ['accent', accent, 'accent', path[2]].join('.');
    } else if (typeface && path[0] === 'font' && byPath.has(['typeface', typeface, 'font', path[1]].join('.'))) {
      key = ['typeface', typeface, 'font', path[1]].join('.');
    }
    const token = lookup(key);
    const value = valueForMode(token, mode);
    if (isRef(value)) {
      return resolveRawWithMeta(value.replace(/[{}]/g, '').trim(), mode, overrides);
    }
    return { value, type: token.$type, token };
  };

  const semanticRoles = Object.keys(tokens.semantic ?? {}).filter((k) => !k.startsWith('$'));

  const buildModeVars = (mode, overrides = {}) => {
    const out = {};
    for (const role of semanticRoles) {
      out[role] = resolveCss('semantic.' + role, mode, overrides);
    }
    // Keep Kiso's ink accent under `accent-ink` while giving shadcn/nsh base
    // components the tinted highlight surface under `accent`.
    out['accent-ink'] = out['accent'];
    out['accent'] = out['accent-surface'];
    out['accent-foreground'] = out['foreground'];
    out['destructive'] = out['danger'];
    out['destructive-foreground'] = out['danger-foreground'];
    out['sidebar-foreground'] = out['foreground'];
    out['sidebar-primary'] = out['primary'];
    out['sidebar-primary-foreground'] = out['primary-foreground'];
    out['sidebar-accent'] = out['accent-surface'];
    out['sidebar-accent-foreground'] = out['foreground'];
    out['sidebar-ring'] = out['focus'];
    out['log-surface'] = resolveCss('color.neutral.950', mode, overrides);
    out['log-foreground'] = resolveCss('color.neutral.300', mode, overrides);
    out['log-muted'] = resolveCss('color.neutral.500', mode, overrides);

    if (tokens.syntax) {
      const syn = (name) => resolveCss('syntax.' + name, mode, overrides);
      out.syntax = {
        comment: { color: syn('comment'), font_style: 'italic' },
        keyword: { color: syn('keyword') },
        string: { color: syn('string') },
        number: { color: syn('number') },
        title: { color: syn('function') },
        attribute: { color: syn('type') },
        type: { color: syn('type') },
        operator: { color: syn('operator') }
      };
    }
    return out;
  };

  const buildThemeVars = (overrides = {}) => {
    const out = {
      radius: resolveCss('radius.md', 'light', overrides),
      'radius-xs': resolveCss('radius.xs', 'light', overrides),
      'radius-sm': resolveCss('radius.sm', 'light', overrides),
      'radius-md': resolveCss('radius.md', 'light', overrides),
      'radius-lg': resolveCss('radius.lg', 'light', overrides),
      'radius-surface': resolveCss('radius.surface', 'light', overrides),
      'font-sans': resolveCss('font.body', 'light', overrides),
      'font-heading': resolveCss('font.heading', 'light', overrides),
      'font-mono': resolveCss('font.mono', 'light', overrides)
    };
    const sizeMap = [
      ['xs', 'metadata', 'normal'],
      ['sm', 'label', 'normal'],
      ['base', 'body', 'normal'],
      ['lg', 'h3', 'tight'],
      ['xl', 'h2', 'tight'],
      ['2xl', 'h1', 'tight'],
      ['3xl', 'display', 'tight']
    ];
    for (const [step, sizeKey, lhKey] of sizeMap) {
      if (byPath.has('type.size.' + sizeKey)) {
        out['text-' + step] = resolveCss('type.size.' + sizeKey, 'light', overrides);
        if (byPath.has('type.line-height.' + lhKey)) {
          out['text-' + step + '--line-height'] = String(resolveCss('type.line-height.' + lhKey, 'light', overrides));
        }
      }
    }
    return out;
  };

  const buildTheme = (overrides = {}) => ({
    cssVars: {
      theme: buildThemeVars(overrides),
      light: buildModeVars('light', overrides),
      dark: buildModeVars('dark', overrides)
    }
  });

  const diffObj = (base, target) => {
    const delta = {};
    for (const [k, v] of Object.entries(target)) {
      if (JSON.stringify(base[k]) !== JSON.stringify(v)) delta[k] = v;
    }
    return delta;
  };

  return { buildTheme, diffObj };
}

StyleDictionary.registerFormat({
  name: 'nsh/kiso-theme',
  format: ({ dictionary }) => {
    const { buildTheme } = createNshResolver(dictionary.tokens);
    return JSON.stringify(buildTheme(), null, 2) + '\n';
  }
});

StyleDictionary.registerFormat({
  name: 'nsh/kiso-themes',
  format: ({ dictionary }) => {
    const { buildTheme, diffObj } = createNshResolver(dictionary.tokens);
    const base = buildTheme();
    const axisNames = (group) => Object.keys(dictionary.tokens[group] ?? {}).filter((k) => !k.startsWith('$'));

    const axisDiff = (axisKey, name) => {
      const next = buildTheme({ [axisKey]: name });
      const entry = {};
      const themeDelta = diffObj(base.cssVars.theme, next.cssVars.theme);
      const lightDelta = diffObj(base.cssVars.light, next.cssVars.light);
      const darkDelta = diffObj(base.cssVars.dark, next.cssVars.dark);
      if (Object.keys(themeDelta).length) entry.theme = themeDelta;
      if (Object.keys(lightDelta).length) entry.light = lightDelta;
      if (Object.keys(darkDelta).length) entry.dark = darkDelta;
      return entry;
    };

    const accents = Object.fromEntries(axisNames('accent').map((name) => [name, axisDiff('accent', name)]));
    const neutrals = Object.fromEntries(axisNames('neutral').map((name) => [name, axisDiff('neutral', name)]));
    // Primary styles like `contrast` reference semantic foreground/background so
    // they adapt cleanly when composed over any neutral axis.
    const primaries = Object.fromEntries(axisNames('primary').map((name) => {
      const group = dictionary.tokens.primary[name];
      const light = {};
      const dark = {};
      for (const [role, token] of Object.entries(group)) {
        if (role.startsWith('$')) continue;
        const src = token.original || token;
        const formatVal = (mode) => {
          const val = valueForMode(src, mode);
          if (isRef(val)) {
            const parts = val.replace(/[{}]/g, '').trim().split('.');
            if (parts[0] === 'semantic') return 'var(--' + parts.slice(1).join('-') + ')';
          }
          return render(val, src.$type || token.$type);
        };
        light[role] = formatVal('light');
        dark[role] = formatVal('dark');
      }
      if ('primary' in light) {
        light['sidebar-primary'] = light['primary'];
        dark['sidebar-primary'] = dark['primary'];
      }
      if ('primary-foreground' in light) {
        light['sidebar-primary-foreground'] = light['primary-foreground'];
        dark['sidebar-primary-foreground'] = dark['primary-foreground'];
      }
      return [name, { light, dark }];
    }));
    const typefaces = Object.fromEntries(axisNames('typeface').map((name) => [name, axisDiff('typeface', name)]));
    // Exact per-accent OKLCH tinted neutrals so `neutral: "tinted"` matches CSS
    // `oklch(from var(--color-accent-500) ...)` across all 15 accents in NSH.
    const tintedByAccent = Object.fromEntries(
      axisNames('accent').map((accentName) => {
        const accentTheme = buildTheme({ accent: accentName });
        const tintedTheme = buildTheme({ accent: accentName, neutral: 'tinted' });
        const entry = {};
        const lightDelta = diffObj(accentTheme.cssVars.light, tintedTheme.cssVars.light);
        const darkDelta = diffObj(accentTheme.cssVars.dark, tintedTheme.cssVars.dark);
        if (Object.keys(lightDelta).length) entry.light = lightDelta;
        if (Object.keys(darkDelta).length) entry.dark = darkDelta;
        return [accentName, entry];
      })
    );

    return JSON.stringify({ base, accents, neutrals, tintedByAccent, primaries, typefaces }, null, 2) + '\n';
  }
});
const webValueTransforms = [
  'attribute/cti',
  'kiso/duration-css',
  'kiso/unit-extension',
  'size/rem',
  'color/css',
  'fontFamily/css',
  'cubicBezier/css',
  'typography/css/shorthand',
  'shadow/css/shorthand'
];

export default {
  source: ['tokens/tokens.json'],
  platforms: {
    css: {
      transforms: ['attribute/cti', 'name/kebab'],
      buildPath,
      files: [{ destination: 'tokens.css', format: 'css/kiso-themes' }]
    },
    json: {
      transforms: ['name/kebab'],
      buildPath,
      files: [{ destination: 'tokens.json', format: 'json/flat' }]
    },
    typescript: {
      transforms: ['name/camel', ...webValueTransforms],
      buildPath,
      files: [{ destination: 'tokens.d.ts', format: 'typescript/es6-declarations' }]
    },
    scss: {
      transforms: ['name/kebab', ...webValueTransforms],
      buildPath,
      files: [{ destination: 'tokens.scss', format: 'scss/variables' }]
    },
    rust: {
      transforms: ['attribute/cti'],
      buildPath: 'crates/kiso-tokens/src/',
      files: [{ destination: 'tokens.rs', format: 'rust/kiso-themes' }]
    },
    nsh: {
      transforms: ['attribute/cti', 'name/kebab'],
      buildPath: buildPath + 'nsh/',
      files: [
        { destination: 'theme.json', format: 'nsh/kiso-theme' },
        { destination: 'themes.json', format: 'nsh/kiso-themes' }
      ]
    }
  }
};
