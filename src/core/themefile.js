// Themes in their own file (item 7C). A theme with pictures lives in themes/<id>/ and the build turns it into
// dist/pg-dash-theme-<id>.json: {id, version, css}. Only styles and pictures (as data: addresses), never script.
// A display fetches the file when the theme shows, first from beside the main file, then from jsDelivr at this release's tag
// (the Marketplace installs only the main file: docs/THEME-FILES.md). The browser's cache keeps it; nothing is installed, and the
// page keeps only the theme on screen and the one before it.

/** Themes whose styles come from their own file. */
export const FILE_SKINS = ['christmas', 'winter', 'spring', 'summer', 'fall', 'halloween', 'datarain', 'sakura', 'beach', 'lodge', 'chalet', 'hyperspace', 'command', 'kaiju'];
/** Seasonal themes: Flat underneath (its modes, accent and layouts), with the theme's palette and decorations over it. */
export const SEASON_SKINS = ['christmas', 'winter', 'spring', 'summer', 'fall', 'halloween'];
/** Inspired themes (item 8e): Flat underneath too, but with colors of their own, so the display's accent and Color don't apply. */
export const INSPIRED_SKINS = ['datarain', 'sakura', 'beach', 'lodge', 'chalet', 'hyperspace', 'command', 'kaiju'];
/** Every theme drawn over Flat: the card keeps data-skin=flat and carries data-season=<id> once its file is in. */
export const OVER_FLAT_SKINS = [...SEASON_SKINS, ...INSPIRED_SKINS];

/**
 * Each theme's own settings, shown in Settings → Appearance while it's chosen: [key, label, [[value, label], …]], the first value
 * the default. The card carries each as data-t-<key>, which the theme file's styles read.
 */
export const THEME_OPTS = {
  christmas: [['lights', 'Lights', [['twinkle', 'Twinkle'], ['chase', 'Chase'], ['steady', 'Steady'], ['off', 'Off']]], ['snow', 'Snow', [['off', 'Off'], ['on', 'On']]]],
  winter: [['snow', 'Snowfall', [['gentle', 'Gentle'], ['heavy', 'Heavy'], ['off', 'Off']]]],
  spring: [['petals', 'Petals', [['gentle', 'Gentle'], ['many', 'Many'], ['off', 'Off']]]],
  summer: [['shimmer', 'Sun shimmer (light mode)', [['on', 'On'], ['off', 'Off']]], ['fireflies', 'Fireflies (dark mode)', [['on', 'On'], ['off', 'Off']]]],
  fall: [['leaves', 'Falling leaves', [['gentle', 'Gentle'], ['many', 'Many'], ['off', 'Off']]]],
  halloween: [['fog', 'Fog', [['on', 'On'], ['off', 'Off']]], ['bats', 'Bats', [['on', 'On'], ['off', 'Off']]]],
  datarain: [['rain', 'Falling code', [['gentle', 'Gentle'], ['fast', 'Fast'], ['off', 'Off']]]],
  sakura: [['rain', 'Rain', [['on', 'On'], ['off', 'Off']]]],
  beach: [['waves', 'Waves', [['on', 'On'], ['off', 'Off']]], ['gulls', 'Gulls', [['on', 'On'], ['off', 'Off']]]],
  lodge: [['mist', 'Valley mist', [['on', 'On'], ['off', 'Off']]]],
  chalet: [['fire', 'Fireplace', [['flicker', 'Flicker'], ['steady', 'Steady'], ['off', 'Off']]], ['snow', 'Snow outside', [['on', 'On'], ['off', 'Off']]]],
  hyperspace: [['stars', 'Stars', [['cruise', 'Cruise'], ['jump', 'Jump'], ['off', 'Still']]]],
  command: [['lights', 'Console lights', [['blink', 'Blink'], ['steady', 'Steady']]]],
  kaiju: [['alert', 'Alert bar', [['flicker', 'Flicker'], ['steady', 'Steady'], ['off', 'Off']]], ['ash', 'Falling ash', [['on', 'On'], ['off', 'Off']]]],
};

