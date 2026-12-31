// Every tap on the dashboard becomes one or more Home Assistant service calls, described here as data:
// {domain, service, data}. Pure functions, so what each control does is unit-tested.

import {convertTemp, climateGrid} from './units.js';

const call = (domain, service, data) => ({domain, service, data});

/** Tap on a tile or shortcut. */
export function tapCalls(e) {
  if (!e?.available) return [];
  switch (e.domain) {
    case 'light': case 'fan': case 'switch': case 'input_boolean': case 'automation': return [call(e.domain, 'toggle', {entity_id: e.id})];
    case 'script': return [call('script', 'turn_on', {entity_id: e.id})];
    case 'scene': return [call('scene', 'turn_on', {entity_id: e.id})];
    case 'button': case 'input_button': return [call(e.domain, 'press', {entity_id: e.id})];
    case 'cover': {   // a garage, gate or door never moves on a tap: its panel asks first
      const f = e.features || 0, bit = n => f & n;
      if (e.access) return [];
      if (e.state === 'opening' || e.state === 'closing') return bit(8) ? [call('cover', 'stop_cover', {entity_id: e.id})] : [];
      if (e.state === 'closed') return bit(1) ? coverCalls(e, true) : [];
      return e.state === 'open' && bit(2) ? coverCalls(e, false) : [];   // one that doesn't say where it is has buttons in its panel
    }
    default: return [];
  }
}

/**
 * Changing a helper from its Tiles card: `how` is 'step' (by ±1 step), 'pick' (an option) or 'reset' (a counter). {calls, patch}, where
 * `patch` is how it shows until Home Assistant answers; nothing when the helper can't go that way.
 */
export function helperChange(e, how, v) {
  const none = {calls: [], patch: null};
  if (!e?.available || e.kind !== 'helper') return none;
  if (how === 'pick') return e.domain === 'input_select' && e.options.includes(v) && v !== e.value ? {calls: [call('input_select', 'select_option', {entity_id: e.id, option: v})], patch: {value: v}} : none;
  if (how === 'text') return textChange(e, v);
  if (how === 'date') return dateChange(e, v);
  if (e.domain === 'counter' && how === 'reset') return {calls: [call('counter', 'reset', {entity_id: e.id})], patch: e.initial != null ? {num: e.initial, value: String(e.initial)} : null};
  if (how !== 'step' || e.num == null || !(e.domain === 'input_number' || e.domain === 'counter')) return none;
  const dp = (String(e.step).split('.')[1] || '').length, to = +(e.num + Math.sign(v) * e.step).toFixed(dp);
  if ((e.min != null && to < e.min) || (e.max != null && to > e.max)) return none;
  const calls = e.domain === 'counter' ? [call('counter', v > 0 ? 'increment' : 'decrement', {entity_id: e.id})] : [call('input_number', 'set_value', {entity_id: e.id, value: to})];
  return {calls, patch: {num: to, value: String(to)}};
}

/**
 * 4.1.0: a text helper's new value, within its own rules: its length limits (HA's default 0–100) and its pattern, which Home Assistant
 * matches from the start of the text (Python's re.match). A pattern JavaScript can't read is left to Home Assistant to check.
 * → {calls, patch} or {calls: [], patch: null, error} with what's wrong, for the menu to say.
 */
