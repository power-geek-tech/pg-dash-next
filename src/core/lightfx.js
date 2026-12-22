// A light's effect, saved preset or color swatch as a Home shortcut (3.0.0, item 55). Each is an item of its own, like a PTZ
// position (ptz.js): "lfx.<light>__<key>" for an effect, "lps.<light>__<key>" for a preset (WLED's preset select), "lhs.<light>__<key>"
// for one of the color swatches. Nothing new is stored: the id is resolved against what the light offers now, so a shortcut whose
// effect or preset is gone from the light simply doesn't show, and comes back if it returns. One id per light and setting, so the
// same setting can't be on Home twice; the same effect on two lights is two shortcuts.
import {ptzKey} from './ptz.js';

/** The Color pane's swatches: [name, hue, saturation]. */
export const SWATCHES = [['Red', 0, 100], ['Orange', 28, 100], ['Yellow', 50, 100], ['Green', 120, 90], ['Teal', 172, 90], ['Blue', 222, 100], ['Purple', 272, 85], ['Pink', 322, 65]];

const KINDS = {lfx: 'effect', lps: 'preset', lhs: 'color'};
const PREFIX = {effect: 'lfx', preset: 'lps', color: 'lhs'};
const ID_RE = /^(lfx|lps|lhs)\.(\w+?)__(\w+)$/;
const objectId = id => id.slice(id.indexOf('.') + 1);

export const isFxId = id => ID_RE.test(id || '');
export const fxId = (lightId, kind, value) => `${PREFIX[kind]}.${objectId(lightId)}__${ptzKey(value)}`;

/** The options a light offers for one kind: effect and preset names, or swatch names. */
function options(e, kind) {
  if (kind === 'effect') return e.effects || [];
  if (kind === 'preset') return e.presetSelect?.options || [];
  return e.hue ? SWATCHES.map(s => s[0]) : [];
}

/**
 * The item an id names, or null when the light is gone or no longer offers it: {id, light, kind, value, name, haName, available, on}
 * (plus h and s for a color, sel for a preset). Its name is the light's name then the setting ("Desk Lamp Rainbow"), unless renamed.
 */
export function resolveFx(entities, id, aliases = {}) {
  const mt = ID_RE.exec(id || '');
  if (!mt) return null;
  const kind = KINDS[mt[1]];
  // A light's own id may hold "__" too: try each split, shortest light id first.
  for (let i = id.indexOf('__'); i > 0; i = id.indexOf('__', i + 1)) {
    const e = entities[`light.${id.slice(4, i)}`];
    if (e?.kind !== 'light') continue;
    const value = options(e, kind).find(v => fxId(e.id, kind, v) === id);
    if (value == null) continue;
    const haName = `${e.fullName || e.name} ${value}`, sw = kind === 'color' && SWATCHES.find(s => s[0] === value);
    const on = e.on && (kind === 'effect' ? e.effect === value : kind === 'preset' ? e.presetSelect.current === value : false);
    return {id, light: e.id, kind, value, name: aliases[id] || haName, haName, available: e.available, on: !!on,
      ...(sw ? {h: sw[1], s: sw[2]} : {}), ...(kind === 'preset' ? {sel: e.presetSelect.id} : {})};
  }
  return null;
}

/** A model's resolver, cached until the next model: `m.fxItem(id)`. */
export function fxResolver(entities, aliases) {
  const cache = new Map();
  return id => {
    if (!isFxId(id)) return null;
    if (!cache.has(id)) cache.set(id, resolveFx(entities, id, aliases));
    return cache.get(id);
  };
}

/** A shortcut's item: an entity, or a light's effect, preset or color. */
export const shortcutItem = (m, id) => m.entities[id] || m.fxItem?.(id) || null;