/** A theme's effects as they were drawn, all of them (2.25.0): the first value of each that isn't 'off'. Animation decides whether they move. */
export const themeFull = skin => Object.fromEntries((THEME_OPTS[skin] || []).map(([k, , choices]) => [k, (choices.find(([v]) => v !== 'off') || choices[0])[0]]));

/** The saved theme settings, cleaned: only known themes, keys and values are kept. */
export function normalizeThemeOpts(v) {
  const out = {};
  for (const [skin, opts] of Object.entries(THEME_OPTS)) {
    const saved = v && typeof v === 'object' && v[skin] && typeof v[skin] === 'object' ? v[skin] : {}, keep = {};
    for (const [k, , choices] of opts) if (choices.some(([c]) => c === saved[k])) keep[k] = saved[k];
    if (Object.keys(keep).length) out[skin] = keep;
  }
  return out;
}

/** A theme's settings with their defaults filled in: {lights: 'twinkle', snow: 'off'}. */
export const themeOptsOf = (saved, skin) => Object.fromEntries((THEME_OPTS[skin] || []).map(([k, , c]) => [k, saved?.[skin]?.[k] ?? c[0][0]]));

/** Where the theme's file can come from, in order: beside the main file, jsDelivr at the release tag, then GitHub itself (when jsDelivr has cached a failed fetch). */
export function themeFileUrls(id, scriptUrl, version) {
  const name = `pg-dash-theme-${id}.json`, out = [];
  try { if (scriptUrl) out.push(new URL(name, scriptUrl).href); } catch { /* no usable address for the main file */ }
  out.push(`https://cdn.jsdelivr.net/gh/power-geek-tech/pg-dash-next@v${version}/dist/${name}`);
  out.push(`https://raw.githubusercontent.com/power-geek-tech/pg-dash-next/v${version}/dist/${name}`);
  return out;
}

/** A theme file's contents, checked: the right theme and version, and styles only. → the CSS, or null. */
export function themeFileCss(data, id, version) {
  if (!data || data.id !== id || data.version !== version || typeof data.css !== 'string') return null;
  return /@import|<\/?style|<script|url\(\s*(?!['"]?data:)/i.test(data.css) ? null : data.css;
}

/**
 * The theme files this page has loaded. `state(id)` is 'ready', 'loading', 'failed' or undefined (not asked for yet);
 * `load(id)` starts loading (once; again after a failure only through `retry`) and calls `onChange` when it's settled.
 */
export function createThemeFiles({fetch, scriptUrl, version, onChange = () => {}}) {
  const files = new Map();
  let recent = [];   // the themes shown last, newest first
  async function get(id) {
    for (const url of themeFileUrls(id, scriptUrl, version)) {
      try {
        const r = await fetch(url, {credentials: 'omit'});
        const css = r.ok ? themeFileCss(await r.json(), id, version) : null;
        if (css !== null) return css;
      } catch { /* next place */ }
    }
    return null;
  }
  const load = id => {
    if (files.has(id)) return;
    files.set(id, {state: 'loading', css: ''});
    get(id).then(css => { files.set(id, css === null ? {state: 'failed', css: ''} : {state: 'ready', css}); onChange(id); });
  };
  return {
    load,
    retry: id => { if (files.get(id)?.state === 'failed') files.delete(id); load(id); },
    // Only the theme on screen and the one before it stay in memory (3.1.1), so trying every theme doesn't keep them all, and the
    // end of a preview is instant. One that goes comes back from the browser's cache if it's chosen again. One still loading, or
    // that failed (so it isn't asked for again by itself), is kept.
    keep: id => {
      if (id && recent[0] !== id) recent = [id, ...recent.filter(k => k !== id)].slice(0, 2);
      for (const [k, f] of files) if (!recent.includes(k) && f.state === 'ready') files.delete(k);
    },
    state: id => files.get(id)?.state,
    css: id => files.get(id)?.css || '',
  };
}