export function textRule(e, v) {
  const t = typeof v === 'string' ? v : '', lo = e.lenMin ?? 0, hi = e.lenMax ?? 100;
  if (t.length < lo) return lo === 1 ? 'It can’t be empty' : `At least ${lo} characters`;
  if (t.length > hi) return `At most ${hi} characters`;
  if (e.pattern) { let re = null; try { re = new RegExp(`^(?:${e.pattern})`); } catch { /* HA checks it */ } if (re && !re.test(t)) return 'That doesn’t match the format Home Assistant expects'; }
  return '';
}
function textChange(e, v) {
  if (e.domain !== 'input_text' || typeof v !== 'string') return {calls: [], patch: null};
  const error = textRule(e, v);
  if (error) return {calls: [], patch: null, error};
  if (v === e.value) return {calls: [], patch: null};
  return {calls: [call('input_text', 'set_value', {entity_id: e.id, value: v})], patch: {value: v}};
}
/** A date helper's new value from the browser's own picker: 'YYYY-MM-DD', 'HH:MM[:SS]' or 'YYYY-MM-DDTHH:MM[:SS]', as the helper holds it. */
function dateChange(e, v) {
  const none = {calls: [], patch: null};
  if (e.domain !== 'input_datetime' || typeof v !== 'string') return none;
  const m = /^(?:(\d{4}-\d{2}-\d{2}))?[T ]?(?:(\d{2}:\d{2})(:\d{2})?)?$/.exec(v.trim());
  if (!m) return {...none, error: 'That isn’t a date or time'};
  const d = m[1], t = m[2] ? `${m[2]}${m[3] || ':00'}` : '';
  const both = e.hasDate && e.hasTime, onlyTime = e.hasTime && !e.hasDate;
  if ((e.hasDate && !d) || (e.hasTime && !t) || (!e.hasDate && d) || (!e.hasTime && t)) return {...none, error: 'That isn’t a date or time'};
  const value = both ? `${d} ${t}` : onlyTime ? t : d;
  if (value === e.value) return none;
  const data = both ? {datetime: value} : onlyTime ? {time: t} : {date: d};
  return {calls: [call('input_datetime', 'set_datetime', {entity_id: e.id, ...data})], patch: {value}};
}

/** Dragging a light tile or the light sheet slider. 0 turns it off. */
export function brightnessCalls(e, pct) {
  const v = Math.round(Math.min(100, Math.max(0, pct)));
  return v === 0 ? [call('light', 'turn_off', {entity_id: e.id})] : [call('light', 'turn_on', {entity_id: e.id, brightness_pct: v})];
}

export function kelvinCalls(e, kelvin) {
  const [lo, hi] = e.kelvinRange || [2000, 6500];
  return [call('light', 'turn_on', {entity_id: e.id, color_temp_kelvin: Math.round(Math.min(hi, Math.max(lo, kelvin)))})];
}

/** Fan speed as a step (1…speeds). Step 0 turns it off. */
export function fanSpeedCalls(e, step) {
  if (!step) return [call('fan', 'turn_off', {entity_id: e.id})];
  if (!e.speeds) return [call('fan', 'turn_on', {entity_id: e.id})];
  return [call('fan', 'set_percentage', {entity_id: e.id, percentage: Math.round(Math.min(e.speeds, step) * 100 / e.speeds)})];
}
export function fanPresetCalls(e, preset) { return [call('fan', 'set_preset_mode', {entity_id: e.id, preset_mode: preset})]; }
export function fanOscillateCalls(e, on) { return [call('fan', 'oscillate', {entity_id: e.id, oscillating: !!on})]; }
export function fanDirectionCalls(e, dir) { return [call('fan', 'set_direction', {entity_id: e.id, direction: dir === 'reverse' ? 'reverse' : 'forward'})]; }

/** Full color by hue (0–360) and saturation (0–100), as the color panel sets it. */
export function colorCalls(e, hue, sat) {
  const h = Math.round(((hue % 360) + 360) % 360), s = Math.round(Math.min(100, Math.max(0, sat)));
  return [call('light', 'turn_on', {entity_id: e.id, hs_color: [h, s]})];
}
export function effectCalls(e, effect) { return [call('light', 'turn_on', {entity_id: e.id, effect})]; }
/** A light's saved preset lives on its own select entity (WLED and similar). */
export function presetCalls(selectId, option) { return [call('select', 'select_option', {entity_id: selectId, option})]; }

export function fanStep(e) { return e.on && e.speeds && e.percentage != null ? Math.max(1, Math.round(e.percentage * e.speeds / 100)) : (e.on ? 1 : 0); }

/**
 * Appliances left out of every All off by default (3.7.1): a refrigerator or freezer, its ice maker, and kitchen appliances that
 * shouldn't go off with the lights. Only switches and fans (a light named for the range hood still turns off). A display can put
 * one back with *Include in All off* (profile `allOffKeep`).
 */
