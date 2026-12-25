// What the house uses most that this display doesn't show, for Settings → Find a Device. Home Assistant's history says how often something
// was used, whoever or whatever did it: a person, a remote, another app or an automation. Pure functions, except that nothing is asked here.
import {whereIs, SHORTCUTTABLE, kindName} from './finder.js';
import {isHidden} from './arrange.js';
import {wallDisplays} from './model.js';
import {zDayKey} from './zone.js';

export const USAGE_DAYS = 7;
/** Fewer uses than this in the week isn't frequent. */
export const USAGE_MIN = 3;
/** A script, scene or button run more often than this on the days it's used is worked by automations, not something anyone would tap. */
export const TAPS_A_DAY = 20;
const USED_KINDS = new Set([...SHORTCUTTABLE, 'cover', 'lock', 'climate', 'media_player']);
// Their state is the time of the last press, so every new one is a use.
const PRESSED = new Set(['button', 'input_button', 'scene']);
const TAPPED = new Set([...PRESSED, 'script']);
const displaysIn = new WeakMap();   // worked out once for each set of states, not for every entity
function onWallDisplay({states, registry, devices}, deviceId) {
  if (!deviceId) return false;
  if (!displaysIn.has(states)) displaysIn.set(states, wallDisplays(states, registry, devices));
  return displaysIn.get(states).has(deviceId);
}
const PLAYING = new Set(['playing', 'paused', 'buffering', 'on']);

/**
 * Could this be suggested? Only what can be put on the display and isn't there. Left out: whatever someone hid or switched off here by
 * hand, another copy of a speaker or TV, a device's own settings, a car's controls, and a wall display's own switches and buttons (screensaver, reload).
 */
export function canSuggest(ctx, id) {
  const {m, p, registry} = ctx, domain = id.split('.')[0], reg = registry.get(id) || {};
  if (!USED_KINDS.has(domain) || reg.entity_category || reg.hidden || m.vehicles?.[id]) return false;
  if (domain === 'media_player' && (isHidden(p, 'players', id) || (m.playerOf?.[id] && m.playerOf[id] !== id))) return false;
  if (['switch', 'button'].includes(domain) && onWallDisplay(ctx, reg.device_id)) return false;
  const w = whereIs(ctx, id);
  return (w.state === 'add' || w.state === 'off') && w.fix !== 'unhide';
}

/** The requests for the past week's changes of `ids` (states only), in batches so a large house doesn't ask for everything at once. */
export function usageMessages(ids, now = Date.now(), size = 100) {
  const out = [];
  for (let i = 0; i < ids.length; i += size) out.push({type: 'history/history_during_period', entity_ids: ids.slice(i, i + size), start_time: new Date(now - USAGE_DAYS * 864e5).toISOString(),
    end_time: new Date(now).toISOString(), minimal_response: true, no_attributes: true, significant_changes_only: true});
  return out;
}

/** Is going from `was` to `s` a use? Turning something off isn't a second one. */
function isUse(domain, was, s) {
  if (domain === 'cover') return s === 'open' || s === 'closed';
  if (domain === 'lock') return s === 'locked' || s === 'unlocked';
  if (domain === 'media_player') return PLAYING.has(s) && !PLAYING.has(was);
  return domain === 'climate' || PRESSED.has(domain) || s === 'on';
}

/** One entity's history ([{s, lu}, …], lu in seconds) → {uses, days}: how often it was used, and on how many different days. */
export function countUses(id, rows) {
  const domain = id.split('.')[0], days = new Set();
  let was = null, uses = 0;
  for (const r of [...(rows || [])].sort((a, b) => (a.lu ?? a.lc ?? 0) - (b.lu ?? b.lc ?? 0))) {
    const s = r.s ?? r.state;
    // Going offline and coming back as it was isn't a use. A button that was never pressed is "unknown", so that one counts as a start.
    if (s == null || s === '' || s === 'unavailable' || (s === 'unknown' && !PRESSED.has(domain))) continue;
    if (was !== null && s !== was && s !== 'unknown' && isUse(domain, was, s)) { uses++; days.add(zDayKey(new Date((r.lu ?? r.lc ?? 0) * 1000))); }
    was = s;
  }
  return {uses, days: days.size};
}

/**
 * The most used of what isn't on this display, grouped by device as findDevices() does. Used on more days comes first, so one busy
 * afternoon doesn't outrank a habit. `uses` is a Map of entity id → countUses().
 */
export function frequentDevices(ctx, uses, {limit = 12} = {}) {
  const byDevice = new Map((ctx.devices || []).map(d => [d.id, d])), groups = new Map(), name = id => ctx.p.aliases?.[id] || ctx.states[id]?.attributes?.friendly_name || id;
  const top = [...uses].filter(([id, u]) => u.uses >= USAGE_MIN && !(TAPPED.has(id.split('.')[0]) && u.uses > TAPS_A_DAY * u.days) && ctx.states[id] && canSuggest(ctx, id))
    .sort(([a, x], [b, y]) => y.days - x.days || y.uses - x.uses || name(a).localeCompare(name(b))).slice(0, limit);
  for (const [id, u] of top) {
    const reg = ctx.registry.get(id) || {}, dev = byDevice.get(reg.device_id), key = dev?.id || id, domain = id.split('.')[0];
    if (!groups.has(key)) groups.set(key, {key, name: dev?.name || name(id), room: (ctx.areas || []).find(a => a.area_id === (reg.area_id || dev?.area_id))?.name || '', items: []});
    groups.get(key).items.push({id, name: name(id), domain, kind: kindName(domain), uses: u.uses});
  }
  return [...groups.values()];
}
