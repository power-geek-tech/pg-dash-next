// 4.1.0: an administrator copies one setting of one item from this display onto every display of the same login (the Action
// Menu's *Every display* page). Each property knows how to read itself off a display and how to write just itself onto another:
// a patch that touches only the lists or maps that property lives in, and only that item's place in them. Nothing else on a display
// changes, and a display that already matches is left alone (counted as skipped, not rewritten).
import {isHeldOut, isAppliance} from './actions.js';
import {favApply, FAV_MAX} from './favorites.js';
import {hidePatch, hiddenIn, SECTION_ID} from './arrange.js';

const has = (list, id) => (list || []).includes(id);
const setIn = (list, id, on) => (on ? [...new Set([...(list || []), id])] : (list || []).filter(x => x !== id));
const member = field => ({
  get: (p, id) => has(p[field], id),
  patch: (p, id, on) => (has(p[field], id) === on ? null : {[field]: setIn(p[field], id, on)}),
});
const keyed = field => ({
  get: (p, id) => p[field]?.[id] ?? null,
  patch: (p, id, v) => {
    if ((p[field]?.[id] ?? null) === (v ?? null)) return null;
    const next = {...(p[field] || {})};
    if (v == null) delete next[id]; else next[id] = v;   // '' is a value too (a room placement's “added, no room”)
    return {[field]: next};
  },
});

const scalar = field => ({
  get: p => p[field] || null,
  patch: (p, id, v) => ((p[field] || null) === (v || null) ? null : {[field]: v || null}),
});

/** A Hide item's section and id, or [] when it isn't one ("<section>|<id>", the section as arrange.js names them). */
export const hideItem = (sec, id) => `${sec}|${id}`;
export function splitHide(item) {
  const i = typeof item === 'string' ? item.lastIndexOf('|') : -1, sec = i > 0 ? item.slice(0, i) : '', id = i > 0 ? item.slice(i + 1) : '';
  return sec && id && SECTION_ID.test(sec) ? [sec, id] : [];
}

/**
 * The properties, by key. `get(p, id, e)` reads this display's value; `patch(p, id, value, e)` is the patch that gives display `p`
 * that value, or null when it already has it.
 */
export const SYNC_PROPS = {
  ask: member('askFirst'),
  monitor: member('lightsIgnored'),
  watch: member('secureIgnored'),
  safety: member('safetyIgnored'),   // 257
  icon: keyed('icons'),
  name: keyed('aliases'),
  place: keyed('placed'),
  // 4.1.0: a door or window's type (contactKinds; none is Automatic).
  contact: keyed('contactKinds'),
  // A TV's volume from a sound bar (volumeFrom). Another display may have saved it under one of the player's other copies (`e.copies`):
  // those keys go, so the player ends with exactly this one choice.
  volume: {
    get: (p, id) => p.volumeFrom?.[id] ?? null,
    patch: (p, id, v, e) => {
      const keys = new Set([id, ...(e?.copies || [])]), now = p.volumeFrom || {};
      const stale = Object.keys(now).filter(k => keys.has(k) && k !== id);
      if ((now[id] ?? null) === (v ?? null) && !stale.length) return null;
      const next = Object.fromEntries(Object.entries(now).filter(([k]) => !keys.has(k)));
      if (v != null) next[id] = v;
      return {volumeFrom: next};
    },
  },
  // Outside's and Inside's source (a display-wide choice, not an item's): '' or none is Automatic.
  weather: scalar('weather'),
  inside: scalar('inside'),
  // All Off: an appliance is out until put back (allOffKeep), anything else until held out (allOffSkip), as alloff-toggle keeps them.
  alloff: {
    get: (p, id, e) => isHeldOut(p, e || {id}),
    patch: (p, id, out, e) => {
      if (isHeldOut(p, e || {id}) === out) return null;
      const app = isAppliance(e);
      return out ? {allOffSkip: app ? (p.allOffSkip || []) : setIn(p.allOffSkip, id, true), allOffKeep: setIn(p.allOffKeep, id, false)}
        : {allOffSkip: setIn(p.allOffSkip, id, false), allOffKeep: app ? setIn(p.allOffKeep, id, true) : (p.allOffKeep || [])};
    },
  },
  // 4.1.0: Hide, in one section only (the item is "<section>|<id>"): true hides it there, false shows it there again. Every other
  // section, the display's order and its other hidden items stay as they are.
  hide: {
    get: (p, item) => { const [sec, id] = splitHide(item); return !!sec && hiddenIn(p, sec).includes(id); },
    patch: (p, item, on) => {
      const [sec, id] = splitHide(item);
      if (!sec || hiddenIn(p, sec).includes(id) === !!on) return null;
      return hidePatch(p, sec, id, !!on);
    },
  },
  // Favorites: membership only, at the end of each display's list, never past its room (FAV_MAX). A full display is skipped and counted.
  fav: {
    get: (p, id) => has(p.shortcuts, id),
    patch: (p, id, on) => {
      if (has(p.shortcuts, id) === on) return null;
      const r = favApply(p.shortcuts || [], id, on, {max: FAV_MAX});
      return r.full ? {full: true} : {shortcuts: r.list};
    },
  },
};

/**
 * The patch function for store.patchAll: gives every display `value` for `prop` of item `id`, and records each display's patch
 * outcome in `tally` ({changed, same, full}) and each changed display's old value in `before`, for Undo.
 */
export function syncPatch(prop, id, value, e, tally = {changed: 0, same: 0, full: 0}, before = {}) {
  const P = SYNC_PROPS[prop];
  if (!P) throw new Error(`No such property: ${prop}`);
  return p => {
    const patch = P.patch(p, id, value, e);
    if (!patch) { tally.same++; return null; }
    if (patch.full) { tally.full++; return null; }
    before[p.id] = P.get(p, id, e);
    tally.changed++;
    return patch;
  };
}

/** Undo: puts back each display's own value, only where it still has the value that was applied (nobody changed it since). */
export function syncUndo(prop, id, value, e, before) {
  const P = SYNC_PROPS[prop];
  return p => (p.id in before && P.get(p, id, e) === value ? P.patch(p, id, before[p.id], e) : null);
}