export const KEEP_ON_APPLIANCE = /\b(refrigerat\w*|fridges?|freezers?|ice ?box(es)?|ice ?machines?|ice ?makers?|(cubed|crushed) ice|ice making|kegerators?|wine (cooler|fridge)s?|beverage (cooler|center|fridge)s?|dish ?washers?|ovens?|stoves?|cooktops?|range(?! ?hood)|microwaves?|sous ?vide|slow cookers?|crock ?pots?|instant ?pots?|water heaters?)\b/i;
export const isAppliance = e => !!e && (e.kind === 'switch' || e.kind === 'fan') && KEEP_ON_APPLIANCE.test(`${String(e.id || '').replace(/[._]/g, ' ')} ${e.name || ''} ${e.fullName || ''}`);
/** Is this one left alone by All off on this display: excluded by hand, or an appliance not put back. */
export const isHeldOut = (p, e) => !!e && ((p?.allOffSkip || []).includes(e.id) || (isAppliance(e) && !(p?.allOffKeep || []).includes(e.id)));
/** Every id All off leaves alone on this display, for allOffSkipSet() and the panels. */
export function heldOutIds(p, model) {
  return [...new Set([...(p?.allOffSkip || []), ...Object.values(model?.entities || {}).filter(e => isAppliance(e) && !(p?.allOffKeep || []).includes(e.id)).map(e => e.id)])];
}

/**
 * What every All off button leaves alone: the ids held out with the hold menu's *Exclude from All off* (profile
 * `allOffSkip`), plus the members of a held-out light group, since switching them off would switch the group off too.
 */
export function allOffSkipSet(model, skip = []) {
  const out = new Set(skip || []);
  for (const id of skip || []) for (const mem of model.entities[id]?.members || []) out.add(mem);
  return out;
}

/**
 * "All off" for a room: every light, fan and switch that is on (switches since 3.7.1; not a washer's or dryer's), except those held
 * out of All off (`skip`: heldOutIds(), so appliances too). Switches only with `switches` (a room's All off, not All lights off).
 * A light group is left to its members when any of them is shown in the room (so nothing is switched twice); with none
 * shown (members in another room, hidden here, or not in Home Assistant's areas at all) the group itself is switched off,
 * since it's the only control the room shows. A group with a held-out member switches off its other members instead.
 * Returns the calls, an undo snapshot, how many were switched (`count`) and how many on were held out (`kept`).
 */
/** `room`: a Custom Home room (spaceRoom()) isn't in model.rooms, so it's passed in. */
export function roomOffCalls(model, roomId, only = null, room = model.rooms[roomId], skip = [], {switches = false} = {}) {
  if (!room) return {calls: [], undo: [], count: 0, kept: 0};
  const held = allOffSkipSet(model, skip);
  // `only`: the ids this display shows for the room (hidden devices are left alone).
  const shown = [...room.lights, ...room.fans, ...(switches ? room.switches || [] : []).filter(id => !model.entities[id]?.laundry)].filter(id => !only || only.includes(id));
  const shownSet = new Set(shown);
  const on = shown.map(id => model.entities[id]).filter(e => e?.available && e.on);
  const kept = on.filter(e => held.has(e.id)).length;
  const ids = on.filter(e => !held.has(e.id) && !(e.members && e.members.some(mem => shownSet.has(mem))));
  const lightIds = [], fans = ids.filter(e => e.kind === 'fan'), undo = [];
  for (const e of ids.filter(x => x.kind === 'light')) {
    if (e.members && e.members.some(mem => held.has(mem))) {
      const part = e.members.filter(mem => !held.has(mem) && model.entities[mem]?.on !== false);
      lightIds.push(...part);
      if (part.length) undo.push(call('light', 'turn_on', {entity_id: part}));
    } else {
      lightIds.push(e.id);
      undo.push(call('light', 'turn_on', e.brightness ? {entity_id: e.id, brightness_pct: e.brightness} : {entity_id: e.id}));
    }
  }
  const lights = [...new Set(lightIds)];
  const calls = [];
  if (lights.length) calls.push(call('light', 'turn_off', {entity_id: lights}));
  if (fans.length) calls.push(call('fan', 'turn_off', {entity_id: fans.map(e => e.id)}));
  undo.push(...fans.map(e => fanSpeedCalls(e, fanStep(e))[0]));
  const sw = ids.filter(e => e.kind === 'switch').map(e => e.id);   // the model's switches are all switch.*
  if (sw.length) { calls.push(call('switch', 'turn_off', {entity_id: sw})); undo.push(call('switch', 'turn_on', {entity_id: sw})); }
  return {calls, undo, count: ids.length, kept};
}

