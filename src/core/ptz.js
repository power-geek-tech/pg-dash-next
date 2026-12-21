// PTZ cameras (2.44.0): saved positions (presets) and patrols, for UniFi Protect cameras in Home Assistant. Protect gives
// Home Assistant a patrol list (a select entity) and a person-tracking switch, and moves to a preset by its name
// (unifiprotect.ptz_goto_preset) but can't list the presets. So a display keeps the names it was given (profile.ptzPresets),
// with Protect's built-in Home first. Each position and patrol is an item of its own (ids "ptz.<camera>__<key>" and
// "ptzp.<camera>__<key>", sections "ptz:<camera>" and "ptzp:<camera>"), so it's renamed, moved and hidden like any other.

const STOP = /^stop(ped)?$/i;
export const PTZ_MAX = 40;

/** A name as the \w-only key its item id needs. Names that leave nothing readable get a short hash instead. */
export function ptzKey(name) {
  const s = String(name).trim().toLowerCase().replace(/\W+/g, '_').replace(/^_+|_+$/g, '').slice(0, 40);
  if (/[a-z0-9]/.test(s)) return s;
  let h = 0;
  for (const ch of String(name)) h = (h * 31 + ch.codePointAt(0)) >>> 0;
  return `n${h.toString(36)}`;
}

const obj = cam => cam.slice(cam.indexOf('.') + 1);
export const ptzSection = cam => `ptz:${obj(cam)}`;
export const patrolSection = cam => `ptzp:${obj(cam)}`;
export const presetId = (cam, name) => `ptz.${obj(cam)}__${ptzKey(name)}`;
export const patrolId = (cam, name) => `ptzp.${obj(cam)}__${ptzKey(name)}`;

/** The names saved for a camera, as stored: trimmed, unique by key, never Home (it's always there), at most PTZ_MAX. */
export function cleanPresets(v) {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return {};
  const out = {};
  for (const [cam, names] of Object.entries(v).slice(0, 50)) {
    if (!/^camera\.\w+$/.test(cam) || !Array.isArray(names)) continue;
    const seen = new Set(['home']), list = [];
    for (const n of names) {
      const t = typeof n === 'string' ? n.trim().slice(0, 60) : '';
      if (!t || seen.has(ptzKey(t))) continue;
      seen.add(ptzKey(t));
      list.push(t);
    }
    if (list.length) out[cam] = list.slice(0, PTZ_MAX);
  }
  return out;
}

/** Why a new name can't be added, or null. */
export function presetProblem(saved, name) {
  const t = String(name || '').trim();
  if (!t) return 'Type the name as it’s saved in UniFi Protect';
  if (ptzKey(t) === 'home') return 'Home is always there';
  if ((saved || []).some(n => ptzKey(n) === ptzKey(t))) return 'That position is already here';
  if ((saved || []).length >= PTZ_MAX) return `Up to ${PTZ_MAX} positions`;
  return null;
}

/**
 * Gives each UniFi Protect PTZ camera in `entities` its `ptz`: {device, presets, patrols, patrol, tracking}, and returns
 * every position and patrol by item id ({cam, kind, name, value}) for names and menus. A camera counts as PTZ when its
 * device has Protect's PTZ patrol select. `names`: this display's aliases.
 */
export function attachPtz(entities, states, registry, saved = {}, names = {}) {
  const byDevice = new Map();
  for (const [id, s] of Object.entries(states || {})) {
    const reg = registry.get(id);
    if (!reg?.device_id || reg.platform !== 'unifiprotect') continue;
    const d = byDevice.get(reg.device_id) || {};
    if (/^select\.\w+_ptz_patrol$/.test(id)) d.patrol = {id, s};
    else if (/^switch\.\w+_tracking_person$/.test(id)) d.tracking = {id, s};
    byDevice.set(reg.device_id, d);
  }
  const items = {};
  for (const e of Object.values(entities)) {
    if (e.kind !== 'camera' || e.platform !== 'unifiprotect' || !e.device) continue;
    const d = byDevice.get(e.device);
    if (!d?.patrol) continue;
    const pa = d.patrol.s, opts = (pa.attributes?.options || []).filter(o => typeof o === 'string' && o);
    const presets = ['Home', ...(saved[e.id] || [])].map(value => {
      const id = presetId(e.id, value);
      return items[id] = {id, cam: e.id, kind: 'preset', value, name: names[id] || value, home: value === 'Home'};
    });
    const patrols = opts.filter(o => !STOP.test(o)).map(value => {
      const id = patrolId(e.id, value);
      return items[id] = {id, cam: e.id, kind: 'patrol', value, name: names[id] || value};
    });
    e.ptz = {device: e.device, presets, patrols,
      patrol: {id: d.patrol.id, available: pa.state !== 'unavailable', stop: opts.find(o => STOP.test(o)) || null, active: !STOP.test(pa.state) && opts.includes(pa.state) ? pa.state : null},
      tracking: d.tracking ? {id: d.tracking.id, on: d.tracking.s.state === 'on', available: !['unavailable', 'unknown'].includes(d.tracking.s.state)} : null};
  }
  return items;
}

/** The Home Assistant calls: go to a position, start a patrol, stop the patrol, person tracking on or off. */
export const ptzPresetCalls = (e, item) => [{domain: 'unifiprotect', service: 'ptz_goto_preset', data: {device_id: e.ptz.device, preset: item.value}}];
export const ptzPatrolCalls = (e, value) => [{domain: 'select', service: 'select_option', data: {entity_id: e.ptz.patrol.id, option: value}}];
export const ptzTrackCalls = (e, on) => [{domain: 'switch', service: on ? 'turn_on' : 'turn_off', data: {entity_id: e.ptz.tracking.id}}];
