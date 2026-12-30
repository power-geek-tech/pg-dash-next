// Protect This House (3.1.0): one button on Security that locks the chosen locks, closes the chosen garage doors and gates,
// and arms the chosen alarm. It only ever asks for a secure state: lock.lock, cover.close_cover and alarm_arm_*, nothing else.
// Each display chooses what's included (profile.protect); by default every house lock and garage door or gate, and not the
// alarm or the cars until ticked. A car is included through its lock entity (lock.lock), never an integration's own action.
import {ALARM_MODES} from './actions.js';
import {COVER} from './model.js';

/** The modes Protect This House can arm in, the panel's own order of preference when the chosen one isn't offered. */
export const PROTECT_ARM = ['armed_away', 'armed_home', 'armed_night', 'armed_vacation'];
export const PROTECT_MAX = 48;
const PROTECT_ID = /^(lock|cover|alarm_control_panel)\.[\w]+$/;

/**
 * Custom mode (4.1.0): Protect This House runs one Home Assistant script or scene instead of the built-in list, and a status entity
 * of the user's own says whether the house is protected. `mode` 'custom' only switches which one a press uses: the built-in list
 * (ids, arm) is kept as it was, and so are the custom choices while Built-in is on, so switching back and forth loses nothing.
 */
export const PROTECT_MODES = ['builtin', 'custom'];
export const PROTECT_RUN = /^(script|scene)\.\w+$/;
/** Entities whose state can say "protected": a template or helper, a select of states, a group, or an alarm panel. */
export const PROTECT_STATUS = /^(binary_sensor|input_boolean|input_select|select|sensor|switch|group|alarm_control_panel)\.\w+$/;
/** How long a press waits for the status to say protected before it calls it unconfirmed (a garage door can take most of a minute). */
export const PROTECT_WAIT_MS = 120000;

/** The saved choice, cleaned: ids null means "the house locks, garage doors and gates" (the default). */
export function cleanProtect(v) {
  const o = v && typeof v === 'object' ? v : {};
  const ids = Array.isArray(o.ids) ? [...new Set(o.ids.filter(id => typeof id === 'string' && PROTECT_ID.test(id)))].slice(0, PROTECT_MAX) : null;
  const out = {ids, arm: PROTECT_ARM.includes(o.arm) ? o.arm : 'armed_away'};
  // Only what was set is written, so a display that never chose custom keeps exactly the 3.1.0 shape.
  if (o.mode === 'custom') out.mode = 'custom';
  if (typeof o.run === 'string' && PROTECT_RUN.test(o.run)) out.run = o.run;
  if (typeof o.status === 'string' && PROTECT_STATUS.test(o.status)) out.status = o.status;
  if (typeof o.when === 'string' && o.when.trim() && o.when.length <= 255) out.when = o.when.trim();
  return out;
}

/** Is a status entity on/off shaped, so "on" is protected unless the user says otherwise? */
const onOff = id => /^(binary_sensor|input_boolean|switch|group)\./.test(id || '');
/** The state that means protected: the user's, else "on" for an on/off entity, else none (it has to be chosen). */
export const protectedValue = c => c.when || (onOff(c.status) ? 'on' : null);
const NOT_KNOWN = new Set(['unavailable', 'unknown', '', 'none']);

/**
 * Custom mode's state, from Home Assistant's states now: 'protected' (the status is known and is exactly the protected value),
 * 'unprotected' (known, and isn't), 'unknown' (the entity is missing, unavailable or unknown, or Home Assistant isn't connected),
 * or 'setup' (no status entity, or no protected value for one that needs it). Only 'protected' ever counts as protected.
 */
export function protectStatus(p, states, connected = true) {
  const c = cleanProtect(p?.protect), want = protectedValue(c);
  if (!c.status || !want) return 'setup';
  const s = states?.[c.status];
  if (!connected || !s || NOT_KNOWN.has(String(s.state ?? '').toLowerCase())) return 'unknown';
  return String(s.state) === want ? 'protected' : 'unprotected';
}