/**
 * All Media Off (3.1.0): every player in `players` that's on and not held out (profile `allOffSkip`) is turned off; one
 * that can't turn off but is playing is stopped, or paused when it can't stop. Players already off, not responding or
 * held out are left alone. Returns the calls, how many it switched (`count`) and how many on were held out (`kept`).
 */
export function mediaOffCalls(players, skip = []) {
  const held = new Set(skip || []), live = players.filter(e => e?.available && e.state !== 'off' && e.state !== 'standby');
  const kept = live.filter(e => held.has(e.id)).length, off = [], stop = [], pause = [];
  for (const e of live.filter(x => !held.has(x.id))) {
    if (e.features & MP.off) off.push(e.id);
    else if (e.state === 'playing' || e.state === 'buffering') (e.features & MP.stop ? stop : e.features & MP.pause ? pause : []).push(e.id);
  }
  const calls = [];
  if (off.length) calls.push(call('media_player', 'turn_off', {entity_id: off}));
  if (stop.length) calls.push(call('media_player', 'media_stop', {entity_id: stop}));
  if (pause.length) calls.push(call('media_player', 'media_pause', {entity_id: pause}));
  return {calls, off, count: off.length + stop.length + pause.length, kept};
}

/** The quick fix offered next to an issue ("Lock", "Close", "Turn off"). */
export function fixCalls(issue) {
  switch (issue.action) {
    case 'lock': return [call('lock', 'lock', {entity_id: issue.entities})];
    case 'close': return [call('cover', 'close_cover', {entity_id: issue.entities})];
    case 'turn_off': return [call('light', 'turn_off', {entity_id: issue.entities})];
    default: return [];
  }
}

export function mediaCalls(e, cmd) {
  const svc = {toggle: 'media_play_pause', next: 'media_next_track', prev: 'media_previous_track'}[cmd];
  return svc ? [call('media_player', svc, {entity_id: e.source || e.id})] : [];
}

/** Pause every one of these players that's playing (Speakers & TVs on Home, 2.42.0). Each pauses on its own: one that can't isn't held up by the others. */
export function pauseAllCalls(es) { return es.filter(e => e?.state === 'playing').map(e => call('media_player', 'media_pause', {entity_id: e.source || e.id})); }

// The rest of a player's controls. `e.ctl` (model.js) names the copy of the player that each one works on.
export function shuffleCalls(e, on) { return e.ctl?.shuffle ? [call('media_player', 'shuffle_set', {entity_id: e.ctl.shuffle.id, shuffle: !!on})] : []; }
export function repeatCalls(e, mode) { return e.ctl?.repeat ? [call('media_player', 'repeat_set', {entity_id: e.ctl.repeat.id, repeat: mode})] : []; }
/** Each tap on Repeat: off → all → one → off. */
export const nextRepeat = mode => ({off: 'all', all: 'one'}[mode] || 'off');
export function seekCalls(e, seconds) { return e.ctl?.seek ? [call('media_player', 'media_seek', {entity_id: e.ctl.seek, seek_position: Math.max(0, Math.round(seconds))})] : []; }
export function stopCalls(e) { return e.ctl?.stop ? [call('media_player', 'media_stop', {entity_id: e.ctl.stop})] : []; }
/** `kind` is 'source' (an input or app) or 'sound' (a sound mode). */
export function mediaPickCalls(e, kind, name) {
  const c = e.ctl?.[kind];
  return !c?.list.includes(name) ? [] : [kind === 'sound' ? call('media_player', 'select_sound_mode', {entity_id: c.id, sound_mode: name}) : call('media_player', 'select_source', {entity_id: c.id, source: name})];
}

/** Current progress (0–1) of a media item, advancing while it plays. */
export function mediaProgress(e, now = Date.now()) {
  if (!e?.duration || e.position == null) return null;
  const pos = e.position + (e.state === 'playing' && e.positionAt ? (now - e.positionAt) / 1000 : 0);
  return Math.min(1, Math.max(0, pos / e.duration));
}

