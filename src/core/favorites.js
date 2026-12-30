// Favorites (4.1.0, the Action Menu): one membership change for every star, whatever it stands for (a device, a light's effect,
// preset or color, a camera's shortcut). A star only adds or removes its own id from one ordered list; it never runs anything,
// never reorders the rest and never pushes another favorite out. Undo is the opposite change on the list as it is then, not the
// old list put back, so anything changed in between (another star, another display) stays.
import {isFxId} from './lightfx.js';

/** Home's favorites on one display: there's room for 24. */
export const FAV_MAX = 24;

/** What a hold menu offers to star, as before the redesign: scenes, scripts, buttons and toggles, lights, fans, switches, and a light's effects, presets and colors. */
const FAV_KINDS = new Set(['action', 'light', 'fan', 'switch']);

/** Whether `id` can be starred for Home here: one of those, or anything already on the list (a sensor added from the picker), so it can come off. */
export function favEligible(m, id, list = []) {
  if (list.includes(id)) return true;
  if (isFxId(id)) return !!m.fxItem?.(id);
  return FAV_KINDS.has(m.entities[id]?.kind);
}

/**
 * The list after one membership change: {list, changed, full}. Adding something already there, or removing something that isn't,
 * changes nothing. A full list refuses (full: true) and stays as it was. `at` puts an added id back where it was (an Undo).
 */
export function favApply(list, id, on, {max = FAV_MAX, at = null} = {}) {
  const now = Array.isArray(list) ? list : [], has = now.includes(id);
  if (on === has) return {list: now, changed: false, full: false};
  if (!on) return {list: now.filter(x => x !== id), changed: true, full: false};
  if (now.length >= max) return {list: now, changed: false, full: true};
  const next = [...now];
  next.splice(at == null ? next.length : Math.max(0, Math.min(at, next.length)), 0, id);
  return {list: next, changed: true, full: false};
}

/** The change that undoes `on` for `id`, with where it stood (so a removed favorite comes back in its place). */
export function favUndo(before, id, on) {
  return {id, on: !on, at: on ? null : Math.max(0, before.indexOf(id))};
}

/** What the notice says once the change is saved: "Desk Lamp added to Favorites", and where. */
export function favNotice(name, on, scope) {
  return {text: `${name} ${on ? 'added to' : 'removed from'} Favorites`, where: scope};
}

/** The words a full list gives, for each kind of list. */
export const favFullText = max => `There’s room for ${max} favorites. Remove one first.`;