/**
 * Custom mode's action, or why it can't run: {call} for script.turn_on or scene.turn_on on the chosen entity, or {why} when the
 * script or scene isn't chosen or isn't in Home Assistant, or the status isn't set up (it never runs without a way to check it).
 */
export function customPlan(p, states) {
  const c = cleanProtect(p?.protect);
  if (!c.run) return {why: 'Choose the script or scene to run'};
  if (!states?.[c.run] || states[c.run].state === 'unavailable') return {why: 'The chosen script or scene isn’t in Home Assistant'};
  if (protectStatus(p, states) === 'setup') return {why: 'Choose the status that says the house is protected'};
  const domain = c.run.split('.')[0];
  return {call: {domain, service: 'turn_on', data: {entity_id: c.run}}, name: states[c.run].attributes?.friendly_name || c.run};
}

/** Is custom mode on for this display? */
export const customMode = p => cleanProtect(p?.protect).mode === 'custom';

const ALARM_BIT = Object.fromEntries(ALARM_MODES.map(([st, , bit]) => [st, bit]));
/** The arm modes this panel offers, in PROTECT_ARM's order. */
export const armModes = e => PROTECT_ARM.filter(st => e.features & ALARM_BIT[st]);
/** The mode it arms in: the chosen one, else the first the panel has. */
export const armMode = (e, arm) => (armModes(e).includes(arm) ? arm : armModes(e)[0] || null);

/**
 * Everything this display could include, by group: {locks, garages, alarm, cars}. Each item is {id, name, kind, group}.
 * Cars come from the Vehicles page (their locks aren't the house's, so they're not in m.entities); the alarm only when
 * this display chose a panel in Settings → Security and it can arm.
 */
export function protectTargets(m, p) {
  const all = Object.values(m.entities), byName = (a, b) => a.name.localeCompare(b.name);
  const locks = all.filter(e => e.kind === 'lock').map(e => ({id: e.id, name: e.fullName, kind: 'lock', group: 'locks'})).sort(byName);
  const garages = all.filter(e => e.kind === 'cover' && e.access).map(e => ({id: e.id, name: e.fullName, kind: 'cover', group: 'garages'})).sort(byName);
  // 183 (GitHub #62): shutters only ever close here, and only once ticked: never in the default. A garage door or gate never counts.
  const shutters = all.filter(isShutter).map(e => ({id: e.id, name: e.fullName, kind: 'shutter', group: 'shutters'})).sort(byName);
  const panel = p.alarmPanel && m.alarmPanels.includes(p.alarmPanel) ? m.entities[p.alarmPanel] : null;
  const alarm = panel && armModes(panel).length ? [{id: panel.id, name: panel.fullName, kind: 'alarm', group: 'alarm'}] : [];
  const cars = (m.cars || []).filter(c => c.lock && !m.entities[c.lock]).map(c => ({id: c.lock, name: c.name, kind: 'carlock', group: 'cars'}));
  return {locks, garages, shutters, alarm, cars};
}

/** A shutter: a cover Home Assistant calls a shutter, never a garage door, gate or door. */
export const isShutter = e => e?.kind === 'cover' && !e.access && e.deviceClass === 'shutter';

/** The ids included on this display. */
export function protectChosen(m, p) {
  const t = protectTargets(m, p), all = [...t.locks, ...t.garages, ...t.shutters, ...t.alarm, ...t.cars], {ids} = cleanProtect(p.protect);
  return ids ? all.filter(x => ids.includes(x.id)) : [...t.locks, ...t.garages];
}