// ── Climate ──────────────────────────────────────────────────────────────

/** Sends the thermostat's setpoints as they are on `e` (after local +/− taps). */
export function setpointCalls(e) {
  if (e.mode === 'heat_cool' || e.mode === 'auto') {
    if (e.low != null && e.high != null) return [call('climate', 'set_temperature', {entity_id: e.id, target_temp_low: e.low, target_temp_high: e.high})];
  }
  return e.target != null ? [call('climate', 'set_temperature', {entity_id: e.id, temperature: e.target})] : [];
}

/**
 * How close heat and cool may come. Home Assistant itself only refuses a low above the high, and it doesn't report the wider gap some
 * thermostats want, so this keeps one step between them (at least 1 °F or 0.5 °C). A thermostat that wants more says so when it's asked.
 */
export const setpointGap = e => Math.max(e.step, e.unit === 'C' ? 0.5 : 1);

/**
 * One +/− tap on a setpoint. `which` is 'low', 'high' or 'target'. Everything on `e`, and the patch returned for it, is in the
 * thermostat's own unit. The tap moves what's shown by one step there (climateGrid(): the thermostat's step, 1 °F or 0.5 °C on a
 * display showing the other unit, or the Temperature steps pick), to the nearest setting the thermostat has. Stays within its limits,
 * and keeps heat below cool.
 */
export function bumpSetpoint(e, which, delta, gap = setpointGap(e)) {
  const tidy = v => Math.round(v * 1000) / 1000, snap = v => tidy(Math.round(v / e.step) * e.step), clampT = v => Math.min(e.max, Math.max(e.min, v));
  const cur = e[which] ?? e.current ?? (e.unit === 'C' ? 21 : 70);
  const same = !e.show || e.show === e.unit, to = same ? e.unit : e.show, grid = climateGrid(e);
  let v = snap(cur + delta * e.step);
  if (!same || grid !== e.step) {
    const shown = Math.round(convertTemp(cur, e.unit, to) / grid) * grid;
    const next = snap(convertTemp(shown + delta * grid, to, e.unit));
    v = (next - cur) * delta > 0 ? next : v;   // a coarse thermostat still moves by a step of its own
    if (same) gap = Math.max(gap, grid);
  }
  v = clampT(v);
  // Against the other setpoint: stop short of it, and never jump the other way because the two were already closer than this.
  if (which === 'low') { const top = Math.max(e.min, tidy((e.high ?? e.max) - gap)); return {low: v > top ? (delta > 0 ? Math.max(cur, Math.min(v, top)) : v) : v}; }
  if (which === 'high') { const floor = Math.min(e.max, tidy((e.low ?? e.min) + gap)); return {high: v < floor ? (delta < 0 ? Math.min(cur, Math.max(v, floor)) : v) : v}; }
  return {target: v};
}

/**
 * A setpoint dragged on the dial to `shown` (in the unit shown): snapped to the step shown, then to a setting the thermostat has,
 * within its limits. Heat stops short of cool and cool short of heat, by setpointGap(), so the two knobs never cross.
 */
export function dragSetpoint(e, which, shown, gap = setpointGap(e)) {
  const tidy = v => Math.round(v * 1000) / 1000;
  const same = !e.show || e.show === e.unit, to = same ? e.unit : e.show, grid = climateGrid(e);
  if (same) gap = Math.max(gap, grid);
  let v = tidy(Math.round(convertTemp(Math.round(shown / grid) * grid, to, e.unit) / e.step) * e.step);
  if (which === 'low' && e.high != null) v = Math.min(v, tidy(e.high - gap));
  if (which === 'high' && e.low != null) v = Math.max(v, tidy(e.low + gap));
  return {[which]: Math.min(e.max, Math.max(e.min, v))};
}

export function hvacModeCalls(e, mode) { return [call('climate', 'set_hvac_mode', {entity_id: e.id, hvac_mode: mode})]; }
export function fanModeCalls(e, mode) { return [call('climate', 'set_fan_mode', {entity_id: e.id, fan_mode: mode})]; }

// ── Security ─────────────────────────────────────────────────────────────

export function lockCalls(e, lock) { return [call('lock', lock ? 'lock' : 'unlock', {entity_id: e.id})]; }
export function coverCalls(e, open) { return [call('cover', open ? 'open_cover' : 'close_cover', {entity_id: e.id})]; }
export function coverStopCalls(e) { return [call('cover', 'stop_cover', {entity_id: e.id})]; }
/** How far open, 0 (closed) to 100. */
export function coverPositionCalls(e, pct) { return [call('cover', 'set_cover_position', {entity_id: e.id, position: Math.round(Math.min(100, Math.max(0, pct)))})]; }
/** The slats of a blind: 'open', 'close' or 'stop'. */
export function coverTiltCalls(e, what) { return [call('cover', `${what}_cover_tilt`, {entity_id: e.id})]; }

// alarm_control_panel supported_features bits.
export const ALARM_MODES = [
  ['disarmed', 'Disarmed', 0, 'alarm_disarm'],
  ['armed_home', 'Home', 1, 'alarm_arm_home'],
  ['armed_away', 'Away', 2, 'alarm_arm_away'],
  ['armed_night', 'Night', 4, 'alarm_arm_night'],
  ['armed_vacation', 'Vacation', 32, 'alarm_arm_vacation'],
];
export function alarmModes(e) { return ALARM_MODES.filter(([, , bit]) => !bit || (e.features & bit)); }
export function alarmCalls(e, state) {
  const m = ALARM_MODES.find(x => x[0] === state);
  return m ? [call('alarm_control_panel', m[3], {entity_id: e.id})] : [];
}

/**
 * The actions that open the house up or change the alarm: what "Are you sure?" says, and the calls to send. Whether it
 * asks is each display's choice (profile.confirmSecurity). Locking and closing never ask, so they aren't here.
 */
export function sensitiveAction(e, what, label = '') {
  if (what === 'unlock') return {title: `Unlock ${e.fullName}?`, detail: 'Are you sure? Anyone at the door will be able to open it.', ok: 'Unlock', ic: 'unlock', calls: lockCalls(e, false), done: `Unlocking ${e.fullName}…`};
  if (what === 'open') return {title: `Open ${e.fullName}?`, detail: 'Are you sure? Make sure nothing is in the way.', ok: 'Open', ic: e.deviceClass === 'door' ? 'door' : 'garage', calls: coverCalls(e, true), done: `Opening ${e.fullName}…`};
  const off = what === 'disarmed';
  return {title: off ? `Disarm ${e.fullName}?` : `Arm ${e.fullName} (${label})?`, detail: `Are you sure? ${off ? 'The alarm will stop watching the house.' : 'Sensors will trigger the alarm.'}`,
    ok: off ? 'Disarm' : 'Arm', ic: 'shield', calls: alarmCalls(e, what), done: off ? 'Disarming…' : 'Arming…'};
}
/** Does this alarm change need a PIN? Some alarms arm without one but still need it to disarm. */
export function alarmNeedsCode(e, state) { return state === 'disarmed' ? !!e.codeToDisarm : !!e.needsCode; }

// ── Media ────────────────────────────────────────────────────────────────

// media_player supported_features bits.
export const MP = {pause: 1, seek: 2, volume: 4, mute: 8, prev: 16, next: 32, on: 128, off: 256, playMedia: 512, step: 1024, source: 2048, stop: 4096, play: 16384, shuffle: 32768, soundMode: 65536, browse: 131072, repeat: 262144, group: 524288};
export function volumeCalls(e, v) { return [call('media_player', 'volume_set', {entity_id: e.id, volume_level: Math.round(Math.min(1, Math.max(0, v)) * 100) / 100})]; }
export function volumeStepCalls(e, up) { return [call('media_player', up ? 'volume_up' : 'volume_down', {entity_id: e.id})]; }
export function muteCalls(e, mute) { return [call('media_player', 'volume_mute', {entity_id: e.id, is_volume_muted: !!mute})]; }
export function powerCalls(e, on) {
  // Item 195: a TV that turns on another way (model.js): the same device's other entity, or Home Assistant's Wake on LAN.
  if (on && e.powerOn?.id) return [call(e.powerOn.domain, 'turn_on', {entity_id: e.powerOn.id})];
  if (on && e.powerOn?.mac) return [call('wake_on_lan', 'send_magic_packet', {mac: e.powerOn.mac})];
  return [call('media_player', on ? 'turn_on' : 'turn_off', {entity_id: e.id})];
}