const PROTECT_OFF = new Set(['unavailable', 'unknown']);
// Why one chosen item is left alone, or null when it gets its call. `s` is its Home Assistant state.
function skipWhy(x, s, e, arm) {
  const st = s?.state;
  if (!s || PROTECT_OFF.has(st)) return 'offline';
  if (x.kind === 'lock' || x.kind === 'carlock') {
    if (st === 'locked') return 'already';
    if (st === 'locking') return 'moving';
    if (st === 'jammed') return 'jammed';
    return null;
  }
  if (x.kind === 'cover' || x.kind === 'shutter') {
    if (st === 'closed') return 'already';
    if (st === 'closing') return 'moving';
    if (!((e?.features ?? COVER.close) & COVER.close)) return 'cant';
    return null;
  }
  // The alarm: any armed mode is secure already; arming is on its way; an entry delay or a triggered alarm is left to its owner.
  if (st.startsWith('armed_')) return 'already';
  if (st === 'arming') return 'moving';
  if (st === 'pending' || st === 'triggered') return 'alarm';
  if (st !== 'disarmed') return 'alarm';
  if (e?.needsCode) return 'code';
  if (!armMode(e, arm)) return 'cant';
  return null;
}

export const SKIP_TEXT = {offline: 'not answering', already: 'already secure', moving: 'already on its way', jammed: 'jammed', cant: 'can’t do this from here',
  code: 'needs its PIN · arm it on the Security page', alarm: 'the alarm is going off or counting down'};

/**
 * What a press would do: {go: [{...item, call}], skip: [{...item, why}]}. Calls are only lock.lock, cover.close_cover and
 * alarm_control_panel.alarm_arm_*. `states` are Home Assistant's (cars' locks aren't in the model).
 */
export function protectPlan(m, p, states) {
  const {arm} = cleanProtect(p.protect), go = [], skip = [];
  for (const x of protectChosen(m, p)) {
    const e = m.entities[x.id], why = skipWhy(x, states?.[x.id], e, arm);
    if (why) { skip.push({...x, why}); continue; }
    const mode = x.kind === 'alarm' ? armMode(e, arm) : null;
    const call = x.kind === 'cover' || x.kind === 'shutter' ? {domain: 'cover', service: 'close_cover', data: {entity_id: x.id}}
      : x.kind === 'alarm' ? {domain: 'alarm_control_panel', service: ALARM_MODES.find(a => a[0] === mode)[3], data: {entity_id: x.id}}
      : {domain: 'lock', service: 'lock', data: {entity_id: x.id}};
    go.push({...x, call, ...(mode ? {mode} : {})});
  }
  return {go, skip};
}

/** Is this item secure now? Locked, closed, or armed in any mode. */
export function isSecureNow(x, s) {
  const st = s?.state;
  return x.kind === 'cover' || x.kind === 'shutter' ? st === 'closed' : x.kind === 'alarm' ? !!st?.startsWith('armed_') : st === 'locked';
}

const VERB = {lock: 'Lock', carlock: 'Lock', cover: 'Close', shutter: 'Close', alarm: 'Arm'};
const MODE_NAME = Object.fromEntries(ALARM_MODES.map(([st, label]) => [st, label]));
/** One line of the question: "Lock Front Door", "Close Garage Door", "Arm House Alarm (Away)". */
export const planLine = x => `${VERB[x.kind]} ${x.name}${x.mode ? ` (${MODE_NAME[x.mode]})` : ''}`;
/** "2 locks, 1 garage door and the alarm": what was sent, for the toast. */
export function sentText(go) {
  const n = k => go.filter(x => x.kind === k || (k === 'lock' && x.kind === 'carlock')).length;
  const parts = [n('lock') && `${n('lock')} lock${n('lock') === 1 ? '' : 's'}`, n('cover') && `${n('cover')} door${n('cover') === 1 ? '' : 's'} closing`, n('shutter') && `${n('shutter')} shutter${n('shutter') === 1 ? '' : 's'} closing`, n('alarm') && 'the alarm'].filter(Boolean);
  return parts.length > 1 ? `${parts.slice(0, -1).join(', ')} and ${parts.at(-1)}` : parts[0] || '';
}