/**
 * How a player's volume can be changed from the dashboard: 'level' (a slider: it reports and sets a level),
 * 'step' (up/down only, like an Android TV remote sending volume keys on to the TV or sound bar), or null.
 * `mute` says whether a mute button works too.
 */
export function volumeControl(e) {
  const f = e?.features || 0;
  // A player that can set a level but doesn't report one can't step either (Home Assistant steps from the level).
  const kind = (f & MP.volume) && e.volume != null ? 'level' : (f & MP.step) ? 'step' : null;
  return {kind, mute: !!(f & MP.mute)};
}

/** The player whose volume this one's card shows: its own, or the one chosen for it while that's on (a sound bar that's off isn't playing the sound). */
export function volumePlayer(m, e) {
  const v = e.volumeFrom ? m.entities[e.volumeFrom] : null, c = v?.available && !['off', 'standby'].includes(v.state) ? volumeControl(v) : {};
  return c.kind || c.mute ? v : e;
}

// What each integration's media library holds, for the browser's source tabs.
const BROWSE_LABELS = {androidtv_remote: 'Apps', androidtv: 'Apps', music_assistant: 'Music Assistant', mass: 'Music Assistant', sonos: 'Sonos',
  cast: 'Cast', braviatv: 'TV', webostv: 'TV', samsungtv: 'TV', roku: 'Roku', apple_tv: 'Apple TV', spotify: 'Spotify', plex: 'Plex', jellyfin: 'Jellyfin', kodi: 'Kodi', meural: 'Canvas', dlna_dmr: 'DLNA'};
/**
 * The libraries a player can be browsed through: each working copy that can both browse and play media,
 * the visible copy first. [{id, label}] — playback goes to the same copy that was browsed.
 */
export function browseSources(e) {
  const copies = e?.copies || (e ? [{id: e.id, platform: e.platform, features: e.features, available: e.available}] : []);
  // One per integration: the visible copy, else the most capable (a Shield seen twice by Music Assistant shows once).
  const bits = f => { let n = 0; for (let x = f; x; x &= x - 1) n++; return n; };
  const best = new Map();
  for (const c of copies.filter(x => x.available && (x.features & MP.browse) && (x.features & MP.playMedia))) {
    const k = c.platform || c.id, cur = best.get(k);
    if (!cur || (c.id === e.id) > (cur.id === e.id) || ((c.id === e.id) === (cur.id === e.id) && bits(c.features) > bits(cur.features))) best.set(k, c);
  }
  const ok = [...best.values()].sort((a, b) => (b.id === e.id) - (a.id === e.id));
  const count = {};
  return ok.map(c => {
    const base = BROWSE_LABELS[c.platform] || (c.platform ? c.platform.replace(/_/g, ' ').replace(/^\w/, x => x.toUpperCase()) : 'Library');
    count[base] = (count[base] || 0) + 1;
    return {id: c.id, label: count[base] > 1 ? `${base} ${count[base]}` : base};
  });
}
export function playMediaCalls(targetId, item) {
  return [call('media_player', 'play_media', {entity_id: targetId, media_content_id: item.media_content_id, media_content_type: item.media_content_type})];
}

// ── To-do lists ──────────────────────────────────────────────────────────

// todo supported_features bits.
export const TODO = {create: 1, remove: 2, update: 4};
export function todoToggleCalls(listId, item) {
  return [call('todo', 'update_item', {entity_id: listId, item: item.uid, status: item.status === 'completed' ? 'needs_action' : 'completed'})];
}
export function todoAddCalls(listId, text) { const t = String(text || '').trim(); return t ? [call('todo', 'add_item', {entity_id: listId, item: t})] : []; }
export function todoClearCalls(listId) { return [call('todo', 'remove_completed_items', {entity_id: listId})]; }
