// PG Dash (Next) v2.14.4 \u00b7 MIT license \u00b7 https://github.com/power-geek-tech/pg-dash-next
// Built from src/ by scripts/build.mjs \u2014 edit the sources, not this file.
(() => {
'use strict';
const PG_DASH_VERSION = '2.14.4';
// \u2500\u2500 src/core/names.js
// Turns Home Assistant names into short, human labels for tiles.
// "Kitchen Main Dimmer Kitchen Ceiling" in area Kitchen \u2192 "Ceiling".

const SEPARATORS = /\s+(?:Dimmer|Switch|Relay|Plug)\s+(?=\S)/i;

/** Removes the area's name (and its possessive form) from a label, if something meaningful is left. */
function stripArea(label, areaName) {
  if (Array.isArray(areaName)) return areaName.reduce((out, a) => (out === label ? stripArea(label, a) : out), label);
  if (!label || !areaName) return label || '';
  const area = areaName.trim();
  const bare = area.replace(/['\u2019]s\b/i, '');
  const variants = [...new Set([area, bare, `${bare}s`, `${bare}'s`])].filter(Boolean)
    .sort((a, b) => b.length - a.length)
    .map(v => v.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/'/g, "['\u2019]?"));
  const re = new RegExp(`(^|\\s)(?:${variants.join('|')})(?=\\s|$)`, 'i');
  let out = label.replace(re, ' ').replace(/\s{2,}/g, ' ').trim();
  if (out === label) {
    // An abbreviated room name at the start: "Guest Bed Reading Lamp" in "Guest Bedroom".
    const words = label.split(/\s+/);
    for (let k = words.length - 1; k >= 1; k--) {
      const lead = words.slice(0, k).join(' ');
      if (lead.length >= 5 && area.toLowerCase().startsWith(lead.toLowerCase())) { out = words.slice(k).join(' '); break; }
    }
  }
  return out.length >= 2 ? capitalize(out) : label;
}

/**
 * Best display name for an entity.
 * @param {object} p
 * @param {string} [p.friendly]  state.attributes.friendly_name
 * @param {string} [p.entityName] entity registry name (when has_entity_name)
 * @param {string} [p.override]  user-chosen alias \u2014 always wins
 * @param {string|string[]} [p.area] area name(s) \u2014 current name, original id-derived name, aliases \u2014 removed from the label
 */
function displayName({friendly = '', entityName = '', override = '', area = ''}) {
  if (override) return override;
  let name = entityName || friendly;
  if (!entityName) {
    const parts = friendly.split(SEPARATORS);
    if (parts.length === 2 && parts[1].trim()) name = parts[1];     // "<device> Dimmer <entity>"
  }
  const dedupe = t => t.replace(/\b(\w+)(\s+\1\b)+/gi, '$1');   // "Sony Sony TV" \u2192 "Sony TV"
  return dedupe(stripArea(dedupe(name.trim()), area)) || friendly;
}

function capitalize(s) { return s.charAt(0).toUpperCase() + s.slice(1); }

// \u2500\u2500 src/core/people.js
// People: where each Home Assistant person is, and whether their phone is still reporting.
// A person keeps their last known state (Home, Away, a zone) when the phone goes quiet, so a phone that's off
// can still read "Home". The phone's own entities (from the Companion app) can say more:
//   - offline: the tracker is unavailable, Android's last update was sent because it was shutting down (Last update trigger),
//     or the last battery reading was empty (0 %, or nearly so and silent for an hour) while not charging. The battery is a
//     guess from an old reading, so it's worded as one: nothing here can see why a phone went quiet;
//   - unknown: the person or the phone has no location yet, no phone is linked, or the phone has sent nothing
//     for a day while off the charger;
//   - otherwise it's reporting normally. Routine background gaps (minutes to hours) never count as offline.

const SHUTDOWN = /ACTION_SHUTDOWN|QUICKBOOT_POWEROFF|REBOOT/i;
const QUIET_LOW_BATTERY_MS = 60 * 60000;    // nearly empty and silent this long: it has probably run out
const SILENT_MS = 24 * 3600000;            // nothing at all for this long (and not charging): availability unknown
const NO_STATE = new Set(['unavailable', 'unknown', '', undefined, null]);

const pnum = v => (v == null || v === '' || !Number.isFinite(+v) ? null : +v);
const seenAt = s => Date.parse(s?.last_updated || s?.last_changed || '') || 0;

/** The tracker that stands for the person's phone: the one HA is using (`source`), else the first GPS tracker with a state. */
function phoneTracker(person, states, registry) {
  const a = person?.attributes || {};
  const ids = (Array.isArray(a.device_trackers) ? a.device_trackers : []).filter(id => states[id] || registry.get(id));
  const gps = id => states[id]?.attributes?.source_type === 'gps' || registry.get(id)?.platform === 'mobile_app';
  if (a.source && ids.includes(a.source) && gps(a.source)) return a.source;
  return ids.find(id => gps(id) && !NO_STATE.has(states[id]?.state)) || ids.find(gps) || ids[0] || null;
}

/** The phone's own sensors, found through its device: battery level and state, charging, Last update trigger. */
function phoneSensors(trackerId, states, registry) {
  const dev = registry.get(trackerId)?.device_id;
  const out = {battery: null, batteryState: null, charging: null, trigger: null, newest: seenAt(states[trackerId])};
  if (dev) for (const [id, r] of registry) {
    if (r.device_id !== dev || id === trackerId) continue;
    const s = states[id];
    if (!s) continue;
    out.newest = Math.max(out.newest, seenAt(s));
    const a = s.attributes || {};
    if (/^sensor\./.test(id) && (a.device_class === 'battery' || /_battery_level$/.test(id)) && a.unit_of_measurement === '%') out.battery = s;
    else if (/^sensor\.\w*_battery_state$/.test(id)) out.batteryState = s;
    else if (/^binary_sensor\.\w*_is_charging$/.test(id)) out.charging = s;
    else if (/^sensor\.\w*_last_update(_trigger)?$/.test(id)) out.trigger = s;
  }
  // Also by the Companion app's standard names (device_tracker.<phone> \u2192 sensor.<phone>_\u2026), so a sensor enabled
  // after PG Dash loaded HA's registry (refreshed every 30 min) counts at once.
  const obj = trackerId.split('.')[1];
  const named = (key, id) => { if (!out[key] && states[id]) { out[key] = states[id]; out.newest = Math.max(out.newest, seenAt(states[id])); } };
  named('trigger', `sensor.${obj}_last_update_trigger`);
  named('trigger', `sensor.${obj}_last_update`);
  named('battery', `sensor.${obj}_battery_level`);
  named('batteryState', `sensor.${obj}_battery_state`);
  named('charging', `binary_sensor.${obj}_is_charging`);
  return out;
}

/**
 * One person's status for the Home avatars and their panel.
 * ring: 'home' | 'away' | 'offline' | 'unknown'; phone.status: 'online' | 'offline' | 'unknown', with a reason.
 */
function personStatus(id, states, registry = new Map(), now = Date.now()) {
  const s = states[id], a = s?.attributes || {};
  const lat = pnum(a.latitude), lon = pnum(a.longitude);
  const where = !s || NO_STATE.has(s.state) ? null : s.state === 'home' ? 'Home' : s.state === 'not_home' ? 'Away'
    : (states[`zone.${s.state}`]?.attributes?.friendly_name || s.state.replace(/_/g, ' ').replace(/^./, c => c.toUpperCase()));
  const trackerId = phoneTracker(s, states, registry);
  const tracker = trackerId ? states[trackerId] : null;
  const phone = {id: trackerId, name: tracker?.attributes?.friendly_name || null, status: 'online', reason: '', battery: null, charging: false, seen: seenAt(tracker) || null};

  if (!trackerId) Object.assign(phone, {status: 'unknown', reason: 'No phone linked to this person'});
  // (Its last_updated is when it became unavailable, not the phone's last report, so no time is shown.)
  else if (!tracker || tracker.state === 'unavailable') Object.assign(phone, {status: 'offline', reason: 'Phone is unavailable in Home Assistant', seen: null});
  else {
    const p = phoneSensors(trackerId, states, registry);
    const level = p.battery && !NO_STATE.has(p.battery.state) ? pnum(p.battery.state) : null;
    const bs = String(p.batteryState?.state || '').toLowerCase();
    phone.charging = p.charging?.state === 'on' || bs === 'charging' || bs === 'full';
    phone.battery = level;
    phone.shutdownSignal = !!p.trigger;   // Android's Last update trigger sensor: the only way to see a power-off
    phone.seen = p.newest || phone.seen;
    const trig = p.trigger && !NO_STATE.has(p.trigger.state) ? p.trigger.state : '';
    if (SHUTDOWN.test(trig)) Object.assign(phone, {status: 'offline', reason: 'The phone\u2019s last update said it was shutting down'});
    else if (level != null && !phone.charging && (level <= 0 || (level <= 3 && now - seenAt(p.battery) > QUIET_LOW_BATTERY_MS)))
      Object.assign(phone, {status: 'offline', guess: true, reason: `The phone\u2019s battery may have run out: its last reading was ${Math.round(level)}%`});
    else if (tracker.state === 'unknown') Object.assign(phone, {status: 'unknown', reason: 'Phone hasn\u2019t reported a location'});
    else if (!phone.charging && p.newest && now - p.newest > SILENT_MS) Object.assign(phone, {status: 'unknown', reason: 'Phone hasn\u2019t reported in over a day'});
  }

  const ring = phone.status === 'offline' ? 'offline' : !where || phone.status === 'unknown' ? 'unknown' : s.state === 'home' ? 'home' : 'away';
  const label = `${where || 'Location unknown'}${phone.status === 'offline' ? (phone.guess ? ' \u00b7 phone may be off' : ' \u00b7 phone offline') : phone.status === 'unknown' && where ? ' \u00b7 phone status unknown' : ''}`;
  return {
    id, name: a.friendly_name || id, state: s?.state || 'unknown', home: s?.state === 'home', where, picture: a.entity_picture || null,
    location: lat != null && lon != null ? {lat, lon, accuracy: pnum(a.gps_accuracy)} : null,
    changed: Date.parse(s?.last_changed || '') || null, phone, ring, label,
  };
}

// \u2500\u2500 src/core/units.js
// Regional formats: the units and clock this display shows, whatever Home Assistant uses (Settings \u2192 This Device).
// Readings are converted when they're read (model.js, weather, history). A thermostat keeps its own values, in Home Assistant's
// unit: they're converted only to be shown, and a new setpoint is converted back (actions.js) before it's sent.

const TEMP_UNITS = ['auto', 'F', 'C'];
const TIME_FORMATS = ['auto', '12', '24'];
const MEASURES = ['auto', 'imperial', 'metric'];

/** 'F' or 'C' from any way of writing it ("\u00b0F", "F", "\u00b0C"); null for anything else. */
const tempUnit = u => { const m = /^\u00b0?\s*([FC])$/i.exec(String(u ?? '').trim()); return m ? m[1].toUpperCase() : null; };

/** A temperature from one unit to another. Unknown units and missing values come back as they were. */
function convertTemp(v, from, to) {
  if (v == null || !Number.isFinite(+v) || !from || !to || from === to) return v;
  return to === 'C' ? (v - 32) * 5 / 9 : v * 9 / 5 + 32;
}

/**
 * What this display shows: {temp, chosen, ha, measure}. `temp` is the unit shown, `chosen` the one picked in Settings (null: it follows
 * Home Assistant, and weather keeps the unit its service uses) and `ha` the one Home Assistant works in ('F', 'C', or null when it doesn't say).
 * `measure` is null while it follows Home Assistant: wind, pressure, visibility and rain then keep the units they arrive in.
 */
function displayUnits(p, config) {
  const ha = tempUnit(config?.unit_system?.temperature);
  const chosen = tempUnit(p?.unitTemp);
  return {ha, chosen, temp: chosen || ha, measure: ['imperial', 'metric'].includes(p?.unitMeasure) ? p.unitMeasure : null};
}

/** 24-hour time? This display's choice, else what Home Assistant (or, through it, the device) uses. */
const shows24 = (p, auto) => (p?.timeFormat === '24' ? true : p?.timeFormat === '12' ? false : !!auto);

// Each measured quantity: the units it can arrive in, as how many of the base unit one is, and the unit shown for each system.
const QUANTITIES = {
  wind: {units: {'km/h': 1, 'm/s': 3.6, mph: 1.609344, 'ft/s': 1.09728}, imperial: 'mph', metric: 'km/h', keep: {imperial: ['mph', 'ft/s'], metric: ['km/h', 'm/s']}},
  pressure: {units: {hPa: 1, mbar: 1, kPa: 10, mmHg: 1.333224, inHg: 33.86389, psi: 68.94757}, imperial: 'inHg', metric: 'hPa', keep: {imperial: ['inHg', 'psi'], metric: ['hPa', 'mbar', 'kPa', 'mmHg']}},
  distance: {units: {km: 1, m: 0.001, mi: 1.609344, ft: 0.0003048}, imperial: 'mi', metric: 'km', keep: {imperial: ['mi', 'ft'], metric: ['km', 'm']}},
  rain: {units: {mm: 1, cm: 10, in: 25.4}, imperial: 'in', metric: 'mm', keep: {imperial: ['in'], metric: ['mm', 'cm']}},
};

/** {value, unit} in the chosen system. One already in it (m/s for metric) or in a unit not known here stays as it is. */
function convertMeasure(value, unit, kind, measure) {
  const q = QUANTITIES[kind];
  if (!measure || !q || !q.units[unit] || q.keep[measure].includes(unit)) return {value, unit};
  const to = q[measure];
  return {value: value == null || !Number.isFinite(+value) ? value : value * q.units[unit] / q.units[to], unit: to};
}

const WEATHER_TEMPS = ['temperature', 'apparent_temperature', 'dew_point', 'templow'];
const WEATHER_MEASURES = [['wind_speed', 'wind_speed_unit', 'wind'], ['wind_gust_speed', 'wind_speed_unit', 'wind'], ['pressure', 'pressure_unit', 'pressure'],
  ['visibility', 'visibility_unit', 'distance'], ['precipitation', 'precipitation_unit', 'rain']];
/**
 * A weather entity's attributes, or one of its forecasts, in this display's units. A forecast has no units of its own:
 * it uses those of the entity it came from (`from`, the attributes as Home Assistant gives them).
 */
function weatherIn(values, u, from = values) {
  if (!values || !u) return values;
  if (!u.chosen && !u.measure) return values;
  const out = {...values}, t = tempUnit(from.temperature_unit) || u.ha;
  for (const k of WEATHER_TEMPS) if (u.chosen && out[k] != null) out[k] = convertTemp(out[k], t, u.chosen);
  if (values.temperature_unit && u.chosen) out.temperature_unit = `\u00b0${u.chosen}`;
  for (const [k, unitKey, kind] of WEATHER_MEASURES) {
    const c = convertMeasure(values[k], from[unitKey], kind, u.measure);
    if (values[k] != null) out[k] = c.value;
    if (values[unitKey]) out[unitKey] = c.unit;
  }
  return out;
}

/**
 * A thermostat as this display shows it: the same entity with its temperatures converted, setpoints to the step used in that unit
 * (1 \u00b0F or 0.5 \u00b0C). Only for drawing; commands use the entity itself.
 */
function shownClimate(e) {
  if (!e || !e.show || e.show === e.unit) return e;
  const step = e.show === 'C' ? 0.5 : 1, at = grid => v => (v == null ? v : Math.round(convertTemp(v, e.unit, e.show) / grid) * grid), set = at(step);
  return {...e, unit: e.show, step, current: e.current == null ? null : Math.round(at(0.1)(e.current) * 10) / 10, target: set(e.target), low: set(e.low), high: set(e.high), min: set(e.min), max: set(e.max)};
}

/** Comfort marks in a unit: below `cool` a room is cold, above `warm` it's hot; the dial runs from `lo` to `hi`. */
const tempMarks = unit => (unit === 'C' ? {cool: 18, warm: 23.5, lo: 13, hi: 29} : {cool: 64, warm: 74, lo: 55, hi: 85});

// \u2500\u2500 src/core/actions.js
// Every tap on the dashboard becomes one or more Home Assistant service calls, described here as data:
// {domain, service, data}. Pure functions, so what each control does is unit-tested.


const call = (domain, service, data) => ({domain, service, data});

/** Tap on a tile or shortcut. */
function tapCalls(e) {
  if (!e?.available) return [];
  switch (e.domain) {
    case 'light': case 'fan': case 'switch': case 'input_boolean': return [call(e.domain, 'toggle', {entity_id: e.id})];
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

/** Dragging a light tile or the light sheet slider. 0 turns it off. */
function brightnessCalls(e, pct) {
  const v = Math.round(Math.min(100, Math.max(0, pct)));
  return v === 0 ? [call('light', 'turn_off', {entity_id: e.id})] : [call('light', 'turn_on', {entity_id: e.id, brightness_pct: v})];
}

function kelvinCalls(e, kelvin) {
  const [lo, hi] = e.kelvinRange || [2000, 6500];
  return [call('light', 'turn_on', {entity_id: e.id, color_temp_kelvin: Math.round(Math.min(hi, Math.max(lo, kelvin)))})];
}

/** Fan speed as a step (1\u2026speeds). Step 0 turns it off. */
function fanSpeedCalls(e, step) {
  if (!step) return [call('fan', 'turn_off', {entity_id: e.id})];
  if (!e.speeds) return [call('fan', 'turn_on', {entity_id: e.id})];
  return [call('fan', 'set_percentage', {entity_id: e.id, percentage: Math.round(Math.min(e.speeds, step) * 100 / e.speeds)})];
}
function fanPresetCalls(e, preset) { return [call('fan', 'set_preset_mode', {entity_id: e.id, preset_mode: preset})]; }
function fanOscillateCalls(e, on) { return [call('fan', 'oscillate', {entity_id: e.id, oscillating: !!on})]; }
function fanDirectionCalls(e, dir) { return [call('fan', 'set_direction', {entity_id: e.id, direction: dir === 'reverse' ? 'reverse' : 'forward'})]; }

/** Full color by hue (0\u2013360) and saturation (0\u2013100), as the color panel sets it. */
function colorCalls(e, hue, sat) {
  const h = Math.round(((hue % 360) + 360) % 360), s = Math.round(Math.min(100, Math.max(0, sat)));
  return [call('light', 'turn_on', {entity_id: e.id, hs_color: [h, s]})];
}
function effectCalls(e, effect) { return [call('light', 'turn_on', {entity_id: e.id, effect})]; }
/** A light's saved preset lives on its own select entity (WLED and similar). */
function presetCalls(selectId, option) { return [call('select', 'select_option', {entity_id: selectId, option})]; }

function fanStep(e) { return e.on && e.speeds && e.percentage != null ? Math.max(1, Math.round(e.percentage * e.speeds / 100)) : (e.on ? 1 : 0); }

/**
 * "All off" for a room: every light and fan that is on. Groups are skipped when their members are listed,
 * so nothing is switched twice. Returns the calls plus an undo snapshot.
 */
function roomOffCalls(model, roomId, only = null) {
  const room = model.rooms[roomId];
  if (!room) return {calls: [], undo: []};
  // `only`: the ids this display shows for the room (hidden devices are left alone).
  const ids = [...room.lights, ...room.fans].filter(id => !only || only.includes(id)).map(id => model.entities[id]).filter(e => e?.available && e.on && !e.members);
  const lights = ids.filter(e => e.kind === 'light'), fans = ids.filter(e => e.kind === 'fan');
  const calls = [];
  if (lights.length) calls.push(call('light', 'turn_off', {entity_id: lights.map(e => e.id)}));
  if (fans.length) calls.push(call('fan', 'turn_off', {entity_id: fans.map(e => e.id)}));
  const undo = ids.map(e => e.kind === 'light'
    ? call('light', 'turn_on', e.brightness ? {entity_id: e.id, brightness_pct: e.brightness} : {entity_id: e.id})
    : fanSpeedCalls(e, fanStep(e))[0]);
  return {calls, undo, count: ids.length};
}

/** The quick fix offered next to an issue ("Lock", "Close", "Turn off"). */
function fixCalls(issue) {
  switch (issue.action) {
    case 'lock': return [call('lock', 'lock', {entity_id: issue.entities})];
    case 'close': return [call('cover', 'close_cover', {entity_id: issue.entities})];
    case 'turn_off': return [call('light', 'turn_off', {entity_id: issue.entities})];
    default: return [];
  }
}

function mediaCalls(e, cmd) {
  const svc = {toggle: 'media_play_pause', next: 'media_next_track', prev: 'media_previous_track'}[cmd];
  return svc ? [call('media_player', svc, {entity_id: e.source || e.id})] : [];
}

// The rest of a player's controls. `e.ctl` (model.js) names the copy of the player that each one works on.
function shuffleCalls(e, on) { return e.ctl?.shuffle ? [call('media_player', 'shuffle_set', {entity_id: e.ctl.shuffle.id, shuffle: !!on})] : []; }
function repeatCalls(e, mode) { return e.ctl?.repeat ? [call('media_player', 'repeat_set', {entity_id: e.ctl.repeat.id, repeat: mode})] : []; }
/** Each tap on Repeat: off \u2192 all \u2192 one \u2192 off. */
const nextRepeat = mode => ({off: 'all', all: 'one'}[mode] || 'off');
function seekCalls(e, seconds) { return e.ctl?.seek ? [call('media_player', 'media_seek', {entity_id: e.ctl.seek, seek_position: Math.max(0, Math.round(seconds))})] : []; }
function stopCalls(e) { return e.ctl?.stop ? [call('media_player', 'media_stop', {entity_id: e.ctl.stop})] : []; }
/** `kind` is 'source' (an input or app) or 'sound' (a sound mode). */
function mediaPickCalls(e, kind, name) {
  const c = e.ctl?.[kind];
  return !c?.list.includes(name) ? [] : [kind === 'sound' ? call('media_player', 'select_sound_mode', {entity_id: c.id, sound_mode: name}) : call('media_player', 'select_source', {entity_id: c.id, source: name})];
}

/** Current progress (0\u20131) of a media item, advancing while it plays. */
function mediaProgress(e, now = Date.now()) {
  if (!e?.duration || e.position == null) return null;
  const pos = e.position + (e.state === 'playing' && e.positionAt ? (now - e.positionAt) / 1000 : 0);
  return Math.min(1, Math.max(0, pos / e.duration));
}

// \u2500\u2500 Climate \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500

/** Sends the thermostat's setpoints as they are on `e` (after local +/\u2212 taps). */
function setpointCalls(e) {
  if (e.mode === 'heat_cool' || e.mode === 'auto') {
    if (e.low != null && e.high != null) return [call('climate', 'set_temperature', {entity_id: e.id, target_temp_low: e.low, target_temp_high: e.high})];
  }
  return e.target != null ? [call('climate', 'set_temperature', {entity_id: e.id, temperature: e.target})] : [];
}

/**
 * How close heat and cool may come. Home Assistant itself only refuses a low above the high, and it doesn't report the wider gap some
 * thermostats want, so this keeps one step between them (at least 1 \u00b0F or 0.5 \u00b0C). A thermostat that wants more says so when it's asked.
 */
const setpointGap = e => Math.max(e.step, e.unit === 'C' ? 0.5 : 1);

/**
 * One +/\u2212 tap on a setpoint. `which` is 'low', 'high' or 'target'. Everything on `e`, and the patch returned for it, is in the
 * thermostat's own unit. On a display showing the other unit a tap moves what's shown by one step there (1 \u00b0F or 0.5 \u00b0C), to the
 * nearest setting the thermostat has. Stays within its limits, and keeps heat below cool.
 */
function bumpSetpoint(e, which, delta, gap = setpointGap(e)) {
  const tidy = v => Math.round(v * 1000) / 1000, snap = v => tidy(Math.round(v / e.step) * e.step), clampT = v => Math.min(e.max, Math.max(e.min, v));
  const cur = e[which] ?? e.current ?? (e.unit === 'C' ? 21 : 70);
  let v = snap(cur + delta * e.step);
  if (e.show && e.show !== e.unit) {
    const grid = e.show === 'C' ? 0.5 : 1, shown = Math.round(convertTemp(cur, e.unit, e.show) / grid) * grid;
    const to = snap(convertTemp(shown + delta * grid, e.show, e.unit));
    v = (to - cur) * delta > 0 ? to : v;   // a coarse thermostat still moves by a step of its own
  }
  v = clampT(v);
  // Against the other setpoint: stop short of it, and never jump the other way because the two were already closer than this.
  if (which === 'low') { const top = Math.max(e.min, tidy((e.high ?? e.max) - gap)); return {low: v > top ? (delta > 0 ? Math.max(cur, Math.min(v, top)) : v) : v}; }
  if (which === 'high') { const floor = Math.min(e.max, tidy((e.low ?? e.min) + gap)); return {high: v < floor ? (delta < 0 ? Math.min(cur, Math.max(v, floor)) : v) : v}; }
  return {target: v};
}

function hvacModeCalls(e, mode) { return [call('climate', 'set_hvac_mode', {entity_id: e.id, hvac_mode: mode})]; }
function fanModeCalls(e, mode) { return [call('climate', 'set_fan_mode', {entity_id: e.id, fan_mode: mode})]; }

// \u2500\u2500 Security \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500

function lockCalls(e, lock) { return [call('lock', lock ? 'lock' : 'unlock', {entity_id: e.id})]; }
function coverCalls(e, open) { return [call('cover', open ? 'open_cover' : 'close_cover', {entity_id: e.id})]; }
function coverStopCalls(e) { return [call('cover', 'stop_cover', {entity_id: e.id})]; }
/** How far open, 0 (closed) to 100. */
function coverPositionCalls(e, pct) { return [call('cover', 'set_cover_position', {entity_id: e.id, position: Math.round(Math.min(100, Math.max(0, pct)))})]; }
/** The slats of a blind: 'open', 'close' or 'stop'. */
function coverTiltCalls(e, what) { return [call('cover', `${what}_cover_tilt`, {entity_id: e.id})]; }

// alarm_control_panel supported_features bits.
const ALARM_MODES = [
  ['disarmed', 'Disarmed', 0, 'alarm_disarm'],
  ['armed_home', 'Home', 1, 'alarm_arm_home'],
  ['armed_away', 'Away', 2, 'alarm_arm_away'],
  ['armed_night', 'Night', 4, 'alarm_arm_night'],
  ['armed_vacation', 'Vacation', 32, 'alarm_arm_vacation'],
];
function alarmModes(e) { return ALARM_MODES.filter(([, , bit]) => !bit || (e.features & bit)); }
function alarmCalls(e, state) {
  const m = ALARM_MODES.find(x => x[0] === state);
  return m ? [call('alarm_control_panel', m[3], {entity_id: e.id})] : [];
}

/**
 * The actions that open the house up or change the alarm: what "Are you sure?" says, and the calls to send. Whether it
 * asks is each display's choice (profile.confirmSecurity). Locking and closing never ask, so they aren't here.
 */
function sensitiveAction(e, what, label = '') {
  if (what === 'unlock') return {title: `Unlock ${e.fullName}?`, detail: 'Are you sure? Anyone at the door will be able to open it.', ok: 'Unlock', ic: 'unlock', calls: lockCalls(e, false), done: `Unlocking ${e.fullName}\u2026`};
  if (what === 'open') return {title: `Open ${e.fullName}?`, detail: 'Are you sure? Make sure nothing is in the way.', ok: 'Open', ic: e.deviceClass === 'door' ? 'door' : 'garage', calls: coverCalls(e, true), done: `Opening ${e.fullName}\u2026`};
  const off = what === 'disarmed';
  return {title: off ? `Disarm ${e.fullName}?` : `Arm ${e.fullName} (${label})?`, detail: `Are you sure? ${off ? 'The alarm will stop watching the house.' : 'Sensors will trigger the alarm.'}`,
    ok: off ? 'Disarm' : 'Arm', ic: 'shield', calls: alarmCalls(e, what), done: off ? 'Disarming\u2026' : 'Arming\u2026'};
}
/** Does this alarm change need a PIN? Some alarms arm without one but still need it to disarm. */
function alarmNeedsCode(e, state) { return state === 'disarmed' ? !!e.codeToDisarm : !!e.needsCode; }

// \u2500\u2500 Media \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500

// media_player supported_features bits.
const MP = {pause: 1, seek: 2, volume: 4, mute: 8, prev: 16, next: 32, on: 128, off: 256, playMedia: 512, step: 1024, source: 2048, stop: 4096, play: 16384, shuffle: 32768, soundMode: 65536, browse: 131072, repeat: 262144, group: 524288};
function volumeCalls(e, v) { return [call('media_player', 'volume_set', {entity_id: e.id, volume_level: Math.round(Math.min(1, Math.max(0, v)) * 100) / 100})]; }
function volumeStepCalls(e, up) { return [call('media_player', up ? 'volume_up' : 'volume_down', {entity_id: e.id})]; }
function muteCalls(e, mute) { return [call('media_player', 'volume_mute', {entity_id: e.id, is_volume_muted: !!mute})]; }
function powerCalls(e, on) { return [call('media_player', on ? 'turn_on' : 'turn_off', {entity_id: e.id})]; }

/**
 * How a player's volume can be changed from the dashboard: 'level' (a slider: it reports and sets a level),
 * 'step' (up/down only, like an Android TV remote sending volume keys on to the TV or sound bar), or null.
 * `mute` says whether a mute button works too.
 */
function volumeControl(e) {
  const f = e?.features || 0;
  // A player that can set a level but doesn't report one can't step either (Home Assistant steps from the level).
  const kind = (f & MP.volume) && e.volume != null ? 'level' : (f & MP.step) ? 'step' : null;
  return {kind, mute: !!(f & MP.mute)};
}

/** The player whose volume this one's card shows: its own, or the one chosen for it while that's on (a sound bar that's off isn't playing the sound). */
function volumePlayer(m, e) {
  const v = e.volumeFrom ? m.entities[e.volumeFrom] : null, c = v?.available && !['off', 'standby'].includes(v.state) ? volumeControl(v) : {};
  return c.kind || c.mute ? v : e;
}

// What each integration's media library holds, for the browser's source tabs.
const BROWSE_LABELS = {androidtv_remote: 'Apps', androidtv: 'Apps', music_assistant: 'Music Assistant', mass: 'Music Assistant', sonos: 'Sonos',
  cast: 'Cast', braviatv: 'TV', webostv: 'TV', samsungtv: 'TV', roku: 'Roku', apple_tv: 'Apple TV', spotify: 'Spotify', plex: 'Plex', jellyfin: 'Jellyfin', kodi: 'Kodi', meural: 'Canvas', dlna_dmr: 'DLNA'};
/**
 * The libraries a player can be browsed through: each working copy that can both browse and play media,
 * the visible copy first. [{id, label}] \u2014 playback goes to the same copy that was browsed.
 */
function browseSources(e) {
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
function playMediaCalls(targetId, item) {
  return [call('media_player', 'play_media', {entity_id: targetId, media_content_id: item.media_content_id, media_content_type: item.media_content_type})];
}

// \u2500\u2500 To-do lists \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500

// todo supported_features bits.
const TODO = {create: 1, remove: 2, update: 4};
function todoToggleCalls(listId, item) {
  return [call('todo', 'update_item', {entity_id: listId, item: item.uid, status: item.status === 'completed' ? 'needs_action' : 'completed'})];
}
function todoAddCalls(listId, text) { const t = String(text || '').trim(); return t ? [call('todo', 'add_item', {entity_id: listId, item: t})] : []; }
function todoClearCalls(listId) { return [call('todo', 'remove_completed_items', {entity_id: listId})]; }

// \u2500\u2500 src/core/groups.js
// Speakers playing together. Home Assistant groups players of one integration (Sonos with Sonos, Music Assistant with Music
// Assistant), so two players can group when both have a reachable copy from the same one that supports it.

const REPUBLISH = new Set(['music_assistant', 'mass']);   // these show other makers' players as their own

const able = e => (e?.copies || []).filter(c => c.available && c.platform && c.features & MP.group);

/**
 * The copies of two players that can group, {lead, id}, or null. The copy that has the music comes first.
 * Music Assistant lists every make of speaker, but a Sonos and a Google speaker in it still don't play in step. So when one of
 * the two also groups through its maker's own integration, the other has to be in that one as well.
 */
function pairOf(leader, other) {
  const own = e => able(e).filter(c => !REPUBLISH.has(c.platform)).map(c => c.platform), a = own(leader), b = own(other);
  if ((a.length || b.length) && !a.some(x => b.includes(x))) return null;
  const from = able(leader).sort((x, y) => (y.id === leader.source) - (x.id === leader.source));
  for (const c of from) { const o = able(other).find(x => x.platform === c.platform); if (o) return {lead: c.id, id: o.id, platform: c.platform}; }
  return null;
}
const leaderOf = (m, e) => m.entities[e.group?.[0]] || e;

/** Which of `list` can play together with `e` (or already do). */
function groupable(m, e, list) {
  const lead = leaderOf(m, e);
  return list.filter(x => x.id !== e.id && x.available && (e.group.includes(x.id) || pairOf(lead, x)));
}

/** Adds `other` to the group `e` is in, or starts one. Everyone already in it is named too: some integrations replace the whole group. */
function joinCalls(m, e, other) {
  const lead = leaderOf(m, e), pair = pairOf(lead, other);
  if (!pair) return [];
  const now = e.group.filter(id => id !== lead.id).map(id => able(m.entities[id]).find(c => c.platform === pair.platform)?.id).filter(Boolean);
  return [{domain: 'media_player', service: 'join', data: {entity_id: pair.lead, group_members: [...new Set([...now, pair.id])]}}];
}

/** Takes a player out of its group. */
function unjoinCalls(e) {
  const c = able(e).find(x => x.members.length > 1) || able(e)[0];
  return c ? [{domain: 'media_player', service: 'unjoin', data: {entity_id: c.id}}] : [];
}

/** Fills in `group` on every player: the shown players it plays with, itself included and the leader first; empty when it's alone. */
function linkGroups(entities, players, playerOf) {
  for (const id of players) {
    const e = entities[id];
    const lists = e.copies.filter(c => c.available).map(c => [...new Set(c.members.map(x => playerOf[x]).filter(x => entities[x]?.available))]);
    e.group = lists.filter(l => l.length > 1 && l.includes(id)).sort((a, b) => b.length - a.length)[0] || [];
  }
}

// \u2500\u2500 src/core/vehicles.js
// Cars and other vehicles in Home Assistant. A car's thermostat, locks, doors and batteries aren't the house's, so the house lists leave them out.
// Decided for a whole device, in this order: what someone chose on this display, the integration it comes from, then what its sensors measure.
// When unsure it stays a house device: losing a real thermostat or lock is worse than showing a car.

// Integrations that are only ever for vehicles. Ones that also bring house devices (a home battery, a wall charger) are judged by their sensors instead.
const VEHICLE_PLATFORMS = new Set(['audiconnect', 'bmw_connected_drive', 'fordpass', 'jlrincontrol', 'kia_uvo', 'leapmotor', 'mazda', 'mbapi2020', 'mercedesmeapi',
  'myskoda', 'nissan_connect', 'nissan_leaf', 'nissan_leaf_obd_ble', 'onstar', 'onstar2mqtt', 'polestar_api', 'porscheconnect', 'renault', 'rivian', 'skodaconnect', 'starline', 'stellantis_vehicles',
  'subaru', 'toyota', 'toyota_na', 'uconnect', 'volkswagen_we_connect_id', 'volkswagencarnet', 'volvo', 'volvo_cars', 'volvooncall', 'vw_connect', 'cupra_connect', 'mg_saic', 'saic_mg', 'bluelink']);
// What only a road vehicle reports. One of these is needed, with a second sign of any kind, before an unknown device counts as one.
const ROAD_SIGNS = [/\bodometer\b|\bmileage\b/, /\b(tire|tyre)s?\b/];
const OTHER_SIGNS = [/\bfuel\b/, /\b(ignition|engine)\b/, /\b(trunk|bonnet|tailgate|frunk|windshield)\b/, /\b(ev battery|driving range|battery range|charge port|charging cable)\b/, /\bparking brake\b|\bgear (lever|position)\b/];
/** What a device can be set to by hand: a vehicle, or part of the house. */
const VEHICLE_KINDS = ['car', 'house'];

/**
 * The devices that are vehicles, as a Set of device ids.
 * @param {Record<string, object>} states
 * @param {Array} entities  registry [{entity_id, device_id, platform}]. The answer is kept for as long as this list is the same one.
 * @param {Record<string, string>} [chosen]  device id \u2192 VEHICLE_KINDS, set by hand on this display
 */
function vehicleDevices(states, entities = [], chosen = {}) {
  if (!foundVehicles.has(entities)) foundVehicles.set(entities, findVehicles(states, entities));
  const out = new Set(foundVehicles.get(entities));
  for (const [d, kind] of Object.entries(chosen)) { if (kind === 'car') out.add(d); else if (kind === 'house') out.delete(d); }
  return out;
}
const foundVehicles = new WeakMap();   // thousands of names to read, and it's asked on every update

function findVehicles(states, entities) {
  const out = new Set(), signs = new Map();
  for (const r of entities) {
    const id = r.entity_id;
    if (!r.device_id || out.has(r.device_id)) continue;
    if (VEHICLE_PLATFORMS.has(r.platform)) { out.add(r.device_id); continue; }
    const text = `${id.split('.')[1]} ${states[id]?.attributes?.friendly_name || ''}`.toLowerCase().replace(/[_.]/g, ' ');
    let s = signs.get(r.device_id);
    const mark = k => { if (!s) signs.set(r.device_id, s = new Set()); s.add(k); };
    ROAD_SIGNS.forEach((re, i) => { if (re.test(text)) mark(`road${i}`); });
    OTHER_SIGNS.forEach((re, i) => { if (re.test(text)) mark(`other${i}`); });
    if (id.startsWith('device_tracker.')) mark('where');
  }
  for (const [d, s] of signs) if (s.size > 1 && [...s].some(k => k.startsWith('road'))) out.add(d);
  return out;
}

// \u2500\u2500 src/core/model.js
// Builds PG Dash's view of the house from Home Assistant: floors \u2192 rooms (areas) \u2192 devices.
// Pure function of HA data, so it is unit-tested without a browser or a live HA.






const UNAVAILABLE = new Set(['unavailable', 'unknown']);
const COLOR_MODES = new Set(['hs', 'xy', 'rgb', 'rgbw', 'rgbww', 'color_temp']);
const HUE_MODES = new Set(['hs', 'xy', 'rgb', 'rgbw', 'rgbww']);   // full color, not only shades of white
// fan supported_features bits.
const FAN = {speed: 1, oscillate: 2, direction: 4, preset: 8};
const SHORTCUT_DOMAINS = {script: 'Scripts', scene: 'Scenes', input_boolean: 'Toggles', button: 'Buttons', input_button: 'Buttons'};
const MEDIA_ACTIVE = new Set(['playing', 'paused']);
// When one speaker/TV appears through several integrations, show the most capable one.
// Manufacturer integrations first, then aggregators, then generic casting. Unknown platforms sit in the middle.
const MEDIA_PRIORITY = ['sonos', 'apple_tv', 'braviatv', 'samsungtv', 'webostv', 'roku', 'denonavr', 'yamaha_musiccast', 'heos', 'bluesound',
  'androidtv_remote', 'androidtv', 'plex', 'jellyfin', 'kodi', 'spotify', '*', 'music_assistant', 'mass', 'dlna_dmr', 'cast', 'androidtv_ha_bridge'];
/**
 * Whether a thermostat is actually heating or cooling right now: 'heat', 'cool' or null (idle, fan only, off or unknown).
 * The selected mode isn't enough: in Heat mode the equipment only runs when the room is below the setpoint.
 * Uses hvac_action; without it, an equipment-running attribute that names the stage (ecobee's equipment_running,
 * e.g. "heatPump,fan" or "compCool1").
 */
function hvacActivity(mode, a = {}) {
  if (UNAVAILABLE.has(mode) || mode === 'off') return null;
  const act = a.hvac_action;
  if (act === 'heating' || act === 'preheating') return 'heat';
  if (act === 'cooling') return 'cool';
  if (act) return null;
  const eq = typeof a.equipment_running === 'string' ? a.equipment_running : '';
  const heat = /heatpump|auxheat|emergency|heat_?\d|furnace/i.test(eq), cool = /compcool|cool_?\d|compressor_?cool/i.test(eq);
  return heat === cool ? null : heat ? 'heat' : 'cool';
}
const NOT_ROOM_SENSOR = /fridge|freezer|refrigerator|cooler|oven|cpu|battery|processor|chip|probe|water|pool|outdoor|outside|weather|soil|aquarium|tank|nozzle|extruder|hotend|_bed_temp|target_temp|box_temp|body_temp/i;
// Integrations that re-publish other integrations' players under new devices.
const MEDIA_AGGREGATORS = new Set(['music_assistant', 'mass', 'androidtv_ha_bridge']);
// Lights that are really a kiosk's own screen (Kiosk Satellite, Fully Kiosk, Browser Mod\u2026) must never be
// treated as room lighting \u2014 "All off" would black out the dashboard you're standing at.
const SCREEN_LIGHT = /(_screen|_display_screen|_screen_brightness)$/;
// A display's own screen as a switch. Only on a kiosk's device, so a projector screen's switch is still an ordinary one.
const SCREEN_SWITCH = /(_screen|_display|_screen_on|_screen_power|_screensaver|_kiosk_mode|_kiosk_lock)$/;
const KIOSK_PLATFORMS = new Set(['fully_kiosk', 'browser_mod', 'wallpanel', 'kiosk_satellite']);
// Switches that set something up rather than turn a thing on: never shown by themselves, but anyone can add one.
const SETUP_SWITCH = /\b(led|indicator|child ?lock|mute|do not disturb|motion detection|record(ing)?|privacy|auto\w*|schedule|notif\w*|firmware|update|debug|overlay|infrared|beep|buzzer|calibrat\w*|identify|vacation|eco mode|power.?on.?behaviou?r)\b/i;
// A switch on one of these is an option of that device (a camera's siren, a purifier's display), not a thing of its own.
const MAIN_DOMAINS = new Set(['light', 'fan', 'climate', 'media_player', 'camera', 'lock', 'cover', 'vacuum', 'humidifier', 'water_heater', 'lawn_mower', 'valve', 'alarm_control_panel', 'siren']);
/** cover supported_features bits. */
const COVER = {open: 1, close: 2, position: 4, stop: 8, tiltOpen: 16, tiltClose: 32, tiltStop: 64, tiltPosition: 128};
/** Covers that are a way into the house: they belong to Security, and opening one asks first. */
const ACCESS_COVERS = new Set(['garage', 'gate', 'door']);
/** What a contact can be set to (Settings \u2192 Security): 'none' is not part of the house, such as a cabinet. */
const CONTACT_KINDS = ['outside', 'window', 'inside', 'none'];
// Door and window contacts on things that aren't doors of the house.
const NOT_HOUSE_OPENING = /fridge|freezer|refrigerator|oven|dishwasher|washer|dryer|tank|aquarium|mailbox|cabinet|drawer|holiday|halloween|switch|lid\b|_lock_|lock current/i;
// Doors that lead outside. Anything else with a door sensor is an inside door (bedrooms, closets).
const OUTSIDE_DOOR = /\b(front|back|rear|side|mud ?room|garage|porch|patio|deck|slid\w*|french|exterior|outside|basement|cellar|gate|yard|entry ?way|foyer)\b/i;
const HOUSE_CONTACTS = new Set(['door', 'window', 'garage_door', 'opening']);
const SAFETY_CLASSES = new Set(['smoke', 'carbon_monoxide', 'gas', 'moisture']);

/** "Cellar Door Sensor Window/door is open" \u2192 "Cellar Door"; "Patio Door Contact" \u2192 "Patio Door". */
function openingName(name) {
  return String(name).replace(/window\/door is open|current status of the door|\b(sensor|contact|opening|status)\b/gi, ' ')
    .replace(/\s+/g, ' ').trim().replace(/\b(\w+)( \1\b)+/gi, '$1') || name;
}

/** 'outside' (a way into the house), 'window', 'inside' (room doors, closets) or null (not part of the house). */
function openingKind(id, name, deviceClass) {
  if (NOT_HOUSE_OPENING.test(`${id} ${name}`)) return null;
  if (deviceClass === 'window') return 'window';
  if (deviceClass === 'garage_door' || OUTSIDE_DOOR.test(name)) return 'outside';
  return 'inside';
}

/**
 * @param {object} ha
 * @param {Record<string, object>} ha.states   hass.states
 * @param {Array}  ha.areas     [{area_id, name, floor_id, icon}]
 * @param {Array}  [ha.floors]  [{floor_id, name, level}]
 * @param {Array}  [ha.devices] [{id, name, name_by_user, area_id}]
 * @param {Array}  [ha.entities] [{entity_id, device_id, area_id, name, has_entity_name, entity_category, hidden}]
 * @param {object} [opts]
 * @param {string[]} [opts.exclude]   entity ids to ignore everywhere (card config)
 * @param {string[]} [opts.hidden]    entity ids hidden from PG Dash by the household (Settings)
 * @param {Record<string,string>} [opts.names] entity id \u2192 alias
 * @param {Record<string,string>} [opts.placed] entity id \u2192 area id (or ''): added by hand on this display, so it shows there whatever Home Assistant says
 * @param {Record<string,string>} [opts.roomSensors] "area|temperature" or "area|humidity" \u2192 the sensor chosen for that room's reading
 * @param {Record<string,string>} [opts.contactKinds] door or window sensor \u2192 what it's on (CONTACT_KINDS), instead of the guess from its name
 * @param {Record<string,string[]>} [opts.hiddenSensors] room \u2192 its sensors hidden on this display: they don't count toward the room's reading
 * @param {Record<string,string>} [opts.vehicleKinds] device \u2192 'car' or 'house', set by hand (vehicles.js)
 * @param {Record<string,string>} [opts.volumeFrom] player \u2192 the player whose volume its card shows and changes
 * @param {string[]} [opts.keep] temperature sensors to read even when Home Assistant hides them (the Inside tile's)
 * @param {{temp: ('F'|'C'|null), ha: ('F'|'C'|null)}} [opts.units] the temperature unit this display shows, and Home Assistant's
 * @param {string[]} [opts.addPlayers] media players added by hand: each is shown as its own, even one that copies another or is hidden in Home Assistant
 */
function buildModel(ha, opts = {}) {
  const exclude = new Set([...(opts.exclude || []), ...(opts.hidden || [])]);
  const aliases = opts.names || {}, added = new Set(opts.addPlayers || []);
  const placed = opts.placed || {}, chosenSensors = opts.roomSensors || {}, contactKinds = opts.contactKinds || {}, units = opts.units || {};
  const keep = new Set([...Object.values(chosenSensors), ...(opts.keep || [])]);
  const devices = new Map((ha.devices || []).map(d => [d.id, d]));
  const registry = new Map((ha.entities || []).map(e => [e.entity_id, e]));
  const cars = vehicleDevices(ha.states || {}, ha.entities, opts.vehicleKinds), vehicles = {};
  const unseen = new Set(Object.entries(opts.hiddenSensors || {}).flatMap(([r, ids]) => ids.map(id => `${r}|${id}`)));
  const floors = [...(ha.floors || [])].sort((a, b) => (a.level ?? 99) - (b.level ?? 99));

  const rooms = {};
  for (const a of ha.areas || []) rooms[a.area_id] = {
    id: a.area_id, name: a.name, floor: a.floor_id || null, icon: a.icon || null,
    // The photo set in the area's settings in Home Assistant (/api/image/serve/\u2026, which needs no sign-in, or an outside link).
    picture: typeof a.picture === 'string' && a.picture ? a.picture : null,
    // Renamed areas keep their original id ("office" \u2192 "Library"); entity names often still use it.
    names: [...new Set([a.name, idToName(a.area_id), ...(a.aliases || [])])],
    lights: [], fans: [], media: [], climate: [], covers: [], switches: [], readings: [], locks: [], cameras: [], scenes: [], alarms: [], temperature: null, humidity: null, sources: {temperature: [], humidity: []}, offline: {temperature: [], humidity: []}, aside: {temperature: [], humidity: []}, picked: {},
  };

  const entities = {}, shortcuts = [], deviceButtons = [], media = [], groups = [], mediaAll = [];
  const people = [], weather = [], calendars = [], readings = {}, sensors = {};
  const climates = [], cameras = [], openings = [], safety = [], alarmPanels = [], todos = [];
  const fans = [], presetSelects = [], switches = [], contacts = [], extra = {};
  const kiosks = kioskDevices(ha.states || {}, registry), mains = mainDevices(ha.states || {}, registry);

  for (const [id, s] of Object.entries(ha.states || {})) {
    const reg = registry.get(id) || {};
    const unlisted = !!(reg.hidden || reg.entity_category), domain = id.split('.')[0], a = s.attributes || {};
    const byHand = Object.hasOwn(placed, id) && domain !== 'media_player';
    if (exclude.has(id) || (unlisted && domain !== 'media_player' && !byHand && !keep.has(id))) continue;
    const device = devices.get(reg.device_id);
    const roomId = (byHand && rooms[placed[id]] ? placed[id] : null) || reg.area_id || device?.area_id || null;
    const room = rooms[roomId] || null;
    let name = displayName({
      friendly: a.friendly_name || id, area: room?.names, override: aliases[id],
      entityName: reg.has_entity_name ? (reg.name || '') : '',
    });
    // A thermostat's name can come out empty or generic once the room is stripped ("Living Room Thermostat" in Living Room): keep the full one.
    if (domain === 'climate' && !aliases[id] && (!name || name === id || /^(thermostat|climate)$/i.test(name.trim()))) name = climateFallbackName(a.friendly_name, device, room, id);
    // Buttons and scenes that were never pressed are "unknown" \u2014 that's normal, not offline.
    const stateless = domain === 'scene' || domain === 'button' || domain === 'input_button';
    // Shortcuts appear outside their room, so they keep the room in their name ("Guest Room Reading Time").
    const fullName = aliases[id] || displayName({friendly: a.friendly_name || id, entityName: reg.has_entity_name ? (reg.name || '') : ''});
    const base = {id, domain, name, fullName, room: room ? roomId : null, state: s.state, available: stateless ? s.state !== 'unavailable' : !UNAVAILABLE.has(s.state),
      platform: reg.platform || null, device: reg.device_id || null};

    // A sensor added by hand is a line in its room's panel, as well as anything else it counts for.
    if (byHand && room && (domain === 'sensor' || domain === 'binary_sensor')) {
      extra[id] = {...base, kind: 'reading', deviceClass: a.device_class || null, ...readingText(s, units), icon: a.icon || null};
      room.readings.push(id);
    }

    // A car's thermostat, locks, windows, doors and warnings aren't the house's. Kept apart, unless someone put one in a room by hand.
    const car = cars.has(reg.device_id);
    if (car && !byHand && (['climate', 'lock', 'cover'].includes(domain) || (domain === 'binary_sensor' && (HOUSE_CONTACTS.has(a.device_class) || SAFETY_CLASSES.has(a.device_class))))) {
      vehicles[id] = {id, domain, name: fullName, device: reg.device_id};
      continue;
    }

    let item = null;
    if (domain === 'light') {
      if (SCREEN_LIGHT.test(id)) continue;
      const modes = a.supported_color_modes || [];
      item = {...base, kind: 'light', on: s.state === 'on',
        dimmable: modes.some(m => m !== 'onoff'), color: modes.some(m => COLOR_MODES.has(m)), hue: modes.some(m => HUE_MODES.has(m)),
        hs: Array.isArray(a.hs_color) ? a.hs_color.map(Number) : null, colorMode: a.color_mode || null,
        effects: Array.isArray(a.effect_list) ? a.effect_list.filter(x => typeof x === 'string' && x).slice(0, 300) : [], effect: a.effect || null,
        brightness: a.brightness != null ? Math.max(1, Math.round(a.brightness / 2.55)) : null,
        kelvin: num(a.color_temp_kelvin), kelvinRange: modes.includes('color_temp') ? [num(a.min_color_temp_kelvin) || 2000, num(a.max_color_temp_kelvin) || 6500] : null,
        rgb: Array.isArray(a.rgb_color) ? a.rgb_color : null, icon: a.icon || null};
      if (Array.isArray(a.entity_id) && a.entity_id.length) { item.members = a.entity_id.filter(m => m.startsWith('light.')); groups.push(item); }
      else room?.lights.push(id);
    } else if (domain === 'fan') {
      // Speeds: from percentage_step (25 \u2192 4 speeds); fans that can't set speed are on/off only.
      const f = a.supported_features || 0;
      const speeds = (f & FAN.speed) ? (a.percentage_step ? Math.max(1, Math.round(100 / a.percentage_step)) : 100) : 0;
      item = {...base, kind: 'fan', on: s.state === 'on', percentage: a.percentage ?? null, speeds, icon: a.icon || null,
        presets: (f & FAN.preset) && Array.isArray(a.preset_modes) ? a.preset_modes.filter(x => typeof x === 'string' && x) : [], preset: a.preset_mode || null,
        oscillating: (f & FAN.oscillate) ? !!a.oscillating : null, direction: (f & FAN.direction) ? a.direction || 'forward' : null,
        registered: registry.has(id)};
      fans.push(item);
    } else if (domain === 'climate') {
      item = {...base, kind: 'climate', mode: s.state, action: a.hvac_action || null, current: num(a.current_temperature),
        target: num(a.temperature), low: num(a.target_temp_low), high: num(a.target_temp_high), modes: a.hvac_modes || [],
        fanMode: a.fan_mode || null, fanModes: a.fan_modes || [], preset: a.preset_mode || null,
        // Every temperature here is in Home Assistant's unit (`unit`), as it expects them back. `show` is the unit this display shows.
        unit: units.ha || 'F', show: units.temp || units.ha || 'F',
        step: num(a.target_temp_step) || (units.ha === 'C' ? 0.5 : 1), min: num(a.min_temp) ?? (units.ha === 'C' ? 7 : 45), max: num(a.max_temp) ?? (units.ha === 'C' ? 35 : 95),
        humidity: num(a.current_humidity), activity: hvacActivity(s.state, a)};
      room?.climate.push(id);
      climates.push(id);
    } else if (domain === 'select' && /_preset$/.test(id) && reg.device_id) {
      // A light's saved presets (WLED and similar): offered in that light's panel.
      presetSelects.push({id, device: reg.device_id, options: (a.options || []).filter(x => typeof x === 'string' && x), state: s.state, available: !UNAVAILABLE.has(s.state) || s.state === 'unknown'});
      continue;
    } else if (domain === 'lock') {
      // An offline lock is *unknown*, never "locked".
      item = {...base, kind: 'lock', locked: s.state === 'locked' ? true : s.state === 'unlocked' ? false : null,
        jammed: s.state === 'jammed'};
      room?.locks.push(id);
    } else if (domain === 'cover') {
      item = {...base, kind: 'cover', deviceClass: a.device_class || null, position: num(a.current_position), tilt: num(a.current_tilt_position),
        features: a.supported_features ?? (COVER.open | COVER.close), access: ACCESS_COVERS.has(a.device_class), icon: a.icon || null};
      room?.covers.push(id);
      // One-way shades never report a position, so theirs is always unknown: they still take commands. A way into the house that's unknown is not.
      if (s.state === 'unknown' && !item.access) item.available = true;
    } else if (domain === 'switch') {
      const kiosk = kiosks.has(reg.device_id) || KIOSK_PLATFORMS.has(reg.platform);
      if (kiosk && SCREEN_SWITCH.test(id)) continue;
      const own = !kiosk && !mains.has(reg.device_id) && !SETUP_SWITCH.test(`${a.friendly_name || ''} ${id.split('.')[1].replace(/_/g, ' ')}`);
      item = {...base, kind: 'switch', on: s.state === 'on', deviceClass: a.device_class || null, icon: a.icon || null, own, group: 'Switches'};
      switches.push(id);
      if (room && (own || byHand)) room.switches.push(id);
    } else if (domain === 'camera') {
      if (/_screenshot$|_screen$|_map$/.test(id)) continue;
      item = {...base, kind: 'camera', picture: a.entity_picture || null, lowRes: /low_res|_low$|_low_/.test(id), aliased: !!aliases[id]};
      cameras.push(item);
    } else if (domain === 'media_player') {
      mediaAll.push({id, name: fullName, room: base.room, platform: base.platform, available: base.available, state: s.state, hidden: unlisted});   // all of them, for Settings \u2192 Media
      if (unlisted && !added.has(id)) continue;
      item = {...base, kind: 'media', title: a.media_title || null, artist: a.media_artist || appName(a.app_name),
        picture: a.entity_picture || null, position: num(a.media_position), duration: num(a.media_duration),
        positionAt: Date.parse(a.media_position_updated_at || '') || null, source: null,
        volume: num(a.volume_level), muted: !!a.is_volume_muted, features: a.supported_features || 0, app: appName(a.app_name),
        shuffle: a.shuffle === true, repeat: ['all', 'one'].includes(a.repeat) ? a.repeat : 'off',
        inputs: names(a.source_list), input: a.source || null, soundModes: names(a.sound_mode_list), soundMode: a.sound_mode || null, members: names(a.group_members), group: [],
        deviceClass: a.device_class || null, hardware: hardwareKey(device)};
      media.push(item);
    } else if (domain === 'person') {
      // A person with no tracker and no location (a service account such as service_login) is never "home" or "away".
      if (!(a.device_trackers || []).length && a.latitude == null && UNAVAILABLE.has(s.state)) continue;
      people.push({...personStatus(id, ha.states, registry, opts.now || Date.now()), name: aliases[id] || a.friendly_name || id});
      continue;
    } else if (domain === 'weather') {
      // Thermostats often expose a weather entity too; prefer real forecast providers (they support forecasts).
      weather.push({id, name: a.friendly_name || id, state: s.state, temperature: convertTemp(num(a.temperature), tempUnit(a.temperature_unit) || units.ha, units.chosen), unit: a.temperature_unit || '\u00b0',
        forecast: !!(a.supported_features & 3), hourly: !!(a.supported_features & 2), room: roomId, device: reg.device_id || null});
      continue;
    } else if (domain === 'binary_sensor' && HOUSE_CONTACTS.has(a.device_class)) {
      const guess = openingKind(id, a.friendly_name || id, a.device_class), set = CONTACT_KINDS.includes(contactKinds[id]) ? contactKinds[id] : null;
      const kind = set === 'none' ? null : set || guess;
      const label = aliases[id] || openingName(fullName);
      contacts.push({id, name: label, room: base.room, device: base.device, available: base.available, guess, set, kind});
      if (!kind) continue;
      item = {...base, kind: 'opening', where: kind, set: !!set, name: label, fullName: label, open: s.state === 'on',
        since: Date.parse(s.last_changed || '') || null};
      openings.push(item);
    } else if (domain === 'binary_sensor' && SAFETY_CLASSES.has(a.device_class)) {
      if (a.device_class === 'moisture' && /rain|weather|soil|plant/i.test(`${id} ${a.friendly_name}`)) continue;
      item = {...base, kind: 'safety', deviceClass: a.device_class, alarm: s.state === 'on'};
      safety.push(id);
    } else if (domain === 'alarm_control_panel') {
      item = {...base, kind: 'alarm', features: a.supported_features || 0, needsCode: !!(a.code_format && a.code_arm_required !== false), codeToDisarm: !!a.code_format};
      alarmPanels.push(id);
    } else if (domain === 'todo') {
      item = {...base, kind: 'todo', left: num(s.state), features: a.supported_features || 0};
      todos.push(id);
    } else if (domain === 'calendar') {
      calendars.push({id, name: a.friendly_name || id});
      continue;
    } else if (domain === 'sensor' && room && a.device_class === 'timestamp' && /next_alarm/.test(id)) {
      room.alarms.push(id);
      continue;
    } else if (domain === 'scene' && room) {
      item = {...base, kind: 'action', group: 'Scenes', on: false, icon: a.icon || null};
      room.scenes.push(id);
      shortcuts.push(id);
      entities[id] = item;
      continue;
    } else if (domain === 'sensor' && (a.device_class === 'temperature' || a.device_class === 'humidity')) {
      // Room climate: appliance and device-internal sensors (fridge, CPU, battery\u2026), implausible values and ones in no room stay out of
      // the rooms' readings, with the reason in `left`. They can still be chosen for a room, or for the Inside tile.
      const v = num(s.state), kind = a.device_class, unit = kind === 'temperature' ? tempUnit(a.unit_of_measurement) || units.ha : null;
      const plausible = kind === 'humidity' ? v >= 5 && v <= 95 : a.unit_of_measurement === '\u00b0F' || (unit === 'F' && a.unit_of_measurement !== '\u00b0C') ? v >= 45 && v <= 95 : v >= 7 && v <= 35;
      const left = car ? 'car' : unlisted ? 'hidden' : NOT_ROOM_SENSOR.test(`${id} ${a.friendly_name || ''}`) ? 'name' : v != null && !plausible ? 'range' : !room ? 'room' : null;
      const off = v == null && UNAVAILABLE.has(s.state), value = kind === 'temperature' ? convertTemp(v, unit, units.temp) : v;
      const aside = unseen.has(`${roomId}|${id}`);   // hidden here: it stays in the room's list, but not in its reading
      if (!left && aside) rooms[roomId].aside[kind].push(id);
      else if (!left && v != null) (readings[`${roomId}|${kind}`] ||= []).push([value, id]);
      else if (!left && off) room.offline[kind].push(id);   // a room sensor that isn't reporting
      // Every one by id, for its history graph (Climate and the room panel) and the lists to choose from.
      if (v != null || off) sensors[id] = {id, room: base.room, kind, name, fullName, left, unit: a.unit_of_measurement || (kind === 'humidity' ? '%' : '\u00b0'), from: unit, value, available: v != null};
      continue;
    } else if (SHORTCUT_DOMAINS[domain]) {
      // Buttons that belong to a device ("Restart", "Identify", "Ping") are maintenance, not shortcuts.
      const deviceButton = domain === 'button' && !!reg.device_id;
      item = {...base, kind: 'action', group: deviceButton ? 'Device buttons' : SHORTCUT_DOMAINS[domain], on: s.state === 'on', icon: a.icon || null};
      (deviceButton ? deviceButtons : shortcuts).push(id);
    }
    if (item) entities[id] = item;
  }

  for (const [key, vals] of Object.entries(readings)) {
    // Each reading keeps the sensors it came from, so the Climate page (and a check like Section 6's) can name them.
    const [roomId, kind] = key.split('|'), sorted = vals.sort((x, y) => x[0] - y[0]);
    rooms[roomId][kind] = sorted[Math.floor((sorted.length - 1) / 2)][0];
    rooms[roomId].sources[kind] = sorted.map(x => x[1]);
  }
  // A sensor chosen for a room is its reading, whatever the checks above made of it. The room's others stay in its history.
  for (const [key, id] of Object.entries(chosenSensors)) {
    const [roomId, kind] = key.split('|'), R = rooms[roomId], x = sensors[id];
    if (!R || x?.kind !== kind || unseen.has(`${roomId}|${id}`)) continue;   // gone from Home Assistant, or hidden here: automatic again until it's back
    R.picked[kind] = id;
    R[kind] = x.value;
    R.sources[kind] = [...(x.available ? [id] : []), ...R.sources[kind].filter(o => o !== id)];
    R.offline[kind] = [...(x.available ? [] : [id]), ...R.offline[kind].filter(o => o !== id)];
  }
  placeGroups(groups, entities, rooms);
  placeFans(fans, entities, rooms, aliases);
  for (const sel of presetSelects) {
    if (!sel.options.length) continue;
    const light = Object.values(entities).find(e => e.kind === 'light' && e.device === sel.device);
    if (light) light.presetSelect = {id: sel.id, options: sel.options, current: sel.options.includes(sel.state) ? sel.state : null};
  }
  // A room renamed on this display ("area.<id>" alias). Entity names are still cleaned with the real names.
  for (const r of Object.values(rooms)) if (aliases[`area.${r.id}`]) r.name = aliases[`area.${r.id}`];
  const cams = pickCameras(cameras, entities, devices, ha.states || {}, registry);
  for (const c of cams) if (c.room) rooms[c.room].cameras.push(c.id);
  const doors = pickOpenings(openings, entities, contacts);
  const {players, offline, playerOf} = mergeMedia(media, entities, rooms, added);
  for (const [id, from] of Object.entries(opts.volumeFrom || {})) {
    const e = entities[playerOf[id] || id], v = entities[playerOf[from] || from];
    if (e?.kind === 'media' && v?.kind === 'media' && e !== v) e.volumeFrom = v.id;
  }

  return {
    floors: floors.map(f => ({id: f.floor_id, name: f.name, rooms: Object.values(rooms).filter(r => r.floor === f.floor_id).map(r => r.id)})),
    unassignedRooms: Object.values(rooms).filter(r => !r.floor || !floors.some(f => f.floor_id === r.floor)).map(r => r.id),
    rooms, entities, players, offlinePlayers: offline, mediaAll: mediaAll.sort((a, b) => a.name.localeCompare(b.name)),
    sensors,    // temperature and humidity sensors by id; `left` says why one isn't in its room's reading
    readings: extra,   // sensors added to a room by hand, by id
    vehicles,   // what belongs to a car and is left out of the house's lists, by id
    contacts,   // every door and window sensor, with what it counts as and what its name suggested
    switches: switches.sort(byName(entities)),
    playerOf,   // any media_player copy's id \u2192 the id of the player shown for it (saved picks survive a copy going offline)
    people: people.sort((x, y) => x.name.localeCompare(y.name)),
    // The best forecast source first: one with hourly forecasts, then one that isn't a thermostat's own weather
    // (ecobee and others add a weather entity to the thermostat device: daily only, fewer readings).
    weather: weather.map(w => ({...w, thermostat: !!w.device && climates.some(c => registry.get(c)?.device_id === w.device)}))
      .sort((x, y) => (y.hourly - x.hourly) || (y.forecast - x.forecast) || (x.thermostat - y.thermostat) || (!!x.room - !!y.room)),
    calendars: calendars.sort((x, y) => x.name.localeCompare(y.name)),
    climates: climates.sort(byName(entities)),
    cameras: cams.map(c => c.id),
    openings: doors.map(o => o.id),
    safety: safety.sort(byName(entities)),
    alarmPanels,
    todos: todos.sort(byName(entities)),
    shortcuts: shortcuts.sort(byName(entities)),
    deviceButtons: deviceButtons.sort(byName(entities)),
  };
}

/**
 * Cameras worth showing on the Security page: not a wall display's own front camera (a device that also has a
 * screenshot camera is a kiosk tablet), and one stream per camera (the low-resolution channel only when it's
 * the camera's only one).
 */
function pickCameras(cameras, entities, devices, states, registry) {
  const kioskDevices = new Set(Object.keys(states).filter(id => /^camera\..*_screenshot$/.test(id)).map(id => registry.get(id)?.device_id).filter(Boolean));
  // A TV bridge's mirror of the TV's screen (camera.living_room_tv_screen) is a picture of a screen, not a camera.
  const keep = cameras.filter(c => c.aliased || !/_screen$/.test(c.id))
    .filter(c => !(c.device && kioskDevices.has(c.device)))
    .filter(c => !c.lowRes || !cameras.some(o => o !== c && o.device && o.device === c.device && !o.lowRes));
  for (const c of cameras) if (!keep.includes(c)) delete entities[c.id];
  for (const c of keep) {
    if (c.aliased) continue;
    // "Lobby Camera Medium resolution channel" \u2192 "Lobby Camera"
    c.name = c.fullName = c.fullName.replace(/\s*(medium|high|low)?\s*resolution channel|\s+(medium|high|low)$/i, '').trim() || c.fullName;
  }
  return keep.sort((a, b) => (b.available - a.available) || a.name.localeCompare(b.name));
}

/**
 * One contact per device (a sensor can publish the same door three ways); outside doors first. Ones set by hand always show,
 * and stand for their device's other copies of the same door: one set to 'none' takes those with it.
 */
function pickOpenings(openings, entities, contacts) {
  const rank = {outside: 0, window: 1, inside: 2};
  const seen = new Map(), out = [], same = o => `${o.device}|${o.name.toLowerCase()}`;
  const set = new Set(contacts.filter(c => c.set && c.device).map(same));
  for (const o of [...openings].sort((a, b) => (b.available - a.available))) {
    if (o.set) { out.push(o); continue; }
    const k = o.device || o.id;
    if (set.has(same(o)) || seen.has(k)) { delete entities[o.id]; continue; }
    seen.set(k, o); out.push(o);
  }
  return out.sort((a, b) => (rank[a.where] - rank[b.where]) || a.name.localeCompare(b.name));
}

/** Devices that are a wall display: they have a camera of their own screen, or the screen as a light. */
function kioskDevices(states, registry) {
  const out = new Set();
  for (const id of Object.keys(states)) if (/^camera\..*_screenshot$/.test(id) || (id.startsWith('light.') && SCREEN_LIGHT.test(id))) { const d = registry.get(id)?.device_id; if (d) out.add(d); }
  return out;
}
/** Wall displays by any sign: their screen, the integration behind them, or Kiosk Satellite, which comes in through ESPHome. */
function wallDisplays(states, registry, devices = []) {
  const out = kioskDevices(states, registry);
  for (const d of devices) if (/^kiosk[ _]satellite$/i.test(d.manufacturer || '')) out.add(d.id);
  for (const r of registry.values()) if (r.device_id && KIOSK_PLATFORMS.has(r.platform)) out.add(r.device_id);
  return out;
}
/** Devices that are something more than a switch. */
function mainDevices(states, registry) {
  const out = new Set();
  for (const [id, r] of registry) if (r.device_id && states[id] && !r.entity_category && !r.hidden && MAIN_DOMAINS.has(id.split('.')[0])) out.add(r.device_id);
  return out;
}
/** Is this entity a display's own screen? Those are never controls here. */
function isOwnScreen(id, states, registry) {
  if (id.startsWith('light.')) return SCREEN_LIGHT.test(id);
  const r = registry.get(id);
  return id.startsWith('switch.') && SCREEN_SWITCH.test(id) && (KIOSK_PLATFORMS.has(r?.platform) || kioskDevices(states, registry).has(r?.device_id));
}

const ON_OFF_WORDS = {motion: ['Motion', 'No motion'], occupancy: ['Occupied', 'Empty'], presence: ['Present', 'Away'], moving: ['Moving', 'Still'], vibration: ['Vibration', 'Still'], sound: ['Sound', 'Quiet'],
  door: ['Open', 'Closed'], window: ['Open', 'Closed'], garage_door: ['Open', 'Closed'], opening: ['Open', 'Closed'], lock: ['Unlocked', 'Locked'], moisture: ['Wet', 'Dry'], smoke: ['Smoke', 'Clear'], gas: ['Gas', 'Clear'], carbon_monoxide: ['CO found', 'Clear'],
  battery: ['Low', 'Normal'], battery_charging: ['Charging', 'Not charging'], connectivity: ['Connected', 'Disconnected'], plug: ['Plugged in', 'Unplugged'], power: ['Power', 'No power'], running: ['Running', 'Not running'], problem: ['Problem', 'OK'],
  safety: ['Unsafe', 'Safe'], tamper: ['Tampered', 'Clear'], light: ['Light', 'Dark'], heat: ['Hot', 'Normal'], cold: ['Cold', 'Normal'], update: ['Update available', 'Up to date']};
/** A sensor's state in words: "Motion", "71.2\u00b0F", "120 W". `lit` marks a binary sensor that's on. */
function readingText(s, units = {}) {
  const a = s.attributes || {};
  if (UNAVAILABLE.has(s.state)) return {text: s.state === 'unknown' ? 'No reading yet' : 'Offline', lit: false};
  if (String(s.entity_id || '').startsWith('binary_sensor.') || s.state === 'on' || s.state === 'off') { const on = s.state === 'on'; return {text: (ON_OFF_WORDS[a.device_class] || ['On', 'Off'])[on ? 0 : 1], lit: on}; }
  const v = num(s.state), from = a.device_class === 'temperature' ? tempUnit(a.unit_of_measurement) : null;
  if (from) { const to = units.temp || from; return {text: `${Math.round(convertTemp(v, from, to) * 10) / 10}\u00b0${to}`, lit: false}; }
  if (v != null) return {text: `${Math.round(v * 100) / 100}${a.unit_of_measurement === '%' ? '%' : a.unit_of_measurement ? ` ${a.unit_of_measurement}` : ''}`, lit: false};
  return {text: cleanState(s.state, a.device_class), lit: false};
}
const cleanState = (v, cls) => {
  if (cls === 'timestamp' && Date.parse(v)) return new Date(v).toLocaleDateString('en-US', {weekday: 'short', month: 'short', day: 'numeric'});
  return String(v).replace(/_/g, ' ').replace(/^\w/, c => c.toUpperCase()).slice(0, 80);
};

/** Normalizes a media player's name so the same device seen through several integrations groups together. */
function mediaKey(name) {
  return String(name).toLowerCase()
    .replace(/\(airplay\)|\btv bridge\b|\bbridge\b|\badb\b|\bandroid tv\b|\bcast\b/g, ' ')
    .replace(/\bnvidia\b/g, ' ').replace(/\bsheild\b/g, 'shield')
    .replace(/[^a-z0-9]+/g, ' ').replace(/\b\d+\b/g, ' ').replace(/\b(\w+)( \1\b)+/g, '$1').replace(/\s+/g, ' ').trim();
}

/**
 * Light groups (Group helper, Hue/Z-Wave groups) usually have no area. Put each one in the room all of its
 * placed members share. Members stay as their own tiles; each knows its group for later "collapse" options.
 */
function placeGroups(groups, entities, rooms) {
  for (const g of groups) {
    const memberRooms = [...new Set(g.members.map(m => entities[m]?.room).filter(Boolean))];
    if (!g.room && memberRooms.length === 1) g.room = memberRooms[0];
    const room = rooms[g.room];
    if (!room) continue;
    room.lights.push(g.id);
    for (const m of g.members) if (entities[m]?.room === g.room) entities[m].group = g.id;
    if (g.name === g.id) g.name = idToName(g.id.split('.')[1]);
  }
}

/**
 * One tile per real fan. A fan set up twice (an on/off "switch as fan" in the room, plus a full-featured copy
 * from MQTT or a template with no area) shows once: copies with no area join the room fan with the same name,
 * and the copy with the most controls (speed, presets, oscillation, direction) is the one shown.
 */
function placeFans(fans, entities, rooms, aliases) {
  const key = f => mediaKey(f.fullName || f.name);
  const score = f => (f.available ? 100 : 0) + (f.speeds ? 8 : 0) + (f.presets.length ? 4 : 0) + (f.oscillating != null ? 2 : 0) + (f.direction ? 2 : 0) + (f.registered ? 1 : 0);
  const byRoom = new Map();
  for (const f of fans) if (f.room) (byRoom.get(`${f.room}|${key(f)}`) || byRoom.set(`${f.room}|${key(f)}`, []).get(`${f.room}|${key(f)}`)).push(f);
  for (const f of fans.filter(x => !x.room)) {
    const homes = [...byRoom.keys()].filter(k => k.endsWith(`|${key(f)}`));
    if (homes.length === 1) { f.room = homes[0].split('|')[0]; f.joined = true; byRoom.get(homes[0]).push(f); }
  }
  for (const group of byRoom.values()) {
    const [best, ...rest] = group.sort((x, y) => score(y) - score(x));
    // A copy that joined from outside the room takes the room copy's short name ("Ceiling Fan"), unless renamed here.
    const local = rest.find(d => !d.joined);
    if (best.joined && local && !aliases[best.id]) best.name = local.name;
    for (const d of rest) delete entities[d.id];
    best.duplicates = rest.map(d => d.id);
    rooms[best.room].fans.push(best.id);
  }
}

/**
 * One entry per real speaker/TV. Copies are linked when they share an HA device; the same cleaned-up name in
 * the same room (a copy with no room joins a same-named player only if that name is in one room); or, for
 * re-publishing integrations like Music Assistant, the same maker and model in the same room when only one
 * such device is there. The visible copy: reachable first, then the most capable integration, then the one
 * playing; it borrows the track from a playing copy. A copy added by hand leaves its group and stands on its own. Players with no reachable copy go to `offline` (shown collapsed), not the main list.
 */
function mergeMedia(media, entities, rooms, added) {
  const parent = new Map(media.map(m => [m.id, m.id]));
  const find = x => { while (parent.get(x) !== x) { parent.set(x, parent.get(parent.get(x))); x = parent.get(x); } return x; };
  const union = (a, b) => parent.set(find(a), find(b));
  const firstBy = new Map();
  const link = (key, id) => (firstBy.has(key) ? union(id, firstBy.get(key)) : firstBy.set(key, id));
  for (const m of media) {
    if (m.device) link(`d:${m.device}`, m.id);
    if (m.room) link(`r:${m.room}|${mediaKey(m.name)}`, m.id);
  }
  const native = new Map();
  for (const m of media) if (m.room && m.hardware && !MEDIA_AGGREGATORS.has(m.platform)) {
    const k = `${m.room}|${m.hardware}`;
    (native.get(k) || native.set(k, new Set()).get(k)).add(m.device || m.id);
  }
  for (const m of media) if (m.room && m.hardware) {
    const k = `${m.room}|${m.hardware}`;
    if (native.get(k)?.size === 1) link(`h:${k}`, m.id);
  }
  for (const m of media.filter(x => !x.room)) {
    const rs = [...new Set(media.filter(x => x.room && mediaKey(x.name) === mediaKey(m.name)).map(x => x.room))];
    if (rs.length === 1) link(`r:${rs[0]}|${mediaKey(m.name)}`, m.id);
  }
  const groups = new Map();
  for (const m of media) { const r = find(m.id); (groups.get(r) || groups.set(r, []).get(r)).push(m); }

  const rank = p => { const i = MEDIA_PRIORITY.indexOf(p); return i < 0 ? MEDIA_PRIORITY.indexOf('*') : i; };
  const players = [], offline = [], playerOf = {}, alone = [...groups.values()];
  for (const group of alone) {   // it grows: copies added by hand join at the end
    group.sort((x, y) => (y.available - x.available) || (rank(x.platform) - rank(y.platform))
      || (MEDIA_ACTIVE.has(y.state) - MEDIA_ACTIVE.has(x.state)) || ((y.title ? 1 : 0) - (x.title ? 1 : 0)));
    const best = group[0], own = group.filter(d => d !== best && added.has(d.id));
    for (const d of own) { group.splice(group.indexOf(d), 1); d.copyOf = best.id; alone.push([d]); }
    const dupes = group.slice(1);
    for (const d of dupes) delete entities[d.id];
    best.duplicates = dupes.map(d => d.id);
    // Every copy, so browsing can use whichever integration offers a library (an Android TV's apps, Music Assistant's music).
    best.copies = group.map(m => ({id: m.id, platform: m.platform, features: m.features, available: m.available, members: m.members}));
    for (const m of group) playerOf[m.id] = best.id;
    best.room = best.room || group.find(m => m.room)?.room || null;
    // Show the playing copy's track even when a better integration is the one that's visible.
    const playing = group.find(m => m.available && MEDIA_ACTIVE.has(m.state) && m.title);
    if (playing && !MEDIA_ACTIVE.has(best.state)) Object.assign(best, {title: playing.title, artist: playing.artist, state: playing.state, source: playing.id,
      position: playing.position, duration: playing.duration, positionAt: playing.positionAt, picture: playing.picture || best.picture});
    best.ctl = mediaControls(best, group);
    if (!best.available) { offline.push(best.id); continue; }
    players.push(best.id);
    if (best.room) rooms[best.room].media.push(best.id);
  }
  linkGroups(entities, players, playerOf);
  return {players: players.sort(byName(entities)), offline: offline.sort(byName(entities)), playerOf};
}

/**
 * Which copy of a player each control works on. Playback goes to the copy with the track, or to another one playing the same thing
 * when only that one can do it (a TV's own integration rarely shuffles; its Cast copy does). Inputs and sound modes come from any copy that's on.
 */
function mediaControls(best, group) {
  const main = group.find(m => m.id === best.source) || best;
  const same = group.filter(m => m !== main && m.available && MEDIA_ACTIVE.has(m.state) && m.title && (!main.title || m.title === main.title));
  const one = bit => [main, ...same].find(m => m.features & bit);
  const on = [best, ...group.filter(m => m !== best)].filter(m => m.available && !['off', 'standby'].includes(m.state));
  const list = (bit, names, now) => { const m = on.find(x => (x.features & bit) && x[names].length > 1); return m ? {id: m.id, list: m[names], now: m[now]} : null; };
  const shuffle = one(MP.shuffle), repeat = one(MP.repeat);
  return {play: {id: main.id, features: main.features}, seek: one(MP.seek)?.id || null, stop: one(MP.stop)?.id || null,
    shuffle: shuffle ? {id: shuffle.id, on: shuffle.shuffle} : null, repeat: repeat ? {id: repeat.id, mode: repeat.repeat} : null,
    source: list(MP.source, 'inputs', 'input'), sound: list(MP.soundMode, 'soundModes', 'soundMode')};
}

/** "Sonos|play 5" \u2014 maker's first word + model, so "SONOS"/"Sonos" and "Google Inc."/"Google" match. */
function hardwareKey(device) {
  const maker = String(device?.manufacturer || '').toLowerCase().split(/[\s.,]+/)[0];
  const model = String(device?.model || '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
  if (!maker || !model || /^(unknown|music)$/.test(maker) || /group|dashboard/.test(model)) return null;
  return `${maker}|${model}`;
}

// Android TV reports the running app by package id; the usual ones get their real names.
const APP_NAMES = {'com.google.android.backdrop': 'Screensaver', 'com.netflix.ninja': 'Netflix', 'com.google.android.youtube.tv': 'YouTube',
  'com.google.android.youtube.tvkids': 'YouTube Kids', 'com.disney.disneyplus': 'Disney+', 'com.amazon.amazonvideo.livingroom': 'Prime Video',
  'com.hulu.livingroomplus': 'Hulu', 'com.spotify.tv.android': 'Spotify', 'com.plexapp.android': 'Plex', 'org.xbmc.kodi': 'Kodi',
  'com.wbd.stream': 'Max', 'com.apple.atve.androidtv.appletv': 'Apple TV', 'com.nvidia.tegrazone3': 'GeForce NOW', 'com.google.android.tvlauncher': 'Home screen',
  'com.google.android.apps.tv.launcherx': 'Home screen', 'com.nvidia.shield.ask': 'Home screen', 'com.android.tv.settings': 'Settings'};
/** A readable app name: known package ids by name, other package ids not at all ("On" shows instead). */
function appName(app) {
  if (!app || typeof app !== 'string') return null;
  if (APP_NAMES[app]) return APP_NAMES[app];
  return /^[a-z][\w]*(\.[\w]+){2,}$/i.test(app) ? null : app;
}

const byName = entities => (x, y) => entities[x].name.localeCompare(entities[y].name);
function idToName(id) { return String(id).replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase()).replace(/ S\b/g, "'s"); }
const names = v => (Array.isArray(v) ? v.filter(x => typeof x === 'string' && x) : []);
function num(v) { const n = Number(v); return v === null || v === '' || !Number.isFinite(n) ? null : n; }

/** A thermostat's name when stripping its room left nothing useful: its own full name, else the room, device or entity id. */
function climateFallbackName(friendly, device, room, id) {
  const clean = t => (t || '').trim();
  const generic = t => !clean(t) || /^(thermostat|climate)$/i.test(clean(t)) || clean(t) === id;
  if (!generic(friendly)) return clean(friendly);
  if (!generic(device?.name)) return clean(device.name);
  if (room?.name) return `${room.name} Thermostat`;
  const raw = id.split('.')[1].replace(/_/g, ' ').trim();
  return raw.replace(/\b\w/g, c => c.toUpperCase());
}

// \u2500\u2500 src/core/hass.js
// Reads Home Assistant's registries over the frontend's existing websocket connection.

/** Loads areas, floors, devices and entity display info. Missing APIs (older HA) degrade to empty lists. */
async function loadRegistries(connection) {
  const ask = type => connection.sendMessagePromise({type}).catch(() => null);
  const [areas, floors, devices, display] = await Promise.all([
    ask('config/area_registry/list'), ask('config/floor_registry/list'),
    ask('config/device_registry/list'), ask('config/entity_registry/list_for_display'),
  ]);
  return {
    areas: areas || [], floors: floors || [],
    devices: (devices || []).map(d => ({id: d.id, name: d.name_by_user || d.name, rawName: d.name || null, area_id: d.area_id, manufacturer: d.manufacturer || null, model: d.model || null, entry_type: d.entry_type || null})),
    entities: fromDisplayRegistry(display),
  };
}

/** `list_for_display` uses short keys; this expands them. Categories 0/1 are config/diagnostic. */
function fromDisplayRegistry(display) {
  if (!display?.entities) return [];
  const cats = display.entity_categories || {};
  return display.entities.map(e => ({
    entity_id: e.ei, device_id: e.di || null, area_id: e.ai || null, name: e.en || '',
    has_entity_name: !!e.hn, platform: e.pl || null, entity_category: e.ec != null ? (cats[e.ec] || 'other') : null, hidden: !!e.hb,
  }));
}

// \u2500\u2500 src/core/issues.js
// "Needs attention" rules for the Home page and the Good Night check.
// Safety rule: a lock that isn't answering is reported as unconfirmed, never as locked.

// An outside door or window left open this long is worth a mention.
const OPEN_TOO_LONG = 10 * 60000;

/**
 * @param {ReturnType<import('./model.js').buildModel>} model
 * @param {object} [opts]
 * @param {string[]} [opts.commonRooms] rooms whose lights count as "left on in common areas"
 * @param {boolean} [opts.evening] include the lights-left-on rule
 * @returns {Array<{key:string, severity:'bad'|'warn'|'info', title:string, detail:string, action?:string, entities:string[]}>}
 */
function findIssues(model, {commonRooms = [], evening = false, now = Date.now()} = {}) {
  const out = [];
  // A garage door often has both an opener (cover) and a contact sensor. When they share a name, the opener's
  // row (which can close it) stands for both.
  const garageNames = new Set(Object.values(model.entities)
    .filter(e => e.kind === 'cover' && e.deviceClass === 'garage' && e.available && (e.state === 'open' || e.state === 'opening'))
    .map(e => e.fullName.toLowerCase()));
  for (const e of Object.values(model.entities)) {
    if (e.kind === 'lock') {
      if (!e.available) out.push({key: `offline:${e.id}`, severity: 'bad', title: `${e.name} offline`, detail: "Can't confirm it's locked", entities: [e.id]});
      else if (e.jammed) out.push({key: `jammed:${e.id}`, severity: 'bad', title: `${e.name} jammed`, detail: 'Check the door', entities: [e.id]});
      else if (e.locked === false) out.push({key: `unlocked:${e.id}`, severity: 'warn', title: `${e.name} unlocked`, detail: 'Tap to lock', action: 'lock', entities: [e.id]});
    } else if (e.kind === 'safety' && e.alarm) {
      const what = {smoke: 'Smoke', carbon_monoxide: 'Carbon monoxide', gas: 'Gas', moisture: 'Water leak'}[e.deviceClass] || 'Alarm';
      out.push({key: `safety:${e.id}`, severity: 'bad', title: `${what} detected`, detail: e.fullName, entities: [e.id]});
    } else if (e.kind === 'opening' && e.where !== 'inside' && e.available && e.open && e.since && now - e.since > OPEN_TOO_LONG && !garageNames.has(e.name.toLowerCase())) {
      out.push({key: `open:${e.id}`, severity: 'warn', title: `${e.name} open`, detail: `Open for ${Math.floor((now - e.since) / 6e4)} min`, entities: [e.id]});
    } else if (e.kind === 'cover' && e.deviceClass === 'garage' && e.available && (e.state === 'open' || e.state === 'opening')) {
      out.push({key: `garage:${e.id}`, severity: 'warn', title: `${e.fullName} open`, detail: 'Tap to close', action: 'close', entities: [e.id]});
    }
  }
  if (evening && commonRooms.length) {
    const on = commonRooms.flatMap(r => model.rooms[r]?.lights || []).filter(id => model.entities[id]?.on);
    if (on.length) {
      const names = [...new Set(on.map(id => model.rooms[model.entities[id].room].name))];
      out.push({key: 'common-lights', severity: 'info', title: `${on.length} light${on.length > 1 ? 's' : ''} on`,
        detail: names.slice(0, 2).join(', ') + (names.length > 2 ? ` +${names.length - 2}` : ''), action: 'turn_off', entities: on});
    }
  }
  const rank = {bad: 0, warn: 1, info: 2};
  return out.sort((a, b) => rank[a.severity] - rank[b.severity]);
}

// \u2500\u2500 src/core/health.js
// House status for the Alerts page: devices with a low battery and devices that have gone offline.
// One issue per device and type ("battery" or "offline"), keyed `${type}|${deviceId}`, so a display can ignore
// a sensor's low battery and still hear when that sensor goes offline.
//
// (A fridge or freezer reading is shown in the display's own unit; its limits are checked in the sensor's.)
// What counts, and what doesn't (checked against the live house, 2026-12-11):
// - Offline: every main entity of the device is `unavailable` (Zigbee, Z-Wave, ESPHome, Hue, WLED, MQTT, Wi-Fi plugs\u2026),
//   a Z-Wave node reported dead, or the device's own connectivity sensor is off. `unknown` is not offline.
// - A short grace period covers Home Assistant restarts, integration reloads and Wi-Fi blips. Battery devices outside
//   Zigbee and Z-Wave (which apply their own sleep-aware timeouts) get a long one, since they may sleep between reports.
//   A Z-Wave node that's "asleep" is normal and never counts.
// - Left out: phones and watches (the people strip covers them), TVs, speakers and cast groups (they drop off when
//   switched off; the Media page lists them), cars (they sleep, and their batteries aren't ones to replace), Bluetooth beacons, 3D printers, and the Android TV bridge's made-up batteries.
// - Low battery: a battery level at or below 20%, or a "replace battery" sensor that's on, unless it's charging.

const HEALTH_TYPES = {offline: 'Offline', battery: 'Low battery', temp: 'Too warm', update: 'Update available', repair: 'Repair', backup: 'Backup'};
// Within a room: what's broken first, then what's worth doing.
const TYPE_RANK = {offline: 0, battery: 1, temp: 2, update: 3, repair: 4, backup: 5};
/** Issues that belong to Home Assistant itself rather than a room: shown under a "Home Assistant" heading. */
const SYSTEM_ROOM = 'Home Assistant';
// Fridge and freezer air: too warm for this long (a door left open briefly is normal).
const TEMP_LIMITS = {freezer: {f: 10, c: -12}, fridge: {f: 41, c: 5}};
const TEMP_GRACE = 20 * 60000;
// Automatic backups: a missed run is worth a mention after a few days; a failed one at once.
const BACKUP_STALE_DAYS = 3;
const LOW_BATTERY = 20;
const OFFLINE_GRACE = 10 * 60000;          // restarts, reloads, a dropped connection
const SLEEPY_GRACE = 6 * 3600000;          // battery devices that sleep between reports
const SELF_TIMEOUT = new Set(['zha', 'zwave_js']);   // these mark a sleeping device unavailable only after their own timeout
const SKIP_PLATFORMS = new Set(['mobile_app', 'ibeacon', 'private_ble_device', 'bluetooth_le_tracker', 'bluetooth_tracker',
  'cast', 'music_assistant', 'mass', 'androidtv', 'androidtv_remote', 'androidtv_ha_bridge', 'dlna_dmr', 'dlna_dms', 'upnp',
  'webostv', 'samsungtv', 'braviatv', 'roku', 'apple_tv', 'plex', 'jellyfin', 'kodi', 'spotify', 'sonos', 'heos', 'denonavr',
  'yamaha_musiccast', 'bluesound', 'linkplay', 'vizio', 'elegoo_printer', 'octoprint', 'bambu_lab', 'prusalink', 'moonraker']);
// Devices that are only a player (a TV or speaker under any integration).
const MEDIA_DOMAINS = new Set(['media_player', 'remote', 'button', 'camera']);
const OFFLINE_STATES = new Set(['unavailable']);



/** The key a display ignores: one device, one kind of problem. */
const issueKey = (type, device) => `${type}|${device}`;
const ISSUE_KEY = /^(battery|offline|temp|update|repair|backup)\|[\w.:-]{1,160}$/;
/** A Home Assistant repair's key: `repair|<domain>.<issue id>`, kept to the characters a key allows. */
const repairKey = r => issueKey('repair', `${r.domain}.${r.issue_id}`.replace(/[^\w.:-]/g, '_').slice(0, 160));

const levelOf = v => (v === '' || v == null || Number.isNaN(+v) ? null : +v);
const changedAt = s => Date.parse(s?.last_changed || '') || 0;

/**
 * @param {object} ha
 * @param {Record<string, object>} ha.states
 * @param {Array} ha.entities  registry [{entity_id, device_id, platform, entity_category}]
 * @param {Array} ha.devices   [{id, name, area_id, entry_type}]
 * @param {Array} [ha.areas]
 * @param {object} [opts]
 * @param {string[]} [opts.exclude]  entity ids PG Dash ignores everywhere
 * @param {Record<string,string>} [opts.vehicleKinds]  devices set by hand to be a car or part of the house
 * @param {number} [opts.now]
 * @param {Array} [opts.repairs]  active repairs [{domain, issue_id, severity, title}] (admin only; see index.js)
 * @param {Map} [opts.seen]  remembers when a fridge or freezer was first seen too warm (kept by the caller)
 * @param {'F'|'C'|null} [opts.temp]  the temperature unit this display shows; null for the sensor's own
 * @param {boolean} [opts.admin]  backups and repairs open Home Assistant's own pages (admins only)
 * @returns {Array<{key:string, type:string, device:string|null, name:string, room:string|null, system?:boolean,
 *   detail:string, reading:string|null, severity:'bad'|'warn', entity:string|null, page?:string, since:number|null}>}
 */
function findHealth(ha, {exclude = [], vehicleKinds = {}, now = Date.now(), repairs = [], seen = new Map(), admin = true, temp = null} = {}) {
  const states = ha.states || {}, skip = new Set(exclude);
  const areas = new Map((ha.areas || []).map(a => [a.area_id, a.name]));
  const byDevice = new Map();
  for (const r of ha.entities || []) {
    const s = r.device_id && states[r.entity_id];
    if (!s || skip.has(r.entity_id)) continue;
    let list = byDevice.get(r.device_id);
    if (!list) byDevice.set(r.device_id, list = []);
    list.push([r, s]);
  }
  const cars = vehicleDevices(states, ha.entities, vehicleKinds);
  const out = [], offlineDevices = new Set();
  for (const d of ha.devices || []) {
    const list = byDevice.get(d.id);
    if (!list || d.entry_type === 'service' || cars.has(d.id)) continue;
    if (list.every(([r]) => SKIP_PLATFORMS.has(r.platform))) continue;
    const main = list.filter(([r]) => !r.entity_category), use = main.length ? main : list;
    const domains = new Set(use.map(([r]) => r.entity_id.split('.')[0]));
    if (domains.has('media_player') && [...domains].every(x => MEDIA_DOMAINS.has(x))) continue;
    const name = d.name || 'Device', room = areas.get(d.area_id) || null;
    const platform = mostCommon(list.map(([r]) => r.platform));
    const cls = s => s.attributes?.device_class;
    const batteries = list.filter(([r, s]) => cls(s) === 'battery' && !SKIP_PLATFORMS.has(r.platform));
    const base = {device: d.id, name, room, platform};

    // \u2500\u2500 offline \u2500\u2500
    const dead = list.find(([r, s]) => r.platform === 'zwave_js' && /_node_status$/.test(r.entity_id) && s.state === 'dead');
    const conn = list.find(([r, s]) => r.entity_id.startsWith('binary_sensor.') && cls(s) === 'connectivity' && s.state === 'off');
    const grace = batteries.length && !SELF_TIMEOUT.has(platform) ? SLEEPY_GRACE : OFFLINE_GRACE;
    const allOff = use.every(([, s]) => OFFLINE_STATES.has(s.state));
    const offSince = allOff ? Math.max(...use.map(([, s]) => changedAt(s))) : null;
    let offline = null;
    const face = pickFace(use);
    if (dead && now - changedAt(dead[1]) > OFFLINE_GRACE) offline = {since: changedAt(dead[1]), detail: 'Z-Wave reports it as dead', entity: face};
    else if (allOff && now - offSince > grace) offline = {since: offSince, detail: 'Not responding', entity: face};
    else if (conn && now - changedAt(conn[1]) > grace) offline = {since: changedAt(conn[1]), detail: 'Lost its connection', entity: conn[0].entity_id};
    if (offline) {
      out.push({...base, key: issueKey('offline', d.id), type: 'offline', severity: 'bad', reading: null, ...offline});
      offlineDevices.add(d.id);
      continue;   // a battery reading from a device that isn't reporting is stale
    }

    // \u2500\u2500 low battery \u2500\u2500
    if (!batteries.length) continue;
    const charging = list.some(([, s]) => (cls(s) === 'battery_charging' && s.state === 'on') || (cls(s) === 'enum' && /battery_state$/.test(s.entity_id) && /^(charging|full)$/i.test(s.state)));
    if (charging) continue;
    const levels = batteries.filter(([r, s]) => r.entity_id.startsWith('sensor.') && s.attributes?.unit_of_measurement === '%' && levelOf(s.state) != null);
    const level = levels.length ? levels.reduce((a, b) => (levelOf(b[1].state) < levelOf(a[1].state) ? b : a)) : null;
    const pct = level ? Math.round(levelOf(level[1].state)) : null;
    const flag = batteries.find(([r, s]) => r.entity_id.startsWith('binary_sensor.') && s.state === 'on');
    const word = batteries.find(([r, s]) => r.entity_id.startsWith('sensor.') && /^(low|critical|empty)$/i.test(s.state));
    if ((pct != null && pct <= LOW_BATTERY) || flag || word) {
      const reading = pct != null ? `${pct}%` : word ? word[1].state.toLowerCase() : null;
      const detail = flag && !(pct != null && pct <= LOW_BATTERY) ? 'Replace the battery soon' : pct != null && pct <= 5 ? 'Battery almost empty' : 'Battery low';
      const src = level && pct <= LOW_BATTERY ? level : flag || word || level;
      out.push({...base, key: issueKey('battery', d.id), type: 'battery', severity: pct != null && pct <= 5 ? 'bad' : 'warn', reading, detail,
        entity: src[0].entity_id, since: changedAt(src[1]) || null});
    }
  }
  out.push(...findSystem(ha, {skip, now, repairs, seen, admin, offlineDevices, areas, temp}));
  // By type, then room (devices with no room last), then name. The Alerts page regroups by room.
  const roomOrder = (x, y) => (x.room ? 0 : 1) - (y.room ? 0 : 1) || (x.room || '').localeCompare(y.room || '');
  return out.sort((a, b) => TYPE_RANK[a.type] - TYPE_RANK[b.type] || roomOrder(a, b) || a.name.localeCompare(b.name));
}

/**
 * Updates, fridge and freezer temperatures, automatic backups and Home Assistant repairs. Nothing here acts on its
 * own: an update opens Home Assistant's update dialog (Install or Skip there), a backup or repair opens its HA page.
 */
function findSystem(ha, {skip, now, repairs, seen, admin, offlineDevices, areas, temp}) {
  const states = ha.states || {}, out = [];
  const devices = new Map((ha.devices || []).map(d => [d.id, d]));
  const placeOf = r => {
    const d = devices.get(r.device_id), room = areas.get(r.area_id || d?.area_id) || null;
    return {device: r.device_id || null, room, system: !room};
  };
  const backup = {};
  for (const r of ha.entities || []) {
    const s = states[r.entity_id];
    if (!s || skip.has(r.entity_id)) continue;
    const id = r.entity_id, a = s.attributes || {};
    if (id.startsWith('update.')) {
      // On means a newer version; a skipped version turns it off. An offline device's update can wait.
      if (s.state !== 'on' || offlineDevices.has(r.device_id)) continue;
      const d = devices.get(r.device_id), title = a.title || '';
      const name = d?.name || a.friendly_name || id;
      const versions = a.installed_version && a.latest_version ? `${a.installed_version} \u2192 ${a.latest_version}` : a.latest_version || '';
      out.push({...placeOf(r), key: issueKey('update', id), type: 'update', name, severity: 'warn', entity: id, since: null, reading: null,
        detail: a.in_progress ? 'Installing\u2026' : [title && title !== name ? title : '', versions].filter(Boolean).join(' ') || 'A new version is ready'});
    } else if (id.startsWith('sensor.') && a.device_class === 'temperature') {
      const text = `${id} ${a.friendly_name || ''}`;
      const kind = /freez/i.test(text) ? 'freezer' : /fridge|refrigerat/i.test(text) ? 'fridge' : null;
      if (!kind || /target|setpoint|set_point/i.test(text)) continue;
      const v = levelOf(s.state), f = /F/.test(a.unit_of_measurement || '');
      const limit = TEMP_LIMITS[kind][f ? 'f' : 'c'];
      if (v == null || v <= limit) { seen.delete(id); continue; }
      if (!seen.has(id)) seen.set(id, now);
      if (now - seen.get(id) < TEMP_GRACE) continue;
      const show = t => `${Math.round(convertTemp(t, f ? 'F' : 'C', temp || (f ? 'F' : 'C')))}\u00b0${temp || (f ? 'F' : 'C')}`;
      out.push({...placeOf(r), key: issueKey('temp', id), type: 'temp', name: a.friendly_name || id, severity: 'bad', entity: id, since: seen.get(id),
        reading: show(v), detail: `${kind === 'freezer' ? 'Freezer' : 'Fridge'} above ${show(limit)}`});
    } else if (r.platform === 'backup' && id.startsWith('sensor.')) {
      if (/last_successful_automatic_backup$/.test(id)) backup.ok = [id, Date.parse(s.state)];
      else if (/last_attempted_automatic_backup$/.test(id)) backup.tried = [id, Date.parse(s.state)];
      else if (/next_scheduled_automatic_backup$/.test(id)) backup.next = Date.parse(s.state);
      else if (/backup_manager_state$/.test(id)) backup.state = s.state;
    }
  }
  // Automatic backups: only when they're set up (a next run is scheduled, or one has run before).
  if (backup.ok || backup.tried) {
    const ok = backup.ok?.[1] || 0, tried = backup.tried?.[1] || 0, busy = backup.state && backup.state !== 'idle';
    const base = {key: issueKey('backup', 'automatic'), type: 'backup', name: 'Automatic backups', device: null, room: null, system: true,
      entity: (backup.ok || backup.tried)[0], page: admin ? '/config/backup/overview' : null, reading: null};
    const days = ok ? Math.floor((now - ok) / 864e5) : null;
    if (!busy && tried > ok + 10 * 60000) out.push({...base, severity: 'bad', since: tried, detail: `The last automatic backup failed${ok ? ` \u00b7 last good one ${days === 0 ? 'today' : `${days} day${days === 1 ? '' : 's'} ago`}` : ''}`});
    else if (!busy && ok && days >= BACKUP_STALE_DAYS) out.push({...base, severity: 'warn', since: ok, detail: `No backup for ${days} days`});
  }
  // Repairs Home Assistant suggests (Settings \u2192 Repairs). Ignored or dismissed ones are already left out.
  for (const r of repairs) {
    out.push({key: repairKey(r), type: 'repair', name: r.title || humanize(r.issue_id), device: null, room: null, system: true, entity: null,
      page: r.page ? (admin ? r.page : null) : '/config/repairs', reading: null, since: Date.parse(r.created || '') || null,
      severity: r.severity === 'error' || r.severity === 'critical' ? 'bad' : 'warn', detail: r.detail || `Suggested by ${humanize(r.domain)}`});
  }
  return out;
}

const humanize = s => String(s || '').replace(/[_-]+/g, ' ').replace(/\b\w/g, c => c.toUpperCase()).trim();

// The entity whose details best stand for the device (opened by a tap on the issue).
const FACE = ['lock', 'light', 'switch', 'fan', 'cover', 'climate', 'binary_sensor', 'sensor'];
function pickFace(list) {
  const rank = ([r]) => { const i = FACE.indexOf(r.entity_id.split('.')[0]); return i < 0 ? 99 : i; };
  return list.reduce((a, b) => (rank(b) < rank(a) ? b : a))[0].entity_id;
}

function mostCommon(xs) {
  const n = new Map();
  for (const x of xs) n.set(x, (n.get(x) || 0) + 1);
  let best = null, top = 0;
  for (const [x, c] of n) if (c > top) { best = x; top = c; }
  return best;
}

/** Active issues split by whether this display ignores them. */
function splitIgnored(issues, ignored = []) {
  const set = new Set(ignored);
  return {active: issues.filter(i => !set.has(i.key)), ignored: issues.filter(i => set.has(i.key))};
}

/** A name and type for an ignored key, whether or not it's happening now (the device may even be gone). */
function describeKey(key, devices = [], states = {}) {
  const [type, id] = key.split('|');
  const label = HEALTH_TYPES[type] || type;
  if (type === 'update' || type === 'temp') {
    const s = states[id];
    return {type, label, name: s?.attributes?.friendly_name || id, device: null};
  }
  if (type === 'backup') return {type, label, name: 'Automatic backups', device: null};
  if (type === 'repair') return {type, label, name: humanize(id.split('.').slice(1).join('.')) || 'A Home Assistant repair', device: null};
  const d = devices.find(x => x.id === id);
  return {type, label, name: d?.name || 'A removed device', device: id};
}

// \u2500\u2500 src/core/voice.js
// The voice assistant on the display showing PG Dash. Kiosk Satellite joins Home Assistant as an ESPHome device,
// and its built-in Voice Satellite has a "VS Mute" switch (on = muted). Unmuting the switch makes Kiosk Satellite
// start its wake-word engine; muting releases it. The switch is the real setting, and every change to it
// (here, in HA, by an automation, or on the tablet) arrives as a state update, so the button keeps in step.

const lower = s => String(s || '').trim().toLowerCase();
const slug = s => lower(s).replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '');

/**
 * Finds this display's mute switch. It needs Kiosk Satellite's own device name (`getDeviceInfo().name`). The
 * switch is the one on the HA device of that name (HA's own or a rename), whose entity is "VS Mute" or ends in
 * `_vs_mute`. Without registries it looks for the friendly name "<device> VS Mute", then the default entity id.
 */
function findMuteSwitch({kioskName, devices = [], entities = [], states = {}}) {
  if (!kioskName) return null;
  const want = lower(kioskName);
  const isMute = e => e.entity_id.startsWith('switch.') && (lower(e.name) === 'vs mute' || e.entity_id.endsWith('_vs_mute'));
  const devIds = new Set(devices.filter(d => lower(d.name) === want || lower(d.rawName) === want).map(d => d.id));
  const byDevice = entities.find(e => devIds.has(e.device_id) && isMute(e));
  if (byDevice) return byDevice.entity_id;
  const byName = Object.keys(states).find(id => id.startsWith('switch.') && lower(states[id].attributes?.friendly_name) === `${want} vs mute`);
  if (byName) return byName;
  const byId = `switch.${slug(kioskName)}_vs_mute`;
  return states[byId] ? byId : null;
}

/**
 * The microphone button's state: `muted`, `live` (unmuted), `unavailable` (a Kiosk Satellite display PG Dash
 * can't control yet), or `none` (not supported here: no button), plus the switch and, when
 * unavailable, a short reason and what's needed to make it work. `pending` is a tap not yet confirmed by HA.
 */
function micState({kiosk, kioskName, kioskChecked, devices, entities, states, pending}) {
  const off = (why, fix) => ({status: 'unavailable', entity: null, why, fix});
  // Displays without Kiosk Satellite (a browser, the Companion app) can't have it: the button isn't shown there.
  if (!kiosk) return {status: 'none', entity: null, why: '', fix: ''};
  if (!kioskName) return kioskChecked
    ? off("Kiosk Satellite didn't say which device this is.", 'Update Kiosk Satellite to a version that reports its device name, then reload this page.')
    : {status: 'none', entity: null, why: '', fix: ''};   // still asking the app; nothing shows yet
  const entity = findMuteSwitch({kioskName, devices, entities, states});
  if (!entity) return off(`Home Assistant has no voice mute switch for \u201c${kioskName}\u201d.`,
    `Add this display to Home Assistant (Settings \u2192 Devices & services \u2192 ESPHome; Kiosk Satellite joins as an ESPHome device) and turn on its voice assistant in Kiosk Satellite. Its \u201cVS Mute\u201d switch must be enabled, and the device's name in Home Assistant should match \u201c${kioskName}\u201d.`);
  const st = states[entity]?.state;
  if (st !== 'on' && st !== 'off') return {...off(`${kioskName} isn't connected to Home Assistant right now.`,
    'Check that Kiosk Satellite is running and on the network. The button comes back when Home Assistant can reach it again.'), entity};
  // A tap shows its result at once; HA's own state wins once it moves or after a few seconds.
  const muted = pending && pending.until > Date.now() && pending.stamp === states[entity].last_updated ? pending.muted : st === 'on';
  return {status: muted ? 'muted' : 'live', entity, why: '', fix: ''};
}

/** The service call that mutes (switch on) or unmutes (switch off) the voice assistant. */
function muteMicCalls(entity, muted) {
  return [{domain: 'switch', service: muted ? 'turn_on' : 'turn_off', data: {entity_id: entity}}];
}

/** The button's accessible label: what a tap will do. */
function micLabel(s) {
  return s.status === 'live' ? 'Mute microphone' : s.status === 'muted' ? 'Unmute microphone' : 'Microphone unavailable';
}

// \u2500\u2500 src/core/motion.js
// Motion for this display. Two settings: Animations (on/off) and Background motion (auto/on/off).
//   'on'     the wallpaper drifts; short transitions (page changes, panels, toasts) and live icons (fan spin) run
//   'lite'   Auto found this display too slow: the wallpaper holds still, panels get a plain dim, transitions stay
//   'still'  Background motion is off: the wallpaper holds still, everything else moves
//   'off'    the device asks for reduced motion: nothing moves
//   'static' Animations off (low-power mode): nothing moves and nothing is blurred

const SLOW_FPS = 30;   // below this, with the wallpaper drifting, Auto stops the drift

/** What this display does: {mode, why}. `reduced` is prefers-reduced-motion; `slow` is the frame check's verdict. */
function motionState(pref, {animations = true, reduced = false, slow = false} = {}) {
  if (!animations) return {mode: 'static', why: 'Off \u00b7 everything holds still, for older or slower displays'};
  if (reduced) return {mode: 'off', why: 'Still \u00b7 the device asks for reduced motion'};
  if (pref === 'off') return {mode: 'still', why: 'The background holds still'};
  if (pref === 'on') return {mode: 'on', why: 'The background moves slowly'};
  if (slow) return {mode: 'lite', why: 'Background held still \u00b7 this display was slow to animate'};
  return {mode: 'on', why: 'The background moves slowly \u00b7 stops by itself on slow displays'};
}

/** Frames per second over `ms`, or null if the page was hidden meanwhile (no frames are drawn then). */
function sampleFps(ms = 2000, raf = requestAnimationFrame, now = () => performance.now(), hidden = () => document.hidden) {
  return new Promise(resolve => {
    let n = 0, t0 = null;
    const tick = t => {
      if (hidden()) return resolve(null);
      if (t0 === null) t0 = now();
      else n++;
      const dt = now() - t0;
      if (dt < ms) raf(tick);
      else resolve(n * 1000 / dt);
    };
    raf(tick);
  });
}

/** Two samples a few seconds apart; the better one counts, so one busy moment (an update, a reload) doesn't decide it. */
async function isSlow(sample = sampleFps, wait = ms => new Promise(r => setTimeout(r, ms))) {
  const a = await sample();
  await wait(4000);
  const b = await sample();
  const best = Math.max(a ?? -1, b ?? -1);
  return best < 0 ? null : best < SLOW_FPS;   // null: never visible, so no verdict
}

// \u2500\u2500 src/core/layout.js
// Picks a layout from the card's own size (not the browser's), so it works in kiosk WebViews,
// Echo Shows and rotated tablets.

// Dashboard scaling (Settings \u2192 Layout \u2192 Size) is switched off until its control is redesigned: every display
// renders at 100%. A display's saved `zoom` stays in its profile, unused. `true` brings back the slider and the saved scale.
const SCALING = false;

const LAYOUTS = ['wide', 'compact', 'mini', 'portrait', 'phone'];

/**
 * @param {number} w CSS px width of the card  @param {number} h CSS px height
 * @param {string|null} [deviceType] from the device profile: a phone held upright keeps the phone layout on a wider screen
 * (large phones, folding phones, small display-size settings), up to 720 px
 */
function autoLayout(w, h, deviceType = null) {
  if (!(w > 0 && h > 0)) return 'wide';
  if (w < h) return w < (deviceType === 'phone' ? 720 : 560) ? 'phone' : 'portrait';
  if (h < 560) return 'mini';           // Echo Show 5 / Show 8 at 1.5\u00d7 density
  if (h < 700 || w < 1100) return 'compact';
  return 'wide';                         // 1280\u00d7800 tablets and larger
}

/**
 * Resolves the layout for a display profile. `zoom` is a percentage (100 = no scaling), ignored while scaling is off. `scale` is the
 * automatic enlargement for high-resolution computers (uiScale in device.js) and always applies.
 */
function resolveLayout({width, height, layout = 'auto', zoom = 100, scaling = SCALING, deviceType = null, scale = 1}) {
  const z = (scaling ? clampZoom(zoom) / 100 : 1) * scale;
  const w = width / z, h = height / z;
  const name = LAYOUTS.includes(layout) ? layout : autoLayout(w, h, deviceType);
  return {name, width: Math.round(w), height: Math.round(h), zoom: z, tiny: name === 'mini' && h < 400};
}

function clampZoom(zoom) {
  const n = Number(zoom);
  return Number.isFinite(n) ? Math.min(140, Math.max(70, Math.round(n))) : 100;
}

// \u2500\u2500 src/core/arrange.js
// Per-display arrangement of each section on the dashboard: the order items appear in and which are hidden.
// A section is one list or grid: a room's devices ("room:kitchen"), the Rooms page floors ("rooms:upstairs"),
// the Media player list ("players"), Security's lists ("doors-out", "cameras"\u2026). Hiding an item in one section
// leaves it everywhere else (a light hidden from its room can still be a shortcut). Home Assistant is never changed.

const SECTION_ID = /^[a-z]+(-[a-z]+)*(:[\w-]+)?$/;   // "doors-out", "room:kitchen"
const ITEM_ID = /^[a-z_]+\.[\w]+$/;     // entity ids, plus "area.<id>" for rooms

const HOME_CARDS = 'home-cards';        // Home's own cards, as "card.<id>" (homelayout.js)

/** `ids` in this display's order for the section, without the hidden ones. New items go after ordered ones. */
function arranged(p, section, ids) {
  const hidden = new Set((p.hidden || {})[section] || []);
  const order = (p.order || {})[section] || [];
  const at = new Map(order.map((id, i) => [id, i]));
  return ids.filter(id => !hidden.has(id))
    .map((id, i) => [id, at.has(id) ? at.get(id) : order.length + i])
    .sort((a, b) => a[1] - b[1]).map(x => x[0]);
}

function hiddenIn(p, section) {
  const list = ((p.hidden || {})[section] || []).slice();
  if (section === HOME_CARDS && p.statusCard === false) list.push('card.status');   // has a setting of its own
  return list;
}
function isHidden(p, section, id) { return hiddenIn(p, section).includes(id); }

/** Profile patch that hides or shows `id` in `section`. */
function hidePatch(p, section, id, hide) {
  if (section === HOME_CARDS && id === 'card.status') return {statusCard: !hide};
  const list = ((p.hidden || {})[section] || []).filter(x => x !== id);
  if (hide) list.push(id);
  const hidden = {...(p.hidden || {})};
  if (list.length) hidden[section] = list; else delete hidden[section];
  return {hidden};
}

/** Profile patch that saves a new order for the section. */
function orderPatch(p, section, ids) {
  return {order: {...(p.order || {}), [section]: ids.slice(0, 300)}};
}

/** Cleans the hidden/order maps read from storage. */
function cleanSections(v) {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return {};
  const out = {};
  for (const [k, ids] of Object.entries(v).slice(0, 80)) {
    if (!SECTION_ID.test(k) || !Array.isArray(ids)) continue;
    const list = [...new Set(ids.filter(x => typeof x === 'string' && ITEM_ID.test(x)))].slice(0, 300);
    if (list.length) out[k] = list;
  }
  return out;
}

/**
 * Change device on a camera (Security): `to` takes the spot `from` has, in this display's order. If `to` is already in
 * another spot, the two swap places and nothing is hidden. Otherwise `from` is hidden (it comes back from Hidden Items)
 * and `to` takes its live view or snapshot setting. `cameras` is every camera. Every other spot stays as it was.
 */
function cameraSwapPatch(p, cameras, from, to) {
  if (from === to || !cameras.includes(from) || !cameras.includes(to)) return {};
  const shown = arranged(p, 'cameras', cameras), at = shown.indexOf(from), there = shown.indexOf(to);
  if (at < 0) return {};
  if (there >= 0) { shown[at] = to; shown[there] = from; return orderPatch(p, 'cameras', shown); }
  shown[at] = to;
  const live = (p.liveCameras || []).filter(id => id !== to), hide = hidePatch({hidden: hidePatch(p, 'cameras', to, false).hidden}, 'cameras', from, true);
  return {...orderPatch(p, 'cameras', shown), ...hide, liveCameras: (p.liveCameras || []).includes(from) ? [...live, to] : live};
}

// \u2500\u2500 src/core/homelayout.js
// Where Home's cards sit on a display. Each kind of layout keeps its own arrangement, so a display that turns doesn't lose one:
// three columns on a wide screen, one list from top to bottom in portrait and on a phone. Short landscape screens (compact, mini)
// have room for one fixed arrangement only.
const HOME_DEFAULTS = {
  wide: [['clock', 'glance', 'agenda', 'people'], ['room'], ['status', 'sc']],
  portrait: ['clock', 'glance', 'status', 'room', 'sc', 'agenda', 'people'],
  phone: ['glance', 'status', 'sc', 'agenda', 'people'],
};
/** The kind of arrangement a layout uses, or null when its Home is fixed. */
const homeKind = name => (HOME_DEFAULTS[name] ? name : null);

/** Cleans a saved arrangement: every card exactly once. One that's missing goes back to where it started (its column, or the end of the list). */
function cleanArrangement(kind, v) {
  const base = HOME_DEFAULTS[kind], all = base.flat(), seen = new Set();
  // People used to be part of Up next, and the weather part of the clock: an arrangement saved before each had its own card keeps it right below.
  const after = (list, id, card) => list.flatMap(x => (Array.isArray(x) ? [after(x, id, card)] : x === id ? [id, card] : [x]));
  for (const [id, card] of [['agenda', 'people'], ['clock', 'glance']]) if (Array.isArray(v) && all.includes(card) && !v.flat().includes(card)) v = after(v, id, card);
  const take = list => (Array.isArray(list) ? list : []).filter(x => all.includes(x) && !seen.has(x) && seen.add(x));
  if (kind !== 'wide') { const out = take(v); return [...out, ...all.filter(x => !seen.has(x))]; }
  const cols = base.map((_, i) => take(Array.isArray(v) ? v[i] : null));
  base.forEach((col, i) => cols[i].push(...col.filter(x => !seen.has(x))));
  return cols;
}
const sameAs = (a, b) => JSON.stringify(a) === JSON.stringify(b);

/** {wide, portrait, phone}: only those that differ from the standard arrangement are kept. */
function normalizeHomeLayout(v) {
  const out = {};
  if (v && typeof v === 'object' && !Array.isArray(v)) for (const kind of Object.keys(HOME_DEFAULTS)) {
    if (!Array.isArray(v[kind])) continue;
    const a = cleanArrangement(kind, v[kind]);
    if (!sameAs(a, HOME_DEFAULTS[kind])) out[kind] = a;
  }
  return out;
}
/** Every card an arrangement can hold. */
const homeCards = kind => HOME_DEFAULTS[kind].flat();
/** The columns (or the one list) after a drag. Cards hidden from Home weren't on screen: they keep their place for when they're shown again. */
function keepHidden(kind, before, lists) {
  const old = kind === 'wide' ? before : [before], on = lists.flat();
  const out = lists.map((l, i) => { const next = [...l]; (old[i] || []).forEach((id, at) => { if (!on.includes(id)) next.splice(Math.min(at, next.length), 0, id); }); return next; });
  return kind === 'wide' ? out : out[0];
}
const homeArrangement = (p, kind) => p.homeLayout?.[kind] || HOME_DEFAULTS[kind];
const homeMoved = (p, kind) => !!p.homeLayout?.[kind];

/** Column widths for a wide Home: the one with the room's devices gets the most. Columns with no cards are left out. */
function homeColumns(cols) {
  return cols.filter(c => c.length).map(c => (c.includes('room') ? 'minmax(420px,1.5fr)' : 'minmax(300px,1fr)')).join(' ');
}
/** Grid areas for a portrait Home: full-width rows, except that Shortcuts and Up next, and the clock and the weather, share one when they're neighbors. */
function homeAreas(list) {
  const PAIRS = ['sc agenda', 'agenda sc', 'clock glance', 'glance clock'], rows = [];
  for (let i = 0; i < list.length; i++) {
    if (PAIRS.includes(`${list[i]} ${list[i + 1]}`)) { rows.push(`"${list[i]} ${list[i + 1]}"`); i++; } else rows.push(`"${list[i]} ${list[i]}"`);
  }
  return rows.join(' ');
}

// \u2500\u2500 src/core/pagelayout.js
// Where the blocks of each page sit on a display (Home has its own file, homelayout.js). A page's blocks are its thermostats, lists,
// floors and so on; which ones there are can change, so an arrangement is read against the page's standard one every time it's drawn.
// Saved per page and per kind of layout, as columns of block ids: {climate: {wide: [['climate.up'], ['card.rooms'], ['climate.down']]}}.
const LAYOUT_PAGES = ['rooms', 'climate', 'media', 'security', 'calendar', 'tasks', 'alerts'];
const LAYOUT_KINDS = ['wide', 'compact', 'mini', 'portrait', 'phone'], BLOCK_ID = /^[a-z_]+\.[\w-]+$/, MOST_COLUMNS = 4;

/** Cleans what's saved: known pages and layouts, up to four columns, every block once. */
function normalizePageLayouts(v) {
  const out = {}, isMap = x => !!x && typeof x === 'object' && !Array.isArray(x);
  if (!isMap(v)) return out;
  for (const page of LAYOUT_PAGES) for (const kind of LAYOUT_KINDS) {
    const cols = isMap(v[page]) && v[page][kind], seen = new Set();
    if (!Array.isArray(cols)) continue;
    const clean = cols.slice(0, MOST_COLUMNS).map(c => (Array.isArray(c) ? c : []).filter(id => typeof id === 'string' && BLOCK_ID.test(id) && !seen.has(id) && seen.add(id)).slice(0, 100));
    if (seen.size) (out[page] ||= {})[kind] = clean;
  }
  return out;
}

/** The columns to draw: the saved ones, without blocks that aren't here now. A block that's new goes where the standard layout has it. */
function arrangeBlocks(saved, std) {
  if (!saved) return std;
  const here = new Set(std.flat()), seen = new Set(), out = std.map(() => []);
  saved.forEach((col, i) => col.forEach(id => { if (here.has(id) && !seen.has(id)) { seen.add(id); out[Math.min(i, out.length - 1)].push(id); } }));
  std.forEach((col, i) => col.forEach(id => { if (!seen.has(id)) out[i].push(id); }));
  return out;
}
const sameColumns = (a, b) => JSON.stringify(a) === JSON.stringify(b);

/** This display's columns for a page, or null while they're the standard ones. */
function ownColumns(p, page, layoutName, std) {
  const saved = p?.pageLayouts?.[page]?.[layoutName], cols = saved && arrangeBlocks(saved, std);
  return cols && !sameColumns(cols, std) ? cols : null;
}

/** Profile patch for a page's new columns; null (or the standard ones) goes back to standard. Blocks that aren't here now keep their place. */
function pageLayoutPatch(p, page, layoutName, cols, std) {
  const {[layoutName]: saved, ...others} = p.pageLayouts?.[page] || {}, pageLayouts = {...p.pageLayouts};
  if (cols && !sameColumns(cols, std)) {
    const on = new Set(cols.flat()), next = cols.map(c => [...c]);
    (saved || []).forEach((col, i) => col.forEach((id, at) => { if (!on.has(id)) { const c = next[Math.min(i, next.length - 1)]; c.splice(Math.min(at, c.length), 0, id); } }));
    others[layoutName] = next;
  }
  if (Object.keys(others).length) pageLayouts[page] = others; else delete pageLayouts[page];
  return {pageLayouts};
}

/** Blocks dealt across `n` columns in reading order. */
const dealBlocks = (ids, n) => Array.from({length: n}, (_, c) => ids.filter((_id, i) => i % n === c));
/** Columns filled up with empty ones to drag into. */
const padColumns = (cols, n) => [...cols, ...Array.from({length: Math.max(0, n - cols.length)}, () => [])];
/** Does this layout stack a page in one list, top to bottom? */
const isStacked = layoutName => layoutName === 'portrait' || layoutName === 'phone';

// \u2500\u2500 src/core/clock.js
// Clock Mode: a dim, full-screen clock over the dashboard. It opens from the PG logo, on a schedule, or as this
// display's screensaver after a while without a tap. Pure functions here; index.js does the opening and closing.

/** Screensaver choices in seconds without a tap; 0 is off. */
const CLOCK_IDLE = [0, 60, 120, 300, 600, 900, 1800];
const CLOCK_MAX_ACTIONS = 4;
/** A built-in quick action: the Home room's lights off. The others are entities, as in Home's shortcuts. */
const LIGHTS_OFF = 'pg.lights_off';
/** The Timer quick action: leaves Clock Mode and opens the Timer popup (ui/timers.js). */
const TIMER_ACTION = 'pg.timer';
/** The schedule waits for this long without a tap before it opens, so it doesn't cover a display someone is using. */
const SCHEDULE_QUIET_MS = 60e3;
/** Closed by hand during the schedule, Clock Mode stays away until the display has been left alone this long. */
const SCHEDULE_RESUME_MS = 5 * 60e3;

/** Screensaver and schedule are off until chosen, so a display with its own screensaver keeps it. `actions` null: automatic (Lights off). */
function defaultClock() {
  return {idle: 0, schedule: false, from: '22:00', to: '06:00', date: true, weather: true, events: true, shift: true, dim: true, tapClose: false, actions: null};
}

const isTime = v => typeof v === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(v);

/** Cleans the Clock Mode part of a profile; bad or missing values fall back to the defaults. */
function normalizeClock(c) {
  const d = defaultClock();
  if (!c || typeof c !== 'object') return d;
  const flag = k => (typeof c[k] === 'boolean' ? c[k] : d[k]);
  return {
    idle: CLOCK_IDLE.includes(+c.idle) ? +c.idle : d.idle,
    schedule: flag('schedule'), from: isTime(c.from) ? c.from : d.from, to: isTime(c.to) ? c.to : d.to,
    date: flag('date'), weather: flag('weather'), events: flag('events'), shift: flag('shift'), dim: flag('dim'), tapClose: flag('tapClose'),
    actions: Array.isArray(c.actions) ? [...new Set(c.actions.filter(x => x === LIGHTS_OFF || x === TIMER_ACTION || (typeof x === 'string' && /^[a-z_]+\.[\w]+$/.test(x))))].slice(0, CLOCK_MAX_ACTIONS) : null,
  };
}

/**
 * What a tap in Clock Mode does: 'close', 'reveal' (bring up the bottom row, pressing nothing) or 'press' (the row is up: the
 * tap goes to what it landed on). `inRow`: the tap is inside the bottom row, gaps and grayed-out buttons included, which never
 * closes. `ready`: the row has been up long enough to take a tap. With Tap anywhere to close, a tap outside the row closes once
 * the row is up, or straight away when the row would only hold Exit (no quick actions).
 */
function clockTap({tapClose, inRow, hasActions, ready}) {
  if (tapClose && !inRow && (ready || !hasActions)) return 'close';
  return ready ? 'press' : 'reveal';
}

/** The quick actions to show: the chosen ones, or Lights off. */
function clockActions(clock) { return clock.actions || [LIGHTS_OFF]; }

const minutesOf = t => +t.slice(0, 2) * 60 + +t.slice(3);

/**
 * When the schedule's current window started, or null outside it. A window may cross midnight (22:00\u201306:00: at 02:00 it
 * started yesterday). The same start and end means all day. The start is included and the end isn't.
 */
function windowStart(clock, now = new Date()) {
  if (!clock.schedule) return null;
  const from = minutesOf(clock.from), to = minutesOf(clock.to), m = now.getHours() * 60 + now.getMinutes();
  const inside = from < to ? m >= from && m < to : m >= from || m < to || from === to;
  if (!inside) return null;
  return new Date(now.getFullYear(), now.getMonth(), now.getDate() - (m < from ? 1 : 0), Math.floor(from / 60), from % 60);
}

/**
 * Should Clock Mode open by itself now? 'schedule', 'idle' or null. `quietMs` is the time since the last tap (or since
 * the display woke); `closedAt` is when someone last closed Clock Mode by hand.
 */
function clockDue(clock, {now = new Date(), quietMs = 0, closedAt = 0} = {}) {
  const start = windowStart(clock, now);
  if (start && quietMs >= (closedAt >= +start ? SCHEDULE_RESUME_MS : SCHEDULE_QUIET_MS)) return 'schedule';
  return clock.idle && quietMs >= clock.idle * 1000 ? 'idle' : null;
}

/**
 * Should Kiosk Satellite's own screensaver wait? Only while Clock Mode is showing or is the one in charge: as this
 * display's screensaver, or during its scheduled hours. Otherwise Kiosk Satellite runs its own exactly as set there.
 */
function holdsNative(clock, {open = false, now = new Date()} = {}) {
  return open || clock.idle > 0 || !!windowStart(clock, now);
}

// \u2500\u2500 burn-in: once a minute the information moves a little further along a path that covers the free space \u2500\u2500

const SHIFT_MAX_X = 110, SHIFT_MAX_Y = 80, SHIFT_EDGE = 14;
/** How far the block can move from the middle each way and stay inside its area, clear of the edges. */
function shiftRange(area, block) {
  const room = (a, b, max) => Math.max(0, Math.min(max, Math.floor((a - b) / 2) - SHIFT_EDGE));
  return {x: room(area.width, block.width, SHIFT_MAX_X), y: room(area.height, block.height, SHIFT_MAX_Y)};
}
/** A triangle wave from 0 to 1, to -1 and back, over `period` steps. */
const wave = (step, period) => { const t = ((step / period) % 1 + 1) % 1; return t < .25 ? 4 * t : t < .75 ? 2 - 4 * t : 4 * t - 4; };
/** The offset [x, y] at a step. The two periods share no factor, so the path crosses the whole area before it repeats. */
function shiftAt(step, range) {
  return [Math.round(range.x * wave(step, 23)) || 0, Math.round(range.y * wave(step, 13)) || 0];
}

// \u2500\u2500 src/core/profiles.js
// Display profiles: what each screen in the house shows.
// Stored in Home Assistant (frontend user data, so every tablet signed in as that user can see and
// manage them) with a local copy on the device, so a cleared cache or a dropped connection never
// leaves a kid's tablet unconfigured. Each device remembers which profile is its own.








const SERVICES = ['rooms', 'climate', 'media', 'security', 'calendar', 'tasks', 'alerts'];
/** A phone's separate Around the house card became part of `card.status`; one hidden from before would only be counted, never shown. */
function withoutOldCards({'home-cards': cards = [], ...rest}) {
  const left = cards.filter(id => id !== 'card.house');
  return left.length ? {...rest, 'home-cards': left} : rest;
}
/** Navigation pages: [id, label, icon]. Home and Settings are always shown; the rest are SERVICES a display can turn off. */
const PAGES = [['home', 'Home', 'home'], ['rooms', 'Rooms', 'grid'], ['climate', 'Climate', 'thermo'], ['media', 'Media', 'music'],
  ['security', 'Security', 'shield'], ['calendar', 'Calendar', 'calendar'], ['tasks', 'Tasks', 'tasks'], ['alerts', 'Alerts', 'bell']];
/** Return-to-Default-Page choices in seconds after the last tap; 0 turns it off. */
const IDLE_CHOICES = [0, 30, 60, 120, 300, 600];
const DEFAULT_IDLE_HOME = 120;   // matches the tablet's Kiosk Satellite screensaver timeout
const PROFILE_KEY = 'pg_dash_displays';
const MAX_HOME_PLAYERS = 4, MAX_ADDED_PLAYERS = 100;
const DEVICE_KEY = 'pg-dash:display-id';
const LOCAL_KEY = 'pg-dash:displays';
const HOUSE_KEY = 'pg-dash:household';
const OWN_KEY = 'pg-dash:own';   // this display's profile again, where only it writes (see `recover`)

/** Quick Setup's presets: the pages and rooms each suggests (see quick.js). `rooms: 'home'` is the Home room only; `mediaIfAny` leaves Media out when that room has no speaker or TV. */
const PRESETS = {
  house:   {label: 'Whole Home', services: [...SERVICES], rooms: 'all'},
  bedroom: {label: 'Bedroom', services: [...SERVICES], rooms: 'all', roomShortcuts: true},
  kid:     {label: 'Kids\u2019 Room', services: ['climate', 'media', 'calendar', 'tasks'], rooms: 'home', roomShortcuts: true, mediaIfAny: true},   // no Alerts: nothing there for a kid to act on
  guest:   {label: 'Guest', services: ['media'], rooms: 'home'},
};

function defaultProfile(id, room = null) {
  return {id, name: 'New display', os: null, deviceType: null, deviceSize: null, room, preset: null, rooms: 'all', roomsOff: [], services: [...SERVICES], pageOrder: [], shortcuts: [], roomPlayers: {}, mediaAdded: [], placed: {}, roomSensors: {}, contactKinds: {}, vehicleKinds: {}, volumeFrom: {}, aliases: {}, hidden: {}, order: {}, liveCameras: [], alarm: null, timer: null, weather: null, inside: null, alarmPanel: null, confirmSecurity: true, showIds: true, statusCard: true, statusOpen: true, statusAuto: true, agendaOpen: true, shortcutsOpen: true, houseOpen: true, peopleOpen: true, homeLayout: {}, pageLayouts: {}, person: null, calendarsOff: [], ignored: [],
    navV: 2, layout: 'auto', dock: 'bottom', dockWide: 'left', dockPhone: 'bottom', defaultPage: 'home', idleHome: DEFAULT_IDLE_HOME, zoom: 100, unitTemp: 'auto', timeFormat: 'auto', unitMeasure: 'auto', locked: false, learned: false, skin: 'flat', theme: 'auto', accent: 'blue', tint: 'auto', motion: 'auto', animations: true, accentSliders: false, weatherFx: false, flatColor: 'neutral', roomTiles: 'large', clock: defaultClock(), updatedAt: 0};
}

const DOCKS = ['top', 'bottom', 'left', 'right'];
const cleanDock = (v, standard) => (DOCKS.includes(v) ? v : standard);
/** The setting that holds the navigation's side in a layout. (`dock` alone is the upright one, its name since before there were others.) */
const dockKey = layout => (layout === 'phone' ? 'dockPhone' : layout === 'portrait' ? 'dock' : 'dockWide');

/** Device types offered for each system. A computer has only one, so it's never asked: its screen resolution is. */
const DEVICE_TYPES = {ios: ['phone', 'tablet'], android: ['phone', 'tablet'], computer: ['desktop']};
const DEVICE_SIZES = {ios: ['ipad-mini', 'ipad', 'ipad-pro-11', 'ipad-pro-13'], android: ['mini', 'small', 'medium', 'large'], computer: ['pc-small', 'pc-medium', 'pc-large', 'pc-4k']};
/** The device profile's three fields (see device.js). null means not answered; an answer that doesn't fit the one before it is dropped. */
function cleanDevice(p) {
  const os = Object.keys(DEVICE_TYPES).includes(p.os) ? p.os : null;
  const deviceType = !os ? null : DEVICE_TYPES[os].includes(p.deviceType) ? p.deviceType : DEVICE_TYPES[os].length === 1 ? DEVICE_TYPES[os][0] : null;
  const deviceSize = (deviceType === 'tablet' || deviceType === 'desktop') && DEVICE_SIZES[os].includes(p.deviceSize) ? p.deviceSize : null;
  return {os, deviceType, deviceSize};
}

const isPlayer = x => typeof x === 'string' && /^media_player\.\w+$/.test(x);
const cleanPlayers = (v, max) => (Array.isArray(v) ? [...new Set(v.filter(isPlayer))].slice(0, max) : []);

/** A saved {id: text} map without the entries `ok` turns down. */
const cleanMap = (v, ok) => Object.fromEntries(Object.entries(v && typeof v === 'object' && !Array.isArray(v) ? v : {}).filter(([k, x]) => typeof x === 'string' && ok(k, x)).slice(0, 300));

/** Home's players for each Home room, as saved. Before 2.7 there was one list (`old`), which becomes that of the Home room set now. */
function cleanRoomPlayers(v, old, room) {
  const out = {};
  for (const [k, ids] of Object.entries(v && typeof v === 'object' && !Array.isArray(v) ? v : {}).slice(0, 300)) if (/^[\w-]*$/.test(k) && Array.isArray(ids)) out[k] = cleanPlayers(ids, MAX_HOME_PLAYERS);
  if (Array.isArray(old) && !out[room || '']) out[room || ''] = cleanPlayers(old, MAX_HOME_PLAYERS);
  return out;
}

const RETIRED = ['pin', 'homePlayers'];   // fields older versions saved and nothing reads anymore (homePlayers became roomPlayers)
/** Fields a newer PG Dash saved and this one doesn't know. They're kept as they are, so going through this version doesn't undo them. */
function unknownFields(p, d) {
  return Object.fromEntries(Object.entries(p).filter(([k, v]) => !Object.hasOwn(d, k) && !RETIRED.includes(k) && k !== '__proto__' && v !== undefined && JSON.stringify(v).length < 20000).slice(0, 60));
}

/** Cleans a profile read from storage or an import. Unknown fields are kept untouched; bad values fall back. */
function normalizeProfile(p, id = p?.id) {
  const d = defaultProfile(String(id || 'display'));
  if (!p || typeof p !== 'object') return d;
  const str = (v, fb) => (typeof v === 'string' ? v.slice(0, 120) : fb);
  const list = v => (Array.isArray(v) ? [...new Set(v.filter(x => typeof x === 'string'))] : null);
  return {
    ...unknownFields(p, d),
    id: d.id,
    name: str(p.name, d.name),
    ...cleanDevice(p),
    room: str(p.room, null),
    // The Quick Setup preset this display last started from. Only a label: the settings it suggested are saved on their own.
    preset: Object.keys(PRESETS).includes(p.preset) ? p.preset : null,
    // The rooms this display shows: 'all' of them except roomsOff (a new room shows until switched off), or only those listed. The Home room always counts.
    rooms: p.rooms === 'all' ? 'all' : (list(p.rooms) || 'all'),
    roomsOff: (list(p.roomsOff) || []).slice(0, 300),
    // Alerts joined the pages in Section 8 (navV 2). Displays saved before then get it switched on once; after that, their choice stands.
    services: (list(p.services) || d.services).filter(s => SERVICES.includes(s)).concat(Array.isArray(p.services) && !(p.navV >= 2) ? ['alerts'] : [])
      .filter((s, i, a) => a.indexOf(s) === i).sort((x, y) => SERVICES.indexOf(x) - SERVICES.indexOf(y)),
    navV: 2,
    shortcuts: (list(p.shortcuts) || []).filter(s => /^[a-z_]+\.[\w]+$/.test(s)).slice(0, 24),
    // Speakers and TVs on Home, in order, for each Home room this display has had (players.js). A room not in here is automatic.
    roomPlayers: cleanRoomPlayers(p.roomPlayers, p.homePlayers, str(p.room, null)),
    // Players added by hand in Settings \u2192 Media: ones PG Dash wouldn't show by itself, or folds into another.
    mediaAdded: cleanPlayers(p.mediaAdded, MAX_ADDED_PLAYERS),
    // Devices added by hand in Settings \u2192 Find a Device, each with the room it goes in on this display ('' for none).
    placed: cleanMap(p.placed, (id, room) => ITEM_ID.test(id) && !id.startsWith('media_player.') && /^[\w-]*$/.test(room)),
    // The sensor chosen for a room's temperature or humidity, and what a door or window sensor was set to. Anything not in here is automatic.
    roomSensors: cleanMap(p.roomSensors, (key, id) => /^[\w-]+\|(temperature|humidity)$/.test(key) && /^sensor\.\w+$/.test(id)),
    contactKinds: cleanMap(p.contactKinds, (id, kind) => /^binary_sensor\.\w+$/.test(id) && CONTACT_KINDS.includes(kind)),
    // Devices set by hand to be a vehicle or part of the house (vehicles.js), and players whose volume is another's: a TV that plays through a sound bar.
    vehicleKinds: cleanMap(p.vehicleKinds, (id, kind) => /^[\w-]+$/.test(id) && VEHICLE_KINDS.includes(kind)),
    volumeFrom: cleanMap(p.volumeFrom, (id, from) => isPlayer(id) && isPlayer(from) && id !== from),
    // Names shown on this display only; Home Assistant's names are never changed.
    aliases: Object.fromEntries(Object.entries(p.aliases && typeof p.aliases === 'object' ? p.aliases : {})
      .filter(([k, v]) => ITEM_ID.test(k) && typeof v === 'string' && v.trim()).slice(0, 300).map(([k, v]) => [k, v.trim().slice(0, 60)])),
    // What this display hides and how it orders each section (see arrange.js).
    hidden: withoutOldCards(cleanSections(p.hidden)),
    order: cleanSections(p.order),
    // Whose next alarm Home shows: a sensor, null (automatic) or 'off' (Home shows no alarm row).
    alarm: p.alarm === 'off' || (typeof p.alarm === 'string' && /^sensor\.[\w]+$/.test(p.alarm)) ? p.alarm : null,
    // Where this display starts a timer: null (automatic), 'kiosk' (Kiosk Satellite's own) or a timer.* helper.
    timer: p.timer === 'kiosk' || (typeof p.timer === 'string' && /^timer\.[\w]+$/.test(p.timer)) ? p.timer : null,
    // Home's two tiles: the weather service, and the thermostat or temperature sensor for inside. null: automatic.
    weather: typeof p.weather === 'string' && /^weather\.[\w]+$/.test(p.weather) ? p.weather : null,
    inside: typeof p.inside === 'string' && /^(climate|sensor)\.[\w]+$/.test(p.inside) ? p.inside : null,
    liveCameras: (list(p.liveCameras) || []).filter(id => /^camera\.\w+$/.test(id)).slice(0, 300),
    // The alarm panel Security shows (arm/disarm). null: none. Off unless chosen in Settings, since many
    // installs have an alarm_control_panel that isn't a real alarm system.
    alarmPanel: typeof p.alarmPanel === 'string' && /^alarm_control_panel\.[\w]+$/.test(p.alarmPanel) ? p.alarmPanel : null,
    // Ask "Are you sure?" before unlocking, opening the garage, or arming or disarming the alarm. On unless switched off.
    confirmSecurity: p.confirmSecurity !== false,
    // The entity ID at the bottom of the press-and-hold menu (2.12.3). On unless switched off.
    showIds: p.showIds !== false,
    // Home's Around the house card (called Status before it took in the lights and music): shown unless switched off, and open unless collapsed. Two settings, so hiding the card keeps how it was left.
    statusCard: p.statusCard !== false,
    statusOpen: p.statusOpen !== false,
    statusAuto: p.statusAuto !== false,   // collapsed, it opens by itself for something new (attention.js)
    // Home's other cards collapse the same way. (houseOpen: the same lines inside the room card, on a fixed layout with no Home room.)
    agendaOpen: p.agendaOpen !== false,
    shortcutsOpen: p.shortcutsOpen !== false,
    houseOpen: p.houseOpen !== false,
    peopleOpen: p.peopleOpen !== false,
    // Where Home's cards sit, for each kind of layout that was rearranged (see homelayout.js).
    homeLayout: normalizeHomeLayout(p.homeLayout),
    pageLayouts: normalizePageLayouts(p.pageLayouts),
    // The Home Assistant person this display belongs to (personalizes the greeting).
    person: typeof p.person === 'string' && /^person\.[\w]+$/.test(p.person) ? p.person : null,
    // Calendars this display leaves out (Calendar page and Home's Up next). New calendars show until switched off.
    calendarsOff: (list(p.calendarsOff) || []).filter(s => /^calendar\.[\w]+$/.test(s)).slice(0, 100),
    // Alerts this display ignores: `${type}|${deviceId}` (see health.js). Kept until restored, even while the issue is clear.
    ignored: (list(p.ignored) || []).filter(s => ISSUE_KEY.test(s)).slice(0, 500),
    layout: ['auto', 'wide', 'compact', 'mini', 'portrait', 'phone'].includes(p.layout) ? p.layout : 'auto',
    // Where the navigation sits: upright, in landscape and on a phone each keep their own side, so a display that turns doesn't lose one.
    dock: cleanDock(p.dock, d.dock),
    dockWide: cleanDock(p.dockWide, d.dockWide),
    dockPhone: cleanDock(p.dockPhone, d.dockPhone),
    pageOrder: cleanPageOrder(p.pageOrder),
    // The page this display opens on and returns to. Kept while that page is switched off; startPage() says what applies.
    defaultPage: PAGES.some(([k]) => k === p.defaultPage) ? p.defaultPage : 'home',
    idleHome: IDLE_CHOICES.includes(+p.idleHome) ? +p.idleHome : DEFAULT_IDLE_HOME,
    zoom: Number.isFinite(+p.zoom) ? Math.min(140, Math.max(70, Math.round(+p.zoom))) : 100,
    // Regional formats (units.js). 'auto' follows Home Assistant.
    unitTemp: TEMP_UNITS.includes(p.unitTemp) ? p.unitTemp : 'auto',
    timeFormat: TIME_FORMATS.includes(p.timeFormat) ? p.timeFormat : 'auto',
    unitMeasure: MEASURES.includes(p.unitMeasure) ? p.unitMeasure : 'auto',
    locked: p.locked === true,   // Interface lock: controls work, rearranging doesn't. A guard against slips, not security, so it has no PIN.
    // The touch lesson was finished (or a display saved before there was one was already set up, so its people know their way around).
    learned: typeof p.learned === 'boolean' ? p.learned : !!(p.os || p.room || p.updatedAt > 0),
    // The theme (SKINS). Mode (saved as `theme`, its name since the first release) and accent belong to Flat and Studio, tint to Studio; another theme leaves them as they were.
    skin: SKINS.includes(p.skin) ? p.skin : 'flat',
    theme: ['auto', 'dark', 'light'].includes(p.theme) ? p.theme : 'auto',
    accent: str(p.accent, d.accent),
    // Background tint for the flat theme: 'auto' follows the time of day, the rest are fixed colors (both modes).
    tint: TINTS.includes(p.tint) ? p.tint : 'auto',
    // Background motion: 'auto' moves unless the device asks for reduced motion or the display is too slow; 'on' always moves; 'off' holds the background still.
    motion: ['auto', 'on', 'off'].includes(p.motion) ? p.motion : 'auto',
    // Animations off: low-power mode for older or slower displays. Everything is static: no animation, transition or blur.
    animations: p.animations !== false,
    // Light sliders and tiles fill in the accent color; the bulb's own color stays on its icon and color button.
    accentSliders: p.accentSliders === true,
    // Enhanced animations: an animated sky behind Home's Outside tile and the forecast (src/ui/wxsky.js). Off by default (2.14.4).
    weatherFx: p.weatherFx === true,
    // Flat's color: neutral (one accent, as before 2.14.1) or by kind (each page and kind of device has a hue of its own).
    flatColor: p.flatColor === 'kind' ? 'kind' : 'neutral',
    // Rooms page tiles: large (as before 2.14.1), short (about half as tall), or photos (rooms with a Home Assistant photo stay large and show it).
    roomTiles: ['large', 'short', 'photos'].includes(p.roomTiles) ? p.roomTiles : 'large',
    // Clock Mode: screensaver, schedule, what it shows, its quick actions and burn-in reduction (see clock.js).
    clock: normalizeClock(p.clock),
    updatedAt: Number.isFinite(+p.updatedAt) ? +p.updatedAt : 0,
  };
}

/** Themes: 'flat' is the default, with its modes and accents; 'studio' (Flat before 2.12) adds a background that can move. The others bring their own colors and are always dark. */
const SKINS = ['flat', 'studio', 'starship', 'synthwave', 'steampunk'];
/** Themes that follow the display's Mode (auto, dark or light) and accent. Only Studio has a background (tint). */
const MODE_SKINS = ['flat', 'studio'];
/** Themes with something moving behind the cards, so Background motion applies to them. */
const MOVING_SKINS = ['studio', 'synthwave', 'steampunk'];
const TINTS = ['auto', 'red', 'green', 'blue', 'purple', 'neutral'];

function applyPreset(profile, key) {
  const p = PRESETS[key];
  if (!p) return profile;
  // 'home' saves an empty list: the Home room is always reachable, so a display moved to another room follows it.
  return {...profile, preset: key, services: [...p.services], rooms: p.rooms === 'all' ? 'all' : [], roomsOff: []};
}

/** Can this display open that room? The Home room is always reachable. */
function canReachRoom(profile, roomId) {
  return roomId === profile.room || (Array.isArray(profile.rooms) ? profile.rooms.includes(roomId) : !profile.roomsOff?.includes(roomId));
}
function hasService(profile, service) { return profile.services.includes(service); }
/** A saved page order: every page once, with ones it doesn't know about last. Empty when it's the standard order. */
function cleanPageOrder(v) {
  const all = PAGES.map(([k]) => k), own = [...new Set((Array.isArray(v) ? v : []).filter(k => all.includes(k)))];
  const order = [...own, ...all.filter(k => !own.includes(k))];
  return order.join() === all.join() ? [] : order;
}
/** Every page, on or off, in this display's order. */
function orderedPages(profile) {
  const order = profile.pageOrder || [];
  return order.length ? order.map(k => PAGES.find(([id]) => id === k)) : PAGES;
}
/** The pages this display shows, in its order. Settings isn't one of them: it's always reachable, and always last. */
function enabledPages(profile) { return orderedPages(profile).filter(([k]) => k === 'home' || hasService(profile, k)); }
/** The page to open at startup and return to: the chosen one while it's switched on, otherwise Home. */
function startPage(profile) {
  return enabledPages(profile).some(([k]) => k === profile.defaultPage) ? profile.defaultPage : 'home';
}
/** Shows or hides a service page on this display, keeping the standard page order. */
function togglePage(profile, service, on) {
  if (!SERVICES.includes(service)) return profile.services;
  return SERVICES.filter(s => (s === service ? on : profile.services.includes(s)));
}

/** House-wide settings shared by every display: devices hidden from PG Dash. */
function normalizeHousehold(h) {
  const hidden = Array.isArray(h?.hidden) ? [...new Set(h.hidden.filter(x => typeof x === 'string' && /^[a-z_]+\.[\w]+$/.test(x)))] : [];
  return {hidden, updatedAt: Number.isFinite(+h?.updatedAt) ? +h.updatedAt : 0};
}

/** How many of today's settings a saved copy has. An older PG Dash writes a copy back without the ones it doesn't know. */
const fieldsIn = p => Object.keys(defaultProfile('')).filter(k => Object.hasOwn(p, k)).length;

/**
 * This display's profile with what an older PG Dash left out of it put back. Until 2.8, each version wrote every profile again with only the fields
 * it knew, so a display that loaded an older copy once (a cached page, two installs) lost its newer settings. `own` is the copy only this display writes.
 * The same edit: `own` is that edit, whole. A newer edit: it stands, and only the settings missing from it come from `own`, unless the display was reset.
 */
function recover(saved, own) {
  if (!own || typeof own !== 'object') return saved;
  if (!saved || !(+saved.updatedAt > +own.updatedAt)) return own;
  if (own.os && !saved.os) return saved;
  return {...own, ...saved, ...(own.clock && saved.clock ? {clock: {...own.clock, ...saved.clock}} : {})};
}

/** Newest edit of each profile wins, and of two copies of the same edit the more complete one; nothing is lost when one side is missing a display. */
function mergeProfiles(a = {}, b = {}) {
  const out = {};
  for (const id of new Set([...Object.keys(a), ...Object.keys(b)])) {
    const x = a[id] ? normalizeProfile(a[id], id) : null, y = b[id] ? normalizeProfile(b[id], id) : null;
    out[id] = !x ? y : !y ? x : y.updatedAt > x.updatedAt || (y.updatedAt === x.updatedAt && fieldsIn(b[id]) > fieldsIn(a[id])) ? y : x;
  }
  return out;
}

/**
 * @param {object} deps
 * @param {{sendMessagePromise:(msg:object)=>Promise<any>}|null} deps.connection  hass.connection
 * @param {Storage} [deps.local] localStorage
 * @param {() => number} [deps.now]
 */
function createProfileStore({connection, local = globalThis.localStorage, now = () => Date.now()}) {
  let displays = {}, household = normalizeHousehold(null);
  const readJSON = key => { try { return JSON.parse(local?.getItem(key) || 'null'); } catch { return null; } };
  const readLocal = () => readJSON(LOCAL_KEY) || {};
  const ownId = () => { try { return local?.getItem(DEVICE_KEY) || null; } catch { return null; } };
  /** Keeps this display's profile a second time. Called after every change to it, never before `load` has looked at the old copy. */
  const keepOwn = () => { const p = displays[ownId()]; try { if (p) local.setItem(OWN_KEY, JSON.stringify(p)); } catch { /* storage full or blocked */ } };
  const writeLocal = () => {
    keepOwn();
    try { local?.setItem(LOCAL_KEY, JSON.stringify(displays)); local?.setItem(HOUSE_KEY, JSON.stringify(household)); return !!local; } catch { return false; /* storage full or blocked */ }
  };
  const newer = (a, b) => (normalizeHousehold(b).updatedAt > normalizeHousehold(a).updatedAt ? normalizeHousehold(b) : normalizeHousehold(a));

  async function readRemote() {
    if (!connection) return null;
    try { const v = (await connection.sendMessagePromise({type: 'frontend/get_user_data', key: PROFILE_KEY}))?.value; return {displays: v?.displays || {}, household: v?.household || null}; }
    catch { return null; }
  }
  async function writeRemote() {
    if (!connection) return false;
    try { await connection.sendMessagePromise({type: 'frontend/set_user_data', key: PROFILE_KEY, value: {v: 1, displays, household}}); return true; }
    catch { return false; }
  }

  return {
    async load() {
      const remote = await readRemote();
      const mine = readLocal(), theirs = remote?.displays || {}, id = ownId(), own = readJSON(OWN_KEY);
      displays = mergeProfiles(mine, theirs);
      if (id && own?.id === id) {
        const newest = !mine[id] ? theirs[id] : !theirs[id] ? mine[id] : +theirs[id].updatedAt > +mine[id].updatedAt ? theirs[id] : mine[id];
        displays[id] = normalizeProfile(recover(newest, own), id);
      }
      household = newer(readJSON(HOUSE_KEY), remote?.household);
      writeLocal();
      if (remote && (JSON.stringify(mergeProfiles(remote.displays, {})) !== JSON.stringify(displays)
        || JSON.stringify(normalizeHousehold(remote.household)) !== JSON.stringify(household))) await writeRemote();
      return displays;
    },
    all: () => displays,
    household: () => household,
    /** Hide or show a device on every display in the house. */
    async setHidden(entityId, hide) {
      const set = new Set(household.hidden);
      hide ? set.add(entityId) : set.delete(entityId);
      household = normalizeHousehold({hidden: [...set], updatedAt: now()});
      writeLocal();
      return writeRemote();
    },
    deviceId() { return local?.getItem(DEVICE_KEY) || null; },
    bindDevice(id) { local?.setItem(DEVICE_KEY, id); },
    /** The profile for this device, creating and binding one on first run. */
    current(newId = () => `display-${now().toString(36)}`) {
      let id = this.deviceId();
      if (!id || !displays[id]) { id = id && !displays[id] ? id : newId(); displays[id] = {...defaultProfile(id), updatedAt: now()}; this.bindDevice(id); writeLocal(); }
      return displays[id];
    },
    async save(profile) {
      const p = normalizeProfile({...profile, updatedAt: now()});
      displays = {...displays, [p.id]: p};
      writeLocal();
      return {profile: p, synced: await writeRemote()};
    },
    /**
     * Replaces this display's whole profile (an import or a factory reset). It's dated now and keeps its id, so it wins over the
     * copies other displays hold of it; the other displays' own profiles are read again first and go back as they were.
     * When it can't be kept anywhere, nothing changes: {ok: false}.
     */
    async replace(profile) {
      const before = displays, remote = await readRemote();
      const p = normalizeProfile({...profile, updatedAt: Math.max(now(), (displays[profile.id]?.updatedAt || 0) + 1)});
      displays = {...mergeProfiles(displays, remote?.displays || {}), [p.id]: p};
      const kept = writeLocal(), synced = await writeRemote();
      if (kept || synced) return {ok: true, profile: p, synced};
      displays = before;
      return {ok: false, profile: before[p.id], synced: false};
    },
    async remove(id) { const {[id]: _gone, ...rest} = displays; displays = rest; writeLocal(); return writeRemote(); },
  };
}

// \u2500\u2500 src/core/time.js
// Time-of-day helpers: wallpaper phase, greeting, clock and agenda formatting.

function phaseOf(hour) { return hour < 6 || hour >= 21 ? 'night' : hour < 9 ? 'dawn' : hour < 17 ? 'day' : 'dusk'; }
function greetingOf(hour) { return hour < 5 ? 'Good Night' : hour < 12 ? 'Good Morning' : hour < 17 ? 'Good Afternoon' : hour < 21 ? 'Good Evening' : 'Good Night'; }
/** "Good Afternoon, Sam!", or "Good Afternoon!" with nobody named. */
function greetingFor(hour, name) {
  const first = String(name || '').trim().split(/\s+/)[0];
  return `${greetingOf(hour)}${first ? `, ${first}` : ''}!`;
}
function isEvening(hour) { return hour >= 18 || hour < 5; }

/** {time: '10:05', ampm: 'AM'} or {time: '22:05', ampm: ''} \u2014 follows the HA user's 12/24 h setting. */
function clockParts(d, use24 = false, locale) {
  if (use24) return {time: `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`, ampm: ''};
  const h = d.getHours() % 12 || 12;
  return {time: `${h}:${String(d.getMinutes()).padStart(2, '0')}`, ampm: d.getHours() < 12 ? 'AM' : 'PM', locale};
}

function timeText(d, use24 = false) { const c = clockParts(d, use24); return c.ampm ? `${c.time} ${c.ampm}` : c.time; }

/**
 * A Home Assistant calendar event's start, end and whether it's all day. {date} is a whole day here, {dateTime} a moment.
 * null without a usable start; without a usable end, an all-day event lasts the day and a timed one is just its start.
 */
function eventTimes(e) {
  const when = t => { const d = t?.dateTime ? new Date(t.dateTime) : t?.date ? new Date(`${t.date}T00:00:00`) : null; return d && !Number.isNaN(+d) ? d : null; };
  const start = when(e?.start), allDay = !e?.start?.dateTime;
  if (!start) return null;
  const end = when(e.end);
  return {start, allDay, end: end && end > start ? end : allDay ? new Date(start.getFullYear(), start.getMonth(), start.getDate() + 1) : start};
}

/** "Now", "3:30 PM", "Tue 9:00 AM", "All day", "Tue \u00b7 All day". */
function whenText(ev, now = new Date(), use24 = false) {
  const start = ev.start, end = ev.end;
  if (start <= now && end > now) return ev.allDay ? 'All day' : 'Now';   // ongoing (multi-day all-day events too)
  const sameDay = start.toDateString() === now.toDateString();
  const day = sameDay ? '' : start.toLocaleDateString('en-US', {weekday: 'short'});
  if (ev.allDay) return day ? `${day} \u00b7 All day` : 'All day';
  return `${day ? day + ' ' : ''}${timeText(start, use24)}`;
}

/** "Saturday 6:30 AM" \u2014 the weekday, never a date (an alarm is always within the week). */
function alarmWhen(at, use24 = false) {
  return `${at.toLocaleDateString('en-US', {weekday: 'long'})} ${timeText(at, use24)}`;
}

/** "in 45 min", "in 7 h 5 min", "in 2 days". */
function untilText(at, now = new Date()) {
  const mins = Math.max(0, Math.round((at - now) / 6e4));
  if (mins < 60) return `in ${mins} min`;
  if (mins < 48 * 60) return `in ${Math.floor(mins / 60)} h${mins % 60 ? ` ${mins % 60} min` : ''}`;
  return `in ${Math.round(mins / 1440)} days`;
}

/** "just now", "12 min ago", "3 h ago", "2 days ago". */
function agoText(at, now = new Date()) {
  const mins = Math.max(0, Math.round((now - at) / 6e4));
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins} min ago`;
  if (mins < 48 * 60) return `${Math.floor(mins / 60)} h ago`;
  return `${Math.round(mins / 1440)} days ago`;
}

// \u2500\u2500 src/ui/demo-styles.js
// The base visual design (glass panels, tiles, type and color tokens), scoped to the card's .pg root.
// PG Dash additions on top of it live in styles.js; the phone layout's in phone-styles.js.
const DEMO_CSS = `:host{display:block}
.pg{position:relative;width:100%;height:var(--pg-h,100vh);overflow:hidden;isolation:isolate}

/* \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 Tokens \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 */
.pg{
  --font:"Inter","SF Pro Display",-apple-system,"Google Sans Flex",Roboto,system-ui,sans-serif;
  --r-xl:30px;--r-lg:24px;--r-md:18px;--r-sm:13px;
  --ease:cubic-bezier(.2,.8,.2,1);--spring:cubic-bezier(.34,1.45,.5,1);
  --gap:14px;
}
.pg[data-theme=dark]{
  color-scheme:dark;
  --ink:#f5f6f8;--ink2:#b9bfca;--ink3:#7d8594;
  --glass:rgba(28,31,40,.52);--glass-hi:rgba(255,255,255,.075);--glass-solid:#1c1f28;
  --stroke:rgba(255,255,255,.085);--stroke-hi:rgba(255,255,255,.16);
  --sheen:inset 0 1px 0 rgba(255,255,255,.07);
  --shadow:0 18px 50px -24px rgba(0,0,0,.7);
  --tile:rgba(255,255,255,.055);--tile-press:rgba(255,255,255,.1);
  --track:rgba(255,255,255,.08);
  --good:#5be3a0;--warn:#ffc35c;--bad:#ff7b72;--cool:#6fb8ff;--heat:#ff9b5c;
  --scrim:rgba(5,7,12,.55);
}
.pg[data-theme=light]{
  color-scheme:light;
  --ink:#14161c;--ink2:#4c5260;--ink3:#868c99;
  --glass:rgba(255,255,255,.58);--glass-hi:rgba(255,255,255,.8);--glass-solid:#f6f6f8;
  --stroke:rgba(20,22,30,.07);--stroke-hi:rgba(20,22,30,.12);
  --sheen:inset 0 1px 0 rgba(255,255,255,.9);
  --shadow:0 18px 44px -26px rgba(40,44,70,.35);
  --tile:rgba(255,255,255,.55);--tile-press:rgba(255,255,255,.85);
  --track:rgba(20,22,30,.07);
  --good:#0f9d63;--warn:#c27a00;--bad:#d93a2f;--cool:#1d7fe0;--heat:#e0621a;
  --scrim:rgba(30,34,50,.25);
}
.pg[data-accent=amber]{--accent:#ffb340;--accent-ink:#2a1a00;--glow:255,179,64}
.pg[data-accent=coral]{--accent:#ff7a59;--accent-ink:#2b0d05;--glow:255,122,89}
.pg[data-accent=iris]{--accent:#9b8cff;--accent-ink:#130c3a;--glow:155,140,255}
.pg[data-accent=mint]{--accent:#3fe0b0;--accent-ink:#00281c;--glow:63,224,176}
.pg[data-accent=sky]{--accent:#5cb8ff;--accent-ink:#00213b;--glow:92,184,255}
.pg[data-accent=blue]{--accent:#6b9bff;--accent-ink:#06183d;--glow:107,155,255}
.pg[data-theme=light][data-accent=amber]{--accent:#f59e0b}
.pg[data-theme=light][data-accent=mint]{--accent:#10b981}
.pg[data-theme=light][data-accent=blue]{--accent:#2f6bff}

/* \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 Base \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 */
*{box-sizing:border-box;-webkit-tap-highlight-color:transparent}
.pg{font-family:var(--font);color:var(--ink);background:#0b0d12;font-feature-settings:"cv11","ss01","tnum" 0;-webkit-font-smoothing:antialiased;user-select:none;-webkit-user-select:none;transition:background .6s}
.pg[data-theme=light]{background:#e9e7f0}
button{font:inherit;color:inherit;background:none;border:0;padding:0;cursor:pointer}
svg.i{width:22px;height:22px;fill:none;stroke:currentColor;stroke-width:1.75;stroke-linecap:round;stroke-linejoin:round;flex:none}
.num{font-variant-numeric:tabular-nums}

/* \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 Ambient wallpaper \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 */
.ambient{position:absolute;inset:-10%;z-index:-1;overflow:hidden;transition:filter 1.2s}
.ambient .base{position:absolute;inset:0;background:var(--amb-base);transition:background 1.5s}
.blob{position:absolute;border-radius:50%;filter:blur(90px);opacity:.75;mix-blend-mode:screen;animation:drift 38s var(--ease) infinite alternate;transition:background 1.5s}
.pg[data-theme=light] .blob{mix-blend-mode:normal;opacity:.55}
.b1{width:60vmax;height:60vmax;left:-12vmax;top:-18vmax;background:var(--amb1)}
.b2{width:52vmax;height:52vmax;right:-14vmax;top:8vmax;background:var(--amb2);animation-duration:46s;animation-delay:-12s}
.b3{width:44vmax;height:44vmax;left:28vmax;bottom:-24vmax;background:var(--amb3);animation-duration:52s;animation-delay:-20s}
.grain{position:absolute;inset:0;opacity:.06;background-image:url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='160' height='160'><filter id='n'><feTurbulence baseFrequency='.85' numOctaves='2' stitchTiles='stitch'/></filter><rect width='100%' height='100%' filter='url(%23n)'/></svg>")}
@keyframes drift{0%{transform:translate(0,0) scale(1)}50%{transform:translate(4vmax,3vmax) scale(1.08)}100%{transform:translate(-3vmax,5vmax) scale(.95)}}
.pg[data-phase=night]{--amb-base:#07080f;--amb1:#1b1f4d;--amb2:#3a1d4a;--amb3:#0d2c3d}
.pg[data-phase=dawn]{--amb-base:#0f0d16;--amb1:#5a2c4a;--amb2:#a2552f;--amb3:#26365e}
.pg[data-phase=day]{--amb-base:#0c1118;--amb1:#1d3e63;--amb2:#24534f;--amb3:#3b3566}
.pg[data-phase=dusk]{--amb-base:#0d0b14;--amb1:#4b2457;--amb2:#8a3b2c;--amb3:#1f2b55}
.pg[data-theme=light][data-phase=night]{--amb-base:#dfe0ee;--amb1:#b8bdf0;--amb2:#dcc0e8;--amb3:#b9dbe6}
.pg[data-theme=light][data-phase=dawn]{--amb-base:#f1e9ee;--amb1:#f6c4c9;--amb2:#ffd9a8;--amb3:#c9d3f2}
.pg[data-theme=light][data-phase=day]{--amb-base:#eaf0f6;--amb1:#bcd9f7;--amb2:#c7ecdf;--amb3:#dad4fb}
.pg[data-theme=light][data-phase=dusk]{--amb-base:#f0e8f0;--amb1:#e5c3ee;--amb2:#ffcfb5;--amb3:#c8d0f4}
.pg[data-wall=solid] .blob{display:none}

/* \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 Shell \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 */
.app{position:absolute;inset:0;display:grid;grid-template-columns:92px 1fr}
.rail{display:flex;flex-direction:column;align-items:center;gap:6px;padding:18px 0 16px;position:relative;z-index:5}
.logo{width:46px;height:46px;border-radius:15px;display:grid;place-items:center;margin-bottom:14px;background:var(--glass);border:1px solid var(--stroke);box-shadow:var(--sheen);backdrop-filter:blur(30px) saturate(1.6);-webkit-backdrop-filter:blur(30px) saturate(1.6)}
.logo b{font-size:12.5px;font-weight:700;letter-spacing:.02em;border:1.6px solid currentColor;border-radius:5px;width:26px;height:26px;display:grid;place-items:center}
.navbtn{position:relative;width:72px;padding:9px 0 7px;border-radius:20px;display:grid;justify-items:center;gap:4px;color:var(--ink3);font-size:11px;font-weight:550;letter-spacing:.01em;transition:color .25s}
.navbtn .pill{width:56px;height:32px;border-radius:16px;display:grid;place-items:center;transition:background .35s var(--ease),transform .35s var(--spring)}
.navbtn:active .pill{transform:scale(.9)}
.navbtn[aria-current=page]{color:var(--ink)}
.navbtn[aria-current=page] .pill{background:rgba(var(--glow),.2);color:var(--accent)}
.navbtn .dot{position:absolute;top:8px;right:14px;width:8px;height:8px;border-radius:50%;background:var(--bad);box-shadow:0 0 0 2px #0b0d12}
.rail .spacer{flex:1}
main{position:relative;padding:18px 20px 18px 4px;min-height:0;overflow:hidden}
#view{height:100%}
.view{height:100%;animation:viewin .45s var(--ease) both}
@keyframes viewin{from{opacity:0;transform:translateY(10px) scale(.995)}to{opacity:1;transform:none}}
.scroll{height:100%;overflow-y:auto;overflow-x:hidden;scrollbar-width:none;padding-bottom:20px;-webkit-mask-image:linear-gradient(#000 calc(100% - 30px),transparent)}
.scroll::-webkit-scrollbar{display:none}

/* Surfaces */
.card{position:relative;background:var(--glass);border:1px solid var(--stroke);border-radius:var(--r-xl);box-shadow:var(--sheen),var(--shadow);backdrop-filter:blur(34px) saturate(1.7);-webkit-backdrop-filter:blur(34px) saturate(1.7);padding:20px;min-height:0}
.card-h{display:flex;align-items:center;gap:10px;margin-bottom:14px}
.card-h h3{margin:0;font-size:15px;font-weight:600;letter-spacing:-.005em}
.card-h .sub{color:var(--ink3);font-size:13px;font-weight:500}
.card-h .end{margin-left:auto;display:flex;gap:8px;align-items:center}
.eyebrow{font-size:11.5px;font-weight:600;letter-spacing:.09em;text-transform:uppercase;color:var(--ink3)}
.chip{display:inline-flex;align-items:center;gap:7px;height:34px;padding:0 14px;border-radius:17px;background:var(--tile);border:1px solid var(--stroke);font-size:13px;font-weight:550;white-space:nowrap;transition:transform .3s var(--spring),background .2s}
.chip:active{transform:scale(.95)}
.chip svg.i{width:17px;height:17px}
.chip.accent{background:var(--accent);color:var(--accent-ink);border-color:transparent}
.chip.ghost{background:transparent}
.iconbtn{width:44px;height:44px;border-radius:50%;display:grid;place-items:center;background:var(--tile);border:1px solid var(--stroke);transition:transform .3s var(--spring),background .2s}
.iconbtn:active{transform:scale(.9);background:var(--tile-press)}
.iconbtn.sm{width:36px;height:36px}.iconbtn.sm svg.i{width:18px;height:18px}
.page-h{display:flex;align-items:flex-end;gap:16px;margin:4px 4px 16px}
.page-h h1{margin:0;font-size:34px;font-weight:650;letter-spacing:-.03em;line-height:1}
.page-h .sub{color:var(--ink2);font-size:15px;font-weight:500;padding-bottom:3px}
.page-h .end{margin-left:auto;display:flex;gap:8px}
.seg{display:inline-flex;padding:4px;border-radius:16px;background:var(--track);gap:2px}
.seg button{height:34px;padding:0 15px;border-radius:12px;font-size:13px;font-weight:600;color:var(--ink2);display:flex;align-items:center;gap:6px;transition:background .3s var(--ease),color .2s}
.seg button svg.i{width:16px;height:16px}
.seg button[aria-pressed=true]{background:var(--glass-hi);color:var(--ink);box-shadow:0 2px 10px -4px rgba(0,0,0,.4)}
.pg[data-theme=light] .seg button[aria-pressed=true]{background:#fff}

/* \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 Home \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 */
.home{display:grid;height:100%;grid-template-columns:minmax(300px,.95fr) minmax(420px,1.5fr) minmax(300px,1fr);gap:var(--gap)}
.col{display:flex;flex-direction:column;gap:var(--gap);min-height:0}
.hero{padding:22px 22px 18px}
.clock{font-size:86px;font-weight:300;letter-spacing:-.05em;line-height:.9;display:flex;align-items:baseline;gap:8px}
.clock small{font-size:20px;font-weight:500;letter-spacing:0;color:var(--ink2)}
.greet{margin-top:10px;font-size:19px;font-weight:600;letter-spacing:-.01em}
.date{color:var(--ink2);font-size:14px;font-weight:500;margin-top:3px}
.alarm{display:flex;align-items:center;gap:12px;padding:12px 14px;margin-top:12px;border-radius:var(--r-md);background:var(--tile);border:1px solid var(--stroke)}
.alarm .ic{width:36px;height:36px;border-radius:12px;display:grid;place-items:center;background:rgba(var(--glow),.16);color:var(--accent)}
.alarm b{display:block;font-size:15px;font-weight:600}
.alarm span{font-size:12.5px;color:var(--ink2)}

.people{display:flex;gap:8px}
.av{--c:#888;position:relative;width:44px;height:44px;border-radius:50%;display:grid;place-items:center;font-size:15px;font-weight:650;color:#fff;background:linear-gradient(140deg,var(--c),color-mix(in srgb,var(--c) 55%,#000));box-shadow:0 0 0 2.5px var(--good)}
.av.away{box-shadow:0 0 0 2px var(--stroke-hi);filter:saturate(.25) brightness(.7)}
.av i{position:absolute;bottom:-1px;right:-1px;width:14px;height:14px;border-radius:50%;background:var(--good);border:2.5px solid #14161e}
.av.away i{background:var(--ink3)}
.agenda{display:flex;flex-direction:column;gap:2px;overflow:hidden}
.ev{display:grid;grid-template-columns:4px minmax(0,1fr) auto;gap:12px;align-items:center;padding:9px 4px}
.ev .bar{width:4px;align-self:stretch;border-radius:3px;background:var(--c)}
.ev b{font-size:14.5px;font-weight:600;display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ev span{font-size:12.5px;color:var(--ink2)}
.ev .when{font-size:12.5px;color:var(--ink2);text-align:right;white-space:nowrap;font-weight:550}
.ev .when.now{color:var(--accent)}

/* Room panel */
.roomcard{display:flex;flex-direction:column;flex:1}
.room-h{display:flex;align-items:center;gap:12px;margin-bottom:16px}
.room-h h2{margin:0;font-size:22px;font-weight:650;letter-spacing:-.02em}
.room-h .meta{display:flex;gap:14px;color:var(--ink2);font-size:13.5px;font-weight:550;margin-top:3px}
.room-h .meta span{display:inline-flex;align-items:center;gap:4px}
.room-h .meta svg.i{width:15px;height:15px}
.room-h .end{margin-left:auto;display:flex;gap:8px}
.tiles{display:grid;grid-template-columns:repeat(2,1fr);gap:12px}
.roomcard .tiles{grid-auto-rows:minmax(118px,138px)}
.rscenes{display:flex;gap:8px;margin-top:auto;padding-top:14px;flex-wrap:wrap}
.rscenes .chip{height:40px;padding:0 16px;border-radius:20px}
.rscenes .chip.on{background:rgba(var(--glow),.2);border-color:rgba(var(--glow),.5);color:var(--accent)}
.tiles.three{grid-template-columns:repeat(3,1fr)}

/* Device tile \u2014 the tile IS the slider */
.tile{--v:0;position:relative;overflow:hidden;min-height:118px;border-radius:var(--r-lg);background:var(--tile);border:1px solid var(--stroke);padding:16px;display:flex;flex-direction:column;justify-content:space-between;text-align:left;touch-action:pan-y;transition:transform .35s var(--spring),border-color .3s,background .3s;isolation:isolate}
.tile .fill{position:absolute;inset:0;z-index:-1;transform-origin:left;transform:scaleX(var(--v));background:linear-gradient(90deg,rgba(var(--tglow,var(--glow)),.55),rgba(var(--tglow,var(--glow)),.85));opacity:0;transition:transform .45s var(--ease),opacity .3s}
.tile.on .fill{opacity:1}
.tile.dragging .fill{transition:none}
.tile .top{display:flex;align-items:center;justify-content:space-between}
.tile .ic{width:42px;height:42px;border-radius:50%;display:grid;place-items:center;background:var(--track);transition:background .3s,color .3s}
.tile.on .ic{background:rgba(255,255,255,.92);color:rgb(var(--tglow,var(--glow)))}
.tile .pct{font-size:22px;font-weight:600;letter-spacing:-.02em;opacity:0;transition:opacity .3s}
.tile.on .pct{opacity:1}
.tile b{display:block;font-size:15px;font-weight:600;letter-spacing:-.005em;margin-top:12px}
.tile small{display:block;font-size:12.5px;font-weight:550;color:var(--ink2);margin-top:2px}
.pg[data-theme=dark] .tile.on small{color:rgba(255,255,255,.82)}
.pg[data-theme=light] .tile.on{color:#1d1406}
.pg[data-theme=light] .tile.on small{color:rgba(29,20,6,.7)}
.tile.on{border-color:rgba(var(--tglow,var(--glow)),.5)}
.tile.fan .pct{font-size:15px;font-weight:650}
.tile.fan.on .ic svg{animation:spin calc(2.4s / var(--spd,1)) linear infinite}
@keyframes spin{to{transform:rotate(360deg)}}
.tile.compact{min-height:86px;flex-direction:row;align-items:center;justify-content:flex-start;gap:12px}
.tile.compact b{margin:0}
.tile.compact .top{display:contents}
.tile.compact .pct{margin-left:auto;font-size:17px}
.tile.unavail,.sc.unavail{opacity:.42}
.sc small{display:block;font-size:11.5px;font-weight:550;color:var(--ink3)}
.kids{display:flex;gap:8px;flex-wrap:wrap}
.kids .chip{height:42px;padding:0 16px}
.kids .chip.on{background:rgba(var(--glow),.2);border-color:rgba(var(--glow),.5);color:var(--accent)}

/* Climate strip */
.cstrip{display:flex;align-items:center;gap:12px;margin-top:12px;padding:10px 10px 10px 12px;border-radius:var(--r-lg);background:var(--tile);border:1px solid var(--stroke)}
.cstrip .ic{width:40px;height:40px;border-radius:13px;display:grid;place-items:center;background:var(--track)}
.cstrip b{font-size:15px;font-weight:600;display:block}
.cstrip span{font-size:12.5px;color:var(--ink2)}
.cstrip .end{margin-left:auto;display:flex;align-items:center;gap:6px}
/* Now playing */
.np{display:grid;grid-template-columns:76px 1fr auto;gap:14px;align-items:center;margin-top:12px;padding:12px;border-radius:var(--r-lg);background:var(--tile);border:1px solid var(--stroke)}
.art{width:76px;height:76px;border-radius:16px;background:var(--art);box-shadow:0 10px 30px -12px var(--artglow,#000);position:relative;overflow:hidden}
.art::after{content:"";position:absolute;inset:0;background:radial-gradient(circle at 30% 25%,rgba(255,255,255,.35),transparent 55%)}
.np b{font-size:15px;font-weight:600;display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.np span{font-size:13px;color:var(--ink2);display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.np .src{display:flex;align-items:center;gap:5px;font-size:11.5px;font-weight:600;color:var(--accent);margin-bottom:3px;letter-spacing:.02em}
.np .src svg.i{width:13px;height:13px}
.prog{height:4px;border-radius:2px;background:var(--track);margin-top:9px;overflow:hidden}
.prog i{display:block;height:100%;width:var(--p);background:var(--ink);border-radius:2px;transition:width 1s linear}
.np .ctl{display:flex;gap:6px;align-items:center}
.np :is(.art,.np-info)[data-act]{cursor:pointer}
.np .np-power{margin-right:6px}
.sheet .sheet-player{position:relative;isolation:isolate;min-height:0;padding:18px;border-radius:var(--r-lg);background:var(--tile)}
.pg .sheet .sheet-player>.eyebrow{display:none!important}
.playbtn{width:52px;height:52px;border-radius:50%;display:grid;place-items:center;background:var(--ink);color:var(--glass-solid);transition:transform .3s var(--spring)}
.playbtn:active{transform:scale(.9)}
.playbtn svg.i{width:22px;height:22px;stroke:none}

/* Status / attention */
.status{display:flex;flex-direction:column;gap:8px}
.alert{display:flex;align-items:center;gap:12px;padding:10px 10px 10px 12px;border-radius:var(--r-md);background:var(--tile);border:1px solid var(--stroke);animation:viewin .4s var(--ease) both}
.alert .ic{width:36px;height:36px;border-radius:12px;display:grid;place-items:center;flex:none}
.alert .ic svg.i{width:19px;height:19px}
.alert.warn .ic{background:color-mix(in srgb,var(--warn) 18%,transparent);color:var(--warn)}
.alert.bad .ic{background:color-mix(in srgb,var(--bad) 18%,transparent);color:var(--bad)}
.alert.ok .ic{background:color-mix(in srgb,var(--good) 18%,transparent);color:var(--good)}
.alert b{font-size:14px;font-weight:600;display:block}
.alert span{font-size:12.5px;color:var(--ink2)}
.alert .chip{margin-left:auto;height:32px}
.allgood{display:flex;align-items:center;gap:12px;padding:6px 2px}
.allgood .ic{width:40px;height:40px;border-radius:14px;display:grid;place-items:center;background:color-mix(in srgb,var(--good) 18%,transparent);color:var(--good)}

/* Shortcuts */
.shortcuts{display:grid;grid-template-columns:repeat(2,1fr);gap:9px}
.sc{display:flex;flex-direction:column;align-items:flex-start;justify-content:space-between;gap:8px;min-height:84px;padding:11px 12px;line-height:1.2;border-radius:var(--r-md);background:var(--tile);border:1px solid var(--stroke);font-size:14px;font-weight:600;text-align:left;transition:transform .35s var(--spring),background .3s,color .3s;position:relative;overflow:hidden}
.sc .ic{width:38px;height:38px;border-radius:12px;display:grid;place-items:center;background:var(--track);flex:none;transition:background .3s,color .3s}
.sc .ic svg.i{width:19px;height:19px}
.sc.on{background:rgba(var(--glow),.22);border-color:rgba(var(--glow),.45)}
.sc.on .ic{background:var(--accent);color:var(--accent-ink)}
.sc.run::after{content:"";position:absolute;inset:0;background:linear-gradient(90deg,transparent,rgba(var(--glow),.35),transparent);animation:sweep 1s var(--ease)}
@keyframes sweep{from{transform:translateX(-100%)}to{transform:translateX(100%)}}
.sc>span:last-child{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
.sc .ic{width:34px;height:34px;border-radius:11px}

/* \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 Rooms \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 */
.floor{margin:6px 4px 22px}
.floor-h{display:flex;align-items:baseline;gap:12px;margin:0 4px 12px}
.floor-h h2{margin:0;font-size:19px;font-weight:650;letter-spacing:-.015em}
.floor-h span{color:var(--ink3);font-size:13px;font-weight:550}
.rooms{display:grid;grid-template-columns:repeat(auto-fill,minmax(232px,1fr));gap:12px}
.rc{position:relative;padding:16px;min-height:132px;border-radius:var(--r-lg);text-align:left;display:flex;flex-direction:column;background:var(--glass);border:1px solid var(--stroke);box-shadow:var(--sheen);backdrop-filter:blur(30px) saturate(1.6);-webkit-backdrop-filter:blur(30px) saturate(1.6);transition:transform .35s var(--spring);overflow:hidden}
.rc.lit::before{content:"";position:absolute;width:180px;height:180px;right:-60px;top:-70px;border-radius:50%;background:radial-gradient(rgba(var(--glow),.42),transparent 65%);pointer-events:none}
.rc .row{display:flex;align-items:center;justify-content:space-between}
.rc .ric{width:40px;height:40px;border-radius:13px;display:grid;place-items:center;background:var(--track)}
.rc.lit .ric{background:rgba(var(--glow),.22);color:var(--accent)}
.rc b{font-size:16px;font-weight:650;margin-top:auto;padding-top:12px;letter-spacing:-.01em}
.rc small{font-size:12.5px;color:var(--ink2);font-weight:550;margin-top:2px}
.rc .temp{font-size:14px;font-weight:600;color:var(--ink2)}
.rc .qt{width:36px;height:36px}
/* Mini: a room is one short row (icon, name and what's on, temperature), so more rooms fit. Item 3's short tiles can build on this. */
.pg[data-layout=mini] .rooms{grid-template-columns:repeat(auto-fill,minmax(200px,1fr));gap:10px}
.pg[data-layout=mini] .rc{display:grid;grid-template-columns:auto minmax(0,1fr) auto;grid-template-areas:"ic b t" "ic s t";column-gap:12px;row-gap:2px;align-items:center;align-content:center;min-height:68px;padding:10px 14px}
.pg[data-layout=mini] .rc .row{display:contents}
.pg[data-layout=mini] .rc .ric{grid-area:ic}
.pg[data-layout=mini] .rc .temp{grid-area:t}
.pg[data-layout=mini] .rc b{grid-area:b;margin:0;padding:0;font-size:15px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.pg[data-layout=mini] .rc small{grid-area:s;margin:0;font-size:12px;line-height:1.3}
.pg[data-tiny] .rc{min-height:60px;padding:8px 12px;column-gap:10px}
.pg[data-tiny] .rc .ric{width:36px;height:36px;border-radius:12px}
/* Room tiles (Settings \u2192 Rooms): short is one row, as on Mini; rows are half a large tile, and a photo tile spans two of them, so a floor stays a clean rectangle. */
.rooms:is([data-tiles=short],[data-tiles=photos]){grid-auto-rows:minmax(60px,auto)}
.rc.short{display:grid;grid-template-columns:auto minmax(0,1fr) auto;grid-template-areas:"ic b t" "ic s t";column-gap:12px;row-gap:2px;align-items:center;align-content:center;min-height:60px;padding:8px 14px}
.rc.short .row{display:contents}.rc.short .ric{grid-area:ic;width:38px;height:38px;border-radius:12px}.rc.short .temp{grid-area:t}
.rc.short b{grid-area:b;margin:0;padding:0;font-size:15px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.rc.short small{grid-area:s;margin:0;font-size:12px;line-height:1.3}
.rc.photo{grid-row:span 2;color:#fff;isolation:isolate}
.rc.photo .rc-ph{position:absolute;inset:0;z-index:-1;background:#333 center/cover no-repeat}
.rc.photo .rc-ph::after{content:"";position:absolute;inset:0;background:linear-gradient(180deg,rgba(0,0,0,.3),rgba(0,0,0,0) 40%,rgba(0,0,0,.72))}
.rc.photo.lit::before{display:none}
.pg .rooms .rc.photo .ric{background:rgba(0,0,0,.45);color:#fff;box-shadow:none;backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px)}.pg .rooms .rc.photo.lit .ric{background:var(--accent);color:#fff}
.rc.photo :is(.temp,small,b){color:#fff;text-shadow:0 1px 3px rgba(0,0,0,.6)}
.rc.photo .rc-open.bad{color:#ff8a80}.rc.photo .rc-open.warn{color:#ffd180}
.pg[data-layout=mini] .rc.photo{display:flex;align-items:stretch;min-height:0;padding:12px 14px}
.pg[data-layout=mini] .rc.photo .row{display:flex}.pg[data-layout=mini] .rc.photo b{margin-top:auto;padding-top:6px}

/* \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 Climate \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 */
.climate{display:grid;grid-template-columns:1fr 1fr 320px;gap:var(--gap);height:calc(100% - 58px)}
.tstat{display:flex;flex-direction:column;align-items:center}
.tstat .dial{width:min(330px,100%);margin:auto}
.tstat .modes{margin-top:14px}
.tstat .card-h{align-self:stretch}
.dial{position:relative;width:min(300px,100%);aspect-ratio:1;margin:4px auto 0}
.dial svg{width:100%;height:100%;overflow:visible}
.dial .center{position:absolute;inset:0;display:grid;place-content:center;text-align:center}
.dial .big{font-size:58px;font-weight:300;letter-spacing:-.04em;line-height:1}
.dial .lbl{font-size:13px;color:var(--ink2);font-weight:550;margin-top:6px}
.dial .act{font-size:12px;font-weight:650;letter-spacing:.08em;text-transform:uppercase;margin-bottom:6px}
.setpts{display:flex;gap:10px;margin-top:6px;width:100%}
.sp{flex:1;display:flex;align-items:center;justify-content:space-between;padding:8px;border-radius:var(--r-md);background:var(--tile);border:1px solid var(--stroke)}
.sp div{text-align:center}
.sp b{font-size:22px;font-weight:600;letter-spacing:-.02em;display:block}
.sp span{font-size:11.5px;font-weight:600;letter-spacing:.06em;text-transform:uppercase}
.sp.heat span{color:var(--heat)}.sp.cool span{color:var(--cool)}
.modes{margin-top:12px}
.roomtemps{display:flex;flex-direction:column;gap:4px}
.rt{display:grid;grid-template-columns:1fr 70px 52px;align-items:center;gap:10px;padding:7px 2px;font-size:14px;font-weight:550}
.rt .bar{height:6px;border-radius:3px;background:var(--track);position:relative}
.rt .bar i{position:absolute;top:-2px;width:10px;height:10px;border-radius:50%;left:var(--x);background:var(--c);transform:translateX(-50%);box-shadow:0 0 10px var(--c)}
.rt b{text-align:right;font-weight:600}
.rt small{color:var(--ink3);font-size:12px;display:block}
.rt.off{color:var(--ink3)}.rt.off .bar{opacity:.5}
.rt-group{display:flex;flex-direction:column;gap:4px}
.rt[data-move]{padding-left:30px;grid-template-columns:1fr 70px 44px}.rt[data-move] .rm{top:50%;left:0;margin-top:-12px}
.rt-floor{font-size:11.5px;font-weight:650;letter-spacing:.08em;text-transform:uppercase;color:var(--ink3);padding:12px 2px 2px}
.rt-floor:first-child{padding-top:0}
/* Thermostat running: a faint wash of the heat or cool color over the card's usual background. */
.tstat.running-heat{background-image:linear-gradient(color-mix(in srgb,var(--heat) 13%,transparent),color-mix(in srgb,var(--heat) 7%,transparent));border-color:color-mix(in srgb,var(--heat) 30%,var(--stroke))}
.tstat.running-cool{background-image:linear-gradient(color-mix(in srgb,var(--cool) 13%,transparent),color-mix(in srgb,var(--cool) 7%,transparent));border-color:color-mix(in srgb,var(--cool) 30%,var(--stroke))}

/* \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 Media \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 */
.media{display:grid;grid-template-columns:1.35fr 1fr;gap:var(--gap);height:calc(100% - 58px)}
.bigplayer .scrub{margin-top:auto}
.bigplayer{display:flex;flex-direction:column;overflow:hidden}
.bigplayer .bg{position:absolute;inset:0;border-radius:inherit;background:var(--art);opacity:.35;filter:blur(60px) saturate(1.4);z-index:-1;transform:scale(1.3)}
.bigplayer .art{width:230px;height:230px;border-radius:28px;flex:none}
.bp-top{display:flex;gap:26px;align-items:flex-end;margin-top:14px}
.bp-top .meta{padding-bottom:6px;min-width:0}
.groups{display:flex;gap:8px;flex-wrap:wrap;margin-top:16px}
.bigplayer h2{margin:0;font-size:26px;font-weight:650;letter-spacing:-.02em}
.bigplayer .artist{color:var(--ink2);font-size:16px;font-weight:550;margin-top:4px}
.scrub{display:grid;grid-template-columns:auto 1fr auto;gap:12px;align-items:center;margin-top:20px;font-size:12px;color:var(--ink2);font-weight:550}
.scrub .prog{margin:0;height:6px;border-radius:3px}
.transport{display:flex;align-items:center;justify-content:center;gap:22px;margin-top:14px}
.transport .playbtn{width:66px;height:66px}
.transport .playbtn svg.i{width:26px;height:26px}
.vol{display:flex;align-items:center;gap:12px;margin-top:auto;padding-top:14px}
.hslider{--v:.5;position:relative;flex:1;height:40px;border-radius:20px;background:var(--track);overflow:hidden;touch-action:none;cursor:pointer}
.hslider i{position:absolute;inset:0;transform-origin:left;transform:scaleX(var(--v));background:var(--ink);opacity:.9;border-radius:20px}
.hslider.dragging i{transition:none}
.players{display:flex;flex-direction:column;gap:10px}
.player{display:grid;grid-template-columns:52px 1fr auto;gap:12px;align-items:center;padding:10px;border-radius:var(--r-md);background:var(--tile);border:1px solid var(--stroke);text-align:left;transition:transform .35s var(--spring)}
.player.sel{border-color:rgba(var(--glow),.55);background:rgba(var(--glow),.12)}
.player .art{width:52px;height:52px;border-radius:12px}
.player .art.off{background:var(--track)!important;box-shadow:none;display:grid;place-items:center;color:var(--ink3)}
.player .art.off::after{display:none}
.player b{font-size:14.5px;font-weight:600;display:block}
.player>div span{font-size:12.5px;color:var(--ink2);display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.eq{display:inline-flex;gap:2px;align-items:flex-end;height:14px;margin-right:4px}
.eq i{width:3px;background:var(--accent);border-radius:1px;animation:eq 1s ease-in-out infinite}
.eq i:nth-child(2){animation-delay:-.3s}.eq i:nth-child(3){animation-delay:-.6s}
@keyframes eq{0%,100%{height:4px}50%{height:14px}}

/* \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 Security \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 */
.security{display:grid;grid-template-columns:1.55fr 1fr;gap:var(--gap);height:calc(100% - 58px)}
.cams{display:grid;grid-template-columns:repeat(2,1fr);grid-template-rows:1.4fr 1fr;gap:10px;height:100%}
.cam{position:relative;border-radius:var(--r-lg);overflow:hidden;background:#111 center/cover;border:1px solid var(--stroke);text-align:left}
.cam:first-child{grid-column:span 2}
.cam .feed{position:absolute;inset:0;background:center/cover;animation:camzoom 30s ease-in-out infinite alternate}
@keyframes camzoom{to{transform:scale(1.06) translate(-1%,1%)}}
.cam::after{content:"";position:absolute;inset:0;background:linear-gradient(transparent 55%,rgba(0,0,0,.65))}
.cam .lbl{position:absolute;left:14px;bottom:12px;z-index:2;color:#fff;font-weight:600;font-size:14.5px}
.cam .lbl small{display:block;font-size:12px;font-weight:500;opacity:.75}
.live{position:absolute;top:12px;left:12px;z-index:2;display:flex;align-items:center;gap:6px;height:24px;padding:0 10px;border-radius:12px;background:rgba(0,0,0,.45);backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);color:#fff;font-size:11px;font-weight:700;letter-spacing:.08em}
.live i{width:7px;height:7px;border-radius:50%;background:#ff4d4d;animation:blink 1.6s infinite}
@keyframes blink{50%{opacity:.25}}
.cam .ts{position:absolute;top:13px;right:14px;z-index:2;color:#fff;font-size:12px;font-weight:600;opacity:.85;font-variant-numeric:tabular-nums}
.sec-hero{display:flex;align-items:center;gap:16px;margin-bottom:16px}
.shield{width:64px;height:64px;border-radius:22px;display:grid;place-items:center}
.shield svg.i{width:32px;height:32px}
.shield.ok{background:color-mix(in srgb,var(--good) 18%,transparent);color:var(--good);box-shadow:0 0 40px -6px color-mix(in srgb,var(--good) 50%,transparent)}
.shield.warn{background:color-mix(in srgb,var(--warn) 18%,transparent);color:var(--warn);box-shadow:0 0 40px -6px color-mix(in srgb,var(--warn) 50%,transparent)}
.sec-hero h2{margin:0;font-size:22px;font-weight:650;letter-spacing:-.02em}
.sec-hero span{color:var(--ink2);font-size:14px;font-weight:500}
.locks{display:flex;flex-direction:column;gap:8px;margin-top:14px}
.lockrow{display:flex;align-items:center;gap:12px;padding:10px 10px 10px 12px;border-radius:var(--r-md);background:var(--tile);border:1px solid var(--stroke)}
.lockrow .ic{width:38px;height:38px;border-radius:12px;display:grid;place-items:center;background:var(--track)}
.lockrow.bad .ic{background:color-mix(in srgb,var(--warn) 18%,transparent);color:var(--warn)}
.lockrow.ok .ic{color:var(--good)}
.lockrow b{font-size:14.5px;font-weight:600;display:block}
.lockrow span{font-size:12.5px;color:var(--ink2)}
.lockrow .chip{margin-left:auto}
.lockrow.busy .chip{opacity:.55;pointer-events:none}

/* \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 Calendar & tasks \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 */
.cal-page{display:flex;flex-direction:column;min-height:0}
.cal-month{height:calc(100% - 4px)}
.cal-h{gap:12px;flex-wrap:wrap}
.cal-h h1{white-space:nowrap}
.cal-leg{display:flex;gap:6px;flex-wrap:wrap;min-width:0}
.cal-leg span{display:inline-flex;align-items:center;gap:6px;font-size:12.5px;font-weight:600;padding:4px 10px;border-radius:99px;background:var(--tile);border:1px solid var(--stroke);color:var(--ink2)}
.cal-leg i{width:8px;height:8px;border-radius:50%;background:var(--c)}
.cm{flex:1;min-height:0;display:flex;flex-direction:column;padding:0;overflow:hidden}
.cm-dow{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));border-bottom:1px solid var(--stroke)}
.cm-dow div{font-size:11px;font-weight:700;letter-spacing:.08em;color:var(--ink3);text-align:center;padding:8px 0;text-transform:uppercase}
.cm-weeks{flex:1;min-height:0;display:flex;flex-direction:column}
.cm-wk{flex:1;min-height:0;position:relative;display:grid;grid-template-columns:repeat(7,minmax(0,1fr));row-gap:2px;align-content:start;border-bottom:1px solid var(--stroke);overflow:hidden}
.cm-wk:last-child{border-bottom:0}
.cm-bg{position:absolute;inset:0;display:grid;grid-template-columns:repeat(7,minmax(0,1fr))}
.cm-day{border-left:1px solid var(--stroke);display:flex;justify-content:center;align-items:flex-start;padding-top:5px;border-radius:0;transition:background .2s}
.cm-day:first-child{border-left:0}
.cm-day:active{background:color-mix(in srgb,var(--ink) 6%,transparent)}
.cm-day.out{background:color-mix(in srgb,var(--ink) 3%,transparent)}
.cm-day.out .cm-n{opacity:.4}
.cm-n{font-size:13px;font-weight:600;color:var(--ink2);width:24px;height:24px;display:grid;place-items:center;border-radius:50%}
.cm-day.today .cm-n{background:var(--accent);color:var(--accent-ink);font-weight:700}
.cm-e,.cm-more{position:relative;z-index:1;margin:0 4px;min-width:0;font-size:12px;line-height:22px;height:22px;border-radius:6px;padding:0 6px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-weight:600;color:var(--ink);text-align:left}
.cm-e.bar{background:var(--c);color:#fff;text-shadow:0 1px 1px rgba(0,0,0,.25)}
.cm-e.bar.from{border-top-left-radius:0;border-bottom-left-radius:0;margin-left:0}
.cm-e.bar.on{border-top-right-radius:0;border-bottom-right-radius:0;margin-right:0}
.cm-e.timed{display:flex;align-items:center;gap:5px;padding:0 4px}
.cm-e.timed:active{background:color-mix(in srgb,var(--c) 18%,transparent)}
.cm-e.timed i{flex:none;width:7px;height:7px;border-radius:50%;background:var(--c)}
.cm-e.timed small{flex:none;color:var(--ink2);font-weight:550;font-size:11.5px}
.cm-e.timed span{overflow:hidden;text-overflow:ellipsis}
.cm-e.past{opacity:.5}
.cm-more{color:var(--ink2);font-size:11.5px;font-weight:650}
.cal-list{height:calc(100% - 4px)}
.cl{flex:1;min-height:0;padding:6px 16px}
.cl-day{display:grid;grid-template-columns:48px minmax(0,1fr);gap:12px;padding:10px 0;border-top:1px solid var(--stroke)}
.cl-day:first-child{border-top:0}
.cl-date{display:flex;flex-direction:column;align-items:center;padding-top:4px;line-height:1}
.cl-date small{font-size:10.5px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:var(--ink3)}
.cl-date b{font-size:22px;font-weight:700;margin-top:3px}
.cl-day.today .cl-date small{color:var(--accent)}
.cl-day.today .cl-date b{background:var(--accent);color:var(--accent-ink);width:34px;height:34px;display:grid;place-items:center;border-radius:50%;margin-top:4px;font-size:18px}
.cl-evs{display:flex;flex-direction:column;gap:6px;min-width:0}
.cl-e{display:block;width:100%;text-align:left;padding:9px 12px;border-radius:10px;background:color-mix(in srgb,var(--c) 16%,transparent);border-left:4px solid var(--c);min-width:0;line-height:1.3}
.cl-e.bar{background:var(--c);border-left-color:transparent;color:#fff}
.cl-e b{display:block;font-size:14.5px;font-weight:650;color:var(--ink);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.cl-e>span{display:block;font-size:12.5px;color:var(--ink2);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;margin-top:2px}
.cl-e.bar b{color:#fff}.cl-e.bar>span{color:rgba(255,255,255,.88)}
.cl-e.past{opacity:.5}
.cl-e .cl-prog{height:3px;border-radius:2px;background:color-mix(in srgb,var(--c) 30%,transparent);margin-top:6px;overflow:hidden}
.cl-prog i{display:block;height:100%;background:var(--c)}
.cl-none{font-size:13px;color:var(--ink3);padding:8px 0}
.cal-day-list{max-height:min(60vh,520px);overflow:auto}
.ce-h .ce-sw{flex:none;width:14px;height:14px;border-radius:4px;background:var(--c);margin:0 4px}
.ce-body{display:flex;flex-direction:column;gap:12px;padding:2px 4px 6px}
.ce-line{display:flex;align-items:center;gap:12px;font-size:15px;font-weight:550}
.ce-line>svg.i{flex:none;width:20px;height:20px;color:var(--ink2)}
.ce-line .cal-dot{display:inline-block;width:9px;height:9px;border-radius:50%;background:var(--c);margin-right:8px}
.ce-desc{margin:4px 0 0;font-size:14px;line-height:1.5;color:var(--ink2);white-space:pre-wrap;overflow-wrap:anywhere;max-height:40vh;overflow:auto}
.tasks{display:grid;grid-template-columns:repeat(3,1fr);gap:var(--gap);height:calc(100% - 58px)}
.task{display:flex;align-items:center;gap:12px;padding:11px 8px;border-radius:14px;text-align:left;width:100%;font-size:14.5px;font-weight:550;transition:opacity .3s}
.task .box{width:24px;height:24px;border-radius:8px;border:2px solid var(--ink3);display:grid;place-items:center;flex:none;transition:all .3s var(--spring)}
.task .box svg.i{width:15px;height:15px;stroke-width:3;opacity:0;transform:scale(.4);transition:all .3s var(--spring)}
.task.done{opacity:.5}
.task.done .t{text-decoration:line-through}
.task.done .box{background:var(--accent);border-color:var(--accent);color:var(--accent-ink)}
.task.done .box svg.i{opacity:1;transform:none}
.task .who{margin-left:auto;width:26px;height:26px;font-size:11px;box-shadow:none}
.task small{display:block;font-size:12px;color:var(--ink3);font-weight:500}

/* \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 Settings \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 */
.settings{display:grid;grid-template-columns:1fr 1fr;gap:var(--gap);align-content:start}
.set-row{display:flex;align-items:center;gap:12px;padding:12px 0;border-top:1px solid var(--stroke)}
.set-row:first-of-type{border-top:0}
.set-row b{font-size:14.5px;font-weight:600;display:block}
.set-row span{font-size:12.5px;color:var(--ink2)}
.set-row .end{margin-left:auto}
.swatches{display:flex;gap:10px}
.swatches button{width:34px;height:34px;border-radius:50%;background:var(--c);box-shadow:inset 0 0 0 2px rgba(255,255,255,.18);transition:transform .3s var(--spring)}
.swatches button[aria-pressed=true]{box-shadow:0 0 0 3px var(--glass-solid),0 0 0 5px var(--c)}
input[type=range]{accent-color:var(--accent);width:220px}

.settings .wide{grid-column:span 2}
.sc-card{display:flex;flex-direction:column}
.sc-card .shortcuts{overflow-y:auto;scrollbar-width:none;margin:-4px;padding:4px;align-content:start}
.sc.add{border:1.5px dashed var(--stroke-hi);background:transparent;color:var(--ink2)}
.sc.add .ic{background:rgba(var(--glow),.16);color:var(--accent)}
.sc.add.first{grid-column:span 2;min-height:130px;align-items:center;justify-content:center;text-align:center;font-size:16px}
.sc.add.first small{display:block;font-size:12.5px;color:var(--ink3);font-weight:500;margin-top:4px}
.sc.wiggle{animation:wig .32s ease-in-out infinite alternate;overflow:visible}
.sc.wiggle:nth-child(2n){animation-delay:-.16s}
@keyframes wig{from{transform:rotate(-.9deg)}to{transform:rotate(.9deg)}}
.sc .rm{position:absolute;top:-7px;left:-7px;width:24px;height:24px;border-radius:50%;background:var(--bad);color:#fff;display:grid;place-items:center;z-index:2;box-shadow:0 2px 8px rgba(0,0,0,.4)}
.sc .rm svg.i{width:14px;height:14px;stroke-width:3}
.picker-tabs{margin-bottom:14px}
.picker{display:grid;grid-template-columns:repeat(2,1fr);gap:8px;max-height:380px;overflow:auto;scrollbar-width:none}
.pick{display:flex;align-items:center;gap:12px;padding:10px 12px;border-radius:var(--r-md);background:var(--tile);border:1px solid var(--stroke);text-align:left;transition:transform .3s var(--spring)}
.pick .ic{width:38px;height:38px;border-radius:12px;display:grid;place-items:center;background:var(--track);flex:none}
.pick b{display:block;font-size:14px;font-weight:600}
.pick small{display:block;font-size:11.5px;color:var(--ink3);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:220px}
.pick .st{margin-left:auto;width:28px;height:28px;border-radius:50%;display:grid;place-items:center;border:1.5px solid var(--stroke-hi);flex:none}
.pick .st svg.i{width:15px;height:15px;stroke-width:2.6}
.pick.sel{border-color:rgba(var(--glow),.5);background:rgba(var(--glow),.1)}
.pick.sel .st{background:var(--accent);border-color:var(--accent);color:var(--accent-ink)}
.pick.sel .ic{color:var(--accent)}
select.sel{appearance:none;-webkit-appearance:none;height:44px;min-width:240px;padding:0 40px 0 16px;border-radius:14px;border:1px solid var(--stroke-hi);background:var(--tile) url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' width='18' height='18' fill='none' stroke='%23999' stroke-width='2'><path d='m6 9 6 6 6-6'/></svg>") no-repeat right 14px center;color:var(--ink);font:600 15px var(--font)}
select.sel option,select.sel optgroup{background:var(--glass-solid);color:var(--ink)}
.switch{width:56px;height:32px;border-radius:16px;background:var(--track);position:relative;transition:background .3s;border:1px solid var(--stroke)}
.switch i{position:absolute;top:3px;left:3px;width:24px;height:24px;border-radius:50%;background:#fff;box-shadow:0 2px 6px rgba(0,0,0,.3);transition:transform .35s var(--spring)}
.switch.on{background:var(--accent)}.switch.on i{transform:translateX(24px)}
.presets{display:flex;gap:8px;flex-wrap:wrap;justify-content:flex-end}
.togs{display:flex;gap:8px;flex-wrap:wrap}
.chip.tog{height:40px;color:var(--ink2)}
.chip.tog.on{background:rgba(var(--glow),.16);border-color:rgba(var(--glow),.5);color:var(--ink)}
.chip.tog svg.ck{width:15px;height:15px;color:var(--accent);stroke-width:2.6}
.chip.tog small{font-size:11px;color:var(--accent);font-weight:700;text-transform:uppercase;letter-spacing:.05em}
.chip.tog:disabled{opacity:1;cursor:default}
.rgroup{display:grid;grid-template-columns:90px 1fr;gap:10px;align-items:start;margin-bottom:10px}
.rgroup>span{font-size:13px;color:var(--ink3);font-weight:600;padding-top:11px}
.link{color:var(--accent);font-weight:700;text-transform:none;letter-spacing:0;font-size:12px;margin-left:6px}
.note{display:flex;gap:8px;align-items:center;font-size:13px;color:var(--warn);margin:6px 0}
.note svg.i{width:16px;height:16px}
.lockscreen{max-width:440px;margin:90px auto 0;text-align:center;padding:40px 30px}
.lockscreen h2{margin:0;font-size:24px;letter-spacing:-.02em}
.lockscreen p{color:var(--ink2);margin:8px 0 24px}
.lockscreen .hint{font-size:12px;color:var(--ink3);margin:16px 0 0}
.pin-dots{display:flex;gap:14px;justify-content:center;margin:6px 0 22px}
.pin-dots i{width:14px;height:14px;border-radius:50%;border:2px solid var(--ink3);transition:all .2s}
.pin-dots i.f{background:var(--accent);border-color:var(--accent)}
.pin-dots.shake{animation:shake .4s}
@keyframes shake{25%{transform:translateX(-10px)}75%{transform:translateX(10px)}}
.keypad{display:grid;grid-template-columns:repeat(3,76px);gap:14px;justify-content:center}
.keypad button{height:76px;border-radius:50%;background:var(--tile);border:1px solid var(--stroke);font-size:26px;font-weight:500;transition:transform .25s var(--spring)}
.keypad button:active{transform:scale(.9);background:var(--tile-press)}
.sheet.pin{width:420px;text-align:center}
/* \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 Sheets, toasts, overlays \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500 */
.scrim{position:absolute;inset:0;z-index:40;background:var(--scrim);backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);animation:fade .3s both}
.scrim.out{animation:fade .25s reverse both}
@keyframes fade{from{opacity:0}}
.sheet{position:absolute;z-index:41;left:50%;top:50%;width:min(760px,calc(100% - 80px));max-height:calc(100% - 60px);overflow:auto;transform:translate(-50%,-50%);border-radius:34px;padding:26px;background:var(--glass);border:1px solid var(--stroke-hi);box-shadow:var(--sheen),0 40px 100px -30px rgba(0,0,0,.7);backdrop-filter:blur(50px) saturate(1.8);-webkit-backdrop-filter:blur(50px) saturate(1.8);animation:pop .45s var(--spring) both;scrollbar-width:none}
.pg[data-theme=dark] .sheet{background:rgba(30,33,43,.78)}
.pg[data-theme=light] .sheet{background:rgba(250,250,252,.85)}
.sheet.out{animation:popout .22s var(--ease) both}
@keyframes pop{from{opacity:0;transform:translate(-50%,-46%) scale(.94)}}
@keyframes popout{to{opacity:0;transform:translate(-50%,-48%) scale(.97)}}
.sheet-h{display:flex;align-items:center;gap:14px;margin-bottom:18px}
.sheet-h h2{margin:0;font-size:23px;font-weight:650;letter-spacing:-.02em}
.sheet-h span{color:var(--ink2);font-size:14px;font-weight:500}
.sheet-h .end{margin-left:auto}
.light-detail{display:grid;grid-template-columns:150px 1fr;gap:28px;align-items:stretch}
.vslider{--v:.5;position:relative;height:330px;border-radius:40px;background:var(--track);overflow:hidden;touch-action:none;cursor:pointer;border:1px solid var(--stroke)}
.vslider i{position:absolute;inset:0;transform-origin:bottom;transform:scaleY(var(--v));background:linear-gradient(0deg,rgba(var(--tglow,var(--glow)),.95),rgba(var(--tglow,var(--glow)),.65))}
.vslider .val{position:absolute;left:0;right:0;bottom:22px;text-align:center;font-size:28px;font-weight:600;letter-spacing:-.02em;color:#fff;text-shadow:0 1px 10px rgba(0,0,0,.35)}
.vslider svg.i{position:absolute;top:22px;left:50%;margin-left:-14px;width:28px;height:28px;color:#fff;opacity:.9}
.ct-sw{display:grid;grid-template-columns:repeat(5,1fr);gap:10px;margin-top:10px}
.ct-sw button{aspect-ratio:1;border-radius:50%;background:var(--c);box-shadow:inset 0 0 0 1px rgba(0,0,0,.15);transition:transform .3s var(--spring)}
.ct-sw button[aria-pressed=true]{box-shadow:0 0 0 3px var(--glass-solid),0 0 0 5px var(--c);transform:scale(.92)}
.ct-sw button:active{transform:scale(.85)}
.sect-t{font-size:12px;font-weight:650;letter-spacing:.08em;text-transform:uppercase;color:var(--ink3);margin:18px 0 8px}
.sect-t:first-child{margin-top:0}
.gn-list{display:flex;flex-direction:column;gap:8px}
.gn{display:flex;align-items:center;gap:12px;padding:12px 14px;border-radius:var(--r-md);background:var(--tile);border:1px solid var(--stroke);font-size:14.5px;font-weight:550}
.gn .st{width:28px;height:28px;border-radius:50%;display:grid;place-items:center;flex:none}
.gn .st svg.i{width:16px;height:16px;stroke-width:2.4}
.gn.todo .st{background:color-mix(in srgb,var(--warn) 18%,transparent);color:var(--warn)}
.gn.ok .st{background:color-mix(in srgb,var(--good) 18%,transparent);color:var(--good)}
.gn.manual .st{background:color-mix(in srgb,var(--bad) 18%,transparent);color:var(--bad)}
.gn.manual{border-color:color-mix(in srgb,var(--bad) 35%,transparent)}
.gn.busy .st{border:2.5px solid var(--track);border-top-color:var(--accent);animation:spin .8s linear infinite}
.gn>span:last-child{margin-left:auto;font-size:12.5px;color:var(--ink2)}
.sheet-actions{display:flex;justify-content:flex-end;gap:10px;margin-top:20px}
.btn{height:50px;padding:0 24px;border-radius:25px;font-size:15px;font-weight:650;background:var(--tile);border:1px solid var(--stroke);display:inline-flex;align-items:center;gap:8px;transition:transform .3s var(--spring)}
.btn:active{transform:scale(.95)}
.btn.primary{background:var(--accent);color:var(--accent-ink);border-color:transparent}
.btn.danger{background:color-mix(in srgb,var(--bad) 20%,transparent);color:var(--bad)}
.doorbell .cam{height:340px;grid-column:auto}
.room-sheet .tiles{grid-template-columns:repeat(3,1fr)}

#toasts{position:absolute;z-index:60;left:50%;bottom:22px;transform:translateX(-50%);display:flex;flex-direction:column;gap:8px;align-items:center;pointer-events:none}
.toast{pointer-events:auto;display:flex;align-items:center;gap:12px;height:52px;padding:0 8px 0 18px;border-radius:26px;background:rgba(24,26,34,.86);color:#fff;border:1px solid rgba(255,255,255,.1);box-shadow:0 20px 50px -20px #000;backdrop-filter:blur(30px);-webkit-backdrop-filter:blur(30px);font-size:14px;font-weight:550;animation:toastin .5s var(--spring) both}
.toast.out{animation:toastout .3s var(--ease) both}
.toast svg.i{width:18px;height:18px;color:var(--accent)}
.toast button{height:38px;padding:0 14px;border-radius:19px;background:rgba(255,255,255,.12);font-weight:650;font-size:13px}
.toast:not(:has(button)){padding-right:18px}
@keyframes toastin{from{opacity:0;transform:translateY(20px) scale(.9)}}
@keyframes toastout{to{opacity:0;transform:translateY(10px) scale(.95)}}

/* Bedside / night mode */
#night{position:absolute;inset:0;z-index:80;background:#000;display:none;color:#ff9f5a;cursor:pointer}
#night.on{display:grid;place-items:center;animation:fade 1s both}
#night .nclock{font-size:200px;font-weight:200;letter-spacing:-.06em;line-height:1;text-align:center;opacity:.55;font-variant-numeric:tabular-nums}
#night .nsub{text-align:center;font-size:18px;font-weight:500;opacity:.4;margin-top:12px;display:flex;gap:22px;justify-content:center;align-items:center}
#night .nsub svg.i{width:18px;height:18px}
#night .nctl{position:absolute;bottom:40px;left:50%;transform:translateX(-50%);display:flex;gap:14px;opacity:0;transition:opacity .5s}
#night.reveal .nctl{opacity:1}
#night .nctl button{height:54px;padding:0 22px;border-radius:27px;border:1px solid #ff9f5a33;color:#ff9f5a;background:#1a0d05;font-size:15px;font-weight:600;display:flex;gap:8px;align-items:center}
#night .hint{position:absolute;top:30px;width:100%;text-align:center;font-size:13px;opacity:.25}

/* \u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550 Responsive layouts \u2014 chosen from the display's size & shape, not the browser's \u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550\u2550 */
.ui{position:absolute;inset:0;zoom:var(--z,1)}   /* no width or height: percentages already ignore the element's own zoom */
#night{container-type:size}
#night .nclock{font-size:min(200px,34cqh,26cqw)}
.hero-alert{display:none}
.pg:not([data-layout=wide]) .home .col{display:contents}
.a-clock{grid-area:clock}.a-agenda{grid-area:agenda}.a-room{grid-area:room}.a-status{grid-area:status}.a-sc{grid-area:sc}
.pg:not([data-layout=wide]) #view{overflow-y:auto;scrollbar-width:none}
.pg:not([data-layout=wide]) :is(.climate,.media,.security,.cal,.tasks){height:auto}
.pg:not([data-layout=wide]) .card.scroll{max-height:none;height:auto;-webkit-mask-image:none}

/* compact: short landscape (\u22481024\u00d7600) */
[data-layout=compact] .app{grid-template-columns:76px 1fr}
:is([data-layout=compact],[data-layout=mini]) .navbtn{width:58px;font-size:0;gap:0;padding:4px 0}
:is([data-layout=compact],[data-layout=mini]) .navbtn .pill{width:50px;height:42px;border-radius:15px}
:is([data-layout=compact],[data-layout=mini]) .navbtn .dot{top:4px;right:6px}
[data-layout=compact] .home{grid-template-columns:minmax(0,1.5fr) minmax(260px,1fr);grid-template-rows:auto auto 1fr;grid-template-areas:"room clock" "room status" "room sc"}
[data-layout=compact] .a-agenda{display:none!important}
[data-layout=compact] .home{grid-template-rows:auto auto minmax(0,1fr)!important;grid-template-areas:"room clock" "room glance" "room sc"!important}
[data-layout=compact] .a-status{display:none!important}
[data-layout=compact] .hero-alert{display:inline-flex;margin-top:10px;color:var(--warn)}
[data-layout=compact] :is(.rscenes,.greet){display:none}
[data-layout=compact] .a-sc{min-height:0;display:flex;flex-direction:column}
[data-layout=compact] .a-sc .shortcuts{flex:1;min-height:0}
[data-layout=compact] .roomcard .tiles{grid-auto-rows:minmax(92px,110px)}
[data-layout=compact] .tile b{margin-top:8px}
[data-layout=compact] .np{grid-template-columns:56px 1fr auto;padding:8px}
[data-layout=compact] .np .art{width:56px;height:56px}
[data-layout=compact] .np .playbtn{width:44px;height:44px}
[data-layout=compact] .hero{padding:16px 18px}
[data-layout=compact] .clock{font-size:58px}
[data-layout=compact] .greet{font-size:16px;margin-top:6px}
[data-layout=compact] .alarm{margin-top:10px;padding:8px 10px}
[data-layout=compact] .tile{min-height:100px;padding:13px}
[data-layout=compact] .card{padding:16px}
[data-layout=compact] main{padding:12px 14px 12px 0}

/* mini: very short landscape (Echo Show 5 \u2248960\u00d7480 / 640\u00d7320) */
[data-layout=mini] .app{grid-template-columns:64px 1fr}
[data-layout=mini] .rail{padding:8px 0;gap:2px;overflow-y:auto;scrollbar-width:none}
[data-layout=mini] .logo,[data-layout=mini] [data-act=night].navbtn{display:none}
[data-layout=mini] .navbtn .pill{width:46px;height:36px;border-radius:13px}
[data-layout=mini] main{padding:8px 10px 8px 0}
[data-layout=mini]{--gap:8px}
[data-layout=mini] .home{grid-template-columns:minmax(0,1.7fr) minmax(170px,1fr);grid-template-rows:auto minmax(0,1fr);grid-template-areas:"clock glance" "room sc"}
[data-layout=mini] :is(.a-agenda,.a-status){display:none!important}
[data-layout=mini] .date{white-space:nowrap}
[data-layout=mini] .a-room,[data-layout=mini] .a-sc{min-height:0;display:flex;flex-direction:column}
[data-layout=mini] .a-sc .shortcuts{flex:1;min-height:0}
[data-layout=mini] .card{padding:12px;border-radius:20px}
[data-layout=mini] .hero{display:flex;align-items:center;gap:16px;padding:8px 14px}
[data-layout=mini] .clock{font-size:40px}
[data-layout=mini] .clock small{font-size:13px}
[data-layout=mini] .greet{display:none}
[data-layout=mini] .date{margin:0;font-size:13px}
[data-layout=mini] .alarm{display:none}
[data-layout=mini] .hero-alert{display:inline-flex;height:30px;color:var(--warn)}
[data-layout=mini] .room-h{margin-bottom:8px}
[data-layout=mini] .room-h h2{font-size:17px}
[data-layout=mini] :is(.room-h .meta,.room-h .eyebrow,.rscenes,.cstrip,.roomcard .np){display:none}
[data-layout=mini] .roomcard .tiles{grid-template-columns:repeat(auto-fill,minmax(128px,1fr))!important;grid-auto-rows:auto;gap:8px;overflow-y:auto;scrollbar-width:none}
[data-layout=mini] .tile{min-height:72px;padding:10px;border-radius:16px}
[data-layout=mini] .tile .ic{width:32px;height:32px}
[data-layout=mini] .tile .ic svg.i{width:18px;height:18px}
[data-layout=mini] .tile b{font-size:13px;margin-top:6px}
[data-layout=mini] .tile small,[data-layout=mini] .tile .pct{font-size:11.5px}
[data-layout=mini] .tile.fan .pct{font-size:11.5px}
[data-layout=mini] .a-sc .card-h{margin-bottom:8px}
[data-layout=mini] .shortcuts{grid-template-columns:1fr;gap:6px}
[data-layout=mini] .sc{flex-direction:row;align-items:center;justify-content:flex-start;min-height:44px;padding:6px 10px 6px 6px;font-size:13px}
[data-layout=mini] .sc .ic{width:30px;height:30px}
[data-layout=mini] .sc.add.first{grid-column:auto;min-height:80px}
[data-layout=mini] .page-h{margin-bottom:10px}
[data-layout=mini] .page-h h1{font-size:24px}
[data-layout=mini] .page-h .sub{display:none}
[data-layout=mini] .clock{letter-spacing:-.04em}
/* extra-short (\u2264400px tall): single-row tiles */
[data-tiny] .tile{min-height:50px;flex-direction:row;align-items:center;justify-content:flex-start;gap:10px;padding:8px 10px}
[data-tiny] .tile .top{display:contents}
[data-tiny] .tile b{margin:0}
[data-tiny] .tile .pct{order:3;margin-left:auto}
[data-tiny] .tile .cbtn{order:4}
[data-tiny] .tile .pct:empty{display:none}
[data-tiny] .roomcard .tiles{grid-template-columns:repeat(auto-fill,minmax(150px,1fr))!important}
[data-tiny] .hero{padding:4px 12px}
[data-tiny] .clock{font-size:32px}
[data-tiny] .room-h{margin-bottom:6px}
[data-tiny] .room-h .chip{height:30px;padding:0 10px}
[data-tiny] .room-h .iconbtn{width:30px;height:30px}
[data-tiny] .sc{min-height:38px}

/* portrait: vertical tablets & 10" displays */
[data-bar] .app{grid-template-columns:1fr}
[data-bar] .rail{position:absolute;left:14px;right:14px;bottom:14px;flex-direction:row;justify-content:space-around;gap:0;padding:6px;border-radius:30px;background:var(--glass);border:1px solid var(--stroke);box-shadow:var(--sheen),var(--shadow);backdrop-filter:blur(34px) saturate(1.7);-webkit-backdrop-filter:blur(34px) saturate(1.7)}
[data-bar] :is(.rail .logo,.rail .spacer){display:none}
[data-bar] .navbtn{flex:1;width:auto;padding:6px 0 4px}
[data-bar] .navbtn .pill{width:52px;height:30px}
:is([data-layout=portrait],[data-layout=phone]) main{padding:16px 16px 0}
:is([data-layout=portrait],[data-layout=phone]) #view>.view{padding-bottom:110px;height:auto;min-height:100%}
[data-layout=portrait] .home{grid-template-columns:1fr 1fr;grid-template-rows:auto;grid-template-areas:"clock clock" "status status" "room room" "sc agenda"}
[data-layout=phone] .home{grid-template-columns:1fr;grid-template-areas:"clock" "status" "room" "sc" "agenda"}
:is([data-layout=portrait],[data-layout=phone]) .home{height:auto}
[data-layout=portrait] .roomcard .tiles{grid-template-columns:repeat(3,1fr)!important}
[data-layout=phone] .roomcard .tiles{grid-template-columns:repeat(2,1fr)!important}
:is([data-layout=portrait],[data-layout=phone]) .a-agenda{min-height:300px}
[data-layout=phone] .navbtn{font-size:0;gap:0}
[data-layout=phone] .clock{font-size:64px}
/* other views */
:is([data-layout=portrait],[data-layout=phone]) :is(.media,.security,.tasks,.settings){grid-template-columns:1fr}
:is([data-layout=portrait],[data-layout=phone]) .settings .wide{grid-column:auto}
:is([data-layout=portrait],[data-layout=compact],[data-layout=mini]) .climate{grid-template-columns:1fr 1fr}
:is([data-layout=portrait],[data-layout=compact],[data-layout=mini]) .climate>.card:last-child{grid-column:1/-1}
[data-layout=phone] .climate{grid-template-columns:1fr}
.pg:not([data-layout=wide]) .cams{height:auto;grid-template-rows:none;grid-auto-rows:minmax(170px,auto)}
.pg:not([data-layout=wide]) .cam:first-child{min-height:260px}
[data-layout=mini] .tasks{grid-template-columns:repeat(3,1fr)}
:is([data-layout=portrait],[data-layout=phone]) .bigplayer .art{width:180px;height:180px}
[data-layout=phone] .bp-top{flex-direction:column;align-items:flex-start}
/* sheets on small screens */
.pg:is([data-layout=mini],[data-layout=phone],[data-layout=compact]) .sheet{width:calc(100% - 24px);max-height:calc(100% - 24px);padding:18px;border-radius:26px}
:is([data-layout=mini],[data-layout=phone]) .light-detail{grid-template-columns:110px 1fr;gap:16px}
/* Mini (Echo Show 8 and similar) and tiny: popups sized for the screen, with the page still showing around them. Panels full of controls
   (a light, fan, shade, room, the weather, a history) stay wide; menus, lists and questions are narrower. Full-screen ones keep their own size. */
.pg[data-layout=mini] #sheet-root .sheet{width:min(560px,calc(100% - 96px));max-height:calc(100% - 40px);padding:16px 18px;border-radius:24px}
.pg[data-layout=mini] #sheet-root .sheet:is(.s-light,.s-fan,.s-cover,.s-room,.s-history,.s-group,.s-players,.s-add-players,.s-found,.s-picker,.s-media-pick,.s-player,.s-state-history){width:min(720px,calc(100% - 64px))}
.pg[data-layout=mini] .sheet-h{gap:12px;margin-bottom:14px}
.pg[data-layout=mini] .sheet-h h2{font-size:20px}
.pg[data-layout=mini] .sheet-h span{font-size:13px}
.pg[data-layout=mini] .sheet-h .iconbtn{width:40px;height:40px}
.pg[data-tiny] #sheet-root .sheet{width:min(520px,calc(100% - 56px));max-height:calc(100% - 20px);padding:12px 14px;border-radius:20px}
.pg[data-tiny] #sheet-root .sheet:is(.s-light,.s-fan,.s-cover,.s-room,.s-history,.s-group,.s-players,.s-add-players,.s-found,.s-picker,.s-media-pick,.s-player,.s-state-history){width:calc(100% - 28px)}
.pg[data-tiny] .sheet-h{margin-bottom:10px}
.pg[data-tiny] .sheet-h h2{font-size:18px}
.pg[data-tiny] .sheet-h .iconbtn{width:36px;height:36px}
.pg[data-tiny] .light-detail{grid-template-columns:96px 1fr;gap:12px}
.pg[data-tiny] .vslider{height:170px}
/* Press-and-hold menus and their steps (rename): a list of rows, so no wider than the rows need, on every layout but the phone's bottom sheet.
   Rows stay at least 44px to tap; the tiny Mini tightens them a little more. */
.pg:not([data-layout=phone]) #sheet-root .sheet.s-item{width:min(520px,calc(100% - 64px))}
.pg[data-layout=mini] #sheet-root .sheet.s-item{width:min(480px,calc(100% - 96px))}
.pg[data-tiny] #sheet-root .sheet.s-item{width:min(460px,calc(100% - 48px))}
.s-item .actions-list{gap:6px}
.s-item .actions-list .gn{padding:10px 12px;min-height:48px}
.s-item .menu-gap{height:4px}
.s-item .menu-id{margin-top:8px}
.pg[data-tiny] .s-item .actions-list{gap:5px}
.pg[data-tiny] .s-item .actions-list .gn{padding:7px 10px;min-height:44px;font-size:14px}
.pg[data-tiny] .s-item .gsw-t small{font-size:12px}
:is([data-layout=mini],[data-layout=phone]) .vslider{height:220px}
:is([data-layout=mini]) .doorbell .cam{height:200px!important}
[data-layout=phone] .picker{grid-template-columns:1fr}
.relayout #view>.view{animation:viewin .45s var(--ease) both}
@media (prefers-reduced-motion:reduce){*{animation-duration:.01s!important;transition-duration:.01s!important}}
`;

// \u2500\u2500 src/ui/phone-styles.js
// The phone layout (Settings \u2192 Layout & Default Page \u2192 Phone, or Auto on a narrow upright screen). Built for the Home Assistant
// Companion app and phone browsers: one column, a five-button bar in thumb reach, panels that rise from the bottom,
// and room for the notch, rounded corners and the gesture bar (safe areas). Same theme, colors and cards as the wall displays.
// Every rule is scoped to [data-layout=phone], so the wall displays are untouched.

const PHONE_CSS = `
.pg[data-layout=phone]{--gap:12px;
  --sat:env(safe-area-inset-top,0px);--sab:env(safe-area-inset-bottom,0px);--sal:env(safe-area-inset-left,0px);--sar:env(safe-area-inset-right,0px)}
/* Nothing wider than the screen: a long name or a select's longest option shrinks or wraps instead of widening the page. */
.pg[data-layout=phone][data-bar] .app{grid-template-columns:minmax(0,1fr)}
.pg[data-layout=phone] :is(#view>.view,.grid,.set-col,.card){min-width:0}
.pg[data-layout=phone] main{padding:12px calc(12px + var(--sar)) 0 calc(12px + var(--sal))}
.pg[data-layout=phone][data-edge-top] main{padding-top:calc(12px + var(--sat))}   /* no Home Assistant header above */
/* The page scrolls inside PG Dash; a fling at either end doesn't drag Home Assistant's page (or pull-to-refresh) along. */
.pg[data-layout=phone] #view{overscroll-behavior:contain;-webkit-overflow-scrolling:touch;scroll-padding-bottom:calc(96px + var(--sab))}
.pg[data-layout=phone] #view>.view{max-width:640px;margin:0 auto;padding-bottom:calc(98px + var(--sab))}
.pg[data-layout=phone] :is(button,.chip,.tile,.sc,[data-act]){touch-action:manipulation;-webkit-touch-callout:none}
.pg[data-layout=phone] .tile{touch-action:pan-y}

/* \u2500\u2500 bottom bar: five buttons with labels, clear of the gesture bar \u2500\u2500 */
.pg[data-layout=phone][data-bar] .rail{left:calc(10px + var(--sal));right:calc(10px + var(--sar));bottom:calc(8px + var(--sab));max-width:560px;margin:0 auto;padding:5px 4px;border-radius:28px}
.pg[data-layout=phone] .navbtn{flex:1 1 0;min-width:0;min-height:56px;padding:5px 0 4px;gap:3px;font-size:11px;font-weight:600;letter-spacing:0;white-space:nowrap}
.pg[data-layout=phone] .navbtn .pill{width:min(56px,100%);height:30px;border-radius:15px}
.pg[data-layout=phone] .navbtn .pill svg.i{width:21px;height:21px}
.pg[data-layout=phone] .navbtn .dot{top:5px;right:calc(50% - 21px)}
.pg[data-layout=phone] .navbtn.bell.alerting .pill{color:var(--bad)}
.pg[data-layout=phone] #toasts{bottom:calc(84px + var(--sab));width:calc(100% - 24px)}
.pg[data-layout=phone] .toast{max-width:100%}
.pg[data-layout=phone] .arrange-bar{bottom:calc(84px + var(--sab))}
.pg[data-layout=phone][data-arranging] #toasts{bottom:calc(150px + var(--sab))}

/* \u2500\u2500 page headers and shared controls: thumb-sized \u2500\u2500 */
.pg[data-layout=phone] .page-h{flex-wrap:wrap;align-items:center;gap:10px;margin:6px 4px 14px}
.pg[data-layout=phone] .page-h h1{font-size:28px}
.pg[data-layout=phone] .page-h .end{margin-left:auto}
.pg[data-layout=phone] .card{padding:16px;border-radius:24px}
.pg[data-layout=phone] .chip{height:38px}
.pg[data-layout=phone] .iconbtn.sm{width:40px;height:40px}
.pg[data-layout=phone] .card-h .chip,.pg[data-layout=phone] .sc-card .card-h .chip{height:34px!important;padding:0 14px!important}
.pg[data-layout=phone] .seg{flex-wrap:wrap;max-width:100%}
.pg[data-layout=phone] .seg button{height:38px;padding:0 13px}
.pg[data-layout=phone] .set-row>div:first-child{min-width:0;flex:1 1 100%}
.pg[data-layout=phone] .layout-row .seg{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));width:100%}
.pg[data-layout=phone] .layout-row .seg button{justify-content:center;padding:0 6px}
.pg[data-layout=phone] .set-row.inline>div:first-child{flex:1 1 0}
.pg[data-layout=phone] .set-row .field{width:100%;max-width:none;height:44px}
.pg[data-layout=phone] .set-row input[type=range]{width:100%}
.pg[data-layout=phone] .settings-v .page-h .syncnote{flex-basis:100%;margin:0;text-align:left;white-space:normal;max-width:100%}

/* \u2500\u2500 Home: greeting, glance, attention, then the controls \u2500\u2500 */
.phone-home{display:flex!important;flex-direction:column;gap:var(--gap)}
/* The page scrolls, so every card keeps its own height. Shrinking (or Shortcuts' flex:1) let a card fall below its content
   when the column got a set height, and the next card drew over it. */
.pg[data-layout=phone] .phone-home>*{flex:none!important}
.ph-head{display:flex;align-items:center;gap:12px;padding:4px 6px 2px}
.ph-hi{flex:1;min-width:0}
.ph-hi h1{margin:0;font-size:25px;font-weight:650;letter-spacing:-.02em;line-height:1.15}
.ph-hi span{display:block;margin-top:3px;color:var(--ink2);font-size:14px;font-weight:500}
.ph-tools{display:flex;align-items:center;gap:8px}
.ph-tools .vmic{margin:0;width:44px;height:44px}
.ph-rows{display:flex;flex-direction:column;gap:8px}
.ph-row{display:flex;align-items:center;gap:12px;width:100%;min-height:58px;padding:8px 12px 8px 8px;border-radius:var(--r-md);background:var(--tile);border:1px solid var(--stroke);text-align:left;color:inherit;font:inherit}
.ph-row .ic{width:38px;height:38px;border-radius:13px;display:grid;place-items:center;flex:none;background:var(--track);color:var(--ink2)}
.ph-row.ph-ok .ic{background:color-mix(in srgb,var(--good) 18%,transparent);color:var(--good)}
.status+.ph-rows,.ph-all+.ph-rows{margin-top:8px}
.ph-row.lit .ic{background:rgba(var(--glow),.18);color:var(--accent)}
.ph-row .t{flex:1;min-width:0}
.ph-row b{display:block;font-size:14.5px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ph-row small{display:block;font-size:12.5px;color:var(--ink2);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ph-row .go{color:var(--ink3);display:grid}
.ph-attn .alert{padding:8px 8px 8px 10px}
.ph-attn .alert>div{min-width:0}
.ph-attn .alert b{font-size:13.5px}
.ph-attn .alert .chip{flex:none;height:36px}
.ph-all{margin-top:10px;width:100%;justify-content:center}
.ph-all svg.i{width:16px;height:16px}
.phone-home>.card{animation-delay:0s!important}
/* shortcuts: two columns of slim rows, icon first */
.phone-home .sc-card .shortcuts{overflow:visible;margin:0;padding:0;gap:8px}
.phone-home .sc{flex-direction:row;align-items:center;justify-content:flex-start;gap:10px;min-height:56px;padding:8px 10px 8px 8px;font-size:13.5px;line-height:1.2}
.phone-home .sc .ic{flex:none;width:36px;height:36px}
.phone-home .sc>span:last-child{min-width:0;overflow:hidden;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical}
.phone-home .sc .cbtn{order:3;margin-left:auto}
.phone-home .sc.add.first{grid-column:1/-1;min-height:64px}
/* this room: shorter tiles, two across */
.phone-home .roomcard .room-h{flex-wrap:wrap;margin-bottom:12px}
.phone-home .roomcard .room-h h2{font-size:20px}
.phone-home .roomcard .tiles{gap:8px;max-height:none!important;overflow:visible}
.phone-home .roomcard .tile{min-height:94px;padding:12px;border-radius:20px}
.phone-home .roomcard .tiles.many .tile{min-height:76px;padding:10px 12px}
.phone-home .roomcard .tile .ic{width:36px;height:36px}
.phone-home .roomcard .tile b{font-size:14px;margin-top:6px}
.phone-home .rscenes{margin-top:10px;display:flex;flex-wrap:wrap;gap:8px}
.phone-home .rscenes:empty{display:none}
.phone-home .a-agenda{min-height:0!important}

/* players: the title gets the full width; transport and Browse on their own row */
.pg[data-layout=phone] .np:not(.multi){grid-template-columns:60px minmax(0,1fr);gap:10px 12px}
.pg[data-layout=phone] .np:not(.multi) .art{width:60px;height:60px;border-radius:14px}
.pg[data-layout=phone] .np:not(.multi) .ctl{grid-column:1/-1;display:grid;grid-template-columns:1fr auto auto auto 1fr;align-items:center;gap:14px}
.pg[data-layout=phone] .np:not(.multi) .ctl>*{grid-row:1}
.pg[data-layout=phone] .np:not(.multi) .ctl .browse-btn{grid-column:1;justify-self:start;margin:0}
.pg[data-layout=phone] .np:not(.multi) .ctl [data-cmd=prev]{grid-column:2}
.pg[data-layout=phone] .np:not(.multi) .ctl .playbtn{grid-column:3}
.pg[data-layout=phone] .np:not(.multi) .ctl [data-cmd=next]{grid-column:4}
.pg[data-layout=phone] .np:not(.multi) .ctl [data-act=mpower]{grid-column:2/5;justify-self:center}
.pg[data-layout=phone] .np.multi{grid-template-columns:52px minmax(0,1fr) auto}

/* \u2500\u2500 service pages \u2500\u2500 */
.pg[data-layout=phone] .rooms{grid-template-columns:repeat(2,minmax(0,1fr));gap:10px}
.pg[data-layout=phone] .rc{min-height:112px;padding:13px;border-radius:20px}
.pg[data-layout=phone] .rc .ric{width:36px;height:36px;border-radius:12px}
.pg[data-layout=phone] .rc b{font-size:15px;padding-top:10px}
.pg[data-layout=phone] .rc small{font-size:12px;line-height:1.3}
.pg[data-layout=phone] .rooms:is([data-tiles=short],[data-tiles=photos]){grid-auto-rows:minmax(56px,auto)}
.pg[data-layout=phone] .rc.short{min-height:56px;padding:8px 11px;column-gap:9px;border-radius:16px}
.pg[data-layout=phone] .rc.short .ric{width:32px;height:32px;border-radius:10px}
.pg[data-layout=phone] .rc.short{grid-template-areas:"ic b t" "ic s s"}
.pg[data-layout=phone] .rc.short b{font-size:14px;padding:0;white-space:normal;line-height:1.2;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2}
.pg[data-layout=phone] .rc.photo{min-height:0}
.pg[data-layout=phone] .sh-row{grid-template-columns:auto minmax(0,1fr);row-gap:2px}.pg[data-layout=phone] .sh-row span{grid-column:2;white-space:normal}
.pg[data-layout=phone] .floor-h{flex-wrap:wrap}
.pg[data-layout=phone] .tstat .dial{width:min(250px,100%);margin-left:auto;margin-right:auto}
.pg[data-layout=phone] .bigplayer .art{width:150px;height:150px}
.pg[data-layout=phone] .cam:first-child{min-height:220px}
.pg[data-layout=phone] .lockrow .chip{flex:none}

/* \u2500\u2500 panels rise from the bottom edge, full width, with a grab handle \u2500\u2500 */
.pg[data-layout=phone] #sheet-root .sheet{left:0;right:0;top:auto;bottom:0;width:auto;max-width:640px;margin:0 auto;max-height:calc(100% - 16px);
  transform:none;border-radius:28px 28px 0 0;border-bottom:0;padding:26px calc(16px + var(--sar)) calc(18px + var(--sab)) calc(16px + var(--sal));
  overscroll-behavior:contain;animation:sheetup .36s var(--ease) both}
.pg[data-layout=phone] #sheet-root .sheet::before{content:"";position:absolute;top:8px;left:50%;width:40px;height:5px;margin-left:-20px;border-radius:3px;background:var(--ink3);opacity:.45}
.pg[data-layout=phone] #sheet-root .sheet.dragging{animation:none;transition:none}
.pg[data-layout=phone] #sheet-root .sheet.settle{transition:transform .25s var(--ease)}
@keyframes sheetup{from{transform:translateY(100%)}}
.pg[data-layout=phone] #sheet-root .sheet:is(.browse-sheet,.wx-sheet,.person-sheet,.hapage-sheet){width:auto;height:calc(100% - 16px)}
.pg[data-layout=phone] .sheet-h{gap:10px;margin-bottom:14px;flex-wrap:wrap;touch-action:none}   /* drag the header down to close */
.pg[data-layout=phone] .sheet-h h2{font-size:20px}
.pg[data-layout=phone] .sheet-h>div{min-width:0;flex:1}
.pg[data-layout=phone] .sheet-actions{flex-wrap:wrap}
.pg[data-layout=phone] .sheet-actions .btn{flex:1 1 140px;justify-content:center}
.pg[data-layout=phone] .light-detail{grid-template-columns:96px minmax(0,1fr);gap:14px}
.pg[data-layout=phone] .vslider{height:240px;border-radius:32px}
.pg[data-layout=phone] .sheet .chip{max-width:100%;white-space:normal;height:auto;min-height:38px;padding-top:6px;padding-bottom:6px;line-height:1.2;text-align:left}
.pg[data-layout=phone] .ct-sw{grid-template-columns:repeat(auto-fill,40px);gap:8px}
.pg[data-layout=phone] .ct-sw button{width:40px;height:40px}
.pg[data-layout=phone] .picker{grid-template-columns:minmax(0,1fr)}
.pg[data-layout=phone] .pick>:not(.ic):not(.st):not(.row-id){min-width:0;flex:1}
.pg[data-layout=phone] .pick b{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.pg[data-layout=phone] .pick small{max-width:100%}
.more-list .page-row{min-height:60px}
.more-list .pr-t{flex:1;min-width:0}
.more-list .pr-t b{display:block}
.more-list .pr-t small{display:block;text-align:left;margin-top:1px}
.more-list .go{color:var(--ink3);display:grid}
.more-list .page-row[aria-current=page] .ic{background:rgba(var(--glow),.2);color:var(--accent)}
.more-list .page-row.warn .ic{color:var(--bad);background:color-mix(in srgb,var(--bad) 16%,transparent)}
.more-list .page-row.warn small{color:var(--bad)}
.pg[data-layout=phone][data-motion=static] #sheet-root .sheet{animation:none}
/* Clock Mode events with whose calendar they're from: the short name goes under the title, so the title keeps the width */
.pg[data-layout=phone] .ck-events>div{display:grid;grid-template-columns:auto auto minmax(0,1fr);gap:0 16px;align-items:baseline}
.pg[data-layout=phone] .ck-events .cal-dot{margin-right:-8px}
.pg[data-layout=phone] .ck-events{gap:12px}
.pg[data-layout=phone] .ck-events>div>b{line-height:1.2}
.pg[data-layout=phone] .ck-events .cal-tag{grid-column:3;max-width:none;line-height:1.2}
`;

// \u2500\u2500 src/ui/clock-styles.js
// Clock Mode's screen: black, with warm, dim text. Sizes come from --cw and --ch (1% of the dashboard's width and
// height, set by index.js) rather than container units, so older WebViews size it the same way.
const CLOCK_CSS = `
.logo{cursor:pointer;flex:none;padding:0;transition:transform .3s var(--spring)}
.logo:active{transform:scale(.92)}
[data-layout=mini] .logo{display:grid;width:38px;height:38px;border-radius:13px;margin-bottom:4px}
/* In a bar the mark stands on its own, like the tabs beside it: no bubble round a square, which looked like a badge in a hole. */
[data-bar] .rail .logo{display:grid;width:44px;height:44px;margin:0 4px 0 2px;align-self:center;border-radius:14px;background:none;border-color:transparent;box-shadow:none}
[data-bar] .rail .logo:active{background:var(--tile-press)}
/* The dashboard stays as it was underneath, but isn't drawn (or reachable) while the clock covers it. */
.pg[data-clock] :is(.ambient,.app,#sheet-root,#arrange-root){visibility:hidden}
.pg[data-clock] .blob{animation-play-state:paused}
.clockm{position:absolute;inset:0;z-index:58;display:flex;flex-direction:column;overflow:hidden;background:#000;color:#ff9f5a;--ck-hi:.9;--ck-lo:.74;cursor:pointer;animation:fade .6s both;-webkit-user-select:none;user-select:none;touch-action:manipulation}
.clockm.dim{--ck-hi:.58;--ck-lo:.5}   /* at night and during the schedule, where the backlight itself can't be lowered */
.clockm.dim.reveal{--ck-hi:.9;--ck-lo:.74}
.ck-time,.ck-sub,.ck-events{transition:opacity .4s}
.ck-stage{flex:1;min-height:0;display:grid;place-items:center;padding:0 14px}
.ck-block{max-width:90%;text-align:center;transition:transform 4s ease-in-out}
.ck-time{font-size:min(300px,calc(var(--ch) * 38),calc(var(--cw) * 33));font-weight:200;letter-spacing:-.055em;line-height:1;opacity:var(--ck-hi)}
.ck-timers{display:flex;flex-wrap:wrap;justify-content:center;gap:8px 12px;margin-top:calc(var(--ch) * 1.4)}
.ck-tm{display:flex;align-items:center;gap:8px;padding:6px 14px;border-radius:999px;border:1px solid rgba(255,255,255,.18);font-size:clamp(14px,calc(var(--ch) * 2.4),22px);font-weight:550}
.ck-tm svg.i{width:1.1em;height:1.1em}.ck-tm b{font-weight:650}.ck-tm.paused{opacity:.6}
.ck-sub{display:flex;flex-wrap:wrap;justify-content:center;align-items:center;gap:6px 26px;margin-top:calc(var(--ch) * 1.6);font-size:clamp(15px,calc(var(--ch) * 2.9),26px);font-weight:500;opacity:var(--ck-lo)}
.ck-sub span{display:flex;align-items:center;gap:8px}
.ck-sub b{font-weight:600}
.ck-sub svg.i{width:1.15em;height:1.15em}
.ck-events{display:inline-grid;gap:8px;max-width:100%;margin-top:calc(var(--ch) * 3.6);font-size:clamp(14px,calc(var(--ch) * 2.5),22px);text-align:left;opacity:var(--ck-lo)}
.ck-events>div{display:flex;gap:16px;align-items:baseline;min-width:0}
.ck-events>div>.num{flex:none;min-width:7.2em;text-align:right;font-weight:500}
.ck-events .cal-dot{flex:none;align-self:center;width:.5em;height:.5em;margin-right:-6px;border-radius:50%;background:var(--c);opacity:.75}
.ck-events .cal-tag{flex:none;max-width:9em;font-size:.78em;font-weight:500;opacity:.8;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ck-events b{min-width:0;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ck-ctl{flex:none;display:flex;flex-wrap:wrap;justify-content:center;gap:12px;padding:10px 20px max(28px,env(safe-area-inset-bottom,0px));visibility:hidden;opacity:0;transition:opacity .4s,visibility 0s .4s}
.clockm.reveal .ck-ctl{visibility:visible;opacity:1;transition:opacity .25s}
.ck-ctl button{display:flex;align-items:center;gap:9px;max-width:240px;height:54px;padding:0 22px;border-radius:27px;border:1px solid rgba(255,159,90,.22);background:#1a0d05;color:#ff9f5a;font-size:15px;font-weight:600}
.ck-ctl button span{min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.ck-ctl button svg.i{flex:none;width:20px;height:20px}
.ck-ctl button.on{background:#4a2509;border-color:rgba(255,159,90,.6)}
.ck-ctl button:active{background:#3a1d08}
.ck-ctl button:disabled{opacity:.4}
.ck-ctl .ck-exit{background:#ff9f5a;border-color:transparent;color:#1a0d05}
.ck-ctl .ck-exit:active{background:#e08745}
.pg[data-layout=mini] .ck-ctl{flex-wrap:nowrap;gap:8px;padding:4px 10px 10px}
.pg[data-layout=mini] .ck-ctl button{height:44px;padding:0 14px;font-size:13.5px;min-width:0}
.pg[data-layout=mini] .ck-ctl .ck-exit{flex:none}
.pg[data-layout=mini] .ck-events{gap:4px}
.pg[data-layout=mini] .ck-events>div{gap:10px}
.pg[data-layout=mini] .ck-events .cal-dot{margin-right:-3px}
.pg[data-clock] .toast{background:#1a0d05;color:#ff9f5a;border-color:rgba(255,159,90,.3);box-shadow:none}
.pg[data-clock] .toast svg.i{color:#ff9f5a}
.pg[data-clock] #toasts{top:22px;bottom:auto}
.ck-times{gap:12px 20px}
.set-row.ck-times>.ck-when{flex:1;min-width:140px;display:flex;align-items:center;gap:10px}
.ck-when .field{flex:1;min-width:0}
`;

// \u2500\u2500 src/ui/nav-styles.js
// Where the navigation sits (Settings \u2192 Navigation \u2192 Navigation position): top, bottom, left or right, in every layout.
// `data-bar` on .pg means it lies flat (top or bottom), and `data-dock` names the side. The two arrangements the layouts were drawn with are in the
// base styles: a column on the left in landscape, and a bar floating at the bottom of an upright display. This file has all the others.
const LAND = ':is([data-layout=wide],[data-layout=compact],[data-layout=mini])', TALL = ':is([data-layout=portrait],[data-layout=phone])';

const NAV_CSS = `
/* \u2500\u2500 a column on the right: the landscape one, mirrored \u2500\u2500 */
.pg${LAND}[data-dock=right] .app{grid-template-columns:minmax(0,1fr) 92px}
.pg[data-layout=compact][data-dock=right] .app{grid-template-columns:minmax(0,1fr) 76px}
.pg[data-layout=mini][data-dock=right] .app{grid-template-columns:minmax(0,1fr) 64px}
.pg[data-dock=right] .rail{order:2}
.pg[data-layout=wide][data-dock=right] main{padding:18px 4px 18px 20px}
.pg[data-layout=compact][data-dock=right] main{padding:12px 0 12px 14px}
.pg[data-layout=mini][data-dock=right] main{padding:8px 0 8px 10px}

/* \u2500\u2500 a bar in landscape: a row of its own above or below the page, so the page keeps its fixed height \u2500\u2500 */
.pg${LAND}[data-bar] .app{grid-template-columns:minmax(0,1fr);grid-template-rows:minmax(0,1fr) auto}
.pg${LAND}[data-dock=top] .app{grid-template-rows:auto minmax(0,1fr)}
.pg${LAND}[data-bar] .rail{position:relative;inset:auto;grid-row:2;margin:0 20px 14px;justify-content:center;gap:4px}
.pg${LAND}[data-dock=top] .rail{grid-row:1;margin:14px 20px 0}
.pg${LAND}[data-bar] main{grid-row:1}
.pg${LAND}[data-dock=top] main{grid-row:2}
.pg${LAND}[data-bar] .navbtn{max-width:120px}
.pg[data-layout=wide][data-bar] main{padding:18px 20px 14px}
.pg[data-layout=compact][data-bar] main{padding:12px 14px 10px}
.pg[data-layout=mini][data-bar] main{padding:8px 10px 6px}
.pg[data-layout=compact][data-bar] .rail{margin:0 14px 10px;padding:4px 6px}
.pg[data-layout=compact][data-dock=top] .rail{margin:10px 14px 0}
.pg:is([data-layout=compact],[data-layout=mini])[data-bar] .navbtn{padding:2px 0}
.pg:is([data-layout=compact],[data-layout=mini])[data-bar] .navbtn .pill{width:50px;height:36px}
.pg:is([data-layout=wide],[data-layout=compact],[data-layout=mini])[data-bar] .navbtn .dot{right:calc(50% - 24px)}
.pg[data-layout=mini][data-bar] .rail.rail{margin:0 10px 6px;padding:2px 6px;overflow:visible;border-radius:20px}
.pg[data-layout=mini][data-dock=top] .rail.rail{margin:6px 10px 0}
.pg[data-layout=mini][data-bar] .rail>.navbtn.navbtn{flex:1 1 0;min-width:0}
.pg[data-layout=mini][data-bar] .rail>.navbtn.navbtn .pill{width:46px;height:32px}
.pg[data-layout=mini][data-bar] .rail>.logo.logo{width:34px;height:34px;margin:0 2px 0 0}
/* what's pinned to the bottom of the page stays clear of a bar there */
.pg[data-layout=wide][data-dock=bottom] .arrange-bar{bottom:96px}
.pg:is([data-layout=compact],[data-layout=mini])[data-dock=bottom] .arrange-bar{bottom:66px}
.pg[data-layout=wide][data-dock=bottom] #toasts{bottom:96px}
.pg:is([data-layout=compact],[data-layout=mini])[data-dock=bottom] #toasts{bottom:66px}
.pg[data-layout=wide][data-dock=bottom][data-arranging] #toasts{bottom:164px}
.pg:is([data-layout=compact],[data-layout=mini])[data-dock=bottom][data-arranging] #toasts{bottom:130px}

/* \u2500\u2500 a column on an upright display or a phone: beside the page instead of over it \u2500\u2500 */
.pg${TALL}[data-dock=left] .app{grid-template-columns:84px minmax(0,1fr)}
.pg${TALL}[data-dock=right] .app{grid-template-columns:minmax(0,1fr) 84px}
.pg[data-layout=portrait][data-dock=left] main{padding:16px 16px 0 2px}
.pg[data-layout=portrait][data-dock=right] main{padding:16px 2px 0 16px}
.pg[data-layout=portrait]:not([data-bar]) #view>.view{padding-bottom:24px}
.pg[data-layout=portrait]:not([data-bar]) .home{grid-template-columns:minmax(0,1fr) minmax(0,1fr)}
.pg${TALL}:not([data-bar]) .rail{overflow-y:auto;scrollbar-width:none}
.pg${TALL}:not([data-bar]) .arrange-bar{bottom:calc(18px + var(--sab,0px))}
.pg${TALL}:not([data-bar]) #toasts{bottom:calc(24px + var(--sab,0px))}
.pg${TALL}:not([data-bar])[data-arranging] #toasts{bottom:calc(90px + var(--sab,0px))}
.pg[data-layout=phone][data-dock=left] .app{grid-template-columns:calc(66px + var(--sal)) minmax(0,1fr)}
.pg[data-layout=phone][data-dock=right] .app{grid-template-columns:minmax(0,1fr) calc(66px + var(--sar))}
.pg[data-layout=phone]:not([data-bar]) .rail{justify-content:center;gap:8px;padding:12px 0 calc(12px + var(--sab)) var(--sal)}
.pg[data-layout=phone][data-dock=right] .rail{padding-left:0;padding-right:var(--sar)}
.pg[data-layout=phone]:not([data-bar]) .navbtn{flex:none;width:62px}
.pg[data-layout=phone][data-dock=left] main{padding-left:2px}
.pg[data-layout=phone][data-dock=right] main{padding-right:2px}
.pg[data-layout=phone]:not([data-bar],[data-setup]) #view>.view{padding-bottom:calc(20px + var(--sab))}

/* \u2500\u2500 a phone's bar at the top: below the status bar, when nothing of Home Assistant's is above it \u2500\u2500 */
.pg[data-layout=phone][data-dock=top] .rail{top:8px;bottom:auto}
.pg[data-layout=phone][data-dock=top][data-edge-top] .rail{top:calc(8px + var(--sat))}
.pg[data-layout=phone][data-dock=top]:not([data-setup]) #view>.view{padding-top:72px;padding-bottom:calc(20px + var(--sab))}
.pg[data-layout=phone][data-dock=top] .arrange-bar{bottom:calc(18px + var(--sab))}
.pg[data-layout=phone][data-dock=top] #toasts{bottom:calc(24px + var(--sab))}
.pg[data-layout=phone][data-dock=top][data-arranging] #toasts{bottom:calc(90px + var(--sab))}

/* \u2500\u2500 setup and the tutorial have no navigation, wherever it goes afterwards \u2500\u2500 */
.pg[data-setup] .app.app{grid-template-rows:minmax(0,1fr)}
.pg[data-setup] .app>main{grid-row:1}
.pg[data-setup][data-dock=top]${TALL} #view>.view{padding-top:0}
`;

// \u2500\u2500 src/ui/starship-styles.js
// The Starship theme (Settings \u2192 Appearance \u2192 Theme): the consoles of a television starship. Flat blocks of orange, lilac and
// blue on black, cards held in an elbow of color, a column of colored navigation blocks, and condensed capitals for titles and buttons.
// It only repaints: sizes, layouts and controls stay the shared ones, and most of it is the shared variables with new values.
// Nothing here is animated, blurred or downloaded (the condensed font is the device's own), so it's lighter to draw than Flat.
// Every rule starts with .pg[data-skin=starship], so the Flat theme is untouched. It has one mode, dark: index.js sets data-theme.
const SHIP = '.pg[data-skin=starship]';

const STARSHIP_CSS = `
${SHIP}{
  --font:"Roboto Condensed","sans-serif-condensed","Avenir Next Condensed","HelveticaNeue-CondensedBold","Open Sans Condensed","Arial Narrow",Roboto,system-ui,sans-serif;
  --lc-orange:#ff9900;--lc-peach:#ffcc99;--lc-lilac:#cc99cc;--lc-blue:#9999cc;--lc-red:#ff6655;--lc-dim:#3d3d55;
  --r-xl:28px;--r-lg:8px;--r-md:6px;--r-sm:5px;
  --ink:#ffe3c7;--ink2:#c6c6e6;--ink3:#9c9ccb;
  --glass:#000;--glass-hi:#ff9900;--glass-solid:#101018;
  --stroke:#2b2b3d;--stroke-hi:#5c5c85;--sheen:0 0 0 transparent;--shadow:0 0 0 transparent;
  --tile:#181822;--tile-press:#2b2b3d;--track:#2b2b3d;
  --accent:#ff9900;--accent-ink:#000;--glow:255,153,0;
  --good:#8fd6a0;--warn:#ffcc66;--bad:#ff6655;--cool:#99ccff;--heat:#ff9966;
  --scrim:rgba(0,0,0,.82);
  --amb-base:#000;
  letter-spacing:.01em;
}
/* nothing behind the cards, so there's no wallpaper to draw */
${SHIP} :is(.blob,.grain,.bigplayer .bg){display:none}
${SHIP} :is(.scrim,.sheet,.toast,.live){backdrop-filter:none;-webkit-backdrop-filter:none}
${SHIP}[data-motion] .scrim{background:var(--scrim)}

/* \u2500\u2500 capitals: titles, labels and buttons. Names of things, status lines and explanations keep their case, to stay easy to read \u2500\u2500 */
${SHIP} :is(.page-h h1,.set-title,.card-h h3,.room-h h2,.floor-h h2,.sheet-h h2,.sec-hero h2,.bigplayer h2,.hs-room h3,.ph-hi h1,.setup h1,.navbtn,.chip,.btn,.seg button,.sect-t,.eyebrow,.hm-h,.greet,.arrange-bar b){text-transform:uppercase;letter-spacing:.03em}
${SHIP} :is(.page-h h1,.set-title,.card-h h3,.room-h h2,.floor-h h2,.sheet-h h2,.sec-hero h2,.bigplayer h2,.hs-room h3,.ph-hi h1,.setup h1){color:var(--lc-orange);font-weight:700}
${SHIP} :is(.sect-t,.eyebrow,.hm-h,.rt-floor,.day h4){color:var(--lc-lilac)}
${SHIP} .clock{color:var(--lc-peach);font-weight:400;letter-spacing:-.02em}
/* beside a page's title, a bar of colors with round ends */
${SHIP} .page-h{align-items:center}
${SHIP} .page-h::after{content:"";order:1;flex:1 1 40px;min-width:40px;height:14px;border-radius:7px;background:linear-gradient(90deg,var(--lc-lilac) 0 24%,#000 24% 25%,var(--lc-orange) 25% 60%,#000 60% 61%,var(--lc-blue) 61% 86%,#000 86% 87%,var(--lc-peach) 87%)}
${SHIP} .page-h .sub{padding-bottom:0}
${SHIP} .page-h :is(.end,.syncnote){order:2;margin-left:0}

/* \u2500\u2500 cards and panels: an elbow of color round the top left \u2500\u2500 */
${SHIP} .card{border:0 solid var(--lc-lilac);border-top-width:7px;border-left-width:12px;border-radius:26px 0 0 6px}
${SHIP} :is(.col,.pcol,.grid,.set-col,.climate,.media,.security,.cal,.tasks,.phone-home)>.card:nth-child(3n+2){border-color:var(--lc-blue)}
${SHIP} :is(.col,.pcol,.grid,.set-col,.climate,.media,.security,.cal,.tasks,.phone-home)>.card:nth-child(3n){border-color:var(--lc-peach)}
${SHIP} .card.roomcard{border-color:var(--lc-orange)}
/* a thermostat's elbow says what the equipment is doing */
${SHIP} .card.tstat{border-color:var(--lc-blue)}
${SHIP} .card.tstat.running-heat{border-color:var(--heat);background-image:none}
${SHIP} .card.tstat.running-cool{border-color:var(--cool);background-image:none}
${SHIP} #sheet-root .sheet{background:#000;border:0 solid var(--lc-lilac);border-top-width:8px;border-left-width:16px;border-radius:32px 0 0 8px;box-shadow:0 0 0 1px var(--stroke)}
${SHIP} .arrange-bar{background:#000;border:2px solid var(--lc-orange)}

/* \u2500\u2500 navigation: a column (or, upright, a row) of colored blocks \u2500\u2500 */
${SHIP} .rail{gap:4px}
${SHIP} .navbtn{width:78px;border-radius:4px;background:var(--lc-blue);color:#000;font-weight:700;letter-spacing:.02em}
${SHIP} .navbtn:nth-child(odd){background:var(--lc-lilac)}
${SHIP} .navbtn .pill,${SHIP} .navbtn[aria-current=page] .pill,${SHIP} .navbtn.bell.alerting .pill{background:none;color:#000}
${SHIP} .navbtn[aria-current=page]{background:var(--lc-orange);color:#000}
${SHIP} .navbtn.bell.alerting{background:var(--lc-red);color:#000}
${SHIP} .navbtn.bell.alerting[aria-current=page]{box-shadow:inset 0 0 0 4px var(--lc-orange)}
${SHIP} .navbtn .dot{background:#c1121f;box-shadow:0 0 0 2px #000}
${SHIP} .logo,${SHIP} .rail .logo{width:78px;border:0;border-radius:26px 4px 4px 4px;margin-bottom:0;background:var(--lc-peach);color:#000;box-shadow:none}
${SHIP} .rail .navbtn:last-child{border-radius:4px 4px 4px 26px}
${SHIP} .rail .spacer{width:78px;border-radius:4px;background:var(--lc-dim)}
${SHIP}:is([data-layout=compact],[data-layout=mini]) :is(.navbtn,.logo,.rail .spacer){width:58px}
${SHIP}:is([data-layout=compact],[data-layout=mini]) .navbtn{padding:2px 0}
${SHIP}[data-layout=mini] .navbtn{flex:none}
${SHIP}[data-bar] .rail{gap:4px;padding:6px 0 0;background:#000;border:0;border-radius:0;box-shadow:0 0 0 8px #000,0 48px 0 8px #000}   /* black to the screen's edge, so the page doesn't show past the bar */
${SHIP}[data-dock=top][data-bar] .rail{box-shadow:0 0 0 8px #000,0 -48px 0 8px #000}
${SHIP}:is([data-layout=wide],[data-layout=compact],[data-layout=mini])[data-bar] .rail{padding:0;box-shadow:none}   /* a row of its own: nothing shows past it */
${SHIP}:is([data-layout=wide],[data-layout=compact],[data-layout=mini])[data-bar] .navbtn{max-width:none}
${SHIP}[data-dock=right] .rail .logo{border-radius:4px 26px 4px 4px}
${SHIP}[data-dock=right] .rail .navbtn:last-child{border-radius:4px 4px 26px 4px}
${SHIP}[data-layout=phone]:not([data-bar]) .navbtn{width:60px}
${SHIP}[data-bar] .navbtn{width:auto;letter-spacing:0}
${SHIP}[data-layout=portrait][data-bar] .navbtn{font-size:10.5px}
${SHIP}[data-layout=portrait][data-bar] .navbtn:last-child{padding-right:5px}
${SHIP}[data-bar] .rail>:first-child{border-radius:26px 4px 4px 26px}
${SHIP}[data-bar] .rail>.navbtn:last-child{border-radius:4px 26px 26px 4px}
${SHIP}[data-bar] .rail .logo{width:58px;height:auto;align-self:stretch;margin:0}

/* \u2500\u2500 buttons: pills of flat color, orange when on or chosen \u2500\u2500 */
${SHIP} :is(.chip,.btn){background:var(--lc-blue);border-color:transparent;color:#000;font-weight:700;--ink:#000;--ink2:#000;--ink3:#26263a;--accent:#000}
${SHIP} :is(.chip.accent,.chip.on,.chip.tog.on,.chip[aria-pressed=true],.btn.primary,.rscenes .chip.on,.kids .chip.on){background:var(--lc-orange);border-color:transparent;color:#000}
${SHIP} :is(.chip.tog,.hs-pick,.fx .chip,.setup .pickrooms .chip):not(.on):not([aria-pressed=true]){background:var(--track);color:#ffe3c7;--ink:#ffe3c7;--ink2:#c6c6e6;--ink3:#9c9ccb}
${SHIP} .hs-pick[aria-pressed=true] svg.i,${SHIP} .chip span{color:inherit}
${SHIP} .sheet-h .chip span{font:inherit}
${SHIP} .btn.danger{background:var(--lc-red);color:#000}
${SHIP} .hero-alert.chip{background:var(--warn);color:#000}
${SHIP} .iconbtn{border-color:transparent;background:var(--track);color:var(--lc-peach)}
${SHIP} .iconbtn:active{background:var(--lc-orange);color:#000}
${SHIP} .sheet-h .end .iconbtn{width:56px;border-radius:22px;background:var(--lc-red);color:#000}
${SHIP} .playbtn{background:var(--lc-orange);color:#000}
${SHIP} .seg{background:none;padding:0;gap:3px}
${SHIP} .seg button{border-radius:4px;background:var(--track);color:var(--ink2);font-weight:700}
${SHIP} .seg button:first-child{border-top-left-radius:17px;border-bottom-left-radius:17px}
${SHIP} .seg button:last-child{border-top-right-radius:17px;border-bottom-right-radius:17px}
${SHIP} .seg button[aria-pressed=true]{background:var(--lc-orange);color:#000;box-shadow:none}
${SHIP} .switch{background:var(--lc-dim);border-color:transparent}
${SHIP} .switch.on{background:var(--lc-orange)}
${SHIP} .switch i{background:var(--lc-peach);box-shadow:none}
${SHIP} .switch.on i{background:#000}
${SHIP} .vmic.mic-on{background:var(--good);border-color:transparent;color:#000}
${SHIP} .vmic.mic-off{background:var(--lc-red);border-color:transparent;color:#000}

/* \u2500\u2500 devices and shortcuts: a colored cap on the left; what's on is lit \u2500\u2500 */
${SHIP} :is(.tile,.sc,.rc){border:0;border-left:9px solid var(--lc-dim);border-radius:16px 4px 4px 16px;box-shadow:none}
${SHIP} :is(.tile,.sc,.rc) b{color:var(--ink)}
${SHIP} .rc{background:var(--tile)}
${SHIP} .rc.lit{border-left-color:var(--lc-orange)}
${SHIP} .rc.lit::before{display:none}
${SHIP} .rc.lit .ric{background:var(--lc-orange);color:#000}
${SHIP} .tile.on{border-left-color:rgb(var(--tglow,var(--glow)))}
${SHIP} .tile .fill{background:rgba(var(--tglow,var(--glow)),.36)}
${SHIP} .tile.on .ic{background:var(--lc-peach);color:#000}   /* not the light's own color: black on deep blue can't be read */
${SHIP} .tile.on small{color:var(--ink)}
${SHIP} .tile.on .cbtn{background:#000;color:var(--ink)}
${SHIP} .sc{border-left-color:var(--lc-blue)}
${SHIP} .sc:nth-child(3n+2){border-left-color:var(--lc-lilac)}
${SHIP} .sc:nth-child(3n){border-left-color:var(--lc-peach)}
${SHIP} .sc.on{background:var(--lc-orange);border-left-color:var(--lc-peach);color:#000}
${SHIP} .sc.on small{color:#000}
${SHIP} .sc.on .ic{background:#000;color:var(--lc-orange)}
${SHIP} .sc.add{border:1.5px dashed var(--stroke-hi)}
${SHIP} :is(.alert,.lockrow,.gn,.player,.pick,.bitem,.ph-row,.alarm,.cstrip,.np,.sp,.day .ev){border-color:transparent}
${SHIP} :is(.alert,.lockrow,.hs-row){border-left:6px solid var(--lc-dim)}
${SHIP} .alert.warn{border-left-color:var(--warn)}${SHIP} .alert.bad{border-left-color:var(--bad)}${SHIP} .alert.ok{border-left-color:var(--good)}
${SHIP} .lockrow.ok{border-left-color:var(--good)}${SHIP} .lockrow.bad{border-left-color:var(--warn)}
${SHIP} .lockrow.opening.open{border-left-color:var(--warn)}${SHIP} .lockrow.opening.open.bad{border-left-color:var(--bad)}
${SHIP} :is(.player.sel,.player.picked,.pick.sel){border-color:var(--lc-orange);background:#33220a}
${SHIP} :is(.hslider,.vslider){border:0;background:var(--track)}
${SHIP} .hslider i{background:var(--lc-orange);opacity:1}
${SHIP} :is(.np .vrow,.player .vrow,.gpick .vrow,.scrub) .hslider{background:none}
${SHIP} :is(.np .vrow,.player .vrow,.gpick .vrow,.scrub) .hslider::after{background:var(--lc-peach);box-shadow:none}
${SHIP} .vslider{border-radius:16px 4px 4px 16px}
${SHIP} .vslider i{background:rgb(var(--tglow,var(--glow)))}
${SHIP} .shield{box-shadow:none}
${SHIP} .av i{border-color:#000}
${SHIP}[data-layout=wide] .people{--min:32px;--gap-av:6px}
${SHIP} .art{box-shadow:none}
${SHIP} .month button{border-radius:6px}
/* the thermostat's dial: a ring of blocks */
${SHIP} .dial path{stroke-linecap:butt;stroke-dasharray:10 2.4}
${SHIP} .dial circle[r="13"]{fill:#000}

/* \u2500\u2500 toasts \u2500\u2500 */
${SHIP} .toast{background:var(--lc-orange);border-color:transparent;color:#000;font-weight:700;box-shadow:0 0 0 4px #000}
${SHIP} .toast svg.i{color:#000}
${SHIP} .toast button{background:#000;color:var(--lc-orange)}

/* \u2500\u2500 phones: the same, with slimmer elbows; panels still rise from the bottom edge \u2500\u2500 */
${SHIP}[data-layout=phone] .card{border-top-width:6px;border-left-width:9px;border-radius:22px 0 0 6px;padding-left:13px}
${SHIP}[data-layout=phone] #sheet-root .sheet{border-left-width:10px;border-radius:28px 0 0 0}
${SHIP}[data-layout=phone] .ltabs button{padding:0 9px}
${SHIP}[data-layout=mini] .card{border-top-width:4px;border-left-width:8px;border-radius:16px 0 0 4px;padding-left:10px}

/* \u2500\u2500 Clock Mode: still black and warm. Color is kept to the time and one thin bar, which moves with it \u2500\u2500 */
${SHIP} .clockm{color:var(--lc-peach)}
${SHIP} .ck-time{color:var(--lc-orange);font-weight:400;letter-spacing:-.02em}
${SHIP} .ck-sub::before{content:"";flex:0 0 100%;height:8px;margin-bottom:8px;border-radius:4px;background:linear-gradient(90deg,var(--lc-lilac) 0 24%,#000 24% 25%,var(--lc-orange) 25% 64%,#000 64% 65%,var(--lc-peach) 65%)}
${SHIP} .ck-sub{text-transform:uppercase;letter-spacing:.04em}
${SHIP} .ck-ctl button{border-color:transparent;background:var(--lc-lilac);color:#000;font-weight:700;text-transform:uppercase}
${SHIP} .ck-ctl button.on{background:var(--lc-peach)}
${SHIP} .ck-ctl button:active{background:var(--lc-orange)}
${SHIP} .ck-ctl .ck-exit{background:var(--lc-orange);color:#000}
${SHIP}[data-clock] .toast{background:var(--lc-orange);color:#000}
${SHIP}[data-clock] .toast svg.i{color:#000}
`;

// \u2500\u2500 src/ui/synthwave-styles.js
// The Synthwave theme (Settings \u2192 Appearance \u2192 Theme): neon at dusk. Dark glass cards edged in cyan over the scene synthwave-scene.js
// draws, chrome titles, and pink for what's on or chosen. Like the other themes it only repaints: sizes and layouts are the shared
// ones. Glows are plain shadows, drawn once; nothing is blurred. The grid is the only thing that moves.
const WAVE = '.pg[data-skin=synthwave]';

const SYNTHWAVE_CSS = `
${WAVE}{
  --sw-cyan:#4fe9f5;--sw-pink:#ff4fa5;--sw-edge:rgba(5,217,232,.42);--sw-panel:#1b0a38;
  --r-xl:20px;--r-lg:16px;--r-md:14px;--r-sm:11px;
  --ink:#fdf0ff;--ink2:#dcc3f2;--ink3:#b596d6;
  --glass:rgba(24,6,52,.91);--glass-hi:#ff4fa5;--glass-solid:var(--sw-panel);
  --stroke:rgba(181,150,214,.26);--stroke-hi:rgba(5,217,232,.5);
  --sheen:0 0 0 transparent;--shadow:0 0 14px rgba(5,217,232,.2);
  --tile:rgba(190,140,255,.11);--tile-press:rgba(190,140,255,.22);--track:rgba(190,140,255,.19);
  --accent:#ff4fa5;--accent-ink:#1d0024;--glow:255,79,165;
  --good:#5df2b0;--warn:#ffd05c;--bad:#ff5c6c;--cool:#4fc8ff;--heat:#ff9558;
  --scrim:rgba(10,0,28,.78);
  --amb-base:#12002b;
}
${WAVE} .ambient{inset:0}
${WAVE} .scene{position:absolute;left:0;top:0;width:100%;height:100%;display:block}
${WAVE} .scene.grid{top:auto;bottom:0;height:auto}
${WAVE} :is(.blob,.grain,.bigplayer .bg){display:none}
${WAVE} :is(.scrim,.sheet,.toast,.live){backdrop-filter:none;-webkit-backdrop-filter:none}
${WAVE}[data-motion] .scrim{background:var(--scrim)}

/* \u2500\u2500 titles: chrome letters for pages, cyan for cards \u2500\u2500 */
${WAVE} :is(.page-h h1,.set-title,.ph-hi h1,.setup h1,.room-h h2,.sheet-h h2,.bigplayer h2,.sec-hero h2){font-weight:800;font-style:italic;text-transform:uppercase;letter-spacing:.01em;padding-right:.12em;background:linear-gradient(180deg,#fff 8%,#ffe0f5 44%,#ff7fcb 56%,#c48bff 96%);-webkit-background-clip:text;background-clip:text;color:transparent}
${WAVE} :is(.card-h h3,.floor-h h2,.hs-room h3){color:var(--sw-cyan);font-weight:700;letter-spacing:.02em}
${WAVE} :is(.sect-t,.eyebrow,.hm-h,.rt-floor,.day h4){color:var(--sw-pink)}
${WAVE} .clock{color:var(--sw-cyan);font-weight:300;text-shadow:0 0 18px rgba(5,217,232,.55)}
${WAVE} .clock small{text-shadow:none}
/* text straight on the scene gets a dark halo */
${WAVE} :is(.page-h .sub,.syncnote,.floor-h,.ph-hi span,.navbtn){text-shadow:0 0 6px #12002b,0 1px 2px #12002b}
${WAVE} .syncnote,${WAVE} .floor-h span{color:var(--ink2)}

/* \u2500\u2500 cards and panels: dark glass in a neon edge \u2500\u2500 */
${WAVE} .card,${WAVE} .rc{border-color:var(--sw-edge)}
${WAVE} .rc{background:var(--glass);box-shadow:none}
${WAVE} .rc.lit{border-color:rgba(var(--glow),.75);box-shadow:0 0 12px rgba(var(--glow),.3)}
${WAVE} .rc.lit::before{opacity:.5}
${WAVE} .card.roomcard{border-color:rgba(var(--glow),.6);box-shadow:0 0 16px rgba(var(--glow),.26)}
${WAVE} .card.tstat.running-heat{border-color:var(--heat);box-shadow:0 0 16px rgba(255,149,88,.35)}
${WAVE} .card.tstat.running-cool{border-color:var(--cool);box-shadow:0 0 16px rgba(79,200,255,.35)}
${WAVE} #sheet-root .sheet{background:var(--sw-panel);border:1.5px solid var(--sw-cyan);border-radius:22px;box-shadow:0 0 30px rgba(var(--glow),.4)}
${WAVE}[data-layout=phone] #sheet-root .sheet{border-radius:24px 24px 0 0;border-bottom:0}
${WAVE} .arrange-bar{border-color:var(--sw-cyan);box-shadow:0 0 18px rgba(5,217,232,.35)}

/* \u2500\u2500 navigation: its own dark strip, so the horizon and grid don't run through the labels \u2500\u2500 */
${WAVE} .rail{background:rgba(18,0,43,.82);box-shadow:1px 0 0 rgba(5,217,232,.28)}
${WAVE}[data-dock=right] .rail{box-shadow:-1px 0 0 rgba(5,217,232,.28)}
${WAVE} .navbtn{color:var(--ink2)}
${WAVE} .navbtn[aria-current=page]{color:#fff}
${WAVE} .navbtn[aria-current=page] .pill{background:var(--accent);color:var(--accent-ink);box-shadow:0 0 16px rgba(var(--glow),.65)}
${WAVE} .navbtn.bell.alerting{color:#ff8d98}
${WAVE} .navbtn.bell.alerting .pill{background:rgba(255,92,108,.24);color:#ff8d98}
${WAVE} .navbtn.bell.alerting[aria-current=page] .pill{background:var(--bad);color:#1d0024}
${WAVE} .navbtn .dot{box-shadow:0 0 0 2px #12002b}
${WAVE} .logo{background:var(--sw-panel);border-color:var(--sw-cyan);color:var(--sw-cyan);box-shadow:0 0 12px rgba(5,217,232,.35)}
${WAVE}[data-bar] .rail{background:var(--sw-panel);border-color:var(--sw-cyan);box-shadow:0 0 16px rgba(5,217,232,.3)}

/* \u2500\u2500 buttons: cyan outlines; pink and lit when on or chosen \u2500\u2500 */
${WAVE} :is(.chip,.btn,.iconbtn){border-color:var(--sw-edge);background:rgba(5,217,232,.1)}
${WAVE} :is(.chip,.btn,.iconbtn):active{background:rgba(5,217,232,.28)}
${WAVE} :is(.chip.accent,.chip.on,.chip.tog.on,.chip[aria-pressed=true],.btn.primary,.rscenes .chip.on,.kids .chip.on){background:var(--sw-pink);border-color:transparent;color:var(--accent-ink);box-shadow:0 0 14px rgba(var(--glow),.5);--accent:#1d0024;--ink:#1d0024;--ink2:#3d0a38;--ink3:#3d0a38}
${WAVE} .hs-pick[aria-pressed=true] svg.i{color:inherit}
${WAVE} .btn.danger{background:rgba(255,92,108,.18);border-color:var(--bad);color:#ff8d98}
${WAVE} .hero-alert.chip{border-color:var(--warn)}
${WAVE} .playbtn{background:var(--accent);color:var(--accent-ink);box-shadow:0 0 16px rgba(var(--glow),.55)}
${WAVE} .seg button[aria-pressed=true]{background:var(--accent);color:var(--accent-ink);box-shadow:0 0 10px rgba(var(--glow),.45)}
${WAVE} .switch.on{box-shadow:0 0 12px rgba(var(--glow),.5)}
${WAVE} .month button.today{box-shadow:0 0 12px rgba(var(--glow),.55)}

/* \u2500\u2500 devices and shortcuts: what's on glows in its own color \u2500\u2500 */
${WAVE} .tile.on{border-color:rgba(var(--tglow,var(--glow)),.85);box-shadow:0 0 12px rgba(var(--tglow,var(--glow)),.35)}
${WAVE} .tile .fill{background:linear-gradient(90deg,rgba(var(--tglow,var(--glow)),.2),rgba(var(--tglow,var(--glow)),.5))}
${WAVE} .tile.on .ic{color:#1d0024}
${WAVE} .tile.on small{color:var(--ink)}
${WAVE} .sc.on{background:rgba(var(--glow),.26);border-color:var(--accent);box-shadow:0 0 12px rgba(var(--glow),.4)}
${WAVE} .hslider i{background:linear-gradient(90deg,#b06bff,var(--accent));opacity:1}
${WAVE} :is(.np .vrow,.player .vrow,.gpick .vrow,.scrub) .hslider::after{background:#fff;box-shadow:0 0 8px var(--accent)}
${WAVE} .prog i{background:var(--sw-cyan)}
${WAVE} .shield{box-shadow:none}
${WAVE} .art{box-shadow:none}
${WAVE} .av i{border-color:#1b0a38}
${WAVE} .dial .big{color:#fff;text-shadow:0 0 16px rgba(5,217,232,.5)}
${WAVE} .toast{background:var(--sw-panel);border-color:var(--accent);box-shadow:0 0 18px rgba(var(--glow),.45)}

/* \u2500\u2500 Clock Mode: black, no scene. The time in pink neon over a thin horizon, which moves with it \u2500\u2500 */
${WAVE} .clockm{color:#f0b6dd}
${WAVE} .ck-time{color:var(--sw-pink);font-weight:300;text-shadow:0 0 .12em rgba(255,79,165,.5)}
${WAVE} .ck-sub::before{content:"";flex:0 0 100%;height:3px;margin-bottom:10px;border-radius:2px;background:linear-gradient(90deg,transparent,#ff4fa5 30%,#ff9558 50%,#ff4fa5 70%,transparent)}
${WAVE} .ck-ctl button{border-color:rgba(255,79,165,.5);background:#24082c;color:#ffb3d9}
${WAVE} .ck-ctl button.on{background:#5c1546;border-color:#ff4fa5}
${WAVE} .ck-ctl button:active{background:#47103a}
${WAVE} .ck-ctl .ck-exit{background:#ff4fa5;color:#1d0024}
${WAVE}[data-clock] .toast{background:#24082c;color:#ffb3d9;border-color:rgba(255,79,165,.5);box-shadow:none}
${WAVE}[data-clock] .toast svg.i{color:#ff4fa5}
`;

// \u2500\u2500 src/ui/steampunk-styles.js
// The Steampunk theme (Settings \u2192 Appearance \u2192 Theme): brass, leather and walnut by gaslight. Riveted leather cards in brass frames,
// polished brass for what's on or chosen, lamps behind portholes, and gears turning slowly behind it all. Like the other themes it
// only repaints: sizes and layouts are the shared ones. The gears are Flat's three wallpaper elements with a drawing in place of a
// color, stopped by the same settings: Background motion, Animations, reduced motion, and open panels.
// The serif is the device's own; nothing is downloaded or blurred.
const STEAM = '.pg[data-skin=steampunk]';

/**
 * A gear as an SVG data address, with a tooth pointing right. Gears drawn with the same size per tooth mesh: a gear of `n`
 * teeth is n + 2 units across, and two of them turn together with their centers (n1 + n2) / 2 units apart.
 */
function gearImage(n, spokes) {
  const pt = (r, a) => `${(r * Math.cos(a)).toFixed(2)} ${(r * Math.sin(a)).toFixed(2)}`, step = 2 * Math.PI / n, R = n / 2;
  const teeth = Array.from({length: n}, (_, i) => [[R - .95, -.31], [R + .8, -.17], [R + .8, .17], [R - .95, .31]].map(([r, a]) => pt(r, (i + a) * step))).flat();
  const hub = Math.max(1, R * .26), rim = R - 2.1, gap = .13;
  const holes = Array.from({length: spokes}, (_, i) => { const a0 = i * 2 * Math.PI / spokes, a1 = (i + 1) * 2 * Math.PI / spokes, gi = gap * R / hub * .5, go = gap * .6;
    return `M${pt(hub + .5, a0 + gi)}A${(hub + .5).toFixed(2)} ${(hub + .5).toFixed(2)} 0 0 1 ${pt(hub + .5, a1 - gi)}L${pt(rim, a1 - go)}A${rim.toFixed(2)} ${rim.toFixed(2)} 0 0 0 ${pt(rim, a0 + go)}Z`; }).join('');
  const eye = (hub * .5).toFixed(2), half = R + 1;
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' viewBox='${-half} ${-half} ${2 * half} ${2 * half}'><path fill='#c9a13b' fill-opacity='.13' stroke='#d9b356' stroke-opacity='.42' stroke-width='.12' fill-rule='evenodd' d='M${teeth.join('L')}Z${holes}M${eye} 0A${eye} ${eye} 0 1 0 -${eye} 0A${eye} ${eye} 0 1 0 ${eye} 0Z'/></svg>`;
  return `url("data:image/svg+xml,${svg.replace(/</g, '%3C').replace(/>/g, '%3E').replace(/#/g, '%23')}")`;
}

const rivet = (x, y) => `radial-gradient(circle,#f6dd94 0,#b48c32 1.6px,#5d4310 2.8px,rgba(93,67,16,0) 3.6px) ${x} 5px ${y} 5px/9px 9px no-repeat`;
const RIVETS = [['left', 'top'], ['right', 'top'], ['left', 'bottom'], ['right', 'bottom']].map(([x, y]) => rivet(x, y)).join(',');
const BRASS_ON = ':is(.chip.accent,.chip.on,.chip.tog.on,.chip[aria-pressed=true],.btn.primary,.rscenes .chip.on,.kids .chip.on)';

const STEAMPUNK_CSS = `
${STEAM}{
  --sp-serif:Georgia,"Noto Serif","Droid Serif",serif;
  --sp-brass:linear-gradient(180deg,#f6df9a 0%,#d6b04c 32%,#a88029 70%,#c9a244 100%);
  --sp-leather:linear-gradient(160deg,rgba(62,41,26,.9),rgba(34,22,13,.92));--sp-panel:#2a1b11;--sp-edge:#a9853a;
  --r-xl:14px;--r-lg:11px;--r-md:9px;--r-sm:7px;
  --ink:#f5e8ca;--ink2:#d6c19a;--ink3:#b39b70;
  --glass:rgba(40,26,16,.92);--glass-hi:#d6b04c;--glass-solid:var(--sp-panel);
  --stroke:rgba(201,161,59,.3);--stroke-hi:rgba(217,179,86,.6);
  --sheen:inset 0 0 0 1px #2a1a0c;--shadow:0 5px 14px rgba(0,0,0,.45);
  --tile:rgba(14,8,4,.42);--tile-press:rgba(217,179,86,.2);--track:rgba(217,179,86,.18);
  --accent:#eab04d;--accent-ink:#2b1a08;--glow:234,176,77;
  --good:#a9cc7f;--warn:#f5c04f;--bad:#f07a58;--cool:#9ccbd9;--heat:#f39a55;
  --scrim:rgba(12,7,3,.78);
  --amb-base:#22150c;
  font-variant-numeric:lining-nums;
}
${STEAM} :is(.scrim,.sheet,.toast,.live){backdrop-filter:none;-webkit-backdrop-filter:none}
${STEAM}[data-motion] .scrim{background:var(--scrim)}

/* \u2500\u2500 walnut, and three gears: a large one at the top right, and two that mesh at the bottom left \u2500\u2500 */
${STEAM} .ambient{inset:0}
${STEAM} .ambient .base{background:repeating-linear-gradient(93deg,rgba(0,0,0,.13) 0 2px,transparent 2px 11px),repeating-linear-gradient(87deg,rgba(255,220,160,.035) 0 1px,transparent 1px 17px),linear-gradient(150deg,#4a2f1c,#2c1b10 55%,#1a100a)}
${STEAM} :is(.grain,.bigplayer .bg){display:none}
${STEAM} .blob{border-radius:0;filter:none;opacity:1;mix-blend-mode:normal;background:none center/100% 100% no-repeat;transition:none;animation:gear 192s linear infinite}
${STEAM} .b1{width:546px;height:546px;left:auto;right:-200px;top:-220px;background-image:${gearImage(24, 6)}}
${STEAM} .b2{width:378px;height:378px;left:-140px;right:auto;top:auto;bottom:-150px;background-image:${gearImage(16, 5)};animation-duration:128s}
${STEAM} .b3{width:252px;height:252px;left:116px;bottom:106px;background-image:${gearImage(10, 4)};transform:rotate(9deg);animation:gear-back 80s linear infinite}
/* the shared rules that stop the wallpaper, again: the animations above would otherwise win over them */
${STEAM}:is([data-motion=still],[data-motion=off],[data-motion=static]) .blob{animation:none}
${STEAM}:is([data-motion=lite],[data-sheet],[data-clock]) .blob{animation-play-state:paused}
@keyframes gear{to{transform:rotate(360deg)}}
@keyframes gear-back{from{transform:rotate(9deg)}to{transform:rotate(-351deg)}}

/* \u2500\u2500 type: the device's serif for titles, names and figures \u2500\u2500 */
${STEAM} :is(.page-h h1,.set-title,.card-h h3,.room-h h2,.floor-h h2,.sheet-h h2,.sec-hero h2,.bigplayer h2,.hs-room h3,.ph-hi h1,.setup h1,.clock,.greet,.logo b,.ck-time,.dial .big,.wxbig .wt){font-family:var(--sp-serif)}
${STEAM} :is(.page-h h1,.set-title,.card-h h3,.room-h h2,.floor-h h2,.sheet-h h2,.sec-hero h2,.bigplayer h2,.hs-room h3,.ph-hi h1,.setup h1){color:#f3d68a;font-weight:600;letter-spacing:0;text-shadow:0 1px 0 #1a0f06}
${STEAM} .card-h h3{font-size:16px}
${STEAM} .clock{color:#f3d68a;font-weight:400;letter-spacing:-.03em;text-shadow:0 2px 0 #1a0f06}
${STEAM} :is(.sect-t,.eyebrow,.hm-h,.rt-floor,.day h4){color:#d9b356}

/* \u2500\u2500 cards and panels: leather in a brass frame, riveted at the corners \u2500\u2500 */
${STEAM} .card{background:${RIVETS},var(--sp-leather);border:2px solid var(--sp-edge)}
${STEAM} .card.tstat.running-heat{border-color:var(--heat);box-shadow:0 0 14px rgba(243,154,85,.35)}
${STEAM} .card.tstat.running-cool{border-color:var(--cool);box-shadow:0 0 14px rgba(156,203,217,.35)}
${STEAM} #sheet-root .sheet{background:${RIVETS},var(--sp-panel);border:3px solid #c9a244;border-radius:16px;box-shadow:inset 0 0 0 1px #1a0f06,0 20px 50px rgba(0,0,0,.6)}
${STEAM}[data-layout=phone] #sheet-root .sheet{border-radius:20px 20px 0 0;border-bottom:0}
${STEAM} .arrange-bar{border:2px solid #c9a244;border-radius:14px}
${STEAM} .rc{background:var(--sp-leather);border:1.5px solid rgba(169,133,58,.65);box-shadow:none}
${STEAM} .rc.lit{border-color:#e9c66a}

/* text straight on the gears gets a dark halo */
${STEAM} :is(.page-h .sub,.syncnote,.floor-h span,.ph-hi span){color:var(--ink2);text-shadow:0 0 5px #22150c,0 0 3px #22150c,0 1px 2px #22150c}

/* \u2500\u2500 navigation: its own strip of dark leather, so the gears don't run through the labels \u2500\u2500 */
${STEAM} .rail{background:rgba(26,16,10,.8);box-shadow:1px 0 0 rgba(169,133,58,.5)}
${STEAM}[data-dock=right] .rail{box-shadow:-1px 0 0 rgba(169,133,58,.5)}
${STEAM} .navbtn{color:#cdb27a}
${STEAM} .navbtn .pill{border-radius:10px}
${STEAM} .navbtn[aria-current=page]{color:#f8e6b4}
${STEAM} .navbtn[aria-current=page] .pill{background:var(--sp-brass);color:#2b1a08;box-shadow:0 0 12px rgba(var(--glow),.4)}
${STEAM} .navbtn.bell.alerting{color:#ff9d80}
${STEAM} .navbtn.bell.alerting .pill{background:rgba(190,60,30,.4);color:#ffb39c}
${STEAM} .navbtn .dot{box-shadow:0 0 0 2px #22150c}
${STEAM} .logo{border-radius:50%;background:radial-gradient(circle,#2a1b10 0 56%,#5e4410 58%,#f3d68a 66%,#b08a2c 82%,#5e4410 100%);border:0;color:#f3d68a;box-shadow:none}
${STEAM} .logo b{border:0;font-size:13px}
${STEAM}[data-bar] .rail .logo{background:radial-gradient(circle,#2a1b10 0 56%,#5e4410 58%,#f3d68a 66%,#b08a2c 82%,#5e4410 100%)}
${STEAM}[data-bar] .rail{background:var(--sp-panel);border:2px solid var(--sp-edge);border-radius:16px}

/* \u2500\u2500 buttons: dark plates in brass; polished brass when on or chosen \u2500\u2500 */
${STEAM} :is(.chip,.btn){border-radius:9px;background:#2a1b10;border:1.5px solid var(--sp-edge);color:#eed49a}
${STEAM} .iconbtn{background:#2a1b10;border:1.5px solid var(--sp-edge);color:#eed49a}
${STEAM} :is(.chip,.btn,.iconbtn):active{background:#4a3118}
${STEAM} ${BRASS_ON}{background:var(--sp-brass);border-color:#6e5214;color:#2b1a08;box-shadow:0 0 10px rgba(var(--glow),.35);--accent:#2b1a08;--ink:#2b1a08;--ink2:#4a3010;--ink3:#4a3010}
${STEAM} .hs-pick[aria-pressed=true] svg.i{color:inherit}
${STEAM} .btn.danger{background:#5a2414;border-color:#c4593a;color:#ffd0bf}
${STEAM} .hero-alert.chip{color:var(--warn)}
${STEAM} .playbtn{background:var(--sp-brass);color:#2b1a08;border:1.5px solid #6e5214}
${STEAM} .seg{border-radius:11px;background:#140c06;box-shadow:inset 0 0 0 1px #6e5620}
${STEAM} .seg button{border-radius:8px}
${STEAM} .seg button[aria-pressed=true]{background:var(--sp-brass);color:#2b1a08;box-shadow:none}
${STEAM} .switch{background:#140c06;border-color:#6e5620}
${STEAM} .switch.on{background:#8a6420;border-color:#d9b356}
${STEAM} .switch i{background:var(--sp-brass)}
${STEAM} .vmic.mic-on{background:#2f3a1c;border-color:var(--good);color:var(--good)}
${STEAM} .vmic.mic-off{background:#5a2414;border-color:#c4593a;color:#ffb39c}

/* \u2500\u2500 devices and shortcuts: each a lamp behind a porthole \u2500\u2500 */
${STEAM} :is(.tile,.sc){border:1.5px solid rgba(169,133,58,.5)}
${STEAM} :is(.tile,.sc,.rc) .ic,${STEAM} .rc .ric{background:radial-gradient(circle at 40% 35%,#3d2b1c,#150d07);box-shadow:inset 0 0 0 2px #8f702c;color:#dcc08a}
${STEAM} .tile.on{border-color:#e9c66a}
${STEAM} .tile .fill{background:linear-gradient(90deg,rgba(var(--tglow,var(--glow)),.16),rgba(var(--tglow,var(--glow)),.42))}
${STEAM} .tile.on .ic{background:radial-gradient(circle,#fff3cf 0,rgb(var(--tglow,var(--glow))) 85%);box-shadow:inset 0 0 0 2px #e9c66a,0 0 12px rgba(var(--tglow,var(--glow)),.5);color:#2b1a08}
${STEAM} .tile.on small{color:var(--ink)}
${STEAM} .tile.on .cbtn{background:#2a1b10;color:#eed49a}
${STEAM} .sc.on{background:rgba(var(--glow),.24);border-color:#e9c66a}
${STEAM} .sc.on .ic,${STEAM} .rc.lit .ric{background:var(--sp-brass);box-shadow:none;color:#2b1a08}
${STEAM} .sc.add{border-style:dashed}
${STEAM} :is(.hslider,.vslider){background:#140c06;box-shadow:inset 0 0 0 1px #6e5620}
${STEAM} .hslider i{background:var(--sp-brass);opacity:1}
${STEAM} :is(.np .vrow,.player .vrow,.gpick .vrow,.scrub) .hslider{background:none;box-shadow:none}
${STEAM} :is(.np .vrow,.player .vrow,.gpick .vrow,.scrub) .hslider::after{background:#f0cf7c}
${STEAM} .prog i{background:#e2bd62}
${STEAM} .field{background-color:#1a100a}
${STEAM} :is(.shield,.art){box-shadow:none}
${STEAM} .av i{border-color:#2a1b11}
${STEAM} .month button.today{background:var(--sp-brass)}
/* the thermostat's dial: a gauge, ticked all along, with brass knobs */
${STEAM} .dial path{stroke-linecap:butt;stroke-dasharray:3 2.2}
${STEAM} .dial circle[r="13"]{fill:#e2bd62}
${STEAM} .dial .big{color:#f8e6b4}
${STEAM} .toast{background:#efe0bb;border:2px solid var(--sp-edge);border-radius:12px;color:#2b1a08}
${STEAM} .toast svg.i{color:#7a4e10}
${STEAM} .toast button{background:#3a2616;color:#f3d68a;border-radius:8px}
${STEAM}[data-layout=phone] .card{border-radius:14px;padding:15px}
/* small screens: no room for rivets beside the text */
${STEAM}:is([data-layout=mini],[data-layout=compact]) .card{background:var(--sp-leather);border-width:1.5px}

/* \u2500\u2500 Clock Mode: black, with the time in brass over an engraved rule, which moves with it \u2500\u2500 */
${STEAM} .clockm{color:#dcb978}
${STEAM} .ck-time{color:#e9bf62;font-weight:400;letter-spacing:-.03em}
${STEAM} .ck-sub::before{content:"";flex:0 0 100%;height:5px;margin-bottom:10px;border-top:2px solid #b08a2c;border-bottom:1px solid #6e5214}
${STEAM} .ck-ctl button{border-radius:11px;border:1.5px solid #8f702c;background:#20140b;color:#eed49a}
${STEAM} .ck-ctl button.on{background:#5a4014;border-color:#e9c66a}
${STEAM} .ck-ctl button:active{background:#4a3118}
${STEAM} .ck-ctl .ck-exit{background:var(--sp-brass);border-color:#6e5214;color:#2b1a08}
${STEAM}[data-clock] .toast{background:#20140b;color:#eed49a;border-color:#8f702c;box-shadow:none}
${STEAM}[data-clock] .toast svg.i{color:#e9bf62}
`;

// \u2500\u2500 src/ui/flat-styles.js
// The Flat theme, the default (Settings \u2192 Appearance \u2192 Theme), drawn from the d3motion-pro design system: neutral surfaces with
// no tint, one accent (blue unless the display picks another), white for the main buttons, digits that never change width,
// concentric corners, and spring motion. It repaints the shared styles, which on their own are the Studio theme (frosted glass
// over a moving wallpaper); sizes and layouts stay the shared ones. It follows the display's Mode (auto, dark or light) and accent,
// and has no wallpaper, so Background and Background motion are Studio's alone. Nothing here is blurred, downloaded or animated on
// its own; the springs only change how the shared transitions move, so every data-motion mode still stills them.
// Every rule starts with .pg[data-skin=flat], so Studio and the other themes are untouched.
const F = '.pg[data-skin=flat]';

// The skill's from-rest spring (spring(p): about 12% overshoot, no jerk on the first frame) and its critically damped soft(p),
// sampled into CSS linear() curves. Older engines (Chrome before 113, Safari before 17.2) keep the shared cubic-bezier curves.
const SPRING = 'linear(0,0.075,0.252,0.468,0.678,0.855,0.986,1.07,1.113,1.124,1.113,1.09,1.063,1.037,1.015,0.999,0.989,0.983,0.982,0.984,0.987,0.99,0.994,0.996,0.998,1,1,1,1)';
const SOFT = 'linear(0,0.072,0.22,0.38,0.526,0.647,0.743,0.816,0.87,0.91,0.939,0.96,0.974,0.985,0.992,0.997,1)';

const FLAT_CSS = `
${F}{
  --font:"Inter","Plus Jakarta Sans",-apple-system,"SF Pro Text","Segoe UI",Roboto,system-ui,sans-serif;
  --r-xl:32px;--r-lg:12px;--r-md:12px;--r-sm:8px;   /* concentric: a 32px card with 20px of padding holds 12px tiles */
  --ink:#f4f4f5;--ink2:#9095a2;--ink3:#6b7080;
  --glass:#141417;--glass-hi:#1c1c20;--glass-solid:#1c1c20;
  --stroke:rgba(255,255,255,.08);--stroke-hi:rgba(255,255,255,.14);
  --sheen:inset 0 1px 0 rgba(255,255,255,.04);--shadow:0 0 0 transparent;
  --tile:#1c1c20;--tile-press:#26262b;--track:rgba(255,255,255,.07);
  --accent:#3b82f6;--accent-ink:#fff;--glow:59,130,246;   /* blue, until an accent below says otherwise */
  --good:#22c55e;--warn:#f59e0b;--bad:#ef4444;--cool:#38bdf8;--heat:#f97316;
  --scrim:rgba(0,0,0,.62);
  --amb-base:#09090b;
  --lit:245,158,11;   /* lights keep a warm color of their own: the one other accent, used only for what's lit */
  font-feature-settings:"cv11" 1,"tnum" 1;font-variant-numeric:tabular-nums;   /* every number keeps its width as it changes */
}
${F}[data-theme=light]{
  --ink:#141416;--ink2:#5c5c58;--ink3:#8b8b87;
  --glass:#fff;--glass-hi:#fff;--glass-solid:#fff;
  --stroke:rgba(0,0,0,.07);--stroke-hi:rgba(0,0,0,.12);
  --sheen:0 0 0 transparent;--shadow:0 1px 2px rgba(0,0,0,.04),0 8px 24px -4px rgba(0,0,0,.06);
  --tile:#f7f7f5;--tile-press:#eeeeea;--track:rgba(0,0,0,.06);
  --accent:#2563eb;--accent-ink:#fff;--glow:37,99,235;
  --good:#16a34a;--warn:#d97706;--bad:#dc2626;--cool:#0284c7;--heat:#ea580c;
  --scrim:rgba(20,20,22,.28);
  --amb-base:#efefec;
  --lit:217,119,6;
}
/* \u2500\u2500 accents: the same six names as Studio, tuned for neutral surfaces. Dark mode gets the bright version, light mode the deep one \u2500\u2500 */
${F}[data-accent=blue]{--accent:#3b82f6;--accent-ink:#fff;--glow:59,130,246}
${F}[data-accent=sky]{--accent:#38bdf8;--accent-ink:#04263a;--glow:56,189,248}
${F}[data-accent=mint]{--accent:#34d399;--accent-ink:#052e1f;--glow:52,211,153}
${F}[data-accent=iris]{--accent:#818cf8;--accent-ink:#11143a;--glow:129,140,248}
${F}[data-accent=coral]{--accent:#fb7185;--accent-ink:#3b0710;--glow:251,113,133}
${F}[data-accent=amber]{--accent:#f59e0b;--accent-ink:#1f1300;--glow:245,158,11}
${F}[data-theme=light][data-accent=blue]{--accent:#2563eb;--accent-ink:#fff;--glow:37,99,235}
${F}[data-theme=light][data-accent=sky]{--accent:#0284c7;--accent-ink:#fff;--glow:2,132,199}
${F}[data-theme=light][data-accent=mint]{--accent:#059669;--accent-ink:#fff;--glow:5,150,105}
${F}[data-theme=light][data-accent=iris]{--accent:#4f46e5;--accent-ink:#fff;--glow:79,70,229}
${F}[data-theme=light][data-accent=coral]{--accent:#e11d48;--accent-ink:#fff;--glow:225,29,72}
${F}[data-theme=light][data-accent=amber]{--accent:#d97706;--accent-ink:#fff;--glow:217,119,6}
@supports (transition-timing-function:linear(0,1)){${F}{--spring:${SPRING};--ease:${SOFT}}}

/* \u2500\u2500 no wallpaper and no frosted glass: flat surfaces, lighter to draw than Studio \u2500\u2500 */
${F} :is(.blob,.grain){display:none}
${F} :is(*,*::before,*::after){backdrop-filter:none;-webkit-backdrop-filter:none}
${F}[data-motion] .scrim{background:var(--scrim)}
${F}[data-theme] #sheet-root .sheet{background:var(--glass);border-color:var(--stroke-hi);box-shadow:0 40px 100px -30px rgba(0,0,0,.7)}
${F}[data-theme=light] #sheet-root .sheet{box-shadow:0 40px 100px -30px rgba(0,0,0,.25)}
${F} .toast{background:var(--glass-solid);border-color:var(--stroke-hi)}
${F}:not([data-bar]) .logo{background:var(--glass);border-color:var(--stroke)}
${F}[data-bar] .rail{background:var(--glass-solid);border-color:var(--stroke-hi)}
${F} .navbtn .dot{box-shadow:0 0 0 2px var(--amb-base)}

/* \u2500\u2500 type: tight, heavier headings; section labels as small outlined tags \u2500\u2500 */
${F} .page-h h1{font-weight:700;letter-spacing:-.03em}
${F} :is(.room-h h2,.floor-h h2,.sheet-h h2,.set-title,.bigplayer h2,.sec-hero h2){font-weight:700;letter-spacing:-.025em}
${F} :is(.card-h h3,.hs-room h3){font-weight:650;letter-spacing:-.01em}
${F} .clock{font-weight:600;letter-spacing:-.055em}
${F} .greet{font-weight:650;letter-spacing:-.02em}
${F} .dial .big{font-weight:600;letter-spacing:-.045em}
${F} .ck-time{font-weight:600;letter-spacing:-.05em}
${F} .eyebrow{display:flex;width:max-content;max-width:100%;align-self:flex-start;align-items:center;height:20px;padding:0 9px;margin-bottom:7px;border:1px solid var(--stroke-hi);border-radius:999px;font-size:10px;font-weight:650;letter-spacing:.08em;color:var(--ink2)}
${F} .np .src{color:var(--ink2);font-size:10px;letter-spacing:.08em;text-transform:uppercase}

/* \u2500\u2500 concentric corners inside rows and tiles \u2500\u2500 */
${F} :is(.alert,.sc,.cstrip,.allgood,.alarm,.set-link,.page-row,.hcard,.lock-on,.lockrow) .ic{border-radius:var(--r-sm)}
${F} .art{border-radius:var(--r-sm);box-shadow:none}
${F} .art::after{display:none}
${F}:is([data-layout=mini],[data-layout=phone]){--r-xl:22px;--r-lg:10px;--r-md:10px;--r-sm:7px}
${F}[data-layout=mini] .card{border-radius:var(--r-xl)}
${F}[data-layout=mini] .tile{border-radius:var(--r-lg)}

/* \u2500\u2500 color discipline: white (ink) for the main buttons, the accent only for what's chosen or in progress \u2500\u2500 */
${F} :is(.chip.accent,.btn.primary,.playbtn){background:var(--ink);color:var(--amb-base);border-color:transparent}
${F} .navbtn[aria-current=page] .pill{background:var(--tile);box-shadow:inset 0 0 0 1px var(--stroke-hi);color:var(--accent)}
${F} .navbtn.bell.alerting[aria-current=page] .pill{background:rgba(239,68,68,.16);color:var(--bad)}   /* red while something needs attention, on its own page too */
${F} .seg{background:var(--track)}
${F} .seg button[aria-pressed=true]{background:var(--glass-solid);color:var(--ink);box-shadow:inset 0 0 0 1px var(--stroke-hi)}
${F}[data-theme=light] .seg button[aria-pressed=true]{background:#fff;box-shadow:0 1px 2px rgba(0,0,0,.08),inset 0 0 0 1px var(--stroke)}
${F} :is(.rscenes,.kids) .chip.on{background:rgba(var(--glow),.12);border-color:rgba(var(--glow),.45);color:var(--accent)}
${F} .hslider i{background:var(--accent);opacity:1}
${F} .prog i{background:var(--accent)}
${F} .sc.on{background:rgba(var(--glow),.1);border-color:rgba(var(--glow),.42)}
${F} .sc.on .ic{background:var(--accent);color:var(--accent-ink)}
/* what's lit is warm, not blue; and a soft glow in a corner becomes a plain colored edge */
${F} .rc.lit::before{display:none}
${F} .rc.lit{border-color:rgba(var(--lit),.4)}
${F} :is(.rc.lit .ric,.ph-row.lit .ic){background:rgba(var(--lit),.16);color:rgb(var(--lit))}
${F} .sc.on.lit{background:rgba(var(--lit),.1);border-color:rgba(var(--lit),.42)}
${F} .sc.on.lit .ic{background:rgb(var(--lit));color:#1f1300}
${F}[data-theme=light] .sc.on.lit .ic{color:#fff}
${F} .chip.lit{color:rgb(var(--lit));border-color:rgba(var(--lit),.5);background:rgba(var(--lit),.12)}
/* weather and a running thermostat: no tinted wash, the color stays in the icon, the label and the edge */
${F} .gt{background:var(--tile)}
${F} .tstat:is(.running-heat,.running-cool){background-image:none}
${F} .tstat.running-heat{border-color:rgba(249,115,22,.45)}
${F} .tstat.running-cool{border-color:rgba(56,189,248,.45)}
/* people: a flat color, not a glossy gradient */
${F} .av .ph{background:var(--c) center/cover no-repeat}
${F} .av i{border-color:var(--glass)}

/* \u2500\u2500 lights: the light's own color stays the one accent of its tile, as a quiet level rather than a gradient \u2500\u2500 */
${F} .tile .fill{background:rgba(var(--tglow,var(--glow)),.26);transition:transform .6s var(--spring),opacity .3s}
${F} .tile.dragging .fill{transition:none}   /* the finger leads with no lag; letting go settles with one small overshoot */
${F} .tile.on{border-color:rgba(var(--tglow,var(--glow)),.5)}
${F}[data-theme=dark] .tile.on small{color:var(--ink2)}
${F}[data-theme=light] .tile.on{color:var(--ink)}
${F}[data-theme=light] .tile.on small{color:var(--ink2)}
${F}[data-theme=light] .tile .fill{background:rgba(var(--tglow,var(--glow)),.3)}
${F} .vslider i{background:rgba(var(--tglow,var(--glow)),.9)}

/* \u2500\u2500 Color: By kind (Settings \u2192 Appearance \u2192 Color, off unless chosen). One hue per page and kind of device, only on icons, the
   current page's pill and thin edges, never as a wash, so surfaces stay flat. Proposal and screenshots: docs/roadmap/flat-color \u2500\u2500 */
${F}[data-palette=kind]{--k-home:59,130,246;--k-rooms:245,158,11;--k-climate:249,115,22;--k-media:167,139,250;--k-security:34,197,94;--k-calendar:236,72,153;--k-tasks:20,184,166;--k-alerts:239,68,68;--k-settings:148,163,184;--k-fan:45,212,191;--k-switch:56,189,248;--k-scene:192,132,252;--k-script:129,140,248}
${F}[data-palette=kind][data-theme=light]{--k-home:37,99,235;--k-rooms:217,119,6;--k-climate:234,88,12;--k-media:124,58,237;--k-security:22,163,74;--k-calendar:219,39,119;--k-tasks:13,148,136;--k-fan:13,148,136;--k-switch:2,132,199;--k-scene:147,51,234;--k-script:79,70,229}
${F}[data-palette=kind] .navbtn[data-v=home]{--k:var(--k-home)}${F}[data-palette=kind] .navbtn[data-v=rooms]{--k:var(--k-rooms)}${F}[data-palette=kind] .navbtn[data-v=climate]{--k:var(--k-climate)}${F}[data-palette=kind] .navbtn[data-v=media]{--k:var(--k-media)}${F}[data-palette=kind] .navbtn[data-v=security]{--k:var(--k-security)}${F}[data-palette=kind] .navbtn[data-v=calendar]{--k:var(--k-calendar)}${F}[data-palette=kind] .navbtn[data-v=tasks]{--k:var(--k-tasks)}${F}[data-palette=kind] .navbtn[data-v=settings]{--k:var(--k-settings)}
${F}[data-palette=kind] .navbtn[data-v] .pill{color:rgb(var(--k,var(--k-settings)))}
${F}[data-palette=kind] .navbtn[data-v][aria-current=page] .pill{background:rgba(var(--k),.16);box-shadow:inset 0 0 0 1px rgba(var(--k),.4);color:rgb(var(--k))}
${F}[data-palette=kind] .sc[data-id^="scene."] .ic{background:rgba(var(--k-scene),.15);color:rgb(var(--k-scene))}
${F}[data-palette=kind] .sc[data-id^="script."] .ic{background:rgba(var(--k-script),.15);color:rgb(var(--k-script))}
${F}[data-palette=kind] .sc[data-id^="input_boolean."] .ic,${F}[data-palette=kind] .sc[data-id^="switch."] .ic{background:rgba(var(--k-switch),.15);color:rgb(var(--k-switch))}
${F}[data-palette=kind] .sc[data-id^="light."]:not(.on) .ic{background:rgba(var(--lit),.12);color:rgb(var(--lit))}
${F}[data-palette=kind] .tile.fan.on{border-color:rgba(var(--k-fan),.5)}${F}[data-palette=kind] .tile.fan.on .fill{background:rgba(var(--k-fan),.22)}${F}[data-palette=kind] .tile.fan .ic{color:rgb(var(--k-fan))}
${F}[data-palette=kind] .tile.sw.on{border-color:rgba(var(--k-switch),.5)}${F}[data-palette=kind] .tile.sw.on .fill{background:rgba(var(--k-switch),.22)}${F}[data-palette=kind] .tile.sw .ic{color:rgb(var(--k-switch))}
${F}[data-palette=kind] .np{border-color:rgba(var(--k-media),.35)}${F}[data-palette=kind] .np .src{color:rgb(var(--k-media))}${F}[data-palette=kind] .np .eq i{background:rgb(var(--k-media))}
${F}[data-palette=kind] .lockrow.ok .ic{background:rgba(var(--k-security),.14)}
${F}[data-palette=kind] .rc .ric{color:rgb(var(--k-rooms))}
${F}[data-palette=kind] .card-h h3,${F}[data-palette=kind] .floor-h h2{display:flex;align-items:center;gap:8px}
${F}[data-palette=kind] .floor-h h2::before{content:"";width:8px;height:8px;border-radius:3px;background:rgb(var(--k-rooms))}

/* \u2500\u2500 springs on the shared presses: pressing sinks, letting go settles back with one small overshoot \u2500\u2500 */
${F} :is(.tile,.sc,.rc,.chip,.btn,.iconbtn,.playbtn){transition-duration:.45s}
${F} .switch i{transition:transform .5s var(--spring)}
${F} .navbtn .pill{transition:background .35s var(--ease),box-shadow .35s var(--ease),transform .45s var(--spring)}
`;

// \u2500\u2500 src/ui/wxsky.js
// Enhanced animations (Settings \u2192 Climate & Weather, profile `weatherFx`): an animated sky behind Home's Outside tile and the top
// of the forecast. Drawn only with CSS: a few elements per condition that move or fade (transform and opacity), no canvas,
// images or WebGL. The idea comes from cielo-weather-card (MIT); none of its code is used. The sky follows the same state as the
// icon and label beside it, and the forecast's night rule (sun.sun), so it never says something the text doesn't.
// It moves only with data-motion=on, holds still under an open panel (on Home) and in Clock Mode, and every frame is a finished
// still picture, so lite, still, off and static show the same sky without motion.

/** The sky drawn for a Home Assistant condition: one of sun, clear, part, cloud, fog, rain, pour, storm, stormrain, snow, sleet, hail, wind, plain. */
function skyKind(cond, night = false) {
  const k = {sunny: 'sun', 'clear-night': 'clear', partlycloudy: 'part', cloudy: 'cloud', fog: 'fog', rainy: 'rain', pouring: 'pour', lightning: 'storm',
    'lightning-rainy': 'stormrain', snowy: 'snow', 'snowy-rainy': 'sleet', hail: 'hail', windy: 'wind', 'windy-variant': 'wind'}[cond] || 'plain';
  return k === 'sun' && night ? 'clear' : k;
}

/** Night for the sky: sun.sun below the horizon, or without it, before 7 or from 19 (as the forecast decides). */
const skyNight = (states, now) => { const sun = states?.['sun.sun']; return sun ? sun.state === 'below_horizon' : now.getHours() < 7 || now.getHours() >= 19; };

// --x is where the cloud sits when nothing moves: the same spot its drift (-100px to 260px) starts from, so a still sky matches a paused one.
const skyCloud = (top, w, a, d, dl) => `<i class="wx-cl" style="top:${top}%;width:${w}px;--a:${a};--d:${d}s;--dl:${dl}s;--x:${Math.round(-100 + 360 * (-dl / d))}px"></i>`;
const SKY_PARTS = {
  sun: '<i class="wx-rays"></i><i class="wx-sun"></i>',
  clear: '<i class="wx-stars"></i><i class="wx-stars b"></i><i class="wx-moon"></i>',
  cloud: skyCloud(10, 90, .5, 44, -5) + skyCloud(40, 70, .4, 58, -25) + skyCloud(68, 80, .35, 50, -40),
  fog: '<i class="wx-fog" style="top:30%;--d:20s"></i><i class="wx-fog" style="top:55%;--d:28s"></i><i class="wx-fog" style="top:78%;--d:24s"></i>',
  rain: skyCloud(6, 90, .45, 44, -5) + skyCloud(28, 70, .35, 58, -25) + '<i class="wx-rain"></i><i class="wx-rain b"></i>',
  pour: skyCloud(6, 100, .5, 40, -5) + skyCloud(30, 80, .4, 50, -25) + '<i class="wx-rain"></i><i class="wx-rain b"></i>',
  storm: '<i class="wx-flash"></i>' + skyCloud(6, 100, .5, 40, -5) + skyCloud(34, 80, .4, 50, -25),
  stormrain: '<i class="wx-flash"></i>' + skyCloud(6, 100, .45, 40, -5) + '<i class="wx-rain"></i>',
  snow: skyCloud(8, 80, .45, 50, -5) + '<i class="wx-snow"></i><i class="wx-snow b"></i>',
  sleet: skyCloud(8, 80, .45, 50, -5) + '<i class="wx-rain b"></i><i class="wx-snow"></i>',
  hail: skyCloud(8, 90, .5, 44, -5) + '<i class="wx-snow hail"></i><i class="wx-rain b"></i>',
  wind: skyCloud(14, 70, .4, 14, -3) + skyCloud(50, 56, .32, 18, -11) + skyCloud(76, 64, .28, 16, -7),
  plain: '',
};

/** The sky's HTML, the first child of the tile or the forecast's top. Partly cloudy at night keeps its clouds under a moon. */
function skyScene(cond, night = false) {
  const kind = skyKind(cond, night);
  const parts = kind === 'part' ? (night ? '<i class="wx-moon"></i>' : SKY_PARTS.sun) + skyCloud(22, 70, .6, 38, -10) + skyCloud(60, 54, .45, 52, -30) : SKY_PARTS[kind];
  return `<div class="wxsky" data-sky="${kind}"${night ? ' data-night' : ''} aria-hidden="true"><i class="wx-bg"></i>${parts}</div>`;
}

// The tile or forecast that holds a sky: .gt.out on Home, .wxbig in the forecast. Its own content sits above the sky.
const HOST = ':is(.gt.out,.wxbig):has(>.wxsky)';
const WXSKY_CSS = `
${HOST}{position:relative;isolation:isolate;overflow:hidden}
${HOST}>:not(.wxsky){position:relative;z-index:1}
${HOST}>:not(.wxsky){text-shadow:0 1px 3px rgba(0,0,0,.5)}   /* the text stays readable over a cloud or the sun */
.pg[data-theme=light] ${HOST}>:not(.wxsky){text-shadow:0 0 3px rgba(255,255,255,.85),0 0 1px rgba(255,255,255,.9)}
.gt.out:has(>.wxsky) .gi{visibility:hidden}   /* the sky draws the condition; the label still names it */
.wxsky{position:absolute;inset:0;z-index:0;overflow:hidden;border-radius:inherit;pointer-events:none;contain:strict}
.wxsky>i{position:absolute;display:block;will-change:transform}   /* each moving part on its own layer: moved, never repainted */
.wx-bg{inset:0}
.wxsky[data-sky=sun] .wx-bg{background:linear-gradient(170deg,rgba(90,170,255,.45),rgba(255,200,110,.18) 80%)}
.wxsky[data-sky=part] .wx-bg{background:linear-gradient(170deg,rgba(100,160,230,.4),rgba(200,210,230,.12))}
.wxsky:is([data-sky=cloud],[data-sky=wind],[data-sky=plain]) .wx-bg{background:linear-gradient(170deg,rgba(140,150,170,.4),rgba(90,100,120,.15))}
.wxsky:is([data-sky=rain],[data-sky=pour],[data-sky=sleet],[data-sky=hail]) .wx-bg{background:linear-gradient(170deg,rgba(70,90,130,.55),rgba(40,55,85,.2))}
.wxsky:is([data-sky=storm],[data-sky=stormrain]) .wx-bg{background:linear-gradient(170deg,rgba(60,55,100,.6),rgba(30,30,60,.25))}
.wxsky[data-sky=snow] .wx-bg{background:linear-gradient(170deg,rgba(170,190,220,.4),rgba(220,230,245,.12))}
.wxsky[data-sky=fog] .wx-bg{background:linear-gradient(170deg,rgba(160,165,175,.4),rgba(120,125,135,.2))}
.wxsky:is([data-sky=clear],[data-night]) .wx-bg{background:linear-gradient(170deg,rgba(20,30,80,.7),rgba(60,40,110,.25))}
.wx-sun{right:-46px;top:-46px;width:120px;height:120px;border-radius:50%;background:radial-gradient(circle,rgba(255,226,120,.95) 0 22%,rgba(255,200,80,.35) 34%,transparent 66%);animation:wxPulse 6s ease-in-out infinite alternate}
.wx-rays{right:-90px;top:-90px;width:240px;height:240px;border-radius:50%;background:repeating-conic-gradient(rgba(255,220,130,.16) 0 6deg,transparent 6deg 22deg);-webkit-mask:radial-gradient(circle,#000 20%,transparent 70%);mask:radial-gradient(circle,#000 20%,transparent 70%);animation:wxSpin 60s linear infinite}
.wx-moon{right:16px;top:12px;width:32px;height:32px;border-radius:50%;box-shadow:inset -9px 3px 0 0 rgba(240,240,255,.9);filter:drop-shadow(0 0 8px rgba(200,210,255,.5))}
.wx-stars{inset:0;background-image:radial-gradient(1.2px 1.2px at 12% 20%,#fff,transparent),radial-gradient(1px 1px at 30% 60%,#fff,transparent),radial-gradient(1.4px 1.4px at 55% 25%,#fff,transparent),radial-gradient(1px 1px at 70% 75%,#fff,transparent),radial-gradient(1.2px 1.2px at 85% 45%,#fff,transparent),radial-gradient(1px 1px at 20% 85%,#fff,transparent),radial-gradient(1px 1px at 45% 45%,#fff,transparent);animation:wxTwinkle 4s ease-in-out infinite alternate}
.wx-stars.b{transform:translate(17px,11px) scaleX(-1);animation-delay:-2s}
.wx-cl{left:0;height:28px;border-radius:28px;background:rgba(255,255,255,calc(var(--a,.55) * .75));animation:wxDrift var(--d,40s) linear infinite;animation-delay:var(--dl,0s)}
.wx-cl::before,.wx-cl::after{content:"";position:absolute;background:inherit;border-radius:50%}
.wx-cl::before{width:44%;height:150%;left:14%;bottom:20%}
.wx-cl::after{width:36%;height:120%;left:46%;bottom:30%}
.wxsky:not([data-sky=part]) .wx-cl{background:rgba(190,198,215,calc(var(--a,.5) * .75))}
.wx-rain{inset:-60px 0 0;background:repeating-linear-gradient(105deg,transparent 0 13px,rgba(190,215,255,.45) 13px 14px,transparent 14px 31px);-webkit-mask:repeating-linear-gradient(180deg,#000 0 14px,transparent 14px 30px);mask:repeating-linear-gradient(180deg,#000 0 14px,transparent 14px 30px);animation:wxFall .7s linear infinite}
.wx-rain.b{animation-duration:1.05s;opacity:.55;background-position:9px 0}
.wxsky[data-sky=pour] .wx-rain{animation-duration:.45s}
.wx-snow{inset:-60px 0 0;background-image:radial-gradient(2px 2px at 10% 10%,#fff,transparent),radial-gradient(2.4px 2.4px at 35% 40%,#fff,transparent),radial-gradient(1.8px 1.8px at 60% 15%,#fff,transparent),radial-gradient(2.2px 2.2px at 82% 50%,#fff,transparent),radial-gradient(2px 2px at 25% 75%,#fff,transparent),radial-gradient(1.6px 1.6px at 70% 85%,#fff,transparent);background-size:100% 60px;animation:wxSnow 6s linear infinite}
.wx-snow.b{animation-duration:9s;opacity:.6;background-size:100% 45px;left:13px}
.wx-snow.hail{animation-duration:1.4s}
.wx-flash{inset:0;background:rgba(220,220,255,.5);opacity:0;animation:wxFlash 7s infinite}
.wx-fog{left:-50%;width:200%;height:22px;border-radius:20px;background:linear-gradient(90deg,transparent,rgba(230,232,238,.35),transparent 45%,rgba(230,232,238,.3) 70%,transparent);filter:blur(4px);animation:wxFog var(--d,24s) ease-in-out infinite alternate}
.pg[data-theme=light] .wx-snow{filter:drop-shadow(0 0 1px rgba(60,90,140,.9))}
.pg[data-theme=light] .wxsky:is([data-sky=clear],[data-night]) .wx-bg{background:linear-gradient(170deg,rgba(60,80,160,.35),rgba(140,120,200,.12))}
.pg[data-theme=light] .wx-stars{filter:brightness(.4) drop-shadow(0 0 1px #446)}
.pg[data-theme=light] .wx-moon{box-shadow:inset -9px 3px 0 0 rgba(90,100,170,.85)}
@keyframes wxSpin{to{transform:rotate(360deg)}}
@keyframes wxPulse{to{transform:scale(1.08)}}
@keyframes wxTwinkle{to{opacity:.35}}
@keyframes wxDrift{from{transform:translateX(-100px)}to{transform:translateX(260px)}}
@keyframes wxFall{to{transform:translate(-8px,30px)}}
@keyframes wxSnow{to{transform:translateY(60px)}}
@keyframes wxFlash{0%,88%,92%,100%{opacity:0}89%,91%{opacity:1}90%{opacity:.2}}
@keyframes wxFog{to{transform:translateX(18%)}}
.pg:not([data-motion=on]) .wxsky *,.pg[data-clock] .wxsky *,.pg[data-sheet] .gt .wxsky *{animation-play-state:paused!important}
:is(.pg[data-motion=off],.pg[data-motion=static]) .wxsky *{animation:none!important}
:is(.pg[data-motion=off],.pg[data-motion=static]) .wx-flash{opacity:0}
:is(.pg[data-motion=off],.pg[data-motion=static]) .wx-cl{transform:translateX(var(--x))}
.pg[data-motion=static] .wx-fog{filter:none}
`;

// \u2500\u2500 src/ui/styles.js
// PG Dash additions on top of the demo styles: first run, settings controls, picker search, HA icons.









const EXTRA_CSS = `
.pg{background:var(--amb-base,#0b0d12)}
.pg[data-theme=light]{background:var(--amb-base,#e9e7f0)}
.ambient{position:absolute}
ha-icon{--mdc-icon-size:20px;display:grid;place-items:center}
.sc .ic ha-icon,.pick .ic ha-icon{--mdc-icon-size:19px}
.tile .ic ha-icon{--mdc-icon-size:22px}
.alert{animation:none}
/* \u2500\u2500 tabs \u2500\u2500 */
.pg[data-layout=wide] .climate{grid-template-columns:var(--cols,1fr 1fr 320px)}
.fanrow{display:flex;align-items:center;gap:12px;margin-top:10px;width:100%;justify-content:center;color:var(--ink2);font-size:13px;font-weight:600}
.fanrow>span{display:flex;align-items:center;gap:6px}.fanrow svg.i{width:16px;height:16px}.fanrow .seg{margin:0}
.media .art{background:var(--track) center/cover no-repeat}
.media .art.ph{display:grid;place-items:center;color:var(--ink3)}.media .art.ph svg.i{width:40%;height:40%}
.bigplayer .bg{background-size:cover;background-position:center}
.bp-empty{flex:1;display:grid;place-content:center;justify-items:center;text-align:center;gap:14px;color:var(--ink2);font-size:16px;font-weight:550}
.bp-empty>svg.i{width:48px;height:48px;color:var(--ink3)}
.scrub-gap{margin-top:auto}
.volpct{width:44px;text-align:right;font-size:13px;color:var(--ink2);font-weight:600}
.transport button[disabled]{opacity:.3;pointer-events:none}
.player.picked{border-color:rgba(var(--glow),.55);background:rgba(var(--glow),.12)}
.month button.picked:not(.today){background:var(--tile);color:var(--ink);box-shadow:inset 0 0 0 1px var(--stroke-hi)}
.cam .nofeed{position:absolute;inset:0;display:grid;place-items:center;color:rgba(255,255,255,.18)}.cam .nofeed svg.i{width:44px;height:44px}
.tlist .card-h{min-height:34px}
/* tabs on small screens */
.climate>*,.media>*,.security>*,.cal>*,.tasks>*{min-width:0}
.seg.modes{max-width:100%;overflow-x:auto;scrollbar-width:none}
/* Narrower thermostat cards (portrait, compact): every mode button fits, and setpoints shrink instead of spilling out. */
.pg:not([data-layout=wide]) .tstat .seg.modes{display:grid;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr);width:100%}
.pg:not([data-layout=wide]) .tstat .seg.modes button{padding:0 4px;justify-content:center;gap:4px;min-width:0}
.pg:not([data-layout=wide]) .tstat .sp{min-width:0;padding:6px;gap:2px}
.pg:not([data-layout=wide]) .tstat .sp b{font-size:19px}
.pg:not([data-layout=wide]) .tstat .sp .iconbtn.sm{width:32px;height:32px;flex:none}
.pg:not([data-layout=wide]) :is(.security,.media,.cal){align-items:start}
[data-layout=phone] .climate{grid-template-columns:minmax(0,1fr)}
[data-layout=phone] .navbtn{min-width:0}[data-layout=phone] .navbtn .pill{width:40px}
[data-layout=phone] .page-h .sub{display:none}
:is([data-layout=mini],[data-layout=compact]) .tstat .dial{width:min(230px,100%)}
[data-layout=mini] .tstat .dial{width:min(190px,100%)}
[data-layout=mini] .dial .big{font-size:40px}
:is([data-layout=mini],[data-layout=compact]) .bigplayer .art{width:120px;height:120px;border-radius:20px}
:is([data-layout=mini],[data-layout=compact]) .bigplayer h2{font-size:20px}
:is([data-layout=mini],[data-layout=compact]) .bigplayer{min-height:340px}
.pg:not([data-layout=wide]) .bigplayer{min-height:420px}
.player>div span .eq{display:inline-flex;height:11px;vertical-align:-1px}
.cam-stream{position:absolute;inset:0;display:block;pointer-events:none;overflow:hidden}.cam-stream hui-picture-card{display:block;width:100%;height:100%;--ha-card-border-width:0;--ha-card-border-radius:0}
.cams img.feed{width:100%;height:100%;object-fit:cover;display:block}
.cams[data-n="1"]{grid-template-rows:1fr}
.cams[data-n="2"]{grid-template-rows:1fr 1fr}.cams[data-n="2"] .cam{grid-column:span 2}
.cams[data-n="4"],.cams[data-n="5"]{grid-template-rows:1.3fr 1fr 1fr}
.cams[data-n="4"] .cam:last-child{grid-column:span 2}
.cams[data-n=many]{grid-template-rows:none;grid-auto-rows:minmax(150px,1fr);height:auto;min-height:100%}.cams[data-n=many] .cam:first-child{grid-column:auto}
/* Mini: one column that scrolls. Two cameras side by side across the top, the rest three to a row under them (in this display's order),
   then the locks and the doors and windows. One camera alone is a wide picture of a set height; three are three across. */
.pg[data-layout=mini] .view[data-key=security]{overflow-y:auto;scrollbar-width:none}
.pg[data-layout=mini] .security{grid-template-columns:minmax(0,1fr);height:auto}
.pg[data-layout=mini] .security>.card.scroll{overflow:visible;max-height:none;height:auto;-webkit-mask-image:none;mask-image:none}
.pg[data-layout=mini] .cams{grid-template-columns:repeat(6,minmax(0,1fr));grid-template-rows:none;grid-auto-rows:auto;height:auto;min-height:0;gap:10px}
.pg[data-layout=mini] .cams .cam{grid-column:span 2;aspect-ratio:16/9;min-height:0;height:auto}
.pg[data-layout=mini] .cams:not([data-n="3"]) .cam:nth-child(-n+2){grid-column:span 3}
.pg[data-layout=mini] .cams[data-n="1"] .cam:first-child{grid-column:1/-1;aspect-ratio:auto;height:240px}
.pg[data-tiny] .cams{gap:8px}
.pg[data-tiny] .cams[data-n="1"] .cam:first-child{height:170px}
.pg[data-tiny] .cams .cam:not(:nth-child(-n+2)) .lbl small,.pg[data-tiny] .cams[data-n="3"] .cam .lbl small{display:none}
.security.nocams{grid-template-columns:minmax(0,640px)}
.alarmseg{margin:0 0 14px;width:100%;display:flex}.alarmseg button{flex:1}
.sect-count{display:flex;justify-content:space-between;align-items:baseline}.sect-count span{text-transform:none;letter-spacing:0;font-weight:700;color:var(--warn);font-size:12.5px}
.sect-btn{display:flex;width:100%;justify-content:space-between;align-items:baseline;text-align:left;background:none;border:0;cursor:pointer;font:inherit}
.sect-btn span{text-transform:none;letter-spacing:0;font-weight:600;color:var(--accent);font-size:12.5px}
.lockrow.opening.ok .ic{color:var(--good);background:color-mix(in srgb,var(--good) 12%,transparent)}
.lockrow.opening.open .ic{color:var(--warn);background:color-mix(in srgb,var(--warn) 20%,transparent)}
.lockrow.opening.open.bad{border-color:color-mix(in srgb,var(--bad) 45%,var(--stroke));background:color-mix(in srgb,var(--bad) 8%,var(--tile))}
.lockrow.opening.open.bad .ic{color:var(--bad);background:color-mix(in srgb,var(--bad) 18%,transparent)}
.lockrow.opening.open span{color:var(--ink)}
.lockrow.opening.unknown .ic{color:var(--ink3,var(--ink2));background:var(--track);opacity:.75}
.lockrow .open-for{margin-left:auto;flex:none;padding:4px 10px;border-radius:999px;font-size:12.5px;font-weight:700;font-variant-numeric:tabular-nums;color:var(--warn);background:color-mix(in srgb,var(--warn) 16%,transparent)}
.lockrow.bad .open-for{color:var(--bad);background:color-mix(in srgb,var(--bad) 16%,transparent)}
.cal .page-h .end,.page-h .end{display:flex;gap:8px;align-items:center}
.pg[data-layout=wide] .tasks{grid-template-columns:repeat(var(--n,3),minmax(0,1fr))}
.tadd{display:flex;gap:8px;margin:0 0 8px}.tadd .field{flex:1;min-width:0;height:40px}
.task[disabled]{cursor:default}
.tasks-empty{display:flex;gap:22px;align-items:flex-start;max-width:720px}
.tasks-empty h2{margin:4px 0 8px;font-size:20px}.tasks-empty p{margin:0;color:var(--ink2);line-height:1.5;font-size:14.5px}
/* alarm row is a button that opens Kiosk Satellite's alarms */
button.alarm{width:100%;text-align:left;color:inherit;font:inherit;transition:transform .3s var(--spring),background .2s}
.alarm .go{margin-left:auto;color:var(--ink3);display:grid}.alarm .go svg.i{width:18px;height:18px}
/* shortcuts: edit mode drag-to-move */
.chip.sc-more{height:40px!important;margin:-10px 0;padding:0 14px!important;color:var(--ink)}
.pg[data-layout=mini] .chip.sc-more{height:34px!important;margin:-8px 0 -4px}
.chip.sc-more .i{color:var(--accent)}
.sc-card.editing .shortcuts{margin:-12px;padding:12px}
/* \u2500\u2500 shared press-and-hold: what's held sinks in a little (_sink in index.js). A tap doesn't move it, so nothing here uses :active. \u2500\u2500 */
.chip[data-hold]:active{transform:none}
/* \u2500\u2500 shared press-and-hold: arranging any section (wiggle, drag, hide badge, grip) \u2500\u2500 */
.wiggle{animation:wig .32s ease-in-out infinite alternate}
.wiggle:nth-child(2n){animation-delay:-.16s}
/* big cards bob instead of tilting (tilted thin borders shimmer); list rows stay still and show their grip */
.cam.wiggle,.rc.wiggle{animation-name:wig-s}
@keyframes wig-s{from{transform:translateY(-1px)}to{transform:translateY(1px)}}
.wiggle.by-grip{animation:none}
[data-move]{position:relative;touch-action:none;cursor:grab;-webkit-user-select:none;user-select:none}
.pg[data-layout] [data-move]:not(.by-grip){touch-action:none}   /* a phone's own tile and button rules would let the page scroll instead */
[data-move].by-grip{touch-action:pan-y;cursor:default}
[data-move] .rm{position:absolute;top:-7px;left:-7px;width:24px;height:24px;border-radius:50%;background:var(--bad);color:#fff;display:grid;place-items:center;z-index:3;box-shadow:0 2px 8px rgba(0,0,0,.4);cursor:pointer}
[data-move] .rm svg.i{width:14px;height:14px;stroke-width:3}
.tile[data-move] .rm,.cam[data-move] .rm,.rc[data-move] .rm{top:7px;left:7px}
.grip{margin-left:auto;width:44px;height:44px;margin-right:-6px;display:grid;place-items:center;color:var(--ink2);touch-action:none;cursor:grab;flex:none}
.grip svg.i{width:22px;height:22px}
.lifting{animation:none!important;scale:1.04;transition:scale .2s var(--spring),box-shadow .2s;z-index:20;box-shadow:0 18px 40px -12px rgba(0,0,0,.6)!important;cursor:grabbing}
.tiles.arranging{overflow-y:auto;max-height:none;padding:8px;margin:-8px}
.arrange-bar{position:absolute;z-index:55;left:50%;bottom:22px;transform:translateX(-50%);display:flex;align-items:center;gap:10px;padding:8px 8px 8px 18px;border-radius:30px;
  background:var(--glass-solid);border:1px solid var(--stroke-hi);box-shadow:0 18px 50px -12px rgba(0,0,0,.6);white-space:nowrap;max-width:calc(100% - 24px)}
.arrange-bar>span{display:flex;align-items:center;gap:10px;min-width:0;overflow:hidden}
.arrange-bar>span svg.i{width:18px;height:18px;color:var(--accent);flex:none}
.arrange-bar b{font-size:14.5px;font-weight:650}
.arrange-bar small{font-size:12.5px;color:var(--ink2);font-weight:550;overflow:hidden;text-overflow:ellipsis}
.arrange-bar .chip{height:38px}
[data-layout=portrait] .arrange-bar,[data-layout=phone] .arrange-bar{bottom:96px}
[data-layout=phone] .arrange-bar small,[data-layout=mini] .arrange-bar small{display:none}
.menu-gap{height:6px}
.menu-id{display:block;margin:12px auto 0;max-width:100%;padding:4px 8px;background:none;border:0;border-radius:8px;font:inherit;font-size:12px;line-height:1.3;color:var(--ink2);text-align:center;overflow-wrap:anywhere;-webkit-user-select:text;user-select:text;cursor:copy}
.row-id{flex:1 1 0;min-width:0;max-width:42%;contain:inline-size;text-align:right;font:400 11px/1.3 ui-monospace,Menlo,Consolas,monospace;color:var(--ink2);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;-webkit-user-select:text;user-select:text}
.gpick>.row-id{grid-column:2/-1;max-width:none;margin:2px 0 0;text-align:left}.hidden-list .gn>.row-id~button{margin-left:12px}
.rs-lines .page-row{flex-wrap:wrap}.rs-lines .page-row>.row-id{order:9;flex-basis:100%;max-width:none;margin:0;text-align:left}
[data-layout=phone] .pick,[data-layout=mini] .pick,[data-tiny] .pick,[data-layout=phone] .hidden-list .gn,[data-layout=mini] .hidden-list .gn,[data-tiny] .hidden-list .gn{flex-wrap:wrap}
[data-layout=phone] .pick>.row-id,[data-layout=mini] .pick>.row-id,[data-tiny] .pick>.row-id{order:9;flex-basis:100%;max-width:none;margin:-4px 0 0 50px;text-align:left}
[data-layout=phone] .hidden-list .gn>.row-id,[data-layout=mini] .hidden-list .gn>.row-id,[data-tiny] .hidden-list .gn>.row-id{order:9;flex-basis:100%;max-width:none;margin:-6px 0 0;text-align:left}
[data-layout=portrait] #toasts,[data-layout=phone] #toasts{bottom:96px}
[data-arranging] #toasts{bottom:90px}
[data-arranging][data-layout=portrait] #toasts,[data-arranging][data-layout=phone] #toasts{bottom:164px}
/* upright, with the navigation at the top; the bottom is the default (the other positions are in nav-styles.js) */
[data-dock=top]:is([data-layout=portrait],[data-layout=phone]) .rail{top:14px;bottom:auto}
[data-dock=top]:is([data-layout=portrait],[data-layout=phone]) #view>.view{padding-top:86px;padding-bottom:24px}
[data-dock=top][data-layout=phone] #view>.view{padding-top:68px}
[data-dock=top]:is([data-layout=portrait],[data-layout=phone]) .arrange-bar{bottom:18px}
[data-dock=top]:is([data-layout=portrait],[data-layout=phone]) #toasts{bottom:24px}
[data-dock=top][data-arranging]:is([data-layout=portrait],[data-layout=phone]) #toasts{bottom:90px}
.tools .chip svg.i{width:16px;height:16px}
/* press-and-hold options */
.actions-list{display:flex;flex-direction:column;gap:8px}
.actions-list .gn{width:100%;text-align:left;font:inherit;font-size:15px;font-weight:600;color:inherit;transition:transform .3s var(--spring)}
.gsw-t{display:flex;flex-direction:column;gap:2px;min-width:0}.gsw-t b{font-weight:600}.gsw-t small{font-size:12.5px;font-weight:500;color:var(--ink2)}
.gn.gsw>.switch{flex:none;margin-left:auto}
/* A room card's line: at most two lines; what's open comes first, in Security's colors */
.rc .rc-line{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden}
.rc .rc-line i{font-style:normal}
.rc .rc-open{font-weight:650;white-space:nowrap}.rc .rc-open svg.i{width:1.15em;height:1.15em;vertical-align:-.2em;margin-right:3px}
.rc .rc-open.bad{color:var(--bad)}.rc .rc-open.warn{color:var(--warn)}
/* Appearance \u2192 Accent-colored light sliders: lights fill in the accent; the bulb's color stays on its icon and color button */
.pg[data-sliders=accent] .lt{--tglow:var(--glow)!important}
.pg[data-sliders=accent] .tile.lt.on .ic{color:rgb(var(--bulb))}
.pg[data-sliders=accent] .tile.lt.on .cbtn{box-shadow:inset 0 0 0 3px var(--c)}
.cam .ts.live{display:flex;align-items:center;gap:6px;letter-spacing:.04em}.cam .ts.live i{width:8px;height:8px;border-radius:50%;background:#ff4d4d;box-shadow:0 0 0 2px rgba(255,77,77,.25)}
.rename{display:flex;gap:10px}.rename .field{flex:1;min-width:0}
.hint{color:var(--ink2);font-size:13px;margin:10px 2px 0}
.linkbtn{font:inherit;color:var(--accent);background:none;border:0;padding:0;cursor:pointer;font-weight:600}
/* overflow:clip, not hidden: a focused input must never scroll the whole dashboard sideways */
.pg,.pg .ui,.pg .app,.pg main{overflow:clip}
.ct-sw{grid-template-columns:repeat(5,52px);justify-content:start}
/* rows size to their content: never squeeze a 2-line shortcut or a tile's status line */
.sc-card .shortcuts{grid-auto-rows:max-content}
.pg[data-layout=compact] .roomcard .tiles{grid-auto-rows:minmax(106px,auto)}
.pg[data-layout=compact] .tile .ic{width:36px;height:36px}
.pg[data-layout=wide] .roomcard .tiles{grid-auto-rows:minmax(118px,168px);flex:1;max-height:360px}
.empty{color:var(--ink2);font-size:14px;padding:6px 2px}

/* first run */
.setup{height:100%;display:grid;place-items:center;overflow:auto;scrollbar-width:none}
.setup .card{width:min(860px,100%);padding:28px}
.setup h1{margin:0;font-size:30px;font-weight:650;letter-spacing:-.03em}
.setup p{margin:6px 0 18px;color:var(--ink2);font-size:15px}
.setup .floor-t{font-size:12px;font-weight:650;letter-spacing:.08em;text-transform:uppercase;color:var(--ink3);margin:16px 0 8px}
.setup .pickrooms{display:flex;flex-wrap:wrap;gap:8px}
.setup .pickrooms .chip{height:44px;padding:0 18px;font-size:14.5px}
.setup .chip[aria-pressed=true]{background:rgba(var(--glow),.2);border-color:rgba(var(--glow),.6);color:var(--accent)}
.pg[data-setup] .rail{display:none}
.pg[data-setup] .app{grid-template-columns:minmax(0,1fr)!important}
.pg[data-setup] main{padding:16px!important}
.pg[data-setup] #view>.view{padding-bottom:0;height:100%;min-height:0}
.setup .card{margin:auto}
.dchoices{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:12px}
.dchoice{position:relative;display:flex;flex-direction:column;align-items:center;justify-content:flex-start;gap:4px;min-height:150px;padding:18px 12px 14px;border-radius:var(--r-lg);background:var(--tile);border:1.5px solid var(--stroke-hi);color:var(--ink);font:inherit;text-align:center}
.dchoice:active{background:var(--tile-press)}
.dchoice svg.i{width:40px;height:40px;margin-bottom:8px;color:var(--ink2)}
.dchoice svg.dev{width:100%;max-width:120px;height:72px;margin-bottom:6px;fill:var(--track);stroke:var(--ink2);stroke-width:1.2;stroke-linecap:round}
.dchoices.sizes .dchoice{padding-top:30px}   /* the widest drawings stay clear of the Detected tag */
.dchoice svg.dev text{fill:var(--ink2);stroke:none;font:700 6px var(--font);text-anchor:middle}
.dchoice[aria-pressed=true] svg.dev text{fill:var(--accent)}
.dchoice b{font-size:16px;font-weight:650}
.dchoice .rng{font-size:13.5px;font-weight:600;color:var(--ink2)}
.dchoice small{font-size:12.5px;line-height:1.3;color:var(--ink2)}
.dchoice .tag{position:absolute;top:8px;right:8px;padding:2px 8px;border-radius:9px;background:rgba(var(--glow),.2);color:var(--accent);font-size:11px;font-style:normal;font-weight:600}
.dchoice[aria-pressed=true]{border-color:rgba(var(--glow),.8);background:rgba(var(--glow),.14)}
.dchoice[aria-pressed=true] svg{color:var(--accent);stroke:var(--accent)}
/* the buttons stay in view while a long list of rooms scrolls under them */
.setup-nav{position:sticky;bottom:0;z-index:1;display:flex;gap:8px;margin-top:22px}
.setup .pickrooms~.setup-nav{margin:14px -12px -12px;padding:12px;border-radius:24px;background:var(--glass-solid)}
.setup-nav .chip{height:44px;padding:0 18px;font-size:14.5px}
.setup-nav .go{margin-left:auto;min-width:96px;justify-content:center}
.setup-nav .go[disabled]{opacity:.4;pointer-events:none}
/* Quick Setup: the presets, and the review's on/off chips (a check or a plus says which, beside the color) */
.dchoices.presets{grid-template-columns:repeat(4,minmax(0,1fr))}
.pg[data-layout=portrait] .dchoices.presets{grid-template-columns:1fr 1fr}
.quick~.setup-nav{margin:14px -12px -12px;padding:12px;border-radius:24px;background:var(--glass-solid)}
.q-h{display:flex;align-items:center;gap:4px 10px;flex-wrap:wrap;min-height:44px;margin:18px 0 4px}
.q-h:first-child{margin-top:0}
.q-h h2{margin:0;font-size:18px;font-weight:650}
.q-h>span,.q-sub{font-size:13.5px;color:var(--ink2)}
.setup .qall{height:44px;padding:0 16px;font-size:13.5px}
.q-h .qall{margin-left:auto}
.setup .pickrooms .qt{padding:0 12px 0 16px;gap:8px;max-width:100%}
.qt>span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.qt svg.i{flex:none;width:18px;height:18px}
.qt[aria-pressed=false]{color:var(--ink2)}
.qt.own small{font-size:12px;color:var(--ink2)}
.q-note{display:flex;gap:10px;align-items:flex-start;margin-top:12px;padding:10px 14px;border-radius:16px;background:var(--tile);font-size:13.5px;color:var(--ink2)}
.q-note svg.i{flex:none;width:18px;height:18px;color:var(--warn)}
.q-group{margin-bottom:8px}
.q-group .page-row{width:100%;padding:6px 14px;border:0}
.q-group .page-row svg.i{flex:none;width:18px;height:18px;color:var(--ink2)}
.q-items{padding:10px 0 8px}
.q-items .qall{margin-top:8px}
/* a phone has no bar to clear during setup, and its smaller chips are for pages, not questions */
.pg[data-setup][data-layout=phone] #view>.view{padding-bottom:var(--sab)}
.pg[data-layout=phone] .setup .chip{height:44px}
/* short screens (Echo Show 5) and phones: the question fits with less around it */
.pg[data-setup]:is([data-layout=mini],[data-layout=phone]) main{padding:8px!important}
.pg:is([data-layout=mini],[data-layout=phone]) .setup .card{padding:16px}
.pg:is([data-layout=mini],[data-layout=phone]) .setup h1{font-size:22px}
.pg:is([data-layout=mini],[data-layout=phone]) .setup p{font-size:13.5px;margin:4px 0 12px}
.pg[data-layout=mini] .dchoice{min-height:0;padding:12px 8px 10px}
.pg[data-layout=mini] .dchoices.sizes .dchoice{padding-top:26px}
.pg[data-layout=mini] .dchoice svg.i{width:30px;height:30px;margin-bottom:4px}
.pg[data-layout=mini] .dchoice svg.dev{height:52px;margin-bottom:2px}
.pg[data-layout=mini] .dchoices+.setup-nav{margin-top:12px}
.pg[data-layout=phone] .dchoices{grid-template-columns:1fr}
.pg:is([data-layout=portrait],[data-layout=phone]) .dchoices.sizes{grid-template-columns:1fr 1fr}
.pg[data-layout=phone] .dchoice{min-height:0}

/* Default spacing from the device profile (densityFor in core/device.js). Standard, the usual case, has no rules. */
.pg[data-density=tight]{--gap:10px}
.pg[data-density=tight] .view .card{padding:14px}
.pg[data-density=tight] .roomcard .tiles{gap:8px!important}
.pg[data-density=roomy]{--gap:18px}
.pg[data-density=roomy] .view .card{padding:24px}
.pg[data-density=roomy] .roomcard .tiles{gap:14px!important}
.pg[data-density=roomy] .roomcard .tile{min-height:84px}

/* Home's Status card: the chevron's tap area is 44px, set into the card's padding so the title row stays its usual height */
.st-h .fold{flex:none;display:grid;place-items:center;width:44px;height:44px;margin:-12px -10px -12px auto;border-radius:14px;color:var(--ink2)}
.st-h .fold:active{background:var(--tile-press)}
.home .folded .card-h{margin-bottom:0}
.fold-n{display:grid;place-items:center;min-width:24px;height:24px;padding:0 7px;border-radius:12px;background:var(--accent);color:var(--accent-ink);font-size:13.5px;font-weight:750}
.fold-n[hidden]{display:none}
.chip.lit{color:var(--accent);border-color:rgba(var(--glow),.55);background:rgba(var(--glow),.14)}
.sheet-h .end{display:flex;gap:8px;align-items:center;flex:none}
.pg[data-layout=mini] .bigplayer .groups{gap:6px}
.pg[data-layout=mini] .bigplayer .groups .chip{height:34px;padding:0 8px;font-size:12px;gap:4px}
.pg[data-layout=mini] .bigplayer .groups .pc{max-width:80px}
/* Settings \u2192 Pages: each row with a grip that moves it in the dock */
.pg-row{display:flex;align-items:center;gap:4px;border-radius:16px}
.pg-row .page-row{flex:1;min-width:0}
.pg-row .grip{margin:0 0 0 -6px;background:none;border:0;border-radius:12px;padding:0}
.pg-row.off .page-row>:is(.ic,b){opacity:.55}
.pg[data-layout] .pg-row .grip{touch-action:none}   /* a phone's buttons otherwise let the page scroll */
.pg-row.lifting{background:var(--glass-solid);scale:1.01}
.pg-order+.pg-row{margin-top:6px}
.set-note .i{width:16px;height:16px;vertical-align:-3px}
.gpick{display:grid;grid-template-columns:38px minmax(0,1fr) 28px;align-content:start;cursor:pointer}
.gpick.self{cursor:default}
.gpick>.vrow{grid-column:1/-1}
.a-people{grid-area:people;flex:none}
/* Weather & climate: outside and inside as two matching tiles. Each shows what it is and its icon, the temperature, then two lines. */
.a-glance{grid-area:glance;flex:none}
.pg[data-layout] .view .a-glance{padding:12px}
.gtiles{display:flex;gap:10px}
.a-glance .alarm{margin-top:10px}
.gt{--c:var(--cool);flex:1 1 0;min-width:0;display:grid;grid-template-columns:minmax(0,1fr) auto;grid-template-areas:"l i" "t t" "d d";align-items:center;align-content:space-between;gap:0 6px;padding:13px 14px 14px;border-radius:20px;border:1px solid var(--stroke);text-align:left;color:inherit;font:inherit;background:linear-gradient(155deg,color-mix(in srgb,var(--c) 17%,transparent),transparent 70%),var(--tile)}
.gt.in{--c:var(--accent)}
.gl{grid-area:l;font-size:13px;font-weight:600;color:var(--ink2);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.gi,.gi>span,.gi .dual{display:flex;align-items:center}
.gi{grid-area:i;height:26px}.gi svg.i{width:26px;height:26px;stroke-width:1.5}.gi .dual svg.i{width:20px;height:20px}
.gi .h{color:var(--heat)}.gi .c{color:var(--cool)}.gi .dim{opacity:.45}
.gv{grid-area:t;font-size:44px;font-weight:300;letter-spacing:-.03em;line-height:1;margin:10px 0 9px}
.gd{grid-area:d;min-width:0;font-size:13px;line-height:1.45;color:var(--ink2)}
.gd>*{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.gd>b{color:var(--ink);font-weight:600}
.pg:not([data-layout=phone]) .gdo{display:none}   /* a narrow tile: the lit flame or snowflake says it */
.pg:is([data-layout=wide],[data-layout=compact]) .gt{padding:11px 12px 12px;border-radius:18px}
.pg:is([data-layout=wide],[data-layout=compact]) .gv{font-size:38px;margin:7px 0}
.pg[data-layout=compact] .gv{font-size:30px;margin:4px 0}
/* Mini: one strip beside the clock: a small Outside or Inside above the icon and temperature */
.pg[data-layout=mini] .view .a-glance{padding:6px;display:flex}
.pg[data-layout=mini] .gtiles{flex:1;gap:6px}
.pg[data-layout=mini] .gt{display:flex;flex-wrap:wrap;justify-content:center;align-content:center;gap:0 8px;padding:2px 8px;border-radius:14px}
.pg[data-layout=mini] .gl{flex:0 0 100%;text-align:center;font-size:11px;line-height:12px}
.pg[data-layout=mini] .gi{height:22px}
.pg[data-layout=mini] .gd{display:none}
.pg[data-layout=mini] .gv{order:2;font-size:22px;font-weight:400;margin:0}
.pg[data-layout=mini] .gi svg.i{width:22px;height:22px}.pg[data-layout=mini] .gi .dual svg.i{width:15px;height:15px}
.pg[data-layout=mini] .hero{min-width:0}.pg[data-layout=mini] .hero-sub{min-width:0}.pg[data-layout=mini] .date{overflow:hidden;text-overflow:ellipsis}
/* the menu that chooses a tile's source */
.src-list{display:flex;flex-direction:column;gap:8px}.src-list .sect-t{margin:10px 2px 0}
.src-list .pick{width:100%;color:inherit;font:inherit;cursor:pointer}
.src-acts{display:flex;gap:8px;margin:0 0 14px}.src-acts .chip{height:40px}
.pg:is([data-layout=compact],[data-layout=mini]) .a-people{display:none!important}
/* no shortcuts yet: one wide button */
.sc.add.first{grid-column:1/-1;flex-direction:row;gap:8px;min-height:72px;font-size:16px;font-weight:650;color:var(--ink)}
.sc.add.first .i{width:20px;height:20px;color:var(--accent)}
:is(.a-agenda,.sc-card).folded{min-height:0!important}
.pg[data-layout=portrait] :is(.a-agenda,.sc-card).folded{align-self:start}   /* two share a row there */
.roomcard.folded{flex:none}
/* An arrangement of one's own (Home layout, landscape): any cards can share a column, so each keeps a usable height and a full column scrolls. */
.home.own .col{overflow-y:auto;overscroll-behavior:contain;scrollbar-width:none;margin:-12px;padding:12px}
.home.own .col>.card{flex-shrink:0!important}
.home.own .roomcard:not(.folded){min-height:330px}
.home.own .a-agenda:not(.folded){min-height:220px}
.home.own .a-sc:not(.folded,.none){min-height:230px}
/* Arranging Home: cards as equal blocks in their columns */
.homearr{display:flex;flex-direction:column}
.hcols{flex:1;min-height:0;display:grid;gap:var(--gap);padding-bottom:84px}
.hcols[data-n="3"]{grid-template-columns:repeat(3,minmax(0,1fr))}
.hcols[data-n="2"]{grid-template-columns:repeat(2,minmax(0,1fr))}
.hcols[data-n="4"]{grid-template-columns:repeat(4,minmax(0,1fr))}
.pg[data-layout=wide] .hcols{overflow-y:auto;scrollbar-width:none;margin:0 -10px;padding:10px 10px 84px}
.pg:not([data-layout=wide]) .homearr{height:auto;min-height:100%}
.pg:not([data-layout=wide]) .hcols{flex:1 0 auto}
.pg[data-layout=mini] .hcard{height:60px;gap:8px;padding:0 10px}
.pg[data-layout=mini] .hcard .ic{width:34px;height:34px}
.pg[data-layout=mini] .hcard b{font-size:13.5px}
/* A page in an arrangement of its own (pagegrid.js). Landscape tablets: columns as tall as the page, each scrolling if its blocks don't fit. Elsewhere the page scrolls. */
.pgrid{display:grid;gap:var(--gap);align-items:start}
.pcol{display:flex;flex-direction:column;gap:var(--gap);min-width:0}
.pcol.full{grid-column:1/-1}
.pgrid.floors .floor{margin-bottom:6px}
.pg .pgrid .month{max-width:470px;margin-inline:auto;width:100%}
.pg[data-layout=wide] .pgrid:not(.floors){align-items:stretch;grid-template-rows:minmax(0,1fr)}
.pg[data-layout=wide] .pgrid:not(.floors)>.pcol{min-height:0;overflow-y:auto;overscroll-behavior:contain;scrollbar-width:none;margin:-12px;padding:12px}
.pg[data-layout=wide] .pgrid .pcol>.card{flex:1 0 auto}
.pg[data-layout=wide] .pgrid .pcol>.card.scroll{flex:1 1 auto;height:auto;min-height:130px}   /* a short list stays short beside something that can use the room */
.pg[data-layout=wide] .pgrid .pcol>.card.scroll:is(:has(~.cams),.cams~*){flex-grow:0;-webkit-mask-image:none}
.pg[data-layout=wide] .pgrid .pcol>.cams{flex:1 0 330px;height:auto}
.pg[data-layout=wide] .pgrid .pcol>.bigplayer{min-height:440px}
.pg[data-layout=wide] .pgrid .tstat:not(:only-child) .dial{width:min(210px,100%)}
.pg[data-layout=wide] .pgrid .tstat:not(:only-child) .dial .big{font-size:42px}
.sec-hero:not(:first-child){margin-top:20px}
.alerts-v .pgrid{flex:1;min-height:0}
.hs-top{flex:none;margin-bottom:var(--gap)}
.hcols[data-n="1"]{width:min(560px,100%);margin:0 auto}
.hcol{display:flex;flex-direction:column;gap:12px;padding:12px;border-radius:var(--r-xl);border:1.5px dashed var(--stroke-hi);min-height:120px}
.hcard{display:flex;align-items:center;gap:14px;height:86px;flex:none;padding:0 16px;border-radius:var(--r-lg);background:var(--glass-solid);border:1px solid var(--stroke-hi)}
.hcard.wiggle{animation-name:wig-s}
.hcard .ic{width:42px;height:42px;border-radius:13px;display:grid;place-items:center;flex:none;background:rgba(var(--glow),.16);color:var(--accent)}
.hcard b{font-size:16px;font-weight:650;min-width:0;overflow:hidden;text-overflow:ellipsis}
.hcard .gp{margin-left:auto;color:var(--ink3);display:grid}
.pg:is([data-layout=portrait],[data-layout=phone]) .hcols{padding-bottom:70px}
.row-end{display:flex;gap:8px;flex:none}
/* Media: shuffle and repeat beside the transport, a position bar to drag, and volume in the list */
.transport{align-items:flex-start}
.transport>.iconbtn{margin-top:11px}
.mode{display:grid;justify-items:center;gap:5px;width:76px;margin-top:11px;color:var(--ink2);background:none;border:0;font:inherit}
.mode small{font-size:11.5px;font-weight:600;white-space:nowrap}
.mode.on{color:var(--accent)}
.mode.on .iconbtn{background:rgba(var(--glow),.22);color:var(--accent);box-shadow:inset 0 0 0 1.5px var(--accent)}
.mode:active .iconbtn{transform:scale(.9)}
.groups .pc{max-width:150px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.bigplayer{overflow:clip} /* its blurred artwork is larger than the card: hidden would still let focus scroll it */
.player{cursor:pointer}
.player>.vrow{grid-column:2/-1;margin-top:-6px}
.player>.vrow .chip{height:38px}
.mpick{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
.pg[data-layout=phone] .mpick{grid-template-columns:minmax(0,1fr)}
.pg[data-layout=phone] .transport{gap:8px}
.pg[data-layout=phone] .mode{width:66px}

/* settings */
/* The list of sections: the whole page on narrow screens, the left side on wide ones. */
.set-list{display:grid;grid-auto-rows:max-content;grid-template-columns:repeat(auto-fit,minmax(min(340px,100%),1fr));gap:var(--gap);align-items:start}
.set-group.card{padding:14px 10px 8px}
.set-group .sect-t{margin:0 10px 6px}
.set-link{display:flex;align-items:center;gap:12px;width:100%;min-height:56px;padding:7px 10px;border-radius:16px;color:var(--ink);text-align:left;font:inherit}
.set-link:active{background:var(--tile-press)}
.set-link .ic{width:36px;height:36px;border-radius:12px;display:grid;place-items:center;flex:none;background:var(--track);color:var(--ink2)}
.set-link .ic svg.i{width:19px;height:19px}
.set-link .t{flex:1;min-width:0}
.set-link b{display:block;font-size:15px;font-weight:600}
.set-link small{display:block;margin-top:1px;font-size:12.5px;color:var(--ink2);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.set-link .go{flex:none;display:grid;color:var(--ink3)}.set-link .go svg.i{width:18px;height:18px}
.set-link[aria-current=page]{background:var(--tile)}
.set-link[aria-current=page] .ic{background:rgba(var(--glow),.2);color:var(--accent)}
.set-h.page-h{align-items:center;gap:12px}
.set-h .iconbtn{flex:none}
:is(.set-h h1,.set-title){outline:0}
.settings-v:not(.split)>.set-col{max-width:820px}
.settings-v.split{display:flex;flex-direction:column;overflow:hidden;padding-bottom:0}
.split>.page-h{flex:none}
.set-split{flex:1;min-height:0;display:grid;grid-template-columns:minmax(290px,330px) minmax(0,1fr);gap:var(--gap)}
.split .set-list{grid-template-columns:minmax(0,1fr)}
.split .set-list,.set-pane{min-height:0;overflow-y:auto;overscroll-behavior:contain;scrollbar-width:none;padding-bottom:20px;align-content:start}
.set-pane .set-col{max-width:860px}
.set-title{margin:4px 6px 14px;font-size:22px;font-weight:650;letter-spacing:-.02em;line-height:1.1}
.set-note{margin:10px 4px 2px;font-size:13px;line-height:1.4;color:var(--ink2)}
.card-h+.set-note{margin:-4px 0 12px}
.set-val{margin-left:auto;font-size:14.5px;font-weight:600}
.settings-v .page-row{width:100%}
.settings-v .card-h{flex-wrap:wrap;gap:2px 10px}.settings-v .card-h h3{white-space:nowrap}
.set-col .card>.set-row:first-child,.set-col .card-h+.set-row{border-top:0;padding-top:0}
.set-col .card>.set-row:last-child{padding-bottom:0}
.set-col .card-h+.set-row{padding-top:2px}
.set-row.inline{flex-wrap:nowrap}.set-row.inline>div:first-child{min-width:0}
.settings-v .seg button{height:40px}.settings-v .swatches button{width:40px;height:40px}
.settings-v .backup-list b{color:var(--ink);font-size:14.5px}
.page-list.cols{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(250px,100%),1fr))}
.page-list.cols .page-row{min-width:0}.page-row>b:first-child{padding-left:6px}
.page-list.cols b{min-width:0;overflow:hidden;text-overflow:ellipsis}
.empty .chip{margin:10px 4px 0;vertical-align:middle}
/* Find a Device, and rows with a second line */
.find-box{margin:12px 0 14px}.sheet .seg+.players-pick{margin-top:12px}.pick.say small{white-space:normal;overflow:visible;-webkit-line-clamp:none;display:block;line-height:1.35}
.place-ha{margin-bottom:12px}.find-dev{margin-top:10px}.find-dev .players-pick{max-height:none;overflow:visible}
.find-list .pick .st{background:none;color:var(--ink3)}.find-list .find-on .st{color:var(--good)}.find-list .find-add .st{color:var(--accent)}
.find-why{margin-top:0}.find-often{margin:2px 0 4px}
.page-row.two .t{flex:1;min-width:0;display:flex;flex-direction:column;gap:1px;padding-left:6px}.page-row.two .t>*{padding:0;text-align:left;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.page-row.two>b.num{flex:none;font-size:16px;font-weight:600;padding-right:6px}
.rs-lines{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(240px,100%),1fr));gap:8px}.rs-lines .page-row{position:relative;min-width:0}.rs-lines .page-row small{color:var(--ink2);font-size:14px}.rs-lines .page-row.lit small{color:var(--accent);font-weight:600}
.vslider[data-vs^='cover.'] .val{font-size:21px}
.cover-btns{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:10px}.cover-btns .btn[disabled]{opacity:.4}
/* Interface lock: ways into adding and arranging aren't shown */
.pg[data-locked] [data-act=add-sc],.pg[data-locked] [data-act=home-add],.pg[data-locked] [data-act=home-room-open],.pg[data-locked] [data-act=show-hidden],.pg[data-locked] [data-act=show-ignored]{display:none}
.lock-on{display:flex;gap:14px;align-items:flex-start;margin-bottom:16px}.lock-on .ic{flex:none;width:44px;height:44px;border-radius:14px;display:grid;place-items:center;background:rgba(var(--glow),.16);color:var(--accent)}.lock-on b{display:block;font-size:17px}.lock-on div>span{font-size:14px;line-height:1.45;color:var(--ink2)}
/* The Dashboard Tutorial */
.lesson h1{outline:0}.lesson .lesson-skip{display:flex;flex-wrap:wrap;justify-content:center;align-items:baseline;gap:4px 8px;margin:14px 0 0;text-align:center}.lesson-skip small{color:var(--ink3)}.lesson-menu .gn .st{margin-left:0}
.lesson .setup-nav{flex-wrap:wrap}.lesson .card{width:min(620px,100%)}.lesson p{line-height:1.5;margin:10px 0}.lesson .eyebrow{margin-bottom:4px}
.lesson-stage{display:grid;place-items:center;padding:10px 0}.lesson-lamp{width:min(230px,80%);touch-action:pan-y;text-align:left;font:inherit;color:inherit;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}
.lesson-stage.two{grid-template-columns:repeat(2,minmax(0,230px));justify-content:center;gap:12px}.lesson-stage.two .lesson-lamp{width:100%}.lesson .lesson-colors{display:flex;flex-wrap:wrap;justify-content:center;gap:10px;margin:4px 0 0;min-height:44px}.lesson .lesson-say{min-height:3em;text-align:center}.lesson-menu .gn{flex-wrap:wrap}.lesson-menu .gn[aria-pressed=true]{border-color:rgba(var(--glow),.6)}.lesson-menu .note{flex-basis:100%;margin:0;padding-left:46px;text-align:left;white-space:normal}
.lesson-art{width:min(320px,100%);height:auto;fill:var(--track);stroke:none}.lesson-art .pg0{fill:none;stroke:var(--stroke-hi);stroke-width:2}.lesson-art .cd{fill:var(--tile-press)}.lesson-art .rg{fill:rgba(var(--glow),.25)}.lesson-art .dt{fill:var(--accent)}
.pg:is([data-layout=mini],[data-layout=phone]) .lesson p{font-size:14px;margin:6px 0}.pg[data-layout=mini] .lesson-menu{display:grid;grid-template-columns:1fr 1fr}.pg[data-layout=mini] .lesson-art{width:200px}.pg[data-layout=mini] .lesson .lesson-say{min-height:0}
/* Theme picker: each theme drawn small, in its own colors whichever one is in use */
.skins{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;padding:4px 0 14px}
.skin{display:flex;flex-direction:column;min-width:0;padding:8px;border-radius:16px;background:var(--tile);border:2px solid var(--stroke);color:var(--ink);text-align:left}
.skin:active{background:var(--tile-press)}
.skin[aria-pressed=true]{border-color:var(--accent)}
.skin .pv{display:block;flex:none;width:100%;height:auto;border-radius:9px}
.skin b{display:flex;align-items:center;gap:6px;margin:8px 4px 0;font-size:14.5px;font-weight:600}
.skin b svg.i{width:16px;height:16px;margin-left:auto;stroke-width:2.6;color:var(--accent)}
.skin small{display:block;margin:2px 4px 2px;font-size:12.5px;color:var(--ink2)}
.settings-v{height:100%;overflow-y:auto;scrollbar-width:none;padding-bottom:24px}
.field{height:44px;border-radius:14px;padding:0 14px;background:var(--tile);border:1px solid var(--stroke-hi);color:var(--ink);font:inherit;font-size:14.5px;font-weight:550;min-width:220px;max-width:100%}
select.field{appearance:none;-webkit-appearance:none;padding-right:36px;background-image:linear-gradient(45deg,transparent 50%,var(--ink2) 50%),linear-gradient(135deg,var(--ink2) 50%,transparent 50%);background-position:calc(100% - 20px) 19px,calc(100% - 15px) 19px;background-size:5px 5px;background-repeat:no-repeat}
select.field option,select.field optgroup{background:var(--glass-solid);color:var(--ink)}
.set-row{flex-wrap:wrap}
.set-row>div:first-child{min-width:180px;flex:1}
.hidden-list{display:flex;flex-direction:column;gap:8px}
.hidden-list .gn>button{margin-left:auto}
.set-col{display:flex;flex-direction:column;gap:var(--gap);min-width:0}
.page-list{display:flex;flex-direction:column;gap:6px;margin-top:4px}
.page-row{display:flex;align-items:center;gap:12px;min-height:52px;padding:6px 10px 6px 8px;border-radius:16px;background:var(--tile);text-align:left;color:var(--ink);font:inherit}
.page-row .ic{width:36px;height:36px;border-radius:12px;display:grid;place-items:center;background:var(--track);color:var(--ink2);flex:none}
.page-row .ic svg.i{width:18px;height:18px}
.page-row b{font-size:14.5px;font-weight:600;flex:1}
.page-row small{font-size:12.5px;color:var(--ink3);text-align:right}
.page-row[aria-checked=true] .ic{background:rgba(var(--glow),.16);color:var(--accent)}
.page-row .switch{flex:none}
.kv{display:grid;grid-template-columns:auto 1fr;gap:6px 16px;font-size:13.5px;color:var(--ink2)}
.kv b{color:var(--ink);font-weight:600}

.about .sect-t{margin:14px 0 6px}
.about .kv{grid-template-columns:118px minmax(0,1fr)}
.about .kv b{overflow-wrap:anywhere}

/* picker */
.picker-top{display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin-bottom:14px}
.picker-top .seg{flex:none}
.search{flex:1;min-width:200px;display:flex;align-items:center;gap:8px;height:44px;padding:0 14px;border-radius:14px;background:var(--tile);border:1px solid var(--stroke-hi)}
.search input{flex:1;background:none;border:0;outline:0;color:var(--ink);font:inherit;font-size:14.5px;min-width:0}
.search svg.i{width:18px;height:18px;color:var(--ink3)}
.picker{max-height:min(420px,calc(var(--pg-h,800px) / var(--z,1) - 260px))}
.pick small{max-width:100%}

/* sheets */
#sheet-root .sheet{max-height:calc(100% - 40px)}
.sheet .tools{display:flex;gap:8px;flex-wrap:wrap;margin-top:18px}
.np .art{background-size:cover;background-position:center}
.np .art.ph{display:grid;place-items:center;color:var(--ink2)}
.np .art.ph::after{display:none}
.tile .pct:empty{display:none}
.av{background-size:cover;background-position:center}
.syncnote{font-size:12px;color:var(--ink3);margin-left:auto}

/* Section 3: color, fans and the room panel */
.tile .pct{margin-left:auto}
.cbtn{--c:var(--stroke-hi);width:40px;height:40px;flex:none;border-radius:50%;display:grid;place-items:center;background:var(--track);color:var(--ink);margin-left:8px;box-shadow:inset 0 0 0 2px var(--c);cursor:pointer;transition:transform .3s var(--spring)}
.cbtn:active{transform:scale(.88)}
.cbtn svg.i{width:19px;height:19px}
.tile.on .cbtn{background:rgba(255,255,255,.92);color:#2a2a2a}
.sc{position:relative}
.sc .cbtn{position:absolute;top:8px;right:8px;width:36px;height:36px}
.sc .cbtn svg.i{width:17px;height:17px}
[data-layout=mini] .cbtn,[data-tiny] .cbtn{width:32px;height:32px}
.lpane{min-width:0}
.ltabs{margin:0 0 14px}
.ltabs button{height:38px}
.levels{display:flex;gap:8px;flex-wrap:wrap;align-items:center}
.levels .chip{height:40px;padding:0 16px}
.ct-sw.swatches{grid-template-columns:repeat(auto-fill,44px);gap:10px;margin:0 0 6px}
.cpick{--v:0;--h:30;position:relative;height:44px;border-radius:22px;margin-top:12px;touch-action:none;cursor:pointer;box-shadow:inset 0 0 0 1px rgba(0,0,0,.18)}
.cpick.hue{background:linear-gradient(90deg,hsl(0,100%,50%),hsl(60,100%,50%),hsl(120,100%,50%),hsl(180,100%,50%),hsl(240,100%,50%),hsl(300,100%,50%),hsl(360,100%,50%))}
.cpick.sat{background:linear-gradient(90deg,#fff,hsl(var(--h),100%,50%))}
.cpick i{position:absolute;top:50%;left:calc(18px + var(--v) * (100% - 36px));width:32px;height:32px;margin:-16px 0 0 -16px;border-radius:50%;border:3px solid #fff;box-shadow:0 1px 8px rgba(0,0,0,.5);pointer-events:none}
.cpick.hue i{background:hsl(var(--h),100%,50%)}
.cpick.sat i{background:transparent}
.fx{display:flex;gap:8px;flex-wrap:wrap}
.fx .chip{height:40px}
.fx.scroll.long{max-height:212px;overflow-y:auto;scrollbar-width:thin;align-content:flex-start;padding:2px}
.sect-t .n{margin-left:8px;font-weight:600;letter-spacing:0;text-transform:none;color:var(--ink3)}
.iconbtn.fanic.on svg{animation:spin calc(2.4s / var(--spd,1)) linear infinite}
.room-panel{display:flex;flex-direction:column;gap:6px}
.room-panel .rs-group+.rs-group{margin-top:10px}
.room-panel .tiles{gap:10px}
.room-panel .tile{min-height:104px}
.room-panel .rscenes{margin-top:0;padding-top:0}
.room-panel .np{margin-top:0}
.room-panel .more-off{margin-top:10px;height:40px}
.tile .ic{flex:none}
/* Home's room card holds every device: compact tiles past six, and the tile area scrolls when they don't fit */
.roomcard{min-height:0}
.roomcard .tiles{min-height:0;overflow-y:auto;overscroll-behavior:contain;scrollbar-width:none;align-content:start}
/* Rows give a little (112px down to 106px) when the card is short, e.g. with two players below; only past that does the area scroll */
.roomcard .tiles.many{grid-auto-rows:minmax(106px,112px)!important;max-height:none!important;flex:0 1 auto;gap:10px}
.roomcard .tiles.many .tile{min-height:0;padding:8px 12px}
.roomcard .tiles.many .tile .ic{width:34px;height:34px}
.roomcard .tiles.many .tile .ic svg.i{width:19px;height:19px}
.roomcard .tiles.many .tile b{margin-top:4px;font-size:14px;line-height:1.2;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden}
.roomcard .tiles.many .tile .pct{font-size:17px}
.roomcard .tiles.many .cbtn{width:36px;height:36px}
[data-layout=phone] .room-panel .tiles{grid-template-columns:repeat(2,1fr)!important}
/* Home room card in portrait and landscape (Follow-up 3; very short mini screens keep their own tiles): shorter light and fan tiles, so more controls fit above the fold.
   Icon on the left; the name across the top (up to two lines); status, level and the color button below it.
   The whole tile still takes taps, holds and sideways drags; the color button keeps a 36px target. */
.pg:is([data-layout=portrait],[data-layout=wide],[data-layout=compact],[data-layout=mini]:not([data-tiny])) .roomcard .tiles,.pg:is([data-layout=portrait],[data-layout=wide],[data-layout=compact],[data-layout=mini]:not([data-tiny])) .roomcard .tiles.many{grid-auto-rows:max-content!important;gap:10px}
.pg:is([data-layout=portrait],[data-layout=wide],[data-layout=compact],[data-layout=mini]:not([data-tiny])) .roomcard .tile{display:grid;grid-template-columns:auto minmax(0,1fr) auto auto;grid-template-areas:"ic b b b" "ic s pct cb";align-items:center;align-content:center;column-gap:10px;row-gap:2px;min-height:74px;padding:10px 12px}
.pg:is([data-layout=portrait],[data-layout=wide],[data-layout=compact],[data-layout=mini]:not([data-tiny])) .roomcard .tile>.top,.pg:is([data-layout=portrait],[data-layout=wide],[data-layout=compact],[data-layout=mini]:not([data-tiny])) .roomcard .tile>span:last-child{display:contents}
.pg:is([data-layout=portrait],[data-layout=wide],[data-layout=compact],[data-layout=mini]:not([data-tiny])) .roomcard .tile .ic{grid-area:ic;width:36px;height:36px}
.pg:is([data-layout=portrait],[data-layout=wide],[data-layout=compact],[data-layout=mini]:not([data-tiny])) .roomcard .tile .ic svg.i{width:20px;height:20px}
.pg:is([data-layout=portrait],[data-layout=wide],[data-layout=compact],[data-layout=mini]:not([data-tiny])) .roomcard .tile b{grid-area:b;margin:0;font-size:15px;line-height:1.2;display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden;overflow-wrap:anywhere}
.pg:is([data-layout=portrait],[data-layout=wide],[data-layout=compact],[data-layout=mini]:not([data-tiny])) .roomcard .tile small{grid-area:s;margin:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.pg:is([data-layout=portrait],[data-layout=wide],[data-layout=compact],[data-layout=mini]:not([data-tiny])) .roomcard .tile .pct{grid-area:pct;margin:0;font-size:15px;font-weight:650}
.pg:is([data-layout=portrait],[data-layout=wide],[data-layout=compact],[data-layout=mini]:not([data-tiny])) .roomcard .tile .cbtn{grid-area:cb;margin:0;width:36px;height:36px}
.pg:is([data-layout=portrait],[data-layout=wide],[data-layout=compact],[data-layout=mini]:not([data-tiny])) .roomcard .tile .cbtn svg.i{width:17px;height:17px}
/* With a level to show (a dimmed light, or any drag), the level takes the status word's place: the fill shows it too,
   and the group or effect name is still in the light's panel */
.pg:is([data-layout=portrait],[data-layout=wide],[data-layout=compact],[data-layout=mini]:not([data-tiny])) .roomcard .tile:is(.lvl,.dragging) small{display:none}
.pg:is([data-layout=portrait],[data-layout=wide],[data-layout=compact],[data-layout=mini]:not([data-tiny])) .roomcard .tile:is(.lvl,.dragging) .pct{grid-column:2/4;grid-row:2;justify-self:start}
/* A fan's status line already names its speed; its level shows only while dragging */
.pg:is([data-layout=portrait],[data-layout=wide],[data-layout=compact],[data-layout=mini]:not([data-tiny])) .roomcard .tile.fan:not(.dragging) .pct{display:none}
/* Landscape: as many columns as keep a tile about as wide as it is in portrait */
.pg:is([data-layout=wide],[data-layout=compact],[data-layout=mini]:not([data-tiny])) .roomcard .tiles{grid-template-columns:repeat(auto-fill,minmax(160px,1fr))!important}
/* Players on Home and in room panels: transport, then volume and Browse along the bottom */
.home-media{display:flex;flex-direction:column;gap:8px;flex:none}
.home-media.none{margin-top:12px}
.hm-h{display:flex;align-items:center;justify-content:space-between;margin:8px 2px 4px;flex:none;font-size:11.5px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:var(--ink3)}
.hm-h .chip{height:28px;padding:0 11px;font-size:12.5px;letter-spacing:0;text-transform:none}
.hm-h .chip svg.i{width:15px;height:15px}
.home-media .np{margin-top:0}
.np{position:relative}
.np.idle .art.ph{opacity:.6}
.np .np-foot{grid-column:1/-1;display:flex;align-items:center;gap:8px;min-width:0;margin-top:-2px}
.np .np-foot>.vrow,.np .np-foot>span:first-child{flex:1;min-width:0}
.np .browse-btn{margin-right:4px}
.home-media .np:not(.multi){grid-template-columns:64px 1fr auto}
.home-media .np:not(.multi) .art{width:64px;height:64px;border-radius:14px}
.hm-h+.home-media .np:first-child{margin-top:0}
.vrow{display:flex;align-items:center;gap:8px;min-width:0}
.vrow>svg.i{width:18px;height:18px;color:var(--ink2);flex:none;margin:0 6px}
.vrow .hslider{height:32px;border-radius:16px;touch-action:pan-y}
.vrow .hslider i{border-radius:16px}
.vrow .hslider.muted i{opacity:.35}
.vrow .volpct{font-size:12.5px;color:var(--ink2);min-width:46px;text-align:right;flex:none}
.vrow .vlabel{font-size:13px;color:var(--ink2);font-weight:600;min-width:58px;text-align:center}
.vrow.step{flex:0 1 auto}
/* whose volume it is, when a TV shows its sound bar's */
.vrow .vfrom{flex:0 1 auto;min-width:0;max-width:38%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:12.5px;font-weight:600;color:var(--ink2)}
.vrow.big .vfrom{font-size:14px}
[data-layout=mini] .player .vfrom{display:none}   /* no room beside the slider; the large player says it */
.vrow .iconbtn.sm{flex:none}
.vmute.on{color:var(--warn,#e5534b)}
/* Player rows (Home, room panels): a thin music-app volume bar with a round knob; the touch area stays 28px tall */
:is(.np .vrow,.player .vrow,.gpick .vrow,.scrub) .hslider{height:28px;background:none;border-radius:0;overflow:visible}
:is(.np .vrow,.player .vrow,.gpick .vrow,.scrub) .hslider::before{content:"";position:absolute;left:0;right:0;top:50%;height:4px;margin-top:-2px;border-radius:2px;background:var(--stroke-hi)}
:is(.np .vrow,.player .vrow,.gpick .vrow,.scrub) .hslider i{inset:auto;left:0;right:0;top:50%;height:4px;margin-top:-2px;border-radius:2px;opacity:1}
:is(.np .vrow,.player .vrow,.gpick .vrow,.scrub) .hslider::after{content:"";position:absolute;top:50%;left:calc(var(--v) * 100%);width:14px;height:14px;margin:-7px 0 0 -7px;border-radius:50%;background:var(--ink);box-shadow:0 1px 4px rgba(0,0,0,.35);transition:transform .15s var(--ease)}
:is(.np .vrow,.player .vrow,.gpick .vrow,.scrub) .hslider.dragging::after{transform:scale(1.3)}
:is(.np .vrow,.player .vrow,.gpick .vrow,.scrub) .hslider.muted i,:is(.np .vrow,.player .vrow,.gpick .vrow,.scrub) .hslider.muted::after{opacity:.4}
:is(.np,.player,.gpick) .vrow .iconbtn.sm{width:32px;height:32px}:is(.np,.player,.gpick) .vrow .iconbtn.sm svg.i{width:17px;height:17px}
.scrub .hslider{touch-action:pan-y}
.np.multi .np-foot .hslider{height:24px}
.vrow.big .hslider{height:40px;border-radius:20px}.vrow.big .hslider i{border-radius:20px}
.vrow.big .iconbtn.sm{width:44px;height:44px}
.vrow.big .volpct{font-size:14px}
.bigplayer .vol{min-height:40px}
.bigplayer .vrow.big:not(.step){flex:1}
.np.multi{grid-template-columns:52px 1fr auto;gap:10px;padding:9px 10px}
.np.multi .art{width:52px;height:52px;border-radius:12px}
.np.multi .playbtn{width:44px;height:44px}
.np-add{display:flex;align-items:center;gap:12px;padding:12px 14px;border-radius:var(--r-lg);border:1.5px dashed var(--stroke-hi);color:var(--ink2);text-align:left;background:transparent}
.np-add>svg.i{width:22px;height:22px;flex:none;color:var(--accent)}
.np-add b{display:block;font-size:14.5px;color:var(--ink)}
.np-add small{display:block;font-size:12px;color:var(--ink3)}
.home-media.arranging .np{grid-template-columns:52px 1fr}
.home-media.arranging .np .art{width:52px;height:52px}
[data-layout=mini] :is(.home-media,.hm-h){display:none}
/* Choosing Home players */
.players-pick{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px;max-height:min(460px,calc(var(--pg-h,800px) / var(--z,1) - 220px));overflow:auto}
.players-pick .sect-t{grid-column:1/-1;margin:8px 2px 0}
.players-pick .sect-t:first-child{margin-top:0}
.pick[disabled]{opacity:.45}
.players-pick .pick{width:100%;color:inherit;font:inherit;cursor:pointer}.players-pick .pick .t{min-width:0;flex:1}
.players-pick .pick small.eid{font-family:ui-monospace,Menlo,Consolas,monospace;font-size:11px;white-space:normal;overflow-wrap:anywhere}
.pick-foot{display:flex;flex-wrap:wrap;gap:8px;margin-top:14px}
.rs-media{display:flex;flex-direction:column;gap:8px}.rs-media .sect-t{margin-bottom:0}.rs-media .more-off{align-self:flex-start}
.player-info{margin-bottom:14px}.player-info .set-note{margin:0 0 10px}.player-info>.set-note:last-child{margin:10px 0 0}
.eid-row{display:flex;flex-direction:column;gap:3px;padding:10px 12px;border-radius:12px;background:var(--tile);border:1px solid var(--stroke)}.eid-row+.eid-row{margin-top:6px}
.eid-row code{font:500 13px/1.35 ui-monospace,Menlo,Consolas,monospace;overflow-wrap:anywhere;user-select:text;-webkit-user-select:text}.eid-main code{font-size:16px;color:var(--accent)}.eid-row small{color:var(--ink3);font-size:12px}
[data-layout=phone] .players-pick{grid-template-columns:minmax(0,1fr)}
/* The media browser */
#sheet-root .sheet.browse-sheet{width:min(880px,calc(100% - 60px));height:min(640px,calc(100% - 60px));display:flex;flex-direction:column}
.browse-sheet .sheet-h{flex:none}
.browse-sheet .bsrc{flex:none;margin:0 0 12px;align-self:flex-start;max-width:100%;overflow-x:auto}
.browse-sheet .bbody{flex:1;min-height:0;overflow-y:auto;overscroll-behavior:contain;scrollbar-width:none}
.blist{display:grid;grid-template-columns:repeat(2,1fr);gap:8px}
.bitem{display:flex;align-items:center;gap:6px;padding-right:8px;border-radius:var(--r-md);background:var(--tile);border:1px solid var(--stroke);min-width:0}
.bitem.dim{opacity:.5}
.bmain{flex:1;min-width:0;display:flex;align-items:center;gap:12px;padding:8px;text-align:left}
.bmain .bt{width:56px;height:56px;border-radius:10px;flex:none;background:var(--track) center/cover no-repeat;display:grid;place-items:center;color:var(--ink2)}
.bmain .bt svg.i{width:24px;height:24px}
.bmain .bx{min-width:0;flex:1}
.bmain b{display:block;font-size:14px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.bmain small{display:block;font-size:12px;color:var(--ink3);text-transform:capitalize}
.bmain .go{color:var(--ink3);flex:none}.bmain .go svg.i{width:18px;height:18px}
.bitem .bplay{flex:none}
.pg:is([data-layout=phone],[data-layout=portrait]) .blist{grid-template-columns:1fr}
.pg:is([data-layout=mini],[data-layout=phone],[data-layout=compact]) #sheet-root .sheet.browse-sheet{width:calc(100% - 24px);height:calc(100% - 24px)}
/* Up next doesn't scroll by itself where the page does: a swipe over it moves the page. On a wide Home nothing else moves and
   the card's height is fixed, so there the list scrolls, as Shortcuts does, and every event can be reached. */
.a-agenda .agenda{flex:1;min-height:0;overflow:hidden;flex-wrap:wrap;align-content:flex-start}
.a-agenda .agenda>*{width:100%;flex:none}
.pg[data-layout=wide] .a-agenda .agenda{flex-wrap:nowrap;overflow-y:auto;scrollbar-width:none;overscroll-behavior:contain}
@media (prefers-reduced-motion: reduce){.iconbtn.fanic.on svg,.tile.fan.on .ic svg{animation:none}}

/* Section 7: people, the expanded forecast and calendar choices */
/* Family photos fill the card: as large as fit in one row, up to a size that suits the layout, and no smaller than a finger needs (more then go on a second row). */
.people{--min:44px;--max:64px;--gap-av:14px;flex-wrap:wrap;justify-content:space-evenly;gap:12px var(--gap-av);padding:3px;container-type:inline-size}
.pg[data-layout=wide] .people{--min:36px;--gap-av:8px}   /* a narrow column: six still make one row */
.pg[data-layout=portrait] .people{--max:104px;--gap-av:20px}
.people .av{--av:clamp(var(--min),calc((100cqw - (var(--n,5) - 1)*var(--gap-av))/var(--n,5) - 1px),var(--max));flex:none;width:44px;height:44px;width:var(--av);height:var(--av);font-size:calc(var(--av)*.36)}
.people .av i{width:max(14px,calc(var(--av)*.22));height:max(14px,calc(var(--av)*.22))}
.a-people .card-h{margin-bottom:12px}
.av{--ring:var(--ink3);box-shadow:0 0 0 2.5px var(--ring);background:none;padding:0;border:0;font:inherit;color:#fff;cursor:pointer;flex:none;transition:transform .3s var(--spring)}
.av .ph{position:absolute;inset:0;border-radius:50%;display:grid;place-items:center;background:linear-gradient(140deg,var(--c),color-mix(in srgb,var(--c) 55%,#000)) center/cover no-repeat;transition:filter .3s}
.av .ph[style]{background-size:cover;background-position:center}
.av.away,.av.ring-away{filter:none}
.av.ring-home{--ring:var(--good)}
.av.ring-away{--ring:var(--cool)}
.av.ring-offline{--ring:var(--bad)}
.av.ring-offline .ph{filter:grayscale(1) brightness(.75)}
.av.ring-unknown{--ring:var(--ink3)}
.av i{z-index:1;background:var(--ink3)}
.av i.dot-home{background:var(--good)}.av i.dot-away{background:var(--cool)}
.av.ring-offline i{background:var(--bad)}
.av.ring-unknown i.dot-none{display:none}
.pg[data-theme=light] .av i{border-color:#fff}
.av.big{width:64px;height:64px;font-size:22px;box-shadow:0 0 0 3px var(--ring)}
.av.big i{width:18px;height:18px}
#sheet-root .sheet.person-sheet{width:min(760px,calc(100% - 60px));height:min(640px,calc(100% - 40px));display:flex;flex-direction:column}
.person-sheet .sheet-h,.person-sheet .pstatus,.person-sheet .sheet-actions{flex:none}
.pstatus{display:flex;gap:10px;flex-wrap:wrap;margin-bottom:14px}
.pchip{--ring:var(--ink3);display:inline-flex;align-items:center;gap:8px;height:40px;padding:0 14px;border-radius:20px;background:var(--tile);border:1px solid var(--stroke)}
.pchip.ring-home{--ring:var(--good)}.pchip.ring-away{--ring:var(--cool)}.pchip.ring-offline{--ring:var(--bad)}
.pchip i{width:12px;height:12px;border-radius:50%;background:var(--ring)}
.pchip b{font-size:14px;font-weight:600}
.pphone{display:flex;align-items:center;gap:10px;flex:1;min-width:240px;padding:6px 12px 6px 6px;border-radius:16px;background:var(--tile)}
.pphone .ic{width:32px;height:32px;border-radius:10px;display:grid;place-items:center;background:var(--track);color:var(--ink2);flex:none}
.pphone .ic svg.i{width:17px;height:17px}
.pphone.offline .ic{color:var(--bad);background:color-mix(in srgb,var(--bad) 16%,transparent)}
.pphone b{display:block;font-size:13.5px;font-weight:600}
.pphone span{font-size:12.5px;color:var(--ink2)}
.phint{flex:none;display:flex;gap:8px;align-items:flex-start;margin:-4px 0 12px;font-size:12.5px;color:var(--ink2)}
.phint svg.i{width:15px;height:15px;flex:none;color:var(--warn);margin-top:1px}
.phint b{color:var(--ink);font-weight:600}
.pmap{flex:1;min-height:220px;border-radius:20px;overflow:hidden;background:var(--track);position:relative}
.pmap>*{position:absolute;inset:0;height:100%;display:block}
.pmap.last::after{content:'Last known position';position:absolute;right:10px;top:10px;z-index:500;font-size:12px;font-weight:600;padding:4px 10px;border-radius:12px;background:rgba(0,0,0,.6);color:#fff;pointer-events:none}
.pmap-empty{flex:1;min-height:160px;border-radius:20px;background:var(--tile);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;text-align:center;padding:20px;color:var(--ink2)}
.pmap-empty svg.i{width:30px;height:30px;color:var(--ink3)}
.pmap-empty b{color:var(--ink);font-size:15px}
.pmap-empty span{font-size:13px;max-width:420px}
#sheet-root .sheet.wx-sheet{width:min(980px,calc(100% - 60px));height:min(720px,calc(100% - 40px));display:flex;flex-direction:column}
.wx-sheet .sheet-h{flex:none}
.wbody{flex:1;min-height:0;overflow-y:auto;overscroll-behavior:contain;scrollbar-width:none}
.wtopline{display:grid;grid-template-columns:minmax(220px,.8fr) 2fr;gap:14px;align-items:stretch}
.wxbig{display:flex;align-items:center;gap:16px;padding:16px 18px;border-radius:20px;background:var(--tile)}
.wxbig .wic svg.i{width:58px;height:58px;color:var(--accent)}
.wxbig .wt{font-size:58px;font-weight:300;line-height:1;letter-spacing:-.03em}
.wxbig .wc{font-size:17px;font-weight:600;margin-top:4px}
.wxbig .wsub{font-size:13px;color:var(--ink2);margin-top:3px}
.wstats{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px}
.wstat{position:relative;padding:12px 14px;border-radius:18px;background:var(--tile);min-width:0}
.wstat .lbl{display:flex;align-items:center;gap:6px;font-size:12.5px;color:var(--ink3);font-weight:550}
.wstat .lbl svg.i{width:15px;height:15px}
.wstat .big{display:block;font-size:20px;font-weight:600;margin:6px 0 4px}
.wstat .rows div{display:flex;justify-content:space-between;gap:8px;font-size:12.5px;color:var(--ink2);padding:1px 0}
.wstat .rows b{font-weight:600;color:var(--ink)}
.wstat .compass{position:absolute;right:10px;top:10px;width:40px;height:40px;color:var(--ink3)}
.compass circle{fill:none;stroke:currentColor;stroke-width:1.2}.compass .tick{stroke:currentColor;stroke-width:1.2}
.compass .needle{fill:var(--accent)}
.whours{overflow-x:auto;overscroll-behavior-x:contain;scrollbar-width:none;border-radius:18px;background:var(--tile);padding:6px 0 10px}
.whours .track{position:relative}
.wcurve{display:block}
.wcurve path{fill:none;stroke:var(--accent);stroke-width:2;stroke-linejoin:round;stroke-linecap:round}
.wcurve circle{fill:var(--accent)}
.hrow{display:flex}
.hr{width:64px;flex:none;display:flex;flex-direction:column;align-items:center;gap:4px;font-size:12.5px;color:var(--ink2)}
.hr svg.i{width:20px;height:20px;color:var(--ink)}
.hr b{font-size:14px;color:var(--ink);font-weight:600}
.hr small{font-size:11.5px;color:var(--cool);min-height:14px}
.hr.now time{color:var(--accent);font-weight:650}
.wdays{display:flex;flex-direction:column;gap:2px;border-radius:18px;background:var(--tile);padding:6px 14px}
.wday{display:grid;grid-template-columns:minmax(90px,1.1fr) 26px minmax(80px,1fr) 44px 40px minmax(90px,2fr) 40px;gap:10px;align-items:center;min-height:42px;font-size:14px}
.wday b{font-weight:600}
.wday .ic svg.i{width:22px;height:22px}
.wday .lab{color:var(--ink2);font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.wday .wet{color:var(--cool);font-size:12.5px;text-align:right}
.wday .lo{color:var(--ink3);text-align:right}
.wday .hi{text-align:right}
.wday .range{position:relative;height:6px;border-radius:3px;background:var(--track)}
.wday .range i{position:absolute;top:0;bottom:0;border-radius:3px;background:linear-gradient(90deg,var(--cool),var(--heat))}
.wattr{font-size:11.5px;color:var(--ink3);margin:12px 2px 0}
.wx-sheet .sheet-actions{margin-top:12px}
.cal-row .ic i{width:14px;height:14px;border-radius:50%;background:var(--c)}
.cal-row[aria-checked=false] .ic i{opacity:.35}
.cal-row[aria-checked=true] .ic{background:color-mix(in srgb,var(--c) 18%,transparent)}
.pg:is([data-layout=mini],[data-layout=phone],[data-layout=compact],[data-layout=portrait]) .wtopline{grid-template-columns:1fr}
.pg:is([data-layout=mini],[data-layout=phone],[data-layout=compact]) #sheet-root .sheet:is(.wx-sheet,.person-sheet){width:calc(100% - 24px);height:calc(100% - 24px)}
.pg:is([data-layout=phone],[data-layout=mini]) .wday{grid-template-columns:minmax(70px,1fr) 24px 40px 36px minmax(50px,1.4fr) 36px}
.pg:is([data-layout=phone],[data-layout=mini]) .wday .lab{display:none}
@media (prefers-reduced-motion: reduce){.av,.av .ph{transition:none}}
/* Alerts (Section 8): the bell above Settings turns red while anything needs attention */
.navbtn.bell.alerting .pill{color:var(--bad);background:color-mix(in srgb,var(--bad) 16%,transparent)}
.navbtn.bell.alerting{color:var(--bad)}
.alerts-v{display:flex;flex-direction:column}
.alerts-v .hs-card{flex:1;min-height:0}
.hs-list{display:grid;grid-template-columns:repeat(auto-fill,minmax(290px,1fr));gap:8px}
.hs-row{width:100%;text-align:left;min-width:0;-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}
.hs-row>div{min-width:0;flex:1}
.hs-row b,.hs-row>div>span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;display:block}
.hs-read{flex:none;margin-left:auto;padding:4px 10px;border-radius:999px;font-size:12.5px;font-weight:700;font-variant-numeric:tabular-nums;color:var(--warn);background:color-mix(in srgb,var(--warn) 16%,transparent)}
.hs-row.bad .hs-read{color:var(--bad);background:color-mix(in srgb,var(--bad) 16%,transparent)}
.hs-clear{padding:10px 2px}.hs-clear b{font-size:16px}.hs-clear div div{font-size:13px;color:var(--ink2)}
.hs-hint{margin-top:16px}
.hs-room{display:flex;align-items:baseline;gap:12px;margin:22px 2px 10px}
.hs-card>.hs-room:first-child{margin-top:2px}
.hs-room h3{margin:0;font-size:20px;font-weight:650;letter-spacing:-.01em;color:var(--ink);line-height:1.2}
.hs-room .sect-t{margin:0}
.ign-row .ign-t{display:flex;flex-direction:column;min-width:0;flex:1}
.ign-row .ign-t b{font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.ign-row small{font-size:12.5px;color:var(--ink2);font-weight:500}
.ign-row small.now{color:var(--warn)}
.ign-row>button{flex:none}
[data-layout=phone] .hs-list{grid-template-columns:minmax(0,1fr)}
#sheet-root .sheet.hapage-sheet{width:min(880px,calc(100% - 60px));height:calc(100% - 40px);display:flex;flex-direction:column}
.hapage-sheet .sheet-h{flex:none}
.hapage{flex:1;min-height:0;border-radius:18px;overflow:hidden;background:#111;border:1px solid var(--stroke)}
.hapage iframe{display:block;width:100%;height:100%;border:0}
.pg:is([data-layout=mini],[data-layout=phone],[data-layout=compact]) #sheet-root .sheet.hapage-sheet{width:calc(100% - 24px);height:calc(100% - 24px)}
[data-layout=phone] .alerts-v .page-h .end .chip{padding:0 10px}
/* voice assistant microphone (Section 9): beside the greeting and date, under the clock */
.hero-sub{display:flex;align-items:center;gap:12px}
.hero-txt{flex:1;min-width:0}
.vmic{flex:none;width:48px;height:48px;margin-top:6px}
.vmic svg.i{width:22px;height:22px}
.vmic.mic-on{background:color-mix(in srgb,var(--good) 16%,transparent);border-color:color-mix(in srgb,var(--good) 40%,transparent);color:var(--good)}
.vmic.mic-off{background:color-mix(in srgb,var(--bad) 18%,transparent);border-color:color-mix(in srgb,var(--bad) 45%,transparent);color:var(--bad)}
.vmic.mic-na{color:var(--ink3);border-style:dashed}
[data-layout=compact] .vmic{width:44px;height:44px;margin-top:4px}
[data-layout=mini] .hero-sub{gap:10px}
/* Short screens (Echo Show 5): the whole navigation fits, sharing the height, so Settings is never out of sight. It scrolls only below that. */
.pg[data-layout=mini] .rail>.navbtn.navbtn{flex:0 1 44px;min-height:32px;padding:0;align-content:center}
.pg[data-layout=mini] .rail>.navbtn.navbtn .pill{height:100%;min-height:30px;max-height:36px;align-self:center}
.pg[data-layout=mini] .rail>.logo.logo{flex:none;height:38px;margin-bottom:2px}
/* In a column, the space left over is shared out evenly: above, below and between, however many pages are on. (Margins rather than
   justify-content, so nothing is cut off at the top when it has to scroll.) */
.pg[data-layout=mini]:not([data-bar]) .rail.rail{gap:0;padding:4px 0}
.pg[data-layout=mini]:not([data-bar]) .rail>.spacer.spacer{display:none}
.pg[data-layout=mini]:not([data-bar]) .rail>:is(.logo.logo,.navbtn.navbtn){margin:auto 0 0}
.pg[data-layout=mini]:not([data-bar]) .rail>:last-child:last-child{margin-bottom:auto}
.pg[data-tiny] .rail.rail{padding:4px 0;gap:2px}
.pg[data-tiny] .rail>.logo.logo{height:34px;margin-bottom:0}
.pg[data-tiny] .rail>.spacer.spacer{flex:0 1 0;min-height:0}
[data-layout=mini] .vmic{width:36px;height:36px;margin:0}
[data-layout=mini] .vmic svg.i{width:18px;height:18px}
.sheet .fix{color:var(--ink2);font-size:14.5px;line-height:1.5;margin:4px 2px 14px}
.backup-list .bk{flex:1;min-width:0;display:block}.backup-list .bk b{display:block;font-weight:600}
.backup-list .bk small{display:block;margin-top:2px;font-size:12.5px;font-weight:500;color:var(--ink2)}
.backup-list .danger .st{color:var(--bad)}
.btn.danger{background:var(--bad);border-color:transparent;color:#1a0605}
.btn:disabled{opacity:.55}
.import-error{margin:0 0 14px}
.import-text{display:block;width:100%;height:130px;padding:10px 12px;box-sizing:border-box;resize:none;font:500 13px/1.4 ui-monospace,monospace;text-align:left}
.import-sum{display:grid;grid-template-columns:1fr 1fr;gap:0 24px;margin:0 2px 12px}
.import-sum div{display:flex;justify-content:space-between;gap:12px;padding:8px 0;border-bottom:1px solid var(--stroke);font-size:14.5px;min-width:0}
.import-sum span{color:var(--ink2);flex:none}.import-sum b{font-weight:600;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.import-note{display:flex;gap:8px;align-items:flex-start;margin:0 2px 10px}.import-note svg.i{width:16px;height:16px;flex:none;margin-top:1px;color:var(--warn)}
.pg[data-layout=phone] .import-sum{grid-template-columns:1fr}
/* \u2500\u2500 Section 10: background tint and motion \u2500\u2500 */
/* Flat surfaces: no backdrop blur on the always-visible cards. The wallpaper is already a soft blur, so it looks the
   same, and the drifting background no longer has every card re-blurred each frame (37 \u2192 56 fps on a mid-range Android tablet).
   Sheets, toasts and the scrim keep their blur: they sit over real content, and only for a moment. */
.card,.logo,.rc{backdrop-filter:none;-webkit-backdrop-filter:none}
.pg[data-theme=dark]{--glass:rgba(28,31,40,.58)}
.pg[data-theme=light]{--glass:rgba(255,255,255,.64)}
[data-bar] .rail{backdrop-filter:none;-webkit-backdrop-filter:none;background:color-mix(in srgb,var(--glass-solid) 94%,transparent)}
/* Tints replace the time-of-day colors; each has a dark and a light version. */
.pg[data-tint=red]{--amb-base:#120a0d;--amb1:#4d1822;--amb2:#5c2a1c;--amb3:#3d1433}
.pg[data-tint=green]{--amb-base:#09110d;--amb1:#16432d;--amb2:#28503a;--amb3:#163b40}
.pg[data-tint=blue]{--amb-base:#090e17;--amb1:#1a3768;--amb2:#1b4a6b;--amb3:#262f68}
.pg[data-tint=purple]{--amb-base:#0f0a17;--amb1:#3b1d66;--amb2:#52235f;--amb3:#2a2a6b}
.pg[data-tint=neutral]{--amb-base:#0d0e11;--amb1:#272a32;--amb2:#2c2b31;--amb3:#20252d}
.pg[data-theme=light][data-tint=red]{--amb-base:#f7e4e7;--amb1:#f2a3af;--amb2:#f7bb9f;--amb3:#e5a8cd}
.pg[data-theme=light][data-tint=green]{--amb-base:#e2f2e8;--amb1:#98dbb3;--amb2:#bfe6a0;--amb3:#9dd6d3}
.pg[data-theme=light][data-tint=blue]{--amb-base:#e1ebf8;--amb1:#9bbff3;--amb2:#a3d4ef;--amb3:#b2b9f3}
.pg[data-theme=light][data-tint=purple]{--amb-base:#ece2f8;--amb1:#c4a4f1;--amb2:#e0a6e7;--amb3:#adb2f1}
.pg[data-theme=light][data-tint=neutral]{--amb-base:#e7e9ed;--amb1:#c6cad4;--amb2:#d3d2da;--amb3:#c3c9d4}
.pg[data-theme=light]:not([data-tint=auto]) .blob{opacity:.8}   /* light tints need more color to show */
.swatches{flex-wrap:wrap}
.tints button[aria-pressed=true]{box-shadow:0 0 0 3px var(--glass-solid),0 0 0 5px var(--ink2)}
/* Motion. Changing tint, theme or time of day already cross-fades the wallpaper (1.5 s). Cards rise in, one after
   another, when a page opens. 'lite' (Auto on a slow display) and an open panel hold the wallpaper still. */
.view .card{animation:cardin .4s var(--ease) backwards}
.view .card:nth-child(2){animation-delay:.04s}.view .card:nth-child(3){animation-delay:.08s}
.view .card:nth-child(4){animation-delay:.12s}.view .card:nth-child(n+5){animation-delay:.16s}
/* The wallpaper drift: wider and quicker than the original 38\u201352 s loop, so it's noticeable without being busy.
   Transform-only, so it's cheap to animate now the cards don't blur it. */
.blob{animation-name:drift2;animation-duration:17s}.b2{animation-duration:21s}.b3{animation-duration:24s}
@keyframes drift2{0%{transform:translate(0,0) scale(1)}50%{transform:translate(10vmax,6vmax) scale(1.15)}100%{transform:translate(-7vmax,11vmax) scale(.9)}}
@keyframes cardin{from{opacity:0;transform:translateY(8px)}}
:is(.pg[data-motion=lite],.pg[data-sheet]) .blob{animation-play-state:paused}
.pg[data-motion=lite] .scrim{backdrop-filter:none;-webkit-backdrop-filter:none;background:rgba(5,7,12,.7)}   /* slow display: a plain dim behind panels */
.pg[data-motion=lite][data-theme=light] .scrim{background:rgba(30,34,50,.4)}
.pg[data-motion=still] .blob{animation:none}
:is(.pg[data-motion=off],.pg[data-motion=static]) .blob{animation:none}
:is(.pg[data-motion=off],.pg[data-motion=static]) :is(*,*::before,*::after){animation-duration:.01s!important;animation-iteration-count:1!important;animation-delay:0s!important;transition-duration:.01s!important;transition-delay:0s!important}
/* Animations off (low-power mode): fully static and no blur anywhere. The wallpaper blobs become plain radial
   gradients (no 90px blur filter to rasterise), and panels, toasts and badges get solid backgrounds instead. */
.pg[data-motion=static] :is(*,*::before,*::after){backdrop-filter:none!important;-webkit-backdrop-filter:none!important}
.pg[data-motion=static] .blob{filter:none;mix-blend-mode:normal}
.pg[data-motion=static] .b1{background:radial-gradient(closest-side,var(--amb1),transparent)}
.pg[data-motion=static] .b2{background:radial-gradient(closest-side,var(--amb2),transparent)}
.pg[data-motion=static] .b3{background:radial-gradient(closest-side,var(--amb3),transparent)}
.pg[data-motion=static] .scrim{background:rgba(5,7,12,.7)}
.pg[data-motion=static][data-theme=light] .scrim{background:rgba(30,34,50,.4)}
.pg[data-motion=static][data-theme=dark] .sheet{background:#1e212b}
.pg[data-motion=static][data-theme=light] .sheet{background:#fafafc}
/* \u2500\u2500 room readings (room panel header) and sensor history \u2500\u2500 */
.rt[data-act]{cursor:pointer;border-radius:12px;margin:0 -6px;padding-left:8px;padding-right:8px;transition:background .15s,transform .35s var(--spring)}
.rt[data-act]:active{background:var(--track)}
.sheet-h .rs-read{margin-left:auto;flex:none;display:flex;flex-direction:column;align-items:flex-end;text-align:right}
.sheet-h .rs-read+.end{margin-left:0}
/* Padding with matching negative margins: each reading lines up with the name and its status line, but its tap area is larger. */
.sheet-h .rs-read button{display:block;border-radius:10px;text-align:right;min-width:52px;white-space:nowrap;position:relative}
.sheet-h .rs-read button:active{background:var(--track)}
.sheet-h .rs-t{font-size:23px;font-weight:650;letter-spacing:-.02em;color:var(--ink);line-height:normal;padding:8px 10px 2px;margin:-8px -10px -2px}
.sheet-h .rs-h{color:var(--ink2);font-size:14px;font-weight:500;line-height:normal;padding:2px 10px 10px;margin:-2px -10px -10px}
.hist-sensors{display:flex;flex-wrap:wrap;gap:8px;margin-bottom:12px}
.hs-pick{height:40px;max-width:100%;padding:0 14px 0 12px}
.hs-pick svg.i{width:16px;height:16px;flex:none;color:var(--ink3)}
.hs-pick .nm{overflow:hidden;text-overflow:ellipsis;min-width:0}
.hs-pick b{color:var(--ink2);font-weight:600}
.hs-pick[aria-pressed=true]{background:rgba(var(--glow),.18);border-color:rgba(var(--glow),.55);color:var(--ink)}
.hs-pick[aria-pressed=true] svg.i{color:var(--accent)}.hs-pick.hum[aria-pressed=true] svg.i{color:var(--cool)}
.hs-pick.off{color:var(--ink3)}.hs-pick.off b{color:var(--ink3);font-weight:550}
.hs-hidden{height:40px;color:var(--ink2)}
.hist-bar{display:flex;margin-bottom:12px}
.hist-range{margin:0}
.hist-note{display:flex;gap:6px;align-items:center;margin:0 2px 12px}
.hist-note svg.i{width:15px;height:15px;flex:none;color:var(--warn)}
.hstats{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:8px;margin-bottom:14px}
.hstat{padding:10px 12px;border-radius:16px;background:var(--tile);min-width:0}
.hstat span{display:block;font-size:12px;color:var(--ink3);font-weight:550}
.hstat b{display:block;font-size:20px;font-weight:600;margin-top:2px}
.hchart{position:relative;padding-left:42px;touch-action:pan-y;-webkit-user-select:none;user-select:none;cursor:crosshair}
.hc-plot{position:relative;height:220px}
.hc-plot svg{position:absolute;left:0;top:0;width:100%;height:100%;overflow:visible}
.hc-grid{fill:none;stroke:var(--ink);stroke-opacity:.1;stroke-width:1}
.hc-line{fill:none;stroke:var(--accent);stroke-width:2.5;stroke-linejoin:round;stroke-linecap:round}
.hc-area{fill:var(--accent);fill-opacity:.12}
.hchart.humidity .hc-line{stroke:var(--cool)}.hchart.humidity .hc-area{fill:var(--cool)}
.hc-y{position:absolute;left:0;top:0;width:36px;height:220px}
.hc-y span{position:absolute;right:0;transform:translateY(-50%);font-size:11.5px;color:var(--ink3);white-space:nowrap}
.hc-x{position:relative;height:18px;margin-top:6px}
.hc-x span{position:absolute;top:0;transform:translateX(-50%);font-size:11.5px;color:var(--ink3);white-space:nowrap}
.hc-cur{position:absolute;top:0;bottom:0;width:0;border-left:1.5px dashed var(--ink2);pointer-events:none}
.hc-cur[hidden]{display:none}
.hc-cur i{position:absolute;left:-7px;width:12px;height:12px;margin-top:-6px;border-radius:50%;background:var(--accent);border:2px solid var(--glass-solid)}
.hchart.humidity .hc-cur i{background:var(--cool)}
.hc-read{margin:10px 0 0;font-size:14px;color:var(--ink2);font-weight:550;text-align:center;min-height:20px}
.hist-msg,.hist-empty{min-height:220px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px;text-align:center;color:var(--ink2);font-size:14px;padding:20px;border-radius:20px;background:var(--tile)}
.hist-msg b,.hist-empty b{color:var(--ink);font-size:15px}
/* Timers (timers.js): on Home's clock card, and the Timer popup. */
.tm-home{display:flex;flex-direction:column;gap:8px;margin-top:12px}
.tm-row{display:grid;grid-template-columns:auto minmax(0,1fr) auto;align-items:center;gap:10px;padding:8px 10px;border-radius:var(--r-md);background:var(--tile);border:1px solid var(--stroke)}
.tm-row .ic{width:34px;height:34px;border-radius:11px;display:grid;place-items:center;background:rgba(var(--glow),.16);color:var(--accent)}
.tm-row.ringing{border-color:rgba(var(--glow),.6)}.tm-row.paused .tm-left{color:var(--ink2)}
.tm-t{min-width:0;display:flex;flex-direction:column}
.tm-t .tm-n{display:block;line-height:1.2;font-size:13px;color:var(--ink2);font-weight:550;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.tm-left{font-size:20px;font-weight:650}
.tm-left{line-height:1.15}
.tm-bar{display:block;height:4px;margin-top:5px;border-radius:2px;background:linear-gradient(90deg,var(--accent) var(--p),var(--track) var(--p))}
.tm-ctl{display:flex;gap:4px}.tm-plus{font-size:13px;font-weight:700}
.tm-new{align-self:flex-start}
.tm-name{width:100%;margin-bottom:12px}
.tm-presets{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin-bottom:14px}.tm-preset{justify-content:center;height:52px;font-size:16px}
.tm-custom{display:flex;align-items:center;gap:8px;flex-wrap:wrap}.tm-custom b{min-width:92px;text-align:center;font-size:20px}.tm-custom .btn{margin-left:auto}
/* State history (statehistory.js): a lock, garage door, door, window or safety sensor over time. */
.lockrow[data-act]{cursor:pointer}
.sh-sum{margin:0 2px 12px;font-size:17px;font-weight:650;color:var(--ink)}
.sh-bar{position:relative;height:30px;border-radius:10px;overflow:hidden;background:var(--track)}
.sh-bar i{position:absolute;top:0;bottom:0;min-width:2px}
.sh-ok{background:var(--good)}.sh-bad{background:var(--bad)}.sh-warn{background:var(--warn)}.sh-off{background:var(--ink3);opacity:.45}
.sh-bar .sh-ok{opacity:.55}
.sh-key{display:flex;flex-wrap:wrap;gap:6px 14px;margin:4px 2px 14px;font-size:12.5px;color:var(--ink2);font-weight:550}
.sh-key span{display:flex;align-items:center;gap:6px}.sh-key i{width:10px;height:10px;border-radius:3px}
.sh-list{list-style:none;margin:0;padding:0;display:flex;flex-direction:column;gap:6px;max-height:320px;overflow-y:auto}
.sh-row{display:grid;grid-template-columns:auto auto minmax(0,1fr);align-items:center;gap:10px;padding:9px 12px;border-radius:14px;background:var(--tile)}
.sh-row b{font-size:14.5px;font-weight:650}.sh-row span{font-size:13px;color:var(--ink2);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.sh-dot{width:10px;height:10px;border-radius:50%}
.sh-foot{display:flex;justify-content:center;margin-top:12px}
.hist-msg span,.hist-empty span{max-width:440px}
.hist-empty svg.i{width:30px;height:30px;color:var(--ink3)}
.hist-msg .btn{margin-top:6px}
.spin{width:24px;height:24px;border-radius:50%;border:3px solid var(--track);border-top-color:var(--accent);animation:spin 1s linear infinite}
.pg[data-layout=phone] .sheet-h>.rs-read{flex:none}
.pg[data-layout=phone] .sheet-h .rs-t{font-size:20px}
/* A phone's room panel header keeps the name and readings on one line: no room icon, All off as an icon button. */
.pg[data-layout=phone] .room-sheet .sheet-h{flex-wrap:nowrap}
.pg[data-layout=phone] .room-sheet .sheet-h>.iconbtn:first-child{display:none}
.pg[data-layout=phone] .room-sheet .rs-title h2,.pg[data-layout=phone] .room-sheet .rs-title span{display:block;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.pg[data-layout=phone] .room-sheet .rs-off{width:44px;height:44px;padding:0;justify-content:center;border-radius:22px}
.pg[data-layout=phone] .room-sheet .rs-off .lbl{display:none}
.pg[data-layout=phone] .hstats{grid-template-columns:repeat(2,minmax(0,1fr))}
.pg[data-layout=phone] .hist-range{display:flex;width:100%}.pg[data-layout=phone] .hist-range button{flex:1;justify-content:center;height:38px}
.pg[data-layout=phone] .hc-plot,.pg[data-layout=phone] .hc-y{height:180px}
.set-switch{flex:none;display:flex;padding:4px;margin:-4px}.set-switch .switch{display:block;flex:none}
@media (prefers-reduced-motion:reduce){.blob{animation:none}*,*::before,*::after{animation-iteration-count:1!important}}
`;

const CSS = DEMO_CSS + EXTRA_CSS + PHONE_CSS + WXSKY_CSS + CLOCK_CSS + NAV_CSS + FLAT_CSS + STARSHIP_CSS + SYNTHWAVE_CSS + STEAMPUNK_CSS;   // themes last: they repaint everything before them

// \u2500\u2500 src/ui/icons.js
// Line icons (24\u00d724, stroke) shared with the design demo, plus name \u2192 icon guesses for tiles and shortcuts.
const ICON_PATHS = {
  layout:'<rect x="3" y="4" width="18" height="16" rx="3"/><path d="M9 4v16M9 10h12"/>',
  info:'<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5M12 8v.1"/>',
  home:'<path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V20h14V9.5"/><path d="M10 20v-6h4v6"/>',
  grip:'<path d="M5 8h14M5 12h14M5 16h14"/>',
  eyeoff:'<path d="M3 3l18 18M10.6 5.1A10.4 10.4 0 0 1 12 5c5.5 0 9 5.5 9 7a12 12 0 0 1-2.7 3.6M6.6 6.6C4.4 8 3 10.6 3 12c0 1.5 3.5 7 9 7 1.8 0 3.4-.6 4.7-1.4"/><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2"/>',
  pencil:'<path d="M4 20h4L19 9l-4-4L4 16v4z"/><path d="M13.5 6.5l4 4"/>',
    grid:'<rect x="3" y="3" width="7.5" height="7.5" rx="2.2"/><rect x="13.5" y="3" width="7.5" height="7.5" rx="2.2"/><rect x="3" y="13.5" width="7.5" height="7.5" rx="2.2"/><rect x="13.5" y="13.5" width="7.5" height="7.5" rx="2.2"/>',
  thermo:'<path d="M14 14.76V4.5a2.5 2.5 0 0 0-5 0v10.26a4.5 4.5 0 1 0 5 0Z"/><path d="M11.5 9v7"/>',
  music:'<path d="M9 18V5l12-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="18" cy="16" r="3"/>',
  shield:'<path d="M12 3 4.5 6v5.5c0 4.6 3.2 8.4 7.5 9.5 4.3-1.1 7.5-4.9 7.5-9.5V6L12 3Z"/><path d="m9 12 2 2 4-4"/>',
  shieldalert:'<path d="M12 3 4.5 6v5.5c0 4.6 3.2 8.4 7.5 9.5 4.3-1.1 7.5-4.9 7.5-9.5V6L12 3Z"/><path d="M12 8v4.5M12 15.6v.1"/>',
  calendar:'<rect x="3.5" y="5" width="17" height="15.5" rx="3"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
  tasks:'<rect x="3.5" y="3.5" width="17" height="17" rx="4.5"/><path d="m8.5 12 2.5 2.5 4.5-5"/>',
  settings:'<path d="M4 7h9M17 7h3M4 12h3M11 12h9M4 17h11M19 17h1"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="12" r="2"/><circle cx="17" cy="17" r="2"/>',
  clock:'<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
  moon:'<path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5Z"/>',
  sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  bulb:'<path d="M9 18h6M10 21h4"/><path d="M12 3a6 6 0 0 0-3.6 10.8c.7.5 1.1 1.3 1.1 2.2h5c0-.9.4-1.7 1.1-2.2A6 6 0 0 0 12 3Z"/>',
  lamp:'<path d="M8 3h8l3 7H5l3-7Z"/><path d="M12 10v10M8 21h8"/>',
  desk:'<path d="M6 21h10M9 21v-6l5-5"/><path d="m12 7 4.5-3.5 3.5 4.5-4.5 3.5Z"/>',
  ceiling:'<path d="M12 3v4"/><path d="M5 14a7 7 0 0 1 14 0H5Z"/><path d="M10 17.5a2 2 0 0 0 4 0"/>',
  fan:'<circle cx="12" cy="12" r="1.8"/><path d="M12 10.2c-1-3.2-.4-6.2 2.2-6.7 2.6-.4 3.2 3 .2 5.3M13.6 12.9c3.2.8 5.6 2.9 4.6 5.3-1 2.4-4.1 1-4.6-2.6M10.4 12.9c-2.3 2.4-5.2 3.4-6.6 1.2-1.4-2.2 1.6-4.2 5-3.1"/>',
  tv:'<rect x="3" y="5" width="18" height="12" rx="2.5"/><path d="M8 21h8M12 17v4"/>',
  group:'<rect x="2.5" y="4" width="8.5" height="16" rx="2.2"/><circle cx="6.75" cy="14.5" r="2"/><path d="M6.75 8h.01"/><rect x="13" y="4" width="8.5" height="16" rx="2.2"/><circle cx="17.25" cy="14.5" r="2"/><path d="M17.25 8h.01"/>',
  speaker:'<rect x="6" y="3" width="12" height="18" rx="3"/><circle cx="12" cy="14" r="3"/><path d="M12 7.5h.01"/>',
  lock:'<rect x="5" y="11" width="14" height="10" rx="2.5"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
  unlock:'<rect x="5" y="11" width="14" height="10" rx="2.5"/><path d="M8 11V8a4 4 0 0 1 7.7-1.5"/>',
  garage:'<path d="M3 21V9l9-5 9 5v12"/><path d="M7 21v-9h10v9M7 15h10M7 18h10"/>',
  door:'<path d="M6 21V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v17M4 21h16"/><path d="M14.5 12h.01"/>',
  dooropen:'<path d="M4 21h16M14 3h3a1 1 0 0 1 1 1v17"/><path d="M6 21V3l8 1.6v14.8L6 21Z"/><path d="M11 12h.01"/>',
  window:'<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M12 3v18M4 12h16"/>',
  camera:'<path d="m15 10 5-3v10l-5-3"/><rect x="3" y="6" width="12" height="12" rx="2.5"/>',
  battery:'<rect x="2.5" y="7" width="17" height="10" rx="2.5"/><path d="M22 11v2"/><path d="M6 10.5v3"/>',
  wifioff:'<path d="M2 8.8a15 15 0 0 1 4.2-2.6"/><path d="M10.7 5.1A15 15 0 0 1 22 8.8"/><path d="M5 12.5a10 10 0 0 1 4.4-2.3"/><path d="M15.3 10.7A10 10 0 0 1 19 12.5"/><path d="M8.5 16a5 5 0 0 1 7 0"/><path d="M12 20h.01"/><path d="m3 3 18 18"/>',
  belloff:'<path d="M6 16v-5a6 6 0 0 1 9.6-4.8"/><path d="M18 11v5l2 2H8.5"/><path d="M10 21h4"/><path d="m3 3 18 18"/>',
  upload:'<path d="M12 15V4"/><path d="m7 9 5-5 5 5"/><path d="M5 20h14"/>',
  refresh:'<path d="M20 11a8 8 0 0 0-14.3-4L4 9"/><path d="M4 4v5h5"/><path d="M4 13a8 8 0 0 0 14.3 4L20 15"/><path d="M20 20v-5h-5"/>',
  download:'<path d="M12 4v11"/><path d="m7 10 5 5 5-5"/><path d="M5 20h14"/>',
  wrench:'<path d="M14.7 6.3a4 4 0 0 0 5 5L21 13l-8 8-3-3 8-8-1.3-1.3a4 4 0 0 0-5-5L14 2l-1 1"/><path d="M14.5 3.5a4 4 0 0 1 6 6"/>',
  archive:'<rect x="3" y="4" width="18" height="5" rx="1.5"/><path d="M5 9v10a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V9"/><path d="M10 13h4"/>',
  bell:'<path d="M6 16v-5a6 6 0 0 1 12 0v5l2 2H4l2-2Z"/><path d="M10 21h4"/>',
  heart:'<path d="M12 20s-7.5-4.4-7.5-10A4.3 4.3 0 0 1 12 7.5 4.3 4.3 0 0 1 19.5 10C19.5 15.6 12 20 12 20Z"/>',
  bed:'<path d="M3 19V6M3 13h18v6M21 13v-2a3 3 0 0 0-3-3h-7v5"/><circle cx="7" cy="10" r="1.8"/>',
  tree:'<path d="M12 21v-5"/><path d="M12 3 6 11h3l-4 5h14l-4-5h3L12 3Z"/>',
  flame:'<path d="M12 21a6 6 0 0 0 6-6c0-4-3-6-4-10-2 2-3 3.5-3 6-1-1-1.5-2-1.5-3C7.5 10 6 12.3 6 15a6 6 0 0 0 6 6Z"/>',
  snow:'<path d="M12 2v20M4.5 6.5l15 11M19.5 6.5l-15 11"/>',
  power:'<path d="M12 3v8"/><path d="M6.3 6.8a8 8 0 1 0 11.4 0"/>',
  play:'<path d="M7 4.5v15l12.5-7.5L7 4.5Z" fill="currentColor"/>',
  pause:'<rect x="6.5" y="4.5" width="3.8" height="15" rx="1" fill="currentColor"/><rect x="13.7" y="4.5" width="3.8" height="15" rx="1" fill="currentColor"/>',
  next:'<path d="M5 5.5v13L15 12 5 5.5Z" fill="currentColor"/><path d="M19 5v14"/>',
  prev:'<path d="M19 5.5v13L9 12l10-6.5Z" fill="currentColor"/><path d="M5 5v14"/>',
  vol:'<path d="M4 9.5h3.5L12 5v14l-4.5-4.5H4v-5Z"/><path d="M16 9a4 4 0 0 1 0 6M18.5 6.5a7.5 7.5 0 0 1 0 11"/>',
  volLow:'<path d="M4 9.5h3.5L12 5v14l-4.5-4.5H4v-5Z"/><path d="M16 9a4 4 0 0 1 0 6"/>',
  plus:'<path d="M12 5v14M5 12h14"/>', minus:'<path d="M5 12h14"/>', x:'<path d="M6 6l12 12M18 6 6 18"/>',
  chev:'<path d="m9 6 6 6-6 6"/>', up:'<path d="m6 15 6-6 6 6"/>', down:'<path d="m6 9 6 6 6-6"/>',
  cloud:'<path d="M7 18a4.5 4.5 0 0 1-.5-9 6 6 0 0 1 11.5 1.5A3.75 3.75 0 0 1 17.5 18H7Z"/>',
  cloudsun:'<path d="M12 2.5v1.5M5.6 5.1l1 1M3 11.5h1.5M18.4 5.1l-1 1"/><path d="M8.3 10a4 4 0 0 1 7.4-1.6"/><path d="M8.5 21a3.5 3.5 0 0 1-.4-7 4.7 4.7 0 0 1 9 1.2A3 3 0 0 1 16.8 21H8.5Z"/>',
  rain:'<path d="M7 15a4.5 4.5 0 0 1-.5-9 6 6 0 0 1 11.5 1.5A3.75 3.75 0 0 1 17.5 15H7Z"/><path d="M8 18l-1 3M12 18l-1 3M16 18l-1 3"/>',
  droplet:'<path d="M12 3s6 6.3 6 11a6 6 0 0 1-12 0c0-4.7 6-11 6-11Z"/>',
  alert:'<path d="M12 3.5 2.5 20h19L12 3.5Z"/><path d="M12 10v4M12 17.2v.1"/>',
  check:'<path d="m5 12.5 4.5 4.5L19 7.5"/>',
  sparkle:'<path d="M12 3c.6 4.2 2.8 6.4 7 7-4.2.6-6.4 2.8-7 7-.6-4.2-2.8-6.4-7-7 4.2-.6 6.4-2.8 7-7Z"/>',
  mic:'<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21"/>',
  micoff:'<path d="M15 9.3V6a3 3 0 0 0-5.7-1.3M9 9v2a3 3 0 0 0 4.6 2.5"/><path d="M18.5 11a6.5 6.5 0 0 1-1.1 3.6M5.5 11a6.5 6.5 0 0 0 10.2 5.4M12 17.5V21"/><path d="m3 3 18 18"/>',
  bear:'<circle cx="12" cy="13.5" r="6.5"/><circle cx="6.3" cy="6.8" r="2.3"/><circle cx="17.7" cy="6.8" r="2.3"/><path d="M10 16c1.2 1 2.8 1 4 0"/><path d="M9.5 12.5h.01M14.5 12.5h.01"/>',
  bath:'<path d="M4 12h16v3a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5v-3Z"/><path d="M6 12V5.5A2.5 2.5 0 0 1 10.5 4"/>',
  game:'<rect x="2.5" y="7" width="19" height="11" rx="5.5"/><path d="M7 11v3M5.5 12.5h3"/><path d="M15.5 11.5h.01M17.5 13.8h.01"/>',
  search:'<circle cx="11" cy="11" r="6.5"/><path d="m20 20-4.3-4.3"/>',
  sofa:'<path d="M5 11V8a3 3 0 0 1 3-3h8a3 3 0 0 1 3 3v3"/><path d="M3 13a2 2 0 0 1 4 0v2h10v-2a2 2 0 0 1 4 0v5H3v-5Z"/><path d="M5 18v2M19 18v2"/>',
  utensils:'<path d="M7 3v8M4.5 3v5a2.5 2.5 0 0 0 5 0V3M7 11v10M17 21V3c-2.5 1.5-3.5 4-3.5 7.5h3.5"/>',
  monitor:'<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M9 20h6M12 16v4"/>',
  stairs:'<path d="M3 20h5v-5h5v-5h5V5h3"/>',
  closet:'<path d="M8 3 4 6l2 4 2-1v12h8V9l2 1 2-4-4-3c-.5 1.5-2 2.5-4 2.5S8.5 4.5 8 3Z"/>',
  chandelier:'<path d="M12 3v5M5 11a7 3 0 0 0 14 0"/><path d="M5 11v3M12 11v4M19 11v3"/><circle cx="5" cy="16" r="1.2"/><circle cx="12" cy="17" r="1.2"/><circle cx="19" cy="16" r="1.2"/>',
  boot:'<path d="M7 3h6v8l6 3a2 2 0 0 1 1 1.7V19H4V3h3Z"/><path d="M4 16h16"/>',
  sparkles:'<path d="M10 3c.5 3.5 2 5 5.5 5.5C12 9 10.5 10.5 10 14c-.5-3.5-2-5-5.5-5.5C8 8 9.5 6.5 10 3Z"/><path d="M18 13c.3 2 1.2 3 3 3.3-1.8.3-2.7 1.2-3 3.2-.3-2-1.2-2.9-3-3.2 1.8-.3 2.7-1.3 3-3.3Z"/>',
  sleep:'<path d="M4 4h5L4 10h5M13 9h4l-4 5h4"/><path d="M20 15.5A7.5 7.5 0 0 1 9.5 21"/>',
  tablet:'<rect x="2.5" y="5" width="19" height="14" rx="2.5"/><path d="M11 16h2"/>',
  wind:'<path d="M3 8h11a3 3 0 1 0-3-3M3 12h16a3 3 0 1 1-3 3M3 16h7"/>',
  car:'<path d="M5 17h14v-4l-2-5H7l-2 5v4Z"/><circle cx="8" cy="17" r="2"/><circle cx="16" cy="17" r="2"/>',
  brush:'<path d="M14.5 4.5 19.5 9.5 11 18l-5-5 8.5-8.5Z"/><path d="M6 13c-2 0-3 1.5-3 3.5V20h3.5c2 0 3.5-1 3.5-3"/>',
  swing:'<path d="M4 12a8 8 0 0 1 16 0"/><path d="m17 9 3 3 3-3M7 9l-3 3-3-3"/><circle cx="12" cy="15" r="2"/>',
  rotate:'<path d="M20 12a8 8 0 1 1-2.3-5.6"/><path d="M20 4v5h-5"/>',
  talk:'<path d="M21 12a8 8 0 0 1-11.8 7L4 20l1-4.6A8 8 0 1 1 21 12Z"/>',
  volOff:'<path d="M4 9.5h3.5L12 5v14l-4.5-4.5H4v-5Z"/><path d="m16 9.5 5 5M21 9.5l-5 5"/>',
  shuffle:'<path d="M3 7h3.2c5.2 0 5.4 10 10.6 10H21M3 17h3.2c1.7 0 2.9-1.1 3.8-2.6M13.4 9.6C14.2 8.1 15.2 7 16.8 7H21"/><path d="m18 4 3 3-3 3M18 14l3 3-3 3"/>',
  repeat:'<path d="m17 3 3.5 3.5L17 10"/><path d="M3.5 11.5V10A3.5 3.5 0 0 1 7 6.5h13.5"/><path d="m7 21-3.5-3.5L7 14"/><path d="M20.5 12.5V14a3.5 3.5 0 0 1-3.5 3.5H3.5"/>',
  repeat1:'<path d="m17 3 3.5 3.5L17 10"/><path d="M3.5 11.5V10A3.5 3.5 0 0 1 7 6.5h13.5"/><path d="m7 21-3.5-3.5L7 14"/><path d="M20.5 12.5V14a3.5 3.5 0 0 1-3.5 3.5H3.5"/><path d="m10.8 10.6 1.5-1v5"/>',
  stop:'<rect x="6" y="6" width="12" height="12" rx="2" fill="currentColor"/>',
  input:'<path d="M3 12h11M10.5 8l4 4-4 4"/><path d="M13 4.5h5A2.5 2.5 0 0 1 20.5 7v10a2.5 2.5 0 0 1-2.5 2.5h-5"/>',
  library:'<path d="M5 4v16M9 4v16"/><path d="m13 4.8 3.9-1 4 15.5-3.9 1Z"/>',
  swap:'<path d="M4 8h13l-3.5-3.5M20 16H7l3.5 3.5"/>',
  back:'<path d="m15 6-6 6 6 6"/>',
  folder:'<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7Z"/>',
  film:'<rect x="3" y="4" width="18" height="16" rx="2.5"/><path d="M7 4v16M17 4v16M3 9h4M3 15h4M17 9h4M17 15h4"/>',
  radio:'<rect x="3" y="8" width="18" height="12" rx="2.5"/><path d="m7 8 9-5"/><circle cx="15.5" cy="14" r="2.5"/><path d="M6.5 12.5h3M6.5 15.5h3"/>',
  pin:'<path d="M12 21s-6.5-6.1-6.5-11.2a6.5 6.5 0 0 1 13 0C18.5 14.9 12 21 12 21Z"/><circle cx="12" cy="9.8" r="2.4"/>',
  gauge:'<path d="M4.5 17a8.5 8.5 0 1 1 15 0"/><path d="m12 13 3.5-4"/><circle cx="12" cy="13" r="1.3"/>',
  tabletup:'<rect x="5" y="2.5" width="14" height="19" rx="2.5"/><path d="M10 18.5h4"/>',
  android:'<path d="M4 17a8 8 0 0 1 16 0Z"/><path d="m7.5 10.5-2-3.5M16.5 10.5l2-3.5"/><path d="M9 14h.01M15 14h.01"/>',
  people: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c0-3.6 2.9-6 6.5-6s6.5 2.4 6.5 6"/><path d="M15.5 4.9a3.5 3.5 0 0 1 0 6.2M18 14.6c2.1.8 3.5 2.7 3.5 5.4"/>',
  phone:'<rect x="7" y="2.5" width="10" height="19" rx="2.5"/><path d="M11 18.5h2"/>',
  plug:'<path d="M9 3v5M15 3v5"/><path d="M6.5 8h11v3.5a5.5 5.5 0 0 1-11 0z"/><path d="M12 17v4"/>',
  blinds:'<path d="M3.5 4h17"/><path d="M5.5 4v11h13V4"/><path d="M5.5 7.7h13M5.5 11.3h13"/><path d="M12 15v4"/><circle cx="12" cy="20" r="1"/>',
  hand:'<path d="M9 11.5V5a1.6 1.6 0 0 1 3.2 0v5"/><path d="M12.2 10.5a1.6 1.6 0 0 1 3.2 0v1"/><path d="M15.4 11.8a1.5 1.5 0 0 1 3 0V15a6 6 0 0 1-6 6h-.8a6 6 0 0 1-4.6-2.2L4.2 15a1.6 1.6 0 0 1 2.4-2.1L9 15"/>',
  apps:'<rect x="4" y="4" width="6" height="6" rx="1.5"/><rect x="14" y="4" width="6" height="6" rx="1.5"/><rect x="4" y="14" width="6" height="6" rx="1.5"/><rect x="14" y="14" width="6" height="6" rx="1.5"/>',
};

function icon(name, cls = '') {
  return `<svg class="i ${cls}" viewBox="0 0 24 24" aria-hidden="true">${ICON_PATHS[name] || ICON_PATHS.bulb}</svg>`;
}

const GUESSES = [
  [/fan/i, 'fan'], [/ceiling|overhead|recess|can light|chandelier/i, 'ceiling'], [/desk/i, 'desk'], [/lamp|bedside|nightstand/i, 'lamp'],
  [/closet|wardrobe/i, 'closet'], [/stair/i, 'stairs'], [/tv|television|theater|shield|roku/i, 'tv'], [/speaker|sonos|echo|nest|audio|sound/i, 'speaker'],
  [/monitor|screen|display/i, 'monitor'], [/bath|shower|vanity|tub/i, 'bath'], [/bed|sleep/i, 'bed'], [/good ?night|night/i, 'moon'],
  [/morning|wake|sun|bright/i, 'sun'], [/kid|playroom|toy/i, 'bear'], [/yard|garden|tree|porch/i, 'tree'], [/grill|fire|heat/i, 'flame'],
  [/garage/i, 'garage'], [/door|lock/i, 'lock'], [/movie|game/i, 'game'], [/music|play/i, 'music'], [/love|sexy|romance/i, 'heart'],
  [/kitchen|dinner|cook/i, 'utensils'], [/sofa|relax|living|family/i, 'sofa'], [/car|drive/i, 'car'], [/clean|vacuum/i, 'sparkles'],
  [/away|leave|security/i, 'shield'], [/zz|nap/i, 'sleep'],
];
/** Best line icon for an entity, from its name and kind. */
function guessIcon(e) {
  if (e.kind === 'cover') return e.access ? 'garage' : 'blinds';
  if (e.kind === 'switch' && e.deviceClass === 'outlet') return 'plug';
  if (e.kind === 'reading') return {temperature: 'thermo', humidity: 'droplet', door: 'door', window: 'window', battery: 'battery', motion: 'people', occupancy: 'people'}[e.deviceClass] || 'gauge';
  const text = `${e.name || ''} ${e.id || ''}`;
  for (const [re, ic] of GUESSES) if (re.test(text)) return ic;
  return {light: 'bulb', switch: 'plug', fan: 'fan', media: 'speaker', script: 'sparkle', scene: 'sparkles', input_boolean: 'power', button: 'power', input_button: 'power'}[e.kind === 'action' ? e.domain : e.kind] || 'sparkle';
}

// \u2500\u2500 src/ui/html.js
// Small rendering helpers: escaping, entity icons, light colors, and a DOM morph so updates don't
// rebuild (and re-animate) the page \u2014 tiles under a finger stay the same element.

function esc(s) { return String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c])); }

/** HA's own icon when the entity has one set (mdi:\u2026), otherwise a matching line icon. */
/** Home Assistant's icon element is there (always inside HA; not on a plain page such as the demo). */
const haIcons = () => typeof customElements === 'undefined' || !!customElements.get('ha-icon');

function entityIcon(e, preferHa = true) {
  if (preferHa && e?.icon && /^mdi:[\w-]+$/.test(e.icon) && haIcons()) return `<ha-icon icon="${esc(e.icon)}"></ha-icon>`;
  return icon(guessIcon(e || {}));
}

/** Approximate glow color "r,g,b" for a light's current color or white temperature. */
function glowOf(e) {
  if (e?.rgb && !e.kelvin) return e.rgb.join(',');
  const k = e?.kelvin || 2700;
  if (k <= 2300) return '255,160,70';
  if (k <= 3000) return '255,183,98';
  if (k <= 4000) return '255,214,160';
  if (k <= 5000) return '255,236,214';
  return '214,230,255';
}

/** Hue (0\u2013360) and saturation (0\u2013100) \u2192 [r, g, b] at full brightness. */
function hsToRgb(h, s) {
  const f = n => { const k = (n + h / 60) % 6; return Math.round(255 * (1 - (s / 100) * Math.max(0, Math.min(k, 4 - k, 1)))); };
  return [f(5), f(3), f(1)];
}
/** [r, g, b] \u2192 [hue, saturation], ignoring brightness. */
function rgbToHs([r, g, b]) {
  const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min;
  if (!max) return [0, 0];
  let h = 0;
  if (d) h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [Math.round((h * 60 + 360) % 360), Math.round((d / max) * 100)];
}

/** Replaces `parent`'s children with `html`, reusing existing nodes where the structure matches. */
function morph(parent, html) {
  const tpl = document.createElement('template');
  tpl.innerHTML = html;
  patchChildren(parent, tpl.content);
}

function patchChildren(a, b) {
  const an = [...a.childNodes], bn = [...b.childNodes];
  for (let i = 0; i < bn.length; i++) {
    const x = an[i], y = bn[i];
    if (!x) a.appendChild(y);
    else if (x.nodeType !== y.nodeType || x.nodeName !== y.nodeName || (x.nodeType === 1 && x.dataset.key !== y.dataset.key)) a.replaceChild(y, x);
    else if (x.nodeType === 3 || x.nodeType === 8) { if (x.nodeValue !== y.nodeValue) x.nodeValue = y.nodeValue; }
    else patchElement(x, y);
  }
  for (let i = an.length - 1; i >= bn.length; i--) an[i].remove();
}

function patchElement(x, y) {
  for (const {name} of [...x.attributes]) if (!y.hasAttribute(name)) x.removeAttribute(name);
  for (const {name, value} of [...y.attributes]) if (x.getAttribute(name) !== value) x.setAttribute(name, value);
  if (x.tagName === 'INPUT' || x.tagName === 'SELECT') {
    if (x !== x.getRootNode().activeElement && 'value' in y && x.value !== y.value) x.value = y.value;
    if (x.tagName === 'SELECT') { patchChildren(x, y); x.value = [...y.options].find(o => o.selected)?.value ?? x.value; return; }
  }
  if (x.tagName === 'HA-ICON' || x.hasAttribute('data-keep')) return;   // data-keep: content mounted by script (a map)
  patchChildren(x, y);
}

/** The menu's last line: the Home Assistant entity ID (a room's area ID), small and faint. A tap copies it. */
function menuIdLine(id) {
  const area = id.startsWith('area.'), real = area ? id.slice(5) : id;
  return `<button class="menu-id" data-act="copy-id" data-v="${esc(real)}" aria-label="Copy ${esc(real)}">${esc(area ? `area: ${real}` : real)}</button>`;
}

/** A list row's entity ID, faint at its right end (on its own line on small screens). Empty with Settings \u2192 Show entity IDs off. */
function rowId(id, show = true) {
  return show && id ? `<small class="row-id">${esc(id)}</small>` : '';
}

/**
 * A press-and-hold menu's on/off setting: its name, what on means, and a switch that shows its state, like a row in
 * Settings. The whole row is the switch. Actions (Rename, Move, Hide, Turn on) stay plain rows.
 */
function menuSwitch(act, ic, label, note, on, attrs = '') {
  return `<button class="gn gsw" data-act="${act}" ${attrs} role="switch" aria-checked="${on}"><span class="st" style="background:var(--track)">${icon(ic)}</span><span class="gsw-t"><b>${esc(label)}</b><small>${esc(note)}</small></span><span class="switch ${on ? 'on' : ''}"><i></i></span></button>`;
}

// \u2500\u2500 src/core/attention.js
// When a collapsed Status card opens by itself: something needs attention that wasn't there when it was collapsed.
// It goes back to collapsed once that's dealt with, or when someone collapses it again. The choice saved for the display never changes.

const SETTLE = 60000;        // a door someone is walking through, or a lock that blinks offline, isn't news
const FORGET = 2 * 60000;    // one that comes right back (Home Assistant restarting) is still the same one

const worth = issues => issues.filter(i => i.severity !== 'info').map(i => i.key);

/** `seen`: {key: when it was last there}, as saved by this display, or null the first time. */
function createAttention(seen = null) { return {seen, since: new Map()}; }

/** Collapsed by hand: everything there now has been seen. */
function seenAll(st, issues, now) { st.seen = Object.fromEntries(worth(issues).map(k => [k, now])); }

/** The keys that should hold the card open. Smoke, CO and leaks count at once; the rest after a minute. */
function newAttention(st, issues, now) {
  const keys = worth(issues);
  if (!st.seen) seenAll(st, issues, now);
  for (const k of [...st.since.keys()]) if (!keys.includes(k)) st.since.delete(k);
  for (const k of keys) if (!st.since.has(k)) st.since.set(k, now);
  for (const k of Object.keys(st.seen)) if (keys.includes(k)) st.seen[k] = now; else if (now - st.seen[k] > FORGET) delete st.seen[k];
  return keys.filter(k => !(k in st.seen) && (k.startsWith('safety:') || now - st.since.get(k) >= SETTLE));
}

// \u2500\u2500 src/core/timers.js
// Timers: Home Assistant's timer.* helpers, and on a Kiosk Satellite display, the kiosk's own timers (window.kioskSatellite:
// getTimers(), startTimer(), controlTimer(); they ring on the kiosk and include voice timers). One shape for both, so Home and
// Clock Mode show them the same way. Pure functions, so they can be tested without a browser.

/** The presets the Timer popup offers, in minutes. */
const TIMER_PRESETS = [1, 5, 10, 15, 30, 60];

/** "0:05:00" (Home Assistant's form) \u2192 300 seconds; a number of seconds passes through. */
function durationSeconds(v) {
  if (typeof v === 'number') return Math.max(0, v);
  const parts = String(v ?? '').split(':').map(Number);
  if (!parts.length || parts.some(n => !Number.isFinite(n))) return 0;
  return parts.reduce((n, x) => n * 60 + x, 0);
}
/** 300 \u2192 "00:05:00", for timer.start's duration. */
function hms(sec) {
  const s = Math.max(0, Math.round(sec)), pad = n => String(n).padStart(2, '0');
  return `${pad(Math.floor(s / 3600))}:${pad(Math.floor(s / 60) % 60)}:${pad(s % 60)}`;
}

/**
 * Every timer to show: {id, src: 'ha' | 'ks', name, state: 'running' | 'paused' | 'ringing', endsAt (ms, running only),
 * left (seconds, when not running), duration (seconds), canEdit}. Kiosk timers first (the ringing ones lead), then the
 * helpers that are active or paused. `ks` is getTimers()'s result ({timers: [...]}) or null.
 */
function timerList(states = {}, ks = null, now = Date.now()) {
  const out = [];
  for (const t of ks?.timers || []) {
    if (!t || t.id == null) continue;
    const state = t.finished ? 'ringing' : t.endsAt ? 'running' : 'paused';
    out.push({id: String(t.id), src: 'ks', name: t.name || 'Timer', state, endsAt: state === 'running' ? +t.endsAt : null,
      left: state === 'running' ? null : Math.max(0, +t.remaining || 0), duration: +t.duration || 0, canEdit: !!t.canEdit, origin: t.origin || ''});
  }
  for (const [id, s] of Object.entries(states)) {
    if (!id.startsWith('timer.') || (s.state !== 'active' && s.state !== 'paused')) continue;
    const a = s.attributes || {}, ends = Date.parse(a.finishes_at);
    const running = s.state === 'active' && Number.isFinite(ends);
    out.push({id, src: 'ha', name: a.friendly_name || id.slice(6), state: running ? 'running' : 'paused', endsAt: running ? ends : null,
      left: running ? null : durationSeconds(a.remaining), duration: durationSeconds(a.duration), canEdit: true, origin: ''});
  }
  return out;
}

/** Seconds left on a timer at `now`. */
function timerLeft(t, now = Date.now()) {
  return t.state === 'running' ? Math.max(0, Math.ceil((t.endsAt - now) / 1000)) : t.left || 0;
}

/** 252 \u2192 "4:12", 3723 \u2192 "1:02:03". */
function leftText(sec) {
  const s = Math.max(0, Math.round(sec)), h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60, pad = n => String(n).padStart(2, '0');
  return h ? `${h}:${pad(m)}:${pad(s % 60)}` : `${m}:${pad(s % 60)}`;
}

/** How far through a timer is, 0\u20131 (1 while ringing). */
function timerDone(t, now = Date.now()) {
  if (t.state === 'ringing') return 1;
  return t.duration ? Math.min(1, Math.max(0, 1 - timerLeft(t, now) / t.duration)) : 0;
}

/** The timer.* helpers a timer can be started on from PG Dash: the ones sitting idle. */
function idleHelpers(states = {}) {
  return Object.entries(states).filter(([id, s]) => id.startsWith('timer.') && s.state === 'idle')
    .map(([id, s]) => ({id, name: s.attributes?.friendly_name || id.slice(6)})).sort((a, b) => a.name.localeCompare(b.name));
}

/**
 * Where a new timer starts: {src: 'ks'} (the kiosk), {src: 'ha', id} (an idle timer.* helper), or null. `choice` is the display's
 * Timer setting (profile `timer`): null (automatic: the kiosk, else the first idle helper), 'kiosk', or a timer.* helper. A chosen
 * helper that's busy gives way to another idle helper, then the kiosk; a kiosk that can't start timers gives way to a helper.
 */
function timerTarget(choice, states = {}, ksCanStart = false) {
  const idle = idleHelpers(states);
  const ha = idle.find(h => h.id === choice) || (choice?.startsWith?.('timer.') ? idle[0] : null);
  if (ha) return {src: 'ha', id: ha.id};
  if (ksCanStart) return {src: 'ks'};
  return idle[0] ? {src: 'ha', id: idle[0].id} : null;
}

/** Home Assistant calls for a helper: pause, resume, cancel, or one more minute ({domain, service, data}); null for anything else. */
function helperCalls(id, action, t) {
  const target = {entity_id: id}, c = (service, data = target) => [{domain: 'timer', service, data}];
  if (action === 'pause') return c('pause');
  if (action === 'resume') return c('start');
  if (action === 'cancel') return c('cancel');
  if (action === 'add') return t?.state === 'running' ? c('change', {...target, duration: '00:01:00'}) : c('start', {...target, duration: hms(timerLeft(t) + 60)});
  return null;
}

/** Starting a helper for `sec` seconds. */
function helperStart(id, sec) { return [{domain: 'timer', service: 'start', data: {entity_id: id, duration: hms(sec)}}]; }

// \u2500\u2500 src/ui/timers.js
// Timers on the dashboard (core/timers.js): the running ones on Home's clock card and in Clock Mode, and the Timer popup that
// starts one. A countdown carries data-end, so a one-second tick in index.js changes its digits without drawing the page again.



/** Whether this display can start a timer: on the kiosk, or on an idle timer.* helper. */
function canStartTimer(ctx) { return !!timerTarget(ctx.p?.timer, ctx.states, !!ctx.ksTimers?.canStart); }

const tmClose = `<button class="iconbtn" data-act="close-sheet" aria-label="Close">${icon('x')}</button>`;   // sheets.js's closeX; importing it would make a cycle through home.js
const countdown = (t, now, cls) => `<b class="${cls} num"${t.state === 'running' ? ` data-end="${t.endsAt}"` : ''}>${t.state === 'ringing' ? 'Done' : leftText(timerLeft(t, now))}</b>`;
const tmBtn = (t, action, ic, label) => `<button class="iconbtn sm" data-act="timer-ctl" data-id="${esc(t.id)}" data-src="${t.src}" data-v="${action}" aria-label="${esc(`${label} ${t.name}`)}" title="${label}">${ic}</button>`;

/** One running, paused or ringing timer: its name, the time left, a bar, and Pause or Resume, +1 min and Cancel (Dismiss while ringing). */
function timerRow(t, now) {
  const ctl = t.state === 'ringing' ? `<button class="chip accent" data-act="timer-ctl" data-id="${esc(t.id)}" data-src="${t.src}" data-v="dismiss">Dismiss</button>`
    : `${t.state === 'running' ? tmBtn(t, 'pause', icon('pause'), 'Pause') : tmBtn(t, 'resume', icon('play'), 'Resume')}${t.canEdit ? tmBtn(t, 'add', '<span class="tm-plus">+1</span>', 'One more minute for') : ''}${tmBtn(t, 'cancel', icon('x'), 'Cancel')}`;
  return `<div class="tm-row ${t.state}" data-key="tm-${esc(t.src)}-${esc(t.id)}"><span class="ic">${icon('clock')}</span>
    <div class="tm-t"><span class="tm-n">${esc(t.name)}${t.origin ? ` \u00b7 ${esc(t.origin)}` : ''}${t.state === 'paused' ? ' \u00b7 Paused' : ''}</span>${countdown(t, now, 'tm-left')}<i class="tm-bar" style="--p:${(timerDone(t, now) * 100).toFixed(1)}%"></i></div>
    <div class="tm-ctl">${ctl}</div></div>`;
}

/** Home's clock card: the timers, if any, then a Timer button when one can be started here. `button: false` (phones): the timers only. */
function homeTimers(ctx, {button = true} = {}) {
  const list = ctx.timers || [], can = button && canStartTimer(ctx);
  if (!list.length && !can) return '';
  return `<div class="tm-home">${list.map(t => timerRow(t, ctx.now)).join('')}
    ${can ? `<button class="chip tm-new" data-act="timer-open" data-key="tm-new">${icon('clock')}${list.length ? 'Another timer' : 'Timer'}</button>` : ''}</div>`;
}

/** Clock Mode: each timer as a pill under the time. */
function clockTimers(ctx) {
  const list = ctx.timers || [];
  return list.length ? `<div class="ck-timers">${list.map(t => `<span class="ck-tm ${t.state}" data-key="ckt-${esc(t.id)}">${icon('clock')}<span>${esc(t.name)}</span>${countdown(t, ctx.now, 'ck-tm-left')}</span>`).join('')}</div>` : '';
}

/**
 * The Timer popup. `s`: {min (the custom length, minutes), helper (the timer.* helper chosen, without a kiosk)}.
 * Where it runs follows the display's Timer setting (timerTarget()): the kiosk's own timer, which rings there, or a Home Assistant
 * timer helper.
 */
function timerSheet(ctx, s) {
  const target = timerTarget(ctx.p?.timer, ctx.states, !!ctx.ksTimers?.canStart), ks = target?.src === 'ks', helpers = idleHelpers(ctx.states);
  const helper = helpers.find(h => h.id === s.helper) || helpers.find(h => h.id === target?.id) || helpers[0];
  const head = `<div class="sheet-h"><span class="iconbtn" style="background:rgba(var(--glow),.2);color:var(--accent)">${icon('clock')}</span><div><h2>Timer</h2><span>${ks ? 'Rings on this display' : helper ? esc(helper.name) : 'Home Assistant timer'}</span></div><span class="end">${tmClose}</span></div>`;
  if (!ks && !helper) {
    return `${head}<div class="hist-empty">${icon('clock')}<b>No timer to start</b><span>${(ctx.timers || []).some(t => t.src === 'ha') ? 'Every timer helper is running.' : 'Add a Timer helper in Home Assistant (Settings \u2192 Devices &amp; services \u2192 Helpers).'} PG Dash starts it from here. On a Kiosk Satellite display, timers are the kiosk's own.</span></div>`;
  }
  const min = Math.min(23 * 60 + 59, Math.max(1, s.min || 10));
  const preset = m => `<button class="chip tm-preset" data-act="timer-start" data-v="${m * 60}">${m < 60 ? `${m} min` : `${m / 60} h`}</button>`;
  const step = (d, label) => `<button class="chip" data-act="timer-min" data-v="${d}" aria-label="${label}">${d > 0 ? '+' : '\u2212'}${Math.abs(d)}</button>`;
  return `${head}
    ${!ks && helpers.length > 1 ? `<div class="set-row"><div><b>Timer helper</b></div><select class="field" data-timer-helper aria-label="Timer helper">${helpers.map(h => `<option value="${esc(h.id)}" ${h.id === helper.id ? 'selected' : ''}>${esc(h.name)}</option>`).join('')}</select></div>` : ''}
    ${ks ? `<input class="field tm-name" data-timer-name maxlength="40" placeholder="Name (optional), such as Pasta" aria-label="Timer name" value="${esc(s.name || '')}">` : ''}
    <div class="tm-presets">${TIMER_PRESETS.map(preset).join('')}</div>
    <div class="tm-custom">${step(-5, '5 minutes less')}${step(-1, 'One minute less')}<b class="num">${min < 60 ? `${min} min` : `${Math.floor(min / 60)} h ${min % 60 ? `${min % 60} min` : ''}`}</b>${step(1, 'One minute more')}${step(5, '5 minutes more')}
      <button class="btn primary" data-act="timer-start" data-v="${min * 60}">Start</button></div>`;
}

// \u2500\u2500 src/ui/cards.js
// What Home's cards share: holding one to move it, and collapsing one to its title.



/** Each Home card's name and icon. The room card goes by its room where that's known (homeCardName in home.js). */
const HOME_CARD_INFO = {clock: ['Clock', 'clock'], glance: ['Weather & climate', 'sun'], agenda: ['Up next', 'calendar'], people: ['Family', 'people'], room: ['Room devices', 'sofa'], status: ['Around the house', 'home'], sc: ['Shortcuts', 'grid']};

/**
 * Home's own cards can be held by any part that isn't a control, for a menu with Move. Not where the layout is fixed
 * (short landscape screens), except Shortcuts, whose menu is also how more are added, and the room, whose menu changes the Home room; nor while something on Home is being arranged.
 */
const cardHold = (ctx, id) => ((homeKind(ctx.layout?.name) || id === 'sc' || id === 'room') && !ctx.arrange ? ` data-hold="card.${id}"` : '');

/** What a collapsed card's number counts, in words. */
const needAttention = n => `${n} need${n === 1 ? 's' : ''} attention`;
/** The number beside a collapsed card's title. Open, or with nothing to count, it's there but hidden. */
function foldCount(p, k, count, counted = needAttention) {
  const n = p[k] !== false ? 0 : count;
  return `<span class="fold-n num"${n ? ` aria-label="${counted(n)}"` : ' hidden'}>${n || ''}</span>`;
}

/** The chevron that collapses or expands a card on Home. `k` is the setting that remembers it. */
function foldButton(p, k, title) {
  const open = p[k] !== false, label = `${open ? 'Collapse' : 'Expand'} ${title}`;
  return `<button class="fold" data-act="set" data-k="${k}" data-v="${!open}" data-key="fold-${k}" aria-expanded="${open}" aria-label="${label}" title="${label}">${icon(open ? 'up' : 'down')}</button>`;
}
/**
 * The title row of a card that collapses. Open or not, the markup up to the chevron has the same shape, so it stays the same
 * button and keeps the keyboard's focus. `count` is what a collapsed card still says, in the accent color (`counted` puts it in words); `keep` leaves `sub` there too.
 */
function foldHead(p, k, title, {sub = '', count = 0, counted = needAttention, keep = false} = {}) {
  const open = p[k] !== false;
  return `<div class="card-h st-h"><h3>${title}</h3>${foldCount(p, k, count, counted)}<span class="sub">${(open || keep) && sub ? esc(sub) : ''}</span>${foldButton(p, k, title)}</div>`;
}

// \u2500\u2500 src/ui/arrange.js
// The shared press-and-hold pattern, as markup. Every list or grid that can be arranged is a "section":
// its container carries data-section, each item carries data-hold (press and hold for the menu), and while the
// section is being arranged its items wiggle, carry data-move (drag to reorder) and a red badge (hide).
// Long lists drag by a grip on the right so the rest of the row still scrolls.





/**
 * Attributes and extras for one item. `cls` goes on the item's class list, `attrs` in its tag, `badge` and
 * `grip` inside it. `on` is true while its section is being arranged (render no tap action then).
 */
function itemBits(ctx, section, id, {grip = false} = {}) {
  const on = ctx.arrange === section;
  return {
    on,
    cls: on ? ` wiggle${grip ? ' by-grip' : ''}` : '',
    attrs: on ? `data-move="${esc(id)}"` : `data-hold="${esc(id)}" data-sec="${esc(section)}"`,
    badge: on ? `<span class="rm" data-act="hide-item" data-sec="${esc(section)}" data-id="${esc(id)}" role="button" aria-label="Hide">${icon('minus')}</span>` : '',
    grip: on && grip ? `<span class="grip" aria-label="Drag to move">${icon('grip')}</span>` : '',
  };
}

function sectionAttr(section) { return `data-section="${esc(section)}"`; }

/** What a section is called in menus and in Settings. */
function sectionLabel(m, section) {
  const [kind, arg] = section.split(':');
  if (kind === 'page') return PAGES.find(([id]) => id === arg)?.[1] || 'Page';
  if (kind === 'room') return m.rooms[arg]?.name || 'Room';
  if (kind === 'scenes') return `${m.rooms[arg]?.name || 'Room'} scenes`;
  if (kind === 'rooms') return `Rooms \u00b7 ${m.floors.find(f => f.id === arg)?.name || 'Other'}`;
  if (kind === 'sensors') return `${m.rooms[arg]?.name || 'Room'} sensors`;
  if (kind === 'climate') return `Climate \u00b7 ${m.floors.find(f => f.id === arg)?.name || 'Other rooms'}`;
  return {players: 'Speakers & TVs', locks: 'Locks & garage', 'doors-out': 'Outside doors', 'doors-in': 'Inside doors',
    cameras: 'Cameras', safety: 'Smoke, CO & leaks', thermostats: 'Thermostats', todos: 'To-do lists', shortcuts: 'Shortcuts', 'home-cards': 'Home', 'home-media': 'Home speakers & TVs'}[kind] || section;
}

/** Name of anything a section can hold: an entity or a room ("area.<id>"). */
function itemName(m, id) {
  if (id.startsWith('card.')) return HOME_CARD_INFO[id.slice(5)]?.[0] || 'Card';
  if (id.startsWith('area.')) return m.rooms[id.slice(5)]?.name || id.slice(5);
  const e = m.entities[id] || m.sensors?.[id] || m.readings?.[id];
  return e ? (e.kind === 'action' ? e.fullName || e.name : e.name) : id;
}

/** The floating bar shown while a section is being arranged. */
function arrangeBar(ctx) {
  const s = ctx.arrange;
  if (!s) return '';
  const from = {'page:climate': 'thermostats', 'page:tasks': 'todos'}[s] || s;   // what a page's blocks are hidden from
  const n = s === 'shortcuts' || s === 'home-media' ? 0 : hiddenIn(ctx.p, from).length, hides = !s.startsWith('page:') || from !== s;
  return `<div class="arrange-bar" role="toolbar" aria-label="Arranging ${esc(sectionLabel(ctx.m, s))}">
    <span>${icon('grip')}<b>${esc(sectionLabel(ctx.m, s))}</b><small>Drag to move${hides ? ` \u00b7 tap \u2212 to ${s === 'shortcuts' || s === 'home-media' ? 'remove' : 'hide'}` : ''}</small></span>
    ${n ? `<button class="chip" data-act="show-hidden" data-sec="${esc(from)}">${icon('eyeoff')}Hidden (${n})</button>` : ''}
    <button class="chip accent" data-act="arrange-done">Done</button></div>`;
}

/** Sheet listing what's hidden in one section (or every section), each with Show. */
function hiddenSheet(ctx, section) {
  const sections = section ? [section] : Object.keys(ctx.p.hidden || {});
  const groups = sections.map(s => [s, hiddenIn(ctx.p, s)]).filter(([, ids]) => ids.length);
  return `<div class="sheet-h"><span class="iconbtn" style="background:var(--track)">${icon('eyeoff')}</span><div><h2>Hidden${section ? ` from ${esc(sectionLabel(ctx.m, section))}` : ''}</h2><span>On this display only</span></div>
      <span class="end"><button class="iconbtn" data-act="close-sheet" aria-label="Close">${icon('x')}</button></span></div>
    ${groups.length ? groups.map(([s, ids]) => hiddenGroup(ctx.m, s, ids, !section, ctx.p.showIds)).join('') : '<div class="empty">Nothing hidden here.</div>'}`;
}

function hiddenGroup(m, s, ids, title = true, showIds = false) {
  return `${title ? `<div class="sect-t">${esc(sectionLabel(m, s))}</div>` : ''}<div class="hidden-list">${ids.map(id => `<div class="gn" data-key="hid-${esc(s)}-${esc(id)}"><span>${esc(itemName(m, id))}</span>${rowId(m.entities[id] || m.sensors?.[id] || m.readings?.[id] ? id : '', showIds)}<button class="chip" data-act="unhide-item" data-sec="${esc(s)}" data-id="${esc(id)}">Show</button></div>`).join('')}</div>`;
}

/** A button that opens one of Settings' sections (SETTINGS_PAGES in settings.js), for a page that has nothing to show. */
const settingsLink = (section, label) => `<button class="chip" data-act="set-open" data-v="${section}">${icon('settings')}${label}</button>`;

// \u2500\u2500 src/core/players.js
// Which speakers and TVs this display uses. Settings \u2192 Media is the one list: the Media page, Home, the room panels and Around the
// house all read it from here. A player is on when it belongs to this display (its room is shown, or it was added by hand) and isn't switched off.

const hiddenPlayers = p => (p.hidden || {}).players || [];
const homeKey = p => p.room || '';   // a display with no Home room has a list of its own

/**
 * Does Settings \u2192 Media list this speaker or TV? One in a room this display doesn't show is left out, and so is one in no room on a
 * display limited to some rooms. Those added by hand, or chosen for Home, always count.
 */
function canShowPlayer(p, m, e) {
  if ((p.mediaAdded || []).includes(e.id)) return true;
  if (Object.values(p.roomPlayers || {}).some(ids => ids.some(id => (m.playerOf?.[id] || id) === e.id))) return true;
  return e.room ? canReachRoom(p, e.room) : !Array.isArray(p.rooms);
}

/** Switched off, under its own id or that of another copy of it: the copy shown can change when one goes offline. */
function switchedOff(p, m, id) {
  const off = hiddenPlayers(p);
  return off.includes(id) || (!(p.mediaAdded || []).includes(id) && off.some(x => m.playerOf?.[x] === id));
}

const playerOn = (p, m, e) => !!e && canShowPlayer(p, m, e) && !switchedOff(p, m, e.id);

/** The players Settings \u2192 Media lists, on or off. One added by hand stays listed while it's offline. */
function listedPlayers(p, m) {
  return [...m.players, ...m.offlinePlayers.filter(id => (p.mediaAdded || []).includes(id))].filter(id => canShowPlayer(p, m, m.entities[id]));
}

/** The players this display uses, for every page. */
const playersOn = (p, m) => listedPlayers(p, m).filter(id => playerOn(p, m, m.entities[id]));

const withOff = (p, ids) => { const hidden = {...(p.hidden || {})}; if (ids.length) hidden.players = ids; else delete hidden.players; return hidden; };

/** The switch beside a listed player: the patch that turns it on or off everywhere on this display. */
function switchPlayer(p, m, id, on) {
  const rest = hiddenPlayers(p).filter(x => x !== id && !(on && m.playerOf?.[x] === id));
  return {hidden: withOff(p, on ? rest : [...rest, id])};
}

/**
 * Any of Home Assistant's players, from the full list: the patch that adds or removes it. One PG Dash would show by itself only needs its
 * switch. The rest are added: another copy of a player already shown, one in a room that's off, one that's offline or hidden in Home Assistant.
 */
function addPlayer(p, m, id, on) {
  const added = (p.mediaAdded || []).filter(x => x !== id), e = m.entities[id], own = e?.kind === 'media' && !e.copyOf;
  if (on) {
    const next = {...p, mediaAdded: added, ...switchPlayer(p, m, id, true)};
    const byItself = own && m.players.includes(id) && !m.mediaAll.find(x => x.id === id)?.hidden && canShowPlayer(next, m, e);
    return {hidden: next.hidden, mediaAdded: byItself ? added : [...added, id].slice(-MAX_ADDED_PLAYERS)};
  }
  // Once removed, another copy folds back into its player by itself; anything else has to be switched off too.
  return {mediaAdded: added, hidden: own ? switchPlayer(p, m, id, false).hidden : withOff(p, hiddenPlayers(p).filter(x => x !== id))};
}

/** This display's players in a room, the busiest first: playing, paused, on, then off. */
function roomPlayersOn(p, m, roomId) {
  const score = e => (e.state === 'playing' ? 5 : e.state === 'paused' ? 4 : e.title ? 3 : e.state === 'on' ? 2 : ['off', 'standby'].includes(e.state) ? 0 : 1);
  return (m.rooms[roomId]?.media || []).map(id => m.entities[id]).filter(e => e?.available && playerOn(p, m, e)).sort((a, b) => score(b) - score(a));
}

/** A saved player id (any copy of it) \u2192 the player shown for it now, or null when it's gone from Home Assistant. */
function resolvePlayer(m, id) {
  const shown = m.playerOf?.[id] || id;
  return m.entities[shown]?.kind === 'media' ? shown : null;
}

/**
 * The players on Home for the Home room set now, in order. Each Home room keeps its own list; until one is chosen it's automatic,
 * the room's busiest player. `auto` says which case this is. Players switched off in Settings \u2192 Media are left out.
 */
function homePlayers({m, p}) {
  const own = (p.roomPlayers || {})[homeKey(p)];
  if (!own) return {ids: roomPlayersOn(p, m, p.room).slice(0, 1).map(e => e.id), auto: true};
  return {ids: [...new Set(own.map(id => resolvePlayer(m, id)).filter(id => id && playerOn(p, m, m.entities[id])))], auto: false};
}

/** The patch that saves Home's players for the Home room set now; null goes back to automatic. */
function homePlayersPatch(p, ids) {
  const roomPlayers = {...(p.roomPlayers || {})};
  if (ids) roomPlayers[homeKey(p)] = [...new Set(ids)].slice(0, MAX_HOME_PLAYERS); else delete roomPlayers[homeKey(p)];
  return {roomPlayers};
}

// \u2500\u2500 src/ui/house.js
// Around the house: the lines of the whole-house summary on Home. The card itself is statusCard in home.js.




/**
 * Around the house: one line each for the lights and what's playing, each opening its page (Rooms, Media).
 * Lines for pages this display doesn't show are left out.
 */
function houseRows(ctx) {
  const {m, p} = ctx, rows = [];
  if (hasService(p, 'rooms')) {
    const on = Object.values(m.entities).filter(e => e.kind === 'light' && e.on && !e.members && e.room && e.available && canReachRoom(p, e.room));
    const rooms = [...new Set(on.map(e => e.room))].map(r => m.rooms[r]?.name).filter(Boolean);
    const where = rooms.length > 2 ? `${rooms.slice(0, 2).join(', ')} +${rooms.length - 2}` : rooms.join(' and ');
    rows.push(houseRow('rooms', 'bulb', on.length ? `${on.length} light${on.length === 1 ? '' : 's'} on` : 'All lights off', on.length ? where : 'Every room', on.length ? 'lit' : ''));
  }
  if (hasService(p, 'media')) {
    const playing = playersOn(p, m).map(id => m.entities[id]).filter(e => e.available && e.state === 'playing');
    const first = playing[0], room = first && m.rooms[first.room]?.name;
    rows.push(houseRow('media', 'music', first ? (first.title || first.app || 'Playing') : 'Nothing playing',
      first ? [room ? `${room} \u00b7 ${first.name}` : first.name, playing.length > 1 ? `+${playing.length - 1} more` : ''].filter(Boolean).join(' \u00b7 ') : 'Speakers and TVs', first ? 'lit' : ''));
  }
  return rows.length ? `<div class="ph-rows">${rows.join('')}</div>` : '';
}

const houseRow = (page, ic, title, sub, cls) => `<button class="ph-row ${cls}" data-act="nav" data-v="${page}" data-key="ph-row-${page}"><span class="ic">${icon(ic)}</span><span class="t"><b>${esc(title)}</b><small>${esc(sub)}</small></span><span class="go">${icon('chev')}</span></button>`;

// \u2500\u2500 src/ui/player.js
// Speakers and TVs wherever they appear: the compact player row (Home, room panels), its volume controls,
// the picker for this display's Home players, and the media browser.





const closePlayerSheet = `<button class="iconbtn" data-act="close-sheet" aria-label="Close">${icon('x')}</button>`;
const isOff = e => e.state === 'off' || e.state === 'standby';
const devIcon = e => (e.deviceClass === 'tv' || /tv|shield|roku|canvas/i.test(`${e.id} ${e.name}`) ? 'tv' : 'speaker');

/**
 * Volume for one player, from what the entity supports: a slider for players that report a level, \u2212/+ for
 * those that can only step (an Android TV remote passes the keys on to the TV or sound bar), and mute.
 * `tapSet`: a plain tap on the slider sets the level (the Media page's big player); elsewhere it takes a sideways drag,
 * so scrolling a list past it never changes the volume. `labels`: \u2212/+ as "Vol \u2212" and "Vol +".
 * `m`: the model, so a player set to another's volume (a TV that plays through a sound bar) shows and changes that one, by name.
 */
function volumeRow(shown, {tapSet = false, big = false, labels = false, m = null} = {}) {
  if (!shown.available || isOff(shown)) return '';
  const e = m ? volumePlayer(m, shown) : shown, {kind, mute} = volumeControl(e);
  const from = e === shown ? '' : `<small class="vfrom">${esc(e.name)}</small>`;
  if (!kind && !mute) return '';
  const id = esc(e.id), muted = e.muted, what = from ? `${esc(e.name)} volume` : 'Volume';
  const muteBtn = mute ? `<button class="iconbtn sm vmute ${muted ? 'on' : ''}" data-act="mute" data-id="${id}" aria-pressed="${muted}" aria-label="${muted ? 'Unmute' : 'Mute'} ${esc(e.name)}">${icon(muted ? 'volOff' : kind === 'level' && e.volume < .34 ? 'volLow' : 'vol')}</button>` : '';
  if (kind === 'level') {
    const v = muted ? 0 : e.volume;
    return `<div class="vrow ${big ? 'big' : ''}">${muteBtn || icon('volLow')}${from}<div class="hslider ${muted ? 'muted' : ''}" data-vol="${id}" ${tapSet ? 'data-tap="1"' : ''} style="--v:${v}" role="slider" aria-label="${what}" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(e.volume * 100)}"><i></i></div><span class="num volpct">${muted ? 'Muted' : `${Math.round(e.volume * 100)}%`}</span></div>`;
  }
  if (kind === 'step' && labels) {
    const b = (v, text) => `<button class="chip" data-act="vol-step" data-id="${id}" data-v="${v}" aria-label="${what} ${v}">${text}</button>`;
    return `<div class="vrow step">${muteBtn}${from}${b('down', 'Vol \u2212')}${b('up', 'Vol +')}</div>`;
  }
  if (kind === 'step') {
    return `<div class="vrow step ${big ? 'big' : ''}">${muteBtn}<button class="iconbtn sm" data-act="vol-step" data-id="${id}" data-v="down" aria-label="${what} down">${icon('minus')}</button>
      ${from && !muted ? from : `<span class="vlabel">${muted ? 'Muted' : 'Volume'}</span>`}<button class="iconbtn sm" data-act="vol-step" data-id="${id}" data-v="up" aria-label="${what} up">${icon('plus')}</button></div>`;
  }
  return `<div class="vrow">${muteBtn}${from}<span class="vlabel">${muted ? 'Muted' : ''}</span></div>`;
}

/**
 * The compact player: art, what's on, transport, then volume and Browse. Used on Home and in room panels.
 * `hold`: attributes for press-and-hold (the shared menu); `cls`/`badge`: arranging.
 */
function playerRow(e, ctx, {hold = '', cls = '', badge = '', multi = false, roomId = null} = {}) {
  const {hassUrl, now} = ctx, id = esc(e.id);
  const can = bit => !!(e.features & bit);
  const off = isOff(e), out = !e.available;
  // A player from another room says where it is ("Kitchen \u00b7 Sonos" on the Family Room's Home).
  const away = roomId && e.room && e.room !== roomId ? ctx.m.rooms[e.room]?.name : null;
  // The art and the words open this player's full controls; the buttons around them never do (see playerSheet() in media.js).
  const open = badge ? '' : ` data-act="player-open" data-id="${id}" role="button" tabindex="0" aria-label="${esc(e.name)}: all controls"`;
  const art = e.picture && !off && !out ? `<div class="art"${open} style="background-image:url('${esc(hassUrl(e.picture))}')"></div>` : `<div class="art ph"${open}>${icon(devIcon(e))}</div>`;
  const prog = !off && !out ? mediaProgress(e, now) : null;
  const line = out ? "Isn't responding" : off ? 'Off' : e.title || e.app || (e.state === 'playing' ? 'Playing' : 'Nothing playing');
  const sub = out || off ? (away ? '' : ctx.m.rooms[e.room]?.name || '') : e.title ? e.artist || '' : e.state === 'paused' ? 'Paused' : '';
  const browse = !out && browseSources(e).length;
  const ctl = out ? '' : off
    ? (can(MP.on) ? `<button class="chip" data-act="mpower" data-id="${id}" data-v="on">${icon('power')}Turn on</button>` : '')
    : `${multi ? '' : `<button class="iconbtn sm" data-act="media" data-cmd="prev" data-id="${id}" ${can(MP.prev) ? '' : 'disabled'} aria-label="Previous">${icon('prev')}</button>`}<button class="playbtn" data-act="media" data-cmd="toggle" data-id="${id}" ${can(MP.pause) || can(MP.play) ? '' : 'disabled'} aria-label="${e.state === 'playing' ? 'Pause' : 'Play'}">${icon(e.state === 'playing' ? 'pause' : 'play')}</button><button class="iconbtn sm" data-act="media" data-cmd="next" data-id="${id}" ${can(MP.next) ? '' : 'disabled'} aria-label="Next">${icon('next')}</button>`;
  // Off only while it's on and Home Assistant can turn it off (a Sonos speaker can't, so it has none).
  const power = !out && !off && can(MP.off) ? `<button class="iconbtn sm np-power" data-act="mpower" data-id="${id}" data-v="off" aria-label="Turn off ${esc(e.name)}" title="Turn off">${icon('power')}</button>` : '';
  const vol = badge ? '' : volumeRow(e, {m: ctx.m});
  // Browse sits with the transport, so a player without volume control stays one row tall.
  const tools = !badge && browse ? `<button class="iconbtn sm browse-btn" data-act="browse" data-id="${id}" aria-label="Browse media for ${esc(e.name)}" title="Browse media">${icon('library')}</button>` : '';
  return `<div class="np ${multi ? 'multi' : ''} ${off || out ? 'idle' : ''}${cls}" ${hold} data-key="np-${id}${badge ? '-mv' : ''}">${badge}${art}
    <div class="np-info" style="min-width:0"${open}><div class="src">${e.state === 'playing' ? '<span class="eq"><i></i><i></i><i></i></span>' : ''}${esc(away ? `${away} \u00b7 ${e.name}` : e.name)}</div><b>${esc(line)}</b>${sub ? `<span>${esc(sub)}</span>` : ''}${prog != null ? `<div class="prog"><i style="--p:${(prog * 100).toFixed(1)}%"></i></div>` : ''}</div>
    <div class="ctl">${badge ? '' : power + tools + ctl}</div>
    ${vol ? `<div class="np-foot">${vol}</div>` : ''}</div>`;
}

/** What can give another player its volume: every one with a slider, \u2212/+ or mute, this room's first. The one chosen stays listed while it's offline. */
function volumeChoices(m, e) {
  const can = x => { const c = volumeControl(x); return c.kind || c.mute; }, there = x => (x.room === e.room ? 0 : 1);
  return [...m.players, ...m.offlinePlayers].map(id => m.entities[id]).filter(x => x && x.id !== e.id && (x.id === e.volumeFrom || (x.available && can(x))))
    .sort((a, b) => there(a) - there(b) || roomed(m, a).localeCompare(roomed(m, b)));
}
/** Whose volume a player's card shows on this display: its own, or another's, such as the sound bar a TV plays through. */
function volumeFromSheet(m, e, ids = false) {
  const {kind} = volumeControl(e), list = volumeChoices(m, e), here = list.filter(x => x.room === e.room), rest = list.filter(x => x.room !== e.room);
  const row = (id, ic, name, sub, on) => `<button class="pick ${on ? 'sel' : ''}" data-act="volume-from" data-id="${esc(e.id)}" data-v="${esc(id)}" data-key="vf-${esc(id || 'own')}" aria-pressed="${on}"><span class="ic">${icon(ic)}</span><span class="t"><b>${esc(name)}</b><small>${esc(sub)}</small></span>${rowId(id || e.id, ids)}<span class="st">${on ? icon('check') : ''}</span></button>`;
  const how = x => (!x.available ? 'Offline' : volumeControl(x).kind === 'level' ? `Slider \u00b7 ${Math.round(x.volume * 100)}% now` : volumeControl(x).kind === 'step' ? 'Up and down only' : 'Mute only');
  const rows = xs => xs.map(x => row(x.id, devIcon(x), roomed(m, x), how(x), x.id === e.volumeFrom)).join('');
  return `<div class="sheet-h"><span class="iconbtn" style="background:rgba(var(--glow),.2);color:var(--accent)">${icon('vol')}</span><div><h2>Volume from</h2><span>${esc(e.name)} \u00b7 on this display only</span></div><span class="end">${closePlayerSheet}</span></div>
    <p class="set-note">For a TV that plays through a sound bar or speaker: its card shows and changes that one\u2019s volume. While that one is off, the card goes back to its own.</p>
    <div class="players-pick">${row('', devIcon(e), 'Its own', kind === 'level' ? 'Slider' : kind === 'step' ? 'Up and down only' : 'It has no volume of its own', !e.volumeFrom)}
      ${here.length ? `<div class="sect-t">In ${esc(m.rooms[e.room]?.name || 'no room')}</div>${rows(here)}` : ''}${rest.length ? `<div class="sect-t">Elsewhere</div>${rows(rest)}` : ''}</div>`;
}

/** Choosing a player's input or app, or its sound mode: every one it offers, with the current one marked. */
function mediaPickSheet(e, kind) {
  const c = e.ctl?.[kind];
  if (!c) return '';
  return `<div class="sheet-h"><span class="iconbtn" style="background:var(--track)">${icon(kind === 'sound' ? 'speaker' : 'input')}</span><div><h2>${kind === 'sound' ? 'Sound mode' : 'Source'}</h2><span>${esc(e.name)}</span></div><span class="end">${closePlayerSheet}</span></div>
    <div class="mpick">${c.list.map(n => `<button class="pick ${n === c.now ? 'sel' : ''}" data-act="media-pick" data-id="${esc(e.id)}" data-k="${kind}" data-v="${esc(n)}" aria-pressed="${n === c.now}"><span style="min-width:0;flex:1"><b>${esc(n)}</b></span><span class="st">${n === c.now ? icon('check') : ''}</span></button>`).join('')}</div>`;
}

const roomed = (m, e) => { const r = m.rooms[e.room]?.name; return r && !e.name.toLowerCase().includes(r.toLowerCase()) ? `${r} \u00b7 ${e.name}` : e.name; };
/** "With Kitchen +1": who a player is playing together with. */
function groupNote(m, e) {
  const rest = (e.group || []).filter(id => id !== e.id).map(id => m.entities[id]);
  return rest.length ? `With ${m.rooms[rest[0].room]?.name || rest[0].name}${rest.length > 1 ? ` +${rest.length - 1}` : ''}` : '';
}
/** Choosing which speakers play together with `e`: those in the group are marked and have their own volume. `list` is what can join. */
function groupSheet(m, e, list, ids = false) {
  const inIt = x => e.group.includes(x.id), all = [...list].sort((a, b) => inIt(b) - inIt(a) || roomed(m, a).localeCompare(roomed(m, b)));
  const note = x => (inIt(x) ? 'Playing together' : x.state === 'playing' ? `Playing ${x.title || x.app || 'something else'}` : x.state === 'paused' ? 'Paused' : isOff(x) ? 'Off' : 'Ready');
  const row = (x, self) => { const on = self || inIt(x); return `<div ${self ? '' : `role="button" tabindex="0" data-act="group-toggle" data-id="${esc(e.id)}" data-v="${esc(x.id)}" aria-pressed="${on}"`} class="pick gpick${on ? ' sel' : ''}${self ? ' self' : ''}" data-key="gp-${esc(x.id)}"><span class="ic">${icon(devIcon(x))}</span><span class="gt"><b>${esc(roomed(m, x))}</b><small>${esc(self ? 'This player' : note(x))}</small></span><span class="st">${on ? icon('check') : ''}</span>${rowId(x.id, ids)}${on ? volumeRow(x, {labels: true}) : ''}</div>`; };
  return `<div class="sheet-h"><span class="iconbtn" style="background:var(--track)">${icon('group')}</span><div><h2>Play together</h2><span>${e.group.length ? `${e.group.length} speakers` : 'Tap speakers to add them'}</span></div><span class="end">${e.group.length ? `<button class="chip" data-act="group-clear" data-id="${esc(e.id)}">Ungroup</button>` : ''}${closePlayerSheet}</span></div>
    <div class="mpick">${row(e, true)}${all.map(x => row(x)).join('')}</div>`;
}

/** "+ Add a speaker or TV" for Home: a full row when there are none yet (otherwise the Media heading's "+ Add"). */
function addPlayerButton(count) {
  if (!count) return `<button class="np-add first" data-act="home-add" data-key="np-add">${icon('plus')}<span><b>Add a speaker or TV</b><small>Show its controls on this display's Home</small></span></button>`;
  return '';
}
/** The slim heading over Home's players, with "+ Add" while there's room for another. */
function homeMediaHeading(count) {
  if (!count) return '';
  return `<div class="hm-h"><span>Speakers &amp; TVs</span>${count < MAX_HOME_PLAYERS ? `<button class="chip ghost" data-act="home-add" aria-label="Add a speaker or TV">${icon('plus')}Add</button>` : ''}</div>`;
}

/**
 * Choosing Home players. mode 'add': tap to add or remove (stays open); mode 'change': tap to swap `replace`
 * for the one tapped. This room's players first, then the rest by room.
 */
function playerPickerSheet(ctx, s) {
  const {m, p} = ctx, {ids: chosen, auto} = homePlayers(ctx), change = s.mode === 'change', home = m.rooms[p.room]?.name;
  const all = playersOn(p, m).map(id => m.entities[id]);
  const roomOrder = [p.room, ...m.floors.flatMap(f => f.rooms), ...m.unassignedRooms];
  const groups = [];
  for (const r of [...new Set(roomOrder)]) {
    const list = all.filter(e => e.room === r);
    if (list.length) groups.push([r === p.room ? `In ${m.rooms[r]?.name || 'this room'}` : m.rooms[r]?.name || 'Other', list]);
  }
  const loose = all.filter(e => !e.room || !m.rooms[e.room]);
  if (loose.length) groups.push(['No room', loose]);
  const full = !change && chosen.length >= MAX_HOME_PLAYERS;
  const replacing = change && m.entities[s.replace];
  return `<div class="sheet-h"><span class="iconbtn" style="background:rgba(var(--glow),.2);color:var(--accent)">${icon(change ? 'swap' : 'plus')}</span>
      <div><h2>${change ? 'Change media player' : 'Speakers & TVs on Home'}</h2><span>${replacing ? `Instead of ${esc(replacing.name)}` : home ? `For ${esc(home)} \u00b7 ${auto ? 'automatic' : `<b>${chosen.length}</b> of ${MAX_HOME_PLAYERS}`}` : `<b>${chosen.length}</b> of ${MAX_HOME_PLAYERS} on this display`}</span></div>
      <span class="end">${change ? closePlayerSheet : `<button class="btn primary" data-act="close-sheet" style="height:44px">Done</button>`}</span></div>
    <div class="picker players-pick">${groups.map(([title, list]) => `<div class="sect-t">${esc(title)}</div>${list.map(e => {
      const on = change ? e.id === s.replace : chosen.includes(e.id);
      const state = !e.available ? 'Offline' : isOff(e) ? 'Off' : e.state === 'playing' ? `Playing${e.title ? ` \u00b7 ${e.title}` : ''}` : e.state === 'paused' ? 'Paused' : 'On';
      return `<button class="pick ${on ? 'sel' : ''}" data-act="pick-player" data-id="${esc(e.id)}" ${!on && full ? 'disabled' : ''}><span class="ic">${icon(devIcon(e))}</span><span style="min-width:0"><b>${esc(e.name)}</b><small>${esc(state)}</small></span>${rowId(e.id, p.showIds)}<span class="st">${on ? icon('check') : ''}</span></button>`;
    }).join('')}`).join('')}</div>
    ${full ? `<p class="hint">Home shows up to ${MAX_HOME_PLAYERS}. Remove one to add another.</p>` : ''}
    ${change ? '' : `<div class="pick-foot">${auto || !home ? '' : `<button class="chip" data-act="home-auto">${icon('sparkle')}Back to automatic</button>`}<button class="chip ghost" data-act="set-open" data-v="media">${icon('settings')}Missing one? Choose which show in Settings</button></div>`}`;
}

// \u2500\u2500 Media browser \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500

const CLASS_ICON = {album: 'music', artist: 'music', track: 'music', playlist: 'music', music: 'music', podcast: 'radio', channel: 'radio',
  app: 'apps', apps: 'apps', movie: 'film', episode: 'film', season: 'film', tv_show: 'film', video: 'film', image: 'grid', directory: 'folder', url: 'radio'};
const BROWSE_LIMIT = 150;

/**
 * The browser: the player's libraries as tabs (when it has more than one), the folder path, then the folder's
 * items. Tapping a folder opens it; tapping something playable plays it on the player. Items that are both
 * (an album, a playlist) open on tap and play from their \u25b6 button.
 */
function browseSheet(ctx, s) {
  const {m, hassUrl} = ctx, e = m.entities[s.id];
  if (!e) return '';
  const sources = browseSources(e);
  const node = s.node, kids = node?.children || [];
  const crumbs = s.stack.map(x => x.title).filter(Boolean);
  const title = (s.stack.length ? s.stack[s.stack.length - 1].title : node?.title) || 'Browse';
  const thumb = c => {
    const t = s.thumbs?.[c.thumbnail] || (c.thumbnail && !c.thumbnail.startsWith('/') ? c.thumbnail : null);
    return t ? `<span class="bt" style="background-image:url('${esc(hassUrl(t))}')"></span>` : `<span class="bt ph">${icon(CLASS_ICON[c.media_class] || (c.can_expand ? 'folder' : 'music'))}</span>`;
  };
  const items = kids.slice(0, BROWSE_LIMIT).map((c, i) => {
    const both = c.can_expand && c.can_play;
    const act = c.can_expand ? 'bopen' : c.can_play ? 'bplay' : '';
    return `<div class="bitem ${act ? '' : 'dim'}" data-key="bi-${i}-${esc(c.media_content_id || c.title)}">
      <button class="bmain" ${act ? `data-act="${act}" data-v="${i}"` : 'disabled'}>${thumb(c)}<span class="bx"><b>${esc(c.title || 'Untitled')}</b><small>${esc((c.media_class || '').replace(/_/g, ' '))}</small></span>${c.can_expand && !both ? `<span class="go">${icon('chev')}</span>` : ''}</button>
      ${both ? `<button class="iconbtn sm bplay" data-act="bplay" data-v="${i}" aria-label="Play ${esc(c.title || '')}">${icon('play')}</button>` : ''}</div>`;
  }).join('');
  const body = s.loading ? '<div class="empty">Loading\u2026</div>'
    : s.error ? `<div class="empty">${esc(s.error)}</div>`
    : !kids.length ? `<div class="empty">${!s.stack.length && /^Apps$/.test(sources.find(x => x.id === s.via)?.label || '') ? 'No apps listed yet. In Home Assistant, open this TV\u2019s Android TV Remote integration, choose Configure, and add the apps you use; they\u2019ll appear here to launch.' : 'Nothing here.'}</div>`
    : `<div class="blist">${items}</div>${kids.length > BROWSE_LIMIT ? `<p class="hint">Showing the first ${BROWSE_LIMIT} of ${kids.length}.</p>` : ''}`;
  const here = node && node.can_play && s.stack.length ? `<button class="chip accent" data-act="bplay" data-v="-1">${icon('play')}Play all</button>` : '';
  return `<div class="sheet-h">${s.stack.length ? `<button class="iconbtn" data-act="bback" aria-label="Back">${icon('back')}</button>` : `<span class="iconbtn" style="background:rgba(var(--glow),.2);color:var(--accent)">${icon('library')}</span>`}
      <div style="min-width:0"><h2>${esc(title)}</h2><span>${esc(crumbs.length > 1 ? crumbs.slice(0, -1).join(' \u203a ') + ' \u00b7 ' : '')}Plays on ${esc(e.name)}</span></div><span class="end" style="display:flex;gap:8px">${here}${closePlayerSheet}</span></div>
    ${sources.length > 1 ? `<div class="seg bsrc" role="tablist">${sources.map(x => `<button data-act="bsource" data-v="${esc(x.id)}" role="tab" aria-pressed="${x.id === s.via}">${esc(x.label)}</button>`).join('')}</div>` : ''}
    <div class="bbody">${body}</div>`;
}

// \u2500\u2500 src/ui/home.js
// The Home page: the display's own room, with the clock, weather, agenda, alerts and its shortcuts.
// Every room uses the same layout. Returns HTML; index.js binds the events.

















const WX = {
  'clear-night': ['moon', 'Clear'], cloudy: ['cloud', 'Cloudy'], exceptional: ['alert', 'Severe'], fog: ['cloud', 'Fog'], hail: ['snow', 'Hail'],
  lightning: ['rain', 'Storms'], 'lightning-rainy': ['rain', 'Storms'], partlycloudy: ['cloudsun', 'Partly cloudy'], pouring: ['rain', 'Pouring'],
  rainy: ['rain', 'Rain'], snowy: ['snow', 'Snow'], 'snowy-rainy': ['snow', 'Sleet'], sunny: ['sun', 'Sunny'], windy: ['wind', 'Windy'], 'windy-variant': ['wind', 'Windy'],
};
function weatherIcon(cond) { return (WX[cond] || ['cloudsun'])[0]; }
function weatherLabel(cond) { return (WX[cond] || [null, cond ? cond.replace(/-/g, ' ') : ''])[1]; }
const r0 = n => (n == null ? '\u2013' : Math.round(n));

// `b` is itemBits() for the tile's section: hold for the menu, or wiggle and drag while arranging.
const NO_BITS = {on: false, cls: '', attrs: '', badge: ''};
const tileAttrs = (e, b) => `${b.on ? '' : `data-tile="${esc(e.id)}"`} ${b.attrs} data-key="${esc(e.id)}${b.on ? '-mv' : ''}"`;

/** One-tap way into a color light's color controls (a paintbrush on its tile or shortcut). */
function colorButton(e) {
  return `<span class="cbtn" role="button" tabindex="0" data-act="color" data-id="${esc(e.id)}" aria-label="Color for ${esc(e.name)}"${e.on ? ` style="--c:rgb(${glowOf(e)})"` : ''}>${icon('brush')}</span>`;
}

function lightTile(e, b = NO_BITS) {
  if (!e.available) return `<button class="tile unavail${b.cls}" ${tileAttrs(e, b)}>${b.badge}<span class="top"><span class="ic">${entityIcon(e, false)}</span></span><span><b>${esc(e.name)}</b><small>Offline</small></span></button>`;
  const v = e.on ? (e.dimmable ? Math.max(.06, (e.brightness || 100) / 100) : 1) : 0;
  // `lvl`: the tile shows a brightness level (a narrow portrait tile shows it in place of the status word)
  return `<button class="tile lt ${e.on ? 'on' : ''} ${e.dimmable ? (e.on ? 'lvl' : '') : 'onoff'}${b.cls}" ${tileAttrs(e, b)} style="--v:${v};--tglow:${glowOf(e)};--bulb:${glowOf(e)}">
    ${b.badge}<span class="fill"></span>
    <span class="top"><span class="ic">${entityIcon(e, false)}</span><span class="pct num">${e.on && e.dimmable ? `${e.brightness || 100}%` : ''}</span>${e.hue && !b.on ? colorButton(e) : ''}</span>
    <span><b>${esc(e.name)}</b><small>${e.on ? (e.members ? `Group \u00b7 ${e.members.length} lights` : e.effect && !/^(none|solid)$/i.test(e.effect) ? esc(e.effect) : 'On') : 'Off'}</small></span></button>`;
}

const SPEED_WORDS = {2: ['Low', 'High'], 3: ['Low', 'Medium', 'High'], 4: ['Low', 'Medium', 'High', 'Max']};
function speedLabel(e, step) { return step ? (SPEED_WORDS[e.speeds]?.[step - 1] || `${Math.round(step * 100 / (e.speeds || 1))}%`) : ''; }
const cap = t => String(t).replace(/_/g, ' ').replace(/^\w/, c => c.toUpperCase());
/** "Medium", "Speed 2 of 5", "60%", or the preset ("Turtle"), for a fan that's on. */
function fanStatus(e) {
  if (!e.on) return 'Off';
  if (e.preset) return cap(e.preset);
  const step = fanStep(e);
  if (!e.speeds) return 'On';
  return e.speeds > 10 ? `${Math.round(e.percentage ?? 100)}%` : SPEED_WORDS[e.speeds] ? speedLabel(e, step) : `Speed ${step} of ${e.speeds}`;
}
function presetLabel(p) { return cap(p); }

function fanTile(e, b = NO_BITS) {
  if (!e.available) return `<button class="tile unavail${b.cls}" ${tileAttrs(e, b)}>${b.badge}<span class="top"><span class="ic">${icon('fan')}</span></span><span><b>${esc(e.name)}</b><small>Offline</small></span></button>`;
  // Speed: a sideways drag sets it (in steps, or by percent when the fan has many), like dimming a light.
  const step = fanStep(e), n = e.speeds, frac = e.on ? (n ? step / n : 1) : 0;
  return `<button class="tile fan ${e.on ? 'on' : ''} ${n ? '' : 'onoff'}${b.cls}" ${tileAttrs(e, b)} style="--v:${frac};--spd:${e.on ? Math.max(1, Math.round(frac * 4)) : 1};--tglow:120,200,255">
    ${b.badge}<span class="fill"></span>
    <span class="top"><span class="ic">${icon('fan')}</span><span class="pct">${e.on && n ? speedLabel(e, step) : ''}</span></span>
    <span><b>${esc(e.name)}</b><small>${fanStatus(e)}</small></span></button>`;
}

function switchTile(e, b = NO_BITS) {
  return `<button class="tile sw onoff ${!e.available ? 'unavail' : e.on ? 'on' : ''}${b.cls}" ${tileAttrs(e, b)} style="--v:${e.on ? 1 : 0}">${b.badge}<span class="fill"></span>
    <span class="top"><span class="ic">${entityIcon(e)}</span><span class="pct"></span></span><span><b>${esc(e.name)}</b><small>${!e.available ? 'Offline' : e.on ? 'On' : 'Off'}</small></span></button>`;
}

/** "Open", "40% open", "Closing\u2026", or "Ready" for a one-way shade that never says where it is. */
function coverStatus(e) {
  if (!e.available) return 'Offline';
  if (e.state === 'opening') return 'Opening\u2026';
  if (e.state === 'closing') return 'Closing\u2026';
  if (e.state === 'closed') return 'Closed';
  if (e.state !== 'open') return 'Ready';
  return e.position != null && e.position > 0 && e.position < 100 ? `${Math.round(e.position)}% open` : 'Open';
}

/** A shade, blind or other cover: a tap opens or closes it (or stops one that's moving), a sideways drag sets how far, where it can. A garage, gate or door only opens its panel, which asks. */
function coverTile(e, b = NO_BITS) {
  const slides = e.available && !e.access && (e.features & COVER.position), open = e.available && e.state !== 'closed' && e.state !== 'unknown', v = !open ? 0 : e.position != null ? e.position / 100 : 1;
  return `<button class="tile cover ${!e.available ? 'unavail' : open ? 'on' : ''} ${slides ? '' : 'onoff'}${b.cls}" ${tileAttrs(e, b)} style="--v:${v};--tglow:150,190,235">${b.badge}<span class="fill"></span>
    <span class="top"><span class="ic">${entityIcon(e)}</span><span class="pct num"></span></span><span><b>${esc(e.name)}</b><small>${coverStatus(e)}</small></span></button>`;
}

/**
 * The room's devices this display shows, in its order. Natural order: groups, then lights by name, then fans.
 * Hidden ones are left out (and so are skipped by the room's counts and "All off"). Switches and covers come after: those added by hand,
 * and with `all` (the room's panel) every one the room has. A garage, gate or door is on Security, so it's here only when added.
 */
function roomDeviceIds({m, p}, roomId, all = false) {
  const R = m.rooms[roomId];
  if (!R) return [];
  const lights = R.lights.map(id => m.entities[id]).filter(Boolean)
    .sort((a, b) => (!!b.members - !!a.members) || (b.available - a.available) || a.name.localeCompare(b.name));
  const fans = R.fans.map(id => m.entities[id]).filter(Boolean);
  const byHand = id => Object.hasOwn(p.placed || {}, id), byName = (a, b) => m.entities[a].name.localeCompare(m.entities[b].name);
  const rest = [...(R.switches || []).filter(id => all || byHand(id)).sort(byName), ...(R.covers || []).filter(id => byHand(id) || (all && !m.entities[id].access)).sort(byName)];
  return arranged(p, `room:${roomId}`, [...lights, ...fans].map(e => e.id).concat(rest));
}

function roomTiles(ctx, roomId, only = null) {
  const sec = `room:${roomId}`;
  return (only || roomDeviceIds(ctx, roomId)).map(id => {
    const e = ctx.m.entities[id], b = itemBits(ctx, sec, id);
    return (({fan: fanTile, switch: switchTile, cover: coverTile})[e.kind] || lightTile)(e, b);
  });
}

/** The room's scenes as chips (their own section, so they can be renamed, hidden and ordered). */
function sceneChips(ctx, roomId) {
  const sec = `scenes:${roomId}`;
  const ids = arranged(ctx.p, sec, (ctx.m.rooms[roomId]?.scenes || []).filter(id => ctx.m.entities[id]));
  return ids.length ? `<div class="rscenes" ${sectionAttr(sec)}>${ids.map(id => {
    const s = ctx.m.entities[id], b = itemBits(ctx, sec, id);
    return `<button class="chip${b.cls}" ${b.on ? '' : `data-act="run" data-id="${esc(id)}"`} ${b.attrs} data-key="scn-${esc(id)}${b.on ? '-mv' : ''}">${b.badge}${entityIcon(s)}${esc(s.name)}</button>`;
  }).join('')}</div>` : '<div class="rscenes"></div>';
}

function climateFor(m, roomId) {
  const R = m.rooms[roomId];
  if (R?.climate.length) return m.entities[R.climate[0]];
  const floor = R?.floor;
  const same = Object.values(m.rooms).find(r => r.floor && r.floor === floor && r.climate.length);
  if (same) return m.entities[same.climate[0]];
  return Object.values(m.entities).find(e => e.kind === 'climate') || null;
}

const MODE_ICON = {heat: 'flame', cool: 'snow', heat_cool: 'thermo', auto: 'thermo', fan_only: 'fan', dry: 'droplet', off: 'power'};
/** A setpoint as the thermostat steps it: whole degrees, or tenths for thermostats that step in halves. */
const deg = (c, v) => (v == null ? '\u2013' : c.step >= 1 ? Math.round(v) : Math.round(v * 10) / 10);

/** The thermostat's mode as an icon; heat/cool shows a flame and a snowflake, the one running lit. */
function modeIcon(c) {
  if (c.mode !== 'heat_cool' && c.mode !== 'auto') return icon(MODE_ICON[c.mode] || 'thermo');
  const on = a => (c.activity === a ? '' : ' dim');
  return `<span class="dual"><span class="h${on('heat')}">${icon('flame')}</span><span class="c${on('cool')}">${icon('snow')}</span></span>`;
}

/** What the floor's thermostat is holding: "Keep 69\u201374\u00b0", "Heat to 70\u00b0", "Off". */
function setpointText(e) {
  const c = shownClimate(e);
  if (!c.available) return 'Offline';
  if ((c.mode === 'heat_cool' || c.mode === 'auto') && c.low != null && c.high != null) return `Keep ${deg(c, c.low)}\u2013${deg(c, c.high)}\u00b0`;
  if (c.mode === 'heat') return `Heat to ${deg(c, c.target)}\u00b0`;
  if (c.mode === 'cool') return `Cool to ${deg(c, c.target)}\u00b0`;
  if (c.mode === 'off') return 'Off';
  return cap(c.mode);
}

/** The inside temperature Home shows: the thermostat or sensor chosen for this display, else the Home room's thermostat, its floor's, or any. */
function insideFor(m, p) {
  const s = m.sensors?.[p.inside], own = m.entities[p.inside];
  return (own?.kind === 'climate' && own) || (s?.kind === 'temperature' && s) || climateFor(m, p.room);
}
/** "Upstairs Thermostat" \u2192 "Upstairs". */
const thermostatName = c => c.name.replace(/\s*thermostat$/i, '') || c.name;

/**
 * Outside and inside as two matching tiles: what it is and its icon, the temperature, then two lines. Outside opens the forecast and
 * inside opens Climate; holding either chooses where it gets its reading.
 */
function weatherTiles(ctx) {
  const {weather, m, p, arrange} = ctx, w = weather?.entity, c = shownClimate(insideFor(m, p));
  const tile = (cls, act, id, label, {name, ic, value, lines, sky = ''}) => `<button class="gt ${cls}" data-act="${act}" data-id="${esc(id)}"${arrange ? '' : ` data-hold="tile.${cls}"`} data-key="gt-${cls}" aria-label="${esc(label)}">
      ${sky}<span class="gl">${name}</span><span class="gi">${ic}</span><span class="gv num">${value}\u00b0</span><span class="gd"><b class="num">${lines[0]}</b><span class="num">${lines[1] || '&nbsp;'}</span></span></button>`;
  const out = w ? tile('out', 'weather', w.id, `Weather: ${weatherLabel(w.state)}, ${r0(w.temperature)}\u00b0`, {name: 'Outside', ic: icon(weatherIcon(w.state)), value: r0(w.temperature),
    lines: [esc(weatherLabel(w.state)), weather.hi != null ? `H ${r0(weather.hi)}\u00b0 \u00b7 L ${r0(weather.lo)}\u00b0` : ''],
    sky: p.weatherFx ? skyScene(w.state, skyNight(ctx.states, ctx.now)) : ''}) : '';
  let inside = '';
  if (c && c.kind === 'temperature') {
    const room = c.left && !Object.values(p.roomSensors || {}).includes(c.id) ? null : m.rooms[c.room];
    inside = tile('in', 'open-climate', c.id, `${room?.name || c.name}: ${r0(c.value)}\u00b0`, {name: 'Inside', ic: icon('thermo'), value: r0(c.value),
      lines: [esc(room?.name || c.name), !c.available ? 'Offline' : room?.humidity != null ? `${r0(room.humidity)}% humidity` : esc(c.name)]});
  } else if (c) {
    const tint = c.activity === 'heat' ? 'var(--heat)' : c.activity === 'cool' ? 'var(--cool)' : c.mode === 'heat' ? 'color-mix(in srgb,var(--heat) 60%,var(--ink2))' : c.mode === 'cool' ? 'color-mix(in srgb,var(--cool) 60%,var(--ink2))' : 'var(--ink2)';
    const doing = c.activity === 'heat' ? ' \u00b7 heating' : c.activity === 'cool' ? ' \u00b7 cooling' : '';
    inside = tile('in', 'open-climate', c.id, `${c.name}: ${r0(c.current)}\u00b0, ${setpointText(c)}${doing}`, {name: 'Inside', ic: `<span style="color:${tint}">${modeIcon(c)}</span>`, value: r0(c.current),
      lines: [esc(setpointText(c)), `${esc(thermostatName(c))}<span class="gdo">${doing}</span>`]});
  }
  return out || inside ? `<div class="gtiles">${out}${inside}</div>` : '';
}

/** Weather & climate on Home. A phone has no clock card, so its next alarm is here. */
function glanceCard(ctx, alarm = '') {
  const tiles = weatherTiles(ctx);
  return tiles || alarm ? `<section class="card a-glance" data-key="glance"${cardHold(ctx, 'glance')}>${tiles}${alarm}</section>` : '';
}

/** What a held tile opens: where it gets its reading (Automatic, or one of Home Assistant's). Moving and hiding the card come first, above a list that can be long. */
function sourceSheet(ctx, which) {
  const {m, p} = ctx, out = which === 'out', fixed = !homeKind(ctx.layout?.name), chosen = out ? p.weather : p.inside;
  const row = (v, ic, name, sub, on) => `<button class="pick ${on ? 'sel' : ''}" data-act="source" data-k="${out ? 'weather' : 'inside'}" data-v="${esc(v)}" data-key="src-${esc(v)}" aria-pressed="${on}"><span class="ic">${icon(ic)}</span><span style="min-width:0"><b>${esc(name)}</b><small>${esc(sub)}</small></span>${rowId(v.includes('.') ? v : '', p.showIds)}<span class="st">${on ? icon('check') : ''}</span></button>`;
  const {auto, groups} = sourceChoices(ctx, which), known = groups.some(g => g.items.some(x => x.id === chosen));
  const act = (attrs, ic, label) => `<button class="chip" ${attrs}>${icon(ic)}${label}</button>`;
  return `<div class="sheet-h"><span class="iconbtn" style="background:rgba(var(--glow),.2);color:var(--accent)">${icon(out ? 'cloudsun' : 'thermo')}</span><div><h2>${out ? 'Outside' : 'Inside'}</h2><span>${out ? 'The weather service this display uses' : 'The thermostat or sensor this display shows'}</span></div><span class="end"><button class="iconbtn" data-act="close-sheet" aria-label="Close">${icon('x')}</button></span></div>
    ${fixed ? '' : `<div class="src-acts">${act('data-act="home-arrange"', 'grip', 'Move card')}${act(`data-act="hide-item" data-sec="${HOME_CARDS}" data-id="card.glance"`, 'eyeoff', 'Hide card')}</div>`}
    <div class="src-list">${row('', 'sparkle', 'Automatic', auto, !known)}${groups.map(g => `${groups.length > 1 ? `<div class="sect-t">${g.title}</div>` : ''}${g.items.map(x => row(x.id, x.ic, x.name, x.sub, x.id === chosen)).join('')}`).join('')}</div>`;
}

/** The choices for a tile, for its menu and for Settings. \u2192 {auto: what Automatic uses now, groups: [{title, items: [{id, name, sub, ic}]}]} */
function sourceChoices({m, p}, which) {
  if (which === 'out') {
    const items = m.weather.map(w => ({id: w.id, name: w.name, ic: weatherIcon(w.state), sub: ['unavailable', 'unknown'].includes(w.state) ? 'Offline' : `${r0(w.temperature)}\u00b0 \u00b7 ${weatherLabel(w.state)}`}));
    return {auto: items.length ? 'Picks the one with the fullest forecast' : 'Home Assistant has no weather service yet', groups: items.length ? [{title: 'Weather services', items}] : []};
  }
  const auto = climateFor(m, p.room), all = Object.values(m.sensors || {}).filter(s => s.kind === 'temperature');
  // One PG Dash leaves out of the rooms' readings can still be chosen here; it's listed apart, by its own name, so nobody takes a freezer for the kitchen.
  const used = s => !s.left || Object.values(p.roomSensors || {}).includes(s.id), where = s => (used(s) && m.rooms[s.room]?.name) || s.fullName || s.name;
  const groups = [{title: 'Thermostats', items: m.climates.map(id => m.entities[id]).map(c => ({id: c.id, name: thermostatName(c), ic: 'thermo', sub: c.available ? `${r0(shownClimate(c).current)}\u00b0 \u00b7 ${setpointText(c)}` : 'Offline'}))},
    ...[['Temperature sensors', all.filter(used)], ['Other temperature sensors', all.filter(s => !used(s))]].map(([title, list]) => ({title, items: list.sort((a, b) => where(a).localeCompare(where(b)) || a.name.localeCompare(b.name)).map(s => ({id: s.id, name: where(s), ic: 'thermo', sub: `${s.available ? `${r0(s.value)}\u00b0` : 'Offline'} \u00b7 ${used(s) ? s.name : m.rooms[s.room]?.name || 'No room'}`}))}))].filter(g => g.items.length);
  return {auto: auto ? `${thermostatName(auto)} now \u00b7 follows the Home room` : 'No thermostat found', groups};
}

function alertRow(i) {
  const ic = i.key.startsWith('garage') ? 'garage' : i.key.startsWith('common') ? 'bulb' : i.key.startsWith('open') ? 'door' : i.severity === 'bad' ? 'shieldalert' : 'unlock';
  const label = {lock: 'Lock', close: 'Close', turn_off: 'Turn off'}[i.action] || 'View';
  return `<div class="alert ${i.severity === 'info' ? 'ok' : i.severity}" data-key="${esc(i.key)}"><span class="ic">${icon(ic)}</span><div><b>${esc(i.title)}</b><span>${esc(i.detail)}</span></div><button class="chip" data-act="fix" data-issue="${esc(i.key)}">${label}</button></div>`;
}

function shortcutButton(item, ctx) {
  if (!item) return '';
  const e = {...item, name: item.fullName || item.name}, b = itemBits(ctx, 'shortcuts', e.id);
  // Arranging: drag anywhere to move; the red badge removes it from this display's shortcuts.
  if (b.on) return `<div class="sc${b.cls}" ${b.attrs} data-key="sc-${esc(e.id)}-mv">${b.badge}<span class="ic">${entityIcon(e)}</span><span>${esc(e.name)}</span></div>`;
  if (!e.available) return `<button class="sc unavail" ${b.attrs} data-key="sc-${esc(e.id)}"><span class="ic">${entityIcon(e)}</span><span>${esc(e.name)}<small>Offline</small></span></button>`;
  return `<button class="sc ${e.on ? (e.kind === 'light' ? 'on lit' : 'on') : ''}" data-act="run" ${b.attrs} data-id="${esc(e.id)}" data-key="sc-${esc(e.id)}">${e.kind === 'light' && e.hue ? colorButton(e) : ''}<span class="ic">${entityIcon(e)}</span><span>${esc(e.name)}</span></button>`;
}

/**
 * This display's alarm sensor: the one picked in Settings; else, under Kiosk Satellite, this tablet's own
 * ("<device name> Next alarm"); else the first working next-alarm sensor in the room.
 */
function alarmFor({m, p, states, kioskName}) {
  if (p.alarm === 'off') return null;   // Settings \u2192 Home Page \u2192 Alarm clock \u2192 Off
  if (p.alarm && states[p.alarm]) return p.alarm;
  if (kioskName) {
    const want = `${kioskName} next alarm`.toLowerCase();
    const own = Object.keys(states).find(id => /^sensor\.\w*next_alarm$/.test(id) && (states[id].attributes?.friendly_name || '').toLowerCase() === want);
    if (own) return own;
  }
  const ids = m.rooms[p.room]?.alarms || [];
  return ids.find(id => states[id] && states[id].state !== 'unavailable') || ids[0] || null;
}

/** The hero's next-alarm (or snoozed-until) row; empty with no alarm coming. */
function nextAlarmRow(ctx) {
  const {now, use24} = ctx;
  const alarmId = alarmFor(ctx), alarm = alarmId && ctx.states[alarmId];
  const alarmAt = alarm && Date.parse(alarm.state);
  let alarmRow = '';
  const snoozeId = alarmId && alarmId.replace(/next_alarm$/, 'alarm_snoozed_until');
  const snoozedTo = snoozeId && Date.parse(ctx.states[snoozeId]?.state);
  if (snoozedTo && snoozedTo > now) {
    alarmRow = `<button class="alarm" data-act="alarms" data-id="${esc(alarmId)}"><span class="ic">${icon('bell')}</span><div><b class="num">Snoozed until ${timeText(new Date(snoozedTo), use24)}</b><span>${untilText(new Date(snoozedTo), now)}</span></div><span class="go">${icon('chev')}</span></button>`;
  } else if (alarmId && alarmAt && alarmAt > now) {   // with no alarm coming, the hero shows nothing here
    alarmRow = `<button class="alarm" data-act="alarms" data-id="${esc(alarmId)}"><span class="ic">${icon('bell')}</span><div><b class="num">${alarmWhen(new Date(alarmAt), use24)}</b><span>Next alarm \u00b7 ${untilText(new Date(alarmAt), now)}</span></div><span class="go">${icon('chev')}</span></button>`;
  }
  return alarmRow;
}

function hero(ctx, issues) {
  const {now, use24} = ctx;
  const c = clockParts(now, use24);
  const alarmRow = nextAlarmRow(ctx);
  return `<section class="card hero a-clock" data-key="clock"${cardHold(ctx, 'clock')}>
    <div class="clock num">${c.time}${c.ampm ? `<small>${c.ampm}</small>` : ''}</div>
    <div class="hero-sub"><div class="hero-txt"><div class="greet">${esc(greetingFor(now.getHours(), primaryName(ctx)))}</div>
    <div class="date">${now.toLocaleDateString('en-US', {weekday: 'long', month: 'long', day: 'numeric'})}</div></div>${micButton(ctx.mic)}</div>
    ${issues.length ? `<button class="chip hero-alert" data-act="alerts">${icon('alert')}${issues.length} alert${issues.length > 1 ? 's' : ''}</button>` : ''}
    ${alarmRow}
    ${homeTimers(ctx)}
  </section>`;
}

/**
 * The voice assistant's microphone on this display: green while listening for the wake word, red and slashed
 * while muted, gray and slashed when PG Dash can't reach it (a tap then explains what's needed).
 */
function micButton(mic) {
  if (!mic || mic.status === 'none') return '';
  const label = micLabel(mic), cls = micClass(mic);
  return `<button class="iconbtn vmic ${cls}" data-act="mic" data-key="vmic" aria-label="${esc(label)}" title="${esc(label)}">${icon(mic.status === 'live' ? 'mic' : 'micoff')}</button>`;
}

/** The button's color class: green listening, red muted, gray unavailable (own names: `.live` is the camera badge). */
const micClass = mic => mic.status === 'live' ? 'mic-on' : mic.status === 'muted' ? 'mic-off' : 'mic-na';

/** This display's primary user, by first name (a display alias wins), or null for a plain greeting. */
function primaryName({m, p}) {
  if (!p.person) return null;
  return p.aliases?.[p.person] || m.people.find(x => x.id === p.person)?.name || null;
}

/** What's coming up on the calendars. Collapsed, no event shows at all, only how many there are. */
function agenda(ctx, limit = 12) {
  const {p, events, now, use24} = ctx, open = p.agendaOpen !== false;
  const evs = (events || []).filter(e => e.end > now).slice(0, limit);
  const line = e => `<div class="ev" style="--c:${e.color}" data-key="ev-${esc(e.key)}"><span class="bar"></span><div><b>${esc(e.title)}</b><span>${esc(e.where || e.calendar)}</span></div><div class="when ${whenText(e, now, use24) === 'Now' ? 'now' : ''}">${esc(whenText(e, now, use24))}</div></div>`;
  return `<section class="card a-agenda${open ? '' : ' folded'}" style="flex:${open ? '1' : 'none'};display:flex;flex-direction:column" data-key="agenda"${cardHold(ctx, 'agenda')}>
    ${foldHead(p, 'agendaOpen', 'Up next', {count: evs.length, counted: n => `${n} event${n === 1 ? '' : 's'}`})}
    ${open ? `<div class="agenda">${evs.length ? evs.map(line).join('') : '<div class="empty">Nothing on the calendar this week.</div>'}</div>` : ''}
  </section>`;
}

/** The family, each with their photo and whether they're home. Collapsed, the title row still says how many are. */
function peopleCard(ctx) {
  const {p, m} = ctx, open = p.peopleOpen !== false, n = m.people.length;
  return `<section class="card a-people${open ? '' : ' folded'}" data-key="people"${cardHold(ctx, 'people')}>${foldHead(p, 'peopleOpen', 'Family', {sub: `${m.people.filter(x => x.home).length} of ${n} home`, keep: true})}${open ? `<div class="people" style="--n:${n}">${m.people.map(x => avatar(x, ctx.hassUrl, 'person')).join('')}</div>` : ''}</section>`;
}

/**
 * A person's photo (or initial) in a ring: green at Home, blue Away, red with a grayed photo when their phone is
 * confirmed offline, gray when its status is unknown (the corner dot then still shows Home or Away).
 * `act` makes it a button that opens their panel.
 */
function avatar(x, hassUrl, act = null, cls = '') {
  const place = x.state === 'home' ? 'home' : x.where ? 'away' : 'none';
  const photo = `<span class="ph"${x.picture ? ` style="background-image:url('${esc(hassUrl(x.picture))}'),linear-gradient(140deg,var(--c),#333)"` : ''}>${x.picture ? '' : esc(x.name[0] || '?')}</span><i class="dot-${place}"></i>`;
  const attrs = `class="av ring-${x.ring}${cls ? ` ${cls}` : ''}" style="--c:${colorFor(x.id)}"`;
  const label = `${x.name}: ${x.label}`;
  return act ? `<button ${attrs} data-act="${act}" data-id="${esc(x.id)}" data-key="av-${esc(x.id)}" aria-label="${esc(label)}" title="${esc(label)}">${photo}</button>`
    : `<span ${attrs} role="img" aria-label="${esc(label)}">${photo}</span>`;
}

const PALETTE = ['#3fae7a', '#b07ad6', '#4a9eff', '#f2994a', '#e0679b', '#8a93a6', '#2bb6c4', '#d4b13f'];
function colorFor(id) { let h = 0; for (const ch of String(id)) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return PALETTE[h % PALETTE.length]; }

/** Is Around the house on this display's Home? Its lines come from Security, Rooms and Media; with all three off there's nothing to show. (Its settings keep the name it had before the two cards became one: Status.) */
const showsStatus = p => p.statusCard !== false && ['security', 'rooms', 'media'].some(k => hasService(p, k));
/** Is this card on Home here? Any of them can be hidden, except where the layout is fixed. */
const showsCard = (p, id) => (id === 'status' ? showsStatus(p) : !isHidden(p, HOME_CARDS, `card.${id}`));
/** With no Home room, the room card has only this display's players left to show when Around the house is a card of its own. */
const houseOnHome = ({m, p, layout}) => !m.rooms[p.room] && !!homeKind(layout?.name) && showsStatus(p);
/** Does this card have anything to show? Weather & climate needs either one, or a phone's next alarm. Up next needs the Calendar page and a calendar, People needs people. */
const hasCard = ({m, p, layout}, id) => (id === 'agenda' ? hasService(p, 'calendar') && m.calendars.length > 0 : id === 'people' ? m.people.length > 0 : id === 'glance' ? m.weather.length > 0 || !!insideFor(m, p) || layout?.name === 'phone' : id === 'room' && houseOnHome({m, p, layout}) ? m.players.length > 0 : true);
/** Home with every card hidden. */
const emptyHome = () => `<div class="view" data-key="home-empty"><div class="empty">Every card is hidden from Home. ${settingsLink('home', 'Home Page')}</div></div>`;

/**
 * Around the house: what needs attention (or that all is secure), the lights that are on and what's playing. Each line opens its page.
 * Collapsed, only its title, how many things need attention and the chevron show. `max` limits the list where there's little room.
 */
function statusCard(ctx, max = Infinity) {
  const {m, p} = ctx, open = p.statusOpen !== false, secure = hasService(p, 'security'), issues = secure ? ctx.issues : [];
  const E = Object.values(m.entities), home = m.people.filter(x => x.home).length;
  const locks = E.filter(e => e.kind === 'lock').length, garages = E.filter(e => e.kind === 'cover' && e.deviceClass === 'garage').length;
  const summary = [locks ? 'Doors locked' : '', garages ? `garage${garages > 1 ? 's' : ''} closed` : ''].filter(Boolean).join(' \u00b7 ') || 'Nothing needs attention';
  const body = () => (issues.length ? `<div class="status">${issues.slice(0, max).map(alertRow).join('')}</div>${issues.length > max ? `<button class="chip ph-all" data-act="nav" data-v="security">${issues.length - max} more on Security${icon('chev')}</button>` : ''}`
    : secure ? `<div class="ph-rows">${houseRow('security', 'shield', 'All secure', summary, 'ph-ok')}</div>` : '') + houseRows(ctx);
  return `<section class="card a-status ph-attn${open ? '' : ' folded'}" data-key="status"${cardHold(ctx, 'status')}>${foldHead(p, 'statusOpen', 'Around the house', {sub: m.people.length ? `${home} home` : '', count: issues.length})}${open ? body() : ''}</section>`;
}

/** Shortcuts. With none, one wide Add button; after that, more are added from the menu that holding the card (or a shortcut) opens, or from Add in the title row while they're being arranged (there, because the end of a long list is out of sight). */
function shortcutsCard(ctx) {
  const {m, p} = ctx, edit = ctx.arrange === 'shortcuts';
  const items = p.shortcuts.map(id => m.entities[id]).filter(Boolean);
  const folds = items.length && !edit && homeKind(ctx.layout?.name), open = !folds || p.shortcutsOpen !== false;   // a fixed layout has nothing to give the space to
  const add = `<button class="sc add first" data-act="add-sc" data-key="sc-add" aria-label="Add shortcuts"><span>Add</span>${icon('plus')}</button>`;
  return `<section class="card sc-card a-sc${edit ? ' editing' : ''}${open ? '' : ' folded'}${items.length ? '' : ' none'}" style="flex:${open && items.length ? '1' : 'none'}" data-key="sc"${cardHold(ctx, 'sc')}>
    ${folds ? foldHead(p, 'shortcutsOpen', 'Shortcuts', {count: items.length, counted: n => `${n} shortcut${n === 1 ? '' : 's'}`}) : `<div class="card-h"><h3>Shortcuts</h3>${edit && items.length ? `<span class="end"><button class="chip sc-more" data-act="add-sc" aria-label="Add more shortcuts">Add${icon('plus')}</button></span>` : ''}</div>`}
    ${open ? `<div class="shortcuts" ${sectionAttr('shortcuts')}>${items.length ? items.map(e => shortcutButton(e, ctx)).join('') : add}</div>` : ''}
  </section>`;
}

function renderHome(ctx) {
  const {m, p} = ctx;
  const issues = hasService(p, 'security') ? ctx.issues : [];
  // The Home room's players stay on Home even with the Media page off: that page is what reaches other rooms' players.
  const kind = homeKind(ctx.layout?.name);
  if (kind && ctx.arrange === 'home-cards') return arrangeHome(ctx, kind);
  const shows = id => hasCard(ctx, id) && (kind ? showsCard(p, id) : id !== 'status' || showsStatus(p));
  if (kind && !homeCards(kind).some(shows)) return emptyHome();
  const cards = {clock: () => hero(ctx, issues), glance: () => glanceCard(ctx), agenda: () => agenda(ctx), people: () => peopleCard(ctx), room: () => (m.rooms[p.room] ? roomSection(ctx) : houseSection(ctx)), status: () => statusCard(ctx), sc: () => shortcutsCard(ctx)};
  const draw = ids => ids.filter(shows).map(id => cards[id]()).join('');
  if (kind === 'portrait') return `<div class="home view" data-key="home" style='grid-template-areas:${homeAreas(homeArrangement(p, kind).filter(shows))}'><div class="col">${draw(homeArrangement(p, kind))}</div></div>`;
  // Short landscape screens place the same cards by grid area, so the order here doesn't matter to them.
  const cols = homeArrangement(p, 'wide').map(c => c.filter(shows)), own = kind === 'wide' && (homeMoved(p, 'wide') || cols.some(c => !c.length));
  return `<div class="home view${own ? ' own' : ''}" data-key="home"${own ? ` style="grid-template-columns:${homeColumns(cols)}"` : ''}>
    ${cols.filter(c => !own || c.length).map(c => `<div class="col">${draw(c)}</div>`).join('\n    ')}
  </div>`;
}

/** What a Home card is called in its menu and while arranging; the room card goes by its room. */
function homeCardName({m, p, layout}, id) { return id === 'room' ? m.rooms[p.room]?.name || (houseOnHome({m, p, layout}) ? 'Speakers & TVs' : 'Around the house') : HOME_CARD_INFO[id][0]; }

/**
 * Arranging Home: every card as a small block of the same size, in the display's columns (or one list), so they swap cleanly
 * whatever they hold. index.js reads the order back from here when one is dropped.
 */
function arrangeHome(ctx, kind) {
  const {p} = ctx, saved = homeArrangement(p, kind), cols = kind === 'wide' ? saved : [saved];
  const block = id => `<div class="hcard wiggle" data-move="card.${id}" data-key="hc-${id}"><span class="rm" data-act="hide-item" data-sec="${HOME_CARDS}" data-id="card.${id}" role="button" aria-label="Hide ${esc(homeCardName(ctx, id))}">${icon('minus')}</span><span class="ic">${icon(HOME_CARD_INFO[id][1])}</span><b>${esc(homeCardName(ctx, id))}</b><span class="gp">${icon('grip')}</span></div>`;
  return `<div class="view homearr" data-key="home-arr"><div class="page-h"><h1>Arrange Home</h1><span class="sub">${kind === 'wide' ? 'Drag a card to any column' : 'Drag the cards into order'}</span>${homeMoved(p, kind) ? `<span class="end"><button class="chip" data-act="home-reset">${icon('refresh')}Standard layout</button></span>` : ''}</div>
    <div class="hcols" data-cards data-n="${cols.length}">${cols.map((c, i) => `<div class="hcol" data-section="home-cards" data-key="hcol-${i}">${c.filter(id => hasCard(ctx, id) && showsCard(p, id)).map(block).join('')}</div>`).join('')}</div></div>`;
}

/** The menu for a Home card that was held. */
function homeCardSheet(ctx, id) {
  const {p} = ctx, fixed = !homeKind(ctx.layout?.name), n = p.shortcuts.filter(x => ctx.m.entities[x]).length, foldable = {status: 'statusOpen', agenda: 'agendaOpen', sc: n ? 'shortcutsOpen' : null, people: 'peopleOpen', room: ctx.m.rooms[p.room] || houseOnHome(ctx) ? null : 'houseOpen'}[id];
  const row = (attrs, ic, label, sub) => `<button class="gn" ${attrs}><span class="st" style="background:var(--track)">${icon(ic)}</span>${label}<span>${sub}</span></button>`;
  return `<div class="sheet-h"><span class="iconbtn" style="background:rgba(var(--glow),.2);color:var(--accent)">${icon(HOME_CARD_INFO[id][1])}</span><div><h2>${esc(homeCardName(ctx, id))}</h2><span>Card on Home</span></div><span class="end"><button class="iconbtn" data-act="close-sheet" aria-label="Close">${icon('x')}</button></span></div>
    <div class="actions-list">
      ${id === 'sc' ? row('data-act="add-sc"', 'plus', n ? 'Add more shortcuts' : 'Add shortcuts', 'Scripts, scenes, lights & more') : ''}
      ${id === 'sc' && n ? row('data-act="move" data-sec="shortcuts"', 'grid', 'Rearrange shortcuts', 'Or remove them') : ''}
      ${id === 'room' ? row('data-act="home-room-open"', 'home', 'Change Home room', esc(ctx.m.rooms[p.room]?.name || 'None now')) : ''}
      ${fixed ? '' : row('data-act="home-arrange"', 'grip', id === 'sc' ? 'Move this card' : 'Move', 'Arrange Home\u2019s cards')}
      ${foldable && !fixed ? row(`data-act="set" data-k="${foldable}" data-v="${p[foldable] === false}"`, p[foldable] === false ? 'down' : 'up', p[foldable] === false ? 'Expand' : 'Collapse', 'On this display') : ''}
      ${fixed ? '' : row(`data-act="hide-item" data-sec="${HOME_CARDS}" data-id="card.${id}"`, 'eyeoff', id === 'sc' ? 'Hide this card' : 'Hide', 'Show it again in Settings \u2192 Home Page')}
      ${row('data-act="set-open" data-v="home"', 'settings', 'Home Page settings', '')}
    </div>`;
}

/** In the room card's place on a display with no Home room: this display's players, under the house in a few lines where that isn't a card of its own. */
function houseSection(ctx) {
  if (houseOnHome(ctx)) return `<section class="card roomcard a-room" data-key="house"${cardHold(ctx, 'room')}><div class="room-h"><div><div class="eyebrow">This display</div><h2>Speakers &amp; TVs</h2></div></div>${homeMedia(ctx, false)}</section>`;
  // Collapsed, the lines for lights and music go; the players below are this display's own and stay.
  const open = ctx.p.houseOpen !== false;
  return `<section class="card roomcard a-room${open ? '' : ' folded'}" data-key="house"${cardHold(ctx, 'room')}>
        <div class="room-h st-h"><div><div class="eyebrow">Whole house</div><h2>Around the house</h2></div>${foldCount(ctx.p, 'houseOpen', hasService(ctx.p, 'security') ? ctx.issues.length : 0)}${foldButton(ctx.p, 'houseOpen', 'Around the house')}</div>
        ${!open ? '' : houseRows(ctx) || `<div class="empty">Rooms and Media are off on this display. ${settingsLink('show', 'Pages &amp; Rooms')}</div>`}
        <div class="rscenes"></div>
        ${homeMedia(ctx)}
      </section>`;
}

/** The Home room's card: its devices (every one shows; past six the tiles go compact and scroll), scenes and players. */
function roomSection(ctx) {
  const {m, p} = ctx, R = m.rooms[p.room];
  const shown = roomDeviceIds(ctx, p.room), arranging = ctx.arrange === `room:${p.room}`;
  const tiles = roomTiles(ctx, p.room, shown), many = tiles.length > 6;
  const lightsOn = shown.filter(id => m.entities[id]?.kind === 'light' && m.entities[id].on && !m.entities[id].members).length;
  const fansOn = shown.filter(id => m.entities[id]?.kind === 'fan' && m.entities[id].on).length;
  return `<section class="card roomcard a-room" data-key="room"${cardHold(ctx, 'room')}>
        <div class="room-h">
          <div><div class="eyebrow">This room</div><h2>${esc(R.name)}</h2>
            <div class="meta">${R.temperature != null ? `<span>${icon('thermo')}<span class="num">${Math.round(R.temperature)}\u00b0</span></span>` : ''}${R.humidity != null ? `<span>${icon('droplet')}<span class="num">${Math.round(R.humidity)}%</span></span>` : ''}${shown.some(id => m.entities[id].kind === 'light') ? `<span>${icon('bulb')}${lightsOn} on</span>` : ''}${shown.some(id => m.entities[id].kind === 'fan') ? `<span>${icon('fan')}${fansOn} on</span>` : ''}</div></div>
          <div class="end">${lightsOn + fansOn ? `<button class="chip" data-act="room-off">${icon('power')}All off</button>` : ''}${shown.length > 6 ? `<button class="iconbtn sm" data-act="room-sheet" title="All devices" aria-label="All devices">${icon('grid')}</button>` : ''}</div>
        </div>
        ${tiles.length ? `<div class="tiles ${many ? 'many' : ''} ${arranging ? 'arranging' : ''}" ${sectionAttr(`room:${p.room}`)} style="grid-template-columns:repeat(${tiles.length > 4 ? 3 : 2},1fr)">${tiles.join('')}</div>`
          : `<div class="empty">${R.lights.length + R.fans.length ? `Everything in this room is hidden on this display. ${settingsLink('hidden', 'Hidden Items')}` : 'No lights or fans in this room yet. Assign devices to this area in Home Assistant.'}</div>`}
        ${sceneChips(ctx, p.room)}
        ${homeMedia(ctx)}
      </section>`;
}

/**
 * This display's speakers and TVs (section "home-media": hold for Change media player, Move, Remove). Each has
 * transport, volume and Browse. "+ Add" adds another; a display with none gets a full-width Add row.
 */
function homeMedia(ctx, heading = true) {
  const {m} = ctx, {ids} = homePlayers(ctx), sec = 'home-media', arranging = ctx.arrange === sec;
  const multi = ids.length > 1;
  const rows = ids.map(id => {
    const b = itemBits(ctx, sec, id);
    return playerRow(m.entities[id], ctx, {hold: b.attrs, cls: b.cls, badge: b.badge, multi, roomId: ctx.p.room});
  }).join('');
  return `${arranging || !heading ? '' : homeMediaHeading(ids.length)}<div class="home-media ${arranging ? 'arranging' : ''} ${ids.length ? '' : 'none'}" ${sectionAttr(sec)}>${rows}${arranging ? '' : addPlayerButton(ids.length)}</div>`;
}

// \u2500\u2500 src/core/device.js
// The device profile: which operating system a display runs, what kind of device it is and, for tablets, its model or
// size class (for computers, the class of its screen's resolution). Chosen in first-run setup, editable in Settings, and saved as three separate fields of the display's
// profile (`os`, `deviceType`, `deviceSize`). Pure functions: no DOM.
//
// Targeting a device later: use isDevice(profile, {os: 'ios', deviceType: 'tablet', deviceSize: 'ipad-mini'}) in code,
// or the card root's data-os / data-device / data-size attributes in styles.
//
// Where the size ranges come from: docs/DEVICE-SIZES.md.

const OS_NAMES = {ios: 'iOS / iPadOS', android: 'Android', computer: 'Computer'};
const TYPE_NAMES = {phone: 'Phone', tablet: 'Tablet', desktop: 'Desktop or laptop'};

/** Tablet sizes: `inches` is the representative diagonal and `ratio` the screen's shape (both only draw the icon). */
const APPLE_SIZES = [
  {id: 'ipad-mini', label: 'iPad mini', range: 'About 8\u2033', note: 'Every iPad mini', inches: 8.3, ratio: 1.5},
  {id: 'ipad', label: 'iPad', range: 'About 10\u201311\u2033', note: 'iPad, 11\u2033 iPad Air', inches: 10.9, ratio: 1.44},
  {id: 'ipad-pro-11', label: 'iPad Pro 11\u2033', range: 'About 11\u2033', note: 'Also the 10.5\u2033 iPad Pro', inches: 11, ratio: 1.45},
  {id: 'ipad-pro-13', label: 'iPad Pro 13\u2033', range: 'About 13\u2033', note: '12.9\u2033 and 13\u2033 iPad Pro, 13\u2033 iPad Air', inches: 13, ratio: 1.33},
];
const CLASS_SIZES = [
  {id: 'mini', label: 'Mini', range: 'Under 7\u2033', note: 'Echo Show 5', inches: 5.5, ratio: 2},
  {id: 'small', label: 'Small', range: '7\u20139\u2033', note: 'Fire 7, Fire HD 8, Galaxy Tab A9, Echo Show 8', inches: 8, ratio: 1.6},
  {id: 'medium', label: 'Medium', range: '10\u201311\u2033', note: 'Fire HD 10, Fire Max 11, Galaxy Tab A9+, Pixel Tablet', inches: 10.1, ratio: 1.6},
  {id: 'large', label: 'Large', range: '12\u2033 and up', note: 'Galaxy Tab S10+ and Ultra, Echo Show 15', inches: 13.5, ratio: 1.6},
];
/** Computer screens by native resolution: `px` is the fewest pixels in the class, so ultrawide and upright monitors land sensibly too. */
const PC_SIZES = [
  {id: 'pc-small', label: 'Small', range: 'Below 1080p', note: '1366\u00a0\u00d7\u00a0768, 1440\u00a0\u00d7\u00a0900, 1600\u00a0\u00d7\u00a0900', tag: 'HD', inches: 9, px: 0, laptop: true},
  {id: 'pc-medium', label: 'Medium', range: 'About 1080p', note: '1920\u00a0\u00d7\u00a01080, 1920\u00a0\u00d7\u00a01200', tag: '1080p', inches: 9.6, px: 1.9e6},
  {id: 'pc-large', label: 'Large', range: 'About 1440p (2K)', note: '2560\u00a0\u00d7\u00a01440, 2560\u00a0\u00d7\u00a01600, 3440\u00a0\u00d7\u00a01440, most MacBooks', tag: '1440p', inches: 11.8, px: 3e6},
  {id: 'pc-4k', label: 'Extra large', range: '4K and up', note: '3840\u00a0\u00d7\u00a02160, 5K, iMac', tag: '4K', inches: 14, px: 8e6},
];

const typesFor = os => DEVICE_TYPES[os] || [];
const sizesFor = os => ({ios: APPLE_SIZES, android: CLASS_SIZES, computer: PC_SIZES}[os] || []);
const sizeInfo = (os, id) => sizesFor(os).find(s => s.id === id) || null;

/** Is the size asked for this type? Phones don't need one. */
const isSized = type => type === 'tablet' || type === 'desktop';

/** Every question answered? Displays set up before 1.5 have no answers yet. */
function hasDevice({os, deviceType, deviceSize}) {
  return !!os && !!deviceType && (!isSized(deviceType) || !!deviceSize);
}

/** Does this display match every field given? isDevice(p, {os: 'android', deviceSize: 'mini'}) */
function isDevice(profile, want) {
  return Object.entries(want).every(([k, v]) => profile[k] === v);
}

/** The system this browser reports, only used as a hint in setup and in About. iPads report a Mac with a touchscreen. */
function detectOs(ua = '', touchPoints = 0) {
  if (/iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && touchPoints > 1)) return 'ios';
  if (/Android/.test(ua)) return 'android';
  return /Windows|Macintosh|Linux|CrOS/.test(ua) ? 'computer' : null;
}

// Model names and codes (Android's Build.MODEL, or the codename a converted display reports) \u2192 size class. Amazon's own table
// for Fire and Alexa tablets; docs/DEVICE-SIZES.md has the sources. An unlisted model gets no suggestion.
const MODEL_SIZES = [
  [/\bEcho Show 5\b|\b(checkers|cronos)\b/i, 'mini'], [/\bEcho Show 8\b|\b(crown|athena)\b/i, 'small'],
  [/\bEcho Show 1[01]\b/i, 'medium'], [/\bEcho Show (15|21)\b/i, 'large'],
  [/\bKFARWI\b/, 'mini'],
  [/\b(KF(RAP|RAS|RA|ON|KA|DO|GI|ME|AS|SO|JW|QU|MU|AU|FO|SA|AP|TH)W[AI]|KFJW[AI]|KFTT|KFOT|ATROU?WI)\b/, 'small'],
  [/\b(KF(TU|SN|TR|TRP|MA|SU|TB)WI|ATTQUWI)\b/, 'medium'], [/\bATSPU?WI\b/, 'large'],
  [/\bSM-X11[05]/, 'small'], [/\bSM-X21[06]/, 'medium'], [/\bPixel Tablet\b/, 'medium'],
];
// iPads don't name their model, but each size has its own screen in points (short \u00d7 long side). 768 \u00d7 1024 is left out: it's
// both the older iPad minis and the 9.7\u2033 iPads.
const IPAD_SCREENS = {'744x1133': 'ipad-mini', '756x1158': 'ipad-mini', '810x1080': 'ipad', '820x1180': 'ipad', '834x1112': 'ipad-pro-11', '834x1194': 'ipad-pro-11',
  '834x1210': 'ipad-pro-11', '1024x1366': 'ipad-pro-13', '1032x1376': 'ipad-pro-13'};

// Resolutions screens are commonly sold with (docs/DEVICE-SIZES.md), to tell a zoomed page from a sharper screen.
const PC_SCREENS = [[1280, 720], [1280, 800], [1280, 1024], [1366, 768], [1440, 900], [1600, 900], [1680, 1050], [1920, 1080], [1920, 1200], [2560, 1080], [2256, 1504],
  [2560, 1440], [2560, 1600], [2880, 1800], [3000, 2000], [3440, 1440], [3200, 1800], [3200, 2000], [3840, 1080], [3840, 1600], [3840, 2160], [3840, 2400],
  [4480, 2520], [5120, 1440], [5120, 2160], [5120, 2880]];
const ZOOMS = [1, 1.1, 0.9, 1.25, 0.8, 0.75, 1.5, 0.67, 1.75, 2, 0.5];

/**
 * A computer screen's own resolution [long, short]: CSS pixels \u00d7 pixel ratio, which undoes the system's display scaling. Chromium
 * also counts the page's zoom in the ratio, so a result that isn't a real resolution is tried again without each zoom step.
 */
function screenPixels(width, height, ratio = 1) {
  const long = Math.round(Math.max(width, height) * ratio), short = Math.round(Math.min(width, height) * ratio);
  const near = (a, b) => Math.abs(a - b) <= b * 0.006;
  for (const z of ZOOMS) { const hit = PC_SCREENS.find(([a, b]) => near(long / z, a) && near(short / z, b)); if (hit) return [...hit]; }
  return [long, short];
}

/**
 * What this device looks like, for the "Detected" tags in setup: {os, deviceType, deviceSize}, each null when it can't be told.
 * Only ever a suggestion. A tablet's size comes from a recognized model, never from the pixel count: a browser's pixels don't give
 * inches (a 10.1\u2033 display can report the same viewport as an 8\u2033 one), and a wrong tag would be worse than none.
 * A computer is sized by resolution, which the browser does report.
 * @param {object} d  ua, touchPoints, width/height (screen, CSS px), ratio,
 *   landscape (the screen is wider than tall when unrotated), kiosk (running in Kiosk Satellite), model (any names the device gives)
 */
function detectDevice({ua = '', touchPoints = 0, width = 0, height = 0, ratio = 1, landscape = false, kiosk = false, model = ''} = {}) {
  const os = detectOs(ua, touchPoints), short = Math.min(width, height), long = Math.max(width, height);
  if (os === 'ios') {
    if (/iPhone|iPod/.test(ua)) return {os, deviceType: 'phone', deviceSize: null};
    return {os, deviceType: 'tablet', deviceSize: IPAD_SCREENS[`${Math.round(short)}x${Math.round(long)}`] || null};
  }
  if (os === 'android') {
    const names = `${ua} ${model}`;
    let size = MODEL_SIZES.find(([re]) => re.test(names))?.[1] || null;
    // Google's smart display board: the 10.1\u2033 Lenovo has 1920 \u00d7 1200 pixels, the 8\u2033 one 1280 \u00d7 800.
    if (!size && /msm8x53_som/.test(names)) size = long * ratio > 1600 ? 'medium' : 'small';
    // Android browsers say "Mobile" on small screens, which includes small smart displays: those are landscape by nature or run a kiosk app.
    const phone = !size && !kiosk && !landscape && /\bMobile\b/.test(ua);
    return {os, deviceType: phone ? 'phone' : 'tablet', deviceSize: size};
  }
  if (os !== 'computer') return {os, deviceType: null, deviceSize: null};
  const [a, b] = screenPixels(width, height, ratio);
  return {os, deviceType: 'desktop', deviceSize: a * b ? PC_SIZES.filter(z => a * b >= z.px).pop().id : null};
}

// The most each computer size enlarges text and controls.
const MAX_SCALE = {'pc-large': 1.25, 'pc-4k': 1.75};

/**
 * How much to enlarge everything on a high-resolution computer screen (1 = not at all), in steps of 5%. The chosen size sets the
 * limit. The screen's own size in CSS pixels decides how much of it applies, so a display the system already enlarges (4K at
 * 150%, a MacBook) gets less or nothing, and resizing the window doesn't change the text. A small window is never enlarged
 * into a tighter layout than it would have had.
 * @param {object} profile  @param {{width: number, height: number}} area the card's  @param {{width: number, height: number}} scr the screen's
 */
function uiScale({deviceType, deviceSize} = {}, area, scr) {
  const max = deviceType === 'desktop' && MAX_SCALE[deviceSize];
  if (!max || !area || !(scr?.width > 0 && scr?.height > 0)) return 1;
  const long = o => Math.max(o.width, o.height), short = o => Math.min(o.width, o.height);
  const s = Math.min(max, long(scr) / 2048, short(scr) / 1152, long(area) / 1100, short(area) / 700);
  return Math.max(1, Math.floor(s * 20 + 1e-6) / 20);
}

/**
 * The default spacing for a device: 'tight' on physically small tablets and low-resolution computers (thinner margins, so the
 * controls get the room), 'roomy' on the largest ones, otherwise 'standard'. The real screen has the last word: roomy needs the space, and only the
 * layouts with room to spare vary at all. Worked out on every render and never saved, so changing the profile changes
 * nothing else the display has saved.
 */
function densityFor({deviceType, deviceSize}, {name, width, height}) {
  if (!isSized(deviceType) || !['wide', 'compact', 'portrait'].includes(name)) return 'standard';
  if (['mini', 'small', 'ipad-mini', 'pc-small'].includes(deviceSize)) return 'tight';
  if (['large', 'ipad-pro-13', 'pc-large', 'pc-4k'].includes(deviceSize) && name !== 'compact' && Math.min(width, height) >= 860 && Math.max(width, height) >= 1200) return 'roomy';
  return 'standard';
}

// \u2500\u2500 the setup questions \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500
// State: {edit, upgrade, quick, step, os, deviceType, deviceSize, room, preset, draft}. `room` is undefined until answered and '' for None.
// A new display ends with Quick Setup: a preset, then a review of `draft`, the profile it suggests (quick.js). `quick` is Quick Setup
// alone, from Settings: 'preset' (choose one, then review) or 'adjust' (review the display's devices as they are).
// `edit` changes the device from Settings (the Home room has its own setting there); `upgrade` is a display that already
// has settings of its own.

/** Has anything on this display been set up or customized? Only its own id, name and dates don't count. */
function isConfigured(profile) {
  const bare = p => JSON.stringify({...normalizeProfile(p), id: '', name: '', updatedAt: 0});
  return bare(profile) !== bare(defaultProfile('x'));
}

/** Starts setup, with what's already known filled in. `rooms` is the model's rooms; `phone` says the phone layout is showing. */
function startSetup(profile, {rooms = {}, edit = false, phone = false} = {}) {
  const upgrade = !edit && isConfigured(profile);
  // A phone without a Home room already chose None; on any other display it's an open question.
  const room = profile.room && rooms[profile.room] ? profile.room : upgrade && phone && !profile.room ? '' : undefined;
  return {edit, upgrade, step: 'os', os: profile.os, deviceType: profile.deviceType, deviceSize: profile.deviceSize, room, preset: null, draft: null};
}
/** Quick Setup from Settings. Adjusting starts from the display's own settings; nothing is suggested over them. */
function startQuick(profile, quick = 'preset') {
  return {edit: true, upgrade: false, quick, step: quick === 'adjust' ? 'review' : 'preset', preset: profile.preset, draft: null};
}

function setupSteps(s) {
  if (s.quick) return s.quick === 'adjust' ? ['review'] : ['preset', 'review'];
  return ['os', ...(typesFor(s.os).length === 1 ? [] : ['deviceType']), ...(isSized(s.deviceType) ? ['deviceSize'] : []), ...(s.edit ? [] : ['room']), ...(s.edit || s.upgrade ? [] : ['preset', 'review'])];
}
const setupAnswered = (s, step) => (step === 'room' ? s.room !== undefined : step === 'review' ? !!s.draft : !!s[step]);
const setupDone = s => setupSteps(s).every(step => setupAnswered(s, step));
const setupIsLast = s => setupSteps(s).indexOf(s.step) === setupSteps(s).length - 1;

/** Moves one question forward or back; forward only once the current one is answered. */
function setupMove(s, by) {
  const steps = setupSteps(s), i = steps.indexOf(s.step);
  if (by > 0 && !setupAnswered(s, s.step)) return s;
  return {...s, step: steps[Math.min(steps.length - 1, Math.max(0, i + by))]};
}

/** Answers the current question and moves on. Later answers that no longer fit are cleared, so they're asked again. */
function setupPick(s, value) {
  if (s.step === 'review') return s;
  const next = {...s, [s.step]: value};
  if (['room', 'preset', 'deviceType', 'os'].includes(s.step) && value !== s[s.step]) next.draft = null;   // the suggestions depend on these
  if (s.quick) return setupMove(next, 1);
  const types = typesFor(next.os);
  if (!types.includes(next.deviceType)) next.deviceType = types.length === 1 ? types[0] : null;   // only one kind: not asked
  if (!isSized(next.deviceType) || !sizeInfo(next.os, next.deviceSize)) next.deviceSize = null;
  return setupMove(next, 1);
}

/** What finishing saves: only the answers. Everything else in the display's profile is left alone. */
function setupPatch(s) {
  return {os: s.os, deviceType: s.deviceType, deviceSize: s.deviceSize, ...(s.edit ? {} : {room: s.room || null})};
}

// \u2500\u2500 src/core/quick.js
// Quick Setup: presets, and the review where each page, room and device can be switched on or off before anything is saved.
// The draft under review is a whole profile, changed only through the visibility settings the dashboard already has (pages,
// rooms, hidden items, calendars, shortcuts). These choose what a display shows; they aren't permissions.




const MAX_SHORTCUTS = 24, MAX_SUGGESTED = 8;
/** What Quick Setup saves. Everything else in the display's profile is left alone. */
const QUICK_FIELDS = ['preset', 'services', 'rooms', 'roomsOff', 'hidden', 'calendarsOff', 'shortcuts'];
const quickPatch = draft => Object.fromEntries(QUICK_FIELDS.map(k => [k, draft[k]]));

/** Security's lists, each in its natural order: garage doors then locks, outside doors and windows, inside doors, smoke/CO/leak sensors. */
function securityLists(m) {
  const all = Object.values(m.entities), ops = m.openings.map(id => m.entities[id]).filter(Boolean);
  const locks = all.filter(e => e.kind === 'lock').sort((a, b) => a.fullName.localeCompare(b.fullName));
  const garages = all.filter(e => e.kind === 'cover' && e.access);
  return {locks: [...garages, ...locks].map(e => e.id), outside: ops.filter(o => o.where !== 'inside').map(o => o.id),
    inside: ops.filter(o => o.where === 'inside').map(o => o.id), safety: m.safety.filter(id => m.entities[id])};
}

/** [floor id, floor name, room ids] for every floor with rooms, then the rooms on no floor ("other"). */
function floorRooms(m) {
  return [...m.floors.map(f => [f.id, f.name, f.rooms]), ['other', 'Other', m.unassignedRooms]].filter(([, , rs]) => rs.length);
}
const floorOf = (m, roomId) => (floorRooms(m).find(([, , rs]) => rs.includes(roomId)) || ['other'])[0];

/** Is this room on here: one of the display's rooms, and not hidden from its Rooms page by hand? */
function roomOn(p, m, roomId) { return canReachRoom(p, roomId) && !isHidden(p, `rooms:${floorOf(m, roomId)}`, `area.${roomId}`); }

/**
 * Scripts, scenes and toggles that belong to a room: placed in its area, or named after it. A personal room ("Sam's Room")
 * also matches the person's name ("Sam Sleep Mode").
 */
function roomShortcuts(m, roomId) {
  const R = m.rooms[roomId];
  if (!R) return [];
  const plain = t => ` ${String(t).toLowerCase().replace(/['\u2019]/g, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim()} `;
  const owner = /^(.+)['\u2019]s\s/i.exec(R.name)?.[1], keys = [plain(R.name), ...(owner ? [plain(owner), plain(`${owner}s`)] : [])];
  return m.shortcuts.filter(id => { const e = m.entities[id]; return e?.available && (e.room === roomId || keys.some(k => plain(e.fullName).includes(k))); });
}

/** Does this room have a speaker or TV? One that's offline right now counts: it may only be unplugged. */
function roomHasPlayers(m, roomId) { return !!roomId && [...m.players, ...m.offlinePlayers].some(id => m.entities[id]?.room === roomId); }

/**
 * What a preset suggests for this display. It sets the pages and rooms. Names, order, items hidden by hand, calendars and
 * shortcuts stay as they are, except that a display with no shortcuts is offered its room's (Bedroom and Kids' Room).
 */
function proposePreset(p, key, m) {
  let next = applyPreset(p, key);
  if (PRESETS[key]?.mediaIfAny && !roomHasPlayers(m, p.room)) next = setPage(next, 'media', false);
  if (!PRESETS[key]?.roomShortcuts || next.shortcuts.length) return next;
  // Scenes are left for the person to add: the Home room's card already shows them.
  return {...next, shortcuts: roomShortcuts(m, p.room).filter(id => m.entities[id].domain !== 'scene').slice(0, MAX_SUGGESTED)};
}

/**
 * Setup's state with a draft to review: the chosen preset's suggestions, or the display as it is (Adjust). One already being
 * reviewed is kept. `open` is the groups showing their items; `offered` the shortcuts it began with, so one switched off stays listed.
 */
function withDraft(s, profile, m) {
  if (!s || s.step !== 'review' || s.draft) return s;
  const draft = s.quick === 'adjust' ? profile : proposePreset(s.quick ? profile : {...profile, ...setupPatch(s)}, s.preset, m);
  return {...s, draft, open: quickGroups(draft, m).slice(0, 1).map(g => g.key), offered: [...draft.shortcuts]};
}

/**
 * The devices to review, in groups: [{key, title, items: [{sec, id, on}]}]. Only those the draft's pages and rooms can show.
 * `sec` is the section an item is hidden in (arrange.js), or 'calendars' / 'shortcuts', which have their own lists.
 */
function quickGroups(p, m) {
  const out = [], E = id => m.entities[id];
  const add = (key, title, lists) => {
    const items = lists.flatMap(([sec, ids]) => ids.filter(Boolean).map(id => ({sec, id, on: itemOn(p, sec, id, m)})));
    if (items.length) out.push({key, title, items});
  };
  const wall = p.deviceType !== 'phone' && p.layout !== 'phone';   // a phone's Home shows no room's devices
  const rooms = floorRooms(m).flatMap(([, , rs]) => rs).filter(id => hasService(p, 'rooms') && roomOn(p, m, id) && id !== p.room);
  if (m.rooms[p.room] && (wall || hasService(p, 'rooms'))) rooms.unshift(p.room);
  for (const id of rooms) add(`room:${id}`, m.rooms[id].name, [[`room:${id}`, [...m.rooms[id].lights, ...m.rooms[id].fans, ...(m.rooms[id].switches || []), ...(m.rooms[id].covers || []).filter(x => !E(x).access || Object.hasOwn(p.placed || {}, x))]], [`scenes:${id}`, m.rooms[id].scenes]]);
  if (hasService(p, 'climate')) add('thermostats', 'Thermostats', [['thermostats', m.climates]]);
  if (hasService(p, 'media')) add('players', 'Speakers & TVs', [['players', listedPlayers(p, m)]]);
  if (hasService(p, 'security')) {
    const s = securityLists(m);
    add('cameras', 'Cameras', [['cameras', m.cameras]]);
    add('locks', 'Locks & garage', [['locks', s.locks]]);
    add('doors-out', 'Outside doors & windows', [['doors-out', s.outside]]);
    add('doors-in', 'Inside doors', [['doors-in', s.inside]]);
    add('safety', 'Smoke, CO & leaks', [['safety', s.safety]]);
  }
  if (hasService(p, 'calendar')) add('calendars', 'Calendars', [['calendars', m.calendars.map(c => c.id)]]);
  if (hasService(p, 'tasks')) add('todos', 'To-do lists', [['todos', m.todos]]);
  return out;
}

/** The shortcuts to review: the ones chosen, then the rest of the Home room's. `offered`: see withDraft. */
function quickShortcuts(p, m, offered = []) {
  return [...new Set([...offered, ...p.shortcuts, ...roomShortcuts(m, p.room)])].filter(id => m.entities[id]).map(id => ({sec: 'shortcuts', id, on: p.shortcuts.includes(id)}));
}

function itemOn(p, sec, id, m) {
  return sec === 'players' ? playerOn(p, m, m.entities[id]) : sec === 'calendars' ? !p.calendarsOff.includes(id) : sec === 'shortcuts' ? p.shortcuts.includes(id) : !isHidden(p, sec, id);
}

/** The draft with one item switched on or off. */
function setItem(p, sec, id, on, m) {
  if (itemOn(p, sec, id, m) === on) return p;
  if (sec === 'players') return {...p, ...switchPlayer(p, m, id, on)};
  if (sec === 'calendars') return {...p, calendarsOff: on ? p.calendarsOff.filter(x => x !== id) : [...p.calendarsOff, id]};
  if (sec === 'shortcuts') return on && p.shortcuts.length >= MAX_SHORTCUTS ? p : {...p, shortcuts: on ? [...p.shortcuts, id] : p.shortcuts.filter(x => x !== id)};
  return {...p, ...hidePatch(p, sec, id, !on)};
}

function setPage(p, page, on) { return {...p, services: togglePage(p, page, on)}; }

/**
 * The draft with one room switched on or off. A display that shows every room remembers the ones switched off, so a room added to
 * Home Assistant later shows up by itself; one limited to some rooms remembers those. The Home room always stays one of them.
 */
function setRoom(p, m, roomId, on) {
  const without = list => list.filter(x => x !== roomId);
  let next = p;
  if (on && isHidden(p, `rooms:${floorOf(m, roomId)}`, `area.${roomId}`)) next = {...p, ...hidePatch(p, `rooms:${floorOf(m, roomId)}`, `area.${roomId}`, false)};
  if (roomId === p.room) return next;
  if (p.rooms === 'all') return {...next, roomsOff: on ? without(p.roomsOff) : [...without(p.roomsOff), roomId]};
  return {...next, rooms: on ? [...without(p.rooms), roomId] : without(p.rooms)};
}

/** One tap in the review: `kind` is 'page', 'room', 'item', or 'rooms' / 'group' for everything in a list at once. */
function quickTap(p, m, kind, {id, sec} = {}) {
  if (kind === 'page') return SERVICES.includes(id) ? setPage(p, id, !hasService(p, id)) : p;
  if (kind === 'room') return m.rooms[id] ? setRoom(p, m, id, !roomOn(p, m, id)) : p;
  if (kind === 'item') return setItem(p, sec, id, !itemOn(p, sec, id, m), m);
  if (kind === 'rooms') {
    const ids = Object.keys(m.rooms), on = !ids.every(r => roomOn(p, m, r));
    return ids.reduce((d, r) => setRoom(d, m, r, on), p);
  }
  const items = quickGroups(p, m).find(g => g.key === id)?.items || [], on = !items.every(i => i.on);
  return items.reduce((d, i) => setItem(d, i.sec, i.id, on, m), p);
}

/** The rooms the Rooms page shows, by floor, in this display's order: [floor id, name, room ids]. */
function shownRooms(p, m) {
  return floorRooms(m).map(([id, name, rs]) => [id, name, arranged(p, `rooms:${id}`, rs.filter(r => canReachRoom(p, r)).map(r => `area.${r}`)).map(a => a.slice(5))])
    .filter(([, , rs]) => rs.length);
}

// \u2500\u2500 src/ui/pagegrid.js
// A page drawn in this display's own arrangement (core/pagelayout.js). Each page describes its blocks:
//   {std: the standard columns, items: {id: {name, icon, sec, weight, px, half, empty}}}
// `sec` is the section it can be hidden from, `weight` its share of the width, `px` the width it keeps beside wider blocks, `half` may
// share a row in a list, and `empty` has nothing to show right now.

/**
 * The page in its own arrangement, or '' while that's the standard one, which the page draws itself. `draw(ids, last)` returns the
 * markup for blocks that sit together, top to bottom; `cls` is the page's usual grid class.
 */
function pageGrid(ctx, page, blocks, cls, draw) {
  const own = ownColumns(ctx.p, page, ctx.layout?.name, blocks.std);
  if (!own) return '';
  const item = id => blocks.items[id], cols = own.map(c => c.filter(id => !item(id).empty));
  if (cols.length === 1) {
    const groups = [];
    for (let i = 0, ids = cols[0]; i < ids.length; i++) {
      const last = groups[groups.length - 1];
      if (item(ids[i]).half && ids[i + 1] && item(ids[i + 1]).half) { groups.push({half: true, ids: [ids[i]]}, {half: true, ids: [ids[i + 1]]}); i++; }
      else if (last && !last.half) last.ids.push(ids[i]); else groups.push({ids: [ids[i]]});
    }
    return `<div class="pgrid ${cls}" style="grid-template-columns:repeat(2,minmax(0,1fr))">${groups.map((g, i) => `<div class="pcol${g.half ? '' : ' full'}">${draw(g.ids, i === groups.length - 1)}</div>`).join('')}</div>`;
  }
  const used = cols.filter(c => c.length), narrow = c => c.every(id => item(id).px), some = used.some(c => !narrow(c));
  const width = c => (some && narrow(c) ? `${Math.max(...c.map(id => item(id).px))}px` : `minmax(0,${Math.max(...c.map(id => item(id).weight || 1))}fr)`);
  return `<div class="pgrid ${cls}" style="grid-template-columns:${used.map(width).join(' ')}">${used.map((c, i) => `<div class="pcol">${draw(c, i === used.length - 1)}</div>`).join('')}</div>`;
}

/** Splits blocks into runs of neighbors that share a card; `alone(id)` says which never do. */
const cardRuns = (ids, alone) => ids.reduce((runs, id) => { const last = runs[runs.length - 1]; if (last && !alone(id) && !alone(last[0])) last.push(id); else runs.push([id]); return runs; }, []);

// \u2500\u2500 src/ui/rooms.js
// Rooms: every floor and room this display may reach, with what's on. Tap a room to control it.









const ROOM_ICONS = [
  [/bed|nursery|guest/i, 'bed'], [/bath|powder|wc|shower/i, 'bath'], [/kitchen|pantry|dining/i, 'utensils'],
  [/living|family|den|lounge|great/i, 'sofa'], [/office|study/i, 'monitor'], [/garage|carport/i, 'garage'],
  [/play|game|theater|theatre|media/i, 'game'], [/closet|wardrobe|laundry|utility/i, 'closet'], [/stair|hall|landing/i, 'stairs'],
  [/yard|garden|patio|porch|deck|outside|outdoor|exterior|front|back/i, 'tree'], [/entry|foyer|mud/i, 'door'],
];
function roomIcon(name) { return (ROOM_ICONS.find(([re]) => re.test(name)) || [null, 'home'])[1]; }

/**
 * Lights on / total and offline counts for a room as this display shows it (hidden devices don't count;
 * groups are counted through their members).
 */
function roomCounts(ctx, R) {
  const {m, p} = ctx, shown = roomDeviceIds(ctx, R.id, true).map(id => m.entities[id]).filter(Boolean);   // every switch the room panel shows; hidden ones don't count
  const lights = shown.filter(e => e.kind === 'light' && !e.members), switches = shown.filter(e => e.kind === 'switch');
  // Door and window contacts and garage doors in the room that are open now (offline ones are Security's to report).
  const opened = (m.openings || []).map(id => m.entities[id]).filter(e => e?.room === R.id && e.available && e.open && !isHidden(p, 'doors-out', e.id) && !isHidden(p, 'doors-in', e.id));
  const doors = opened.filter(e => e.where === 'outside' || e.where === 'inside');
  const garages = (R.covers || []).map(id => m.entities[id]).filter(e => e?.access && e.available && e.state !== 'closed');
  return {on: lights.filter(e => e.on).length, total: lights.filter(e => e.available).length, offline: lights.filter(e => !e.available).length,
    fansOn: shown.filter(e => e.kind === 'fan' && e.on).length, switchesOn: switches.filter(e => e.on).length,
    things: lights.length + shown.filter(e => e.kind === 'fan').length + switches.length,
    doorsOpen: doors.length, doorOut: doors.some(e => e.where === 'outside'), windowsOpen: opened.filter(e => e.where === 'window').length, garageOpen: garages.length,
    playing: roomPlayersOn(ctx.p, m, R.id).some(e => e.state === 'playing')};
}

const several = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
/**
 * What a room card says, in order: what's open (in Security's colors), lights, fans and switches on, Playing, offline. With
 * nothing on or open, "All off" for a room that has lights, fans or switches, and nothing for one that has none. At most
 * three parts: past that, what's open and the lights stay, and the rest becomes "+2 more".
 */
function roomLine(c) {
  const open = [
    c.doorsOpen ? [c.doorOut ? 'bad' : 'warn', 'dooropen', c.doorsOpen === 1 ? 'Door open' : `${c.doorsOpen} doors open`] : null,
    c.windowsOpen ? ['bad', 'window', c.windowsOpen === 1 ? 'Window open' : `${c.windowsOpen} windows open`] : null,
    c.garageOpen ? ['bad', 'garage', c.garageOpen === 1 ? 'Garage open' : `${c.garageOpen} garage doors open`] : null,
  ].filter(Boolean);
  const lights = c.on ? `${several(c.on, 'light')} on` : '';
  const rest = [c.fansOn ? `${several(c.fansOn, 'fan')} on` : '', c.switchesOn ? `${several(c.switchesOn, 'switch', 'switches')} on` : '', c.playing ? 'Playing' : '', c.offline ? `${c.offline} offline` : ''].filter(Boolean);
  let parts = [...open.map(([tone, ic, text]) => ({tone, ic, text})), ...[lights, ...rest].filter(Boolean).map(text => ({text}))];
  if (parts.length > 3) {
    const keep = [...open.map(([tone, ic, text]) => ({tone, ic, text})), ...(lights ? [{text: lights}] : [])].slice(0, 2);
    parts = [...keep, {text: `+${parts.length - keep.length} more`}];
  }
  if (!parts.length && c.things) parts = [{text: 'All off'}];
  return parts;
}

const floorId = fid => `floor.${String(fid).replace(/[^\w-]/g, '_')}`;

/** Rooms' blocks: each floor. They start in one column across the page; floors dragged to another sit side by side. */
function roomsBlocks({m, p, layout}) {
  const floors = shownRooms(p, m), ids = floors.map(([fid]) => floorId(fid)), kind = layout?.name;
  return {items: Object.fromEntries(floors.map(([fid, name]) => [floorId(fid), {name: name || 'Rooms', icon: 'stairs'}])), std: isStacked(kind) ? [ids] : padColumns([ids], kind === 'wide' ? 3 : 2)};
}

function renderRooms(ctx) {
  const {m, p} = ctx;
  const floors = shownRooms(p, m);
  const all = floors.flatMap(([, , rs]) => rs.map(id => roomCounts(ctx, m.rooms[id])));
  const lit = all.filter(c => c.on).length, on = all.reduce((n, c) => n + c.on, 0);
  const floor = ([fid, fname, rs]) => {
    const counts = rs.map(id => roomCounts(ctx, m.rooms[id])), sec = `rooms:${fid}`;
    const temps = rs.map(id => m.rooms[id].temperature).filter(t => t != null);
    const fOn = counts.reduce((n, c) => n + c.on, 0);
    return `<div class="floor" data-key="floor-${esc(fid)}"><div class="floor-h"><h2>${esc(fname)}</h2><span>${fOn} on${temps.length > 1 ? ` \u00b7 ${Math.round(Math.min(...temps))}\u2013${Math.round(Math.max(...temps))}\u00b0` : ''}</span></div>
      <div class="rooms" data-tiles="${p.roomTiles}" ${sectionAttr(sec)}>${rs.map((id, i) => roomCard(m.rooms[id], counts[i], itemBits(ctx, sec, `area.${id}`), roomTile(p, m.rooms[id]), ctx.hassUrl)).join('')}</div></div>`;
  };
  const own = pageGrid(ctx, 'rooms', roomsBlocks(ctx), 'floors', ids => ids.map(id => floor(floors.find(([fid]) => floorId(fid) === id))).join(''));
  return `<div class="view scroll" data-key="rooms">
    <div class="page-h"><h1>Rooms</h1><span class="sub">${!all.length ? '' : on ? `${on} light${on === 1 ? '' : 's'} on in ${lit} room${lit === 1 ? '' : 's'}` : 'All lights are off'}</span>
      ${on ? `<div class="end"><button class="chip" data-act="house-off">${icon('power')}All lights off</button></div>` : ''}</div>
    ${floors.length || !Object.keys(m.rooms).length ? '' : `<div class="empty">No rooms are on for this display. ${settingsLink('show', 'Pages &amp; Rooms')}</div>`}${own || floors.map(floor).join('')}
  </div>`;
}

/**
 * Which tile a room gets on the Rooms page: 'large' (as before), 'short' (one row, about half as tall) or 'photo' (large, with
 * the room's Home Assistant photo). With photos on, a room without one gets the short tile.
 */
function roomTile(p, R) {
  if (p.roomTiles === 'photos') return R.picture ? 'photo' : 'short';
  return p.roomTiles === 'short' ? 'short' : 'large';
}

function roomCard(R, c, b, tile = 'large', hassUrl = u => u) {
  const bg = tile === 'photo' ? `<span class="rc-ph" style="background-image:url('${esc(hassUrl(R.picture))}')"></span>` : '';
  const line = roomLine(c).map(x => (x.tone ? `<span class="rc-open ${x.tone}">${icon(x.ic)}${esc(x.text)}</span>` : `<span>${esc(x.text)}</span>`)).join('<i> \u00b7 </i>');
  return `<button class="rc ${c.on ? 'lit' : ''}${tile === 'large' ? '' : ` ${tile}`}${b.cls}" ${b.on ? '' : `data-act="open-room" data-room="${esc(R.id)}"`} ${b.attrs} data-key="rc-${esc(R.id)}${b.on ? '-mv' : ''}">
    ${bg}${b.badge}<span class="row"><span class="ric">${icon(roomIcon(R.name))}</span>${R.temperature != null ? `<span class="temp num">${Math.round(R.temperature)}\u00b0</span>` : ''}</span>
    <b>${esc(R.name)}</b>${line ? `<small class="rc-line">${line}</small>` : ''}</button>`;
}

// \u2500\u2500 src/core/lock.js
// Interface lock: on a locked display the controls work as usual, and nothing that changes the dashboard is offered. It guards against
// slips, not people: it has no PIN, and Settings always has the switch that turns it off.

// Every action that changes what this display shows or how it's arranged. Device controls, pages, panels and folding a card aren't here.
const LOCKED_ACTS = new Set(['home-add', 'home-change', 'pick-player', 'home-auto', 'home-room-open', 'home-room', 'player-add-open', 'player-add', 'home-player-toggle', 'home-arrange', 'home-reset', 'page-arrange', 'page-reset',
  'sc-arrange', 'add-sc', 'pick', 'rename', 'alias-save', 'alias-reset', 'move', 'hide-item', 'unhide-item', 'show-hidden', 'unhide', 'shortcut-toggle', 'cam-primary', 'cam-live', 'cam-change', 'cam-swap', 'source', 'ignore-issue', 'restore-issue', 'show-ignored',
  'toggle-page', 'pages-reset', 'show-tap', 'toggle-cal', 'quick-preset', 'quick-adjust', 'quick-open', 'quick-tap', 'device-edit', 'clock-actions', 'clock-set', 'import-open', 'import-do', 'reset-ask', 'reset-next', 'reset-do',
  'find-open', 'place-open', 'place', 'place-ha', 'place-ha-cancel', 'place-ha-do', 'place-undo', 'reading-rooms', 'reading-open', 'reading-set', 'contact-open', 'contact-set', 'vehicle-set', 'volume-from-open', 'volume-from']);
// Folding a card is part of using Home, and the lock itself has to turn off.
const FREE_SETTINGS = new Set(['locked', 'statusOpen', 'agendaOpen', 'shortcutsOpen', 'houseOpen', 'peopleOpen']);

/** Does Interface lock hold back this action? `k` is the setting a 'set' action changes. */
const isLockedAct = (act, k) => LOCKED_ACTS.has(act) || (act === 'set' && !FREE_SETTINGS.has(k));
/** Things held that have only a menu for changing the dashboard: pages, Home's cards and tiles, and an alert's ignore menu. */
const isLockedHold = id => /^(page|card|tile|player|issue)[.:]/.test(id);

// \u2500\u2500 src/core/finder.js
// Settings \u2192 Find a Device: every entity Home Assistant has, grouped by device, with where this display shows it or why it doesn't.
// Pure functions. Anything changed from here belongs to this display's profile; Home Assistant is never touched.





/** What each kind of entity is called, and how soon it's listed within its device (controls first). */
const KIND_INFO = {light: ['Light', 0], switch: ['Switch', 1], fan: ['Fan', 1], cover: ['Cover', 1], lock: ['Lock', 1], climate: ['Thermostat', 1], media_player: ['Speaker or TV', 1], camera: ['Camera', 2], alarm_control_panel: ['Alarm panel', 2],
  scene: ['Scene', 3], script: ['Script', 3], input_boolean: ['Toggle', 3], button: ['Button', 4], input_button: ['Button', 4], sensor: ['Sensor', 5], binary_sensor: ['Sensor', 5], weather: ['Weather', 5], person: ['Person', 5], calendar: ['Calendar', 5], todo: ['To-do list', 5],
  vacuum: ['Vacuum', 2], lawn_mower: ['Lawn mower', 2], humidifier: ['Humidifier', 2], water_heater: ['Water heater', 2], valve: ['Valve', 2], siren: ['Siren', 2], remote: ['Remote', 4], select: ['Choice list', 6], input_select: ['Choice list', 6], number: ['Number', 6], input_number: ['Number', 6],
  text: ['Text', 6], input_text: ['Text', 6], input_datetime: ['Date or time', 6], automation: ['Automation', 6], update: ['Update', 7], device_tracker: ['Tracker', 7], event: ['Event', 7], timer: ['Timer', 6], counter: ['Counter', 6]};
const kindName = domain => KIND_INFO[domain]?.[0] || String(domain).replace(/_/g, ' ').replace(/^\w/, c => c.toUpperCase());
/** Kinds that can be put in a room by hand, as a tile or (sensors) a line in the room's panel. */
const PLACEABLE = new Set(['light', 'switch', 'fan', 'cover', 'scene', 'sensor', 'binary_sensor']);
/** Kinds that can be one of Home's shortcuts. */
const SHORTCUTTABLE = new Set(['light', 'fan', 'switch', 'scene', 'script', 'input_boolean', 'button', 'input_button']);

const SUPPORTED = new Set([...PLACEABLE, ...SHORTCUTTABLE, 'lock', 'climate', 'media_player', 'camera', 'alarm_control_panel', 'weather', 'person', 'calendar', 'todo']);

/** What to do about a kind PG Dash has no controls for. Never promises a working one. */
function fallbackFor(domain) {
  if (domain === 'automation') return 'PG Dash has no controls for automations. To start its actions from here, put them in a Home Assistant script: scripts can be shortcuts on Home.';
  if (domain === 'update') return 'Updates show on the Alerts page when one is ready. There\u2019s nothing to add.';
  if (domain === 'device_tracker') return 'Trackers show through the person they belong to. Link it to a person in Home Assistant.';
  if (domain === 'remote') return 'PG Dash has no remote control buttons. A Home Assistant script can send its commands, and scripts can be shortcuts on Home.';
  return `PG Dash has no controls for this kind (${kindName(domain).toLowerCase()}). Home Assistant\u2019s own page for it opens below. For one-tap actions, make a Home Assistant script that does them: scripts can be shortcuts on Home.`;
}

/** Why a temperature or humidity sensor isn't part of its room's reading, in words. `unit` is the one its limits are given in. */
function leftWords(left, s = null, unit = 'F') {
  const range = s?.kind === 'humidity' ? '5\u201395%' : unit === 'C' ? '7\u201335\u00b0' : '45\u201395\u00b0';
  return {name: 'its name suggests an appliance, a device\u2019s own temperature or the outdoors', range: `its reading is outside what a room can be (${range})`,
    room: 'it isn\u2019t in a room in Home Assistant', car: 'it belongs to a car', hidden: 'Home Assistant hides it, or lists it as a setting or diagnostic'}[left] || '';
}

/**
 * Where an entity is on this display: {state, text, why, fix}. `state` is 'on' (shown), 'off' (could show, but something is switched off
 * or hidden), 'add' (can be added) or 'no' (PG Dash can't show it). `text` is the short status, `why` a sentence, and `fix` what puts
 * it right: 'place', 'shortcut', 'unhide', 'room', 'page', 'media', 'reading', or null.
 * @param {object} ctx  m (the model), p (the profile), states, registry (Map of entity id \u2192 registry entry), exclude (the card's own list)
 */
function whereIs(ctx, id) {
  const {m, p, states, registry, exclude = []} = ctx, domain = id.split('.')[0], reg = registry.get(id) || {}, s = states[id];
  const roomName = r => m.rooms[r]?.name || 'a room', byHand = Object.hasOwn(p.placed || {}, id);
  const offline = s?.state === 'unavailable', on = (text, why = '') => ({state: 'on', text: offline ? `${text} \u00b7 offline now` : text, why, fix: null});
  const off = (text, why, fix, extra) => ({state: 'off', text, why, fix, ...extra}), add = (text, why, fix) => ({state: 'add', text, why, fix});
  if (!s) return {state: 'no', text: 'Not in Home Assistant now', why: 'Home Assistant lists it but isn\u2019t providing it. It may be disabled, or its integration may not have started.', fix: null};
  if (exclude.includes(id)) return {state: 'no', text: 'Left out by the card', why: 'It\u2019s on the \u201cexclude\u201d list in this card\u2019s own configuration, which whoever set up the dashboard can change.', fix: null};
  if (isOwnScreen(id, states, registry)) return {state: 'no', text: 'A display\u2019s own screen', why: 'PG Dash never controls a wall display\u2019s screen, so nobody can black out the dashboard they\u2019re using.', fix: null};
  if (!SUPPORTED.has(domain)) return {state: 'no', text: 'No controls for this kind', why: fallbackFor(domain), fix: null};

  if (domain === 'media_player') {
    const shown = m.playerOf[id] || id, e = m.entities[shown];
    if (shown !== id && e) return add(`Part of ${e.name}`, 'Home Assistant has this speaker or TV more than once, so PG Dash shows it as one.', 'media');
    return e && playerOn(p, m, e) ? on(e.room ? `Media and ${roomName(e.room)}` : 'Media') : add('Not on this display', 'Speakers and TVs are chosen in Settings \u2192 Media.', 'media');
  }
  if (m.vehicles?.[id]) return add('Part of a car', 'PG Dash leaves a car\u2019s controls and doors out of the house\u2019s pages and alerts. If this isn\u2019t a car, say so below.', 'house');
  const hiddenHa = reg.hidden ? 'It\u2019s hidden in Home Assistant.' : reg.entity_category ? 'Home Assistant lists it as one of the device\u2019s settings or diagnostics.' : '';
  const page = (k, label) => (hasService(p, k) ? null : off(`${label} is off`, `It\u2019s on the ${label} page, which this display doesn\u2019t show.`, 'page'));
  const listed = (sec, k, label) => page(k, label) || (isHidden(p, sec, id) ? off(`Hidden from ${label}`, 'It was hidden on this display.', 'unhide', {sec}) : on(label));
  const e = m.entities[id];

  if (domain === 'sensor' || domain === 'binary_sensor') {
    const line = m.readings?.[id], t = m.sensors?.[id];
    if (line) return isHidden(p, `room:${line.room}`, id) ? off(`Hidden from ${roomName(line.room)}`, 'It was hidden on this display.', 'unhide', {sec: `room:${line.room}`}) : on(`${roomName(line.room)} panel`);
    const picked = Object.entries(p.roomSensors || {}).find(([k, v]) => v === id && m.rooms[k.split('|')[0]]);
    if (picked) return on(`${roomName(picked[0].split('|')[0])}\u2019s ${picked[0].split('|')[1]}`, 'Chosen by hand for that room.');
    if (p.inside === id) return on('Inside tile on Home');
    const c = m.contacts?.find(x => x.id === id);
    if (c) {
      if (e) return listed(e.where === 'inside' ? 'doors-in' : 'doors-out', 'security', 'Security');
      return c.kind ? add('Shown through its device', 'The device has another sensor for the same door or window, and Security shows that one. Say what this one is on to show it too.', 'contact') : add(c.set ? 'Set as not part of the house' : 'Left out of Security', c.set ? 'Someone chose that on this display.' : 'Its name suggests it isn\u2019t a door or window of the house.', 'contact');
    }
    if (e?.kind === 'safety') return listed('safety', 'security', 'Security');
    if (t && !t.left) return canReachRoom(p, t.room) ? on(`Part of ${roomName(t.room)}\u2019s ${t.kind}`) : off(`${roomName(t.room)} is off`, 'Its room isn\u2019t one of this display\u2019s rooms.', 'room');
    if (t || ['temperature', 'humidity'].includes(s.attributes?.device_class)) {
      const left = t?.left || 'hidden', unit = t?.from || 'F';
      return add('Not used for a room', `It\u2019s left out because ${leftWords(left, t, unit)}. You can still choose it for a room, or add it to a room\u2019s panel.`, 'reading');
    }
    return add('Not shown', `${hiddenHa || 'PG Dash doesn\u2019t show this kind of sensor by itself.'} You can add it to a room\u2019s panel, where it\u2019s a reading, not a control.`, 'place');
  }
  if (!e) {
    const dup = Object.values(m.entities).find(x => x.duplicates?.includes(id));
    if (dup) return on(`Part of ${dup.name}`, 'It\u2019s a second copy of the same device.');
    if (domain === 'person') return m.people.some(x => x.id === id) ? on('Family') : {state: 'no', text: 'No location', why: 'This person has no phone or tracker, so there\u2019s nothing to show.', fix: null};
    if (domain === 'calendar') return page('calendar', 'Calendar') || ((p.calendarsOff || []).includes(id) ? off('Off on this display', 'Calendars are switched on in Settings \u2192 Calendar.', 'calendar') : on('Calendar'));
    if (domain === 'weather') return on('Weather choices', 'One weather service shows at a time. Choose it in Settings \u2192 Climate & Weather.');
    if (domain === 'camera') return {state: 'no', text: 'Left out of Security', why: 'It\u2019s a display\u2019s own camera or screen, a map, or a lower-quality copy of a camera that\u2019s already there.', fix: null};
    if (PLACEABLE.has(domain)) return add('Not shown', `${hiddenHa || 'PG Dash left it out.'} You can add it to a room on this display.`, 'place');
    if (SHORTCUTTABLE.has(domain)) return add('Not shown', `${hiddenHa || 'PG Dash left it out.'} You can make it a shortcut on Home.`, 'shortcut');
    return add('Not shown', hiddenHa || 'PG Dash left it out.', null);
  }
  const short = (p.shortcuts || []).includes(id);
  if (domain === 'lock' || (domain === 'cover' && securityLists(m).locks.includes(id) && !byHand)) return listed('locks', 'security', 'Security');
  if (domain === 'climate') return listed('thermostats', 'climate', 'Climate');
  if (domain === 'camera') return e.available ? listed('cameras', 'security', 'Security') : off('Offline', 'Security shows a camera only while it\u2019s working.', null);
  if (domain === 'alarm_control_panel') return p.alarmPanel === id ? page('security', 'Security') || on('Security') : off('Not chosen', 'Choose the alarm panel in Settings \u2192 Security.', 'security');
  if (domain === 'todo') return listed('todos', 'tasks', 'Tasks');
  if (PLACEABLE.has(domain)) {
    const sec = domain === 'scene' ? `scenes:${e.room}` : `room:${e.room}`, R = m.rooms[e.room];
    const inRoom = R && (R.lights.includes(id) || R.fans.includes(id) || R.switches.includes(id) || R.scenes.includes(id) || (R.covers.includes(id) && (byHand || !e.access)));
    if (short && !inRoom) return on('Shortcut on Home');
    if (!R) return add('No room', 'It isn\u2019t in a room in Home Assistant, so no page shows it. Choose a room for it on this display.', 'place');
    if (!inRoom) return add('Left out', `${e.device && !e.own ? 'It looks like an option of another device rather than something to switch on and off.' : 'PG Dash left it out.'} You can add it to a room.`, 'place');
    if (isHidden(p, sec, id)) return off(`Hidden from ${R.name}`, 'It was hidden on this display.', 'unhide', {sec});
    if (!canReachRoom(p, e.room)) return short ? on('Shortcut on Home') : off(`${R.name} is off`, 'Its room isn\u2019t one of this display\u2019s rooms.', 'room');
    if (e.room !== p.room && !hasService(p, 'rooms')) return short ? on('Shortcut on Home') : off('Rooms is off', `It\u2019s in ${R.name}, and this display doesn\u2019t show the Rooms page.`, 'page');
    return on(`${R.name}${short ? ' and Home\u2019s shortcuts' : ''}`);
  }
  return short ? on('Shortcut on Home') : add('Not on this display', 'You can make it a shortcut on Home.', 'shortcut');
}

const tidyWords = t => String(t).toLowerCase().replace(/[_.]/g, ' ');

/**
 * Devices matching a search, each with its entities: [{key, name, room, items: [{id, name, domain, kind, minor}]}]. A match on the device's own
 * name (or its room, maker or model) brings all of its entities, controls first; otherwise only the entities that match.
 * With no query, the controls this display could show and doesn't, so what's missing is there without typing.
 */
function findDevices(ctx, query, {limit = 60} = {}) {
  const {m, states, registry, devices} = ctx, words = tidyWords(query || '').split(/\s+/).filter(Boolean);
  const byId = new Map((devices || []).map(d => [d.id, d])), groups = new Map();
  for (const [id, s] of Object.entries(states)) {
    const reg = registry.get(id) || {}, dev = byId.get(reg.device_id), domain = id.split('.')[0], name = String(s.attributes?.friendly_name || id);
    const area = (ctx.areas || []).find(a => a.area_id === (reg.area_id || dev?.area_id))?.name || '', alias = ctx.p.aliases?.[id] || '';
    const own = tidyWords(`${name} ${alias} ${id} ${kindName(domain)} ${s.attributes?.device_class || ''}`), around = tidyWords(`${dev?.name || ''} ${dev?.manufacturer || ''} ${dev?.model || ''} ${area}`);
    const minor = !!(reg.entity_category || reg.hidden);
    if (words.length) { if (!words.every(w => own.includes(w) || around.includes(w))) continue; }
    else if (minor || m.vehicles?.[id] || !['light', 'switch', 'fan', 'cover', 'lock', 'climate'].includes(domain) || !['add', 'off'].includes(whereIs(ctx, id).state)) continue;
    const key = dev ? dev.id : id;
    if (!groups.has(key)) groups.set(key, {key, name: dev?.name || alias || name, room: area, items: []});
    groups.get(key).items.push({id, name: alias || name, domain, kind: kindName(domain), minor});
  }
  const rank = i => (i.minor ? 20 : 0) + (KIND_INFO[i.domain]?.[1] ?? 8);
  const list = [...groups.values()];
  for (const g of list) g.items.sort((a, b) => rank(a) - rank(b) || a.name.localeCompare(b.name));
  const q = words.join(' '), starts = g => (tidyWords(g.name).startsWith(q) ? 0 : 1);
  list.sort((a, b) => starts(a) - starts(b) || rank(a.items[0]) - rank(b.items[0]) || a.name.localeCompare(b.name));
  // Long lists stop at `limit` rows, and the rest are counted, so typing stays quick on a slow tablet.
  const out = [];
  let rows = 0, total = 0;
  for (const g of list) { total += g.items.length; if (rows < limit) { out.push({...g, items: g.items.slice(0, limit - rows)}); rows += Math.min(g.items.length, limit - rows); } }
  return {groups: out, rows, total};
}

/** What a door or window sensor can be on, as people read it: [name, what it means here, icon]. */
const CONTACT_WORDS = {outside: ['Outside door', 'A way into the house. It shows in red while it\u2019s open, and raises an alert after 10 minutes.', 'door'], window: ['Window', 'Listed with the outside doors, with the same alert after 10 minutes open.', 'window'],
  inside: ['Inside door', 'Shows whether it\u2019s open. Never an alert.', 'dooropen'], none: ['Not part of the house', 'A cabinet, a mailbox or a fridge. Left out of Security and alerts.', 'eyeoff']};

/** The door and window sensors to list in Settings \u2192 Security: one per door, and every one that was set by hand. */
function contactList(m) {
  const shown = new Set(m.openings), seen = new Set(), out = [];
  const lead = c => (c.set ? 0 : shown.has(c.id) ? 1 : 2);
  for (const c of [...(m.contacts || [])].sort((a, b) => lead(a) - lead(b))) {
    const k = c.device ? `${c.device}` : c.id;
    if (!c.set && seen.has(k) && !shown.has(c.id)) continue;
    seen.add(k); out.push(c);
  }
  return out.sort((a, b) => a.name.localeCompare(b.name));
}

// \u2500\u2500 src/core/history.js
// Room sensor history: which sensors a room has, the request Home Assistant answers, and the readings as
// chart points. Pure functions, so they can be tested without a browser.

/** The section a room's sensors are arranged in, in the history panel: "sensors:<room>". */
const sensorSection = roomId => `sensors:${roomId}`;

/** Every room's sensors this display hides: {room: [ids]}. They don't count toward the room's reading either. */
const hiddenRoomSensors = p => Object.fromEntries(Object.entries(p.hidden || {}).filter(([k]) => k.startsWith('sensors:')).map(([k, ids]) => [k.slice(8), ids]));

/** The time spans the history panel offers: [id, label, hours]. */
const HISTORY_RANGES = [['24h', '24 hours', 24], ['3d', '3 days', 72], ['7d', '7 days', 168]];
const rangeHours = id => (HISTORY_RANGES.find(r => r[0] === id) || HISTORY_RANGES[0])[2];

/**
 * A room's temperature and humidity sensors, temperature first. Within each kind: the ones reporting
 * (in the order the room's reading uses them), then the ones that aren't. With a display profile `p`, in that
 * display's order and without the ones it hides from the panel.
 */
function roomSensors(m, roomId, p = null) {
  const R = m.rooms?.[roomId];
  if (!R) return [];
  const ids = [];
  for (const kind of ['temperature', 'humidity']) {
    for (const id of [...(R.sources?.[kind] || []), ...(R.offline?.[kind] || []), ...(R.aside?.[kind] || [])]) if (m.sensors?.[id]) ids.push(id);
  }
  return (p ? arranged(p, sensorSection(roomId), ids) : ids).map(id => m.sensors[id]);
}

/**
 * The sensor the panel opens on for a room: the one the room's `kind` reading comes from (the median), else
 * any of that kind, else the room's first sensor. null when the room has none.
 */
function defaultSensor(m, roomId, kind = 'temperature', p = null) {
  const R = m.rooms?.[roomId], list = roomSensors(m, roomId, p), shown = new Set(list.map(s => s.id));
  const src = R?.sources?.[kind] || [], mid = R?.picked?.[kind] || src[Math.floor((src.length - 1) / 2)];
  return shown.has(mid) ? mid : (list.find(s => s.kind === kind) || list[0])?.id || null;
}

/** The websocket message for one sensor's history over the last `hours` (states only, no attributes). */
function historyMessage(id, hours, now = Date.now()) {
  return {type: 'history/history_during_period', entity_ids: [id], start_time: new Date(now - hours * 36e5).toISOString(),
    end_time: new Date(now).toISOString(), minimal_response: true, no_attributes: true, significant_changes_only: false};
}

/**
 * Home Assistant's compressed history ({[id]: [{s, lu}, \u2026]}, lu in seconds) \u2192 [[ms, value]], oldest first.
 * A state that isn't a number (unavailable, unknown) becomes a null value, so the line breaks there.
 */
function parseHistory(res, id) {
  const rows = res?.[id];
  if (!Array.isArray(rows)) return [];
  const out = [];
  for (const r of rows) {
    const t = (r.lu ?? r.lc ?? 0) * 1000;
    const raw = r.s ?? r.state, v = raw === '' || raw == null ? NaN : Number(raw);
    out.push([t, Number.isFinite(v) ? v : null]);
  }
  return out.sort((a, b) => a[0] - b[0]);
}

/**
 * At most about `max` points for drawing, so a week of a chatty sensor stays cheap on older tablets. Each time
 * bucket keeps its lowest and highest reading (in time order), so peaks and dips survive; gaps stay gaps.
 */
function downsample(points, max = 240) {
  if (points.length <= max) return points;
  const t0 = points[0][0], span = Math.max(1, points[points.length - 1][0] - t0), n = Math.max(1, Math.floor(max / 2));
  const out = [];
  let b = -1, lo = null, hi = null;
  const flush = () => { if (lo) out.push(...(lo === hi ? [lo] : lo[0] < hi[0] ? [lo, hi] : [hi, lo])); lo = hi = null; };
  for (const p of points) {
    if (p[1] == null) { flush(); if (out.length && out[out.length - 1][1] != null) out.push(p); continue; }   // a gap: one break
    const i = Math.min(n - 1, Math.floor((p[0] - t0) / span * n));
    if (i !== b) { flush(); b = i; }
    if (!lo || p[1] < lo[1]) lo = p;
    if (!hi || p[1] > hi[1]) hi = p;
  }
  flush();
  return out;
}

/** Low, high, average (time-weighted) and latest reading of the numeric points; null when there are none. */
function summarize(points, end = Date.now()) {
  const nums = points.filter(p => p[1] != null);
  if (!nums.length) return null;
  let lo = Infinity, hi = -Infinity, area = 0, dur = 0;
  for (let i = 0; i < points.length; i++) {
    const [t, v] = points[i];
    if (v == null) continue;
    lo = Math.min(lo, v); hi = Math.max(hi, v);
    const dt = Math.max(0, (i + 1 < points.length ? points[i + 1][0] : end) - t);
    area += v * dt; dur += dt;
  }
  return {low: lo, high: hi, avg: dur ? area / dur : nums.reduce((n, p) => n + p[1], 0) / nums.length, last: nums[nums.length - 1][1]};
}

/** Two to five round gridline values covering lo\u2013hi (steps of 1, 2, 5, 10\u2026). */
function niceTicks(lo, hi) {
  if (!(hi > lo)) { lo -= 1; hi += 1; }
  const raw = (hi - lo) / 4, mag = 10 ** Math.floor(Math.log10(raw)), step = [1, 2, 5, 10].map(k => k * mag).find(s => s >= raw) || 10 * mag;
  const out = [];
  for (let v = Math.floor(lo / step) * step; v <= hi + step * 1e-9; v += step) out.push(Math.round(v * 1e6) / 1e6);
  if (out[out.length - 1] < hi) out.push(out[out.length - 1] + step);
  return out;
}

/** The point nearest time `t` (by time), or null. */
function pointAt(points, t) {
  let best = null;
  for (const p of points) if (p[1] != null && (!best || Math.abs(p[0] - t) < Math.abs(best[0] - t))) best = p;
  return best;
}

// \u2500\u2500 src/ui/sheets.js
// Pop-up sheets: light detail, the whole room, alerts, and the shortcut picker.













const closeX = `<button class="iconbtn" data-act="close-sheet" aria-label="Close">${icon('x')}</button>`;
const WHITES = [2200, 2700, 3500, 4500, 6000];

// Color swatches for one-tap color: [name, hue, saturation].
const SWATCHES = [['Red', 0, 100], ['Orange', 28, 100], ['Yellow', 50, 100], ['Green', 120, 90], ['Teal', 172, 90], ['Blue', 222, 100], ['Purple', 272, 85], ['Pink', 322, 65]];
const HUE_MODE_RE = /^(hs|xy|rgb|rgbw|rgbww)$/;
const plainEffect = fx => !fx || /^(none|solid|off)$/i.test(fx);

/** The shared Rename \u00b7 Move \u00b7 Hide controls, plus Add to shortcuts, as a row of chips (where a richer panel opens on hold). */
function sharedChips(m, id, section, inShortcuts = null, locked = false) {
  if (locked) return '';
  return `<div class="tools">${inShortcuts == null ? '' : `<button class="chip ghost" data-act="shortcut-toggle" data-id="${esc(id)}">${icon(inShortcuts ? 'check' : 'plus')}${inShortcuts ? 'In shortcuts' : 'Add to shortcuts'}</button>`}<button class="chip ghost" data-act="rename" data-id="${esc(id)}">${icon('pencil')}Rename</button>
    ${section ? `<button class="chip ghost" data-act="move" data-sec="${esc(section)}">${icon('grip')}Move</button><button class="chip ghost" data-act="hide-item" data-sec="${esc(section)}" data-id="${esc(id)}">${icon('eyeoff')}Hide from ${esc(sectionLabel(m, section))}</button>` : ''}</div>`;
}

/** The panes a light's panel offers: White (shades of white), Color, and Effects (its effects and saved presets). */
function lightTabs(e) {
  return [e.kelvinRange ? 'white' : null, e.hue ? 'color' : null, e.effects?.length || e.presetSelect ? 'effects' : null].filter(Boolean);
}

/** Current hue and saturation of a color light (from hs_color, else its RGB), or a warm default. */
function currentHs(e) {
  if (e.hs) return [Math.round(e.hs[0]), Math.round(e.hs[1])];
  if (e.rgb) return rgbToHs(e.rgb);
  return [30, 0];
}

function lightSheet(e, m, section, {tab, inShortcuts = null, locked = false, ids = false} = {}) {
  const pct = e.on ? (e.dimmable ? e.brightness || 100 : 100) : 0;
  const room = m.rooms[e.room]?.name || '';
  const tabs = lightTabs(e);
  const usingColor = e.on && HUE_MODE_RE.test(e.colorMode || '');
  const cur = tabs.includes(tab) ? tab : (!plainEffect(e.effect) && tabs.includes('effects')) ? 'effects' : usingColor && tabs.includes('color') ? 'color' : tabs[0];
  const label = {white: 'White', color: 'Color', effects: 'Effects'};
  const tabBar = tabs.length > 1 ? `<div class="seg ltabs" role="tablist">${tabs.map(t => `<button data-act="ltab" data-v="${t}" role="tab" aria-pressed="${t === cur}">${icon(t === 'white' ? 'sun' : t === 'color' ? 'brush' : 'sparkles')}${label[t]}</button>`).join('')}</div>`
    : tabs.length ? `<div class="sect-t">${label[tabs[0]]}</div>` : '';
  const status = e.on ? [e.dimmable ? `${pct}%` : 'On', !plainEffect(e.effect) ? e.effect : ''].filter(Boolean).join(' \u00b7 ') : 'Off';
  return `<div class="sheet-h"><span class="iconbtn" style="background:rgba(${glowOf(e)},.25);color:rgb(${glowOf(e)})">${entityIcon(e, false)}</span>
      <div><h2>${esc(e.name)}</h2><span>${esc(room)}${room ? ' \u00b7 ' : ''}${esc(status)}${e.members ? ` \u00b7 group of ${e.members.length}` : ''}</span></div><span class="end">${closeX}</span></div>
    <div class="light-detail">
      ${e.dimmable ? `<div class="vslider lt" data-vs="${esc(e.id)}" style="--v:${pct / 100};--tglow:${glowOf(e)};--bulb:${glowOf(e)}"><i></i>${icon('sun')}<span class="val num">${pct ? `${pct}%` : 'Off'}</span></div>` : '<div></div>'}
      <div class="lpane">
        ${tabBar}
        ${cur === 'white' ? whitePane(e) : cur === 'color' ? colorPane(e) : cur === 'effects' ? effectsPane(e) : ''}
        ${e.dimmable ? `<div class="sect-t">Quick levels</div><div class="levels">${[10, 25, 50, 75, 100].map(v => `<button class="chip" data-act="level" data-id="${esc(e.id)}" data-v="${v}">${v}%</button>`).join('')}</div>` : ''}
        <div class="sheet-actions" style="justify-content:flex-start;flex-wrap:wrap">
          <button class="btn ${e.on ? '' : 'primary'}" data-act="toggle" data-id="${esc(e.id)}">${icon('power')}${e.on ? 'Turn off' : 'Turn on'}</button>
          <button class="btn" data-act="more" data-id="${esc(e.id)}">More settings</button>
        </div>
        ${sharedChips(m, e.id, section, inShortcuts, locked)}
      </div>
    </div>${ids ? menuIdLine(e.id) : ''}`;
}

function whitePane(e) {
  const whites = WHITES.filter(k => k >= e.kelvinRange[0] - 150 && k <= e.kelvinRange[1] + 150);
  const white = !HUE_MODE_RE.test(e.colorMode || '') && e.kelvin;
  return `<div class="ct-sw">${whites.map(k => `<button style="--c:rgb(${glowOf({kelvin: k})})" data-act="kelvin" data-id="${esc(e.id)}" data-k="${k}" aria-pressed="${white && Math.abs(e.kelvin - k) < 300 ? 'true' : 'false'}" aria-label="${k} K" title="${k}K"></button>`).join('')}</div>`;
}

/** Swatches for one tap, then hue and saturation bars to drag for anything in between. */
function colorPane(e) {
  const [h, sat] = currentHs(e), using = e.on && HUE_MODE_RE.test(e.colorMode || '');
  const id = esc(e.id);
  return `<div class="ct-sw swatches">${SWATCHES.map(([name, sh, ss]) => `<button style="--c:hsl(${sh},100%,${100 - ss / 2}%)" data-act="hs" data-id="${id}" data-h="${sh}" data-s="${ss}" aria-label="${name}" title="${name}" aria-pressed="${using && Math.abs(((h - sh + 540) % 360) - 180) < 10 && Math.abs(sat - ss) < 12 ? 'true' : 'false'}"></button>`).join('')}</div>
    <div class="cpick hue" data-cpick="hue" data-id="${id}" data-h="${h}" data-s="${sat}" style="--v:${(h / 360).toFixed(3)};--h:${h}" role="slider" aria-label="Hue" aria-valuemin="0" aria-valuemax="360" aria-valuenow="${h}"><i></i></div>
    <div class="cpick sat" data-cpick="sat" data-id="${id}" data-h="${h}" data-s="${sat}" style="--v:${(sat / 100).toFixed(3)};--h:${h}" role="slider" aria-label="Saturation" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${sat}"><i></i></div>`;
}

/** The light's saved presets (WLED and similar) and its effects; the one running is marked. */
function effectsPane(e) {
  const id = esc(e.id), ps = e.presetSelect;
  const presets = ps ? `<div class="sect-t">Presets</div><div class="fx">${ps.options.map(o => `<button class="chip tog ${o === ps.current ? 'on' : ''}" data-act="lpreset" data-id="${id}" data-sel="${esc(ps.id)}" data-v="${esc(o)}">${esc(o)}</button>`).join('')}</div>` : '';
  const fx = e.effects?.length ? `${ps ? `<div class="sect-t">Effects <span class="n">${e.effects.length}</span></div>` : ''}<div class="fx scroll ${e.effects.length > 18 ? 'long' : ''}">${e.effects.map(f => `<button class="chip tog ${f === e.effect ? 'on' : ''}" data-act="effect" data-id="${id}" data-v="${esc(f)}">${esc(f)}</button>`).join('')}</div>` : '';
  return presets + fx;
}

/** A fan's panel: speed (a slider, steps or percent), presets, oscillation and direction \u2014 whichever it supports. */
function fanSheet(e, m, section, {inShortcuts = null, locked = false, ids = false} = {}) {
  const room = m.rooms[e.room]?.name || '', n = e.speeds, id = esc(e.id), step = fanStep(e);
  const frac = e.on ? (n ? step / n : 1) : 0;
  const steps = !n ? [] : n <= 6 ? [...Array(n)].map((_, i) => [i + 1, speedLabel(e, i + 1)]) : [25, 50, 75, 100].map(p => [Math.max(1, Math.round(p * n / 100)), `${p}%`]);
  const speedOn = v => e.on && !e.preset && step === v;
  return `<div class="sheet-h"><span class="iconbtn fanic ${e.on ? 'on' : ''}" style="background:rgba(120,200,255,.2);color:rgb(120,200,255);--spd:${Math.max(1, Math.round(frac * 4))}">${icon('fan')}</span>
      <div><h2>${esc(e.name)}</h2><span>${esc(room)}${room ? ' \u00b7 ' : ''}${esc(fanStatus(e))}</span></div><span class="end">${closeX}</span></div>
    <div class="light-detail">
      ${n ? `<div class="vslider" data-vs="${id}" style="--v:${frac};--tglow:120,200,255"><i></i>${icon('fan')}<span class="val num">${e.on ? esc(speedLabel(e, step)) : 'Off'}</span></div>` : '<div></div>'}
      <div class="lpane">
        ${steps.length ? `<div class="sect-t">Speed</div><div class="levels"><button class="chip tog ${e.on ? '' : 'on'}" data-act="fan-speed" data-id="${id}" data-v="0">Off</button>${steps.map(([v, l]) => `<button class="chip tog ${speedOn(v) ? 'on' : ''}" data-act="fan-speed" data-id="${id}" data-v="${v}">${esc(l)}</button>`).join('')}</div>` : ''}
        ${e.presets?.length ? `<div class="sect-t">Modes</div><div class="levels">${e.presets.map(p => `<button class="chip tog ${e.on && p === e.preset ? 'on' : ''}" data-act="fan-preset" data-id="${id}" data-v="${esc(p)}">${esc(presetLabel(p))}</button>`).join('')}</div>` : ''}
        ${e.oscillating != null || e.direction ? `<div class="sect-t">Air</div><div class="levels">
          ${e.oscillating != null ? `<button class="chip tog ${e.oscillating ? 'on' : ''}" data-act="fan-osc" data-id="${id}" aria-pressed="${e.oscillating}">${icon('swing')}Oscillate</button>` : ''}
          ${e.direction ? `<div class="seg" style="margin:0"><button data-act="fan-dir" data-id="${id}" data-v="forward" aria-pressed="${e.direction !== 'reverse'}">${icon('rotate')}Forward</button><button data-act="fan-dir" data-id="${id}" data-v="reverse" aria-pressed="${e.direction === 'reverse'}">Reverse</button></div>` : ''}</div>` : ''}
        <div class="sheet-actions" style="justify-content:flex-start;flex-wrap:wrap">
          <button class="btn ${e.on ? '' : 'primary'}" data-act="toggle" data-id="${id}">${icon('power')}${e.on ? 'Turn off' : 'Turn on'}</button>
          <button class="btn" data-act="more" data-id="${id}">More settings</button>
        </div>
        ${sharedChips(m, e.id, section, inShortcuts, locked)}
      </div>
    </div>${ids ? menuIdLine(e.id) : ''}`;
}

/** A shade, blind, awning or other cover: only the buttons it supports, and a slider where it can stop part way. Opening a garage, gate or door asks first. */
function coverSheet(e, m, section, {locked = false, ids = false} = {}) {
  const f = e.features || 0, id = esc(e.id), room = m.rooms[e.room]?.name || '', at = e.state === 'closed' ? 0 : e.position ?? (e.state === 'open' ? 100 : 0), slides = (f & COVER.position) && !e.access;
  const btn = (bit, attrs, ic, label, off = false) => (f & bit ? `<button class="btn" ${attrs} ${off ? 'disabled' : ''}>${icon(ic)}${label}</button>` : '');
  const main = [btn(COVER.open, e.access ? `data-act="ask-garage-open" data-id="${id}"` : `data-act="cover" data-id="${id}" data-v="open"`, 'upload', 'Open', e.state === 'open' && (e.position == null || e.position >= 100)),
    btn(COVER.stop, `data-act="cover" data-id="${id}" data-v="stop"`, 'stop', 'Stop'), btn(COVER.close, `data-act="cover" data-id="${id}" data-v="close"`, 'download', 'Close', e.state === 'closed')].join('');
  const tilt = [btn(COVER.tiltOpen, `data-act="cover-tilt" data-id="${id}" data-v="open"`, 'sun', 'Open slats'), btn(COVER.tiltStop, `data-act="cover-tilt" data-id="${id}" data-v="stop"`, 'stop', 'Stop'), btn(COVER.tiltClose, `data-act="cover-tilt" data-id="${id}" data-v="close"`, 'moon', 'Close slats')].join('');
  return `<div class="sheet-h"><span class="iconbtn" style="background:var(--track)">${entityIcon(e)}</span><div><h2>${esc(e.name)}</h2><span>${esc(room)}${room ? ' \u00b7 ' : ''}${esc(coverStatus(e))}</span></div><span class="end">${closeX}</span></div>
    <div class="light-detail">
      ${slides ? `<div class="vslider" data-vs="${id}" style="--v:${at / 100};--tglow:150,190,235"><i></i>${icon('blinds')}<span class="val num">${at ? `${Math.round(at)}%` : 'Closed'}</span></div>` : '<div></div>'}
      <div class="lpane">
        <div class="cover-btns">${main || '<p class="hint">Home Assistant offers no open or close for this one.</p>'}</div>
        ${tilt ? `<div class="sect-t">Slats</div><div class="cover-btns">${tilt}</div>` : ''}
        <div class="sheet-actions" style="justify-content:flex-start;flex-wrap:wrap"><button class="btn" data-act="more" data-id="${id}">More settings</button></div>
        ${sharedChips(m, e.id, section, null, locked)}
      </div>
    </div>${ids ? menuIdLine(e.id) : ''}`;
}

/** Things you can do with this particular item, shown first in its hold menu: [act, icon, label, detail, attrs]. */
function itemActions(ctx, id, section) {
  const {m} = ctx, out = [], q = v => esc(v);
  if (id.startsWith('area.')) {
    const roomId = id.slice(5), on = roomDeviceIds(ctx, roomId).some(x => m.entities[x]?.on && ['light', 'fan'].includes(m.entities[x].kind));
    if (section?.startsWith('climate:') && roomSensors(m, roomId).length) out.push(['sensor-history', 'thermo', 'View sensor history', 'Temperature and humidity graphs', `data-room="${q(roomId)}"`]);
    out.push(['open-room', 'grid', 'Open room', 'Lights, fans and media', `data-room="${q(roomId)}"`]);
    if (on) out.push(['room-off', 'power', 'Turn off lights and fans', 'In this room', `data-room="${q(roomId)}"`]);
    return out;
  }
  const e = m.entities[id];
  if (!e) return out;
  const idA = `data-id="${q(id)}"`;
  // Scenes, scripts, toggles, lights and fans can go on this display's Home shortcuts from wherever they're held.
  const inSc = (ctx.p.shortcuts || []).includes(id);
  const sc = section !== 'shortcuts' && (e.kind === 'action' || e.kind === 'light' || e.kind === 'fan' || e.kind === 'switch')
    ? ['shortcut-toggle', 'sparkle', 'On Home\u2019s shortcuts', 'On this display\u2019s Home', idA, inSc] : null;
  if (!e.available) return sc ? [sc] : out;
  const asks = ctx.p.confirmSecurity === false ? '' : 'Asks first';
  if (e.kind === 'action') out.push(e.domain === 'input_boolean' ? ['toggle', 'power', e.on ? 'Turn off' : 'Turn on', '', idA] : ['run', 'sparkle', 'Run now', '', idA]);
  else if (e.kind === 'switch') out.push(['toggle', 'power', e.on ? 'Turn off' : 'Turn on', '', idA]);
  else if (e.kind === 'opening') out.push(['contact-open', 'door', 'What is it on?', `${CONTACT_WORDS[e.where][0]} now`, idA]);
  else if (e.kind === 'light') {
    if (e.hue) out.push(['color', 'brush', 'Color & effects', '', idA]);
    if (e.dimmable || e.color) out.push(['light-sheet', 'sun', e.hue ? 'Brightness' : 'Brightness & white', '', idA]);
    out.push(['toggle', 'power', e.on ? 'Turn off' : 'Turn on', '', idA]);
  }
  else if (e.kind === 'fan') {
    if (e.speeds || e.presets?.length || e.oscillating != null || e.direction) out.push(['fan-sheet', 'fan', 'Speed & settings', '', idA]);
    out.push(['toggle', 'power', e.on ? 'Turn off' : 'Turn on', '', idA]);
  }
  else if (e.kind === 'media') {
    const off = e.state === 'off' || e.state === 'standby';
    if (section === 'home-media') out.push(['home-change', 'swap', 'Change media player', 'Show another speaker or TV here', idA]);
    if (!off && e.features & (MP.pause | MP.play)) out.push(['media', e.state === 'playing' ? 'pause' : 'play', e.state === 'playing' ? 'Pause' : 'Play', '', `${idA} data-cmd="toggle"`]);
    if (browseSources(e).length) out.push(['browse', 'library', 'Browse media', `Play something on ${e.name}`, idA]);
    if (off && e.features & MP.on) out.push(['mpower', 'power', 'Turn on', '', `${idA} data-v="on"`]);
    if (!off && e.features & MP.off) out.push(['mpower', 'power', 'Turn off', '', `${idA} data-v="off"`]);
    if (volumeChoices(m, e).length) out.push(['volume-from-open', 'vol', 'Volume from', e.volumeFrom ? m.entities[e.volumeFrom].name : 'Its own', idA]);
    if (section !== 'home-media') {
      const onHome = homePlayers(ctx).ids.includes(id);
      out.push(['home-player-toggle', 'home', 'Show on Home', 'On this display\u2019s Home', idA, onHome]);
    }
  } else if (e.kind === 'lock' && !e.jammed && e.locked != null) out.push(e.locked ? ['ask-unlock', 'unlock', 'Unlock', asks, idA] : ['lock', 'lock', 'Lock', '', idA]);
  else if (e.kind === 'cover') out.push(e.state === 'closed' ? ['ask-garage-open', 'garage', 'Open', asks, idA] : ['garage-close', 'garage', 'Close', '', idA]);
  else if (e.kind === 'camera') {
    out.push(['more', 'camera', 'Watch live video', 'Full screen', idA]);
    if (section === 'cameras') {
      const live = (ctx.p.liveCameras || []).includes(id);
      out.push(['cam-live', 'camera', 'Live view', 'Moving picture on this display \u00b7 off shows a snapshot', idA, live]);
    }
    const first = arranged(ctx.p, 'cameras', m.cameras.filter(c => m.entities[c]?.available))[0];
    if (section === 'cameras' && first !== id) out.push(['cam-primary', 'grid', 'Make main view', 'Show it large at the top', idA]);
    if (section === 'cameras' && m.cameras.some(c => c !== id && m.entities[c]?.available)) out.push(['cam-change', 'swap', 'Change camera', 'Show another one in this spot', idA]);
  }
  if (sc) out.push(sc);
  return out;
}

/**
 * The shared press-and-hold menu: what this item can do, then Rename (this display only), Move and Hide
 * (within the section it was held in) and Home Assistant's own settings. `s.haName` is HA's own name, shown
 * whenever an alias is set so a renamed item never hides what it really is.
 */
function menuSheet(ctx, s) {
  const {m, p} = ctx, id = s.id, isArea = id.startsWith('area.');
  const sensor = !isArea && !m.entities[id] ? m.sensors?.[id] || m.readings?.[id] : null;   // a room sensor, held in the history panel
  const e = isArea ? null : m.entities[id] || sensor;
  const alias = p.aliases[id], name = itemName(m, id);
  const roomName = isArea ? '' : m.rooms[e?.room]?.name || '';
  const ic = isArea ? icon(roomIcon(name)) : sensor ? (sensor.kind === 'reading' ? entityIcon(sensor) : icon(sensor.kind === 'humidity' ? 'droplet' : 'thermo')) : e?.kind === 'climate' ? icon('thermo') : entityIcon(e || {id});
  // The real ID at the bottom, for troubleshooting (Settings \u2192 This Device). With it on, an item with no room says so instead of showing its ID twice.
  const foot = p.showIds ? menuIdLine(id) : '';
  const head = `<div class="sheet-h"><span class="iconbtn" style="background:rgba(var(--glow),.2);color:var(--accent)">${ic}</span>
      <div><h2>${esc(alias || name)}</h2><span>${alias ? `Home Assistant name: ${esc(s.haName)}` : esc(isArea ? 'Room' : [roomName, e?.available === false ? 'Offline' : ''].filter(Boolean).join(' \u00b7 ') || (foot ? 'No room' : id))}</span></div><span class="end">${closeX}</span></div>`;
  if (s.renaming) {
    return `${head}<div class="sect-t">Name on this display</div>
      <div class="rename"><input class="field" data-alias-input value="${esc(alias || name)}" maxlength="60" placeholder="${esc(s.haName)}" autocomplete="off">
        <button class="btn primary" data-act="alias-save" data-id="${esc(id)}">Save</button></div>
      <p class="hint">Only this display uses this name. Home Assistant isn't changed.${alias ? ` <button class="linkbtn" data-act="alias-reset" data-id="${esc(id)}">Use \u201c${esc(s.haName)}\u201d again</button>` : ''}</p>`;
  }
  // An item's own row: an action, or with a sixth part (on or off) a setting with a switch.
  const row = (act, i, label, sub, attrs = '', on) => (on == null ? `<button class="gn" data-act="${act}" ${attrs}><span class="st" style="background:var(--track)">${icon(i)}</span>${esc(label)}<span>${esc(sub || '')}</span></button>` : menuSwitch(act, i, label, sub, on, attrs));
  const sec = s.section, shortcut = sec === 'shortcuts', homeMedia = sec === 'home-media';
  const own = itemActions(ctx, id, sec).filter(a => !p.locked || !isLockedAct(a[0]));
  const details = e && !own.some(a => a[0] === 'more') ? row('more', 'settings', e.kind === 'opening' || e.kind === 'safety' || sensor ? 'History & details' : 'More settings', 'Home Assistant', `data-id="${esc(id)}"`) : '';
  // Interface lock: what the thing can do, and nothing that changes the dashboard.
  if (p.locked) return `${head}<div class="actions-list">${own.map(a => row(...a)).join('')}${details}</div><p class="hint">${icon('lock')} Interface lock is on, so this can\u2019t be renamed, moved or hidden. Turn it off in Settings.</p>${foot}`;
  return `${head}<div class="actions-list">
    ${own.map(a => row(...a)).join('')}${own.length ? '<div class="menu-gap"></div>' : ''}
    ${row('rename', 'pencil', 'Rename', alias ? 'Alias set \u00b7 this display only' : 'On this display only', `data-id="${esc(id)}"`)}
    ${!isArea && PLACEABLE.has(id.split('.')[0]) ? row('place-open', 'home', 'Move to another room', roomName ? `Now in ${roomName}` : 'Choose its room', `data-id="${esc(id)}"`) : ''}
    ${sec === 'thermostats' ? row('page-arrange', 'grip', 'Move', 'Adjust the Climate page', 'data-v="climate"') : sec && !(homeMedia && homePlayers(ctx).ids.length < 2) ? row('move', 'grip', 'Move', `Rearrange ${shortcut ? 'shortcuts' : sectionLabel(m, sec)}`, `data-sec="${esc(sec)}"`) : ''}
    ${shortcut ? row('add-sc', 'plus', 'Add more shortcuts', 'Scripts, scenes, lights & more') : ''}
    ${sec ? row('hide-item', 'eyeoff', shortcut ? 'Remove from shortcuts' : homeMedia ? 'Remove from Home' : 'Hide', shortcut || homeMedia ? shortcut ? 'You can add it again' : 'Add it back with + Add' : sec === 'players' ? 'Everywhere on this display' : sec.startsWith('sensors:') ? 'And leave it out of the room\u2019s reading' : `From ${sectionLabel(m, sec)} on this display`, `data-sec="${esc(sec)}" data-id="${esc(id)}"`) : ''}
    ${details}
  </div>${foot}`;
}

const ROOM_PLAYERS = 3;   // a room panel folds the rest away

/**
 * A room's full panel: Lights, then Fans, then Scenes and Media (the speakers and TVs on in Settings \u2192 Media), each under its own heading. Lights and fans
 * keep this display's order and hiding (the same section as the room's tiles on Home).
 */
function roomSheet(ctx, roomId, {showOffline = false, showPlayers = false} = {}) {
  const {m} = ctx, R = m.rooms[roomId];
  if (!R) return '';
  const sec = `room:${roomId}`, ids = roomDeviceIds(ctx, roomId, true);
  const lights = ids.filter(id => m.entities[id].kind === 'light'), fans = ids.filter(id => m.entities[id].kind === 'fan');
  const switches = ids.filter(id => m.entities[id].kind === 'switch'), covers = ids.filter(id => m.entities[id].kind === 'cover');
  const switchesOn = switches.filter(id => m.entities[id].on).length, coversOpen = covers.filter(id => ['open', 'opening'].includes(m.entities[id].state)).length;
  const lines = arranged(ctx.p, sec, (R.readings || []).filter(id => m.readings[id]));
  const real = lights.map(id => m.entities[id]).filter(e => !e.members);
  const lightsOn = real.filter(e => e.on).length, fansOn = fans.filter(id => m.entities[id].on).length;
  const players = roomPlayersOn(ctx.p, m, roomId), few = players.length > ROOM_PLAYERS + 1 && !showPlayers ? players.slice(0, ROOM_PLAYERS) : players;
  const scenes = arranged(ctx.p, `scenes:${roomId}`, (R.scenes || []).filter(id => m.entities[id])).length || ctx.arrange === `scenes:${roomId}` ? sceneChips(ctx, roomId) : '';
  const anyOn = lightsOn + fansOn > 0;
  const cols = n => (n > 2 ? 3 : 2);
  // Offline devices fold away behind "N offline" (all show while arranging), so working ones stay on top.
  const arranging = ctx.arrange === sec;
  const group = (title, sub, list) => {
    const off = list.filter(id => !m.entities[id].available), fold = !arranging && off.length > 1;
    const shown = fold && !showOffline ? list.filter(id => m.entities[id].available) : list;
    return `<div class="rs-group" data-key="rs-${title}"><div class="sect-t">${title}<span class="n">${esc(sub)}</span></div>
    ${shown.length ? `<div class="tiles" ${sectionAttr(sec)} style="grid-template-columns:repeat(${cols(list.length)},1fr)">${roomTiles(ctx, roomId, shown).join('')}</div>` : ''}
    ${fold ? `<button class="chip ghost more-off" data-act="room-offline" aria-expanded="${showOffline}">${icon(showOffline ? 'minus' : 'plus')}${showOffline ? 'Hide' : 'Show'} ${off.length} offline</button>` : ''}</div>`;
  };
  const own = R.lights.length + R.fans.length + (R.switches || []).length + (R.covers || []).filter(id => !m.entities[id].access).length;
  const nothing = !ids.length && !lines.length ? `<div class="empty">${own ? 'Everything here is hidden on this display.' : 'No lights, fans, switches or shades in this room.'}</div>` : '';
  const status = [lightsOn ? `${lightsOn} light${lightsOn === 1 ? '' : 's'} on` : '', fansOn ? `${fansOn} fan${fansOn === 1 ? '' : 's'} on` : '', switchesOn ? `${switchesOn} switch${switchesOn === 1 ? '' : 'es'} on` : '', coversOpen ? `${coversOpen} open` : ''].filter(Boolean).join(' \u00b7 ') || 'Everything is off';
  // The room's readings sit at the right of the title line: temperature at the title's size, humidity under it.
  // Each opens that reading's history graph.
  const rd = (kind, v, text, cls) => `<button class="${cls}" data-act="sensor-history" data-room="${esc(roomId)}" data-kind="${kind}" aria-label="${kind === 'humidity' ? 'Humidity' : 'Temperature'} ${esc(v)}: show history">${esc(text)}</button>`;
  const tv = `${Math.round(R.temperature)}\u00b0`, hv = `${Math.round(R.humidity)}%`;
  const reads = R.temperature != null || R.humidity != null ? `<div class="rs-read">${R.temperature != null ? rd('temperature', tv, tv, 'rs-t num') : ''}${R.humidity != null ? rd('humidity', hv, `${hv} humidity`, 'rs-h') : ''}</div>` : '';
  return `<div class="sheet-h"><span class="iconbtn" style="background:var(--track)">${icon(roomIcon(R.name))}</span><div class="rs-title"><h2>${esc(R.name)}</h2><span>${esc(status)}</span></div>${reads}<span class="end" style="display:flex;gap:8px">${anyOn ? `<button class="chip rs-off" data-act="room-off" data-room="${esc(roomId)}" aria-label="Turn off the lights and fans" title="Lights and fans">${icon('power')}<span class="lbl">All off</span></button>` : ''}${closeX}</span></div>
    <div class="room-panel">
      ${lights.length ? group('Lights', real.length ? `${lightsOn} of ${real.length} on` : '', lights) : ''}
      ${fans.length ? group('Fans', fansOn ? `${fansOn} on` : 'Off', fans) : ''}
      ${switches.length ? group('Switches', switchesOn ? `${switchesOn} on` : 'Off', switches) : ''}
      ${covers.length ? group('Shades & covers', coversOpen ? `${coversOpen} open` : 'Closed', covers) : ''}
      ${nothing}
      ${lines.length ? `<div class="rs-group" data-key="rs-lines"><div class="sect-t">Sensors</div><div class="rs-lines" ${sectionAttr(sec)}>${lines.map(id => { const x = m.readings[id], b = itemBits(ctx, sec, id); return `<button class="page-row${x.lit ? ' lit' : ''}${b.cls}" ${b.on ? '' : `data-act="more" data-id="${esc(id)}"`} ${b.attrs} data-key="rl-${esc(id)}${b.on ? '-mv' : ''}">${b.badge}<span class="ic">${entityIcon(x)}</span><b>${esc(x.name)}</b><small class="num">${esc(x.text)}</small>${rowId(id, ctx.p.showIds)}</button>`; }).join('')}</div></div>` : ''}
      ${scenes ? `<div class="rs-group" data-key="rs-scenes"><div class="sect-t">Scenes</div>${scenes}</div>` : ''}
      ${players.length ? `<div class="rs-group rs-media" data-key="rs-media"><div class="sect-t">Media</div>${few.map(e => playerRow(e, ctx, {hold: `data-hold="${esc(e.id)}" data-sec="players"`, multi: players.length > 1})).join('')}
        ${players.length > ROOM_PLAYERS + 1 ? `<button class="chip ghost more-off" data-act="room-players" aria-expanded="${showPlayers}">${icon(showPlayers ? 'minus' : 'plus')}${showPlayers ? 'Show fewer' : `Show ${players.length - few.length} more`}</button>` : ''}</div>` : ''}
    </div>`;
}

/** "Are you sure?" for things that open the house up: unlocking, opening the garage, disarming or arming (see sensitiveAction). */
function confirmSheet({title, detail, ok, ic = 'alert'}) {
  return `<div class="sheet-h"><span class="iconbtn" style="background:color-mix(in srgb,var(--warn) 18%,transparent);color:var(--warn)">${icon(ic)}</span><div><h2>${esc(title)}</h2><span>${esc(detail || '')}</span></div><span class="end">${closeX}</span></div>
    <div class="sheet-actions"><button class="btn" data-act="close-sheet">Cancel</button><button class="btn primary" data-act="confirm">${esc(ok)}</button></div>`;
}

/**
 * Why the Home microphone button is unavailable on this display, and what's needed. If the switch turns up while
 * the panel is open, it says so and offers the toggle there.
 */
function micSheet(mic) {
  const na = mic.status === 'unavailable';
  const head = `<div class="sheet-h"><span class="iconbtn vmic ${micClass(mic)}">${icon(mic.status === 'live' ? 'mic' : 'micoff')}</span><div><h2>${na ? 'Microphone unavailable' : mic.status === 'live' ? 'Microphone on' : 'Microphone muted'}</h2><span>${esc(na ? mic.why : 'This display can control its voice assistant now.')}</span></div><span class="end">${closeX}</span></div>`;
  return na ? `${head}${mic.fix ? `<p class="fix">${esc(mic.fix)}</p>` : ''}<div class="sheet-actions"><button class="btn" data-act="close-sheet">OK</button></div>`
    : `${head}<div class="sheet-actions"><button class="btn" data-act="close-sheet">Close</button><button class="btn primary" data-act="mic">${mic.status === 'live' ? 'Mute microphone' : 'Unmute microphone'}</button></div>`;
}

function alertsSheet(issues) {
  return `<div class="sheet-h"><span class="iconbtn" style="background:color-mix(in srgb,var(--warn) 18%,transparent);color:var(--warn)">${icon('alert')}</span><div><h2>Needs attention</h2><span>${issues.length} item${issues.length === 1 ? '' : 's'}</span></div><span class="end">${closeX}</span></div>
    <div class="status">${issues.map(alertRow).join('') || '<div class="empty">All clear.</div>'}</div>`;
}

const PICKER_GROUPS = ['Scripts', 'Scenes', 'Toggles', 'Lights', 'Switches', 'Buttons', 'Device buttons'];

/**
 * The shortcut picker. The list part is re-rendered on its own while typing in the search box. `pick` adapts it for another
 * list (Clock Mode's quick actions): its title, its count and an entry of its own to put first.
 */
function pickerSheet(m, chosen, group, query, pick = null, ids = false) {
  const counts = Object.fromEntries(PICKER_GROUPS.map(g => [g, pickerItems(m, g, '').length]));
  return `<div class="sheet-h"><span class="iconbtn" style="background:rgba(var(--glow),.2);color:var(--accent)">${icon('plus')}</span><div><h2>${pick ? esc(pick.title) : 'Add shortcuts'}</h2><span>${pick ? pick.note : `<b>${chosen.length}</b> on this display`}</span></div><span class="end"><button class="btn primary" data-act="close-sheet" style="height:44px">Done</button></span></div>
    <div class="picker-top"><div class="seg picker-tabs" style="margin:0">${PICKER_GROUPS.filter(g => counts[g]).map(g => `<button data-act="pgroup" data-g="${esc(g)}" aria-pressed="${g === group}">${esc(g === 'Device buttons' ? 'More' : g)} <span style="opacity:.5">${counts[g]}</span></button>`).join('')}</div>
      <label class="search">${icon('search')}<input data-picker-search type="search" placeholder="Search all" value="${esc(query)}"></label></div>
    <div class="picker" data-picker-list>${query ? '' : pick?.lead || ''}${pickerList(m, chosen, group, query, ids)}</div>`;
}

function pickerList(m, chosen, group, query, ids = false) {
  const items = pickerItems(m, query ? null : group, query);
  if (!items.length) return `<div class="empty">${query ? 'Nothing matches.' : 'Nothing here.'}</div>`;
  return items.map(e => {
    const on = chosen.includes(e.id);
    return `<button class="pick ${on ? 'sel' : ''}" data-act="pick" data-id="${esc(e.id)}"><span class="ic">${entityIcon(e)}</span><span style="min-width:0"><b>${esc(e.name)}</b><small>${esc(e.kind === 'light' ? (m.rooms[e.room]?.name || 'Light') : query ? `${e.group} \u00b7 ${e.id}` : e.id)}</small></span>${e.kind === 'light' && !query ? rowId(e.id, ids) : ''}<span class="st">${on ? icon('check') : ''}</span></button>`;
  }).join('');
}

function pickerItems(m, group, query) {
  const q = (query || '').trim().toLowerCase();
  const lights = Object.values(m.entities).filter(e => e.kind === 'light').sort((a, b) => a.name.localeCompare(b.name));
  const roomOf = e => (e.kind === 'light' && m.rooms[e.room] ? `${m.rooms[e.room].name} ` : '');
  const named = e => e && {...e, name: e.kind === 'light' ? e.name : e.fullName || e.name};
  return [...m.shortcuts.map(id => named(m.entities[id])), ...lights, ...(m.switches || []).map(id => named(m.entities[id])), ...m.deviceButtons.map(id => named(m.entities[id]))].filter(e => e
    && (!group || (e.kind === 'light' ? group === 'Lights' : e.group === group))
    && (!q || `${roomOf(e)}${e.name}`.toLowerCase().includes(q) || e.id.includes(q)));
}

// \u2500\u2500 src/ui/backup.js
// Settings \u2192 Backup & Reset: its cards, the two reset prompts, and the export and import panels.



const backupClose = `<button class="iconbtn" data-act="close-sheet" aria-label="Close">${icon('x')}</button>`;
const backupHead = (ic, title, sub, warn = false) => `<div class="sheet-h"><span class="iconbtn" style="${warn ? 'background:color-mix(in srgb,var(--warn) 18%,transparent);color:var(--warn)' : 'background:rgba(var(--glow),.2);color:var(--accent)'}">${icon(ic)}</span><div><h2>${title}</h2>${sub ? `<span>${sub}</span>` : ''}</div><span class="end">${backupClose}</span></div>`;
const fileDate = t => (t ? new Date(t).toLocaleDateString('en-US', {month: 'short', day: 'numeric', year: 'numeric'}) : '');
const counted = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

function backupCard() {
  const row = (act, ic, label, sub, cls = '') => `<button class="gn ${cls}" data-act="${act}"><span class="st" style="background:var(--track)">${icon(ic)}</span><span class="bk"><b>${label}</b><small>${sub}</small></span></button>`;
  const card = (title, rows) => `<section class="card">
        <div class="card-h"><h3>${title}</h3></div>
        <div class="actions-list backup-list">${rows}</div>
      </section>`;
  return card('Refresh', row('refresh-page', 'refresh', 'Refresh Dashboard', 'Reloads the page with the latest version \u00b7 keeps your settings'))
    + card('Backup', row('export-open', 'download', 'Export Dashboard Settings', 'Saves this display\u2019s settings to a file')
      + row('import-open', 'upload', 'Import Dashboard Settings', 'Replaces this display\u2019s settings with a saved file'))
    + card('Reset', row('reset-ask', 'alert', 'Reset Dashboard to Factory Settings', 'Erases this display\u2019s settings and starts setup again', 'danger'));
}

/** The two reset prompts. They never depend on Settings \u2192 Security \u2192 Confirm sensitive security actions. */
function resetSheet(s) {
  return s.step === 2
    ? `${backupHead('alert', 'Erase this device\u2019s settings?', '', true)}
    <p class="fix">This permanently erases this device\u2019s PG Dash customizations, including its theme, shortcuts, names, order and hidden items. It can\u2019t be undone, and you\u2019ll need to go through first-run setup again. Home Assistant and your other displays aren\u2019t changed.</p>
    <div class="sheet-actions" data-key="reset-2"><button class="btn" data-act="close-sheet">Cancel</button><button class="btn danger" data-act="reset-do" ${s.busy ? 'disabled' : ''}>${s.busy ? 'Resetting\u2026' : 'Reset Dashboard'}</button></div>`
    : `${backupHead('alert', 'Are you sure?', 'This resets PG Dash on this device to its factory settings.', true)}
    <p class="fix">To keep a copy of how it\u2019s set up now, cancel and choose Export Dashboard Settings first.</p>
    <div class="sheet-actions" data-key="reset-1"><button class="btn" data-act="close-sheet">Cancel</button><button class="btn primary" data-act="reset-next">Continue</button></div>`;
}

/** `can`: {save, share} says what this browser can do with a file. */
function exportSheet(s, {displays, own, can}) {
  const list = Object.values(displays).sort((a, b) => (b.id === own) - (a.id === own) || a.name.localeCompare(b.name));
  return `${backupHead('download', 'Export Dashboard Settings', 'Theme, rooms, names, order, hidden items, shortcuts and pages')}
    ${list.length > 1 ? `<div class="set-row"><div><b>Display</b><span>Any display that uses this Home Assistant account</span></div><select class="field" data-export-id aria-label="Display to export">${list.map(p => `<option value="${esc(p.id)}" ${p.id === s.id ? 'selected' : ''}>${esc(p.name)}${p.id === own ? ' (this one)' : ''}</option>`).join('')}</select></div>` : ''}
    <p class="fix">The file lists names of your rooms, devices and people. It has no passwords, PINs or sign-in details.</p>
    ${can.save ? '' : `<p class="fix"><b>Kiosk Satellite can\u2019t save files from a page.</b> Open PG Dash on a phone or computer with the same Home Assistant account, and export this display from there. Or copy the settings as text here.</p>`}
    <div class="sheet-actions"><button class="btn" data-act="export-copy">Copy as text</button>${can.share ? '<button class="btn" data-act="export-share">Share</button>' : ''}${can.save ? `<button class="btn primary" data-act="export-save">${icon('download')}Save file</button>` : ''}</div>`;
}

const SETTING_WORDS = {dock: 'navigation position (upright)', dockWide: 'navigation position (landscape)', dockPhone: 'navigation position (phone)', defaultPage: 'default page', idleHome: 'return time', skin: 'theme', theme: 'mode', accent: 'accent', tint: 'background', alarm: 'alarm clock', alarmPanel: 'alarm panel', person: 'primary user', layout: 'layout', motion: 'background motion'};

/** Choosing a file, then what it would change. `plan` is planImport()'s answer for the file in `s.file`; `skins` and `layouts` name the themes and layouts. */
function importSheet(s, {m, p, plan, skins, layouts}) {
  if (!s.file) return `${backupHead('upload', 'Import Dashboard Settings', 'From a file exported on this or another device')}
    <p class="fix">Importing <b>replaces this display\u2019s own customization</b>. You\u2019ll see what\u2019s in the file before anything changes.</p>
    ${s.error ? `<div class="alert bad import-error" role="alert"><span class="ic">${icon('alert')}</span><div><b>${esc(s.error)}</b><span>Your current settings haven\u2019t changed.</span></div></div>` : ''}
    ${s.paste ? `<textarea class="field import-text" data-import-text placeholder="Paste the copied settings here" aria-label="Settings as text" spellcheck="false" autocomplete="off"></textarea>` : ''}
    <div class="sheet-actions"><button class="btn ${s.paste ? 'primary' : ''}" data-act="${s.paste ? 'import-text' : 'import-paste'}">${s.paste ? 'Use this text' : 'Paste text'}</button><button class="btn ${s.paste ? '' : 'primary'}" data-act="import-file">${icon('upload')}Choose file</button></div>`;
  const d = s.file.device, q = plan.profile, hiddenCount = Object.values(q.hidden).reduce((n, ids) => n + ids.length, 0);
  const z = sizeInfo(d.os, d.deviceSize), from = [OS_NAMES[d.os], TYPE_NAMES[d.deviceType], z?.label].filter(Boolean).join(' \u00b7 ');
  const notes = [
    plan.missing ? `${counted(plan.missing, 'item isn\u2019t', 'items aren\u2019t')} in this Home Assistant and will be left out.` : '',
    plan.unsupported.length ? `Not available in this version, so this display keeps its own: ${plan.unsupported.map(k => SETTING_WORDS[k]).join(', ')}.` : '',
    p.confirmSecurity && !q.confirmSecurity ? 'Confirmations are off in this file: unlocking and opening won\u2019t ask \u201cAre you sure?\u201d.' : '',
  ].filter(Boolean);
  const row = (a, b) => `<div><span>${a}</span><b>${esc(b)}</b></div>`;
  return `${backupHead('upload', `Import \u201c${esc(s.file.settings.name || 'these settings')}\u201d?`, esc([from, fileDate(s.file.exportedAt)].filter(Boolean).join(' \u00b7 ')))}
    <div class="import-sum">
      ${row('Theme', skins[q.skin]?.[0] || q.skin)}${row('Home room', m.rooms[q.room]?.name || 'None')}
      ${row('Shortcuts', String(q.shortcuts.length))}${row('Renamed items', String(Object.keys(q.aliases).length))}${row('Hidden items', String(hiddenCount))}${row('Pages', String(q.services.length + 1))}
    </div>
    ${notes.map(n => `<p class="hint import-note">${icon('alert')}<span>${n}</span></p>`).join('')}
    ${d.layout ? `<div class="set-row"><div><b>Layout and motion</b><span>${s.fit ? `From the file: ${layouts[d.layout] || 'Auto'}${d.animations === false ? ', animations off' : ''}` : `This display keeps its own: ${layouts[p.layout] || 'Auto'}`}</span></div>
      <div class="seg" role="group" aria-label="Layout and motion"><button data-act="import-fit" data-v="" aria-pressed="${!s.fit}">Keep</button><button data-act="import-fit" data-v="1" aria-pressed="${!!s.fit}">Use file\u2019s</button></div></div>` : ''}
    <p class="fix"><b>This replaces this display\u2019s own customization.</b> Its system, device type and size stay as they are.</p>
    <div class="sheet-actions"><button class="btn" data-act="close-sheet">Cancel</button><button class="btn primary" data-act="import-do" ${s.busy ? 'disabled' : ''}>${s.busy ? 'Importing\u2026' : 'Import'}</button></div>`;
}

// \u2500\u2500 src/ui/climate.js
// Climate: each thermostat as a dial with its setpoints and modes, and every room's temperature.








const MODE_INFO = {heat_cool: ['Auto', 'sparkle'], auto: ['Auto', 'sparkle'], heat: ['Heat', 'flame'], cool: ['Cool', 'snow'],
  off: ['Off', 'power'], fan_only: ['Fan', 'fan'], dry: ['Dry', 'droplet']};
const ACTION_INFO = {heating: ['Heating', 'var(--heat)'], preheating: ['Preheating', 'var(--heat)'], cooling: ['Cooling', 'var(--cool)'], fan: ['Fan running', 'var(--ink2)'],
  idle: ['Idle', 'var(--ink2)'], drying: ['Drying', 'var(--ink2)'], off: ['Off', 'var(--ink3)']};
const tnum = v => (v == null ? '\u2013' : Number.isInteger(v) ? String(v) : v.toFixed(1));
const isRange = e => e.mode === 'heat_cool' || e.mode === 'auto';

/** "Upstairs Thermostat" \u2192 "Upstairs"; a name given on this display shows as typed. */
const shortName = (e, alias) => alias || e.name.replace(/\s*thermostat$/i, '') || e.name;

/** The SVG dial: the track, the setpoint arc, and a dot for the room's current temperature. */
function dial(e) {
  const marks = tempMarks(e.unit);
  const R = 118, cx = 150, cy = 150, a0 = 135, sweep = 270;
  const vals = [e.current, e.low, e.high, e.target].filter(v => v != null);
  const min = Math.min(marks.lo, ...vals.map(v => Math.floor(v - 3))), max = Math.max(marks.hi, ...vals.map(v => Math.ceil(v + 3)));
  const ang = v => a0 + (Math.min(max, Math.max(min, v)) - min) / (max - min) * sweep;
  const pt = a => [cx + R * Math.cos(a * Math.PI / 180), cy + R * Math.sin(a * Math.PI / 180)];
  const arc = (s, t) => { const [x1, y1] = pt(s), [x2, y2] = pt(t); return `M${x1.toFixed(1)} ${y1.toFixed(1)} A${R} ${R} 0 ${t - s > 180 ? 1 : 0} 1 ${x2.toFixed(1)} ${y2.toFixed(1)}`; };
  const ticks = Array.from({length: 61}, (_, i) => {
    const a = (a0 + i * sweep / 60) * Math.PI / 180, r1 = R - 22, r2 = R - (i % 5 ? 16 : 12);
    return `<line x1="${(cx + r1 * Math.cos(a)).toFixed(1)}" y1="${(cy + r1 * Math.sin(a)).toFixed(1)}" x2="${(cx + r2 * Math.cos(a)).toFixed(1)}" y2="${(cy + r2 * Math.sin(a)).toFixed(1)}" stroke="currentColor" stroke-opacity="${i % 5 ? .15 : .3}" stroke-width="1.5"/>`;
  }).join('');
  const on = e.available && e.mode !== 'off';
  const gid = `g-${e.id.replace(/\W/g, '')}`;
  let seg = '';
  if (on && isRange(e) && e.low != null && e.high != null) seg = `<path d="${arc(ang(e.low), ang(e.high))}" stroke="url(#${gid})" stroke-width="14" fill="none" stroke-linecap="round"/>`;
  else if (on && e.mode === 'heat' && e.target != null) seg = `<path d="${arc(a0, ang(e.target))}" stroke="var(--heat)" stroke-width="14" fill="none" stroke-linecap="round"/>`;
  else if (on && e.mode === 'cool' && e.target != null) seg = `<path d="${arc(ang(e.target), a0 + sweep)}" stroke="var(--cool)" stroke-width="14" fill="none" stroke-linecap="round"/>`;
  const knob = (v, col) => { if (v == null) return ''; const [x, y] = pt(ang(v)); return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="13" fill="var(--glass-solid)" stroke="${col}" stroke-width="4"/>`; };
  const knobs = !on ? '' : isRange(e) ? knob(e.low, 'var(--heat)') + knob(e.high, 'var(--cool)') : e.mode === 'heat' ? knob(e.target, 'var(--heat)') : e.mode === 'cool' ? knob(e.target, 'var(--cool)') : '';
  const cur = e.current != null ? pt(ang(e.current)) : null;
  const act = !e.available ? ['Offline', 'var(--ink3)'] : e.mode === 'off' ? ACTION_INFO.off
    : ACTION_INFO[e.action] || ACTION_INFO[{heat: 'heating', cool: 'cooling'}[e.activity]] || ['', 'var(--ink2)'];
  const lbl = !e.available ? 'Not responding' : isRange(e) ? `Keep ${tnum(e.low)}\u2013${tnum(e.high)}\u00b0` : e.mode === 'heat' ? `Heat to ${tnum(e.target)}\u00b0`
    : e.mode === 'cool' ? `Cool to ${tnum(e.target)}\u00b0` : e.mode === 'off' ? 'System off' : (MODE_INFO[e.mode]?.[0] || e.mode);
  return `<div class="dial"><svg viewBox="0 0 300 300"><defs><linearGradient id="${gid}" x1="0" x2="1"><stop offset="0" stop-color="var(--heat)"/><stop offset="1" stop-color="var(--cool)"/></linearGradient></defs>
    <g style="color:var(--ink)">${ticks}</g><path d="${arc(a0, a0 + sweep)}" stroke="var(--track)" stroke-width="14" fill="none" stroke-linecap="round"/>
    ${seg}${knobs}${cur ? `<circle cx="${cur[0].toFixed(1)}" cy="${cur[1].toFixed(1)}" r="5" fill="var(--ink)"/>` : ''}</svg>
    <div class="center"><div class="act" style="color:${act[1]}">${act[0]}</div><div class="big num">${e.current != null ? `${tnum(e.current)}\u00b0` : '\u2013'}</div><div class="lbl">${esc(lbl)}</div></div></div>`;
}

/** `b` is itemBits(): hold the card (not its buttons) for the menu. */
function thermostatCard(own, b, alias) {
  const e = shownClimate(own);
  const sp = (which, label, cls) => `<div class="sp ${cls}"><button class="iconbtn sm" data-act="bump" data-id="${esc(e.id)}" data-w="${which}" data-d="-1" aria-label="Lower">${icon('minus')}</button>
    <div><span>${label}</span><b class="num">${tnum(e[which])}\u00b0</b></div><button class="iconbtn sm" data-act="bump" data-id="${esc(e.id)}" data-w="${which}" data-d="1" aria-label="Raise">${icon('plus')}</button></div>`;
  const pts = !e.available ? '' : isRange(e) ? sp('low', 'Heat', 'heat') + sp('high', 'Cool', 'cool')
    : e.mode === 'heat' ? sp('target', 'Heat to', 'heat') : e.mode === 'cool' ? sp('target', 'Cool to', 'cool')
    : e.mode === 'off' ? '<div class="sp" style="justify-content:center;color:var(--ink3);min-height:58px">Off</div>' : '';
  const modes = e.modes.filter(md => MODE_INFO[md]);
  // Tinted only while the equipment is really heating or cooling (hvac_action), never for the selected mode alone.
  const act = e.available && e.mode !== 'off' ? e.activity : null;
  return `<section class="card tstat${act ? ` running-${act}` : ''}" ${b.attrs} data-key="ts-${esc(e.id)}">
    <div class="card-h"><h3>${esc(shortName(e, alias))}</h3><span class="sub">${e.humidity != null ? `${Math.round(e.humidity)}% humidity` : 'Thermostat'}</span>
      <span class="end"><button class="iconbtn sm" data-act="more" data-id="${esc(e.id)}" aria-label="More settings">${icon('settings')}</button></span></div>
    ${dial(e)}
    <div class="setpts">${pts}</div>
    ${e.available && modes.length ? `<div class="seg modes">${modes.map(md => `<button data-act="hvac" data-id="${esc(e.id)}" data-v="${md}" aria-pressed="${e.mode === md}">${icon(MODE_INFO[md][1])}${MODE_INFO[md][0]}</button>`).join('')}</div>` : ''}
    ${e.available && e.fanModes.length > 1 && e.fanModes.length <= 4 ? `<div class="fanrow"><span>${icon('fan')}Fan</span><div class="seg">${e.fanModes.map(f => `<button data-act="fanmode" data-id="${esc(e.id)}" data-v="${esc(f)}" aria-pressed="${e.fanMode === f}">${esc(f[0].toUpperCase() + f.slice(1))}</button>`).join('')}</div></div>` : ''}
  </section>`;
}

/**
 * The rooms sidebar, grouped by Home Assistant floor (in floor order), then rooms with no floor under "Other rooms".
 * A room shows if it has a valid temperature or humidity; one whose sensors are all offline, or hidden here, shows as such.
 * Headings appear only when the house has floors. Each floor is an arrange section ("climate:<floor>", or
 * "climate:other"): name order until this display reorders it, minus the rooms it hides.
 */
function roomGroups(m, p = {}) {
  const shown = r => r.temperature != null || r.humidity != null || r.offline?.temperature?.length || r.offline?.humidity?.length || r.aside?.temperature?.length || r.aside?.humidity?.length;
  const byName = (a, b) => a.name.localeCompare(b.name);
  const pick = (sec, ids) => arranged(p, sec, ids.map(id => m.rooms[id]).filter(r => r && shown(r) && canReachRoom(p, r.id)).sort(byName).map(r => `area.${r.id}`))
    .map(a => m.rooms[a.slice(5)]);
  const groups = (m.floors || []).map(f => ({id: f.id, section: `climate:${f.id}`, name: f.name, rooms: pick(`climate:${f.id}`, f.rooms)}));
  const other = m.unassignedRooms || Object.keys(m.rooms).filter(id => !m.rooms[id].floor);
  groups.push({id: 'other', section: 'climate:other', name: groups.length ? 'Other rooms' : '', rooms: pick('climate:other', other)});
  const out = groups.filter(g => g.rooms.length);
  if (out.length === 1 && out[0].id === 'other') out[0].name = '';
  return out;
}

function roomRow(r, lo, hi, b, marks) {
  const hum = r.humidity != null ? `${Math.round(r.humidity)}% humidity` : '';
  // A tap opens the room's sensor history (hold: the menu, which offers it too). Arranging: no tap action.
  const tap = b.on ? '' : ` data-act="sensor-history" data-room="${esc(r.id)}" role="button" aria-label="${esc(r.name)}: sensor history"`;
  const open = cls => `<div class="rt${cls}${b.cls}" ${b.attrs}${tap} data-key="rt-${esc(r.id)}${b.on ? '-mv' : ''}">${b.badge}`;
  const end = text => (b.on ? b.grip : `<b class="num">${text}</b>`);
  if (r.temperature == null) {
    // Humidity only, or a room whose sensors have all stopped reporting: no dot on the bar, no temperature.
    return `${open(hum ? '' : ' off')}<div>${esc(r.name)}<small>${esc(hum || (r.offline?.temperature?.length || r.offline?.humidity?.length ? 'Sensor offline' : 'Sensors hidden'))}</small></div><div class="bar"></div>${end('\u2013')}</div>`;
  }
  const x = ((r.temperature - lo) / Math.max(1, hi - lo) * 100).toFixed(0);
  const col = r.temperature > marks.warm ? 'var(--heat)' : r.temperature < marks.cool ? 'var(--cool)' : 'var(--good)';
  return `${open('')}<div>${esc(r.name)}<small>${hum || '&nbsp;'}</small></div><div class="bar"><i style="--x:${x}%;--c:${col}"></i></div>${end(`${r.temperature.toFixed(1)}\u00b0`)}</div>`;
}

const shownThermostats = (m, p) => arranged(p || {}, 'thermostats', m.climates).map(id => m.entities[id]).filter(Boolean);

/** Climate's blocks: each thermostat, and the rooms' temperatures. */
function climateBlocks({m, p, layout}) {
  const ts = shownThermostats(m, p), ids = ts.map(t => t.id), rooms = roomGroups(m, p).length ? ['card.rooms'] : [];
  const items = {...Object.fromEntries(ts.map(t => [t.id, {name: shortName(t, p?.aliases?.[t.id]), icon: 'thermo', sec: 'thermostats', half: layout?.name !== 'phone'}])), 'card.rooms': {name: 'Rooms', icon: 'grid', px: 320}};
  return {items, std: layout?.name === 'wide' ? padColumns([...dealBlocks(ids, Math.min(ids.length, 3)), ...(rooms.length ? [rooms] : [])], 3) : [[...ids, ...rooms]]};
}

function renderClimate(ctx) {
  const {m, weather} = ctx;
  const ts = shownThermostats(m, ctx.p);
  const groups = roomGroups(m, ctx.p);
  const rooms = groups.flatMap(g => g.rooms);
  const out = weather?.entity?.temperature;
  const sub = [...ts.map(t => `${shortName(t, ctx.p?.aliases?.[t.id])} ${t.current != null ? `${tnum(shownClimate(t).current)}\u00b0` : '\u2013'}`), out != null ? `Outside ${Math.round(out)}\u00b0` : ''].filter(Boolean).join(' \u00b7 ');
  const temps = rooms.map(r => r.temperature).filter(v => v != null);
  const marks = tempMarks(ctx.units?.temp), lo = Math.floor(Math.min(...temps, marks.cool + 1)), hi = Math.ceil(Math.max(...temps, marks.warm + 1));
  const range = temps.length ? `${Math.round(Math.min(...temps))}\u00b0\u2013${Math.round(Math.max(...temps))}\u00b0` : '';
  const roomsCard = rooms.length ? `<section class="card scroll" style="padding-bottom:8px" data-key="roomtemps"><div class="card-h"><h3>Rooms</h3><span class="sub">${range}</span></div>
    <div class="roomtemps">${groups.map(g => `${g.name ? `<div class="rt-floor">${esc(g.name)}</div>` : ''}<div class="rt-group" ${sectionAttr(g.section)}>${g.rooms.map(r => roomRow(r, lo, hi, itemBits(ctx, g.section, `area.${r.id}`, {grip: true}), marks)).join('')}</div>`).join('')}</div></section>` : '';
  if (!ts.length && !rooms.length) return `<div class="view" data-key="climate"><div class="page-h"><h1>Climate</h1></div><div class="empty">${m.climates.length ? `No thermostats or rooms are on for this display. ${settingsLink('show', 'Pages &amp; Rooms')}` : 'No thermostats or temperature sensors found in Home Assistant.'}</div></div>`;
  const cols = `${ts.length ? `repeat(${Math.min(ts.length, 3)},minmax(0,1fr))` : ''}${roomsCard ? ' 320px' : ''}`;
  const tstat = t => thermostatCard(t, itemBits(ctx, 'thermostats', t.id), ctx.p?.aliases?.[t.id]);
  const own = pageGrid(ctx, 'climate', climateBlocks(ctx), 'climate', ids => ids.map(id => (id === 'card.rooms' ? roomsCard : tstat(m.entities[id]))).join(''));
  return `<div class="view" data-key="climate"><div class="page-h"><h1>Climate</h1><span class="sub">${esc(sub)}</span></div>
    ${own || `<div class="climate" style="--cols:${cols}">${ts.map(tstat).join('')}${roomsCard}</div>`}</div>`;
}

// \u2500\u2500 src/ui/media.js
// Media: the chosen speaker or TV large, with transport, volume and power; every player in a list beside it.











const ACTIVITY = {playing: 0, paused: 1, on: 2, idle: 2, buffering: 0, standby: 3, off: 4, unavailable: 5, unknown: 5};
const mmss = s => (s == null ? '' : `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`);

/**
 * Players in list order. Until this display has its own order: playing, paused, on, then off, by name.
 * Once arranged, the saved order holds (so the list doesn't jump around when something starts playing).
 */
function playerOrder(m, p) {
  const natural = (p ? playersOn(p, m) : m.players).map(id => m.entities[id])
    .sort((a, b) => ((ACTIVITY[a.state] ?? 2) - (ACTIVITY[b.state] ?? 2)) || a.name.localeCompare(b.name)).map(e => e.id);
  return (p ? arranged(p, 'players', natural) : natural).map(id => m.entities[id]);
}

/** The player to show large: the one picked, else something playing in this display's room, else anything playing. */
function pickPlayer(m, selected, roomId, p) {
  const list = playerOrder(m, p), picked = list.find(e => e.id === selected);
  if (picked) return picked;
  return list.find(e => e.room === roomId && e.state === 'playing') || list.find(e => e.state === 'playing')
    || list.find(e => e.room === roomId && e.available && !isOff(e)) || list[0] || null;
}

function artOf(e, hassUrl, cls = 'art') {
  if (e.picture) return `<div class="${cls}" style="background-image:url('${esc(hassUrl(e.picture))}')"></div>`;
  return `<div class="${cls} ph">${icon(e.deviceClass === 'tv' ? 'tv' : 'speaker')}</div>`;
}

/** Shuffle or Repeat: lit while it's on, with what it's set to written underneath. */
const modeButton = (act, e, on, ic, label) => `<button class="mode ${on ? 'on' : ''}" data-act="media-${act}" data-id="${esc(e.id)}" data-key="md-${act}" aria-pressed="${on}" aria-label="${label}"><span class="iconbtn">${icon(ic)}</span><small>${label}</small></button>`;
/** The player's input, app or sound mode, as a chip that opens the list. */
const pickChip = (e, kind) => (e.ctl[kind] ? `<button class="chip ghost" data-act="media-pick-open" data-id="${esc(e.id)}" data-k="${kind}">${icon(kind === 'sound' ? 'speaker' : 'input')}<span class="pc">${esc(e.ctl[kind].now || (kind === 'sound' ? 'Sound mode' : 'Source'))}</span></button>` : '');

/** Opens the list of speakers to play together with. Not shown when there's nothing it could group with. */
const groupChip = (m, p, e) => (e.group.length || groupable(m, e, playerOrder(m, p)).length ? `<button class="chip ghost ${e.group.length ? 'lit' : ''}" data-act="group-open" data-id="${esc(e.id)}">${icon('group')}${e.group.length ? `${e.group.length} together` : 'Group'}</button>` : '');

/** For a TV without a volume slider of its own: whose volume to show here. Once chosen, it says whose. */
const volumeChip = (m, p, e) => (!p.locked && (e.volumeFrom || volumeControl(e).kind !== 'level') && volumeChoices(m, e).length ? `<button class="chip ghost" data-act="volume-from-open" data-id="${esc(e.id)}">${icon('vol')}<span class="pc">${esc(e.volumeFrom ? `Volume: ${m.entities[e.volumeFrom].name}` : 'Volume from')}</span></button>` : '');

function bigPlayer(e, {hassUrl, now, m, p}) {
  const room = m.rooms[e.room]?.name;
  const head = `<div class="eyebrow">${esc([room, e.name].filter(Boolean).join(' \u00b7 '))}</div>`;
  if (!e.available) return `${head}<div class="bp-empty">${icon('alert')}<div>${esc(e.name)} isn't responding</div></div>`;
  if (isOff(e)) return `${head}<div class="bp-empty">${icon(e.deviceClass === 'tv' ? 'tv' : 'speaker')}<div>${esc(e.name)} is off</div>
    ${e.features & MP.on ? `<button class="btn primary" data-act="mpower" data-id="${esc(e.id)}" data-v="on">${icon('power')}Turn on</button>` : ''}</div>`;
  const prog = mediaProgress(e, now);
  const pos = prog != null ? prog * e.duration : null;
  const ctl = e.ctl, can = bit => !!(ctl.play.features & bit), active = ['playing', 'paused', 'buffering'].includes(e.state);
  return `${e.picture ? `<div class="bg" style="background-image:url('${esc(hassUrl(e.picture))}')"></div>` : ''}${head}
    <div class="bp-top">${artOf(e, hassUrl)}
      <div class="meta"><div class="eyebrow" style="color:var(--accent)">${e.state === 'playing' ? 'Now playing' : e.state === 'paused' ? 'Paused' : 'On'}</div>
        <h2>${esc(e.title || e.app || (e.state === 'playing' ? 'Playing' : 'Nothing playing'))}</h2><div class="artist">${esc(e.title ? e.artist || '' : '')}</div>
        <div class="groups">${e.features & MP.off ? `<button class="chip ghost" data-act="mpower" data-id="${esc(e.id)}" data-v="off">${icon('power')}Turn off</button>` : ''}${active && ctl.stop ? `<button class="chip ghost" data-act="media-stop" data-id="${esc(e.id)}">${icon('stop')}Stop</button>` : ''}${groupChip(m, p, e)}${pickChip(e, 'source')}${pickChip(e, 'sound')}${volumeChip(m, p, e)}${browseSources(e).length ? `<button class="chip ghost" data-act="browse" data-id="${esc(e.id)}">${icon('library')}Browse</button>` : ''}<button class="chip ghost" data-act="more" data-id="${esc(e.id)}">More</button></div></div></div>
    ${prog != null ? `<div class="scrub num"><span>${mmss(pos)}</span>${ctl.seek ? `<div class="hslider seek" data-seek="${esc(e.id)}" data-dur="${e.duration}" style="--v:${prog.toFixed(4)}" role="slider" aria-label="Position" aria-valuemin="0" aria-valuemax="${Math.round(e.duration)}" aria-valuenow="${Math.round(pos)}" aria-valuetext="${mmss(pos)} of ${mmss(e.duration)}"><i></i></div>` : `<div class="prog"><i style="--p:${(prog * 100).toFixed(1)}%"></i></div>`}<span>${mmss(e.duration)}</span></div>` : '<div class="scrub-gap"></div>'}
    <div class="transport">
      ${ctl.shuffle ? modeButton('shuffle', e, ctl.shuffle.on, 'shuffle', ctl.shuffle.on ? 'Shuffle on' : 'Shuffle off') : ''}
      <button class="iconbtn" data-act="media" data-cmd="prev" data-id="${esc(e.id)}" ${can(MP.prev) ? '' : 'disabled'}>${icon('prev')}</button>
      <button class="playbtn" data-act="media" data-cmd="toggle" data-id="${esc(e.id)}" ${can(MP.pause) || can(MP.play) ? '' : 'disabled'}>${icon(e.state === 'playing' ? 'pause' : 'play')}</button>
      <button class="iconbtn" data-act="media" data-cmd="next" data-id="${esc(e.id)}" ${can(MP.next) ? '' : 'disabled'}>${icon('next')}</button>
      ${ctl.repeat ? modeButton('repeat', e, ctl.repeat.mode !== 'off', ctl.repeat.mode === 'one' ? 'repeat1' : 'repeat', {off: 'Repeat off', all: 'Repeat all', one: 'Repeat one'}[ctl.repeat.mode]) : ''}</div>
    <div class="vol">${volumeRow(e, {tapSet: true, big: true, m})}</div>`;
}

/** The full player for one speaker or TV, as a popup: opened from its card on Home or in a room. The same controls as Media's large player. */
function playerSheet(e, ctx) {
  return `<div class="sheet-h"><span class="iconbtn" style="background:var(--track)">${icon(e.deviceClass === 'tv' ? 'tv' : 'speaker')}</span><div><h2>${esc(e.name)}</h2><span>${esc(ctx.m.rooms[e.room]?.name || 'Speakers & TVs')}</span></div><span class="end"><button class="iconbtn" data-act="close-sheet" aria-label="Close">${icon('x')}</button></span></div>
    <div class="bigplayer sheet-player" data-key="sp-${esc(e.id)}">${bigPlayer(e, ctx)}</div>`;
}

/** Media's blocks: the large player, and the list of speakers and TVs. */
function mediaBlocks({layout}) {
  const ids = ['card.player', 'card.players'];
  return {items: {'card.player': {name: 'Large player', icon: 'music', weight: 1.35}, 'card.players': {name: 'Speakers & TVs', icon: 'speaker'}},
    std: isStacked(layout?.name) ? [ids] : padColumns(ids.map(id => [id]), layout?.name === 'wide' ? 3 : 2)};
}

function renderMedia(ctx) {
  const {m, p, selPlayer, hassUrl} = ctx;
  const list = playerOrder(m, p);
  if (!list.length) return `<div class="view" data-key="media"><div class="page-h"><h1>Media</h1></div><div class="empty">${m.players.length ? `No speakers or TVs are on for this display, or their rooms are off. ${settingsLink('media', 'Media')}` : 'No speakers or TVs found in Home Assistant.'}</div></div>`;
  const sel = pickPlayer(m, selPlayer, p.room, p);
  const offline = m.offlinePlayers.filter(id => playerOn(p, m, m.entities[id]) && !list.includes(m.entities[id])).length;
  const playing = list.filter(e => e.state === 'playing').length, on = list.filter(e => e.available && !isOff(e)).length;
  const player = `<section class="card bigplayer" data-key="bp-${esc(sel.id)}">${bigPlayer(sel, ctx)}</section>`;
  const players = `<section class="card scroll" data-key="players"><div class="card-h"><h3>Speakers &amp; TVs</h3></div><div class="players" ${sectionAttr('players')}>
      ${list.map(e => { const b = itemBits(ctx, 'players', e.id, {grip: true}); return `<div role="button" tabindex="0" class="player ${e.id === sel.id ? 'picked' : ''}${b.cls}" ${b.on ? '' : `data-act="sel-player" data-id="${esc(e.id)}"`} ${b.attrs} data-key="pl-${esc(e.id)}${b.on ? '-mv' : ''}">${b.badge}
        ${isOff(e) || !e.available ? `<div class="art off">${icon(e.deviceClass === 'tv' ? 'tv' : 'speaker')}</div>` : artOf(e, hassUrl)}
        <div style="min-width:0"><b>${esc(e.name)}</b><span>${e.state === 'playing' ? '<span class="eq"><i></i><i></i><i></i></span>' : ''}${esc([m.rooms[e.room]?.name, ...(!e.available ? ["Isn't responding"] : isOff(e) ? ['Off'] : [e.title || e.app || (e.state === 'playing' ? 'Playing' : 'On'), e.title ? e.artist : '', e.state === 'paused' ? 'Paused' : '', groupNote(m, e)])].filter(Boolean).join(' \u00b7 '))}</span></div>
        ${b.on ? b.grip : e.available && !isOff(e) && e.ctl.play.features & (MP.pause | MP.play) ? `<span class="iconbtn sm" data-act="media" data-cmd="toggle" data-id="${esc(e.id)}" role="button">${icon(e.state === 'playing' ? 'pause' : 'play')}</span>` : ''}${!b.on && (e.state === 'playing' || e.state === 'buffering') ? volumeRow(e, {labels: true, m}) : ''}</div>`; }).join('')}
    </div></section>`;
  return `<div class="view" data-key="media"><div class="page-h"><h1>Media</h1><span class="sub">${playing} playing \u00b7 ${on} on \u00b7 ${list.length} speakers &amp; TVs${offline ? ` \u00b7 ${offline} offline` : ''}</span></div>
  ${pageGrid(ctx, 'media', mediaBlocks(ctx), 'media', ids => ids.map(id => (id === 'card.player' ? player : players)).join('')) || `<div class="media">${player}${players}</div>`}</div>`;
}

// \u2500\u2500 src/ui/security.js
// Security: camera snapshots, the alarm panel, locks, garage doors, outside doors, inside doors and safety sensors.
// An offline lock or door is "unknown", never "locked" or "closed".









const ALARM_TEXT = {disarmed: 'Disarmed', armed_home: 'Armed home', armed_away: 'Armed away', armed_night: 'Armed night', armed_vacation: 'Armed vacation',
  arming: 'Arming\u2026', pending: 'Entry delay', triggered: 'Triggered!', disarming: 'Disarming\u2026'};
// How long something has been open: "just now", "12 min", "2 h 5 min", "3 d".
const ago = (t, now) => {
  const mins = Math.max(0, Math.floor((now - t) / 6e4));
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins} min`;
  if (mins < 1440) return `${Math.floor(mins / 60)} h${mins % 60 ? ` ${mins % 60} min` : ''}`;
  return `${Math.floor(mins / 1440)} d`;
};

function camTile(e, ctx) {
  const {hassUrl, now, camTick} = ctx, b = itemBits(ctx, 'cameras', e.id);
  const live = (ctx.p.liveCameras || []).includes(e.id);
  const src = e.picture ? `${hassUrl(e.picture)}${e.picture.includes('?') ? '&' : '?'}t=${camTick}` : '';
  return `<button class="cam${b.cls}" ${b.on ? '' : `data-act="more" data-id="${esc(e.id)}"`} ${b.attrs} data-key="cam-${esc(e.id)}${b.on ? '-mv' : ''}">${b.badge}
    <span class="nofeed">${icon('camera')}</span>${src ? `<img class="feed" src="${esc(src)}" alt="" onerror="this.style.visibility='hidden'" onload="this.style.visibility=''">` : ''}
    ${live ? `<span class="cam-stream" data-camera-stream="${esc(e.id)}" data-keep></span>` : ''}
    <span class="ts${live ? ' live' : ''}">${live ? '<i></i>LIVE' : `Snapshot \u00b7 ${timeText(now, ctx.use24)}`}</span>
    <span class="lbl">${esc(e.name)}<small>${live ? 'Live view \u00b7 tap for full screen' : 'Snapshot \u00b7 tap for live video'}</small></span></button>`;
}

// Each row takes `b` = itemBits(): hold for the menu, or a grip to drag while its section is arranged.
// A tap anywhere on a row but its buttons opens the device's history (statehistory.js); not while arranging.
const rowOpen = (cls, e, b, key) => `<div class="lockrow ${cls}${b.cls}" ${b.on ? '' : `data-act="state-history" data-id="${esc(e.id)}" role="button" tabindex="0" aria-label="${esc(`${e.fullName || e.name}: history`)}"`} ${b.attrs} data-key="${key}-${esc(e.id)}${b.on ? '-mv' : ''}">${b.badge}`;
const rowEnd = (b, buttons) => `${b.on ? b.grip : buttons}</div>`;

function lockRow(e, b) {
  if (!e.available) return `${rowOpen('bad', e, b, 'lr')}<span class="ic">${icon('shieldalert')}</span><div><b>${esc(e.fullName)}</b><span>Offline \u00b7 can't confirm it's locked</span></div>${rowEnd(b, `<button class="chip" data-act="more" data-id="${esc(e.id)}">View</button>`)}`;
  if (e.jammed) return `${rowOpen('bad', e, b, 'lr')}<span class="ic">${icon('shieldalert')}</span><div><b>${esc(e.fullName)}</b><span>Jammed \u00b7 check the door</span></div>${rowEnd(b, `<button class="chip" data-act="more" data-id="${esc(e.id)}">View</button>`)}`;
  const busy = e.state === 'locking' || e.state === 'unlocking';
  return `${rowOpen(`${e.locked ? 'ok' : 'bad'} ${busy ? 'busy' : ''}`, e, b, 'lr')}<span class="ic">${icon(e.locked ? 'lock' : 'unlock')}</span>
    <div><b>${esc(e.fullName)}</b><span>${busy ? (e.state === 'locking' ? 'Locking\u2026' : 'Unlocking\u2026') : e.locked ? 'Locked' : 'Unlocked'}</span></div>
    ${rowEnd(b, `<button class="chip ${e.locked ? '' : 'accent'}" data-act="${e.locked ? 'ask-unlock' : 'lock'}" data-id="${esc(e.id)}">${e.locked ? 'Unlock' : 'Lock'}</button>`)}`;
}

function garageRow(e, b) {
  if (!e.available) return `${rowOpen('bad', e, b, 'gr')}<span class="ic">${icon('garage')}</span><div><b>${esc(e.fullName)}</b><span>Offline \u00b7 can't confirm it's closed</span></div>${rowEnd(b, '')}`;
  const open = e.state !== 'closed', moving = e.state === 'opening' || e.state === 'closing';
  return `${rowOpen(`${open ? 'bad' : 'ok'} ${moving ? 'busy' : ''}`, e, b, 'gr')}<span class="ic">${icon('garage')}</span>
    <div><b>${esc(e.fullName)}</b><span>${moving ? (e.state === 'opening' ? 'Opening\u2026' : 'Closing\u2026') : open ? 'Open' : 'Closed'}</span></div>
    ${rowEnd(b, `<button class="chip ${open ? 'accent' : ''}" data-act="${open ? 'garage-close' : 'ask-garage-open'}" data-id="${esc(e.id)}">${open ? 'Close' : 'Open'}</button>`)}`;
}

// Doors and windows: closed is a shut door in green; open is an open door in amber (inside) or red (outside, a way
// into the house) with how long it's been open; offline is gray and never reads as closed.
function openingRow(e, now, b) {
  const inside = e.where === 'inside', open = e.available && e.open;
  const cls = !e.available ? `unknown${inside ? '' : ' bad'}` : open ? `open${inside ? '' : ' bad'}` : 'ok';
  const ic = e.where === 'window' ? 'window' : open ? 'dooropen' : 'door';
  const state = !e.available ? "Offline \u00b7 can't confirm it's closed" : open ? 'Open' : 'Closed';
  const since = open && e.since ? `<span class="open-for" title="Open for ${ago(e.since, now)}">${ago(e.since, now)}</span>` : '';
  return `${rowOpen(`opening ${cls}${inside ? ' inside' : ''}`, e, b, 'op')}<span class="ic">${icon(ic)}</span>
    <div><b>${esc(e.name)}</b><span>${state}</span></div>${rowEnd(b, since)}`;
}

/** A Security list as this display arranges it: `section`'s ids in order, each rendered by `row(e, bits)`. */
function secList(ctx, section, ids, row) {
  const shown = arranged(ctx.p, section, ids);
  return shown.length ? `<div class="locks" ${sectionAttr(section)}>${shown.map(id => row(ctx.m.entities[id], itemBits(ctx, section, id, {grip: true}))).join('')}</div>` : '';
}

const CAMS = 'card.cameras';
const shownCameras = ({m, p}) => arranged(p, 'cameras', m.cameras.filter(id => m.entities[id]?.available)).map(id => m.entities[id]);

/** Security's blocks: the cameras, the summary (with the alarm panel and what needs attention), and each list that has something in it. */
function securityBlocks(ctx) {
  const {m, p, layout} = ctx, {locks, outside, inside, safety} = securityLists(m), cams = shownCameras(ctx).length ? [CAMS] : [];
  const lists = ['card.summary', ...[['locks', locks], ['doors-out', outside], ['doors-in', inside], ['safety', safety]].filter(([sec, ids]) => arranged(p, sec, ids).length).map(([sec]) => `card.${sec}`)];
  return {items: {[CAMS]: {name: 'Cameras', icon: 'camera', weight: 1.55}, 'card.summary': {name: 'Security status', icon: 'shield'}, 'card.locks': {name: 'Locks & garage', icon: 'lock'}, 'card.doors-out': {name: 'Outside doors & windows', icon: 'door'},
    'card.doors-in': {name: 'Inside doors', icon: 'dooropen'}, 'card.safety': {name: 'Smoke, CO & leaks', icon: 'flame'}},
  std: isStacked(layout?.name) ? [[...cams, ...lists]] : padColumns([cams, lists].filter(c => c.length), layout?.name === 'wide' ? 3 : 2)};
}

function renderSecurity(ctx) {
  const {m, issues, now} = ctx;
  const E = id => m.entities[id];
  const cams = shownCameras(ctx);
  // The alarm panel only when this display has chosen one in Settings (Security \u2192 Alarm panel).
  const panel = ctx.p.alarmPanel && m.alarmPanels.includes(ctx.p.alarmPanel) ? E(ctx.p.alarmPanel) : null;
  const {locks: lockIds, outside, inside, safety} = securityLists(m), locks = lockIds.filter(id => E(id).kind === 'lock');
  const insideShown = arranged(ctx.p, 'doors-in', inside).map(E);
  const lockRows = secList(ctx, 'locks', lockIds, (e, b) => (e.kind === 'lock' ? lockRow(e, b) : garageRow(e, b)));
  const outRows = secList(ctx, 'doors-out', outside, (e, b) => openingRow(e, now, b));
  const safeRows = secList(ctx, 'safety', safety, (e, b) => `${rowOpen(e.alarm || !e.available ? 'bad' : 'ok', e, b, 'sf')}<span class="ic">${icon(e.alarm ? 'alert' : 'check')}</span><div><b>${esc(e.fullName)}</b><span>${!e.available ? 'Offline' : e.alarm ? 'Detected!' : 'Clear'}</span></div>${rowEnd(b, '')}`);
  const real = issues.filter(i => !i.key.startsWith('common'));
  const insideOpenCount = insideShown.filter(o => o.open).length;
  const modes = panel ? alarmModes(panel) : [];
  const hero = `<div class="sec-hero"><span class="shield ${real.length ? 'warn' : 'ok'}">${icon(real.length ? 'shieldalert' : 'shield')}</span>
    <div><h2>${real.length ? `${real.length} need${real.length === 1 ? 's' : ''} attention` : 'All secure'}</h2><span>${panel ? `${esc(panel.fullName)} \u00b7 ${esc(ALARM_TEXT[panel.state] || panel.state)}` : `${locks.length} lock${locks.length === 1 ? '' : 's'} \u00b7 ${outside.length} outside door${outside.length === 1 ? '' : 's'}`}</span></div></div>`;
  const panelCtl = panel && panel.available && modes.length > 1
    ? `<div class="seg alarmseg">${modes.map(([st, label]) => `<button data-act="ask-alarm" data-id="${esc(panel.id)}" data-v="${st}" aria-pressed="${panel.state === st}">${esc(label)}</button>`).join('')}</div>` : '';
  const cameras = cams.length ? `<div class="cams" data-n="${cams.length > 5 ? 'many' : cams.length}" data-key="cams" ${sectionAttr('cameras')}>${cams.map(e => camTile(e, ctx)).join('')}</div>` : '';
  const parts = {
    'card.summary': `${hero}${panelCtl}
    ${real.length ? `<div class="status" style="margin-bottom:6px">${real.map(i => `<div class="alert ${i.severity}" data-key="si-${esc(i.key)}"><span class="ic">${icon(i.severity === 'bad' ? 'shieldalert' : 'alert')}</span><div><b>${esc(i.title)}</b><span>${esc(i.detail)}</span></div></div>`).join('')}</div>` : ''}`,
    'card.locks': lockRows ? `<div class="sect-t">Locks &amp; garage</div>${lockRows}` : '',
    'card.doors-out': outRows ? `<div class="sect-t">Outside doors &amp; windows</div>${outRows}` : '',
    'card.doors-in': insideShown.length ? `<div class="sect-t sect-count">Inside doors${insideOpenCount ? ` <span>${insideOpenCount} open</span>` : ''}</div>${secList(ctx, 'doors-in', inside, (e, b) => openingRow(e, now, b))}` : '',
    'card.safety': safeRows ? `<div class="sect-t">Smoke, CO &amp; leaks</div>${safeRows}` : '',
  };
  // Lists that are neighbors share one card, as they all do in the standard layout.
  const listCards = (ids, key) => `<section class="card scroll" data-key="${key}">${ids.map(id => parts[id]).join('\n    ')}</section>`;
  const own = pageGrid(ctx, 'security', securityBlocks(ctx), 'security', ids => cardRuns(ids, id => id === CAMS).map(run => (run[0] === CAMS ? cameras : listCards(run, `sec-${run[0].slice(5)}`))).join(''));
  return `<div class="view" data-key="security"><div class="page-h"><h1>Security</h1><span class="sub">${real.length ? `${real.length} item${real.length > 1 ? 's need' : ' needs'} attention` : 'Everything is secure'}</span></div>
    ${own || `<div class="security ${cams.length ? '' : 'nocams'}">${cameras}${listCards(Object.keys(parts), 'sec-list')}</div>`}</div>`;
}

// \u2500\u2500 src/ui/tasks.js
// Tasks: Home Assistant to-do lists (Local To-do, Shopping list, Todoist, Google Tasks\u2026). Tick, add and clear items.







function dueText(due, now) {
  if (!due) return '';
  const d = new Date(due.length <= 10 ? `${due}T00:00:00` : due);
  if (Number.isNaN(+d)) return '';
  const days = Math.round((new Date(d.getFullYear(), d.getMonth(), d.getDate()) - new Date(now.getFullYear(), now.getMonth(), now.getDate())) / 864e5);
  return days < 0 ? 'Overdue' : days === 0 ? 'Due today' : days === 1 ? 'Due tomorrow' : `Due ${d.toLocaleDateString('en-US', {weekday: 'short', month: 'short', day: 'numeric'})}`;
}

function listCard(e, items, now) {
  const open = (items || []).filter(i => i.status !== 'completed'), done = (items || []).filter(i => i.status === 'completed');
  const canAdd = e.features & TODO.create, canEdit = e.features & TODO.update, canClear = e.features & TODO.remove;
  const row = i => `<button class="task ${i.status === 'completed' ? 'done' : ''}" ${canEdit ? `data-act="todo-tick" data-id="${esc(e.id)}" data-uid="${esc(i.uid)}"` : 'disabled'} data-key="t-${esc(i.uid)}">
    <span class="box">${icon('check')}</span><span><span class="t">${esc(i.summary)}</span>${i.due && i.status !== 'completed' ? `<small>${esc(dueText(i.due, now))}</small>` : ''}</span></button>`;
  return `<section class="card scroll tlist" data-key="tl-${esc(e.id)}"><div class="card-h"><h3>${esc(e.fullName)}</h3><span class="sub">${items ? `${open.length} left` : ''}</span>
      ${canClear && done.length ? `<span class="end"><button class="chip ghost" data-act="todo-clear" data-id="${esc(e.id)}" style="height:30px;padding:0 12px">Clear done</button></span>` : ''}</div>
    ${canAdd ? `<form class="tadd" data-todo-add="${esc(e.id)}"><input class="field" name="item" placeholder="Add an item" autocomplete="off" maxlength="200"><button class="iconbtn sm" aria-label="Add">${icon('plus')}</button></form>` : ''}
    ${!items ? '<div class="empty">Loading\u2026</div>' : !items.length ? '<div class="empty">Nothing on this list.</div>' : open.map(row).join('') + done.map(row).join('')}
  </section>`;
}

const shownLists = (m, p) => arranged(p || {}, 'todos', m.todos).map(id => m.entities[id]).filter(Boolean);

/** Tasks' blocks: each to-do list. */
function tasksBlocks({m, p, layout}) {
  const lists = shownLists(m, p), ids = lists.map(e => e.id);
  return {items: Object.fromEntries(lists.map(e => [e.id, {name: e.fullName, icon: 'tasks', sec: 'todos'}])), std: isStacked(layout?.name) ? [ids] : padColumns(dealBlocks(ids, 3), 3)};
}

function renderTasks(ctx) {
  const {m, p, now, todo} = ctx, lists = shownLists(m, p), list = e => listCard(e, todo[e.id], now);
  if (!lists.length && m.todos.length) return `<div class="view" data-key="tasks"><div class="page-h"><h1>Tasks</h1></div><div class="empty">No to-do lists are on for this display. ${settingsLink('tasks', 'Choose lists')}</div></div>`;
  if (!lists.length) return `<div class="view" data-key="tasks"><div class="page-h"><h1>Tasks</h1><span class="sub">No to-do lists yet</span></div>
    <section class="card tasks-empty"><span class="shield ok">${icon('tasks')}</span><div><h2>Add a to-do list in Home Assistant</h2>
      <p>PG Dash (Next) shows every Home Assistant to-do list here: chores, groceries, anything. To make one, open Home Assistant \u2192 Settings \u2192 Devices &amp; services \u2192 Add integration, and choose <b>Local To-do</b> (or Shopping List, Todoist, Google Tasks\u2026). It appears here on every display.</p></div></section></div>`;
  const left = lists.reduce((n, e) => n + (e.left || 0), 0);
  return `<div class="view" data-key="tasks"><div class="page-h"><h1>Tasks</h1><span class="sub">${left} to do across ${lists.length} list${lists.length > 1 ? 's' : ''}</span></div>
    ${pageGrid(ctx, 'tasks', tasksBlocks(ctx), 'tasks', ids => ids.map(id => list(m.entities[id])).join('')) || `<div class="tasks" style="--n:${Math.min(lists.length, 3)}">${lists.map(list).join('')}</div>`}</div>`;
}

// \u2500\u2500 src/ui/alerts.js
// Alerts: the house status page behind the navigation bell. Smoke, CO and leaks first (never ignorable), then issues
// grouped by room: offline devices, low batteries, a warm fridge or freezer, updates. Repairs, backups and add-on
// updates sit under "Home Assistant". Hold an issue to ignore it on this display; "Ignored issues" brings it back.
// A tap never acts on its own: it opens Home Assistant's own dialog (an update's Install or Skip) or page.






const alertsCloseX = `<button class="iconbtn" data-act="close-sheet" aria-label="Close">${icon('x')}</button>`;
const TYPE_ICON = {offline: 'wifioff', battery: 'battery', temp: 'thermo', update: 'download', repair: 'wrench', backup: 'archive'};
/** What a tap does: Home Assistant's page for repairs and backups (admins), else the entity's own dialog. */
const tapAttrs = i => (i.page ? `data-act="ha-page" data-path="${esc(i.page)}"` : i.entity ? `data-act="more" data-id="${esc(i.entity)}"` : '');

// The room is the heading above, so the line says only what's wrong: "Offline \u00b7 not responding for 3 h".
function issueLine(i, now) {
  const when = i.type === 'offline' && i.since ? ` for ${ago(i.since, +now)}` : '';
  // PG Dash's own sentences read on from the type ("Offline \u00b7 not responding"); names such as "Kiosk Satellite" keep their capitals.
  const own = i.type !== 'update' && /^[A-Z][a-z]/.test(i.detail);
  return `${HEALTH_TYPES[i.type]} \u00b7 ${own ? i.detail.charAt(0).toLowerCase() + i.detail.slice(1) : i.detail}${when}`;
}

function issueRow(i, now) {
  return `<button class="alert hs-row ${i.severity}" ${tapAttrs(i)} data-hold="issue:${esc(i.key)}" data-key="hs-${esc(i.key)}"
      aria-label="${esc(`${i.name}: ${HEALTH_TYPES[i.type]}${i.reading ? `, ${i.reading}` : ''}. Hold for options`)}">
    <span class="ic">${icon(TYPE_ICON[i.type])}</span><div><b>${esc(i.name)}</b><span>${esc(issueLine(i, now))}</span></div>
    ${i.reading ? `<span class="hs-read">${esc(i.reading)}</span>` : ''}</button>`;
}

/**
 * Issues under a heading per room: rooms A\u2013Z, then "Home Assistant" (repairs, backups, add-on updates), then devices
 * with no room. Within a room, offline before low battery, then temperatures and updates.
 */
function byRoom(list) {
  const rooms = new Map();
  const keyOf = i => (i.room ? `0${i.room}` : i.system ? '1' : '2');
  for (const i of list) { const k = keyOf(i); if (!rooms.has(k)) rooms.set(k, []); rooms.get(k).push(i); }
  return [...rooms].sort(([a], [b]) => a.localeCompare(b))
    .map(([k, items]) => [k[0] === '0' ? k.slice(1) : k === '1' ? SYSTEM_ROOM : 'No room', items.sort((x, y) => TYPE_RANK[x.type] - TYPE_RANK[y.type] || x.name.localeCompare(y.name))]);
}

function issueGroup(title, list, now) {
  // The room in large white type, then "3 issues" in the small section style. Ignored or cleared issues drop out of the count.
  return list.length ? `<div class="hs-room"><h3>${esc(title)}</h3><span class="sect-t">${list.length} issue${list.length === 1 ? '' : 's'}</span></div><div class="hs-list">${list.map(i => issueRow(i, now)).join('')}</div>` : '';
}

const issueBlock = i => (i.room ? 'card.rooms' : i.system ? 'card.system' : 'card.other');

/** Alerts' blocks: issues by room, Home Assistant's own, and devices with no room. Smoke, CO and leaks always stay on top. */
function alertsBlocks({alerts, layout}) {
  const ids = ['card.rooms', 'card.system', 'card.other'], kind = layout?.name, empty = id => !alerts?.active?.some(i => issueBlock(i) === id);
  return {items: {'card.rooms': {name: 'Rooms', icon: 'grid', empty: empty('card.rooms')}, 'card.system': {name: SYSTEM_ROOM, icon: 'home', empty: empty('card.system')}, 'card.other': {name: 'No room', icon: 'wifioff', empty: empty('card.other')}},
    std: isStacked(kind) ? [ids] : padColumns([ids], kind === 'wide' ? 3 : 2)};
}

function renderAlerts(ctx) {
  const {alerts, now} = ctx, {safety, active} = alerts, ignoredN = ctx.p.ignored.length;
  const n = alerts.count;
  const safe = safety.length ? `<div class="sect-t">Smoke, CO &amp; leaks</div><div class="status">${safety.map(i => `<div class="alert bad" data-key="hs-${esc(i.key)}"><span class="ic">${icon('alert')}</span><div><b>${esc(i.title)}</b><span>${esc(i.detail)}</span></div></div>`).join('')}</div>` : '';
  const ignoredBtn = `<button class="chip" data-act="show-ignored">${icon('belloff')}Ignored issues${ignoredN ? ` (${ignoredN})` : ''}</button>`;
  const groups = list => byRoom(list).map(([room, l]) => issueGroup(room, l, now)).join('');
  const hint = '<p class="hint hs-hint">Tap an issue to open it in Home Assistant: nothing is installed or changed until you choose there. Hold an issue to ignore it on this display.</p>';
  const body = n ? `${safe}${groups(active)}${hint}`
    : `<div class="allgood hs-clear"><span class="ic">${icon('check')}</span><div><b>Nothing needs attention</b><div>No offline devices, low batteries, updates or repairs${ignoredN ? `. ${ignoredN} ignored on this display.` : '.'}</div></div></div>`;
  const own = active.length ? pageGrid(ctx, 'alerts', alertsBlocks(ctx), 'issues', (ids, last) => `<section class="card scroll hs-card" data-key="hs-${ids[0].slice(5)}">${ids.map(id => groups(active.filter(i => issueBlock(i) === id))).join('')}${last ? hint : ''}</section>`) : '';
  return `<div class="view alerts-v" data-key="alerts"><div class="page-h"><h1>Alerts</h1><span class="sub">${n ? `${n} need${n === 1 ? 's' : ''} attention` : 'All clear'}</span><span class="end">${ignoredBtn}</span></div>
    ${own ? `${safe ? `<section class="card hs-top" data-key="hs-top">${safe}</section>` : ''}${own}` : `<section class="card scroll hs-card" data-key="hs-card">${body}</section>`}</div>`;
}

/** The press-and-hold menu for one issue, in the shared menu's style. */
function issueMenuSheet(ctx, key) {
  const i = ctx.alerts.all.find(x => x.key === key);
  if (!i) return '';
  const what = HEALTH_TYPES[i.type].toLowerCase();
  const sub = i.type === 'battery' ? 'Its low battery on this display \u00b7 offline still alerts'
    : i.type === 'offline' ? 'Its offline alert on this display \u00b7 low battery still alerts'
    : i.type === 'update' ? 'This update on this display \u00b7 newer ones still alert' : `This ${what} alert on this display`;
  const row = (act, ic, label, sub, attrs = '') => `<button class="gn" data-act="${act}" ${attrs}><span class="st" style="background:var(--track)">${icon(ic)}</span>${esc(label)}<span>${esc(sub)}</span></button>`;
  return `<div class="sheet-h"><span class="iconbtn" style="background:color-mix(in srgb,var(--${i.severity === 'bad' ? 'bad' : 'warn'}) 18%,transparent);color:var(--${i.severity === 'bad' ? 'bad' : 'warn'})">${icon(TYPE_ICON[i.type])}</span>
      <div><h2>${esc(i.name)}</h2><span>${esc([HEALTH_TYPES[i.type], i.reading, i.room].filter(Boolean).join(' \u00b7 '))}</span></div><span class="end">${alertsCloseX}</span></div>
    <div class="actions-list">
      ${row('ignore-issue', 'belloff', 'Ignore this issue', sub, `data-issue="${esc(i.key)}"`)}
      ${i.page ? row('ha-page', i.type === 'backup' ? 'archive' : 'wrench', i.type === 'backup' ? 'Open Backups' : 'Open Repairs', 'Home Assistant', `data-path="${esc(i.page)}"`)
    : i.type === 'update' ? row('more', 'download', 'Review update', 'Install or skip in Home Assistant', `data-id="${esc(i.entity)}"`)
    : i.entity ? row('more', 'settings', 'More settings', 'Home Assistant', `data-id="${esc(i.entity)}"`) : ''}
    </div>`;
}

/** Ignored issues on this display, each with "Alert again". Ones still happening say so. */
function ignoredSheet(ctx) {
  const {alerts, devices} = ctx, activeKeys = new Set(alerts.all.map(i => i.key));
  const rows = ctx.p.ignored.map(k => { const issue = alerts.all.find(i => i.key === k), d = describeKey(k, devices, ctx.states || {}); return {key: k, ...d, name: issue?.name || d.name, now: activeKeys.has(k), issue}; })
    .sort((a, b) => (b.now - a.now) || a.name.localeCompare(b.name));
  const status = r => (r.now ? `${r.label}${r.issue?.reading ? ` \u00b7 ${r.issue.reading}` : ''} \u00b7 happening now` : `${r.label} \u00b7 not happening now`);
  return `<div class="sheet-h"><span class="iconbtn" style="background:var(--track)">${icon('belloff')}</span><div><h2>Ignored issues</h2><span>On this display only</span></div><span class="end">${alertsCloseX}</span></div>
    ${rows.length ? `<div class="hidden-list">${rows.map(r => `<div class="gn ign-row" data-key="ign-${esc(r.key)}"><span class="st" style="background:var(--track)">${icon(TYPE_ICON[r.type] || 'alert')}</span>
        <span class="ign-t"><b>${esc(r.name)}</b><small class="${r.now ? 'now' : ''}">${esc(status(r))}</small></span>
        <button class="chip" data-act="restore-issue" data-issue="${esc(r.key)}">${icon('bell')}Alert again</button></div>`).join('')}</div>
      <p class="hint">An issue that's still happening comes back right away. One that has cleared alerts again the next time it happens.</p>`
    : '<div class="empty">Nothing is ignored on this display. Hold an issue on the Alerts page to ignore it.</div>'}`;
}

const HA_PAGES = {'/config/repairs': ['Repairs', 'wrench'], '/config/backup/overview': ['Backups', 'archive']};

/**
 * One of Home Assistant's own pages (Repairs, Backups) in a pop-up over PG Dash, so a kiosk never strands anyone in
 * HA's settings: close it to come back. HA lays the page out for a narrow screen at this width (no sidebar).
 * Loaded only while open: closing the sheet removes the frame and HA's connection with it.
 */
function haPageSheet(s) {
  const [title, ic] = HA_PAGES[s.path] || ['Home Assistant', 'settings'];
  return `<div class="sheet-h"><span class="iconbtn" style="background:var(--track)">${icon(ic)}</span><div><h2>${esc(title)}</h2><span>Home Assistant \u00b7 nothing changes until you choose</span></div><span class="end">${alertsCloseX}</span></div>
    <div class="hapage" data-keep data-key="hap-${esc(s.path)}"><iframe src="${esc(s.path)}" title="${esc(title)} in Home Assistant"></iframe></div>`;
}

// \u2500\u2500 src/ui/pages.js
// Adjusting any page's layout: what blocks each page has, the board they're dragged on, the menu for holding an open part of a page,
// and the row in Settings. Home's own cards are in home.js; the board looks the same.











const PAGE_BLOCKS = {rooms: roomsBlocks, climate: climateBlocks, media: mediaBlocks, security: securityBlocks, tasks: tasksBlocks, alerts: alertsBlocks};
/** Which of Settings' sections belongs to a page. */
const pageInfo = page => PAGES.find(([id]) => id === page);

const pageBlocks = (ctx, page) => PAGE_BLOCKS[page](ctx);
/** Can this page be adjusted on this display now? It takes two blocks, and Home's is fixed on short landscape screens. */
const canAdjust = (ctx, page) => (page === 'home' ? !!homeKind(ctx.layout?.name) : !!PAGE_BLOCKS[page] && hasService(ctx.p, page) && pageBlocks(ctx, page).std.flat().length > 1);
const isAdjusted = (ctx, page) => (page === 'home' ? homeMoved(ctx.p, homeKind(ctx.layout.name)) : !!ownColumns(ctx.p, page, ctx.layout.name, pageBlocks(ctx, page).std));
const adjustAct = page => (page === 'home' ? 'data-act="home-arrange"' : `data-act="page-arrange" data-v="${page}"`);
const resetAct = page => (page === 'home' ? 'data-act="home-reset"' : `data-act="page-reset" data-v="${page}"`);

/** A page while it's being arranged: every block the same size, in the page's columns (or one list). index.js reads the order back from here. */
function arrangePage(ctx, page) {
  const {std, items} = pageBlocks(ctx, page), cols = arrangeBlocks(ctx.p.pageLayouts?.[page]?.[ctx.layout.name], std), name = pageInfo(page)[1];
  const block = id => { const b = items[id]; return `<div class="hcard wiggle" data-move="${esc(id)}" data-key="pb-${esc(id)}">${b.sec ? `<span class="rm" data-act="hide-item" data-sec="${b.sec}" data-id="${esc(id)}" role="button" aria-label="Hide ${esc(b.name)}">${icon('minus')}</span>` : ''}<span class="ic">${icon(b.icon)}</span><b>${esc(b.name)}</b><span class="gp">${icon('grip')}</span></div>`; };
  return `<div class="view homearr" data-key="arr-${page}"><div class="page-h"><h1>Adjust ${esc(name)}</h1><span class="sub">${cols.length > 1 ? 'Drag to any column \u00b7 an empty one gives its space to the others' : 'Drag into order'}</span>${isAdjusted(ctx, page) ? `<span class="end"><button class="chip" ${resetAct(page)}>${icon('refresh')}Standard layout</button></span>` : ''}</div>
    <div class="hcols" data-cards data-n="${cols.length}">${cols.map((c, i) => `<div class="hcol" data-section="page:${page}" data-key="pcol-${i}">${c.map(block).join('')}</div>`).join('')}</div></div>`;
}

/** The menu for holding an open part of a page. */
function pageMenuSheet(ctx, page) {
  const [, name, ic] = pageInfo(page), can = canAdjust(ctx, page);
  const row = (attrs, i, label, sub) => `<button class="gn" ${attrs}><span class="st" style="background:var(--track)">${icon(i)}</span>${label}<span>${sub}</span></button>`;
  return `<div class="sheet-h"><span class="iconbtn" style="background:rgba(var(--glow),.2);color:var(--accent)">${icon(ic)}</span><div><h2>${esc(name)}</h2><span>Page on this display</span></div><span class="end"><button class="iconbtn" data-act="close-sheet" aria-label="Close">${icon('x')}</button></span></div>
    <div class="actions-list">
      ${can ? row(adjustAct(page), 'grip', 'Adjust layout', 'Move things around') : ''}
      ${can && isAdjusted(ctx, page) ? row(resetAct(page), 'refresh', 'Standard layout', 'Put everything back') : ''}
      ${row(`data-act="set-open" data-v="${page}"`, 'settings', `${esc(name)} settings`, '')}
    </div>`;
}

/** Settings: this page's layout, with Adjust and Reset. `why` says why it can't be adjusted here. */
function pageLayoutRow(ctx, page, why = 'There\u2019s only one thing on this page, so there\u2019s nothing to move') {
  const can = canAdjust(ctx, page), moved = can && isAdjusted(ctx, page);
  return `<div class="set-row inline" data-key="layout-${page}"><div><b>Page layout</b><span>${can ? `${moved ? 'Your own arrangement' : 'Standard'} \u00b7 or hold an open part of the page` : why}</span></div>${can ? `<span class="row-end">${moved ? `<button class="chip ghost" ${resetAct(page)}>Reset</button>` : ''}<button class="chip" ${adjustAct(page)}>${icon('grip')}Adjust</button></span>` : ''}</div>`;
}

// \u2500\u2500 src/ui/calmark.js
// Whose calendar an event is from: a dot in the calendar's color and a short name. Clock Mode uses it; the Calendar page can too.

/** A calendar's name, short enough for a tag: "Mia's Calendar" \u2192 "Mia", "Family calendar" \u2192 "Family". At most 12 characters. */
function calendarShortName(name) {
  const s = String(name || '').replace(/\bcalendar\b/gi, '').replace(/['\u2019]s\s*$/i, '').replace(/\s+/g, ' ').trim() || String(name || '').trim();
  return s.length > 12 ? `${s.slice(0, 11).trimEnd()}\u2026` : s;
}

/** Does this display show events from more than one calendar? With just one, there is nothing to tell apart. */
function severalCalendars(m, p) {
  const off = p.calendarsOff || [];
  return (m.calendars || []).filter(c => !off.includes(c.id)).length > 1;
}

/** The marker's two parts for an event ({calendar, color}): the dot goes before the title, the tag after it. */
function calendarMark(e) {
  return {
    dot: `<i class="cal-dot" style="--c:${esc(e.color || 'currentColor')}" aria-hidden="true"></i>`,
    tag: `<small class="cal-tag" title="${esc(e.calendar || '')}">${esc(calendarShortName(e.calendar))}</small>`,
  };
}

// \u2500\u2500 src/ui/clock.js
// Clock Mode's screen, its Settings card and its quick-action list. Returns HTML; index.js opens, moves and closes it.









const MAX_EVENTS = 3;
const whole = n => Math.round(n);

/** The next alarm within a day, as the Home page would show it ("6:30 AM"); null with none coming or the alarm clock off. */
function clockAlarm(ctx) {
  const id = alarmFor(ctx), at = id && Date.parse(ctx.states[id]?.state);
  return at && at > ctx.now && at - ctx.now < 864e5 ? timeText(new Date(at), ctx.use24) : null;
}

/** The information that moves as one block: the time, then the date, weather and alarm, then what's next. */
function clockFace(ctx) {
  const {p, now, use24, weather} = ctx, c = p.clock, w = c.weather && weather?.entity;
  const alarm = clockAlarm(ctx);
  const sub = [
    c.date ? `<span>${esc(now.toLocaleDateString('en-US', {weekday: 'long', month: 'long', day: 'numeric'}))}</span>` : '',
    w ? `<span>${icon(weatherIcon(w.state))}${w.temperature != null ? `<b class="num">${whole(w.temperature)}\u00b0</b>` : ''}${esc(weatherLabel(w.state))}</span>` : '',
    alarm ? `<span aria-label="Next alarm ${esc(alarm)}">${icon('bell')}<b class="num">${esc(alarm)}</b></span>` : '',
  ].join('');
  // The same calendars as Home's Up next: the ones on for this display, and none with the Calendar page off.
  const max = ctx.layout.tiny ? 1 : ctx.layout.name === 'mini' ? 2 : MAX_EVENTS;
  const evs = c.events && hasService(p, 'calendar') ? (ctx.events || []).filter(e => e.end > now).slice(0, max) : [];
  const several = evs.length > 0 && severalCalendars(ctx.m || {}, p);
  return `<div class="ck-time num">${clockParts(now, use24).time}</div>
    ${sub ? `<div class="ck-sub">${sub}</div>` : ''}
    ${clockTimers(ctx)}
    ${evs.length ? `<div class="ck-events">${evs.map(e => clockEvent(e, now, use24, several)).join('')}</div>` : ''}`;
}

// One event: its time and title, and with several calendars on, whose calendar it's from (a dot and a short name).
function clockEvent(e, now, use24, several) {
  const mark = several ? calendarMark(e) : null;
  return `<div data-key="ck-${esc(e.key)}"><span class="num">${esc(whenText(e, now, use24))}</span>${mark ? mark.dot : ''}<b>${esc(e.title)}</b>${mark ? mark.tag : ''}</div>`;
}

/** A quick action's name and icon, or null when it isn't available here (no Home room, or the entity is gone). */
function actionItem({m, p}, id) {
  if (id === LIGHTS_OFF) return m.rooms[p.room]?.lights.length ? {id, name: 'Lights off', icon: icon('power')} : null;
  if (id === TIMER_ACTION) return {id, name: 'Timer', icon: icon('clock')};
  const e = m.entities[id];
  return e ? {id, e, name: itemName(m, id), icon: entityIcon(e)} : null;
}
function clockActionItems(ctx) { return clockActions(ctx.p.clock).map(id => actionItem(ctx, id)).filter(Boolean); }

/** The buttons along the bottom, shown after a tap: the quick actions, then the way out. */
function clockControls(ctx) {
  return `${clockActionItems(ctx).map(({id, e, name, icon: ic}) => `<button class="${e?.on ? 'on' : ''}" data-act="${id === LIGHTS_OFF ? 'clock-lights-off' : id === TIMER_ACTION ? 'clock-timer' : 'run'}" data-id="${esc(id)}" data-key="cka-${esc(id)}" ${e && !e.available ? 'disabled' : ''}>${ic}<span>${esc(name)}</span></button>`).join('')}
    <button class="ck-exit" data-act="clock-exit" data-key="ck-exit">${icon('x')}<span>Exit Clock Mode</span></button>`;
}

// \u2500\u2500 Settings \u2500\u2500

const idleWords = s => (!s ? 'Off' : `${s / 60} min`);
/** One of Clock Mode's on/off settings. Weather and Calendar show theirs too. */
const clockSwitch = (k, on, name, note) => `<div class="set-row inline"><div><b>${name}</b><span>${note}</span></div>
          <button class="set-switch" data-act="clock-set" data-k="${k}" data-v="${!on}" role="switch" aria-checked="${on}" aria-label="${name}"><span class="switch ${on ? 'on' : ''}"><i></i></span></button></div>`;

/** Every quarter hour, plus the saved time if it's another one. */
function timeSelect(k, value, label, use24) {
  const all = Array.from({length: 96}, (_, i) => `${String(Math.floor(i / 4)).padStart(2, '0')}:${String(i % 4 * 15).padStart(2, '0')}`);
  if (!all.includes(value)) all.push(value);
  return `<label class="ck-when"><span>${label}</span><select class="field" data-clock="${k}" aria-label="Clock Mode ${label.toLowerCase()}">${all.sort().map(t => `<option value="${t}" ${t === value ? 'selected' : ''}>${clockTimeText(t, use24)}</option>`).join('')}</select></label>`;
}
function clockTimeText(t, use24) { return timeText(new Date(2000, 0, 1, +t.slice(0, 2), +t.slice(3)), use24); }

function clockCard(ctx) {
  const {m, p, kiosk, use24, motion} = ctx, c = p.clock, acts = clockActionItems(ctx);
  const saver = c.idle ? `Opens after ${idleWords(c.idle)} without a tap${kiosk ? ' \u00b7 Kiosk Satellite\u2019s screensaver waits while PG Dash is open' : ''}`
    : kiosk ? 'Off \u00b7 Kiosk Satellite\u2019s own screensaver runs as set there' : 'Off \u00b7 for displays without a screensaver of their own';
  const when = c.from === c.to ? 'All day' : `${clockTimeText(c.from, use24)} to ${clockTimeText(c.to, use24)}${c.from > c.to ? ' the next day' : ''}`;
  const calOff = !hasService(p, 'calendar') || !m.calendars.length;
  return `<section class="card" data-key="clock-card">
        <div class="set-row inline"><div><b>Open Clock Mode</b><span>Or tap ${ctx.layout.name === 'phone' ? 'More, then Clock Mode' : 'the PG logo'} on any page</span></div><button class="chip" data-act="clock">${icon('moon')}Open now</button></div>
        <div class="set-row"><div><b>Use as screensaver</b><span>${saver}</span></div>
          <div class="seg">${CLOCK_IDLE.map(v => `<button data-act="clock-set" data-k="idle" data-v="${v}" aria-pressed="${c.idle === v}">${idleWords(v)}</button>`).join('')}</div></div>
        ${clockSwitch('schedule', c.schedule, 'Schedule', c.schedule ? `${when} \u00b7 if you close it early, it returns after 5 min without a tap` : 'Off \u00b7 opens and closes Clock Mode at set times')}
        ${c.schedule ? `<div class="set-row ck-times">${timeSelect('from', c.from, 'Start', use24)}${timeSelect('to', c.to, 'End', use24)}</div>` : ''}
      </section>
      <section class="card">
        <div class="card-h"><h3>What it shows</h3></div>
        ${clockSwitch('date', c.date, 'Date', 'Under the time')}
        ${clockSwitch('weather', c.weather, 'Weather', 'The temperature and conditions outside')}
        ${clockSwitch('events', c.events, 'Upcoming events', calOff ? 'None to show \u00b7 the Calendar page is off, or there are no calendars' : 'From the calendars on for this display')}
        <div class="set-row inline"><div><b>Quick actions</b><span>${acts.length ? esc(acts.map(a => a.name).join(' \u00b7 ')) : 'None'} \u00b7 tap the clock to show them</span></div><button class="chip" data-act="clock-actions">${icon('plus')}Choose</button></div>
        ${clockSwitch('tapClose', c.tapClose, 'Tap anywhere to close', !c.tapClose ? 'Off \u00b7 close it with Exit Clock Mode' : acts.length ? 'The first tap shows the buttons, the next one outside them closes \u00b7 the buttons never close it' : 'One tap closes it \u00b7 there are no quick actions to show')}
      </section>
      <section class="card">
        <div class="card-h"><h3>Screen</h3></div>
        ${kiosk ? clockSwitch('dim', c.dim, 'Dim the screen', c.dim ? 'To its lowest level \u00b7 a tap brightens it for a moment' : 'Off \u00b7 the screen keeps its brightness') : ''}
        ${clockSwitch('shift', c.shift, 'Reduce burn-in', !c.shift ? 'Off \u00b7 everything stays in one place' : ['off', 'static'].includes(motion?.mode) ? 'Moves the clock a little every minute, without animation' : 'Glides the clock to a new spot every minute')}
      </section>`;
}

/** What Home's shortcut picker shows when it's choosing quick actions: its own title and count, and the built-in Lights off first. */
function clockPicker(m, p) {
  const chosen = clockActionItems({m, p}).map(a => a.id);
  return {title: 'Clock Mode quick actions', note: `<b>${chosen.length}</b> of up to ${CLOCK_MAX_ACTIONS}`, lead: lightsOffPick(m, p, chosen) + timerPick(chosen)};
}

function timerPick(chosen) {
  const on = chosen.includes(TIMER_ACTION);
  return `<button class="pick ${on ? 'sel' : ''}" data-act="pick" data-id="${TIMER_ACTION}"><span class="ic">${icon('clock')}</span><span style="min-width:0"><b>Timer</b><small>Leaves Clock Mode and opens the Timer</small></span><span class="st">${on ? icon('check') : ''}</span></button>`;
}

function lightsOffPick(m, p, chosen) {
  const room = m.rooms[p.room];
  if (!room?.lights.length) return '';
  const on = chosen.includes(LIGHTS_OFF);
  return `<button class="pick ${on ? 'sel' : ''}" data-act="pick" data-id="${LIGHTS_OFF}"><span class="ic">${icon('power')}</span><span style="min-width:0"><b>Lights off</b><small>All of ${esc(room.name)}\u2019s lights</small></span><span class="st">${on ? icon('check') : ''}</span></button>`;
}

// \u2500\u2500 src/ui/quick.js
// Quick Setup on screen: the presets, the review of what a display will show, and its card in Settings. Used at the end of a new
// display's setup and from Settings. Nothing is saved until Finish (or Save).





const PRESET_INFO = {
  house: ['home', () => 'Every page and every room'],
  bedroom: ['bed', room => `Every page and every room, with ${room ? `${room}\u2019s` : 'the room\u2019s'} own shortcuts`],
  kid: ['bear', (room, media) => `Climate, ${media ? 'Media, ' : ''}Calendar and Tasks, for ${room || 'the Home room'} only`],
  guest: ['sofa', room => `Media, for ${room || 'the Home room'} only`],
};
const pageName = k => PAGES.find(([id]) => id === k)[1];

/** The four presets as cards. `current` is the one this display started from, when Settings asks. */
function presetChoices(s, m, roomId, current = null) {
  const room = m.rooms[roomId]?.name;
  return `<div class="dchoices presets">${Object.entries(PRESETS).map(([k, {label}]) => `<button class="dchoice" data-act="setup-pick" data-v="${k}" aria-pressed="${s.preset === k}">
    ${icon(PRESET_INFO[k][0])}<b>${esc(label)}</b><small>${esc(PRESET_INFO[k][1](room, roomHasPlayers(m, roomId)))}</small>${current === k ? '<i class="tag">Current</i>' : ''}</button>`).join('')}</div>`;
}

const toggle = (kind, id, on, label, {sec = '', ic = ''} = {}) => `<button class="chip qt" data-act="quick-tap" data-k="${kind}" data-id="${esc(id)}"${sec ? ` data-sec="${esc(sec)}"` : ''} aria-pressed="${on}" data-key="q-${esc(sec || kind)}-${esc(id)}">${ic ? icon(ic) : ''}<span>${esc(label)}</span>${icon(on ? 'check' : 'plus')}</button>`;
const allButton = (kind, id, items) => `<button class="chip ghost qall" data-act="quick-tap" data-k="${kind}" data-id="${esc(id)}">${items.every(Boolean) ? 'Turn all off' : 'Turn all on'}</button>`;
const heading = (title, sub, end = '') => `<div class="q-h"><h2>${title}</h2><span>${esc(sub)}</span>${end}</div>`;

/** The review: pages, rooms, then devices by room and kind. Groups open one tap at a time, so a big house stays a short list. */
function quickReview(s, m) {
  const p = s.draft, start = startPage(p), pages = PAGES.filter(([k]) => k !== 'home');
  const off = start !== p.defaultPage ? `<div class="q-note">${icon('alert')}<span>${pageName(p.defaultPage)} is this display\u2019s Default Page. While it\u2019s off, ${pageName(start)} opens instead.</span></div>` : '';
  const rooms = Object.keys(m.rooms), roomStates = rooms.map(id => roomOn(p, m, id)), using = ['rooms', 'climate', 'media'].filter(k => hasService(p, k)).map(pageName);
  const roomNote = !using.length ? 'Rooms, Climate and Media are off, so these don\u2019t show anywhere yet.'
    : `Shown on ${using.length > 1 ? `${using.slice(0, -1).join(', ')} and ${using[using.length - 1]}` : using[0]}. ${p.rooms === 'all' ? 'Rooms you add to Home Assistant later show up too.' : 'Rooms you add to Home Assistant later stay off.'}`;
  const groups = quickGroups(p, m), shortcuts = quickShortcuts(p, m, s.offered);
  if (shortcuts.length) groups.push({key: 'shortcuts', title: 'Shortcuts on Home', items: shortcuts});
  const open = s.open || [];
  const label = i => {
    if (i.sec === 'calendars') return m.calendars.find(c => c.id === i.id)?.name || i.id;
    const name = itemName(m, i.id), room = i.sec === 'players' && m.rooms[m.entities[i.id]?.room]?.name;
    return room && !name.toLowerCase().includes(room.toLowerCase()) ? `${room} \u00b7 ${name}` : name;
  };
  // Settings' Devices row (Adjust) shows only these; setup's review shows them after pages and rooms.
  const devices = () => `${heading('Devices', s.quick === 'adjust' ? 'On the pages and rooms this display shows' : 'On the pages and rooms above')}
    ${groups.map(g => {
      const on = g.items.map(i => i.on), shown = open.includes(g.key);
      return `<div class="q-group" data-key="qg-${esc(g.key)}"><button class="page-row" data-act="quick-open" data-v="${esc(g.key)}" aria-expanded="${shown}"><b>${esc(g.title)}</b><small>${on.filter(Boolean).length} of ${on.length} on</small>${icon(shown ? 'up' : 'down')}</button>
        ${shown ? `<div class="q-items"><div class="pickrooms">${g.items.map(i => toggle('item', i.id, i.on, label(i), {sec: i.sec})).join('')}</div>${g.items.length > 3 && g.key !== 'shortcuts' ? allButton('group', g.key, on) : ''}</div>` : ''}</div>`;
    }).join('')}`;
  if (s.quick === 'adjust') return `<div class="quick">${groups.length ? devices() : '<div class="empty">No devices on the pages and rooms this display shows.</div>'}</div>`;
  return `<div class="quick">
    ${heading('Pages', 'Home and Settings always show')}
    <div class="pickrooms">${pages.map(([k, n, ic]) => toggle('page', k, hasService(p, k), n, {ic})).join('')}</div>${off}
    ${rooms.length ? `${heading('Rooms', `${roomStates.filter(Boolean).length} of ${rooms.length}`, allButton('rooms', '', roomStates))}
    <div class="q-sub">${roomNote}</div>
    ${floorRooms(m).map(([fid, name, rs]) => `<div data-key="qf-${esc(fid)}"><div class="floor-t">${esc(name)}</div><div class="pickrooms">${rs.map(id => (id === p.room && roomOn(p, m, id)
      ? `<span class="chip qt own" data-key="q-room-${esc(id)}-home">${icon('home')}<span>${esc(m.rooms[id].name)}</span><small>Home room</small></span>` : toggle('room', id, roomOn(p, m, id), m.rooms[id].name))).join('')}</div></div>`).join('')}` : ''}
    ${groups.length ? devices() : ''}
  </div>`;
}

/** Settings: which preset this display started from, with the same review one tap away. */
function quickCard(m, p) {
  const devices = quickGroups(p, m).flatMap(g => g.items);
  return `<section class="card" data-key="quick-card">
        <div class="card-h"><h3>Quick Setup</h3><span class="sub">The devices on the pages and rooms above, and the preset this display started from</span></div>
        <div class="set-row inline"><div><b>Devices</b><span>${devices.filter(i => i.on).length} of ${devices.length} on \u00b7 lights, thermostats, cameras and more</span></div><button class="chip" data-act="quick-adjust">Adjust</button></div>
        <div class="set-row inline"><div><b>Preset</b><span>${p.preset ? `Started from ${esc(PRESETS[p.preset].label)}` : 'None chosen'} \u00b7 you review the changes before they apply</span></div><button class="chip" data-act="quick-preset">${p.preset ? 'Change' : 'Choose'}</button></div>
      </section>`;
}

// \u2500\u2500 src/ui/history.js
// The sensor history panel: one room's temperature and humidity sensors, a time span, and a line graph of the
// chosen sensor's Home Assistant history. Opened from Climate (tap or hold a room) and from a room panel's
// temperature or humidity. The graph is plain SVG with HTML labels: no chart library, cheap on older tablets.






/** "71.2\u00b0" or "45%": temperature to a tenth, humidity whole. */
function reading(v, kind) {
  if (v == null) return '\u2013';
  return kind === 'humidity' ? `${Math.round(v)}%` : `${(Math.round(v * 10) / 10).toFixed(1)}\u00b0`;
}

/** Labels along the bottom: every 6 hours over a day, each midnight over several days. [fraction, text]. */
function timeLabels(start, end, hours, use24 = false) {
  const out = [], span = end - start;
  const d = new Date(start);
  d.setMinutes(0, 0, 0);
  if (hours <= 24) {
    d.setHours(Math.ceil(d.getHours() / 6) * 6);
    for (; d.getTime() <= end; d.setHours(d.getHours() + 6)) {
      const f = (d.getTime() - start) / span;
      if (f > 0.04 && f < 0.96) out.push([f, use24 ? `${String(d.getHours()).padStart(2, '0')}:00` : `${d.getHours() % 12 || 12} ${d.getHours() < 12 ? 'AM' : 'PM'}`]);
    }
  } else {
    d.setHours(24);
    for (; d.getTime() <= end; d.setDate(d.getDate() + 1)) {
      const f = (d.getTime() - start) / span;
      if (f > 0.03 && f < 0.97) out.push([f, d.toLocaleDateString('en-US', {weekday: 'short'})]);
    }
  }
  return out;
}

/**
 * The graph's geometry: y range from round gridlines, and the line (broken at gaps, held flat to now) and the
 * area under it as SVG paths in a 1000\u00d7300 box.
 */
function chartPaths(points, start, end) {
  const nums = points.filter(p => p[1] != null);
  if (!nums.length) return null;
  const ticks = niceTicks(Math.min(...nums.map(p => p[1])), Math.max(...nums.map(p => p[1])));
  const lo = ticks[0], hi = ticks[ticks.length - 1];
  const X = t => ((Math.min(end, Math.max(start, t)) - start) / (end - start) * 1000).toFixed(1);
  const Y = v => ((hi - v) / (hi - lo) * 300).toFixed(1);
  const segs = [];
  let cur = null;
  points.forEach((p, i) => {
    if (p[1] == null) { cur = null; return; }
    if (!cur) segs.push(cur = []);
    cur.push([X(p[0]), Y(p[1])]);
    // A reading holds until the next one: flat to now after the latest, and up to the moment a sensor dropped out.
    const next = points[i + 1];
    if (!next) cur.push([X(end), Y(p[1])]);
    else if (next[1] == null) cur.push([X(next[0]), Y(p[1])]);
  });
  const line = segs.map(s => `M${s.map(q => q.join(' ')).join('L')}`).join('');
  const area = segs.map(s => `M${s[0][0]} 300L${s.map(q => q.join(' ')).join('L')}L${s[s.length - 1][0]} 300Z`).join('');
  return {ticks, lo, hi, line, area};
}

/**
 * The panel. `s` is the sheet ({room, id, range}); `data` is what's loaded for that sensor and span:
 * {status: 'loading' | 'ok' | 'error', points, start, end}.
 */
function historySheet(ctx, s, data) {
  const {m} = ctx, R = m.rooms[s.room], sec = sensorSection(s.room);
  // The sensor buttons are an arrangeable section: hold one to rename, move or hide it on this display.
  const all = roomSensors(m, s.room), list = roomSensors(m, s.room, ctx.p), hiddenN = all.length - list.length;
  const sel = list.find(x => x.id === s.id) || null;
  const kind = sel?.kind || 'temperature';
  const head = `<div class="sheet-h"><span class="iconbtn" style="background:var(--track)">${icon(kind === 'humidity' ? 'droplet' : 'thermo')}</span>
    <div><h2>${esc(R?.name || 'Room')}</h2><span>Sensor history</span></div><span class="end">${closeX}</span></div>`;
  const showHidden = hiddenN ? `<button class="chip ghost hs-hidden" data-act="show-hidden" data-sec="${esc(sec)}">${icon('eyeoff')}Hidden (${hiddenN})</button>` : '';
  if (!all.length) {
    return `${head}<div class="hist-empty">${icon('thermo')}<b>No sensors to show</b><span>${esc(R?.name || 'This room')} has no temperature or humidity sensors in Home Assistant. Assign one to this area to see its history here.</span></div>`;
  }
  if (!sel) {
    return `${head}<div class="hist-empty">${icon('eyeoff')}<b>Every sensor here is hidden</b><span>${esc(R?.name || 'This room')}'s sensors are hidden from this panel on this display.</span>${showHidden}</div>`;
  }
  const chip = x => {
    const b = itemBits(ctx, sec, x.id);
    return `<button class="chip hs-pick ${x.kind === 'humidity' ? 'hum' : ''}${x.available ? '' : ' off'}${b.cls}" ${b.on ? '' : `data-act="hist-sensor" data-id="${esc(x.id)}"`} ${b.attrs} aria-pressed="${x.id === sel.id}" data-key="hs-${esc(x.id)}${b.on ? '-mv' : ''}">${b.badge}${icon(x.kind === 'humidity' ? 'droplet' : 'thermo')}<span class="nm">${esc(x.name)}</span><b class="num">${x.available ? reading(x.value, x.kind) : 'Offline'}</b></button>`;
  };
  const picker = `<div class="hist-sensors" role="group" aria-label="Sensor" ${sectionAttr(sec)}>${list.map(chip).join('')}${showHidden}</div>`;
  const hours = rangeHours(s.range);
  const ranges = `<div class="seg hist-range" role="group" aria-label="Time span">${HISTORY_RANGES.map(([id, label]) => `<button data-act="hist-range" data-v="${id}" aria-pressed="${id === (s.range || '24h')}">${label}</button>`).join('')}</div>`;
  const note = sel.available ? '' : `<p class="hint hist-note">${icon('alert')}This sensor isn't reporting right now. Its earlier readings are shown.</p>`;
  let body;
  if (!data || data.status === 'loading') body = `<div class="hist-msg"><span class="spin"></span>Loading history\u2026</div>`;
  else if (data.status === 'error') body = `<div class="hist-msg"><b>History isn't available</b><span>Home Assistant didn't return this sensor's history. The recorder may be off or set to skip it.</span><button class="btn" data-act="hist-retry">Try again</button></div>`;
  else {
    const g = chartPaths(data.points, data.start, data.end), st = summarize(data.points, data.end);
    if (!g || !st) body = `<div class="hist-msg"><b>No readings in the last ${esc(HISTORY_RANGES.find(r => r[2] === hours)[1])}</b><span>Home Assistant has nothing recorded for ${esc(sel.name)} in this time.</span></div>`;
    else {
      const stats = [['Now', sel.available ? reading(sel.value, kind) : 'Offline'], ['Low', reading(st.low, kind)], ['High', reading(st.high, kind)], ['Average', reading(st.avg, kind)]]
        .map(([k, v]) => `<div class="hstat"><span>${k}</span><b class="num">${v}</b></div>`).join('');
      const grid = g.ticks.map(v => `M0 ${((g.hi - v) / (g.hi - g.lo) * 300).toFixed(1)}H1000`).join('');
      const ylab = g.ticks.map(v => `<span style="top:${((g.hi - v) / (g.hi - g.lo) * 100).toFixed(2)}%">${kind === 'humidity' ? `${v}%` : `${v}\u00b0`}</span>`).join('');
      const xlab = timeLabels(data.start, data.end, hours, ctx.use24).map(([f, t]) => `<span style="left:${(f * 100).toFixed(2)}%">${esc(t)}</span>`).join('');
      body = `<div class="hstats">${stats}</div>
        <div class="hchart ${kind}" data-hc="${esc(`${sel.id}|${s.range || '24h'}`)}" data-kind="${kind}" data-start="${data.start}" data-end="${data.end}" data-lo="${g.lo}" data-hi="${g.hi}">
          <div class="hc-y" aria-hidden="true">${ylab}</div>
          <div class="hc-plot"><svg viewBox="0 0 1000 300" preserveAspectRatio="none" aria-hidden="true">
            <path d="${grid}" class="hc-grid" vector-effect="non-scaling-stroke"/><path d="${g.area}" class="hc-area"/><path d="${g.line}" class="hc-line" vector-effect="non-scaling-stroke"/></svg>
            <div class="hc-cur" hidden><i></i></div></div>
          <div class="hc-x" aria-hidden="true">${xlab}</div>
        </div>
        <p class="hc-read" aria-live="polite">Touch the graph to read a value.</p>`;
    }
  }
  return `${head}${picker}<div class="hist-bar">${ranges}</div>${note}<div class="hist-body">${body}</div>${sel && ctx.p.showIds ? menuIdLine(sel.id) : ''}`;
}

/** The readout while a finger is on the graph: "71.4\u00b0 \u00b7 Tue 3:20 PM". */
function readoutText(p, kind, now = new Date(), use24 = false) {
  const d = new Date(p[0]);
  const day = d.toDateString() === now.toDateString() ? 'Today' : d.toLocaleDateString('en-US', {weekday: 'short'});
  return `${reading(p[1], kind)} \u00b7 ${day} ${timeText(d, use24)}`;
}

// \u2500\u2500 src/core/usage.js
// What the house uses most that this display doesn't show, for Settings \u2192 Find a Device. Home Assistant's history says how often something
// was used, whoever or whatever did it: a person, a remote, another app or an automation. Pure functions, except that nothing is asked here.



const USAGE_DAYS = 7;
/** Fewer uses than this in the week isn't frequent. */
const USAGE_MIN = 3;
/** A script, scene or button run more often than this on the days it's used is worked by automations, not something anyone would tap. */
const TAPS_A_DAY = 20;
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
function canSuggest(ctx, id) {
  const {m, p, registry} = ctx, domain = id.split('.')[0], reg = registry.get(id) || {};
  if (!USED_KINDS.has(domain) || reg.entity_category || reg.hidden || m.vehicles?.[id]) return false;
  if (domain === 'media_player' && (isHidden(p, 'players', id) || (m.playerOf?.[id] && m.playerOf[id] !== id))) return false;
  if (['switch', 'button'].includes(domain) && onWallDisplay(ctx, reg.device_id)) return false;
  const w = whereIs(ctx, id);
  return (w.state === 'add' || w.state === 'off') && w.fix !== 'unhide';
}

/** The requests for the past week's changes of `ids` (states only), in batches so a large house doesn't ask for everything at once. */
function usageMessages(ids, now = Date.now(), size = 100) {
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

/** One entity's history ([{s, lu}, \u2026], lu in seconds) \u2192 {uses, days}: how often it was used, and on how many different days. */
function countUses(id, rows) {
  const domain = id.split('.')[0], days = new Set();
  let was = null, uses = 0;
  for (const r of [...(rows || [])].sort((a, b) => (a.lu ?? a.lc ?? 0) - (b.lu ?? b.lc ?? 0))) {
    const s = r.s ?? r.state;
    // Going offline and coming back as it was isn't a use. A button that was never pressed is "unknown", so that one counts as a start.
    if (s == null || s === '' || s === 'unavailable' || (s === 'unknown' && !PRESSED.has(domain))) continue;
    if (was !== null && s !== was && s !== 'unknown' && isUse(domain, was, s)) { uses++; days.add(new Date((r.lu ?? r.lc ?? 0) * 1000).toDateString()); }
    was = s;
  }
  return {uses, days: days.size};
}

/**
 * The most used of what isn't on this display, grouped by device as findDevices() does. Used on more days comes first, so one busy
 * afternoon doesn't outrank a habit. `uses` is a Map of entity id \u2192 countUses().
 */
function frequentDevices(ctx, uses, {limit = 12} = {}) {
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

// \u2500\u2500 src/ui/finder.js
// Settings \u2192 Find a Device, and the panels that correct what PG Dash worked out by itself: a room's sensor, and what a door sensor is on.







const shutX = `<button class="iconbtn" data-act="close-sheet" aria-label="Close">${icon('x')}</button>`;
const headOf = (ic, title, sub) => `<div class="sheet-h"><span class="iconbtn" style="background:rgba(var(--glow),.2);color:var(--accent)">${icon(ic)}</span><div><h2>${esc(title)}</h2><span>${esc(sub)}</span></div><span class="end">${shutX}</span></div>`;
const DOMAIN_ICONS = {light: 'bulb', switch: 'plug', cover: 'blinds', lock: 'lock', climate: 'thermo', media_player: 'speaker', camera: 'camera', sensor: 'gauge', binary_sensor: 'gauge', fan: 'fan', scene: 'sparkles', script: 'sparkle', weather: 'cloudsun', person: 'people', calendar: 'calendar', todo: 'tasks', button: 'power', input_button: 'power', input_boolean: 'power', alarm_control_panel: 'shield', vacuum: 'sparkles', update: 'download'};
const iconFor = (id, name) => DOMAIN_ICONS[id.split('.')[0]] || guessIcon({id, name});
// `say`: the second line is a sentence, so it wraps instead of being cut off.
const pickRow = (attrs, on, ic, name, sub, say = false, eid = '') => `<button class="pick ${on ? 'sel' : ''}${say ? ' say' : ''}" ${attrs} aria-pressed="${on}"><span class="ic">${icon(ic)}</span><span class="t"><b>${esc(name)}</b>${sub ? `<small>${esc(sub)}</small>` : ''}</span>${rowId(eid)}<span class="st">${on ? icon('check') : ''}</span></button>`;

/** The section of Settings: a search over everything Home Assistant has. */
function findPage(ctx) {
  return `<section class="card" data-key="find-card"><p class="set-note">Search for a device to see where it is on this display, or why it isn\u2019t. You can add it to a room or to Home from here. <b>Searching finds much more than the list below:</b> everything in Home Assistant, including what\u2019s already on this display. Nothing in Home Assistant changes.</p>
      <label class="search find-box">${icon('search')}<input data-find-search type="search" placeholder="Device, room or entity ID" aria-label="Find a device" autocomplete="off" value="${esc(ctx.findQ || '')}"></label>
      <div class="find-list" data-find-list>${findList(ctx, ctx.findQ)}</div></section>`;
}

/**
 * Before anything is typed: what the house uses most that isn't on this display. When history has nothing to say (the recorder is off, or
 * nothing missing is used much), the controls that aren't on this display instead.
 */
function findList(ctx, query) {
  const q = (query || '').trim(), usage = ctx.usage;
  if (!q && usage?.status === 'loading') return '<div class="empty" role="status">Checking what\u2019s used most in your home\u2026</div>';
  const often = !q && usage?.status === 'ok' ? frequentDevices(ctx.find, usage.uses) : [];
  const {groups, rows, total} = often.length ? {groups: often, rows: 0, total: 0} : findDevices(ctx.find, q);
  if (!groups.length) return `<div class="empty">${q ? `Nothing in Home Assistant matches \u201c${esc(q)}\u201d. If the device is new, check that it\u2019s set up in Home Assistant first.` : 'Every light, fan, switch, shade, lock and thermostat is on this display. Search to see where something is.'}</div>`;
  const row = i => { const w = whereIs(ctx.find, i.id); return `<button class="pick find-${w.state}${i.uses ? ' say' : ''}" data-act="find-open" data-id="${esc(i.id)}" data-key="fd-${esc(i.id)}"><span class="ic">${icon(iconFor(i.id, i.name))}</span><span class="t"><b>${esc(i.name)}</b><small>${esc(i.kind)} \u00b7 ${esc(w.text)}${i.uses ? ` \u00b7 used ${i.uses} times in ${USAGE_DAYS} days` : ''}</small></span>${rowId(i.id, ctx.p.showIds)}<span class="st">${icon(w.state === 'on' ? 'check' : w.state === 'no' ? 'info' : w.state === 'off' ? 'eyeoff' : 'plus')}</span></button>`; };
  return `${q ? '' : often.length ? '<div class="sect-t">Frequently Used</div><p class="set-note find-often">Used often in your home, by anyone, a remote or an automation, and not on this display.</p>' : '<div class="sect-t">Not on this display</div>'}${groups.map(g => `<div class="find-dev" data-key="fg-${esc(g.key)}">${g.items.length > 1 || g.name !== g.items[0].name ? `<div class="sect-t">${esc(g.name)}${g.room ? `<span class="n">${esc(g.room)}</span>` : ''}</div>` : ''}<div class="players-pick">${g.items.map(row).join('')}</div></div>`).join('')}
    ${total > rows ? `<p class="set-note">${total - rows} more. Type a little more of the name to narrow it down.</p>` : ''}`;
}

/** One entity: where it is, why, and everything that can be done about it on this display. */
function foundSheet(ctx, id) {
  const {m, p, find} = ctx, s = find.states[id];
  if (!s) return '';
  const w = whereIs(find, id), domain = id.split('.')[0], reg = find.registry.get(id) || {}, dev = (find.devices || []).find(d => d.id === reg.device_id), cls = s.attributes?.device_class;
  const area = (find.areas || []).find(a => a.area_id === (reg.area_id || dev?.area_id))?.name, name = p.aliases[id] || s.attributes?.friendly_name || id, byHand = Object.hasOwn(p.placed || {}, id);
  const row = (attrs, ic, label, sub) => `<button class="gn" ${attrs}><span class="st" style="background:var(--track)">${icon(ic)}</span>${esc(label)}<span>${esc(sub || '')}</span></button>`, idA = `data-id="${esc(id)}"`;
  const known = !!(m.entities[id] || m.sensors?.[id] || m.readings?.[id]), can = w.state !== 'no', temp = domain === 'sensor' && ['temperature', 'humidity'].includes(cls);
  const acts = !can ? [] : [
    w.fix === 'unhide' ? row(`data-act="unhide-item" ${idA} data-sec="${esc(w.sec)}"`, 'check', 'Show it again', 'On this display') : '',
    w.fix === 'room' || w.fix === 'page' ? row('data-act="set-open" data-v="show"', 'grid', 'Turn it on in Pages & Rooms', 'On this display') : '',
    w.fix === 'security' || w.fix === 'calendar' ? row(`data-act="set-open" data-v="${w.fix}"`, 'settings', 'Open its settings', '') : '',
    domain === 'media_player' ? row('data-act="player-add-open"', 'plus', 'Choose speakers & TVs', 'The full list') : '',
    temp ? row(`data-act="reading-rooms" ${idA} data-k="${cls}"`, cls === 'humidity' ? 'droplet' : 'thermo', `Use it for a room\u2019s ${cls}`, 'Choose the room') : '',
    temp && cls === 'temperature' && p.inside !== id ? row(`data-act="source" data-k="inside" data-v="${esc(id)}"`, 'home', 'Use it for the Inside tile', 'On Home') : '',
    m.contacts?.some(c => c.id === id) ? row(`data-act="contact-open" ${idA}`, 'door', 'What is it on?', 'A door, a window or something else') : '',
    PLACEABLE.has(domain) ? row(`data-act="place-open" ${idA}`, 'grid', byHand || (w.state === 'on' && m.entities[id]?.room) ? 'Change its room' : 'Add to a room', byHand ? (m.rooms[p.placed[id]]?.name || 'No room') : 'On this display') : '',
    SHORTCUTTABLE.has(domain) ? menuSwitch('shortcut-toggle', 'sparkle', 'On Home\u2019s shortcuts', 'On this display\u2019s Home', p.shortcuts.includes(id), idA) : '',
    m.vehicles?.[id] ? row(`data-act="vehicle-set" ${idA} data-v="house"`, 'home', 'It\u2019s part of the house', 'Not a car') : reg.device_id && (p.vehicleKinds?.[reg.device_id] === 'house' || ['climate', 'lock'].includes(domain)) ? row(`data-act="vehicle-set" ${idA} data-v="car"`, 'eyeoff', 'It\u2019s part of a car', 'Leave it out of the house') : '',
    byHand ? row(`data-act="place-undo" ${idA}`, 'minus', 'Undo adding it', 'Back to automatic') : '',
    known ? row(`data-act="rename" ${idA}`, 'pencil', 'Rename', p.aliases[id] ? 'Renamed \u00b7 this display only' : 'On this display only') : '',
  ].filter(Boolean);
  const facts = [['Entity ID', id], ['Kind', `${kindName(domain)}${cls ? ` (${String(cls).replace(/_/g, ' ')})` : ''}`], ...(dev?.name ? [['Device', dev.name]] : []), ['Room in Home Assistant', area || 'None'], ['State now', `${String(s.state).replace(/_/g, ' ').slice(0, 60)}${s.attributes?.unit_of_measurement && s.state !== 'unavailable' ? ` ${s.attributes.unit_of_measurement}` : ''}`]];
  return `${headOf(iconFor(id, name), name, w.text)}
    ${w.why ? `<p class="fix find-why">${esc(w.why)}</p>` : ''}
    <div class="actions-list">${acts.join('')}${row(`data-act="more" ${idA}`, 'settings', 'Open in Home Assistant', 'Its own controls')}</div>
    <div class="sect-t">Details</div><div class="kv">${facts.map(([k, v]) => `<span>${esc(k)}</span><b>${esc(v)}</b>`).join('')}</div>`;
}

/**
 * Which room an added device goes in, or which room's reading a sensor gives (`kind`). A move is on this display only; an admin can
 * also move it in Home Assistant (`s.ha`), which asks first (`s.ask`, the room) and, when its device has other entities, whether to move them too.
 * `move`: what the move would touch in Home Assistant ({device, others, own}), from `moveInfo()`.
 */
function pickRoomSheet({m, p, admin = false, move = null}, {id, kind = null, ha = false, ask = null, busy = false}) {
  const name = p.aliases[id] || m.entities[id]?.name || m.sensors?.[id]?.name || m.readings?.[id]?.name || id, now = kind ? null : p.placed?.[id] ?? m.entities[id]?.room;
  if (ask && !kind && m.rooms[ask]) return askMoveSheet(name, m.rooms[ask].name, move, busy);
  const row = r => pickRow(`data-act="${kind ? 'reading-set' : 'place'}" data-id="${esc(id)}" data-room="${esc(r)}" ${kind ? `data-k="${kind}"` : ''} data-key="pr-${esc(r)}"`, kind ? p.roomSensors?.[`${r}|${kind}`] === id : now === r, roomIcon(m.rooms[r].name), m.rooms[r].name, '');
  const floors = floorRooms(m);
  const where = kind ? '' : admin
    ? `<div class="actions-list place-ha">${menuSwitch('place-ha', 'home', 'Also move it in Home Assistant', 'Changes its room in Home Assistant itself, so every dashboard, automation and voice assistant that uses rooms sees the change', ha, `data-id="${esc(id)}"`)}</div>`
    : '<p class="set-note place-ha">Moving it in Home Assistant itself needs an administrator. Ask yours to do it.</p>';
  return `${headOf('grid', kind ? `Whose ${kind} is it?` : 'Which room?', `${name} \u00b7 ${ha && !kind ? 'in Home Assistant too' : 'on this display only'}`)}${where}
    <div class="players-pick">${floors.length ? floors.map(([, title, rs]) => `<div class="sect-t">${esc(title)}</div>${rs.map(row).join('')}`).join('') : '<div class="empty">Home Assistant has no areas yet. Add some there first.</div>'}</div>`;
}

/** What moving an entity in Home Assistant touches: its device, the device's other entities that take their room from it, and its own room if it has one. */
function moveInfo(id, entities = [], devices = [], states = {}) {
  const reg = entities.find(e => e.entity_id === id), dev = reg?.device_id ? devices.find(d => d.id === reg.device_id) : null;
  const others = dev ? entities.filter(e => e.device_id === dev.id && e.entity_id !== id && !e.area_id).map(e => states[e.entity_id]?.attributes?.friendly_name || e.name || e.entity_id) : [];
  return {device: dev ? {id: dev.id, name: dev.name || dev.rawName || 'its device'} : null, others, own: reg?.area_id || null};
}

const nameList = (xs, max = 4) => (xs.length > max ? `${xs.slice(0, max).join(', ')} and ${xs.length - max} more` : xs.length > 1 ? `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}` : xs[0] || '');

/** The step before a move in Home Assistant: Cancel, or Move (the whole device, or just this one, when the device has others). */
function askMoveSheet(name, room, move, busy) {
  const others = move?.others || [], dis = busy ? 'disabled' : '';
  const btn = (v, label, cls = 'primary') => `<button class="btn ${cls}" data-act="place-ha-do" data-v="${v}" ${dis}>${esc(label)}</button>`;
  const single = move?.device && !move.own ? 'device' : 'entity';
  return `${headOf('home', 'Move it in Home Assistant?', `${name} \u2192 ${room}`)}
    <p class="set-note">This changes its room in Home Assistant itself, not just on this display. Every dashboard, automation and voice assistant that uses rooms will see the change.</p>
    ${others.length ? `<p class="set-note">It\u2019s part of <b>${esc(move.device.name)}</b>, which also has ${others.length === 1 ? 'one other entity' : `${others.length} other entities`}: ${esc(nameList(others))}. Moving the whole device moves ${others.length === 1 ? 'it' : 'them'} too.</p>` : ''}
    <div class="sheet-actions" data-key="place-ha-ask"><button class="btn" data-act="place-ha-cancel" ${dis}>Cancel</button>${others.length ? `${btn('entity', 'Just this one', '')}${btn('device', 'The whole device')}` : btn(single, busy ? 'Moving\u2026' : 'Move')}</div>`;
}

/** A room's temperature or humidity: automatic, or one sensor. Those left out say why. */
function roomSensorSheet({m, p, units}, {room, kind = 'temperature'}) {
  const R = m.rooms[room];
  if (!R) return '';
  const key = `${room}|${kind}`, chosen = p.roomSensors?.[key], all = Object.values(m.sensors || {}).filter(s => s.kind === kind), lim = units?.ha || 'F';
  const aside = new Set(R.aside?.[kind] || []), auto = all.filter(s => s.room === room && !s.left && !aside.has(s.id)), here = all.filter(s => s.room === room), rest = all.filter(s => s.room !== room);
  const sub = s => [s.available ? reading(s.value, kind) : 'Offline', aside.has(s.id) ? 'left out: hidden on this display' : s.left && s.room === room ? `left out: ${leftWords(s.left, s, s.from || lim)}` : s.room !== room ? m.rooms[s.room]?.name || 'No room' : ''].filter(Boolean).join(' \u00b7 ');
  const row = s => pickRow(`data-act="reading-set" data-id="${esc(s.id)}" data-room="${esc(room)}" data-k="${kind}" data-key="rse-${esc(s.id)}"`, s.id === chosen, kind === 'humidity' ? 'droplet' : 'thermo', s.room === room ? s.name : s.fullName || s.name, sub(s), (!!s.left || aside.has(s.id)) && s.room === room, p.showIds ? s.id : '');
  const byName = (a, b) => (a.fullName || a.name).localeCompare(b.fullName || b.name);
  return `${headOf(kind === 'humidity' ? 'droplet' : 'thermo', R.name, `Where its ${kind} comes from on this display`)}
    <div class="seg" role="group" aria-label="Reading">${[['temperature', 'Temperature'], ['humidity', 'Humidity']].map(([k, n]) => `<button data-act="reading-open" data-room="${esc(room)}" data-k="${k}" aria-pressed="${k === kind}">${n}</button>`).join('')}</div>
    <div class="players-pick all">${pickRow(`data-act="reading-set" data-id="" data-room="${esc(room)}" data-k="${kind}"`, !chosen, 'sparkle', 'Automatic', auto.length > 1 ? `The middle one of ${auto.length} sensors` : auto.length ? auto[0].fullName || auto[0].name : 'No suitable sensor in this room')}
      ${here.length ? `<div class="sect-t">In this room</div>${here.sort(byName).map(row).join('')}` : ''}${rest.length ? `<div class="sect-t">Elsewhere</div>${rest.sort(byName).map(row).join('')}` : ''}</div>
    ${chosen && !m.sensors[chosen] ? '<p class="set-note">The sensor chosen here isn\u2019t in Home Assistant now, so the room is automatic until it\u2019s back.</p>' : ''}`;
}

const guessWords = c => (c.guess ? CONTACT_WORDS[c.guess][0] : CONTACT_WORDS.none[0]);

/** What a door or window sensor is on. The guess comes from its name; a choice here replaces it on this display. */
function contactSheet({m, p}, id) {
  const c = m.contacts?.find(x => x.id === id);
  if (!c) return '';
  const set = p.contactKinds?.[id] || '';
  return `${headOf('door', c.name, 'What this sensor is on, for this display')}
    <div class="players-pick">${pickRow(`data-act="contact-set" data-id="${esc(id)}" data-v=""`, !set, 'sparkle', 'Automatic', `${guessWords(c)}, judging by its name`)}
      ${Object.entries(CONTACT_WORDS).map(([k, [name, note, ic]]) => pickRow(`data-act="contact-set" data-id="${esc(id)}" data-v="${k}"`, set === k, ic, name, note, true)).join('')}</div>${p.showIds ? menuIdLine(id) : ''}`;
}

// \u2500\u2500 src/ui/settings.js
// Settings for this display: an overview that lists every section with its current state, and one page per section (SETTINGS_PAGES).
// Device holds what applies to the whole display; Pages & features has one section for each part of the dashboard with settings
// of its own. Wide screens show the list and the open section side by side; the rest show one at a time, with Back.





















const LAYOUT_CHOICES = [['auto', 'Auto'], ['wide', 'Wide'], ['compact', 'Compact'], ['mini', 'Mini'], ['portrait', 'Portrait'], ['phone', 'Phone']];
// Each theme's accents as its swatches show them: the same six names, tuned to the theme (flat-styles.js and demo-styles.js).
const ACCENTS = {
  flat: {blue: '#3b82f6', sky: '#38bdf8', mint: '#34d399', iris: '#818cf8', coral: '#fb7185', amber: '#f59e0b'},
  studio: {blue: '#6b9bff', sky: '#5cb8ff', mint: '#3fe0b0', iris: '#9b8cff', coral: '#ff7a59', amber: '#ffb340'},
};
// Background tints for the flat theme. Auto follows the time of day (night, dawn, day, dusk), as before.
const TINT_SWATCHES = {auto: 'conic-gradient(#3b3f8f,#b0603a,#2f7a8a,#7a3d8f,#3b3f8f)', red: '#d9505e', green: '#3fae72', blue: '#4a86e0', purple: '#9a63d8', neutral: '#8a8f99'};
const TINT_NAMES = {auto: 'Time of day', red: 'Red', green: 'Green', blue: 'Blue', purple: 'Purple', neutral: 'Neutral'};
// The themes, each with a small drawing of its Home page.
const SKIN_INFO = {
  flat: ['Flat', 'Calm and neutral, with your accent and springy motion \u00b7 light or dark', `<rect width="160" height="84" fill="#09090b"/><g fill="#26262b"><rect x="6" y="23" width="10" height="6" rx="3"/><rect x="6" y="34" width="10" height="6" rx="3"/><rect x="6" y="45" width="10" height="6" rx="3"/></g><rect x="6" y="8" width="10" height="10" rx="3" fill="#3b82f6"/><g fill="#141417" stroke="#2a2a30" stroke-width=".8"><rect x="24" y="8" width="38" height="68" rx="8"/><rect x="67" y="8" width="50" height="68" rx="8"/><rect x="122" y="8" width="32" height="68" rx="8"/></g><rect x="29" y="15" width="24" height="9" rx="2" fill="#f4f4f5"/><rect x="72" y="15" width="40" height="15" rx="3" fill="#3a2f1c"/><rect x="72" y="15" width="22" height="15" rx="3" fill="#a77a32"/><g fill="#1c1c20"><rect x="72" y="34" width="40" height="15" rx="3"/><rect x="72" y="53" width="40" height="15" rx="3"/><rect x="127" y="15" width="22" height="12" rx="3"/><rect x="127" y="31" width="22" height="12" rx="3"/></g><rect x="127" y="60" width="22" height="9" rx="4.5" fill="#f4f4f5"/>`],
  studio: ['Studio', 'Frosted glass over a slowly shifting background \u00b7 light or dark', `<rect width="160" height="84" fill="#141a26"/><g fill="#8fa3c4"><rect x="6" y="8" width="10" height="10" rx="3"/><rect x="6" y="23" width="10" height="6" rx="3"/><rect x="6" y="34" width="10" height="6" rx="3"/><rect x="6" y="45" width="10" height="6" rx="3"/></g><g fill="#2a3242"><rect x="24" y="8" width="38" height="68" rx="7"/><rect x="67" y="8" width="50" height="68" rx="7"/><rect x="122" y="8" width="32" height="68" rx="7"/></g><rect x="29" y="15" width="24" height="9" rx="2" fill="#f5f6f8"/><rect x="71" y="15" width="42" height="15" rx="4" fill="#d1973f"/><g fill="#3d4759"><rect x="71" y="34" width="42" height="15" rx="4"/><rect x="71" y="53" width="42" height="15" rx="4"/><rect x="126" y="15" width="24" height="12" rx="4"/><rect x="126" y="31" width="24" height="12" rx="4"/></g>`],
  starship: ['Starship', 'Blocks of color on black \u00b7 always dark', `<rect width="160" height="84" fill="#000"/><path d="M4 20V14a7 7 0 0 1 7-7h7v13z" fill="#fc9"/><g fill="#99c"><rect x="4" y="22" width="14" height="10"/><rect x="4" y="46" width="14" height="10"/></g><rect x="4" y="34" width="14" height="10" fill="#f90"/><path d="M4 58h14v19h-7a7 7 0 0 1-7-7z" fill="#c9c"/><path d="M24 77V15a8 8 0 0 1 8-8h30v4H32a3 3 0 0 0-3 3v63z" fill="#c9c"/><path d="M67 77V15a8 8 0 0 1 8-8h42v4H75a3 3 0 0 0-3 3v63z" fill="#f90"/><path d="M122 77V15a8 8 0 0 1 8-8h24v4h-24a3 3 0 0 0-3 3v63z" fill="#99c"/><rect x="34" y="17" width="22" height="9" fill="#fc9"/><rect x="77" y="17" width="38" height="14" fill="#f90"/><g fill="#33334a"><rect x="77" y="35" width="38" height="14"/><rect x="77" y="53" width="38" height="14"/><rect x="132" y="17" width="22" height="11"/><rect x="132" y="32" width="22" height="11"/></g>`],
  synthwave: ['Synthwave', 'Neon over a sunset and a moving grid \u00b7 always dark', `<rect width="160" height="84" fill="#2a0c55"/><rect y="34" width="160" height="16" fill="#8f2480"/><circle cx="80" cy="38" r="19" fill="#ff8a5c"/><path d="M60 37h40M60 42h40M60 47h40" stroke="#8f2480" stroke-width="1.6"/><rect y="50" width="160" height="34" fill="#16032f"/><path d="M0 50h160M0 54h160M0 60h160M0 69h160M80 50v34M72 50 48 84M88 50l24 34M62 50-12 84M98 50l74 34M50 50-70 84M110 50l120 34" stroke="#ff38aa" stroke-width=".9" fill="none"/><g fill="#1b0a38" fill-opacity=".86" stroke="#05d9e8" stroke-width="1"><rect x="24" y="8" width="38" height="68" rx="5"/><rect x="67" y="8" width="50" height="68" rx="5" stroke="#ff4fa5"/><rect x="122" y="8" width="32" height="68" rx="5"/></g><rect x="5" y="9" width="12" height="10" rx="3" fill="#ff4fa5"/><rect x="29" y="15" width="24" height="9" rx="2" fill="#4fe9f5"/><rect x="72" y="15" width="40" height="15" rx="4" fill="#a03a78"/><g fill="#43286a"><rect x="72" y="34" width="40" height="15" rx="4"/><rect x="72" y="53" width="40" height="15" rx="4"/><rect x="127" y="15" width="22" height="12" rx="4"/><rect x="127" y="31" width="22" height="12" rx="4"/></g>`],
  steampunk: ['Steampunk', 'Brass, leather and turning gears \u00b7 always dark', `<rect width="160" height="84" fill="#3a2415"/><g fill="none" stroke="#c9a13b" stroke-opacity=".6"><circle cx="10" cy="70" r="17" stroke-width="5" stroke-dasharray="3.6 3"/><circle cx="10" cy="70" r="13" stroke-width="3"/><circle cx="152" cy="4" r="25" stroke-width="5" stroke-dasharray="3.6 3"/></g><g fill="#2a1b11" stroke="#b08d3a" stroke-width="1.6"><rect x="24" y="8" width="38" height="68" rx="4"/><rect x="67" y="8" width="50" height="68" rx="4"/><rect x="122" y="8" width="32" height="68" rx="4"/></g><rect x="5" y="9" width="12" height="10" rx="3" fill="#d6b04c"/><rect x="29" y="15" width="24" height="9" rx="2" fill="#f3d68a"/><rect x="72" y="15" width="40" height="15" rx="3" fill="#b98a35"/><g fill="#1a100a" stroke="#6e5620" stroke-width=".8"><rect x="72" y="34" width="40" height="15" rx="3"/><rect x="72" y="53" width="40" height="15" rx="3"/><rect x="127" y="15" width="22" height="12" rx="3"/><rect x="127" y="31" width="22" height="12" rx="3"/></g>`],
};
const skinPicker = cur => `<div class="skins" role="group" aria-label="Theme">${SKINS.map(k => { const [name, note, art] = SKIN_INFO[k]; return `<button class="skin" data-act="set" data-k="skin" data-v="${k}" aria-pressed="${cur === k}"><svg class="pv" viewBox="0 0 160 84" aria-hidden="true">${art}</svg><b>${name}${cur === k ? icon('check') : ''}</b><small>${note}</small></button>`; }).join('')}</div>`;
const idleLabel = s => (!s ? 'Off' : s < 60 ? `${s} s` : `${s / 60} min`);

function personRow(m, p) {
  if (!m.people.length) return '';
  return `<div class="set-row"><div><b>Primary user</b><span>Personalizes the Home greeting</span></div>
    <select class="field" data-set="person"><option value="">Nobody</option>${m.people.map(x => `<option value="${esc(x.id)}" ${x.id === p.person ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}</select></div>`;
}

const seg = (k, cur, choices) => `<div class="seg">${choices.map(([v, n]) => `<button data-act="set" data-k="${k}" data-v="${v}" aria-pressed="${String(cur) === String(v)}">${n}</button>`).join('')}</div>`;

function alarmRow(m, p, states) {
  const all = Object.keys(states).filter(id => /^sensor\.[\w]*next_alarm$/.test(id) && states[id].attributes?.device_class === 'timestamp');
  if (!all.length) return '';
  const inRoom = new Set(m.rooms[p.room]?.alarms || []);
  const sorted = [...all].sort((a, b) => (inRoom.has(b) - inRoom.has(a)) || a.localeCompare(b));
  const label = id => `${states[id].attributes.friendly_name || id}${states[id].state === 'unavailable' ? ' (offline)' : ''}`;
  return `<div class="set-row"><div><b>Alarm clock</b><span>${p.alarm === 'off' ? 'Off \u00b7 Home shows no next alarm' : 'Whose next alarm the Home page shows'}</span></div>
    <select class="field" data-set="alarm"><option value="">Automatic</option><option value="off" ${p.alarm === 'off' ? 'selected' : ''}>Off \u00b7 no alarm on Home</option>${sorted.map(id => `<option value="${esc(id)}" ${id === p.alarm ? 'selected' : ''}>${esc(label(id))}</option>`).join('')}</select></div>`;
}

// Where this display's Timer button starts a timer: automatic, the kiosk (only while it can start timers), or a timer helper.
function timerSourceRow(ctx) {
  const {p, states} = ctx, ks = !!ctx.ksTimers?.canStart;
  const helpers = Object.keys(states).filter(id => /^timer\.\w+$/.test(id)).sort((a, b) => (states[a].attributes?.friendly_name || a).localeCompare(states[b].attributes?.friendly_name || b));
  if (!helpers.length && !ks && !p.timer) return '';
  const opt = (v, n) => `<option value="${esc(v)}" ${v === p.timer ? 'selected' : ''}>${esc(n)}</option>`;
  const gone = p.timer && p.timer !== 'kiosk' && !states[p.timer] ? opt(p.timer, `${p.timer} (missing)`) : '';
  const note = !p.timer ? (ks ? 'Automatic \u00b7 this display\u2019s own timers' : 'Automatic \u00b7 the first free timer helper')
    : p.timer === 'kiosk' ? (ks ? 'This display\u2019s own timers, which ring here' : 'This display\u2019s own timers \u00b7 not available now, so a timer helper is used')
    : 'Starts this timer helper, or another free one while it\u2019s running';
  return `<div class="set-row"><div><b>Timer</b><span>${note}</span></div>
    <select class="field" data-set="timer"><option value="">Automatic</option>${ks || p.timer === 'kiosk' ? opt('kiosk', 'This display (Kiosk Satellite)') : ''}${helpers.map(id => opt(id, states[id].attributes?.friendly_name || id)).join('')}${gone}</select></div>`;
}

const sizeWords = z => `${z.label} (${z.range.replace(/^[ABU]/, c => c.toLowerCase())})`;

// The device profile in words: ['Android', 'Tablet', 'Medium (10\u201311\u2033)']. Unanswered questions are null.
function deviceWords(p) {
  const z = sizeInfo(p.os, p.deviceSize);
  return [OS_NAMES[p.os] || null, TYPE_NAMES[p.deviceType] || null, z ? sizeWords(z) : null];
}

/**
 * This device: what was chosen in setup. Change opens the same questions, without the Home room. The size of a tablet, or the
 * resolution of a computer's screen, can also be changed right here.
 */
function deviceRow(p, d) {
  const done = hasDevice(p), pc = p.os === 'computer', words = deviceWords(p).filter((w, i) => w && !(pc && i === 1));
  const sizes = done && p.deviceSize ? `<div class="set-row"><div><b>${pc ? 'Screen resolution' : p.os === 'ios' ? 'iPad model' : 'Tablet size'}</b><span>${pc ? 'Sets the text size and spacing to suit the screen' : 'Sets the default spacing \u00b7 the layout follows the real screen'}</span></div>
          <select class="field" data-set="deviceSize">${sizesFor(p.os).map(z => `<option value="${z.id}" ${z.id === p.deviceSize ? 'selected' : ''}>${esc(sizeWords(z))}${d?.os === p.os && d.deviceSize === z.id ? ' \u00b7 Detected' : ''}</option>`).join('')}</select></div>` : '';
  return `<div class="set-row inline"><div><b>System and type</b><span>${done ? esc(words.join(' \u00b7 ')) : 'Not set up yet'}</span></div>
          <button class="chip" data-act="device-edit">${done ? 'Change' : 'Set up'}</button></div>${sizes}`;
}

const LAYOUT_NAMES = Object.fromEntries(LAYOUT_CHOICES);

/**
 * About, laid out to be screenshotted for support: what someone chose and what PG Dash detected are kept apart, since a
 * mismatch between them is often the answer. It names no rooms, people or addresses.
 */
function aboutCard({m, p, layout, version, browser, detected: d}) {
  const [os, type, size] = deviceWords(p), kv = rows => `<div class="kv">${rows.map(([k, v]) => `<span>${k}</span><b>${esc(v)}</b>`).join('')}</div>`;
  return `<section class="card about" data-key="about">
        <div class="card-h"><h3>Support information</h3><span class="sub">Screenshot this card when asking for help</span></div>
        ${kv([['Version', `PG Dash (Next) ${version}`], ['Active layout', `${LAYOUT_NAMES[layout.name]}${layout.tiny ? ' (short screen)' : ''} \u00b7 ${p.layout === 'auto' ? 'chosen automatically' : 'set in Settings'}`]])}
        <div class="sect-t">Selected in setup</div>
        ${kv([['System', os || 'Not answered'], ['Device type', type || 'Not answered'], [p.os === 'computer' ? 'Resolution' : 'Model or size', size || (p.deviceType === 'phone' ? 'Not asked for phones' : 'Not answered')]])}
        <div class="sect-t">Detected on this device</div>
        ${kv([...(d ? [['System', OS_NAMES[d.os] || 'Unknown'], ...(d.screen ? [['Screen', d.screen.join(' \u00d7 ')]] : []), ['Viewport', `${d.width} \u00d7 ${d.height} at ${d.ratio}\u00d7`]] : []), ['Dashboard area', `${layout.width} \u00d7 ${layout.height}${layout.zoom === 1 ? '' : ` at ${Math.round(layout.zoom * 100)}%`}`],
          ...(d ? [['Orientation', d.width > d.height ? 'Landscape' : 'Portrait']] : []), ['Browser', browser ? `${browser.name}${browser.version ? ` ${browser.version}` : ''}` : 'Unknown']])}
        <div class="sect-t">This dashboard</div>
        ${kv([['Display ID', p.id], ['Found', `${Object.keys(m.rooms).length} rooms \u00b7 ${Object.values(m.entities).filter(e => e.kind === 'light').length} lights \u00b7 ${m.players.length} players \u00b7 ${m.shortcuts.length} shortcuts`]])}
      </section>`;
}

// \u2500\u2500 building blocks \u2500\u2500

const setCard = (title, body, {sub = '', key = '', end = ''} = {}) => `<section class="card"${key ? ` data-key="${key}"` : ''}>
        ${title ? `<div class="card-h"><h3>${title}</h3>${sub ? `<span class="sub">${sub}</span>` : ''}${end ? `<span class="end">${end}</span>` : ''}</div>` : ''}
        ${body}
      </section>`;
/** An on/off setting saved under its own name in the profile. */
const setToggle = (k, on, name, note) => `<div class="set-row inline"><div><b>${name}</b><span>${note}</span></div>
          <button class="set-switch" data-act="set" data-k="${k}" data-v="${!on}" role="switch" aria-checked="${on}" aria-label="${name}"><span class="switch ${on ? 'on' : ''}"><i></i></span></button></div>`;
/** A row that is itself a switch: a page, a room, a thermostat, a list. `attrs` says what a tap does. */
const showRow = (attrs, on, name, {ic = '', label = name} = {}) => `<button class="page-row" ${attrs} role="switch" aria-checked="${on}" aria-label="${esc(label)}">${ic ? `<span class="ic">${icon(ic)}</span>` : ''}<b>${esc(name)}</b><span class="switch ${on ? 'on' : ''}"><i></i></span></button>`;
const pageRow = (p, k, name) => showRow(`data-act="toggle-page" data-v="${k}"`, hasService(p, k), name, {ic: PAGES.find(([id]) => id === k)[2], label: `${pageName(k)} page`});
const itemRow = (i, name, attrs = '') => showRow(`${attrs} data-act="show-tap" data-k="item" data-sec="${esc(i.sec)}" data-id="${esc(i.id)}" data-key="show-${esc(i.id)}"`, i.on, name);
const onOf = items => `${items.filter(i => i.on).length} of ${items.length}`;

/** The first card of a feature with a page of its own: whether this display shows that page, and its layout. */
const pageCard = (ctx, k) => { const {p} = ctx; return setCard('', `<div class="page-list">${pageRow(p, k, `Show ${pageName(k)} page`)}</div>
        ${hasService(p, k) ? pageLayoutRow(ctx, k) : `<p class="set-note">Off on this display. Its settings are kept for when it\u2019s back on.</p>`}`, {key: `page-${k}`}); };

/** The devices of one kind with their switches, as Quick Setup lists them, whether or not their page is on now. */
const featureItems = (m, p, key) => quickGroups({...p, services: [...SERVICES]}, m).find(g => g.key === key)?.items || [];

/** What's hidden in some of the dashboard's sections, each with Show. `kinds`: sections, or their names without the room or floor; null for all. */
function hiddenLists(p, kinds = null) { return Object.entries(p.hidden || {}).filter(([sec, ids]) => ids.length && (!kinds || kinds.includes(sec) || kinds.includes(sec.split(':')[0]))); }
const hiddenTotal = lists => lists.reduce((n, [, ids]) => n + ids.length, 0);
function hiddenCard(m, p, kinds) {
  const lists = hiddenLists(p, kinds);
  return lists.length ? setCard('Hidden here', lists.map(([sec, ids]) => hiddenGroup(m, sec, ids, true, p.showIds)).join(''), {sub: `${hiddenTotal(lists)} on this display`, key: 'hidden-here'}) : '';
}

// \u2500\u2500 the sections \u2500\u2500

// Regional formats: each follows Home Assistant until this display chooses its own.
function formatsCard({p, units, autoUse24}) {
  const ha = units?.ha, haTime = autoUse24 == null ? '' : autoUse24 ? ' (24-hour)' : ' (12-hour)';
  return setCard('Regional formats', `<div class="set-row"><div><b>Temperature</b><span>${p.unitTemp === 'auto' ? `Follows Home Assistant${ha ? ` (\u00b0${ha})` : ''}` : ha && p.unitTemp !== ha ? `Converted on this display \u00b7 Home Assistant keeps \u00b0${ha}` : 'On this display only'}</span></div>${seg('unitTemp', p.unitTemp, [['auto', 'Home Assistant'], ['F', '\u00b0F'], ['C', '\u00b0C']])}</div>
        <div class="set-row"><div><b>Time</b><span>${p.timeFormat === 'auto' ? `Follows Home Assistant${haTime}` : 'On this display only'}</span></div>${seg('timeFormat', p.timeFormat, [['auto', 'Home Assistant'], ['12', '12-hour'], ['24', '24-hour']])}</div>
        <div class="set-row"><div><b>Measurements</b><span>Wind, pressure, visibility and rain in the weather${p.unitMeasure === 'auto' ? ' \u00b7 follow Home Assistant' : ''}</span></div>${seg('unitMeasure', p.unitMeasure, [['auto', 'Home Assistant'], ['imperial', 'Imperial'], ['metric', 'Metric']])}</div>`, {key: 'formats-card'});
}

const LOCK_NOTE = 'Lights, locks and everything else still work. Moving, renaming, hiding and adding things isn\u2019t offered, so nobody changes the dashboard by accident. It isn\u2019t security: anyone can turn it off here, and it doesn\u2019t limit who can control what.';
const lockCard = p => setCard('Touch and lock', `${setToggle('locked', p.locked, 'Interface lock', LOCK_NOTE)}
        ${setToggle('showIds', p.showIds, 'Show entity IDs in menus', 'The Home Assistant ID at the bottom of the press-and-hold menu, such as light.kitchen_island, and beside each device in lists, to tell devices apart when troubleshooting. Tap the one in a menu to copy it')}
        <div class="set-row inline"><div><b>Dashboard Tutorial</b><span>How to tap, slide, change colors and hold, with a pretend lamp and fan. Nothing in your home changes</span></div><button class="chip" data-act="lesson-open-again">${icon('hand')}Start</button></div>`, {key: 'lock-card'});

function devicePage(ctx) {
  const {m, p, layout, detected} = ctx;
  const floors = [...m.floors.map(f => [f.name, f.rooms]), ...(m.unassignedRooms.length ? [['Other', m.unassignedRooms]] : [])].filter(([, rs]) => rs.length);
  return setCard('', `<div class="set-row"><div><b>Name</b><span>Tells your displays apart, such as when you export settings</span></div><input class="field" data-set="name" aria-label="Name" value="${esc(p.name)}" maxlength="60"></div>
        <div class="set-row"><div><b>Home room</b><span>${layout.name === 'phone' || p.layout === 'phone' ? 'Optional on a phone \u00b7 Home shows no room\u2019s devices; it picks the alarm clock and inside temperature' : p.room ? 'The Home page shows this room\'s devices' : 'None \u00b7 Home shows the whole house'}</span></div>
          <select class="field" data-set="room" aria-label="Home room"><option value="" ${p.room ? '' : 'selected'}>None</option>${floors.map(([n, rs]) => `<optgroup label="${esc(n)}">${rs.map(id => `<option value="${esc(id)}" ${id === p.room ? 'selected' : ''}>${esc(m.rooms[id].name)}</option>`).join('')}</optgroup>`).join('')}</select></div>
        ${personRow(m, p)}`)
    + formatsCard(ctx)
    + lockCard(p)
    + setCard('Device profile', deviceRow(p, detected));
}

// Every page in this display's order, each dragged by its grip. Settings stays last, so it's always in the same place.
function pagesCard(p, layout) {
  const name = k => pageName(k), phone = layout?.name === 'phone', dock = p[dockKey(layout?.name)], flat = dock === 'top' || dock === 'bottom';
  const row = ([k, n, ic]) => `<div class="pg-row by-grip${k === 'home' || hasService(p, k) ? '' : ' off'}" data-move="page.${k}" data-key="pg-${k}"><button class="grip" data-page="${k}" aria-label="Move ${name(k)}: drag, or press the up and down arrow keys">${icon('grip')}</button>${k === 'home'
    ? `<div class="page-row"><span class="ic">${icon(ic)}</span><b>${n}</b><small>Always shown</small></div>` : pageRow(p, k, n)}</div>`;
  const where = `the ${phone ? 'bar' : 'dock'} ${flat ? 'at the' : 'on the'} ${dock}${phone ? '. When there are more than five, the first four stay in the bar and the rest are under More' : `, from ${flat ? 'left to right' : 'top to bottom'}`}`;
  return setCard('Pages', `<p class="set-note">Drag ${icon('grip')} to put the pages in the order you want. That\u2019s their order in ${where}. A switch turns a page on or off, and one that\u2019s off keeps its place.</p>
        <div class="page-list pg-order" data-section="pages">${orderedPages(p).map(row).join('')}</div>
        <div class="pg-row"><span class="grip"></span><div class="page-row"><span class="ic">${icon('settings')}</span><b>Settings</b><small>Always last</small></div></div>`,
    {sub: `${enabledPages(p).length} of ${PAGES.length} on this display`, key: 'pages-card', end: p.pageOrder.length ? '<button class="chip ghost" data-act="pages-reset">Reset order</button>' : ''});
}

function showPage({m, p, layout}) {
  const rooms = Object.keys(m.rooms), on = rooms.filter(id => roomOn(p, m, id)).length;
  const roomRow = id => (id === p.room && roomOn(p, m, id) ? `<div class="page-row" data-key="show-room-${esc(id)}-home"><b>${esc(m.rooms[id].name)}</b><small>Home room</small></div>`
    : showRow(`data-act="show-tap" data-k="room" data-id="${esc(id)}" data-key="show-room-${esc(id)}"`, roomOn(p, m, id), m.rooms[id].name));
  return pagesCard(p, layout)
    + (rooms.length ? setCard('Rooms', `<p class="set-note">Shown on Rooms, Climate and Media. ${p.rooms === 'all' ? 'Rooms you add to Home Assistant later show up too.' : 'Rooms you add to Home Assistant later stay off.'}</p>
        ${floorRooms(m).map(([fid, name, rs]) => `<div data-key="sf-${esc(fid)}"><div class="sect-t">${esc(name)}</div><div class="page-list cols">${rs.map(roomRow).join('')}</div></div>`).join('')}`,
      {sub: `${on} of ${rooms.length} on this display`, key: 'rooms-card', end: `<button class="chip" data-act="show-tap" data-k="rooms">${on === rooms.length ? 'Turn all off' : 'Turn all on'}</button>`}) : '')
    + quickCard(m, p);
}

function navigationPage({p, layout}) {
  const dock = dockKey(layout.name), start = startPage(p);
  return setCard('Layout', `<div class="set-row layout-row"><div><b>Layout</b><span>${p.layout === 'phone' ? 'Phone \u00b7 one column, five page buttons and back-button support \u00b7 on this device only' : 'Auto adapts to size and rotation \u00b7 Phone suits the Home Assistant app'}</span></div>${seg('layout', p.layout, LAYOUT_CHOICES)}</div>
        <div class="set-row"><div><b>Navigation position</b><span>Where the page buttons sit${layout.name === 'phone' ? '' : ` while this display is ${dock === 'dock' ? 'upright' : 'in landscape'} \u00b7 turned the other way, it keeps its own`}</span></div>
          ${seg(dock, p[dock], DOCKS.map(d => [d, d[0].toUpperCase() + d.slice(1)]))}</div>
        ${SCALING ? `<div class="set-row"><div><b>Size</b><span>Scale everything on this screen \u00b7 ${p.zoom}%</span></div><input type="range" min="70" max="140" step="5" value="${p.zoom}" data-set="zoom"></div>` : ''}`,
  {sub: `now ${layout.width}\u00d7${layout.height}, ${layout.name}${layout.zoom === 1 ? '' : ` \u00b7 enlarged to ${Math.round(layout.zoom * 100)}%`}`})
    + setCard('Default Page', `<div class="set-row"><div><b>Default Page</b><span>${start === p.defaultPage || !p.defaultPage ? 'Opens when the dashboard starts' : `${pageName(p.defaultPage)} is off on this display, so ${pageName(start)} opens until it\u2019s back on`}</span></div>
          <select class="field" data-set="defaultPage" aria-label="Default Page">${enabledPages(p).map(([k, n]) => `<option value="${k}" ${k === start ? 'selected' : ''}>${n}</option>`).join('')}</select></div>
        <div class="set-row"><div><b>Return to Default Page</b><span>${p.idleHome ? `After ${idleLabel(p.idleHome)} without a tap, other pages go back to ${pageName(start)}` : 'Stays on the last page'} \u00b7 the screensaver is set separately</span></div>
          ${seg('idleHome', p.idleHome, IDLE_CHOICES.map(v => [v, idleLabel(v)]))}</div>`);
}

function lookPage({p, motion}) {
  const mine = MODE_SKINS.includes(p.skin);   // Flat and Studio: mode and accent; Studio also its background
  return setCard('Theme', `${skinPicker(p.skin)}
        ${mine ? `<div class="set-row"><div><b>Mode</b><span>Auto follows Home Assistant</span></div>${seg('theme', p.theme, [['auto', 'Auto'], ['dark', 'Dark'], ['light', 'Light']])}</div>
        ${p.skin === 'flat' ? `<div class="set-row"><div><b>Color</b><span>${p.flatColor === 'kind' ? 'Each page and kind of device has a color of its own, on its icons and edges' : 'Neutral surfaces with one accent'}</span></div>${seg('flatColor', p.flatColor, [['neutral', 'Neutral'], ['kind', 'By kind']])}</div>` : ''}
        <div class="set-row"><div><b>Accent</b></div><div class="swatches">${Object.entries(ACCENTS[p.skin]).map(([k, c]) => `<button style="--c:${c}" data-act="set" data-k="accent" data-v="${k}" aria-pressed="${p.accent === k}" aria-label="${k}"></button>`).join('')}</div></div>` : '<div class="set-row"><div><b>Mode, accent and background</b><span>Part of the Flat and Studio themes \u00b7 kept as you left them for when you switch back</span></div></div>'}
        ${p.skin === 'studio' ? `<div class="set-row"><div><b>Background</b><span>${TINT_NAMES[p.tint]}${p.tint === 'auto' ? ' \u00b7 shifts from night to dawn, day and dusk' : ''}</span></div><div class="swatches tints">${Object.entries(TINT_SWATCHES).map(([k, c]) => `<button style="--c:${c}" data-act="set" data-k="tint" data-v="${k}" aria-pressed="${p.tint === k}" aria-label="Background: ${TINT_NAMES[k]}"></button>`).join('')}</div></div>` : ''}`)
    + setCard('Lights', setToggle('accentSliders', p.accentSliders, 'Accent-colored light sliders', p.accentSliders ? 'Light tiles and sliders fill in the accent color \u00b7 a color bulb\u2019s own color stays on its icon and paintbrush' : 'Off \u00b7 each light fills in its bulb\u2019s own color'))
    + setCard('Motion', `${setToggle('animations', p.animations, 'Animations', p.animations ? 'Turn off on older or slower displays \u00b7 everything holds still, nothing blurs' : esc(motion?.why || ''))}
        ${p.animations && (MOVING_SKINS.includes(p.skin) || p.weatherFx) ? `<div class="set-row"><div><b>Background motion</b><span>${motion ? esc(motion.why) : ''}</span></div>${seg('motion', p.motion, [['auto', 'Auto'], ['on', 'On'], ['off', 'Off']])}</div>` : ''}`);
}

function hiddenPage({m, p, household, states}) {
  const lists = hiddenLists(p);
  return setCard('Hidden on this display', lists.length ? lists.map(([sec, ids]) => hiddenGroup(m, sec, ids, true, p.showIds)).join('')
    : '<div class="empty">Nothing. Press and hold anything on the dashboard and choose Hide to tidy a section. It only hides it there, on this display.</div>', {sub: lists.length ? itemCount(hiddenTotal(lists)) : ''})
    + (household.hidden.length ? setCard('Hidden on every display', `<div class="hidden-list">${household.hidden.map(id => `<div class="gn"><span>${esc(states[id]?.attributes?.friendly_name || id)}</span><button class="chip" data-act="unhide" data-id="${esc(id)}">Show</button></div>`).join('')}</div>`, {sub: 'An older setting'}) : '');
}
const itemCount = n => `${n} item${n === 1 ? '' : 's'}`;

// A switch for each of Home's other cards (Status has its own above).
function homeCardsCard(ctx) {
  const {p, layout} = ctx, kind = homeKind(layout.name);
  if (!kind) return '';
  const ids = homeCards(kind).filter(id => id !== 'status' && hasCard(ctx, id)), on = ids.filter(id => showsCard(p, id));
  return setCard('Cards on Home', `<div class="page-list cols">${ids.map(id => showRow(`data-act="${on.includes(id) ? 'hide-item' : 'unhide-item'}" data-sec="${HOME_CARDS}" data-id="card.${id}" data-key="hcs-${id}"`, on.includes(id), homeCardName(ctx, id), {ic: HOME_CARD_INFO[id][1]})).join('')}</div>`, {sub: `${on.length} of ${ids.length}`});
}

function homePage(ctx) {
  const {m, p, layout, states} = ctx, {ids, auto} = homePlayers(ctx), names = ids.map(id => m.entities[id].name).join(', ');
  return setCard('', `${pageLayoutRow(ctx, 'home', `Fixed in the ${LAYOUT_NAMES[layout.name]} layout \u00b7 larger screens can rearrange it`)}${setToggle('statusCard', p.statusCard, 'Show Around the house', statusNote(p, layout))}${p.statusCard && hasService(p, 'security') && homeKind(layout.name) ? setToggle('statusAuto', p.statusAuto, 'Open Around the house for something new', p.statusAuto ? 'A collapsed card opens when anything new needs attention, then collapses again once it\u2019s dealt with' : 'Off \u00b7 a collapsed card only updates its number') : ''}
        <div class="set-row inline"><div><b>Shortcuts</b><span>${p.shortcuts.length} on this display</span></div><span class="row-end">${p.shortcuts.length > 1 ? `<button class="chip" data-act="sc-arrange">${icon('grip')}Arrange</button>` : ''}<button class="chip" data-act="add-sc">${icon('plus')}Choose</button></span></div>
        ${layout.name === 'phone' || !m.mediaAll.length ? '' : `<div class="set-row inline"><div><b>Speakers and TVs${m.rooms[p.room] ? ` in ${esc(m.rooms[p.room].name)}` : ''}</b><span>${auto ? (m.rooms[p.room] ? 'Automatic \u00b7 what\u2019s on in the room' : 'None') : esc(names) || 'None'}${m.rooms[p.room] ? layout.name === 'mini' ? ' \u00b7 the Mini layout has no room for them on Home; other layouts show them' : ' \u00b7 each Home room keeps its own' : ''}</span></div><button class="chip" data-act="home-add">${icon('plus')}Choose</button></div>`}
        ${alarmRow(m, p, states)}${timerSourceRow(ctx)}`)
    + homeCardsCard(ctx)
    + hiddenCard(m, p, [`room:${p.room}`, `scenes:${p.room}`]);
}

const ROOM_TILE_NOTES = {large: 'Every room gets a large square tile', short: 'Shorter tiles, so more rooms fit on screen',
  photos: 'Rooms with a photo in Home Assistant\u2019s area settings show it \u00b7 the rest get short tiles'};
function roomsPage(ctx) {
  const {m, p} = ctx;
  return pageCard(ctx, 'rooms')
    + setCard('', `<div class="set-row"><div><b>Room tiles</b><span>${ROOM_TILE_NOTES[p.roomTiles]}</span></div>${seg('roomTiles', p.roomTiles, [['large', 'Large'], ['short', 'Short'], ['photos', 'Photos']])}</div>
      <div class="set-row inline"><div><b>Rooms on this display</b><span>${Object.keys(m.rooms).filter(id => roomOn(p, m, id)).length} of ${Object.keys(m.rooms).length} \u00b7 for Rooms, Climate and Media</span></div><button class="chip" data-act="set-open" data-v="show">Choose</button></div>`)
    + hiddenCard(m, p, ['rooms']);
}

// Where one of Home's two tiles gets its reading (the same choice as holding the tile).
function sourceRow(ctx, which, k, title, note) {
  const {groups} = sourceChoices(ctx, which), cur = ctx.p[k], opt = x => `<option value="${esc(x.id)}" ${x.id === cur ? 'selected' : ''}>${esc(x.name)} \u00b7 ${esc(x.sub)}</option>`;
  return `<div class="set-row"><div><b>${title}</b><span>${note}</span></div><select class="field" data-set="${k}" aria-label="${title}"><option value="">Automatic</option>${groups.length > 1 ? groups.map(g => `<optgroup label="${g.title}">${g.items.map(opt).join('')}</optgroup>`).join('') : groups.flatMap(g => g.items).map(opt).join('')}</select></div>`;
}

// Each room's temperature and where it comes from. A tap chooses the sensor (or leaves it automatic).
function readingsCard({m, p}) {
  const rooms = floorRooms(m).flatMap(([, , rs]) => rs), all = Object.values(m.sensors || {});
  if (!all.length) return '';
  const row = id => {
    const R = m.rooms[id], src = R.picked.temperature || R.sources.temperature[Math.floor((R.sources.temperature.length - 1) / 2)], skipped = all.filter(s => s.room === id && s.left && s.id !== R.picked.humidity).length;
    const note = R.picked.temperature ? `${m.sensors[src].fullName || m.sensors[src].name} \u00b7 chosen here` : src ? R.sources.temperature.length > 1 ? `Automatic \u00b7 ${R.sources.temperature.length} sensors` : 'Automatic \u00b7 1 sensor' : R.offline.temperature.length ? 'Sensor offline' : skipped ? `${itemCount(skipped).replace('item', 'sensor')} left out` : 'No sensor';
    return `<button class="page-row two" data-act="reading-open" data-room="${esc(id)}" data-k="temperature" data-key="rr-${esc(id)}"><span class="t"><b>${esc(R.name)}</b><small>${esc(note)}</small></span><b class="num">${R.temperature == null ? '\u2013' : reading(R.temperature, 'temperature')}</b></button>`;
  };
  return setCard('Room readings', `<p class="set-note">PG Dash picks each room\u2019s sensor, and leaves out ones that look like a fridge, a computer or the outdoors. Tap a room to see why one is missing, or to choose another.</p><div class="page-list cols">${rooms.map(row).join('')}</div>`, {key: 'readings-card'});
}

function climatePage(ctx) {
  const {m, p, weather} = ctx, items = featureItems(m, p, 'thermostats');
  return pageCard(ctx, 'climate')
    + (items.length ? setCard('Thermostats', `<div class="page-list cols">${items.map(i => itemRow(i, itemName(m, i.id))).join('')}</div>`, {sub: `${onOf(items)} on this display`}) : '')
    + readingsCard(ctx)
    + hiddenCard(m, p, ['climate', 'sensors'])
    + (sourceChoices(ctx, 'in').groups.length ? setCard('Inside temperature', sourceRow(ctx, 'in', 'inside', 'Thermostat or sensor', 'For the Inside tile on Home'), {key: 'inside-card'}) : '')
    + setCard('Weather', `${weather ? sourceRow(ctx, 'out', 'weather', 'Source', 'For Home, the forecast and Clock Mode') : '<p class="set-note">Home Assistant has no weather service yet. Once it has one, Home shows it here.</p>'}
        ${clockSwitch('weather', p.clock.weather, 'Weather in Clock Mode', 'The temperature and conditions outside')}
        ${setToggle('weatherFx', p.weatherFx, 'Enhanced animations', p.weatherFx ? 'A moving sky behind Outside on Home and the forecast \u00b7 holds still on slow displays and with Animations off' : 'Off \u00b7 the weather shows as an icon')}`, {key: 'weather-card'});
}

// The one list of speakers and TVs: what's on here is what the Media page, Home and the rooms can show.
function mediaPage(ctx) {
  const {m, p} = ctx, items = featureItems(m, p, 'players');
  const label = i => { const name = itemName(m, i.id), room = m.rooms[m.entities[i.id]?.room]?.name; return room && !name.toLowerCase().includes(room.toLowerCase()) ? `${room} \u00b7 ${name}` : name; };
  return pageCard(ctx, 'media')
    + (m.mediaAll.length ? setCard('Speakers & TVs', `<p class="set-note">The Media page, Home and the rooms show only the ones that are on. Press and hold a name for its entity ID.</p>
        ${items.length ? `<div class="page-list cols">${items.map(i => [i, label(i)]).sort((a, b) => a[1].localeCompare(b[1])).map(([i, name]) => itemRow(i, name, `data-hold="player.${esc(i.id)}"`)).join('')}</div>` : '<div class="empty">None yet. Add one from the full list.</div>'}`,
      {sub: `${onOf(items)} on this display`, key: 'players-card', end: `<button class="chip" data-act="player-add-open">${icon('plus')}Add</button>`}) : '');
}

// What each door and window sensor counts as. PG Dash goes by the name; a tap corrects it on this display.
function contactsCard({m}) {
  const list = contactList(m);
  return list.length ? setCard('Doors & windows', `<p class="set-note">Outside doors and windows raise an alert after 10 minutes open. Inside doors never do. PG Dash goes by each sensor\u2019s name, so tap one to correct it.</p><div class="page-list cols">${list.map(c => `<button class="page-row two" data-act="contact-open" data-id="${esc(c.id)}" data-key="ct-${esc(c.id)}"><span class="ic">${icon(CONTACT_WORDS[c.kind || 'none'][2])}</span><span class="t"><b>${esc(c.name)}</b><small>${CONTACT_WORDS[c.kind || 'none'][0]}${c.set ? ' \u00b7 set here' : ''}</small></span></button>`).join('')}</div>`, {key: 'contacts-card'}) : '';
}

// Whether this display asks before sensitive actions, and Security's arm/disarm panel: off unless chosen, and
// offered only for alarm_control_panel entities that can arm.
function securityPage(ctx) {
  const {m, p} = ctx;
  const panels = m.alarmPanels.map(id => m.entities[id]).filter(e => e && alarmModes(e).length > 1);
  const cur = panels.find(e => e.id === p.alarmPanel);
  return pageCard(ctx, 'security')
    + setCard('', `${setToggle('confirmSecurity', p.confirmSecurity, 'Confirm sensitive security actions', p.confirmSecurity ? 'Asks \u201cAre you sure?\u201d before unlocking a door, opening the garage, or arming or disarming the alarm' : 'Off \u00b7 one tap unlocks, opens, arms or disarms. Home Assistant permissions and alarm PINs still apply')}
        ${panels.length ? `<div class="set-row"><div><b>Alarm panel</b><span>${cur ? 'Arm and disarm from the Security page' : 'Hidden \u00b7 doors, locks and cameras show either way'}</span></div>
          <select class="field" data-set="alarmPanel" aria-label="Alarm panel"><option value="">Off</option>${panels.map(e => `<option value="${esc(e.id)}" ${e === cur ? 'selected' : ''}>${esc(e.fullName)}${e.available ? '' : ' (offline)'}</option>`).join('')}</select></div>` : ''}`)
    + camerasCard(ctx)
    + contactsCard(ctx)
    + hiddenCard(m, p, ['cameras', 'locks', 'doors-out', 'doors-in', 'safety']);
}

// Live view or a snapshot, for each camera on the Security page (the same switch as in its press-and-hold menu).
function camerasCard({m, p}) {
  const ids = arranged(p, 'cameras', m.cameras.filter(id => m.entities[id])), live = p.liveCameras || [];
  if (!ids.length) return '';
  return setCard('Cameras', `<p class="set-note">On: a moving picture on the Security page. Off: a snapshot that refreshes every 10 seconds, lighter on slower displays and the network. Either way, a tap opens the live video.</p>
        <div class="page-list cols">${ids.map(id => showRow(`data-act="cam-live" data-id="${esc(id)}" data-key="scl-${esc(id)}"`, live.includes(id), itemName(m, id), {ic: 'camera', label: `Live view: ${itemName(m, id)}`})).join('')}</div>`,
  {sub: `${ids.filter(id => live.includes(id)).length} of ${ids.length} in live view`, key: 'cameras-card'});
}

// Which calendars this display shows, each with a switch. Off: gone from the Calendar page and Home's Up next.
function calendarPage(ctx) {
  const {m, p} = ctx;
  const off = p.calendarsOff || [], shown = m.calendars.filter(c => !off.includes(c.id)).length;
  return pageCard(ctx, 'calendar')
    + setCard('Calendars', m.calendars.length ? `<div class="page-list cols">${m.calendars.map(c => {
          const on = !off.includes(c.id);
          return `<button class="page-row cal-row" data-act="toggle-cal" data-v="${esc(c.id)}" role="switch" aria-checked="${on}" aria-label="${esc(c.name)} calendar" style="--c:${colorFor(c.id)}"><span class="ic"><i></i></span><b>${esc(c.name)}</b><span class="switch ${on ? 'on' : ''}"><i></i></span></button>`;
        }).join('')}</div>
        ${hasService(p, 'calendar') ? '' : '<p class="set-note">The Calendar page is off on this display, so Home shows no events either. These choices apply when it\u2019s back on.</p>'}`
      : '<div class="empty">Home Assistant has no calendars yet.</div>', {sub: m.calendars.length ? `${shown} of ${m.calendars.length} on this display` : ''})
    + setCard('', clockSwitch('events', p.clock.events, 'Upcoming events in Clock Mode', 'From the calendars on for this display'));
}

function tasksPage(ctx) {
  const {m, p} = ctx;
  const items = featureItems(m, p, 'todos');
  return pageCard(ctx, 'tasks')
    + setCard('To-do lists', items.length ? `<div class="page-list cols">${items.map(i => itemRow(i, itemName(m, i.id))).join('')}</div>` : '<div class="empty">Home Assistant has no to-do lists yet.</div>', {sub: items.length ? `${onOf(items)} on this display` : ''});
}

function alertsPage(ctx) {
  const {p} = ctx;
  const n = p.ignored.length;
  return pageCard(ctx, 'alerts')
    + setCard('', `<div class="set-row inline"><div><b>Ignored issues</b><span>${n ? `${itemCount(n)} on this display` : 'None \u00b7 hold an issue on the Alerts page to ignore it'}</span></div>${n ? '<button class="chip" data-act="show-ignored">Review</button>' : ''}</div>`);
}

// What the Around the house switch does here, including the two cases where it's on and Home still doesn't show the card.
function statusNote(p, layout) {
  if (!p.statusCard) return 'Off \u00b7 turn it on and it comes back the way you left it, open or collapsed';
  if (!showsStatus(p)) return 'Security, Rooms and Media are all off on this display, so it has nothing to show';
  if (layout.name === 'compact' || layout.name === 'mini') return `The ${LAYOUT_NAMES[layout.name]} layout has no room for it \u00b7 other layouts show it`;
  return 'What needs attention, lights on and what\u2019s playing \u00b7 its chevron collapses it';
}

// \u2500\u2500 the overview \u2500\u2500

const some = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
const ifOn = (k, words) => c => (hasService(c.p, k) ? words(c) : 'Page off');
const clockWords = ({p: {clock: c}}) => [c.idle ? `Screensaver after ${c.idle / 60} min` : '', c.schedule ? 'On a schedule' : ''].filter(Boolean).join(' \u00b7 ') || 'Opens only when you ask';

/** Every section: its title, icon, page, and a few words on its current state for the overview. */
const SETTINGS_PAGES = {
  device: ['This Device', 'tablet', devicePage, ({p}) => p.name],
  find: ['Find a Device', 'search', findPage, () => 'See where something is, or add it'],
  show: ['Pages & Rooms', 'grid', showPage, ({m, p}) => `${some(enabledPages(p).length, 'page')} \u00b7 ${some(Object.keys(m.rooms).filter(id => roomOn(p, m, id)).length, 'room')}`],
  navigation: ['Layout & Default Page', 'layout', navigationPage, ({p}) => `${LAYOUT_NAMES[p.layout]} \u00b7 opens on ${pageName(startPage(p))}`],
  look: ['Appearance', 'brush', lookPage, ({p}) => [SKIN_INFO[p.skin][0], MODE_SKINS.includes(p.skin) ? {auto: 'Auto', dark: 'Dark', light: 'Light'}[p.theme] : '', p.animations ? '' : 'Animations off'].filter(Boolean).join(' \u00b7 ')],
  clock: ['Clock Mode', 'moon', clockCard, clockWords],
  hidden: ['Hidden Items', 'eyeoff', hiddenPage, ({p, household}) => { const n = hiddenTotal(hiddenLists(p)) + household.hidden.length; return n ? itemCount(n) : 'None'; }],
  backup: ['Backup & Reset', 'refresh', backupCard, () => 'Refresh \u00b7 Export \u00b7 Import'],
  home: ['Home Page', 'home', homePage, ({p}) => `${some(p.shortcuts.length, 'shortcut')} \u00b7 Around the house ${p.statusCard ? 'on' : 'off'}`],
  rooms: ['Rooms', 'grid', roomsPage, ifOn('rooms', ({m, p}) => some(Object.keys(m.rooms).filter(id => roomOn(p, m, id)).length, 'room'))],
  climate: ['Climate & Weather', 'thermo', climatePage, ifOn('climate', ({m, p}) => { const n = featureItems(m, p, 'thermostats').filter(i => i.on).length; return n ? some(n, 'thermostat') : 'Room temperatures'; })],
  media: ['Media', 'music', mediaPage, ifOn('media', ({m, p}) => `${featureItems(m, p, 'players').filter(i => i.on).length} speakers & TVs`)],
  security: ['Security', 'shield', securityPage, ifOn('security', ({p}) => (p.confirmSecurity ? 'Asks before unlocking' : 'Doesn\u2019t ask before unlocking'))],
  calendar: ['Calendar', 'calendar', calendarPage, ifOn('calendar', ({m, p}) => some(m.calendars.filter(c => !(p.calendarsOff || []).includes(c.id)).length, 'calendar'))],
  tasks: ['Tasks', 'tasks', tasksPage, ifOn('tasks', ({m, p}) => some(featureItems(m, p, 'todos').filter(i => i.on).length, 'list'))],
  alerts: ['Alerts', 'bell', alertsPage, ifOn('alerts', ({p}) => (p.ignored.length ? `${p.ignored.length} ignored` : 'Nothing ignored'))],
  about: ['About', 'info', aboutCard, ({version}) => `Version ${version}`],
};
const SETTINGS_GROUPS = [['Device', ['device', 'find', 'show', 'navigation', 'look', 'clock', 'hidden', 'backup']], ['Pages & features', ['home', 'rooms', 'climate', 'media', 'security', 'calendar', 'tasks', 'alerts']], ['Support', ['about']]];

/** Is there room for the list and the open section side by side? Otherwise each is a screen of its own. */
const settingsSplit = layout => (layout.name === 'wide' || layout.name === 'compact') && layout.width >= 960;

function settingsList(ctx, open) {
  return SETTINGS_GROUPS.map(([title, ids]) => `<section class="card set-group" data-key="sg-${ids[0]}"><h2 class="sect-t">${title}</h2>${ids.map(id => {
    const [name, ic, , words] = SETTINGS_PAGES[id], shown = id === 'device' && ctx.p.deviceType ? {phone: 'phone', desktop: 'monitor'}[ctx.p.deviceType] || ic : ic;
    return `<button class="set-link" data-act="set-open" data-v="${id}" data-key="sl-${id}" ${open === id ? 'aria-current="page"' : ''}><span class="ic">${icon(shown)}</span><span class="t"><b>${name}</b><small>${esc(words(ctx))}</small></span><span class="go">${icon('chev')}</span></button>`;
  }).join('')}</section>`).join('');
}

/** Settings under Interface lock: the switch that turns it off comes first, and everything that would change the dashboard waits behind it. */
function lockedSettings(ctx) {
  return `<div class="settings-v view" data-key="settings-locked"><div class="page-h"><h1>Settings</h1><span class="sub">${esc(ctx.p.name)}</span></div>
    <div class="set-col">${setCard('', `<div class="lock-on"><span class="ic">${icon('lock')}</span><div><b>Interface lock is on</b><span>${LOCK_NOTE}</span></div></div>
        <button class="btn primary" data-act="set" data-k="locked" data-v="false">${icon('unlock')}Turn off Interface lock</button>`, {key: 'locked-card'})}
      ${setCard('', `<div class="set-row inline"><div><b>Dashboard Tutorial</b><span>How to tap, slide, change colors and hold</span></div><button class="chip" data-act="lesson-open-again">${icon('hand')}Start</button></div>
        <div class="set-row inline"><div><b>Refresh Dashboard</b><span>Loads the page again</span></div><button class="chip" data-act="refresh-page">${icon('refresh')}Refresh</button></div>`, {key: 'locked-more'})}
      ${aboutCard(ctx)}</div></div>`;
}

/** `ctx.section`: the open section, or null for the overview (beside it, on a wide screen, the first section). */
function renderSettings(ctx) {
  if (ctx.p.locked) return lockedSettings(ctx);
  const {p, layout, synced} = ctx, split = settingsSplit(layout), open = SETTINGS_PAGES[ctx.section] ? ctx.section : split ? 'device' : null;
  const note = synced ? 'Saved to Home Assistant' : 'Saved on this display \u00b7 will sync when Home Assistant is reachable';
  const page = open && `<div class="set-col">${SETTINGS_PAGES[open][2](ctx)}</div>`, title = open && SETTINGS_PAGES[open][0];
  if (open && !split) return `<div class="settings-v view" data-key="settings-${open}">
    <div class="page-h set-h"><button class="iconbtn" data-act="set-open" data-v="" aria-label="Back to Settings">${icon('back')}</button><h1 tabindex="-1">${title}</h1>${synced ? '' : `<span class="syncnote">${note}</span>`}</div>
    ${page}
  </div>`;
  const head = `<div class="page-h"><h1>Settings</h1><span class="sub">${esc(p.name)}</span><span class="syncnote">${note}</span></div>`;
  return split ? `<div class="settings-v split view" data-key="settings">${head}
    <div class="set-split"><nav class="set-list" aria-label="Settings sections">${settingsList(ctx, open)}</nav>
      <div class="set-pane" data-key="sp-${open}"><h2 class="set-title">${title}</h2>${page}</div></div>
  </div>` : `<div class="settings-v view" data-key="settings">${head}
    <div class="set-list">${settingsList(ctx, null)}</div>
  </div>`;
}

// \u2500\u2500 src/core/transfer.js
// Moving a display's settings to another device: the export file, checking one before it's used, and what it changes here.
// Pure functions: nothing is saved by this file, so a bad import can't leave a display half changed.


const EXPORT_FORMAT = 'pg-dash-settings';
/** The file format's version. A change an older PG Dash would misread needs a new number; new settings alone don't. */
const EXPORT_VERSION = 1;
const EXPORT_MAX_BYTES = 1e6;

const isObj = v => !!v && typeof v === 'object' && !Array.isArray(v);
const aText = v => typeof v === 'string', aFlag = v => typeof v === 'boolean', aNumber = v => Number.isFinite(v);
const aList = v => Array.isArray(v) && v.every(aText), orNull = f => v => v === null || f(v);
const aNames = v => isObj(v) && Object.values(v).every(aText);
const aSections = v => isObj(v) && Object.values(v).every(aList);

// The settings that travel, with the kind of value each must hold. Left out on purpose: the profile's id, the interface lock,
// whether the touch lesson was done here,
// the sync time, the (switched off) size, and everything in DEVICE_SETTINGS.
const PORTABLE = {
  name: aText, room: orNull(aText), preset: orNull(aText), rooms: v => v === 'all' || aList(v), roomsOff: aList, services: aList, pageOrder: aList, shortcuts: aList, homePlayers: orNull(aList), roomPlayers: aSections, mediaAdded: aList, placed: aNames, roomSensors: aNames, contactKinds: aNames, vehicleKinds: aNames, volumeFrom: aNames,
  aliases: aNames, hidden: aSections, order: aSections, liveCameras: aList, alarm: orNull(aText), timer: orNull(aText), weather: orNull(aText), inside: orNull(aText), alarmPanel: orNull(aText),
  confirmSecurity: aFlag, showIds: aFlag, statusCard: aFlag, statusOpen: aFlag, statusAuto: aFlag, agendaOpen: aFlag, shortcutsOpen: aFlag, houseOpen: aFlag, peopleOpen: aFlag, homeLayout: isObj, pageLayouts: isObj, person: orNull(aText), calendarsOff: aList, ignored: aList, dock: aText, dockWide: aText, dockPhone: aText, defaultPage: aText, idleHome: aNumber,
  unitTemp: aText, timeFormat: aText, unitMeasure: aText,
  skin: aText, theme: aText, accent: aText, accentSliders: aFlag, weatherFx: aFlag, flatColor: aText, roomTiles: aText, tint: aText, clock: isObj,
};
const CLOCK_KINDS = {idle: aNumber, schedule: aFlag, from: aText, to: aText, date: aFlag, weather: aFlag, events: aFlag, shift: aFlag, dim: aFlag, tapClose: aFlag, actions: orNull(aList)};
// What the old device was. Its system, type and size are only shown; layout and motion are used if someone asks for them.
const DEVICE_KINDS = {os: orNull(aText), deviceType: orNull(aText), deviceSize: orNull(aText), layout: aText, motion: aText, animations: aFlag};
/** The device settings an import can bring along when asked. */
const FIT_SETTINGS = ['layout', 'motion', 'animations'];
const ACCENT_NAMES = ['blue', 'sky', 'mint', 'iris', 'coral', 'amber'];
const CHOICES = ['dock', 'dockWide', 'dockPhone', 'defaultPage', 'idleHome', 'skin', 'theme', 'accent', 'tint', 'alarm', 'timer', 'weather', 'inside', 'alarmPanel', 'person', 'unitTemp', 'timeFormat', 'unitMeasure'];

const only = (from, kinds) => Object.fromEntries(Object.keys(kinds).filter(k => from[k] !== undefined).map(k => [k, from[k]]));

/** The file for one display, as text. */
function exportSettings(profile, {version = '', now = new Date()} = {}) {
  const p = normalizeProfile(profile);
  return JSON.stringify({format: EXPORT_FORMAT, version: EXPORT_VERSION, app: version, exportedAt: now.toISOString(),
    device: only(p, DEVICE_KINDS), settings: only(p, PORTABLE)}, null, 2) + '\n';
}

/** "pg-dash-kitchen-display-2026-12-12.json" */
function exportFileName(profile, now = new Date()) {
  const name = String(profile.name || '').normalize('NFKD').replace(/[^\w]+/g, '-').replace(/^-+|-+$/g, '').toLowerCase().slice(0, 40);
  const two = n => String(n).padStart(2, '0');
  return `pg-dash-${name || 'display'}-${now.getFullYear()}-${two(now.getMonth() + 1)}-${two(now.getDate())}.json`;
}

/** Checks a whole file. \u2192 {file} when every part of it can be trusted, otherwise {error} in words for the person who chose it. */
function readSettings(text) {
  if (!aText(text) || !text.trim()) return {error: 'The file is empty.'};
  if (text.length > EXPORT_MAX_BYTES) return {error: 'The file is too big to be a PG Dash settings file.'};
  let f;
  try { f = JSON.parse(text.replace(/^\ufeff/, '')); } catch { return {error: 'This isn\u2019t a complete PG Dash settings file. It may be damaged or cut short.'}; }
  if (!isObj(f) || f.format !== EXPORT_FORMAT) return {error: 'This isn\u2019t a PG Dash settings file.'};
  if (!Number.isInteger(f.version) || f.version < 1) return {error: 'The file doesn\u2019t say which version it is, so it can\u2019t be used.'};
  if (f.version > EXPORT_VERSION) return {error: 'This file comes from a newer PG Dash. Update PG Dash on this device, then try again.'};
  if (!isObj(f.settings) || (f.device !== undefined && !isObj(f.device))) return {error: 'The file has no settings in it.'};
  const bad = (values, kinds) => Object.keys(kinds).find(k => values[k] !== undefined && !kinds[k](values[k]));
  const wrong = bad(f.settings, PORTABLE) || (f.settings.clock && bad(f.settings.clock, CLOCK_KINDS)) || bad(f.device || {}, DEVICE_KINDS);
  if (wrong) return {error: `The file is damaged: \u201c${wrong}\u201d holds something PG Dash can\u2019t read.`};
  const settings = only(f.settings, PORTABLE);
  if (!Object.keys(settings).length) return {error: 'The file has no settings in it.'};
  return {file: {settings, device: only(f.device || {}, DEVICE_KINDS), app: aText(f.app) ? f.app.slice(0, 20) : '', exportedAt: Date.parse(f.exportedAt) || null}};
}

/**
 * What importing `file` would make of this display. Nothing is saved.
 * - Anything Home Assistant no longer has (`has.entity`, `has.area`, `has.device`) is left out and counted in `missing`.
 * - A choice this version doesn't offer keeps this display's own value and is listed in `unsupported`.
 * - The system, device type and size are always this display's own; layout and motion too, unless `fit`.
 * @param {object} current  this display's profile
 * @param {{entity: (id: string) => boolean, area: (id: string) => boolean, device: (id: string) => boolean}} has
 * @param {{fit?: boolean, keepName?: boolean}} [o]
 */
function planImport(file, current, has, {fit = false, keepName = false} = {}) {
  const gone = new Set(), unsupported = [], s = {...file.settings};
  const there = id => {
    const ok = id.startsWith('pg.') || id.startsWith('card.') || (id.startsWith('area.') ? has.area(id.slice(5)) : has.entity(id));
    if (!ok && ITEM_ID.test(id)) gone.add(id);
    return ok;
  };
  const area = id => { const ok = has.area(id); if (!ok) gone.add(`area.${id}`); return ok; };
  // A list that loses everything goes back to automatic, rather than to an empty one nobody chose.
  const keep = (list, empty, test = there) => { const left = list.filter(test); return list.length && !left.length ? empty : left; };
  const sections = v => Object.fromEntries(Object.entries(v).filter(([k]) => !/^(room|sensors):/.test(k) || area(k.split(':')[1])).map(([k, ids]) => [k, ids.filter(there)]));

  if (keepName) delete s.name;
  if (s.room && !area(s.room)) s.room = null;
  if (Array.isArray(s.rooms)) s.rooms = keep(s.rooms, 'all', area);
  if (s.roomsOff) s.roomsOff = s.roomsOff.filter(area);
  if (s.shortcuts) s.shortcuts = keep(s.shortcuts, []);
  // A file from before 2.7 has one list of Home players: it belongs to the Home room it came with.
  if (s.homePlayers) s.roomPlayers = {[(s.room === undefined ? current.room : s.room) || '']: s.homePlayers, ...s.roomPlayers};
  delete s.homePlayers;
  if (s.roomPlayers) s.roomPlayers = Object.fromEntries(Object.entries(s.roomPlayers).filter(([r]) => !r || area(r)).map(([r, ids]) => [r, keep(ids, null)]).filter(([, ids]) => ids));
  if (s.mediaAdded) s.mediaAdded = s.mediaAdded.filter(there);
  if (s.calendarsOff) s.calendarsOff = keep(s.calendarsOff, []);
  if (s.aliases) s.aliases = Object.fromEntries(Object.entries(s.aliases).filter(([id]) => there(id)));
  // A device added to a room that isn't here keeps its place on the display, without the room.
  if (s.placed) s.placed = Object.fromEntries(Object.entries(s.placed).filter(([id]) => there(id)).map(([id, r]) => [id, r && !area(r) ? '' : r]));
  if (s.roomSensors) s.roomSensors = Object.fromEntries(Object.entries(s.roomSensors).filter(([k, id]) => area(k.split('|')[0]) && there(id)));
  if (s.contactKinds) s.contactKinds = Object.fromEntries(Object.entries(s.contactKinds).filter(([id]) => there(id)));
  if (s.vehicleKinds) s.vehicleKinds = Object.fromEntries(Object.entries(s.vehicleKinds).filter(([d]) => has.device(d)));
  if (s.volumeFrom) s.volumeFrom = Object.fromEntries(Object.entries(s.volumeFrom).filter(([id, from]) => there(id) && there(from)));
  for (const k of ['hidden', 'order']) if (s[k]) s[k] = sections(s[k]);
  for (const k of ['alarm', 'timer', 'weather', 'inside', 'alarmPanel', 'person']) if (s[k] && s[k] !== 'off' && s[k] !== 'kiosk' && !there(s[k])) s[k] = null;
  if (s.ignored) s.ignored = s.ignored.filter(k => !/^(battery|offline)\|/.test(k) || has.device(k.slice(k.indexOf('|') + 1)));
  if (s.clock) s.clock = {...current.clock, ...s.clock, ...(s.clock.actions ? {actions: keep(s.clock.actions, null)} : {})};

  if (fit) for (const k of FIT_SETTINGS) if (file.device[k] !== undefined) s[k] = file.device[k];
  const merged = {...current, ...s, navV: 2};
  const next = normalizeProfile(merged, current.id);
  for (const k of [...CHOICES, ...(fit ? ['layout', 'motion'] : [])]) {
    if (s[k] === undefined || (k === 'accent' ? ACCENT_NAMES.includes(s[k]) : next[k] === s[k])) continue;
    next[k] = current[k];
    unsupported.push(k);
  }
  return {profile: {...next, os: current.os, deviceType: current.deviceType, deviceSize: current.deviceSize}, missing: gone.size, unsupported};
}

// \u2500\u2500 src/core/refresh.js
// Refresh Dashboard: makes sure the next load gets PG Dash from Home Assistant, not from a copy kept on the device.
// Home Assistant lets browsers keep files in /local for a month without asking again, and its service worker (on https, and in
// kiosk apps that count the address as secure) keeps its own copy for a day. A plain reload goes through both, so a build
// replaced under the same name wouldn't show.

/** Where this script was loaded from, out of an error's stack: the one way that works for modules and plain scripts alike. */
function scriptUrlOf(stack) {
  return String(stack || '').match(/(https?:\/\/[^\s()]+?\.js(?:\?[^\s():]*)?)(?::\d+)+/)?.[1] || null;
}

/**
 * Replaces the stored copies of the script with a fresh one. \u2192 false when Home Assistant doesn't answer: reloading then would
 * swap a working page for the browser's error page. Anything else that goes wrong still allows the reload.
 * @param {object} d  url (the script), origin (the page's), fetch, caches (undefined outside secure pages), wait (ms before giving up)
 */
async function freshenScript({url, origin, fetch, caches, wait = 8000}) {
  const limit = p => Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error('timeout')), wait))]);
  const own = !!url && url.startsWith(`${origin}/`);
  // HEAD isn't answered by the service worker, so this is Home Assistant itself. Any answer will do.
  try { await limit(fetch(own ? url : `${origin}/`, {method: 'HEAD', cache: 'no-store'})); } catch { return false; }
  if (!own) return true;
  try { for (const name of (await caches?.keys()) || []) await (await caches.open(name)).delete(url); } catch { /* no access: the next step still helps */ }
  // 'reload' goes to the server and stores the answer, which is what the page then loads.
  try { await limit(fetch(url, {cache: 'reload', credentials: 'same-origin'}).then(r => r.blob())); } catch { /* the reload asks again */ }
  return true;
}

// \u2500\u2500 src/core/firstrun.js
// First run after install: offer an admin a ready-made PG Dash dashboard at the top of their sidebar.
// Pure parts only; the prompt and the calls are in src/ui/firstrun.js.
const BOARD_PATH = 'pg-dash';
const BOARD_MARK_KEY = 'pg_dash_setup';   // frontend user data: {state: 'created' | 'dismissed' | 'existing', at}
const SIDEBAR_KEY = 'sidebar';            // Home Assistant's own per-user sidebar order: {panelOrder, hiddenPanels}

// Any dashboard that already holds the card (or the pre-1.0 `custom:pg-dash`) means PG Dash is set up.
function boardHasCard(config) {
  try { return JSON.stringify(config ?? {}).includes('"custom:pg-dash'); } catch { return false; }
}

// A URL path no dashboard uses yet: pg-dash, then pg-dash-2, pg-dash-3\u2026
function boardPath(dashboards) {
  const used = new Set((dashboards || []).map(d => d?.url_path));
  if (!used.has(BOARD_PATH)) return BOARD_PATH;
  for (let i = 2; ; i++) if (!used.has(`${BOARD_PATH}-${i}`)) return `${BOARD_PATH}-${i}`;
}

function boardCreateMsg(path) {
  return {type: 'lovelace/dashboards/create', url_path: path, title: 'PG Dash', icon: 'mdi:tablet-dashboard', show_in_sidebar: true, require_admin: false, mode: 'storage'};
}

// The same view the README's manual steps give.
function boardConfig() {
  return {views: [{title: 'Home', path: 'home', type: 'panel', cards: [{type: 'custom:pg-dash-next'}]}]};
}

// Puts `path` first and unhides it; every other panel keeps its place after it.
function sidebarFirst(value, path) {
  const v = value && typeof value === 'object' && !Array.isArray(value) ? value : {};
  const list = x => (Array.isArray(x) ? x : []).filter(p => typeof p === 'string' && p !== path);
  return {...v, panelOrder: [path, ...list(v.panelOrder)], hiddenPanels: list(v.hiddenPanels)};
}

// Ask once, only an admin, only where PG Dash isn't already in use.
function boardOffer({admin, mark, cardSeen, displays, inUse}) {
  return !!admin && !mark && !cardSeen && !(displays > 0) && !inUse;
}

// \u2500\u2500 src/ui/firstrun.js
// The one-time "Set up PG Dash?" prompt. It runs when the module loads on any dashboard, even one without the card,
// so a fresh install offers itself right after the browser reloads.


const BOARD_CSS = `:host{position:fixed;inset:0;z-index:9999;display:grid;place-items:center;background:rgba(0,0,0,.45);font-family:var(--ha-font-family-body,Roboto,system-ui,sans-serif)}
.bx{width:min(420px,calc(100% - 32px));box-sizing:border-box;padding:24px;border-radius:20px;background:var(--card-background-color,#1c1c1e);color:var(--primary-text-color,#fff);box-shadow:0 12px 40px rgba(0,0,0,.4)}
h2{margin:0 0 8px;font-size:20px;font-weight:600}p{margin:0 0 16px;line-height:1.45;color:var(--secondary-text-color,#aaa);font-size:14px}
label{display:flex;gap:10px;align-items:center;margin:0 0 20px;font-size:14px;cursor:pointer}input{width:18px;height:18px;accent-color:var(--primary-color,#03a9f4)}
.row{display:flex;gap:10px;justify-content:flex-end}button{font:inherit;font-size:14px;font-weight:600;padding:10px 18px;border-radius:999px;border:0;cursor:pointer}
.no{background:transparent;color:var(--primary-text-color,#fff)}.yes{background:var(--primary-color,#03a9f4);color:var(--text-primary-color,#fff)}button:disabled{opacity:.5;cursor:default}
.err{color:var(--error-color,#db4437);margin:-8px 0 16px}`;

function offerBoard(win = window) {
  if (win.__pgDashBoardOffer) return;
  win.__pgDashBoardOffer = true;
  let tries = 0;
  const wait = () => {
    const hass = win.document.querySelector('home-assistant')?.hass;
    if (hass?.connection && hass.user) return void setTimeout(() => boardCheck(win, hass), 3000);   // gives cards on the page time to connect
    if (++tries < 40) setTimeout(wait, 500);
  };
  wait();
}

async function boardCheck(win, hass) {
  if (!hass.user.is_admin) return;
  const send = m => hass.connection.sendMessagePromise(m);
  const data = async key => (await send({type: 'frontend/get_user_data', key}).catch(() => null))?.value;
  try {
    const mark = await data(BOARD_MARK_KEY);
    if (mark) return;
    const displays = Object.keys((await data(PROFILE_KEY))?.displays || {}).length;
    const dashboards = await send({type: 'lovelace/dashboards/list'});
    const inUse = displays > 0 || !!win.__pgDashCardSeen || await boardsUseCard(send, dashboards);
    if (!boardOffer({admin: true, mark, cardSeen: !!win.__pgDashCardSeen, displays, inUse})) return boardMark(send, 'existing');
    boardPrompt(win, send, dashboards);
  } catch (e) { console.info('PG Dash: skipped the setup offer', e?.message || e); }
}

async function boardsUseCard(send, dashboards) {
  const paths = [null, ...(dashboards || []).filter(d => d.mode !== 'yaml').map(d => d.url_path)];
  for (const url_path of paths) {
    const config = await send({type: 'lovelace/config', url_path, force: false}).catch(() => null);
    if (boardHasCard(config)) return true;
  }
  return false;
}

const boardMark = (send, state) => send({type: 'frontend/set_user_data', key: BOARD_MARK_KEY, value: {state, at: new Date().toISOString()}});

function boardPrompt(win, send, dashboards) {
  const host = win.document.createElement('pg-dash-setup');
  const root = host.attachShadow({mode: 'open'});
  root.innerHTML = `<style>${BOARD_CSS}</style><div class="bx" role="dialog" aria-modal="true" aria-label="Set up PG Dash">
    <h2>Set up PG Dash?</h2>
    <p>PG Dash is installed. It can create its own dashboard now, ready to open on each tablet, display or phone.</p>
    <label><input type="checkbox" checked> Put it at the top of my sidebar</label>
    <p class="err" hidden></p>
    <div class="row"><button class="no">No thanks</button><button class="yes">Set up</button></div></div>`;
  const [no, yes] = root.querySelectorAll('button'), err = root.querySelector('.err'), top = root.querySelector('input');
  no.onclick = () => { host.remove(); boardMark(send, 'dismissed').catch(() => {}); };
  yes.onclick = async () => {
    no.disabled = yes.disabled = true;
    yes.textContent = 'Setting up\u2026';
    try {
      const path = await boardCreate(win, send, dashboards, top.checked);
      await boardMark(send, 'created').catch(() => {});
      win.location.assign(`/${path}`);
    } catch (e) {
      err.textContent = `That didn't work: ${e?.message || e}. You can still set it up by hand, as the README shows.`;
      err.hidden = false;
      no.disabled = yes.disabled = false;
      yes.textContent = 'Try again';
    }
  };
  win.document.body.append(host);
  yes.focus();
}

async function boardCreate(win, send, dashboards, first) {
  const path = boardPath(dashboards);
  const msg = boardCreateMsg(path);
  await send(msg).catch(e => { if (e?.code !== 'invalid_format') throw e; const {mode, ...rest} = msg; return send(rest); });
  await send({type: 'lovelace/config/save', url_path: path, config: boardConfig()});
  if (first) {
    const now = (await send({type: 'frontend/get_user_data', key: SIDEBAR_KEY}).catch(() => null))?.value;
    const next = sidebarFirst(now, path);
    await send({type: 'frontend/set_user_data', key: SIDEBAR_KEY, value: next}).catch(() => {});
    try {   // Home Assistant before the sidebar moved to user data kept the order in this browser
      win.localStorage.setItem('sidebarPanelOrder', JSON.stringify(next.panelOrder));
      win.localStorage.setItem('sidebarHiddenPanels', JSON.stringify(next.hiddenPanels));
    } catch {}
  }
  return path;
}

// \u2500\u2500 src/core/selfupdate.js
// Keeping a display on the PG Dash that Home Assistant has installed (item 14).
// Two things put an old version on screen:
//  1. Two dashboard resources load PG Dash (say an old /local/pg-dash-next.js beside the Marketplace's /hacsfiles copy). Both
//     load, the first to finish defines the card and the other is ignored, so which version shows changes from load to load.
//     Refreshing can't fix that: the old file is still on disk. Alerts names the extra resource so it can be removed.
//  2. A copy kept on the device (the browser's cache, or the service worker's) outlives an update. When PG Dash's update entity
//     says a newer version is installed, the display refreshes its copies and reloads once, at a quiet moment.

const cleanVersion = v => String(v ?? '').trim().replace(/^v/i, '');

/** < 0 when a is older than b. Missing parts count as 0; anything after a "-" is ignored. */
function compareVersions(a, b) {
  const parts = v => cleanVersion(v).split('-')[0].split('.').map(n => parseInt(n, 10) || 0);
  const x = parts(a), y = parts(b);
  for (let i = 0; i < Math.max(x.length, y.length); i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) - (y[i] || 0);
  return 0;
}

const PG_DASH = /pg[\s_-]*dash[\s_-]*\(?\s*next/i;

/** The version of PG Dash Home Assistant has installed, from its update entity (the Marketplace's), or null. */
function installedVersion(states) {
  for (const [id, s] of Object.entries(states || {})) {
    if (!id.startsWith('update.')) continue;
    const a = s?.attributes || {};
    if (PG_DASH.test(`${id} ${a.title || ''} ${a.friendly_name || ''}`) && a.installed_version) return cleanVersion(a.installed_version);
  }
  return null;
}

/** The dashboard resources that load PG Dash, from lovelace/resources. */
const pgDashResources = list => (list || []).filter(r => /\/pg-dash-next[^/]*\.js(\?|$)/i.test(String(r?.url || '')));

const HEAL_KEY = 'pg-dash-next:heal';
const HEAL_GAP = 30 * 60000;   // one automatic reload per installed version in this long: a copy that won't freshen can't loop

/**
 * What to do about the version this display runs.
 * @param {object} d  running (this build), installed (update entity), resources (PG Dash's), last ({to, at} from HEAL_KEY), now
 * @returns {{reload: boolean, issues: object[]}}  issues are repair-shaped, for Alerts
 */
function healPlan({running, installed, resources = [], last = null, now = Date.now()}) {
  const issues = [];
  if (resources.length > 1) {
    issues.push({domain: 'pg_dash', issue_id: 'two_copies', severity: 'error', page: '/config/lovelace/resources',
      title: 'PG Dash is set up twice', detail: `Remove all but one in Settings \u2192 Dashboards \u2192 Resources: ${resources.map(r => r.url).join(' \u00b7 ')}`});
  }
  const old = !!installed && compareVersions(running, installed) < 0;
  const tried = !!last && last.to === installed && now - (last.at || 0) < HEAL_GAP;
  if (old && tried) {
    issues.push({domain: 'pg_dash', issue_id: 'old_copy', severity: 'error', page: '/config/lovelace/resources',
      title: `This display runs PG Dash ${cleanVersion(running)}`, detail: `Home Assistant has ${installed}. Refreshing didn't help, so an older copy is still being loaded.`});
  }
  return {reload: old && !tried, issues};
}

/** The absolute addresses to refresh before reloading: every PG Dash resource, and the copy that's running. */
function healUrls(resources, running, origin) {
  const urls = new Set();
  for (const r of resources || []) { try { urls.add(new URL(r.url, `${origin}/`).href); } catch { /* not an address */ } }
  if (running) urls.add(running);
  return [...urls];
}

// \u2500\u2500 src/ui/setup.js
// Device setup: one question per screen (system, device type, tablet size or screen resolution, Home room), then Quick Setup on a new display. Shown on
// its first run, once (without Quick Setup) on displays set up before device profiles existed, and from Settings. Nothing is saved until the end.





const OS_CHOICES = [['ios', 'tabletup', 'iPhone and iPad'], ['android', 'android', 'Phones, tablets, Fire tablets, converted smart displays'], ['computer', 'monitor', 'Windows, Mac, Linux, ChromeOS']];
const TYPE_ICONS = {phone: 'phone', tablet: 'tablet'};
const TYPE_NOTES = {
  ios: {phone: 'iPhone', tablet: 'iPad'},
  android: {phone: 'Any Android phone', tablet: 'Includes Fire tablets and smart displays'},
};

/** A tablet drawn to scale, so the sizes can be compared at a glance. */
function sizeGlyph({inches, ratio}) {
  const k = 4.1, h = inches * k / Math.hypot(1, ratio), w = h * ratio, x = (60 - w) / 2, y = (36 - h) / 2, n = v => v.toFixed(1);
  return `<svg class="dev" viewBox="0 0 60 36" aria-hidden="true"><rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" rx="2.6"/><path d="M${n(30 - w * .12)} ${n(y + h - 2.6)}h${n(w * .24)}"/></svg>`;
}

/** A computer screen: a laptop for the low resolutions, then monitors that grow with theirs, each with its resolution on it. */
function pcGlyph({inches, laptop, tag}) {
  const h = inches * 1.9, w = h * 16 / 9, x = (60 - w) / 2, y = (32 - h) / 2, b = y + h, n = v => v.toFixed(1);
  const stand = laptop ? `M${n(x - 4)} ${n(b + 2.4)}h${n(w + 8)}` : `M30 ${n(b)}v3M${n(30 - w * .16)} ${n(b + 3)}h${n(w * .32)}`;
  return `<svg class="dev pc" viewBox="0 0 60 36" aria-hidden="true"><rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" rx="1.8"/><path d="${stand}"/><text x="30" y="${n(y + h / 2 + 2.3)}">${tag}</text></svg>`;
}

const choice = (value, picked, art, label, range, note, tag = '') => `<button class="dchoice" data-act="setup-pick" data-v="${esc(value)}" aria-pressed="${picked}">
    ${art}<b>${esc(label)}</b>${range ? `<span class="rng">${esc(range)}</span>` : ''}<small>${esc(note)}</small>${tag ? `<i class="tag">${esc(tag)}</i>` : ''}</button>`;

const QUESTIONS = {
  os: () => ['What does this device run?', 'For a converted device, choose what it runs now.'],
  deviceType: () => ['What kind of device is it?', ''],
  deviceSize: s => (s.os === 'ios' ? ['Which iPad is it?', 'Choose the closest screen size.'] : s.os === 'computer' ? ['What\u2019s the screen\u2019s resolution?', 'The screen\u2019s own resolution, not the window\u2019s size. Choose the closest one.'] : ['How big is the screen?', 'Measured corner to corner. Choose the closest one.']),
  room: () => ['Which room is this device in?', 'Home shows this room\u2019s lights, fans and media. Choose None for a device that moves around or covers the whole house.'],
  preset: s => ['How will this display be used?', s.quick ? 'Choose a starting point. You can adjust what it suggests before anything changes.' : 'Choose a starting point. Next, you can turn pages, rooms and devices on or off.'],
  review: s => [s.quick === 'adjust' ? 'Devices on this display' : `Review ${PRESETS[s.preset].label}`, 'Tap anything to turn it on or off here. Other displays and Home Assistant permissions don\u2019t change.'],
};

const TAG = 'Detected';

/** `seen` is detectDevice()'s answer. Its type and size only count while the chosen system (and type) match what was detected. */
function body(s, m, seen, p) {
  if (s.step === 'preset') return presetChoices(s, m, s.quick ? p?.room : s.room, s.quick ? p?.preset : null);
  if (s.step === 'review') return s.draft ? quickReview(s, m) : '';
  const type = seen.os === s.os ? seen.deviceType : null, size = type === s.deviceType ? seen.deviceSize : null;
  if (s.step === 'os') return `<div class="dchoices">${OS_CHOICES.map(([id, ic, note]) => choice(id, s.os === id, icon(ic), OS_NAMES[id], '', note, seen.os === id ? TAG : '')).join('')}</div>`;
  if (s.step === 'deviceType') return `<div class="dchoices">${typesFor(s.os).map(id => choice(id, s.deviceType === id, icon(TYPE_ICONS[id]), TYPE_NAMES[id], '', TYPE_NOTES[s.os][id], type === id ? TAG : '')).join('')}</div>`;
  if (s.step === 'deviceSize') return `<div class="dchoices sizes">${sizesFor(s.os).map(z => choice(z.id, s.deviceSize === z.id, s.os === 'computer' ? pcGlyph(z) : sizeGlyph(z), z.label, z.range, z.note, size === z.id ? TAG : '')).join('')}</div>`;
  const floors = [...m.floors.map(f => [f.name, f.rooms]), ...(m.unassignedRooms.length ? [[m.floors.some(f => f.rooms.length) ? 'Other' : 'Rooms', m.unassignedRooms]] : [])].filter(([, rs]) => rs.length);
  const chip = (id, name) => `<button class="chip" data-act="setup-pick" data-v="${esc(id)}" aria-pressed="${s.room === id}">${esc(name)}</button>`;
  return `<div class="pickrooms none">${chip('', 'None')}</div>
    ${floors.length ? floors.map(([name, rs]) => `<div class="floor-t">${esc(name)}</div><div class="pickrooms">${rs.map(id => chip(id, m.rooms[id].name)).join('')}</div>`).join('')
      : '<div class="empty">Home Assistant has no areas yet. Choose None for now, then pick a room in Settings once you\u2019ve added areas.</div>'}`;
}

function renderSetup(s, {m, p = null, detected = {}}) {
  const steps = setupSteps(s), i = steps.indexOf(s.step), last = setupIsLast(s), [title, hint] = QUESTIONS[s.step](s);
  const ready = last ? setupDone(s) : setupAnswered(s, s.step);
  const leave = s.edit ? ['setup-cancel', 'Cancel'] : s.upgrade ? ['setup-later', 'Later'] : null;
  return `<div class="setup view" data-key="setup-${s.step}"><section class="card">
    <div class="eyebrow">${s.quick ? 'Quick Setup' : s.edit ? 'This device' : 'Device setup'}${steps.length > 1 ? ` \u00b7 Step ${i + 1}` : ''}</div><h1>${title}</h1>
    <p>${s.upgrade && s.step === 'os' ? 'New in this version: a few questions about this device. Your current settings stay as they are. ' : ''}${hint}</p>
    ${body(s, m, detected, p)}
    <div class="setup-nav">${i ? `<button class="chip" data-act="setup-back">${icon('back')}Back</button>` : ''}${leave ? `<button class="chip" data-act="${leave[0]}">${leave[1]}</button>` : ''}
      <button class="chip accent go" data-act="${last ? 'setup-finish' : 'setup-next'}" ${ready ? '' : 'disabled'}>${last ? (s.edit ? 'Save' : 'Finish') : 'Next'}</button></div>
  </section></div>`;
}

// \u2500\u2500 src/ui/lesson.js
// The Dashboard Tutorial: shown once on a new display, after setup and before the dashboard, and again from Settings. It's practice with a
// pretend lamp and fan that exist only here, so nothing in the house can change. They answer to a finger as the real tiles do: a tap
// switches, a sideways drag dims or sets the speed, the paintbrush opens colors, and holding opens a menu. Each step waits until it has
// been tried, or done with a button by anyone who can't slide or hold (a mouse, a keyboard, a screen reader).


/**
 * Tutorial state: {step, on, level (1\u2013100) and color (an index into COLORS) of the lamp, fan (its speed, 0\u20133), brush (the colors are open),
 * did (what has been tried), short (a tap where a hold was asked for), picked (a menu row), again (opened from Settings)}.
 */
const startLesson = (again = false) => ({step: 'tap', on: false, level: 100, color: 0, fan: 0, brush: false, did: {}, short: false, picked: null, again});
const STEPS = ['tap', 'slide', 'color', 'hold', 'menu', 'page'];
const toStep = (s, step) => ({...s, step, brush: false, short: false, picked: null});
/** The step before, or null from the first. The menu isn't a place to stop: back from the last step is the lamp to hold again. */
const lessonBack = s => (s.step === 'tap' ? null : toStep(s, s.step === 'page' ? 'hold' : STEPS[STEPS.indexOf(s.step) - 1]));
/** The step after. The color step needs a lamp that's on to show anything. */
const lessonNext = s => { const step = STEPS[Math.min(STEPS.length - 1, STEPS.indexOf(s.step) + 1)]; return {...toStep(s, step), on: step === 'color' ? true : s.on}; };

const COLORS = [['Warm white', '255,183,98'], ['Red', '255,90,80'], ['Yellow', '255,214,70'], ['Green', '96,220,120'], ['Blue', '90,140,255'], ['Purple', '184,110,255'], ['Pink', '255,120,190']];
const LESSON_SPEEDS = ['Off', 'Low', 'Medium', 'High'];

/** A tap on the lamp or the fan. */
function lessonTap(s, what) {
  if (what === 'fan') return {...s, fan: s.fan ? 0 : 2, did: {...s.did, fanTap: true}};
  return {...s, on: !s.on, short: s.step === 'hold', did: {...s.did, tap: true}};
}
/** Where a finger `v` (0\u20131) across the tile puts it: the lamp's brightness, or the fan's nearest speed up, as on the real tiles. */
const lessonAt = (what, v) => (what === 'fan' ? Math.max(1, Math.ceil(v * 3)) : Math.max(1, Math.round(v * 100)));
const lessonSlide = (s, what, val) => (what === 'fan' ? {...s, fan: val, did: {...s.did, slideFan: true}} : {...s, on: true, level: val, did: {...s.did, slide: true}});
const lessonColor = (s, i) => ({...s, on: true, color: COLORS[i] ? i : 0, did: {...s.did, color: true}});
/** What the tile shows in its corner while it's dragged. */
const lessonText = (what, val) => (what === 'fan' ? LESSON_SPEEDS[val] : `${val}%`);

const MENU = [['sun', 'Brightness & color', 'The lamp\u2019s own controls come first.'], ['pencil', 'Rename', 'Gives it another name on this display. Home Assistant keeps its own.'],
  ['grip', 'Move', 'Everything in the list wiggles, and you drag it into the order you like.'], ['eyeoff', 'Hide', 'Takes it off this display. Settings \u2192 Hidden Items brings it back.']];

const lamp = (s, brush = false) => `<button class="tile lesson-lamp ${s.on ? 'on lvl' : ''}" data-lesson="lamp" data-key="lesson-lamp" style="--v:${s.on ? Math.max(.06, s.level / 100) : 0};--tglow:${COLORS[s.color][1]}" aria-describedby="lesson-how">
    <span class="fill"></span><span class="top"><span class="ic">${icon('lamp')}</span><span class="pct num">${s.on ? `${s.level}%` : ''}</span>${brush ? `<span class="cbtn" role="button" tabindex="0" data-act="lesson-brush" aria-label="Color for Practice lamp" aria-expanded="${s.brush}"${s.on ? ` style="--c:rgb(${COLORS[s.color][1]})"` : ''}>${icon('brush')}</span>` : ''}</span><span><b>Practice lamp</b><small>${s.on ? 'On' : 'Off'}</small></span></button>`;
const fan = s => `<button class="tile fan lesson-lamp ${s.fan ? 'on' : ''}" data-lesson="fan" data-key="lesson-fan" style="--v:${s.fan / 3};--spd:${s.fan || 1};--tglow:120,200,255" aria-describedby="lesson-how">
    <span class="fill"></span><span class="top"><span class="ic">${icon('fan')}</span><span class="pct">${s.fan ? LESSON_SPEEDS[s.fan] : ''}</span></span><span><b>Practice fan</b><small>${LESSON_SPEEDS[s.fan]}</small></span></button>`;

// Two cards with space around them, and a fingertip on that space.
const PAGE_ART = `<svg class="lesson-art" viewBox="0 0 240 110" aria-hidden="true"><rect class="pg0" x="2" y="2" width="236" height="106" rx="12"/><g class="cd"><rect x="16" y="16" width="88" height="46" rx="8"/><rect x="120" y="16" width="104" height="30" rx="8"/><rect x="120" y="58" width="104" height="36" rx="8"/></g><circle class="rg" cx="60" cy="84" r="15"/><circle class="dt" cx="60" cy="84" r="7"/></svg>`;

const say = text => `<p class="lesson-say" aria-live="polite">${text}</p>`;
const NEXT = '<button class="chip accent go" data-act="lesson-next">Next</button>';

const BODY = {
  tap: s => ['Tap to turn on or off', `<p id="lesson-how">Lights, fans, switches and shades are tiles like this one. <b>Tap</b> a tile to turn it on or off. A shade opens or closes. Try this pretend lamp.</p>
    <div class="lesson-stage">${lamp(s)}</div>
    ${say(s.did.tap ? `The lamp is ${s.on ? 'on' : 'off'}. Tap it again to turn it ${s.on ? 'off' : 'on'}, or go on.` : 'It\u2019s only practice. Nothing in your home changes.')}`,
  s.did.tap ? NEXT : ''],
  slide: s => ['Slide to dim', `<p id="lesson-how">Put a finger on the tile and <b>slide sideways</b>: right for brighter, left for dimmer. A fan slides through its speeds, and a shade opens part of the way. Things that are only on or off, like a plug, just tap.</p>
    <div class="lesson-stage two">${lamp(s)}${fan(s)}</div>
    ${say(s.did.slide && s.did.slideFan ? `Lamp: ${s.on ? `${s.level}%` : 'off'}. Fan: ${LESSON_SPEEDS[s.fan].toLowerCase()}. That\u2019s all there is to it.`
    : s.did.slide ? `The lamp is ${s.on ? `at ${s.level}%` : 'off'}. Now try the fan, or go on.` : s.did.slideFan ? 'The fan changes in steps. Now dim the lamp.' : 'Slide across the lamp to dim it.')}`,
  s.did.slide ? NEXT : `<button class="chip" data-act="lesson-dim">${icon('sun')}Dim it without sliding</button>`],
  color: s => ['Change the color', `<p id="lesson-how">A light that can change color has a <b>paintbrush</b>. Tap it, then pick a color.</p>
    <div class="lesson-stage">${lamp(s, true)}</div>
    <div class="lesson-colors swatches" role="group" aria-label="Colors">${s.brush ? COLORS.map(([name, rgb], i) => `<button style="--c:rgb(${rgb})" data-act="lesson-color" data-v="${i}" data-key="lc-${i}" aria-label="${name}" title="${name}" aria-pressed="${s.color === i}"></button>`).join('') : ''}</div>
    ${say(s.did.color ? `${COLORS[s.color][0]}. On a real light, the same button also opens shades of white, any color in between, and its effects, where the light has them.` : s.brush ? 'Pick any color.' : 'The paintbrush is in the corner of the tile.')}`,
  s.did.color ? NEXT : ''],
  hold: s => ['Press and hold for more', `<p id="lesson-how"><b>Press and hold</b> a tile, and a menu opens with more you can do. Try it on the lamp: keep your finger on it until the menu opens.</p>
    <div class="lesson-stage">${lamp(s)}</div>
    ${say(s.short ? `That was a tap, so the lamp turned ${s.on ? 'on' : 'off'}. Now keep your finger down a little longer.` : 'Keep your finger still while you hold.')}`,
  `<button class="chip" data-act="lesson-open">${icon('hand')}Open the menu without holding</button>`],
  menu: s => ['That\u2019s the menu', `<p>Most things on the dashboard have one: lights, rooms, doors, speakers, shortcuts. It starts with what that thing can do. Tap a line to see what it\u2019s for, or go on.</p>
    <div class="actions-list lesson-menu">${MENU.map(([ic, label, note], i) => `<button class="gn" data-act="lesson-pick" data-v="${i}" aria-pressed="${s.picked === i}" data-key="lm-${i}"><span class="st" style="background:var(--track)">${icon(ic)}</span>${esc(label)}${s.picked === i ? `<span class="note">${esc(note)}</span>` : ''}</button>`).join('')}</div>`, NEXT],
  page: s => ['Hold an open space to rearrange', `<div class="lesson-stage">${PAGE_ART}</div><p>Press and hold an <b>empty part of a page</b>, between or around the cards, and choose <b>Adjust layout</b> to move things where you want them. It\u2019s saved for this display only.</p>
    <p>Prefer not to hold? Settings has the same choices: each page\u2019s layout is in its own section, and Find a Device can rename, add or hide things.</p>`,
  `<button class="chip accent go" data-act="lesson-done">${s.again ? 'Done' : 'Start using PG Dash'}</button>`],
};

function renderLesson(s) {
  const [title, body, next] = BODY[s.step](s);
  return `<div class="setup lesson view" data-key="lesson-${s.step}"><section class="card">
    <div class="eyebrow">Dashboard Tutorial \u00b7 ${STEPS.indexOf(s.step) + 1} of ${STEPS.length}</div><h1 tabindex="-1">${title}</h1>${body}
    <div class="setup-nav">${s.step === 'tap' ? '' : `<button class="chip" data-act="lesson-back">${icon('back')}${s.step === 'menu' || s.step === 'page' ? 'Try again' : 'Back'}</button>`}${s.again ? '<button class="chip" data-act="lesson-close">Close</button>' : ''}${next}</div>
    ${s.again ? '' : '<p class="lesson-skip"><button class="linkbtn" data-act="lesson-skip">Skip tutorial</button><small>It\u2019s always in Settings \u2192 This Device for later.</small></p>'}
  </section></div>`;
}

// \u2500\u2500 src/core/calmonth.js
// The Calendar page's month view and list view, as data: which weeks a month shows, where each event sits in a week (its lane),
// what fits in a day's box, and the days of the list. Nothing here draws.

const sod = d => new Date(d.getFullYear(), d.getMonth(), d.getDate());
const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
const dayDiff = (a, b) => Math.round((sod(a) - sod(b)) / 864e5);

/** The last day an event is on: Home Assistant's end is the first moment after it, so one ending at midnight isn't on the next day. */
const lastDayOf = e => sod(new Date(Math.max(+e.start, +e.end - 1 || 0)));

/** Does it show as a bar (all day, or across days) rather than a timed line? */
const isBarEvent = e => !!e.allDay || dayDiff(lastDayOf(e), e.start) > 0;

/** The Sundays that start each week the month shows: five, or six when the month needs them. */
function monthWeeks(month) {
  const first = new Date(month.getFullYear(), month.getMonth(), 1), start = addDays(first, -first.getDay());
  const out = [];
  for (let w = 0; w < 6; w++) { const ws = addDays(start, 7 * w); if (w && ws.getMonth() !== month.getMonth()) break; out.push(ws); }
  return out;
}

/**
 * One week's events as segments {e, s, l, k, bar}: the first and last day (0 to 6) it covers in this week, and its lane (row).
 * Bars come first and longest first, like Google Calendar, so a multi-day event keeps one row across the week.
 */
function weekSegments(events, weekStart) {
  const weekEnd = addDays(weekStart, 6);
  const segs = events.filter(e => sod(e.start) <= weekEnd && lastDayOf(e) >= weekStart).map(e => ({
    e, s: Math.max(0, dayDiff(e.start, weekStart)), l: Math.min(6, dayDiff(lastDayOf(e), weekStart)), bar: isBarEvent(e),
    fromBefore: sod(e.start) < weekStart, goesOn: lastDayOf(e) > weekEnd,
  })).sort((a, b) => (b.bar - a.bar) || (a.s - b.s) || ((b.l - b.s) - (a.l - a.s)) || (a.e.start - b.e.start));
  const lanes = [];
  for (const g of segs) {
    let k = 0;
    while ((lanes[k] || []).some(x => !(x.l < g.s || x.s > g.l))) k++;
    (lanes[k] ||= []).push(g);
    g.k = k;
  }
  return segs;
}

/**
 * What a week shows with `cap` rows of events per day: the segments that fit, and each day's "+N more" (0 when everything fits).
 * A day with more than `cap` events gives its last row to "+N more", so a bar crossing such a day waits for a row above it.
 */
function weekFit(segs, cap) {
  const count = Array.from({length: 7}, (_, i) => segs.filter(g => g.s <= i && g.l >= i).length);
  const over = i => count[i] > cap;
  const fits = g => g.k < cap - 1 || (g.k === cap - 1 && !Array.from({length: g.l - g.s + 1}, (_, j) => over(g.s + j)).some(Boolean));
  const shown = segs.filter(fits);
  const more = count.map((n, i) => (over(i) ? n - shown.filter(g => g.s <= i && g.l >= i).length : 0));
  return {shown, more};
}

/** How many rows of events a day's box has room for, from the card's height in CSS pixels and the number of weeks. */
function monthCap(height, weeks, layout) {
  const chrome = layout === 'portrait' ? 210 : 120;   // the page heading, the weekday row, and portrait's bottom bar
  const week = ((height || 800) - chrome) / Math.max(1, weeks);
  return Math.max(1, Math.min(8, Math.floor((week - 32) / 24)));
}

/** One day's events: bars first, then by start. */
const dayEvents = (events, day) => events.filter(e => sod(e.start) <= sod(day) && lastDayOf(e) >= sod(day))
  .sort((a, b) => (isBarEvent(b) - isBarEvent(a)) || (a.start - b.start));

/**
 * The list view's days, [[date, events]]: from today (this month) or the 1st (another month) to the end of the loaded events,
 * only days with something on, except today, which always shows.
 */
function listDays(events, month, now) {
  const thisMonth = month.getFullYear() === now.getFullYear() && month.getMonth() === now.getMonth();
  const from = thisMonth ? sod(now) : new Date(month.getFullYear(), month.getMonth(), 1);
  const days = new Map();
  if (thisMonth) days.set(+from, [from, []]);
  for (const e of events) {
    if (lastDayOf(e) < from) continue;
    for (let d = sod(e.start) < from ? from : sod(e.start), n = 0; d <= lastDayOf(e) && n < 62; d = addDays(d, 1), n++) {
      (days.get(+d) || days.set(+d, [d, []]).get(+d))[1].push(e);
    }
  }
  return [...days.values()].sort((a, b) => a[0] - b[0]).map(([d, evs]) => [d, evs.sort((a, b) => (isBarEvent(b) - isBarEvent(a)) || (a.start - b.start))]);
}

/** How far along an event is right now, 0 to 1, or null when it isn't on now or is all day. */
function eventProgress(e, now) {
  if (e.allDay || !(e.start <= now && e.end > now)) return null;
  return Math.min(1, Math.max(0, (now - e.start) / (e.end - e.start)));
}

/** "6:30p", "10a": the month view's short time. */
function shortTime(d, use24 = false) {
  if (use24) return `${d.getHours()}:${String(d.getMinutes()).padStart(2, '0')}`;
  const h = d.getHours() % 12 || 12, m = d.getMinutes();
  return `${h}${m ? `:${String(m).padStart(2, '0')}` : ''}${d.getHours() < 12 ? 'a' : 'p'}`;
}

// \u2500\u2500 src/ui/calendar.js
// Calendar: a month like Google Calendar's on tablets and computers (events inside each day's box), and a list by day on phones
// and Mini. A tap on a day or "+N more" lists its events; a tap on an event shows its details.





const dayKey = d => `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
const startOfDay = d => new Date(d.getFullYear(), d.getMonth(), d.getDate());
const calClose = `<button class="iconbtn" data-act="close-sheet" aria-label="Close">${icon('x')}</button>`;   // sheets.js's closeX, without the import

/** The 6-week grid (Sunday first) that shows `month` (any date in it): the range the page loads events for. */
function monthGrid(month) {
  const first = new Date(month.getFullYear(), month.getMonth(), 1);
  const start = new Date(first); start.setDate(1 - first.getDay());
  return Array.from({length: 42}, (_, i) => new Date(start.getFullYear(), start.getMonth(), start.getDate() + i));
}

/**
 * Days an event covers. Home Assistant's end is the first moment after the event, for timed and all-day events alike, so one
 * that ends at midnight isn't on the day that starts then. Without a usable end, the event is on the day it starts.
 */
function eventDays(e) {
  const out = [], last = new Date(Math.max(+e.start, +e.end - 1 || 0));
  for (let d = startOfDay(e.start); d <= last && out.length < 62; d = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1)) out.push(dayKey(d));
  return out.length ? out : [dayKey(e.start)];
}

/** A day key ("2026-4-13", month from 0) back to its date. */
const keyDay = k => { const [y, mo, d] = String(k).split('-').map(Number); return new Date(y, mo, d); };

/** The list view on phones and Mini; the month on every other layout. */
const calListView = layout => layout?.name === 'phone' || layout?.name === 'mini';

const longDay = d => d.toLocaleDateString('en-US', {weekday: 'long', month: 'long', day: 'numeric'});

/** An event's time in words: "All day", "6:30 PM \u2013 8:30 PM", or its days when it runs across several. */
function eventWhen(e, use24) {
  const multi = +lastDayOf(e) !== +startOfDay(e.start), short = d => d.toLocaleDateString('en-US', {month: 'short', day: 'numeric'});
  if (e.allDay) return multi ? `${short(e.start)} \u2013 ${short(lastDayOf(e))}` : 'All day';
  if (multi) return `${short(e.start)}, ${timeText(e.start, use24)} \u2013 ${short(e.end)}, ${timeText(e.end, use24)}`;
  return `${timeText(e.start, use24)} \u2013 ${timeText(e.end, use24)}`;
}

/** One week row of the month: the day boxes behind, the events on top, and "+N more" where a day is full. */
function weekRow(ws, events, cap, {month, now, use24}) {
  const segs = weekSegments(events, ws), {shown, more} = weekFit(segs, cap), today = dayKey(now);
  const days = Array.from({length: 7}, (_, i) => new Date(ws.getFullYear(), ws.getMonth(), ws.getDate() + i));
  const cells = days.map((d, i) => {
    const n = segs.filter(g => g.s <= i && g.l >= i).length;
    return `<button class="cm-day${d.getMonth() !== month.getMonth() ? ' out' : ''}${dayKey(d) === today ? ' today' : ''}" data-act="cal-day" data-v="${dayKey(d)}" aria-label="${esc(longDay(d))}${n ? `, ${n} event${n === 1 ? '' : 's'}` : ''}"><span class="cm-n">${d.getDate()}</span></button>`;
  }).join('');
  const evs = shown.map(g => {
    const e = g.e, pos = `grid-column:${g.s + 1}/${g.l + 2};grid-row:${g.k + 2}`, past = e.end <= now ? ' past' : '';
    if (g.bar) return `<button class="cm-e bar${g.fromBefore ? ' from' : ''}${g.goesOn ? ' on' : ''}${past}" style="--c:${e.color};${pos}" data-act="cal-event" data-v="${esc(e.key)}" title="${esc(e.title)}">${esc(e.title)}</button>`;
    return `<button class="cm-e timed${past}" style="--c:${e.color};${pos}" data-act="cal-event" data-v="${esc(e.key)}" title="${esc(e.title)}"><i></i><small>${esc(shortTime(e.start, use24))}</small><span>${esc(e.title)}</span></button>`;
  }).join('');
  const plus = more.map((n, i) => (n ? `<button class="cm-more" style="grid-column:${i + 1};grid-row:${cap + 1}" data-act="cal-day" data-v="${dayKey(days[i])}">+${n} more</button>` : '')).join('');
  return `<div class="cm-wk" style="grid-template-rows:30px repeat(${cap},22px)" data-key="cw-${dayKey(ws)}"><div class="cm-bg">${cells}</div>${evs}${plus}</div>`;
}

/** An event as a card, for the list view and the day popup. */
function eventCard(e, {now, use24}) {
  const pct = eventProgress(e, now), bar = isBarEvent(e);
  const sub = [eventWhen(e, use24), e.where, e.calendar].filter(Boolean).map(esc).join(' \u00b7 ');
  return `<button class="cl-e${bar ? ' bar' : ''}${e.end <= now ? ' past' : ''}" style="--c:${e.color}" data-act="cal-event" data-v="${esc(e.key)}" data-key="ce-${esc(e.key)}"><b>${esc(e.title)}</b><span>${sub}</span>${pct != null ? `<span class="cl-prog"><i style="width:${Math.round(pct * 100)}%"></i></span>` : ''}</button>`;
}

function calListCard(ctx, events) {
  const {cal, now} = ctx, today = dayKey(now);
  const rows = listDays(events, cal.month, now).map(([d, evs]) => {
    const isToday = dayKey(d) === today;
    return `<div class="cl-day${isToday ? ' today' : ''}" data-key="cd-${dayKey(d)}"><div class="cl-date"><small>${isToday ? 'Today' : esc(d.toLocaleDateString('en-US', {weekday: 'short'}))}</small><b>${d.getDate()}</b></div><div class="cl-evs">${evs.length ? evs.map(e => eventCard(e, ctx)).join('') : '<div class="cl-none">Nothing planned today</div>'}</div></div>`;
  }).join('');
  return `<section class="card scroll cl" data-key="cal-list">${rows || '<div class="empty">Nothing else this month.</div>'}</section>`;
}

function calMonthCard(ctx, events) {
  const {cal, layout} = ctx, weeks = monthWeeks(cal.month), cap = monthCap(layout?.height, weeks.length, layout?.name);
  const tall = layout?.height ? Math.max(260, layout.height - (layout.name === 'portrait' ? 210 : 120) + 30) : 0;   // fills the screen where the page doesn't
  return `<section class="card cm" data-key="cal-month"${tall ? ` style="min-height:${tall}px"` : ''}><div class="cm-dow">${['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(x => `<div>${x}</div>`).join('')}</div>
    <div class="cm-weeks">${weeks.map(ws => weekRow(ws, events, cap, {...ctx, month: cal.month})).join('')}</div></section>`;
}

function renderCalendar(ctx) {
  const {m, cal} = ctx, month = cal.month, list = calListView(ctx.layout);
  const used = [...new Set(cal.events.map(e => e.calendarId))], legend = m.calendars.filter(c => used.includes(c.id));
  const chips = legend.length > 1 ? `<div class="cal-leg">${legend.map(c => `<span style="--c:${colorFor(c.id)}"><i></i>${esc(c.name)}</span>`).join('')}</div>` : '';
  const body = !m.calendars.length ? '<section class="card"><div class="empty">No calendars in Home Assistant yet.</div></section>'
    : cal.loading && !cal.events.length && list ? '<section class="card"><div class="empty">Loading\u2026</div></section>'
    : list ? calListCard(ctx, cal.events) : calMonthCard(ctx, cal.events);
  return `<div class="view" data-key="calendar"><div class="cal-page${list ? ' cal-list' : ' cal-month'}"><div class="page-h cal-h"><h1>${esc(month.toLocaleDateString('en-US', {month: 'long', year: 'numeric'}))}</h1>${list ? '' : chips}
    <div class="end"><button class="iconbtn sm" data-act="cal-month" data-d="-1" aria-label="Previous month"><span style="display:grid;transform:scaleX(-1)">${icon('chev')}</span></button><button class="chip" data-act="cal-today">Today</button><button class="iconbtn sm" data-act="cal-month" data-d="1" aria-label="Next month">${icon('chev')}</button></div></div>
  ${body}</div></div>`;
}

/** A day's events, from a tap on its box or its "+N more". */
function calDaySheet(ctx, s) {
  const d = keyDay(s.day), evs = dayEvents(ctx.cal.events, d);
  return `<div class="sheet-h"><span class="iconbtn" style="background:rgba(var(--glow),.2);color:var(--accent)">${icon('calendar')}</span><div><h2>${esc(longDay(d))}</h2><span>${evs.length ? `${evs.length} event${evs.length === 1 ? '' : 's'}` : 'Nothing planned'}</span></div><span class="end">${calClose}</span></div>
    <div class="cl-evs cal-day-list">${evs.length ? evs.map(e => eventCard(e, ctx)).join('') : '<div class="cl-none">Nothing on the calendar this day.</div>'}</div>`;
}

/** An event's details: when, where, whose calendar, and its description. '' when it's gone (another month, or deleted). */
function calEventSheet(ctx, s) {
  const e = ctx.cal.events.find(x => x.key === s.key) || (ctx.events || []).find(x => x.key === s.key);
  if (!e) return '';
  const line = (ic, text) => `<div class="ce-line">${icon(ic)}<span>${text}</span></div>`;
  const day = +lastDayOf(e) === +startOfDay(e.start) ? longDay(e.start) : '';
  return `<div class="sheet-h ce-h" style="--c:${e.color}"><span class="ce-sw"></span><div><h2>${esc(e.title)}</h2><span>${esc([day, eventWhen(e, ctx.use24)].filter(Boolean).join(' \u00b7 '))}</span></div><span class="end">${calClose}</span></div>
    <div class="ce-body">${e.where ? line('pin', esc(e.where)) : ''}${line('calendar', `<i class="cal-dot" style="--c:${e.color}"></i>${esc(e.calendar)}`)}
    ${e.description ? `<p class="ce-desc">${esc(e.description)}</p>` : ''}</div>`;
}

// \u2500\u2500 src/ui/playerlist.js
// Settings \u2192 Media's popups: every media player Home Assistant has (to add or remove), and which entity a speaker or TV is.








const INTEGRATIONS = {androidtv_remote: 'Android TV Remote', androidtv: 'Android TV (ADB)', androidtv_ha_bridge: 'Android TV HA Bridge', cast: 'Google Cast', music_assistant: 'Music Assistant', mass: 'Music Assistant',
  braviatv: 'Sony Bravia TV', samsungtv: 'Samsung TV', webostv: 'LG webOS TV', apple_tv: 'Apple TV', dlna_dmr: 'DLNA', unifiprotect: 'UniFi Protect', denonavr: 'Denon AVR', homekit_controller: 'HomeKit', smartthings: 'SmartThings'};
const integrationName = k => (k ? INTEGRATIONS[k] || k.split('_').map(w => w[0]?.toUpperCase() + w.slice(1)).join(' ') : '');
const tvLike = x => /tv|shield|roku|chromecast|bravia/i.test(`${x.id} ${x.name} ${x.platform}`);
const closeIt = `<button class="iconbtn" data-act="close-sheet" aria-label="Close">${icon('x')}</button>`;

/** The player a copy is shown as, when that's another one. */
const foldedInto = (m, id) => { const k = m.playerOf[id]; return k && k !== id ? m.entities[k] : null; };
const nameIn = (m, e) => { const r = m.rooms[e.room]?.name; return r && !e.name.toLowerCase().includes(r.toLowerCase()) ? `${r} ${e.name}` : e.name; };

/** Every media player in Home Assistant, by room, the Home room first. A tap adds or removes one; the search matches names, entity IDs, rooms and integrations. */
function addPlayersSheet(ctx, s) {
  const {m, p} = ctx, on = playersOn(p, m).length;
  return `<div class="sheet-h"><span class="iconbtn" style="background:rgba(var(--glow),.2);color:var(--accent)">${icon('plus')}</span><div><h2>Add speakers &amp; TVs</h2><span><b>${on}</b> of ${m.mediaAll.length} in Home Assistant are on this display</span></div><span class="end"><button class="btn primary" data-act="close-sheet" style="height:44px">Done</button></span></div>
    <div class="picker-top"><label class="search">${icon('search')}<input data-player-search type="search" placeholder="Name, room or entity ID" aria-label="Search" value="${esc(s.q || '')}"></label></div>
    <div class="players-pick all" data-player-list>${addPlayersList(ctx, s.q)}</div>`;
}

function addPlayersList({m, p}, query) {
  const words = (query || '').trim().toLowerCase().split(/\s+/).filter(Boolean);
  const all = m.mediaAll.filter(x => { const t = `${x.name} ${x.id} ${m.rooms[x.room]?.name || ''} ${integrationName(x.platform)}`.toLowerCase(); return words.every(w => t.includes(w)); });
  if (!all.length) return `<div class="empty">${m.mediaAll.length ? 'Nothing matches.' : 'Home Assistant has no media players yet.'}</div>`;
  const used = new Set(playersOn(p, m));   // one that's offline and wasn't added by hand isn't: adding it keeps it listed
  const row = x => {
    const on = used.has(x.id), into = foldedInto(m, x.id);
    const note = [x.available ? '' : 'Offline', into ? `Part of ${nameIn(m, into)}` : '', x.hidden ? 'Hidden in Home Assistant' : '', integrationName(x.platform)].filter(Boolean).join(' \u00b7 ');
    return `<button class="pick ${on ? 'sel' : ''}" data-act="player-add" data-id="${esc(x.id)}" data-v="${!on}" data-key="pa-${esc(x.id)}" aria-pressed="${on}"><span class="ic">${icon(tvLike(x) ? 'tv' : 'speaker')}</span><span class="t"><b>${esc(x.name)}</b><small>${esc(note)}</small><small class="eid">${esc(x.id)}</small></span><span class="st">${on ? icon('check') : ''}</span></button>`;
  };
  const rooms = [p.room, ...floorRooms(m).flatMap(([, , rs]) => rs)].filter((r, i, a) => m.rooms[r] && a.indexOf(r) === i);
  const groups = [...rooms.map(r => [m.rooms[r].name, all.filter(x => x.room === r)]), ['No room', all.filter(x => !m.rooms[x.room])]].filter(([, list]) => list.length);
  return groups.map(([title, list]) => `<div class="sect-t">${esc(title)}</div>${[...list].sort((a, b) => b.available - a.available).map(row).join('')}`).join('');
}

/** Held in Settings \u2192 Media: the exact entity behind a speaker or TV, and the copies of it PG Dash shows as the same one. */
function playerInfoSheet({m, p}, id) {
  const x = m.mediaAll.find(a => a.id === id), e = m.entities[id];
  if (!x) return '';
  const copies = m.mediaAll.filter(a => a.id !== id && m.playerOf[a.id] === id), added = (p.mediaAdded || []).includes(id), main = e?.copyOf && m.entities[e.copyOf];
  const line = a => `<div class="eid-row"><code>${esc(a.id)}</code><small>${esc([integrationName(a.platform), a.available ? '' : 'Offline'].filter(Boolean).join(' \u00b7 '))}</small></div>`;
  return `<div class="sheet-h"><span class="iconbtn" style="background:rgba(var(--glow),.2);color:var(--accent)">${icon(tvLike(x) ? 'tv' : 'speaker')}</span><div><h2>${esc(e?.name || x.name)}</h2><span>${esc(m.rooms[e?.room || x.room]?.name || 'No room')}</span></div><span class="end">${closeIt}</span></div>
    <div class="player-info"><div class="sect-t">Entity ID</div><div class="eid-main">${line(x)}</div>
    ${copies.length ? `<div class="sect-t">Also part of this player</div><p class="set-note">Home Assistant has this device more than once, so PG Dash shows it as one. To give a copy its own place, turn it on in the full list.</p>${copies.map(line).join('')}` : ''}
    ${main ? `<p class="set-note">Added by hand. Without that, it\u2019s part of ${esc(nameIn(m, main))}.</p>` : ''}</div>
    <div class="actions-list">
      ${!p.locked && e?.kind === 'media' && volumeChoices(m, e).length ? `<button class="gn" data-act="volume-from-open" data-id="${esc(id)}"><span class="st" style="background:var(--track)">${icon('vol')}</span>Volume from<span>${esc(e.volumeFrom ? m.entities[e.volumeFrom].name : 'Its own')}</span></button>` : ''}
      ${copies.length ? `<button class="gn" data-act="player-add-open"><span class="st" style="background:var(--track)">${icon('plus')}</span>Open the full list<span>Every media player</span></button>` : ''}
      ${added ? `<button class="gn" data-act="player-add" data-id="${esc(id)}" data-v="false"><span class="st" style="background:var(--track)">${icon('minus')}</span>Remove from this list<span>Add it again any time</span></button>` : ''}
      <button class="gn" data-act="more" data-id="${esc(id)}"><span class="st" style="background:var(--track)">${icon('settings')}</span>More settings<span>Home Assistant</span></button>
    </div>`;
}

/** Held on Home's room card: which room this display's Home is for. */
function homeRoomSheet({m, p}) {
  const row = (id, name, sub) => `<button class="pick ${id === (p.room || '') ? 'sel' : ''}" data-act="home-room" data-v="${esc(id)}" data-key="hr-${esc(id)}" aria-pressed="${id === (p.room || '')}"><span class="ic">${icon(id ? roomIcon(name) : 'grid')}</span><span class="t"><b>${esc(name)}</b>${sub ? `<small>${esc(sub)}</small>` : ''}</span><span class="st">${id === (p.room || '') ? icon('check') : ''}</span></button>`;
  return `<div class="sheet-h"><span class="iconbtn" style="background:rgba(var(--glow),.2);color:var(--accent)">${icon('home')}</span><div><h2>Home room</h2><span>Lights, fans, scenes, speakers and TVs follow it</span></div><span class="end">${closeIt}</span></div>
    <div class="players-pick">${floorRooms(m).map(([, name, rs]) => `<div class="sect-t">${esc(name)}</div>${rs.map(r => row(r, m.rooms[r].name)).join('')}`).join('')}<div class="sect-t">No room</div>${row('', 'None', 'Home shows the whole house')}</div>`;
}

/** Change device on a camera: every camera, the one in this spot marked, each saying what choosing it does. */
function cameraPickSheet({m, p}, from) {
  const shown = new Set(arranged(p, 'cameras', m.cameras)), cur = m.entities[from];
  const sub = id => (id === from ? 'In this spot now' : !m.entities[id].available ? 'Offline' : shown.has(id) ? `In another spot \u00b7 swaps places with ${itemName(m, from)}` : 'Not shown \u00b7 takes this spot');
  const row = id => `<button class="pick ${id === from ? 'sel' : ''}" data-act="cam-swap" data-id="${esc(from)}" data-v="${esc(id)}" data-key="cs-${esc(id)}" aria-pressed="${id === from}" ${id !== from && !m.entities[id].available ? 'disabled' : ''}><span class="ic">${icon('camera')}</span><span class="t"><b>${esc(itemName(m, id))}</b><small>${esc(sub(id))}</small></span><span class="st">${id === from ? icon('check') : ''}</span></button>`;
  return `<div class="sheet-h"><span class="iconbtn" style="background:rgba(var(--glow),.2);color:var(--accent)">${icon('swap')}</span><div><h2>Change camera</h2><span>In ${esc(itemName(m, from))}\u2019s spot on Security</span></div><span class="end">${closeIt}</span></div>
    <div class="players-pick">${m.cameras.filter(id => m.entities[id]).map(row).join('')}</div>
    <p class="hint">Choosing a camera that isn\u2019t shown hides ${esc(cur ? itemName(m, from) : 'the one here')} on this display; show it again in Settings \u2192 Hidden Items. Home Assistant isn\u2019t changed.</p>`;
}

// \u2500\u2500 src/core/browser.js
// Which browser engine a display runs, shown in Settings \u2192 About to help with troubleshooting.
//
// The versions PG Dash needs, and those it has been checked on, are in the README (Browsers and displays). Nothing here blocks an
// older one. Before using a newer JavaScript or CSS feature, check which versions have it and update the README if that raises a minimum.

/**
 * @param {string} ua            navigator.userAgent
 * @param {{brands?: {brand: string, version: string}[]}} [uaData]  navigator.userAgentData, where offered
 * @returns {{name: string, version: number|null}}
 */
function browserInfo(ua = '', uaData = null) {
  const brands = uaData?.brands || [];
  const brand = n => brands.find(b => b.brand === n);
  const webview = brand('Android WebView') || (/; wv\)/.test(ua) && /Chrome\/\d/.test(ua) ? {version: ua.match(/Chrome\/(\d+)/)[1]} : null);
  const chromium = brand('Chromium') || brand('Google Chrome') || brand('Microsoft Edge');
  const m = ua.match(/(?:Chrome|CriOS)\/(\d+)/);
  const version = Number(webview?.version || chromium?.version || (m && !/Firefox|FxiOS/.test(ua) ? m[1] : 0)) || null;
  // Apps on iPhone and iPad (the Companion app) show pages in iOS's own web view, which has no version but the system's.
  const ios = ua.match(/(?:iPhone|iPad|iPod).*? OS (\d+)_/);
  const safari = ua.match(/Version\/(\d+).*Safari\//);
  if (ios && !version && !/FxiOS/.test(ua)) return safari ? {name: 'Safari', version: +safari[1]} : {name: 'iOS WebView', version: +ios[1]};
  if (!version && !safari && /Macintosh/.test(ua) && /AppleWebKit/.test(ua)) return {name: 'WebKit WebView', version: null};
  const name = webview ? 'Android WebView' : /Edg\//.test(ua) ? 'Edge' : version ? 'Chrome' : /Firefox\//.test(ua) ? 'Firefox' : /Safari\//.test(ua) ? 'Safari' : 'Unknown browser';
  return {name, version: version || (name === 'Safari' && safari ? +safari[1] : name === 'Firefox' ? +ua.match(/Firefox\/(\d+)/)[1] || null : null)};
}

// \u2500\u2500 src/ui/weather.js
// The expanded forecast that opens from Home's weather row: now (with wind, humidity, pressure and the sun),
// the next 24 hours on a temperature curve, and the coming days on a shared low\u2013high scale.
// Everything comes from the connected weather entity's
// attributes and Home Assistant's forecast subscription (daily and hourly), plus sun.sun when present.






const wxClose = `<button class="iconbtn" data-act="close-sheet" aria-label="Close">${icon('x')}</button>`;
const COMPASS = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
const wnum = v => (v == null || v === '' || !Number.isFinite(+v) ? null : +v);
const wdeg = v => (wnum(v) == null ? '\u2013' : `${Math.round(+v)}\u00b0`);
function wfmt(v, unit, digits = 0) {
  if (wnum(v) == null) return '\u2013';
  const s = (+v).toLocaleString('en-US', {maximumFractionDigits: digits, minimumFractionDigits: 0});
  return unit ? `${s} ${unit}` : s;
}
const pressureDigits = u => (/inhg/i.test(u || '') ? 2 : /psi/i.test(u || '') ? 1 : 0);
function compassPoint(bearing) { return wnum(bearing) == null ? '' : COMPASS[Math.round(((+bearing % 360) + 360) % 360 / 45) % 8]; }

/** Rain for one forecast slot: the chance when given, else the amount, else nothing. */
function wetText(f, unit) {
  if (wnum(f.precipitation_probability) > 0) return `${Math.round(f.precipitation_probability)}%`;
  if (wnum(f.precipitation) > 0) return wfmt(f.precipitation, unit, 2);
  return '';
}

/** A curve through the hours' temperatures, one point per `step` px; returns the SVG and its width. */
function tempCurve(temps, step = 64, h = 56) {
  const vals = temps.map(wnum), ok = vals.filter(v => v != null);
  if (ok.length < 2) return '';
  const min = Math.min(...ok), span = (Math.max(...ok) - min) || 1, w = temps.length * step;
  const pts = vals.map((t, i) => (t == null ? null : [i * step + step / 2, 8 + (1 - (t - min) / span) * (h - 16)])).filter(Boolean);
  const d = pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join('');
  return `<svg class="wcurve" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" aria-hidden="true"><path d="${d}"/>${pts.map(([x, y]) => `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="2.6"/>`).join('')}</svg>`;
}

function wxDayName(d, i) {
  if (i === 0) return 'Today';
  if (i === 1) return 'Tomorrow';
  return d.toLocaleDateString('en-US', {weekday: 'long'});
}

/** `forecast` is already in this display's units (index.js); the entity's own attributes are converted here. */
function weatherSheet({states, now, use24, forecast = {}, units = null, p = null}, id) {
  const s = states[id];
  if (!s) return `<div class="sheet-h"><div><h2>Weather</h2><span>Not available</span></div><span class="end">${wxClose}</span></div>`;
  const a = weatherIn(s.attributes || {}, units), sf = +a.supported_features || 0;   // 1 daily, 2 hourly forecasts
  const sun = states['sun.sun'], night = sun ? sun.state === 'below_horizon' : now.getHours() < 7 || now.getHours() >= 19;
  const cond = s.state === 'sunny' && night ? 'clear-night' : s.state;
  const daily = (forecast.daily || []).slice(0, 7);
  const hourly = (forecast.hourly || []).filter(h => Date.parse(h.datetime) + 3600e3 > +now).slice(0, 24);
  const today = daily[0];
  const wind = wnum(a.wind_speed), bearing = wnum(a.wind_bearing), dir = compassPoint(bearing);
  const feels = wnum(a.apparent_temperature);

  const hero = `<div class="wxbig">${p?.weatherFx ? skyScene(s.state, night) : ''}
      <span class="wic">${icon(weatherIcon(cond))}</span>
      <div><div class="wt num">${wdeg(a.temperature)}</div>
      <div class="wc">${esc(weatherLabel(cond))}</div>
      <div class="wsub num">${today ? `H ${wdeg(today.temperature)} \u00b7 L ${wdeg(today.templow)}` : ''}${feels != null ? `${today ? ' \u00b7 ' : ''}Feels like ${wdeg(feels)}` : ''}</div></div>
    </div>`;

  const wrow = (k, v) => (v && v !== '\u2013' ? `<div><span>${esc(k)}</span><b class="num">${esc(v)}</b></div>` : '');
  const wtile = (ic, title, value, rows = '', extra = '') => `<div class="wstat"><span class="lbl">${icon(ic)}${esc(title)}</span>${extra}<b class="big num">${esc(value)}</b>${rows ? `<div class="rows">${rows}</div>` : ''}</div>`;
  const compass = bearing != null ? `<svg class="compass" viewBox="0 0 52 52" aria-hidden="true"><circle cx="26" cy="26" r="22"/><path class="tick" d="M26 5v5M26 42v5M5 26h5M42 26h5"/><path class="needle" transform="rotate(${Math.round(bearing + 180)} 26 26)" d="M26 9l5 17h-10z"/></svg>` : '';
  const at = v => (Date.parse(v || '') ? timeText(new Date(v), use24) : '');
  const stats = `<div class="wstats">
    ${wtile('wind', 'Wind', wind != null ? wfmt(wind, a.wind_speed_unit) : '\u2013', [dir ? wrow('From', `${dir} (${Math.round(bearing)}\u00b0)`) : '', wrow('Gusts', wnum(a.wind_gust_speed) != null ? wfmt(a.wind_gust_speed, a.wind_speed_unit) : '')].join(''), compass)}
    ${wtile('droplet', 'Humidity', wnum(a.humidity) != null ? `${Math.round(a.humidity)}%` : '\u2013', wrow('Dew point', wnum(a.dew_point) != null ? wdeg(a.dew_point) : ''))}
    ${wtile('gauge', 'Pressure', wfmt(a.pressure, a.pressure_unit, pressureDigits(a.pressure_unit)),
      [wrow('Clouds', wnum(a.cloud_coverage) != null ? `${Math.round(a.cloud_coverage)}%` : ''), wrow('UV index', wfmt(a.uv_index, '', 1)), wrow('Visibility', wfmt(a.visibility, a.visibility_unit, 1))].join(''))}
    ${sun ? wtile(night ? 'moon' : 'sun', night ? 'Sunrise' : 'Sunset', at(night ? sun.attributes.next_rising : sun.attributes.next_setting) || '\u2013',
      night ? wrow('Then sunset', at(sun.attributes.next_setting)) : wrow('Next sunrise', at(sun.attributes.next_rising))) : ''}
  </div>`;

  const wait = '<div class="empty">Waiting for the forecast from Home Assistant\u2026</div>';
  const step = 64;
  const hours = hourly.length ? `<div class="whours"><div class="track" style="width:${hourly.length * step}px">${tempCurve(hourly.map(h => h.temperature), step)}
      <div class="hrow">${hourly.map((h, i) => { const d = new Date(h.datetime), hr = d.getHours();
        return `<div class="hr${i === 0 ? ' now' : ''}"><time>${i === 0 ? 'Now' : use24 ? `${hr}:00` : `${hr % 12 || 12} ${hr < 12 ? 'AM' : 'PM'}`}</time>${icon(weatherIcon(h.condition))}<b class="num">${wdeg(h.temperature)}</b><small class="num">${esc(wetText(h, a.precipitation_unit))}</small></div>`; }).join('')}</div></div></div>` : wait;

  let days = wait;
  if (daily.length) {
    const lows = daily.map(d => wnum(d.templow ?? d.temperature)).filter(v => v != null), highs = daily.map(d => wnum(d.temperature)).filter(v => v != null);
    const lo = Math.min(...lows, ...highs), hi = Math.max(...highs, ...lows), span = (hi - lo) || 1;
    days = `<div class="wdays">${daily.map((d, i) => {
      const l = wnum(d.templow ?? d.temperature) ?? lo, h = wnum(d.temperature) ?? l;
      return `<div class="wday"><b>${esc(wxDayName(new Date(d.datetime), i))}</b><span class="ic">${icon(weatherIcon(d.condition))}</span><span class="lab">${esc(weatherLabel(d.condition))}</span>
        <span class="wet num">${esc(wetText(d, a.precipitation_unit))}</span><span class="lo num">${wdeg(d.templow)}</span>
        <span class="range"><i style="left:${((l - lo) / span * 100).toFixed(1)}%;right:${(100 - (h - lo) / span * 100).toFixed(1)}%"></i></span><b class="hi num">${wdeg(d.temperature)}</b></div>`; }).join('')}</div>`;
  }

  return `<div class="sheet-h"><span class="iconbtn" style="background:rgba(var(--glow),.16);color:var(--accent)">${icon(weatherIcon(cond))}</span>
      <div><h2>Weather</h2><span>${esc(a.friendly_name || id)} \u00b7 ${esc(now.toLocaleDateString('en-US', {weekday: 'long', month: 'long', day: 'numeric'}))}</span></div><span class="end">${wxClose}</span></div>
    <div class="wbody">
      <div class="wtopline">${hero}${stats}</div>
      ${sf & 2 ? `<div class="sect-t">Next 24 hours</div>${hours}` : ''}
      ${sf & 1 ? `<div class="sect-t">Next ${daily.length > 1 ? `${daily.length} days` : 'days'}</div>${days}` : ''}
      ${sf & 3 ? '' : '<div class="empty">This weather source has no forecast.</div>'}
      ${a.attribution ? `<p class="wattr">${esc(a.attribution)}</p>` : ''}
      <div class="sheet-actions" style="justify-content:flex-start"><button class="btn" data-act="more" data-id="${esc(id)}">More in Home Assistant</button></div>
    </div>`;
}

// \u2500\u2500 src/ui/person.js
// A person's panel, opened from their photo on Home: where they are, whether their phone is reporting, and a
// map centered on them. The map is Home Assistant's own map card, created only while the panel is open
// (index.js mounts it into the `.pmap` placeholder, which the DOM morph leaves alone).




const personClose = `<button class="iconbtn" data-act="close-sheet" aria-label="Close">${icon('x')}</button>`;
const RING_TEXT = {home: 'Home', away: 'Away', offline: 'Phone offline', unknown: 'Status unknown'};

function sinceText(at, now, use24) {
  if (!at) return '';
  const d = new Date(at);
  return d.toDateString() === now.toDateString() ? `since ${timeText(d, use24)}` : `since ${d.toLocaleDateString('en-US', {weekday: 'short', month: 'short', day: 'numeric'})}`;
}

function personSheet({m, now, use24, hassUrl}, id, mapState) {
  const x = m.people.find(q => q.id === id);
  if (!x) return `<div class="sheet-h"><div><h2>Not found</h2></div><span class="end">${personClose}</span></div>`;
  const ph = x.phone;
  const phoneLine = !ph.id ? 'No phone linked in Home Assistant'
    : ph.status === 'offline' ? ph.reason
    : ph.status === 'unknown' ? ph.reason
    : 'Reporting normally';
  const bits = [ph.battery != null ? `${Math.round(ph.battery)}%${ph.charging ? ' \u00b7 charging' : ''}` : '', ph.seen ? `last update ${agoText(new Date(ph.seen), now)}` : ''].filter(Boolean).join(' \u00b7 ');
  const placeLine = x.where ? `${x.where} ${sinceText(x.changed, now, use24)}`.trim() : 'Location unknown';
  const stale = ph.status === 'offline' && x.where ? ' \u00b7 last known' : '';
  let map;
  if (!x.location) {
    map = `<div class="pmap-empty">${icon('pin')}<b>No location to show</b><span>${esc(x.name)}${x.where ? ` is ${x.state === 'home' ? 'home' : `at ${x.where}`}, but` : ''} Home Assistant has no GPS position for them${ph.id ? '' : ' (no phone or tracker is linked)'}.</span></div>`;
  } else if (mapState === 'failed') {
    map = `<div class="pmap-empty">${icon('pin')}<b>The map couldn\u2019t load here</b><span>Open ${esc(x.name)} in Home Assistant to see the map.</span></div>`;
  } else {
    map = `<div class="pmap${ph.status === 'offline' ? ' last' : ''}" data-key="pmap-${esc(id)}" data-keep data-map="${esc(id)}"></div>`;
  }
  return `<div class="sheet-h">${avatar(x, hassUrl, null, 'big')}
      <div><h2>${esc(x.name)}</h2><span>${esc(placeLine)}${stale}</span></div><span class="end">${personClose}</span></div>
    <div class="pstatus">
      <div class="pchip ring-${x.ring}"><i></i><b>${ph.guess ? 'Phone may be off' : RING_TEXT[x.ring]}</b></div>
      <div class="pphone ${ph.status}"><span class="ic">${icon('phone')}</span><div><b>${esc(ph.name || 'Phone')}</b><span>${esc(phoneLine)}${bits ? ` \u00b7 ${esc(bits)}` : ''}</span></div></div>
    </div>
    ${ph.id && ph.status !== 'offline' && !ph.shutdownSignal ? `<div class="phint">${icon('alert')}<span>PG Dash (Next) can\u2019t tell when this phone is switched off. On Android, turn on the Companion app\u2019s <b>Last update trigger</b> sensor (Settings \u2192 Companion app \u2192 Manage sensors).</span></div>` : ''}
    ${map}
    <div class="sheet-actions" style="justify-content:flex-start"><button class="btn" data-act="more" data-id="${esc(id)}">More in Home Assistant</button></div>`;
}

// \u2500\u2500 src/ui/phone.js
// The phone layout's own pieces: a Home page regrouped for one-handed use, and the More menu behind the bottom bar.
// Everything else on a phone (service pages, panels) is the shared markup, adapted by the phone styles.






const PAGE_NOTES = {rooms: 'Every room\u2019s lights and fans', climate: 'Thermostats and room temperatures', media: 'Speakers and TVs',
  security: 'Doors, locks and cameras', calendar: 'The month ahead', tasks: 'To-do lists', settings: 'Layout and look on this phone'};
const MAX_ATTENTION = 3;

/**
 * Phone Home, top to bottom (the cards below the greeting can be rearranged): a greeting, the weather and inside temperature, the next alarm, Around the house (what needs
 * attention, lights on, what's playing), the shortcuts, what's next and the family.
 * A phone moves around the house, so Home shows no room's devices; Rooms and Media in the bar are a tap away.
 * There's no alerts bell: Alerts is under More, whose button has a red dot when something needs attention.
 * The Home room is optional on a phone (it only picks the alarm clock and the inside temperature), so there's no room picker.
 */
function renderPhoneHome(ctx) {
  if (ctx.arrange === 'home-cards') return arrangeHome(ctx, 'phone');
  const {p, now} = ctx;
  const cards = {glance: () => glanceCard(ctx, nextAlarmRow(ctx)),
    status: () => statusCard(ctx, MAX_ATTENTION), sc: () => shortcutsCard(ctx), agenda: () => agenda(ctx, 4), people: () => peopleCard(ctx)};
  return `<div class="home phone-home view" data-key="home">
    <header class="ph-head" data-key="ph-head">
      <div class="ph-hi"><h1>${esc(greetingFor(now.getHours(), primaryName(ctx)))}</h1>
        <span>${esc(now.toLocaleDateString('en-US', {weekday: 'long', month: 'long', day: 'numeric'}))}</span></div>
      <div class="ph-tools">${canStartTimer(ctx) ? `<button class="iconbtn" data-act="timer-open" data-key="ph-timer" aria-label="Start a timer" title="Timer">${icon('clock')}</button>` : ''}${micButton(ctx.mic)}</div>
    </header>
    ${homeTimers(ctx, {button: false})}
    ${homeArrangement(p, 'phone').filter(id => hasCard(ctx, id) && showsCard(p, id)).map(id => cards[id]()).filter(Boolean).join('\n    ') || emptyHome()}
  </div>`;
}

/** The More menu: the pages that don't fit in the phone's bottom bar, with the current one marked. Clock Mode and then Settings come last. */
function moreSheet(ctx, items, view) {
  const n = ctx.alerts.count, sec = ctx.issues.filter(i => !i.key.startsWith('common')).length;
  const note = id => id === 'alerts' ? (n ? `${n} need${n === 1 ? 's' : ''} attention` : 'All clear')
    : id === 'security' && sec ? `${sec} to check` : PAGE_NOTES[id] || '';
  const warn = id => (id === 'alerts' && n) || (id === 'security' && sec);
  const row = ([id, label, ic]) => `<button class="page-row ${warn(id) ? 'warn' : ''}" data-act="nav" data-v="${id}" ${view === id ? 'aria-current="page"' : ''}>
      <span class="ic">${icon(ic)}</span><span class="pr-t"><b>${esc(label)}</b><small>${esc(note(id))}</small></span><span class="go">${icon('chev')}</span></button>`;
  const is = ([id]) => id === 'settings';
  return `<div class="sheet-h"><div><h2>More</h2></div><span class="end"><button class="iconbtn sm" data-act="close-sheet" aria-label="Close">${icon('x')}</button></span></div>
    <div class="page-list more-list">${items.filter(i => !is(i)).map(row).join('')}
    <button class="page-row" data-act="clock"><span class="ic">${icon('moon')}</span><span class="pr-t"><b>Clock Mode</b><small>A full-screen clock</small></span><span class="go">${icon('chev')}</span></button>
    ${items.filter(is).map(row).join('')}</div>`;
}

// \u2500\u2500 src/core/backlight.js
// The screen's backlight while Clock Mode is open, through Kiosk Satellite (browsers and the Companion app offer pages no
// such control). Setting it also changes Kiosk Satellite's saved default brightness, so the display's own level is kept on
// the device until it has been put back: a reload or a crash while dimmed is repaired the next time the dashboard loads.

/** The lowest level that still shows a picture. 0 keeps the screen on too, but looks switched off on some displays. */
const LOWEST_LIGHT = 0.01;
/** A tap at night brings the light up to at most this; by day, to the display's own level. */
const NIGHT_TAP_LIGHT = 0.25;
const LIGHT_KEY = 'pg-dash:brightness-before-clock';

/** The level for 'low' (the clock), 'night' (tapped in the dark) or 'full' (tapped by day), never above the display's own. */
function lightLevel(want, own) {
  return want === 'low' ? Math.min(own, LOWEST_LIGHT) : want === 'night' ? Math.min(own, NIGHT_TAP_LIGHT) : own;
}

/**
 * @param {object} deps
 * @param {() => object|undefined} deps.kiosk  window.kioskSatellite
 * @param {() => boolean} deps.saverActive  is Kiosk Satellite's own screensaver showing? It reports its own level meanwhile.
 */
function createBacklight({kiosk, saverActive = () => false, local = globalThis.localStorage, wait = ms => new Promise(r => setTimeout(r, ms))}) {
  let want = null, now, busy = false, last = Promise.resolve();
  const saved = () => { try { const v = parseFloat(local?.getItem(LIGHT_KEY)); return v > 0 && v <= 1 ? v : null; } catch { return null; } };
  const keep = v => { try { if (v === null) local?.removeItem(LIGHT_KEY); else local?.setItem(LIGHT_KEY, String(v)); return saved() === v; } catch { return false; } };

  /** The display's own level. Straight after Kiosk Satellite's screensaver, once its level has been handed back and settled. */
  async function ownLevel(ks) {
    let v = await ks.getBrightness();
    if (!saverActive()) return v;
    const saver = v;
    for (let i = 0; i < 40 && saverActive(); i++) await wait(100);
    for (let i = 0, last = null; i < 14; i++) {
      v = await ks.getBrightness();
      if (v !== saver && v === last) break;
      last = v;
      await wait(120);
    }
    return v;
  }

  /** Works until the latest request is met. `busy` clears in the same step as the loop's last check, so no request is missed in between. */
  async function run() {
    busy = true;
    try {
      const ks = kiosk();
      if (!ks?.setBrightness || !ks.getBrightness) return;
      while (want !== now) {
        const next = want;
        let own = saved();
        if (next === null) {
          if (own !== null) { await ks.setBrightness(own); keep(null); }
        } else {
          if (own === null) {
            own = await ownLevel(ks);
            if (want === null) { now = null; continue; }   // closed meanwhile: nothing was changed
            if (!(own > 0) || !keep(own)) return;   // unknown, or it couldn't be remembered: leave the light alone
          }
          await ks.setBrightness(lightLevel(next, own));
        }
        now = next;
      }
    } catch { /* the next request tries again */ } finally { busy = false; }
  }

  return {
    /** 'low', 'night', 'full', or null to hand the light back. The latest request wins. */
    set(next) {
      want = next;
      if (!busy) last = run();
      return last;
    },
    /** The page is going away: hand the light back at once. It stays remembered, in case this doesn't get through. */
    leave() { const own = saved(); if (own !== null) { want = null; now = undefined; try { kiosk()?.setBrightness?.(own)?.catch?.(() => {}); } catch { /* repaired on the next load */ } } },
  };
}

// \u2500\u2500 src/core/phone.js
// The phone layout's navigation: which pages fit in the bottom bar, and what the phone's back button does.
// Pure functions, so they can be tested without a browser.

/** Pages that fit in the phone's bottom bar, More included. Five keeps each button a comfortable thumb target. */
const PHONE_BAR_SLOTS = 5;

/**
 * Splits the display's pages ([id, label, icon], in bar order) into the bar and the More menu. Everything fits
 * when there are five or fewer; otherwise the first four stay in the bar and the rest move to More.
 */
function phoneNav(items, slots = PHONE_BAR_SLOTS) {
  if (items.length <= slots) return {bar: items, more: []};
  return {bar: items.slice(0, slots - 1), more: items.slice(slots - 1)};
}

/**
 * How many presses of back it takes to reach the display's default page (`base`, normally Home) with nothing open: any other page, arranging, each panel
 * (a panel opened from another counts once more), each folder opened in Browse media, an open Settings section, and Clock Mode over all of them.
 */
function backDepth({view = 'home', sheet = null, arrange = null, base = 'home', clock = false, section = null} = {}) {
  let n = (view !== base ? 1 : 0) + (clock ? 1 : 0) + (view === 'settings' && section ? 1 : 0);
  if (arrange) n++;
  for (let s = sheet; s; s = s.back) n += 1 + (s.type === 'browse' ? s.stack?.length || 0 : 0);
  return n;
}

/**
 * The back level recorded in one of PG Dash's history entries: 1 for the first entry above the dashboard's own,
 * 2 for the next, and so on (`true` is an older build's single entry). 0 for an entry that isn't PG Dash's.
 * null when Home Assistant has rewritten the entry for one of its dialogs and the level can't be read.
 */
function backLevel(state) {
  if (!state || typeof state !== 'object') return 0;
  if (typeof state.pgDashBack === 'number') return state.pgDashBack;
  if (state.pgDashBack === true) return 1;
  if ('dialog' in state) return state.oldState ? backLevel(state.oldState) || null : null;
  return 0;
}

/**
 * What one press of the phone's back button does, innermost first:
 * close Clock Mode \u2192 up a folder in Browse media \u2192 close the open panel (returning to the one it came from) \u2192 stop arranging \u2192 from a Settings section to the overview \u2192 back to the default page (`base`).
 * null there with nothing open: the press belongs to the app (Home Assistant or the browser).
 */
function backStep({view = 'home', sheet = null, arrange = null, base = 'home', clock = false, section = null} = {}) {
  if (clock) return 'close-clock';
  if (sheet) return sheet.type === 'browse' && sheet.stack?.length ? 'browse-up' : 'close-sheet';
  if (arrange) return 'end-arrange';
  if (view === 'settings' && section) return 'settings';
  if (view !== base) return 'base';
  return null;
}

// \u2500\u2500 src/core/statehistory.js
// History for things that are open or closed rather than numbers: locks, garage doors, doors and windows, and smoke,
// CO and leak sensors (Security's lists). The requests Home Assistant answers, its states as spans of time, a summary,
// and who or what made each change. Pure functions, so they can be tested without a browser. Numbers are history.js's.

/** Which of Security's kinds a device is: 'lock', 'garage', 'opening' or 'safety'; null for anything else. */
function stateKind(e) {
  if (!e) return null;
  if (e.kind === 'lock') return 'lock';
  if (e.kind === 'cover' && e.access) return 'garage';
  if (e.kind === 'opening' || e.kind === 'safety') return e.kind;
  return null;
}

/** One device's states over the last `hours`. A lock's attributes come too, for its `changed_by`. */
function stateHistoryMessage(id, hours, now = Date.now(), attributes = false) {
  return {type: 'history/history_during_period', entity_ids: [id], start_time: new Date(now - hours * 36e5).toISOString(),
    end_time: new Date(now).toISOString(), minimal_response: !attributes, no_attributes: !attributes, significant_changes_only: false};
}

/** The logbook for one device over the last `hours`: it says which person, automation or script made each change. */
function logbookMessage(id, hours, now = Date.now()) {
  return {type: 'logbook/get_events', entity_ids: [id], start_time: new Date(now - hours * 36e5).toISOString(), end_time: new Date(now).toISOString()};
}

const STATE_OFF = new Set(['unavailable', 'unknown', '']);
/**
 * Home Assistant's compressed history ({[id]: [{s, a, lc, lu}, \u2026]}, times in seconds) \u2192 [{t, s, by}], oldest first, one
 * row per change of state (an attribute-only update is not a change). The first row can predate the span: it's pinned to
 * `start`. `by` is a lock's own `changed_by` ("Keypad"), when it reports one.
 */
function parseStateRows(res, id, start = 0) {
  const rows = res?.[id];
  if (!Array.isArray(rows)) return [];
  const all = rows.map(r => ({t: Math.max(start, (r.lc ?? r.lu ?? 0) * 1000), s: String(r.s ?? r.state ?? ''), by: r.a?.changed_by || r.attributes?.changed_by || ''}))
    .sort((a, b) => a.t - b.t), out = [];
  for (const r of all) {
    const last = out[out.length - 1];
    if (last && last.s === r.s) { if (!last.by && r.by && r.t - last.t < 5e3) last.by = r.by; continue; }
    out.push({t: r.t, s: r.s, by: r.by ? String(r.by) : ''});
  }
  return out;
}

/**
 * How a state reads: 'ok' (locked, closed, clear), 'bad' (unlocked, open, detected, jammed), 'warn' (an inside door
 * open, or a lock or door moving) or 'off' (offline: never shown as locked or closed).
 */
function stateTone(kind, s, inside = false) {
  if (STATE_OFF.has(s)) return 'off';
  if (kind === 'lock') return s === 'locked' ? 'ok' : s === 'locking' || s === 'unlocking' ? 'warn' : 'bad';
  if (kind === 'garage') return s === 'closed' ? 'ok' : s === 'opening' || s === 'closing' ? 'warn' : 'bad';
  if (kind === 'opening') return s === 'on' ? (inside ? 'warn' : 'bad') : 'ok';
  return s === 'on' ? 'bad' : 'ok';
}

/** A change in words: "Locked", "Unlocked", "Opened", "Closed", "Detected", "Cleared", "Offline". */
function stateWord(kind, s) {
  if (STATE_OFF.has(s)) return 'Offline';
  if (kind === 'lock') return {locked: 'Locked', unlocked: 'Unlocked', jammed: 'Jammed', locking: 'Locking', unlocking: 'Unlocking', open: 'Opened', opening: 'Opening'}[s] || s;
  if (kind === 'garage') return {closed: 'Closed', open: 'Opened', opening: 'Opening', closing: 'Closing'}[s] || s;
  if (kind === 'safety') return s === 'on' ? 'Detected' : 'Cleared';
  return s === 'on' ? 'Opened' : 'Closed';
}

/** Whether a state is the one the summary counts: unlocked or open, open, or detected (moving and offline aren't). */
const stateActive = (kind, s) => (kind === 'lock' ? s === 'unlocked' || s === 'open' : kind === 'garage' ? s === 'open' : s === 'on');

/** The rows as spans of time from `start` to `end`: [{from, to, s}]. Before the first row, nothing is known. */
function stateSpans(rows, start, end) {
  return rows.map((r, i) => ({from: Math.max(start, r.t), to: Math.min(end, rows[i + 1]?.t ?? end), s: r.s})).filter(x => x.to > x.from);
}

/** "3 min", "2 h 5 min", "3 days": how long something lasted. */
function lasted(ms) {
  const min = Math.round(ms / 6e4);
  if (min < 1) return 'under a minute';
  if (min < 60) return `${min} min`;
  const h = Math.floor(min / 60), m = min % 60;
  if (h < 24) return m ? `${h} h ${m} min` : `${h} h`;
  const d = Math.round(h / 24);
  return `${d} day${d === 1 ? '' : 's'}`;
}

/**
 * The line at the top: "Opened 6 times \u00b7 longest 14 min", "Unlocked once \u00b7 3 min", "Locked the whole time",
 * "Clear the whole time". The first row (the state the span started in) only counts toward how long.
 */
function stateSummary(kind, rows, start, end) {
  const spans = stateSpans(rows, start, end), on = spans.filter(x => stateActive(kind, x.s));
  const times = rows.filter((r, i) => i > 0 && r.t > start && stateActive(kind, r.s)).length;
  const verb = {lock: 'Unlocked', garage: 'Opened', opening: 'Opened', safety: 'Detected'}[kind];
  if (!spans.length) return 'Nothing recorded';
  if (!on.length) {
    const quiet = spans.every(x => !STATE_OFF.has(x.s));
    return quiet ? {lock: 'Locked the whole time', garage: 'Closed the whole time', opening: 'Closed the whole time', safety: 'Clear the whole time'}[kind] : `Not ${verb.toLowerCase()}`;
  }
  const longest = Math.max(...on.map(x => x.to - x.from)), n = Math.max(1, times);
  return `${verb} ${n === 1 ? 'once' : `${n} times`} \u00b7 ${n === 1 ? '' : 'longest '}${lasted(longest)}`;
}

/**
 * Who or what made each change, from the logbook: a person's name (Home Assistant user \u2192 person entity), else the
 * automation, script or device that did it. A lock's own `changed_by` stays when the logbook names no one.
 * `events`: logbook rows [{when (s), state, context_user_id, context_name, context_entity_id_name}]; `people`: {user id: name}.
 */
function whoDid(rows, events, people = {}) {
  if (!Array.isArray(events) || !events.length) return rows;
  return rows.map(r => {
    const ev = events.find(x => x.state === r.s && Math.abs(x.when * 1000 - r.t) < 3e3);
    const name = ev && (people[ev.context_user_id] || ev.context_name || ev.context_entity_id_name || '');
    return name ? {...r, by: name} : r;
  });
}

// \u2500\u2500 src/ui/statehistory.js
// The history popup for Security's rows: a lock, garage door, door or window, or a smoke, CO or leak sensor. Opened by
// tapping the row anywhere except its buttons. A summary, a timeline bar for the time span, and the changes, newest first,
// with who or what made each one when Home Assistant knows. Plain HTML: no chart library.







const SH_ICONS = {lock: 'lock', garage: 'garage', opening: 'door', safety: 'shield'};
const SH_KEY = {lock: [['ok', 'Locked'], ['bad', 'Unlocked'], ['off', 'Offline']], garage: [['ok', 'Closed'], ['bad', 'Open'], ['off', 'Offline']],
  opening: [['ok', 'Closed'], ['bad', 'Open'], ['off', 'Offline']], safety: [['ok', 'Clear'], ['bad', 'Detected'], ['off', 'Offline']]};

/** "7:42 PM" today, "Tue 7:42 PM" earlier. */
function whenShort(t, now, use24) {
  const d = new Date(t);
  return `${d.toDateString() === now.toDateString() ? '' : `${d.toLocaleDateString('en-US', {weekday: 'short'})} `}${timeText(d, use24)}`;
}

/**
 * The popup. `s` is the sheet ({id, range}); `data` is what's loaded: {status: 'loading' | 'ok' | 'error', rows, start, end}.
 */
function stateHistorySheet(ctx, s, data) {
  const {m, now, use24} = ctx, e = m.entities[s.id], kind = stateKind(e);
  if (!kind) return '';
  const inside = e.where === 'inside', name = e.fullName || e.name;
  const head = `<div class="sheet-h"><span class="iconbtn" style="background:var(--track)">${icon(e.where === 'window' ? 'window' : SH_ICONS[kind])}</span>
    <div><h2>${esc(name)}</h2><span>${esc([m.rooms[e.room]?.name, 'History'].filter(Boolean).join(' \u00b7 '))}</span></div><span class="end">${closeX}</span></div>`;
  const ranges = `<div class="seg hist-range" role="group" aria-label="Time span">${HISTORY_RANGES.map(([id, label]) => `<button data-act="sh-range" data-v="${id}" aria-pressed="${id === (s.range || '24h')}">${label}</button>`).join('')}</div>`;
  const hours = rangeHours(s.range);
  let body;
  if (!data || data.status === 'loading') body = '<div class="hist-msg"><span class="spin"></span>Loading history\u2026</div>';
  else if (data.status === 'error') body = `<div class="hist-msg"><b>History isn't available</b><span>Home Assistant didn't return this device's history. The recorder may be off or set to skip it.</span><button class="btn" data-act="sh-retry">Try again</button></div>`;
  else if (!data.rows.length) body = `<div class="hist-msg"><b>Nothing recorded in the last ${esc(HISTORY_RANGES.find(r => r[2] === hours)[1])}</b><span>Home Assistant has no history for ${esc(name)} in this time.</span></div>`;
  else {
    const {rows, start, end} = data, span = end - start;
    const bar = stateSpans(rows, start, end).map(x => `<i class="sh-${stateTone(kind, x.s, inside)}" style="left:${((x.from - start) / span * 100).toFixed(2)}%;width:${((x.to - x.from) / span * 100).toFixed(2)}%" title="${esc(`${stateWord(kind, x.s)} \u00b7 ${lasted(x.to - x.from)}`)}"></i>`).join('');
    const xlab = timeLabels(start, end, hours, use24).map(([f, t]) => `<span style="left:${(f * 100).toFixed(2)}%">${esc(t)}</span>`).join('');
    const key = SH_KEY[kind].map(([tone, word]) => `<span><i class="sh-${tone === 'bad' && inside && kind === 'opening' ? 'warn' : tone}"></i>${word}</span>`).join('');
    // Newest first; the first row is the state the span started in, so it isn't a change.
    const changes = rows.map((r, i) => ({...r, i, to: rows[i + 1]?.t ?? null})).filter(r => r.i > 0 || r.t > start).reverse().slice(0, 60);
    const item = r => {
      const tone = stateTone(kind, r.s, inside), held = r.to ? lasted(r.to - r.t) : '';
      const how = [whenShort(r.t, now, use24), held ? `${stateWord(kind, r.s).toLowerCase()} for ${held}` : `still ${stateWord(kind, r.s).toLowerCase()}`, r.by ? `by ${r.by}` : ''].filter(Boolean).join(' \u00b7 ');
      return `<li class="sh-row"><i class="sh-dot sh-${tone}"></i><b>${esc(stateWord(kind, r.s))}</b><span>${esc(how)}</span></li>`;
    };
    body = `<p class="sh-sum">${esc(stateSummary(kind, rows, start, end))}</p>
      <div class="sh-time"><div class="sh-bar" role="img" aria-label="${esc(`${name} over the last ${HISTORY_RANGES.find(r => r[2] === hours)[1]}`)}">${bar}</div><div class="hc-x" aria-hidden="true">${xlab}</div></div>
      <div class="sh-key">${key}</div>
      ${changes.length ? `<ul class="sh-list">${changes.map(item).join('')}</ul>` : `<p class="hint">No changes in this time.</p>`}`;
  }
  return `${head}<div class="hist-bar">${ranges}</div><div class="hist-body">${body}</div>
    <div class="sh-foot"><button class="chip ghost" data-act="more" data-id="${esc(e.id)}">${icon('info')}History &amp; details in Home Assistant</button></div>${ctx.p.showIds ? menuIdLine(e.id) : ''}`;
}

// \u2500\u2500 src/ui/synthwave-scene.js
// The Synthwave theme's background: a dusk sky, a striped sun behind hills and a neon grid running toward you.
// Two canvases. The picture (sky, sun, hills, floor and the grid's fixed lines) is drawn once per size; only the grid's
// crossing lines move, on a canvas the size of the floor, about 24 times a second. With nothing allowed to move it's one still
// picture. A canvas rather than a grid tilted in 3D with CSS, which needs more graphics memory than small displays have.

const HORIZON = 0.6, SQUARE_MS = 2080, FRAME_MS = 40, NEAR = 3;
const STARS = [[.06, .3], [.12, .12], [.22, .22], [.31, .07], [.38, .27], [.47, .13], [.58, .2], [.67, .33], [.74, .08], [.83, .26], [.9, .14], [.96, .35]];
const HILLS = [.5, .25, .62, .2, .55, .4, .72, .78, .7, .48, .66, .22, .58, .3, .5];

/** Where the grid's crossing lines are, `phase` (0\u20131) of a square nearer: [distance below the horizon 0\u20131, thickness 0\u20131], nearest first. */
function gridLines(phase, near = NEAR) {
  const out = [];
  for (let z = near - phase; out.length < 40; z++) {
    const y = near / z;
    if (y <= 1.02) out.push([y, y]);
    if (near / z - near / (z + 1) < 0.006) break;
  }
  return out;
}

function gradient(ctx, x0, y0, x1, y1, stops) {
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  for (const [at, c] of stops) g.addColorStop(at, c);
  return g;
}

function drawPicture(ctx, w, h) {
  const top = Math.round(h * HORIZON), u = Math.min(w, h) / 100, deep = h - top, mid = w / 2;
  ctx.fillStyle = gradient(ctx, 0, 0, 0, top, [[0, '#0b0220'], [.45, '#220a4d'], [.75, '#5a1878'], [.92, '#b52a7c'], [1, '#ff7a59']]);
  ctx.fillRect(0, 0, w, top);
  ctx.fillStyle = 'rgba(255,255,255,.8)';
  for (const [x, y] of STARS) ctx.fillRect(x * w, y * h, Math.max(1.5, .35 * u), Math.max(1.5, .35 * u));
  // the sun: a disc with gaps that widen toward the horizon
  const r = 24 * u, cy = top - 12 * u;
  ctx.save();
  ctx.beginPath(); ctx.arc(mid, cy, r, 0, 2 * Math.PI); ctx.clip();
  ctx.fillStyle = gradient(ctx, 0, cy - r, 0, cy + r, [[0, '#fff08a'], [.35, '#ffb347'], [.65, '#ff5f86'], [1, '#d41f84']]);
  let y = cy - r, band = r;
  for (let i = 0; i < 6; i++) { ctx.fillRect(mid - r, y, 2 * r, band); y += band + (1 + i * .55) * u; band = Math.max(1.5 * u, 4.6 * u - i * .6 * u); }
  ctx.restore();
  ctx.fillStyle = '#1b0838';
  ctx.beginPath(); ctx.moveTo(0, top + 1);
  HILLS.forEach((v, i) => ctx.lineTo(i / (HILLS.length - 1) * w, top - (1 - v) * 11 * u));
  ctx.lineTo(w, top + 1); ctx.fill();
  // the floor, and its lines toward you: thin wedges, wider up close
  ctx.fillStyle = gradient(ctx, 0, top, 0, h, [[0, '#3a0f56'], [.3, '#1a0536'], [1, '#12002b']]);
  ctx.fillRect(0, top, w, deep);
  ctx.fillStyle = 'rgba(255,56,170,.75)';
  const square = 17 * u, reach = Math.ceil(mid / square * 9);
  for (let k = -reach; k <= reach; k++) { const x = mid + k * square; ctx.beginPath(); ctx.moveTo(mid + k * square / 10, top); ctx.lineTo(x + .3 * u, h); ctx.lineTo(x - .3 * u, h); ctx.fill(); }
  ctx.fillStyle = '#ff6fae';
  ctx.fillRect(0, top, w, Math.max(1.5, .3 * u));
}

function drawGrid(ctx, w, deep, u, phase) {
  ctx.clearRect(0, 0, w, deep);
  ctx.fillStyle = 'rgba(255,56,170,.75)';
  for (const [y, t] of gridLines(phase)) { const thick = Math.max(.75, .6 * u * t); ctx.fillRect(0, y * deep - thick / 2, w, thick); }
}

/**
 * Draws the scene in `host`. `moves()` is asked before every frame: once it says no, the grid stops where it is and no more
 * frames are requested until sync() is called. sync() also redraws after a change of size.
 */
function createScene(host, moves) {
  const doc = host.ownerDocument, pic = doc.createElement('canvas'), grid = doc.createElement('canvas');
  pic.className = 'scene'; grid.className = 'scene grid';
  host.append(pic, grid);
  let w = 0, h = 0, raf = 0, last = 0, phase = 0;
  const gctx = grid.getContext('2d');
  const paint = () => drawGrid(gctx, w, grid.height, Math.min(w, h) / 100, phase);
  const frame = t => {
    raf = 0;
    if (!moves()) return;
    raf = requestAnimationFrame(frame);
    const dt = t - last;
    if (dt < FRAME_MS) return;
    last = t;
    phase = (phase + Math.min(dt, 200) / SQUARE_MS) % 1;   // after a pause it carries on from where it stopped
    paint();
  };
  return {
    sync() {
      const nw = host.clientWidth, nh = host.clientHeight;
      if (!nw || !nh) return;
      if (nw !== w || nh !== h) {
        w = pic.width = grid.width = nw; h = pic.height = nh;
        grid.height = nh - Math.round(nh * HORIZON);
        drawPicture(pic.getContext('2d'), w, h);
        paint();
      }
      if (!raf && moves()) raf = requestAnimationFrame(frame);
    },
    remove() { cancelAnimationFrame(raf); raf = 0; pic.remove(); grid.remove(); },
  };
}

// \u2500\u2500 src/index.js
// PG Dash (Next) custom card: `type: custom:pg-dash-next`, meant for a panel view on a wall display or a phone.
// Home is this display's own room; Rooms, Climate, Media, Security, Calendar and Tasks are the same on every display.
































































const SCRIPT_URL = scriptUrlOf(new Error().stack);   // where this build came from, for Refresh Dashboard
// Settings that change how the house is read, so the model is built again when one is saved.
const MODEL_SETTINGS = ['hidden', 'vehicleKinds', 'volumeFrom', 'mediaAdded', 'aliases', 'placed', 'roomSensors', 'contactKinds', 'inside', 'unitTemp'];
const HOLD_MS = 480;
const PRESS_MS = 180;   // a finger down this long is holding, not tapping: what's under it starts to sink in
const IDLE_CHECK_MS = 5000;          // how often to check whether it's time to return to the default page (profile.idleHome seconds after the last tap)
const CLOCK_CONTROLS_MS = 6000;      // Clock Mode's buttons stay this long after a tap
const HOLD_AGAIN_MS = 20000;         // how often a hold on Kiosk Satellite's screensaver is renewed
const VIEWS = {alerts: renderAlerts, rooms: renderRooms, climate: renderClimate, media: renderMedia, security: renderSecurity, calendar: renderCalendar, tasks: renderTasks};
const REFRESH_MS = 1000;
const HEALTH_MS = 30000;             // device health is re-read at least this often (so a grace period can run out)\u2026
const HEALTH_MIN_MS = 5000;          // \u2026and at most this often while Home Assistant's states keep changing
/** Copies text where the clipboard API isn't offered too (pages on plain http). */
async function copyText(text) {
  try { await navigator.clipboard.writeText(text); return true; } catch { /* the older way */ }
  const t = document.createElement('textarea');
  t.value = text;
  t.style.cssText = 'position:fixed;top:0;left:0;opacity:0';
  document.body.append(t);
  t.select();
  let ok = false;
  try { ok = document.execCommand('copy'); } catch { /* not allowed */ }
  t.remove();
  return ok;
}
const clamp01 = v => Math.min(1, Math.max(0, v));
/** The nearest ancestor that actually scrolls (a long list, the page, a sheet). */
function scrollerOf(el) {
  for (let n = el.parentElement; n; n = n.parentElement) {
    const o = getComputedStyle(n).overflowY;
    if ((o === 'auto' || o === 'scroll') && n.scrollHeight > n.clientHeight + 2) return n;
  }
  return null;
}

class PgDash extends HTMLElement {
  static version = PG_DASH_VERSION;

  constructor() {
    super();
    this._view = 'home';
    this._section = null;        // the open Settings section (SETTINGS_PAGES), or null for the overview
    this._arrange = null;        // the section being rearranged (wiggling), if any
    this._browser = browserInfo(navigator.userAgent, navigator.userAgentData);
    this._sheet = null;
    this._setup = null;          // the device setup questions, while they're showing (see core/device.js)
    this._lesson = null;         // the tutorial, while it's showing (see ui/lesson.js)
    this._detectHw();
    this._opt = new Map();       // optimistic state: entity id \u2192 {patch, until, stamp}
    this._events = [];
    this._wx = {daily: null, hourly: null};
    this._hist = new Map();        // sensor history: "<sensor>|<span>" \u2192 {status, at, start, end, points}
    this._synced = true;
    const now = new Date();
    this._cal = {month: new Date(now.getFullYear(), now.getMonth(), 1), day: null, events: [], loading: false};
    this._todo = {};               // to-do list id \u2192 items, kept live by subscriptions
    this._todoSubs = new Map();
    this._sendLater = new Map();   // thermostat id \u2192 pending setpoint send
    this._lastTouch = Date.now();
    this._light = createBacklight({kiosk: () => window.kioskSatellite, saverActive: () => !!this._nativeSaver});
    this._clock = null;          // Clock Mode while it's open: {scheduled, tapped, openedAt, revealAt}
    this._wokeAt = Date.now();   // when the display last came back: loaded, shown again, or woken from Kiosk Satellite's screensaver
  }

  /** What this device looks like (device.js), for the setup tags and About. Run again when Kiosk Satellite names the model. */
  _detectHw(model = this._hwModel || '') {
    this._hwModel = model;
    const o = screen.orientation, wide = screen.width > screen.height;
    this._hw = detectDevice({ua: navigator.userAgent, touchPoints: navigator.maxTouchPoints,
      width: screen.width, height: screen.height, ratio: window.devicePixelRatio || 1, 
      landscape: !!o && /^landscape/.test(o.type) === wide && wide === (o.angle % 180 === 0),   // ignored when the browser contradicts itself
      kiosk: !!window.kioskSatellite, model});
  }

  setConfig(config) { this._config = {exclude: [], names: {}, common_rooms: [], ...config}; }
  getCardSize() { return 12; }

  set hass(hass) {
    const first = !this._hass;
    this._hass = hass;
    if (this._mapCard) this._mapCard.hass = hass;   // the open person panel's map follows them
    if (first) this._init();
    else if (this._model) this._schedule();
  }
  get hass() { return this._hass; }

  connectedCallback() {
    window.__pgDashCardSeen = true;   // the first-run setup offer stays away where the card is already in use
    if (!this.shadowRoot) {
      this.attachShadow({mode: 'open'}).innerHTML = `<style>${CSS}</style>
        <div class="pg" data-theme="dark" data-accent="amber" data-phase="day">
          <div class="ambient"><div class="base"></div><div class="blob b1"></div><div class="blob b2"></div><div class="blob b3"></div><div class="grain"></div></div>
          <div class="ui"><div class="app"><nav class="rail"></nav><main><div id="view"><div class="empty" style="padding:30px">Reading your home\u2026</div></div></main></div>
          <div id="sheet-root"></div><div id="arrange-root"></div><div id="clock-root"></div><div id="toasts"></div></div>
        </div>`;
      this._bindEvents();
    }
    this._onResize = () => this._layout();
    this._ro = new ResizeObserver(this._onResize);
    this._ro.observe(this);
    addEventListener('resize', this._onResize);
    // Kiosk Satellite says when its screensaver ends: start again from the default page, as the idle return would have.
    this._onSaverStop = () => { this._nativeSaver = false; this._wokeAt = Date.now(); this._idleCheck(true); this._syncNative(true); this._syncScene(); };
    this._onSaverStart = () => { this._nativeSaver = true; };
    this._onKsTimers = ev => { this._ksTimers = ev.detail || null; this._render(); };   // Kiosk Satellite's timers changed
    addEventListener('kiosksatellite:screensaverstop', this._onSaverStop);
    addEventListener('kiosksatellite:screensaverstart', this._onSaverStart);
    addEventListener('kiosksatellite:timers', this._onKsTimers);
    // Taps anywhere count as use, including in Home Assistant's own dialogs over the dashboard.
    this._onTouch = () => { this._lastTouch = this._touchedAt = Date.now(); };
    for (const t of ['pointerdown', 'keydown', 'wheel']) addEventListener(t, this._onTouch, {capture: true, passive: true});
    this._onKey = ev => { if (this._clock) { if (ev.key === 'Escape') this._closeClock(); else this._revealClock(); } };
    addEventListener('keydown', this._onKey);
    this._onVisible = () => { if (!document.hidden) this._wokeAt = Date.now(); };
    document.addEventListener('visibilitychange', this._onVisible);
    this._onLeave = () => { this._light.leave(); this._holdNative(false); };
    addEventListener('pagehide', this._onLeave);
    // Phones: the on-screen keyboard and the browser's toolbars change the visible height without always resizing the window.
    window.visualViewport?.addEventListener('resize', this._onResize);
    this._onPop = ev => this._onPopState(ev);
    addEventListener('popstate', this._onPop);
    if (this._model) { this._startTimers(); this._render(); }
  }

  disconnectedCallback() {
    this._ro?.disconnect();
    this._scene?.remove(); this._scene = null;
    removeEventListener('resize', this._onResize);
    removeEventListener('kiosksatellite:screensaverstop', this._onSaverStop);
    removeEventListener('kiosksatellite:screensaverstart', this._onSaverStart);
    removeEventListener('kiosksatellite:timers', this._onKsTimers);
    for (const t of ['pointerdown', 'keydown', 'wheel']) removeEventListener(t, this._onTouch, {capture: true});
    removeEventListener('keydown', this._onKey);
    document.removeEventListener('visibilitychange', this._onVisible);
    removeEventListener('pagehide', this._onLeave);
    this._endClock();
    this._holdNative(false);
    window.visualViewport?.removeEventListener('resize', this._onResize);
    removeEventListener('popstate', this._onPop);
    this._have = undefined;   // entries left behind are adopted (and taken away) when the card connects again
    this._stopTimers();
  }

  // \u2500\u2500 data \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500

  async _init() {
    try {
      this._store = createProfileStore({connection: this._hass.connection});
      const [registries] = await Promise.all([loadRegistries(this._hass.connection), this._store.load()]);
      this._registries = registries;
      this._profile = this._store.current();
      // Under Kiosk Satellite, learn this tablet's name so the Home page can find its own alarm sensor.
      // Its name also finds this display's voice mute switch (the Home microphone button).
      const info = window.kioskSatellite?.getDeviceInfo?.();
      if (info) info.then(d => { this._kioskName = d?.name || null; this._detectHw([d?.model, d?.device].filter(Boolean).join(' ')); this._kioskChecked = true; this._render(); }, () => { this._kioskChecked = true; this._render(); });
      else this._kioskChecked = true;
      // The page can load underneath Kiosk Satellite's screensaver; its start event has already passed then.
      window.kioskSatellite?.getKioskState?.().then(s => { this._nativeSaver = !!s?.screensaver?.active; }, () => {});
      this._loadKsTimers();
      this._light.set(null);   // a reload while Clock Mode had the screen dimmed: its own brightness back
      this._view = startPage(this._profile);   // this display's default page
      this._refresh();
      this._startTimers();
      if (this._view === 'calendar') this._loadMonth();
      this._loadEvents();
      this._subscribeWeather();
      this._loadRepairs();
      this._versionCheck(true);
      setTimeout(() => this._checkMotion(), 10000);
    } catch (err) {
      this.shadowRoot.getElementById('view').innerHTML = `<div class="empty" style="padding:30px">PG Dash (Next) couldn't read Home Assistant: ${esc(err?.message || err)}</div>`;
    }
  }

  _startTimers() {
    this._stopTimers();
    this._timers = [
      setInterval(() => this._render(), 15000),                     // clock, media progress
      setInterval(() => this._tickTimers(), 1000),                  // timer countdowns
      setInterval(() => { if (this._view === 'security') { this._camTick = Math.floor(Date.now() / 10000); this._render(); } }, 10000),
      setInterval(() => { this._idleCheck(); this._clockCheck(); this._versionCheck(); }, IDLE_CHECK_MS),
      setInterval(() => { this._loadEvents(); if (this._view === 'calendar') this._loadMonth(); }, 15 * 60000),
      setInterval(() => this._reloadRegistries(), 30 * 60000),      // new rooms/devices
      setInterval(() => this._loadRepairs(), 10 * 60000),          // Home Assistant's repairs (admins)
    ];
  }
  /** Kiosk Satellite's own timers (voice timers too), on a kiosk only. Its 'kiosksatellite:timers' event keeps them current. */
  _loadKsTimers() {
    try { window.kioskSatellite?.getTimers?.()?.then?.(r => { this._ksTimers = r || null; this._render(); }, () => {}); } catch { /* an older Kiosk Satellite: no timers */ }
  }
  /** Each running timer's digits, once a second, without drawing the page again. */
  _tickTimers() {
    const now = Date.now();
    for (const el of this.shadowRoot?.querySelectorAll('[data-end]') || []) { const t = leftText(Math.max(0, Math.ceil((+el.dataset.end - now) / 1000))); if (el.textContent !== t) el.textContent = t; }
  }
  _stopTimers() { (this._timers || []).forEach(clearInterval); this._timers = []; }

  async _reloadRegistries() {
    try { this._registries = await loadRegistries(this._hass.connection); this._refresh(); } catch { /* keep the last good copy */ }
  }

  _schedule() {
    if (this._pending) return;
    const wait = Math.max(0, REFRESH_MS - (Date.now() - (this._lastRefresh || 0)));
    this._pending = setTimeout(() => { this._pending = null; this._refresh(); }, wait);
  }

  _refresh() {
    this._lastRefresh = Date.now();
    const {exclude} = this._config;
    const names = {...this._config.names, ...this._profile.aliases};   // this display's aliases win
    const m = buildModel({states: this._hass.states, ...this._registries}, {exclude, names, addPlayers: this._profile.mediaAdded, placed: this._profile.placed, roomSensors: this._profile.roomSensors,
      contactKinds: this._profile.contactKinds, vehicleKinds: this._profile.vehicleKinds, volumeFrom: this._profile.volumeFrom, hiddenSensors: hiddenRoomSensors(this._profile), keep: [this._profile.inside], units: this._units()});
    if (this._store.household().hidden.length && !this._migrating) this._migrateHidden(m);
    const now = Date.now();
    for (const [id, o] of this._opt) {
      const confirmed = this._hass.states[id]?.last_updated !== o.stamp;
      if (o.until < now || confirmed || !m.entities[id]) this._opt.delete(id);
      else Object.assign(m.entities[id], o.patch);
    }
    for (const [id, o] of this._sendLater) if (m.entities[id]) Object.assign(m.entities[id], o.patch);   // setpoints still being tapped
    this._model = m;
    if (m.weather.length) this._subscribeWeather();
    this._syncTodoSubs();
    this._render();
  }

  /** The units this display shows (Settings \u2192 This Device \u2192 Regional formats). */
  _units() { return displayUnits(this._profile, this._hass.config); }

  /** What Find a Device looks through. The lookup by entity id is kept until the registries reload. */
  _finder() {
    if (this._regMap?.of !== this._registries) this._regMap = {of: this._registries, map: new Map((this._registries.entities || []).map(e => [e.entity_id, e]))};
    return {m: this._model, p: this._profile, states: this._hass.states, registry: this._regMap.map, devices: this._registries.devices || [], areas: this._registries.areas || [], exclude: this._config.exclude || []};
  }

  /**
   * How often what isn't on this display was used in the past week, for Find a Device. Asked when the page opens, then kept for ten
   * minutes (one after a failure). Only reads Home Assistant's history.
   */
  async _loadUsage() {
    const had = this._usage, now = Date.now();
    if (had && (had.status === 'loading' || now - had.at < (had.status === 'ok' ? 600e3 : 60e3))) return;
    this._usage = {...(had?.status === 'ok' ? had : {status: 'loading'}), at: now};   // an older answer stays up while a newer one is fetched
    let next;
    try {
      const find = this._finder(), ids = Object.keys(find.states).filter(id => canSuggest(find, id)), uses = new Map();
      for (const msg of usageMessages(ids, now)) for (const [id, rows] of Object.entries(await this._hass.connection.sendMessagePromise(msg) || {})) uses.set(id, countUses(id, rows));
      next = {status: 'ok', at: Date.now(), uses};
    } catch { next = {status: 'error', at: Date.now()}; }   // no recorder, say: the page lists what isn't on this display instead
    this._usage = next;
    if (this._view === 'settings' && this._section === 'find') this._render();
  }

  /** Where Home's Outside (`weather`) or Inside (`inside`) tile gets its reading on this display; empty is automatic. */
  async _setSource(k, v) {
    const saved = this._save({[k]: v || null});
    if (k === 'weather') this._subscribeWeather();
    this._render();
    return saved;
  }

  async _subscribeWeather() {
    // This display's own choice, then the card's, then the best forecast there is. A choice Home Assistant no longer has is passed over.
    const all = this._model?.weather || [], mine = all.find(w => w.id === this._profile?.weather)?.id;
    const id = mine || this._config.weather || all.find(w => w.forecast)?.id || all[0]?.id;
    if (!id || id === this._wxId) return;
    this._wxId = id;
    const wx = this._wx = {daily: null, hourly: null}, stop = subs => (subs || []).forEach(u => typeof u === 'function' && u());
    stop(this._unsubWx);
    this._unsubWx = null;
    const sub = type => this._hass.connection.subscribeMessage(ev => { wx[type] = ev.forecast; this._render(); },
      {type: 'weather/subscribe_forecast', forecast_type: type, entity_id: id}).catch(() => null);
    const subs = await Promise.all([sub('daily'), sub('hourly')]);
    if (this._wx === wx) this._unsubWx = subs; else stop(subs);   // another was chosen meanwhile
  }

  async _loadEvents() {
    const start = new Date(), end = new Date(Date.now() + 7 * 864e5);
    this._events = await this._fetchEvents(start, end);
    this._render();
  }

  async _fetchEvents(start, end) {
    const off = this._profile?.calendarsOff || [];   // calendars this display leaves out (Settings \u2192 Calendar)
    const cals = (this._config.calendars || this._model?.calendars.map(c => c.id) || []).filter(id => !off.includes(id)).slice(0, 12);
    if (!cals.length || !this._hass.callApi) return [];
    const q = `start=${encodeURIComponent(start.toISOString())}&end=${encodeURIComponent(end.toISOString())}`;
    const name = id => this._hass.states[id]?.attributes?.friendly_name || id;
    const lists = await Promise.all(cals.map(id => this._hass.callApi('GET', `calendars/${id}?${q}`).then(evs => evs.map(e => ({
      ...eventTimes(e), key: `${id}|${e.uid || e.summary}|${JSON.stringify(e.start)}`, title: e.summary || 'Busy', where: e.location || '', description: e.description || '',
      calendar: name(id), calendarId: id, color: colorFor(id),
    }))).catch(() => [])));
    return lists.flat().filter(e => e.start).sort((a, b) => a.start - b.start);
  }

  /** Events for the 6-week grid of the month the Calendar page shows. */
  async _loadMonth() {
    const month = this._cal.month, grid = monthGrid(month);
    const end = new Date(grid[41].getFullYear(), grid[41].getMonth(), grid[41].getDate() + 1);
    this._cal = {...this._cal, loading: true};
    const events = await this._fetchEvents(grid[0], end);
    if (this._cal.month !== month) return;   // the month changed while loading
    this._cal = {...this._cal, events, loading: false};
    this._render();
  }

  /** Keeps one live subscription per to-do list (items arrive and change without polling). */
  _syncTodoSubs() {
    const want = new Set(this._model.todos);
    for (const [id, unsub] of this._todoSubs) if (!want.has(id)) { unsub.then(u => u?.()); this._todoSubs.delete(id); delete this._todo[id]; }
    for (const id of want) {
      if (this._todoSubs.has(id)) continue;
      this._todoSubs.set(id, this._hass.connection.subscribeMessage(ev => { this._todo = {...this._todo, [id]: ev.items || []}; this._render(); },
        {type: 'todo/item/subscribe', entity_id: id}).catch(() => { this._todo = {...this._todo, [id]: []}; return null; }));
    }
  }

  /** Back to this display's default page once nobody has touched the display for this profile's idle time (or right away when the screensaver ends). */
  _idleCheck(now = false) {
    const secs = this._profile?.idleHome;
    if (!secs || this._drag || this._lesson || (!now && Date.now() - this._lastTouch < secs * 1000)) return;
    // Settings stays put so a half-made change isn't lost; any other page, an open panel or arranging ends.
    const base = startPage(this._profile), away = this._view !== base && this._view !== 'settings';
    // Calendar starts again from today: someone may have browsed to another month, or the month has changed since.
    const {month, day} = this._cal, today = new Date();
    const calOff = base === 'calendar' && this._view !== 'settings' && (!!day || month.getMonth() !== today.getMonth() || month.getFullYear() !== today.getFullYear());
    if (!away && !calOff && !this._arrange && !(this._sheet && this._view === base)) return;
    if (calOff) this._cal = {...this._cal, month: new Date(today.getFullYear(), today.getMonth(), 1), day: null, events: []};
    if (away || calOff) { this._scrolls = {}; return this._go(base); }   // from the top, as at startup
    if (this._view === base) this._sheet = null;
    this._arrange = null; this._html = null;
    this._render();
  }

  // \u2500\u2500 Clock Mode (core/clock.js, ui/clock.js) \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500
  // It lies over the dashboard and leaves it as it was: the idle return still takes the page underneath back to the
  // default page, so closing Clock Mode lands wherever the display would have been without it.

  /** Opens Clock Mode. `tapped`: someone asked for it, so its buttons (and the way out) show at once. */
  _openClock({tapped = false} = {}) {
    if (this._clock || !this._model) return;
    if (!tapped && history.state?.dialog && history.state.open !== false) history.back();   // a Home Assistant dialog left open would sit on top: Back closes it
    this._clock = {tapped, openedAt: Date.now(), scheduled: !!windowStart(this._profile.clock)};
    this.shadowRoot.getElementById('clock-root').innerHTML = '<div class="clockm" role="dialog" aria-label="Clock Mode"><div class="ck-stage"><div class="ck-block"></div></div><div class="ck-ctl"></div></div>';
    this._lightClock();   // before the native screensaver is stopped: while it shows, it reports its own brightness
    this._syncNative(true);
    this._render();
    if (tapped) this._revealClock();
    this._clockTick();
  }

  /** Closes Clock Mode. By hand (the default), the schedule then leaves the display alone until it's been idle a while. */
  _closeClock(byHand = true) {
    if (!this._clock) return;
    if (byHand) { this._clockClosedAt = this._heldAt = Date.now(); this._lastTouch = Date.now(); }   // _heldAt: a double tap on Exit doesn't reach the dashboard
    this._endClock();
    this._syncNative();
    this._render();
  }

  /** Takes the clock off the screen and stops everything it had running. */
  _endClock() {
    clearTimeout(this._clockTimer);
    clearTimeout(this._revealTimer);
    if (this._clock) this._light.set(null);
    this._clock = null;
    this.shadowRoot.getElementById('clock-root').innerHTML = '';
    this.shadowRoot.querySelector('.pg').removeAttribute('data-clock');
  }

  /** On each minute: the time, and (with burn-in reduction on) the next position. The only timer Clock Mode keeps. */
  _clockTick() {
    clearTimeout(this._clockTimer);
    if (!this._clock) return;
    this._clockTimer = setTimeout(() => { this._render(); this._clockTick(); }, 60000 - Date.now() % 60000 + 30);
  }

  /** Is it a time for little light: the night, or Clock Mode's scheduled hours? */
  _darkHours(now = new Date()) { return phaseOf(now.getHours()) === 'night' || !!windowStart(this._profile.clock, now); }

  /** The backlight for Clock Mode (Kiosk Satellite only): lowest, and brighter while the buttons show. */
  _lightClock() {
    if (this._clock && this._profile.clock.dim) this._light.set(!this._clock.revealAt ? 'low' : this._darkHours() ? 'night' : 'full');
  }

  _revealClock() {
    const c = this._clock;
    if (!c) return;
    if (!c.revealAt) c.revealAt = Date.now();
    c.tapped = true;
    this.shadowRoot.querySelector('.clockm').classList.add('reveal');
    clearTimeout(this._revealTimer);
    this._revealTimer = setTimeout(() => { c.revealAt = 0; this.shadowRoot.querySelector('.clockm')?.classList.remove('reveal'); this._lightClock(); }, CLOCK_CONTROLS_MS);
    this._lightClock();
    this._syncBack();
  }

  /** Opens Clock Mode when its schedule or screensaver time says so, and closes it when the schedule ends. */
  _clockCheck() {
    if (!this._profile || !this._model) return;
    const clock = this._profile.clock, now = new Date();
    this._syncNative();
    if (this._clock) {
      if (windowStart(clock, now)) this._clock.scheduled = true;
      else if (this._clock.scheduled) { this._clock.scheduled = false; if (!clock.idle) this._closeClock(false); }   // as the screensaver, it stays
      return;
    }
    if (document.hidden || this._drag || this._g || this._setup || this._lesson || this._sheet?.type === 'hapage') return;   // a Home Assistant page in a panel doesn't report its taps
    if (clockDue(clock, {now, quietMs: now - Math.max(this._lastTouch, this._wokeAt), closedAt: this._clockClosedAt || 0})) this._openClock();
  }

  /**
   * One screensaver at a time on Kiosk Satellite: its own waits while Clock Mode is showing or in charge (holdsNative),
   * and runs as usual otherwise. If its own is already up it's left alone, unless Clock Mode is opening (`take`).
   */
  _syncNative(take = false) {
    const want = !!this._profile && holdsNative(this._profile.clock, {open: !!this._clock});
    if (want && this._nativeSaver && !take) return;
    // Renewed now and then: a voice assistant's page code pauses and releases it too, which would end this hold.
    if (want !== !!this._heldNativeAt || (want && Date.now() - this._heldNativeAt > HOLD_AGAIN_MS) || (want && take)) this._holdNative(want);
  }
  _holdNative(hold) {
    if (!hold && !this._heldNativeAt) return;
    this._heldNativeAt = hold ? Date.now() : 0;
    try { window.kioskSatellite?.pauseScreensaver?.(hold)?.catch?.(() => {}); } catch { /* an older Kiosk Satellite: its own screensaver shows on top */ }
  }

  _renderClock(ctx) {
    const root = this.shadowRoot.querySelector('.clockm'), block = root.querySelector('.ck-block'), {width, height} = this._layoutInfo;
    this.shadowRoot.querySelector('.pg').toggleAttribute('data-clock', true);
    root.style.setProperty('--cw', `${width / 100}px`);
    root.style.setProperty('--ch', `${height / 100}px`);
    root.classList.toggle('dim', this._darkHours(ctx.now) && !(ctx.p.clock.dim && window.kioskSatellite?.setBrightness));   // with the backlight down, full-strength text stays readable
    const face = clockFace(ctx), controls = clockControls(ctx), c = this._clock;
    const step = ctx.p.clock.shift ? Math.floor((Date.now() - c.openedAt) / 60000 + .5) : 0;
    const at = [step, width, height, face.length].join();
    if (face !== c.face) { morph(block, face); c.face = face; }
    if (controls !== c.controls) { morph(root.querySelector('.ck-ctl'), controls); c.controls = controls; }
    if (at === c.at) return;   // moved already for this minute, size and content
    c.at = at;
    const area = block.parentElement, [x, y] = shiftAt(step, shiftRange({width: area.clientWidth, height: area.clientHeight}, {width: block.offsetWidth, height: block.offsetHeight}));
    block.style.transform = `translate(${x}px,${y}px)`;
  }

  /**
   * Earlier builds hid devices on every display ("Hide from PG Dash"). Hiding is now per display and per
   * section, so each of those moves to this display's section where the device lives; then the old list is cleared.
   */
  async _migrateHidden(m) {
    this._migrating = true;
    const old = this._store.household().hidden;
    let p = this._profile;
    for (const id of old) {
      const e = m.entities[id];
      const sec = !e ? null : (e.kind === 'light' || e.kind === 'fan') && e.room ? `room:${e.room}` : e.kind === 'media' ? 'players'
        : e.kind === 'lock' || e.kind === 'cover' ? 'locks' : e.kind === 'camera' ? 'cameras' : e.kind === 'opening' ? (e.where === 'inside' ? 'doors-in' : 'doors-out') : null;
      if (sec) p = {...p, ...hidePatch(p, sec, id, true)};
    }
    await this._save({hidden: p.hidden});
    for (const id of old) await this._store.setHidden(id, false);
    this._migrating = false;
    this._refresh();
  }

  /**
   * Loads the open history panel's sensor and span from Home Assistant's recorder. A result (or a failure) is kept
   * for a minute, so switching back and forth is instant; Try again asks at once.
   */
  async _loadHistory(force = false) {
    const s = this._sheet;
    if (s?.type !== 'history' || !s.id) return;
    const key = `${s.id}|${s.range}`, have = this._hist.get(key), now = Date.now();
    if (!force && have && now - have.at < 60e3) return;   // loading, or loaded (or failed) within the last minute
    const hours = rangeHours(s.range), start = now - hours * 36e5;
    this._hist.set(key, {status: 'loading', at: now});
    let entry;
    try {
      const res = await this._hass.connection.sendMessagePromise(historyMessage(s.id, hours, now));
      // The first state can predate the span (it's the state at its start): pin it to the start.
      const from = this._model.sensors[s.id]?.from, to = this._units().temp;   // Home Assistant's history is in the sensor's own unit
      const pts = parseHistory(res, s.id).map(p => [Math.max(start, p[0]), from ? convertTemp(p[1], from, to) : p[1]]);
      entry = {status: 'ok', at: Date.now(), start, end: now, points: downsample(pts, 240)};
    } catch (err) {
      entry = {status: 'error', at: Date.now()};
    }
    this._hist.set(key, entry);
    if (this._hist.size > 12) this._hist.delete(this._hist.keys().next().value);
    if (this._sheet?.type === 'history') this._render();
  }

  /**
   * Loads the open state history popup (a lock, garage door, door, window or safety sensor): its states for the span, and
   * the logbook for who made each change. Kept for a minute like sensor history; without the logbook it still shows.
   */
  async _loadStateHistory(force = false) {
    const s = this._sheet;
    if (s?.type !== 'state-history' || !s.id) return;
    const key = `st|${s.id}|${s.range}`, have = this._hist.get(key), now = Date.now();
    if (!force && have && now - have.at < 60e3) return;
    const hours = rangeHours(s.range), start = now - hours * 36e5, ask = msg => this._hass.connection.sendMessagePromise(msg);
    this._hist.set(key, {status: 'loading', at: now});
    let entry;
    try {
      const lock = this._model.entities[s.id]?.kind === 'lock';
      const [res, log] = await Promise.all([ask(stateHistoryMessage(s.id, hours, now, lock)), ask(logbookMessage(s.id, hours, now)).catch(() => null)]);
      // Home Assistant users \u2192 their person's name, for "by Sam".
      const people = Object.fromEntries(Object.values(this._hass.states).filter(x => x.entity_id.startsWith('person.') && x.attributes?.user_id).map(x => [x.attributes.user_id, x.attributes.friendly_name || x.entity_id]));
      entry = {status: 'ok', at: Date.now(), start, end: now, rows: whoDid(parseStateRows(res, s.id, start), log, people)};
    } catch (err) {
      entry = {status: 'error', at: Date.now()};
    }
    this._hist.set(key, entry);
    if (this._hist.size > 12) this._hist.delete(this._hist.keys().next().value);
    if (this._sheet?.type === 'state-history') this._render();
  }

  async _startTimer(sec) {
    const s = this._sheet, target = timerTarget(this._profile.timer, this._hass.states, !!(this._ksTimers?.canStart && window.kioskSatellite?.startTimer));
    if (!(sec > 0) || s?.type !== 'timer') return;
    const ks = target?.src === 'ks', name = this.shadowRoot.querySelector('[data-timer-name]')?.value.trim() || '';
    const helper = s.helper || target?.id;
    this._haptic();
    this._sheet = null; this._render();
    const words = `${leftText(sec)}${name ? ` \u00b7 ${name}` : ''}`;
    if (ks) {
      const ok = await window.kioskSatellite.startTimer({hours: Math.floor(sec / 3600), minutes: Math.floor(sec / 60) % 60, seconds: sec % 60, name});
      return ok ? this._toast(`Timer started \u00b7 ${words}`, 'clock') : this._toast("The timer didn't start \u00b7 Home Assistant didn't answer", 'alert');
    }
    if (!helper) return this._toast('No timer helper to start', 'alert');
    this._call(helperStart(helper, sec));
    return this._toast(`Timer started \u00b7 ${words}`, 'clock');
  }

  /** Pause, resume, one more minute, cancel or dismiss a timer, on the kiosk or its Home Assistant helper. */
  _timerCtl(id, src, action) {
    const t = timerList(this._hass.states, this._ksTimers).find(x => x.id === id && x.src === src);
    if (!t) return;
    this._haptic();
    if (src === 'ks') {
      const ks = window.kioskSatellite;
      if (action === 'add') { const left = Math.max(0, Math.ceil(((t.endsAt || 0) - Date.now()) / 1000)) || t.left || 0, sec = left + 60; return ks?.controlTimer?.(id, 'set', {hours: Math.floor(sec / 3600), minutes: Math.floor(sec / 60) % 60, seconds: sec % 60}); }
      return ks?.controlTimer?.(id, action);
    }
    const calls = helperCalls(id, action, t);
    if (calls) this._call(calls);
  }

  _haName(id) {
    if (id.startsWith('area.')) return (this._registries.areas || []).find(a => a.area_id === id.slice(5))?.name || id.slice(5);
    return this._hass.states[id]?.attributes?.friendly_name || id;
  }

  /** The shared press-and-hold menu for an item, as held in `section`. A light or fan held in a room opens its own panel. */
  _openMenu(id, section) {
    if (id.startsWith('issue:')) { this._sheet = {type: 'issue', key: id.slice(6)}; return this._render(); }   // an issue on the Alerts page
    if (id.startsWith('card.')) { this._sheet = {type: 'homecard', id: id.slice(5)}; return this._render(); }   // one of Home's own cards
    if (id.startsWith('player.')) { this._sheet = {type: 'player-info', id: id.slice(7)}; return this._render(); }   // a speaker or TV in Settings
    if (id.startsWith('tile.')) { this._sheet = {type: 'source', which: id.slice(5)}; return this._render(); }   // Outside or Inside on Home
    if (id.startsWith('page.')) { this._sheet = {type: 'page', page: id.slice(5)}; return this._render(); }   // an open part of a page
    const e = this._model.entities[id];
    if (e?.kind === 'cover' && e.available && section?.startsWith('room:')) { this._sheet = {type: 'cover', id, section, back: this._sheet?.type === 'room' ? this._sheet : null}; return this._render(); }
    const back = this._sheet && (this._sheet.type === 'room' || this._sheet.type === 'history') ? this._sheet : null;   // held inside a room or history panel: return there
    const panel = e && e.available && section && section.startsWith('room:') && (e.kind === 'light' || e.kind === 'fan');
    this._sheet = panel
      ? {type: e.kind, id, section, back}
      : {type: 'item', id, section: section || null, back, haName: this._haName(id)};
    this._render();
  }

  /**
   * Offline devices and low batteries (health.js). The scan walks every entity, so it isn't repeated on each render:
   * at most every 5 s while states change, at least every 30 s (a grace period running out), and at once when the
   * registries reload. Ignoring and restoring only filter this list, so they show at once.
   */
  _health(now) {
    const c = this._healthCache, age = c ? now - c.at : Infinity;
    const stale = !c || c.reg !== this._registries || age >= HEALTH_MS || (c.states !== this._hass.states && age >= HEALTH_MIN_MS);
    if (!stale) return c.list;
    this._tempSeen ||= new Map();
    const list = findHealth({states: this._hass.states, ...this._registries},
      {exclude: this._config.exclude, vehicleKinds: this._profile.vehicleKinds, now, repairs: [...(this._repairs || []), ...(this._selfIssues || [])], seen: this._tempSeen, temp: this._units().chosen, admin: !!this._hass.user?.is_admin});
    this._healthCache = {states: this._hass.states, reg: this._registries, at: now, list};
    return list;
  }

  /** What the bell and the Alerts page show: active smoke/CO/leak alarms, then device issues this display doesn't ignore. */
  _alerts(issues, now) {
    const all = this._health(now), {active} = splitIgnored(all, this._profile.ignored);
    const safety = issues.filter(i => i.key.startsWith('safety:'));
    return {all, active, safety, count: safety.length + active.length};
  }

  /**
   * Home Assistant's repairs (Settings \u2192 Repairs), with their titles in the user's language. Admins only: the API
   * refuses anyone else, and only admins can open the Repairs page. Read at start, every 10 minutes and when Alerts opens.
   */
  async _loadRepairs() {
    const conn = this._hass?.connection;
    if (!conn || !this._hass.user?.is_admin || this._repairsBusy) return;
    this._repairsBusy = true;
    try {
      const res = await conn.sendMessagePromise({type: 'repairs/list_issues'});
      const live = (res?.issues || []).filter(i => !i.ignored && !i.dismissed_version);
      const domains = [...new Set(live.map(i => i.domain))];
      const tr = domains.length ? (await conn.sendMessagePromise({type: 'frontend/get_translations', language: this._hass.language || 'en', category: 'issues', integration: domains}).catch(() => null))?.resources || {} : {};
      const fill = (t, ph) => String(t).replace(/\{(\w+)\}/g, (m, k) => (ph && ph[k] != null ? ph[k] : m));
      this._repairs = live.map(i => {
        const t = i.translation_key && tr[`component.${i.domain}.issues.${i.translation_key}.title`];
        return {domain: i.domain, issue_id: i.issue_id, severity: i.severity, created: i.created, title: t ? fill(t, i.translation_placeholders) : null};
      });
      this._healthCache = null;
      this._render();
    } catch { /* keep the last list */ } finally { this._repairsBusy = false; }
  }

  /**
   * Opens one of Home Assistant's own pages (Repairs, Backups) in a pop-up over PG Dash. Navigating the whole window
   * there would strand a kiosk: HA's back arrow goes to HA's settings, not back to the dashboard.
   */
  _haPage(path) {
    if (!path) return;
    this._sheet = {type: 'hapage', path};
    this._render();
  }

  /**
   * Opens a page. On a phone each page keeps its own scroll position while the app is open (back to Home lands
   * where you left it), and tapping the page you're on scrolls it to the top.
   */
  _go(view) {
    const viewEl = this.shadowRoot.getElementById('view');
    const same = view === this._view && !this._sheet;
    this._scrolls ||= {};
    this._scrolls[this._view] = this._view === 'settings' ? 0 : viewEl.scrollTop;   // Settings starts at the top of its overview
    this._findQ = '';
    this._view = view; this._section = null; this._arrange = null; this._html = null; this._sheet = null;
    if (view === 'calendar') this._loadMonth();
    if (view === 'alerts') this._loadRepairs();
    if (view === 'media') this._selPlayer = null;
    this._render();
    const phone = this._layoutInfo?.name === 'phone';
    if (same) viewEl.scrollTo?.({top: 0, behavior: this._motion().mode === 'on' ? 'smooth' : 'auto'});
    else viewEl.scrollTop = phone ? this._scrolls[view] || 0 : 0;
  }

  /**
   * Opens one of Settings' sections, or the overview again with null (where it was scrolled to). On a wide screen both stay in
   * view, so only the section changes. Keyboard and screen reader focus follows.
   */
  _openSection(id) {
    if (this._view !== 'settings') this._go('settings');
    const view = this.shadowRoot.getElementById('view'), was = this._section, tops = () => [view, view.firstElementChild];
    const split = settingsSplit(this._layoutInfo);
    if (id && !was) this._setTops = tops().map(x => x.scrollTop);
    this._section = SETTINGS_PAGES[id] ? id : null;
    this._sheet = null;
    this._render();
    if (split) return;
    tops().forEach((x, i) => { x.scrollTop = this._section ? 0 : this._setTops?.[i] || 0; });
    view.querySelector(this._section ? '.set-h h1' : `[data-act=set-open][data-v="${was}"]`)?.focus({preventScroll: true});
  }

  /**
   * The phone's back button (Android, the Companion app's back gesture, a browser's Back). PG Dash keeps one history
   * entry of its own for each level that's open (a page other than the default one, arranging, each panel, each Browse folder),
   * numbered 1, 2, \u2026 above the dashboard's own entry (backDepth, backLevel). Back consumes one and PG Dash steps back
   * one level; nothing is added in return. Entries are only added while something opens, i.e. during a tap: Chrome
   * (and the Android WebView) marks an entry as skippable when the page adds the next one without a tap, and back
   * then jumps past it, which is what the single re-added entry of 1.0 ran into. Closing something with a tap (\u2715,
   * Home in the bar) takes the extra entries away again, so no stray back steps are left. At Home with nothing open
   * there are none, and back belongs to Home Assistant or the browser. Entries are only added on the phone layout:
   * a wall display has no back button, and its kiosk app may not expect history entries.
   */
  _syncBack() {
    if (this._unguarding || this._stepping || this._keepGuard) return;
    if (this._have === undefined) {   // first render: adopt the entries a reload left behind, so they're taken away below
      const lv = backLevel(history.state);
      this._have = lv || 0;
    }
    const want = this._layoutInfo?.name === 'phone' ? backDepth({view: this._view, sheet: this._sheet, arrange: this._arrange, base: startPage(this._profile), clock: !!this._clock?.tapped, section: this._section}) + (this._setup?.edit ? (this._setup.quick ? setupSteps(this._setup).indexOf(this._setup.step) : 0) + 1 : this._lesson?.again ? 1 : 0) : 0;
    if (want > this._have) {
      // Drop Home Assistant's dialog bookkeeping from the copy: the new entry mustn't look like one of its dialogs, nor
      // like the entry under one (opensDialog, which makes Home Assistant close its top dialog on arrival).
      const {dialog, open, oldState, opensDialog, dialogData, pgDashBack, ...rest} = history.state && typeof history.state === 'object' ? history.state : {};
      try {
        for (let i = this._have + 1; i <= want; i++) { history.pushState({...rest, pgDashBack: i}, ''); this._have = i; }
      } catch { /* history not available */ }
    } else if (want < this._have && !(history.state && typeof history.state === 'object' && 'dialog' in history.state && history.state.open !== false)) {
      // Closed from PG Dash itself (a tap): take the extra entries away again. Not while one of Home Assistant's dialogs
      // (more-info) has its entry on top: going back now would close it. Once it closes, its entry is gone and this runs.
      this._unguarding = true;
      this._unguardTo = want;
      history.go(want - this._have);
    }
  }

  _onPopState(ev) {
    if (this._unguarding) {   // our own history.go() from _syncBack
      this._unguarding = false;
      this._have = this._unguardTo;
      return this._syncBack();
    }
    const st = ev.state;
    // Home Assistant's own dialogs (more-info) keep their state in history too. A back that closes one lands on the
    // entry it was opened over (Home Assistant marks it opensDialog and keeps PG Dash's level), which is no PG Dash
    // step: the level is unchanged. Arriving on a dialog's own entry (forward) isn't either. Older Home Assistant
    // releases rewrote the entry below as {dialog, open: false}, without the level.
    if (st && typeof st === 'object' && 'dialog' in st && (st.open !== false || backLevel(st) === null)) return st.open === false ? this._syncBack() : undefined;
    const lv = backLevel(st);
    if (lv >= this._have) { this._have = lv; return this._syncBack(); }   // forward, or nothing of ours was left
    const steps = this._have - lv;
    this._have = lv;
    this._lastTouch = Date.now();
    // Normally one step. More only if the browser skipped one of our entries: keep the levels in step with history.
    this._stepping = true;
    try { for (let i = 0; i < steps; i++) this._back(); } finally { this._stepping = false; }
    this._syncBack();
  }

  /** One step back (see backStep). */
  _back() {
    if (this._setup?.quick && setupMove(this._setup, -1).step !== this._setup.step) return this._setSetup(setupMove(this._setup, -1));   // the review: back to the presets
    if (this._setup?.edit) { this._setup = null; return this._render(); }   // changing the device from Settings: leave without saving
    if (this._lesson?.again) return this._setLesson(null);
    const step = backStep({view: this._view, sheet: this._sheet, arrange: this._arrange, base: startPage(this._profile), clock: !!this._clock, section: this._section});
    if (step === 'close-clock') return this._closeClock();
    if (step === 'browse-up') return this._act({dataset: {act: 'bback'}});
    if (step === 'close-sheet') {
      if (this._sheet?.type === 'hapage') { this._healthCache = null; this._loadRepairs(); }
      this._sheet = this._sheet.back || null;
    } else if (step === 'end-arrange') { this._arrange = null; this._html = null; }
    else if (step === 'settings') return this._openSection(null);
    else if (step === 'base') return this._go(startPage(this._profile));
    this._render();
  }

  // Alerts is a page this display can turn off (Settings \u2192 Pages & Rooms), but it sits apart: directly above Settings.
  _tabs() { return enabledPages(this._profile); }

  // \u2500\u2500 rendering \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500

  _use24() { return shows24(this._profile, this._haUse24()); }
  _haUse24() {
    const tf = this._hass.locale?.time_format;
    if (tf === '24') return true;
    if (tf === '12') return false;
    try { return !new Intl.DateTimeFormat(this._hass.locale?.language, {hour: 'numeric'}).resolvedOptions().hour12; } catch { return false; }
  }

  /** This display's motion: its setting, the device's reduced-motion preference and the frame check's verdict. */
  _motion() {
    this._rmq ||= window.matchMedia?.('(prefers-reduced-motion: reduce)');
    return motionState(this._profile.motion, {animations: this._profile.animations, reduced: !!this._rmq?.matches, slow: !!this._slow});
  }

  /** The Synthwave theme's drawn background: there only while that theme is on, and moving only while it can be seen. */
  _syncScene() {
    const on = this._profile?.skin === 'synthwave';
    if (!on) { this._scene?.remove(); this._scene = null; return; }
    this._scene ||= createScene(this.shadowRoot.querySelector('.ambient'), () => this._profile.skin === 'synthwave' && this._motion().mode === 'on' && !this._clock && !this._sheet && !this._nativeSaver);
    this._scene.sync();
  }

  /**
   * Auto motion: once per page load, while Home or the default page is showing with nothing open, count frames with the wallpaper
   * drifting. Too few, and the drift stops for this session (everything else keeps its short transitions).
   */
  async _checkMotion(tries = 0) {
    if (this._slow !== undefined || !this.isConnected || tries > 20) return;
    if (!(MOVING_SKINS.includes(this._profile.skin) || this._profile.weatherFx) || this._profile.motion !== 'auto' || this._motion().mode !== 'on') return;
    const busy = this._clock || this._sheet || this._arrange || (this._view !== 'home' && this._view !== startPage(this._profile)) || document.hidden;
    if (busy) { setTimeout(() => this._checkMotion(tries + 1), 30000); return; }
    const skin = this._profile.skin, slow = await isSlow();
    if (skin !== this._profile.skin) return;   // another theme was chosen meanwhile: it gets its own check
    if (slow === null) { setTimeout(() => this._checkMotion(tries + 1), 30000); return; }
    this._slow = slow;
    if (slow) this._render();
  }

  _ctx() {
    const now = new Date(), m = this._model, p = this._profile, use24 = this._use24(), units = this._units();
    const issues = findIssues(m, {commonRooms: this._config.common_rooms, evening: isEvening(now.getHours()), now: +now});
    const w = m.weather.find(x => x.id === this._wxId);
    const wa = w && this._hass.states[w.id]?.attributes, shown = list => (wa ? list?.map(f => weatherIn(f, units, wa)) : list), forecast = {daily: shown(this._wx.daily), hourly: shown(this._wx.hourly)};
    const day = forecast.daily?.[0];
    const hours = (forecast.hourly || []).slice(0, 5).map(h => {
      const d = new Date(h.datetime), hr = d.getHours();
      return {label: use24 ? `${hr}:00` : `${hr % 12 || 12}${hr < 12 ? 'a' : 'p'}`, condition: h.condition, temperature: h.temperature};
    });
    return {
      m, p, now, use24, arrange: this._arrange, kiosk: !!window.kioskSatellite, kioskName: this._kioskName, events: this._calShown(this._events), states: this._hass.states,
      timers: timerList(this._hass.states, this._ksTimers, +now), ksTimers: this._ksTimers || null,
      selPlayer: this._selPlayer, cal: this._cal.events.length ? {...this._cal, events: this._calShown(this._cal.events)} : this._cal, todo: this._todo, forecast, units, autoUse24: this._haUse24(), find: this._finder(), findQ: this._findQ, usage: this._usage, camTick: this._camTick || Math.floor(Date.now() / 10000),
      weather: w ? {entity: w, hi: day?.temperature, lo: day?.templow, hours} : null,
      issues, alerts: this._alerts(issues, +now), devices: this._registries.devices || [],
      mic: micState({kiosk: !!window.kioskSatellite, kioskName: this._kioskName, kioskChecked: this._kioskChecked, devices: this._registries.devices, entities: this._registries.entities, states: this._hass.states, pending: this._micPending}),
      hassUrl: u => (this._hass.hassUrl ? this._hass.hassUrl(u) : u),
      layout: this._layoutInfo || this._resolve(this._screen()),
      motion: this._motion(),
    };
  }

  /** Should a collapsed Status card be open for now, because of something new? What this display has seen survives a reload. */
  _statusNews({issues, now}) {
    const KEY = 'pg-dash:status-seen', p = this._profile;
    if (p.statusOpen || !p.statusAuto) { if (this._attn) { this._attn = null; try { localStorage.removeItem(KEY); } catch { /* blocked */ } } return false; }
    if (!this._attn) { let seen = null; try { seen = JSON.parse(localStorage.getItem(KEY)); } catch { /* blocked or damaged */ } this._attn = createAttention(seen && typeof seen === 'object' && !Array.isArray(seen) ? seen : null); }
    const news = newAttention(this._attn, issues, +now).length > 0, keys = Object.keys(this._attn.seen).sort().join();
    if (keys !== this._attnSaved) { this._attnSaved = keys; try { localStorage.setItem(KEY, JSON.stringify(this._attn.seen)); } catch { /* blocked */ } }
    return news;
  }

  /** Events from the calendars this display shows (a calendar switched off disappears at once, before the refetch). */
  _calShown(events) {
    const off = this._profile?.calendarsOff || [];
    return off.length ? events.filter(e => !off.includes(e.calendarId)) : events;
  }

  _render() {
    if (!this._model || !this.shadowRoot) return;
    if (this._drag) { this._dirty = true; return; }
    if (this._view === 'settings' && this._section === 'find') this._loadUsage();
    const ctx = this._ctx(), pg = this.shadowRoot.querySelector('.pg'), p = this._profile;
    if (this._statusNews({...ctx, issues: hasService(p, 'security') ? ctx.issues : []})) ctx.p = {...p, statusOpen: true};
    pg.dataset.skin = p.skin;
    pg.dataset.theme = !MODE_SKINS.includes(p.skin) ? 'dark' : p.theme === 'auto' ? (this._hass.themes?.darkMode === false ? 'light' : 'dark') : p.theme;
    pg.dataset.accent = p.accent;
    pg.dataset.sliders = p.accentSliders ? 'accent' : 'bulb';
    pg.dataset.palette = p.flatColor;   // Flat only: 'kind' colors each page and kind of device (flat-styles.js)
    pg.dataset.tint = p.tint;            // the flat theme's background color ('auto' follows the time of day)
    pg.dataset.motion = ctx.motion.mode;
    pg.dataset.phase = phaseOf(ctx.now.getHours());
    // The device profile, for styles that need to target one combination of system, type and size.
    for (const [k, v] of [['os', p.os], ['device', p.deviceType], ['size', p.deviceSize]]) if (v) pg.dataset[k] = v; else delete pg.dataset[k];
    this._layout();
    if (!this._setup && !hasDevice(p) && !this._setupLater) { this._detectHw(); this._setup = startSetup(p, {rooms: ctx.m.rooms, phone: this._layoutInfo.name === 'phone'}); }
    // A new display practices holding before its first use. One set up before the lesson existed has already learned (profiles.js).
    if (!this._setup && !this._lesson && !p.learned && hasDevice(p)) this._lesson = startLesson();
    pg.toggleAttribute('data-locked', p.locked);
    pg.toggleAttribute('data-setup', !!(this._setup || this._lesson));   // the questions take the whole screen: no navigation
    this._syncScene();
    if (this._clock) { this._renderClock(ctx); return this._syncBack(); }   // nothing underneath is redrawn until it closes
    const phone = this._layoutInfo.name === 'phone';
    const tabs = this._tabs();
    if (this._view !== 'settings' && !tabs.some(([k]) => k === this._view)) this._view = startPage(p);
    const alerts = ctx.issues.filter(i => !i.key.startsWith('common')).length;
    const nav = (v, label, ic) => `<button class="navbtn" data-act="nav" data-v="${v}" ${this._view === v ? 'aria-current="page"' : ''}><span class="pill">${icon(ic)}</span>${label}${v === 'security' && alerts ? '<span class="dot"></span>' : ''}</button>`;
    // Last in the order, as it starts out, the bell sits directly above Settings. It has the usual color when all is well, red while anything needs attention.
    const n = ctx.alerts.count;
    const bell = `<button class="navbtn bell ${n ? 'alerting' : ''}" data-act="nav" data-v="alerts" ${this._view === 'alerts' ? 'aria-current="page"' : ''} aria-label="${n ? `Alerts: ${n} need${n === 1 ? 's' : ''} attention` : 'Alerts: all clear'}"><span class="pill">${icon('bell')}</span>Alerts</button>`;
    const item = t => (t[0] === 'alerts' ? bell : nav(...t)), bellLast = tabs[tabs.length - 1][0] === 'alerts';
    let rail = `<button class="logo" data-act="clock" aria-label="Open Clock Mode" title="Clock Mode"><b>PG</b></button>${(bellLast ? tabs.slice(0, -1) : tabs).map(item).join('')}<div class="spacer"></div>${bellLast ? bell : ''}${nav('settings', 'Settings', 'settings')}`;
    if (phone) {
      // A phone's bar holds five: Home and the first pages, then More for the rest (Alerts and Settings included).
      const all = [...tabs, ['settings', 'Settings', 'settings']];
      const {bar, more} = phoneNav(all);
      this._more = more;
      const inMore = more.some(([k]) => k === this._view);
      const flag = more.some(([k]) => (k === 'alerts' && n) || (k === 'security' && alerts));
      const moreBtn = more.length ? `<button class="navbtn more" data-act="nav-more" ${inMore ? 'aria-current="page"' : ''} aria-label="More pages${flag ? ', something needs attention' : ''}" aria-expanded="${this._sheet?.type === 'more'}"><span class="pill">${icon('apps')}</span>More${flag ? '<span class="dot"></span>' : ''}</button>` : '';
      rail = bar.map(item).join('') + moreBtn;
    } else this._more = [];
    const railEl = this.shadowRoot.querySelector('.rail');
    if (railEl._html !== rail) { morph(railEl, rail); railEl._html = rail; }
    const html = this._setup ? renderSetup(this._setup, {m: ctx.m, p, detected: this._hw}) : this._lesson ? renderLesson(this._lesson) : this._view === 'settings'
      ? renderSettings({...ctx, section: this._section, household: this._store.household(), synced: this._synced, version: PG_DASH_VERSION, browser: this._browser, detected: this._detected()})
      : this._arrange === `page:${this._view}` ? arrangePage(ctx, this._view) : VIEWS[this._view] ? VIEWS[this._view](ctx) : phone ? renderPhoneHome(ctx) : renderHome(ctx);
    if (html !== this._html) { morph(this.shadowRoot.getElementById('view'), html); this._html = html; }
    this._mountCameraStreams();
    this._renderSheet(ctx);
    pg.toggleAttribute('data-sheet', !!this._sheet);   // the wallpaper pauses under an open panel (its blurred backdrop is costly to redraw)
    pg.toggleAttribute('data-arranging', !!this._arrange);   // lifts toasts above the arranging bar
    const bar = arrangeBar(ctx), barEl = this.shadowRoot.getElementById('arrange-root');
    if (barEl._html !== bar) { morph(barEl, bar); barEl._html = bar; }
    this._syncBack();
  }

  // HA's picture card owns playback and releases its stream when the host is removed.
  _mountCameraStreams() {
    for (const host of this.shadowRoot.querySelectorAll('[data-camera-stream]')) {
      if (host.firstChild) { host.firstChild.hass = this._hass; continue; }
      if (host._loading || host._failed) continue;
      host._loading = true;
      const id = host.dataset.cameraStream;
      Promise.resolve().then(async () => {
        const helpers = window.loadCardHelpers ? await window.loadCardHelpers() : null;
        if (!helpers?.createCardElement) throw new Error('Home Assistant card helpers are not available');
        const card = await helpers.createCardElement({type: 'picture', camera_image: id, camera_view: 'live'});
        if (!host.isConnected) return;
        card.hass = this._hass;
        host.appendChild(card);
      }).catch(err => { host._failed = true; console.warn('PG Dash (Next): live camera unavailable', err); });
    }
  }

  _renderSheet(ctx) {
    const root = this.shadowRoot.getElementById('sheet-root'), s = this._sheet;
    if (!s) { if (root.firstChild) root.innerHTML = ''; this._sheetHtml = null; this._mapCard = null; return; }
    let html = '';
    if (s.type === 'light' || s.type === 'fan') {
      const e = ctx.m.entities[s.id];
      if (!e) { this._sheet = null; return this._renderSheet(ctx); }
      const inShortcuts = ctx.p.shortcuts.includes(s.id);
      const locked = ctx.p.locked, ids = ctx.p.showIds;
      html = s.type === 'fan' ? fanSheet(e, ctx.m, s.section, {inShortcuts, locked, ids}) : lightSheet(e, ctx.m, s.section, {tab: s.tab, inShortcuts, locked, ids});
    } else if (s.type === 'cover') {
      const e = ctx.m.entities[s.id];
      if (e?.kind !== 'cover') { this._sheet = s.back || null; return this._renderSheet(ctx); }
      html = coverSheet(e, ctx.m, s.section, {locked: ctx.p.locked, ids: ctx.p.showIds});
    } else if (s.type === 'found' || s.type === 'room-pick' || s.type === 'room-sensor' || s.type === 'contact') {
      html = s.type === 'found' ? foundSheet(ctx, s.id) : s.type === 'room-pick' ? pickRoomSheet({...ctx, admin: !!this._hass.user?.is_admin, move: s.ask ? this._moveInfo(s.id) : null}, s) : s.type === 'room-sensor' ? roomSensorSheet(ctx, s) : contactSheet(ctx, s.id);
      if (!html) { this._sheet = s.back || null; return this._renderSheet(ctx); }   // gone from Home Assistant while it was open
    } else if (s.type === 'room') html = roomSheet(ctx, s.room || ctx.p.room, s);
    else if (s.type === 'hidden') html = hiddenSheet(ctx, s.section);
    else if (s.type === 'confirm') html = confirmSheet(s);
    else if (s.type === 'reset') html = resetSheet(s);
    else if (s.type === 'export') html = exportSheet(s, {displays: this._store.all(), own: ctx.p.id, can: this._fileSupport()});
    else if (s.type === 'import') html = importSheet(s, {m: ctx.m, p: ctx.p, plan: s.file && this._importPlan(s), skins: SKIN_INFO, layouts: LAYOUT_NAMES});
    else if (s.type === 'mic') { if (ctx.mic.status === 'none') { this._sheet = null; return this._renderSheet(ctx); } html = micSheet(ctx.mic); }
    else if (s.type === 'alerts') html = alertsSheet(ctx.issues);
    else if (s.type === 'issue') {
      html = issueMenuSheet(ctx, s.key);
      if (!html) { this._sheet = null; return this._renderSheet(ctx); }   // it cleared while the menu was open
    }
    else if (s.type === 'ignored') html = ignoredSheet(ctx);
    else if (s.type === 'more') {
      if (!this._more?.length) { this._sheet = null; return this._renderSheet(ctx); }   // no longer a phone, or everything fits
      html = moreSheet(ctx, this._more, this._view);
    }
    else if (s.type === 'hapage') html = haPageSheet(s);
    else if (s.type === 'picker') html = s.target === 'clock' ? pickerSheet(ctx.m, clockActions(ctx.p.clock), s.group, s.q, clockPicker(ctx.m, ctx.p), ctx.p.showIds) : pickerSheet(ctx.m, ctx.p.shortcuts, s.group, s.q, null, ctx.p.showIds);
    else if (s.type === 'homecard') html = homeCardSheet(ctx, s.id);
    else if (s.type === 'source') html = sourceSheet(ctx, s.which);
    else if (s.type === 'page') html = pageMenuSheet(ctx, s.page);
    else if (s.type === 'group') {
      const e = ctx.m.entities[s.id];
      if (!e?.available) { this._sheet = null; return this._renderSheet(ctx); }
      html = groupSheet(ctx.m, e, groupable(ctx.m, e, playerOrder(ctx.m, ctx.p)), ctx.p.showIds);
    }
    else if (s.type === 'volume-from') {
      if (ctx.m.entities[s.id]?.kind !== 'media') { this._sheet = null; return this._renderSheet(ctx); }
      html = volumeFromSheet(ctx.m, ctx.m.entities[s.id], ctx.p.showIds);
    }
    else if (s.type === 'media-pick') {
      html = ctx.m.entities[s.id] ? mediaPickSheet(ctx.m.entities[s.id], s.kind) : '';
      if (!html) { this._sheet = null; return this._renderSheet(ctx); }   // switched off while the list was open
    }
    else if (s.type === 'player') {
      const e = ctx.m.entities[s.id];
      if (e?.kind !== 'media') { this._sheet = s.back || null; return this._renderSheet(ctx); }   // gone from Home Assistant while it was open
      html = playerSheet(e, ctx);
    }
    else if (s.type === 'players') html = playerPickerSheet(ctx, s);
    else if (s.type === 'add-players') html = addPlayersSheet(ctx, s);
    else if (s.type === 'player-info') {
      html = playerInfoSheet(ctx, s.id);
      if (!html) { this._sheet = null; return this._renderSheet(ctx); }
    }
    else if (s.type === 'home-room') html = homeRoomSheet(ctx);
    else if (s.type === 'cam-change') {
      if (!ctx.m.entities[s.id]) { this._sheet = null; return this._renderSheet(ctx); }
      html = cameraPickSheet(ctx, s.id);
    }
    else if (s.type === 'browse') {
      if (!ctx.m.entities[s.id]) { this._sheet = null; return this._renderSheet(ctx); }
      html = browseSheet(ctx, s);
    }
    else if (s.type === 'weather') html = weatherSheet(ctx, s.id);
    else if (s.type === 'person') {
      if (!ctx.m.people.some(x => x.id === s.id)) { this._sheet = null; return this._renderSheet(ctx); }
      html = personSheet(ctx, s.id, s.map);
    }
    else if (s.type === 'item') {
      if (!s.id.startsWith('area.') && !ctx.m.entities[s.id] && !ctx.m.sensors?.[s.id] && !ctx.m.readings?.[s.id]) { this._sheet = null; return this._renderSheet(ctx); }
      html = menuSheet(ctx, s);
    } else if (s.type === 'timer') html = timerSheet(ctx, s);
    else if (s.type === 'cal-day') html = calDaySheet(ctx, s);
    else if (s.type === 'cal-event') {
      html = calEventSheet(ctx, s);
      if (!html) { this._sheet = s.back || null; return this._renderSheet(ctx); }   // gone after a refresh
    }
    else if (s.type === 'state-history') {
      html = stateHistorySheet(ctx, s, this._hist.get(`st|${s.id}|${s.range}`));
      if (!html) { this._sheet = s.back || null; return this._renderSheet(ctx); }   // gone from Home Assistant while it was open
    } else if (s.type === 'history') {
      if (!ctx.m.rooms[s.room]) { this._sheet = s.back || null; return this._renderSheet(ctx); }
      // The chosen sensor was just hidden (or removed): move to the first one still shown.
      const shown = roomSensors(ctx.m, s.room, ctx.p);
      if (shown.length && !shown.some(x => x.id === s.id)) { this._sheet = {...s, id: shown[0].id}; this._loadHistory(); return this._renderSheet(ctx); }
      html = historySheet(ctx, s, this._hist.get(`${s.id}|${s.range}`));
    }
    if (!root.querySelector('.sheet')) root.innerHTML = '<div class="scrim" data-act="close-sheet"></div><div class="sheet" role="dialog"></div>';
    const sheet = root.querySelector('.sheet');
    sheet.className = `sheet s-${s.type} ${s.type === 'room' ? 'room-sheet' : s.type === 'browse' ? 'browse-sheet' : s.type === 'weather' ? 'wx-sheet' : s.type === 'person' ? 'person-sheet' : s.type === 'hapage' ? 'hapage-sheet' : s.type === 'mic' ? 'mic-sheet' : s.type === 'more' ? 'more-sheet' : s.type === 'history' ? 'hist-sheet' : ''}`;
    if (html !== this._sheetHtml) { morph(sheet, html); this._sheetHtml = html; }
    this._mountMap(sheet);
  }

  /**
   * The person panel's map: Home Assistant's own map card, loaded only when the panel opens and dropped when it
   * closes (the sheet's DOM goes, and Leaflet with it). Without HA's card helpers the panel says so instead.
   */
  async _mountMap(sheet) {
    const host = sheet.querySelector('.pmap[data-map]');
    if (!host) { this._mapCard = null; return; }
    if (host.firstChild || host._loading) return;
    host._loading = true;
    const id = host.dataset.map, dark = this.shadowRoot.querySelector('.pg').dataset.theme !== 'light';
    try {
      const helpers = window.loadCardHelpers ? await window.loadCardHelpers() : null;
      if (!helpers?.createCardElement) throw new Error('Home Assistant card helpers are not available');
      // The card keeps its own aspect ratio (it ignores the panel flag in recent HA), so give it the map area's.
      const box = host.getBoundingClientRect();
      const ratio = box.width > 0 && box.height > 0 ? `${Math.round(box.height / box.width * 100)}%` : '60%';
      const card = await helpers.createCardElement({type: 'map', entities: [{entity: id}], default_zoom: 15, hours_to_show: 0, theme_mode: dark ? 'dark' : 'light', aspect_ratio: ratio});
      if (!host.isConnected || this._sheet?.type !== 'person' || this._sheet.id !== id) return;
      card.hass = this._hass;
      host.appendChild(card);
      this._mapCard = card;
    } catch (err) {
      console.warn('PG Dash (Next): map unavailable', err);
      if (this._sheet?.type === 'person' && this._sheet.id === id) { this._sheet = {...this._sheet, map: 'failed'}; this._render(); }
    }
  }

  /** The screen area the dashboard gets: the card's width \u00d7 the viewport below its top edge. */
  _screen() {
    const r = this.getBoundingClientRect(), vv = window.visualViewport;
    // The visible height: on phones the keyboard (and some browsers' toolbars) cover part of the window. Ignored while pinch-zoomed.
    const vh = vv && Math.abs(vv.scale - 1) < 0.01 && vv.height > 0 ? Math.min(innerHeight, vv.height) : innerHeight;
    return {width: r.width || innerWidth, height: Math.max(0, vh - Math.max(0, r.top)) || vh, top: r.top};
  }

  /** What About reports as detected: the browser window, its pixel ratio and the system the browser names. */
  _detected() {
    const pc = this._hw.os === 'computer';
    return {...this._hw, screen: pc ? screenPixels(screen.width, screen.height, window.devicePixelRatio || 1) : null, width: innerWidth, height: innerHeight, ratio: Math.round((window.devicePixelRatio || 1) * 100) / 100};
  }

  /** Is someone typing in PG Dash (a rename, a search, a to-do)? The keyboard is open, so the height is temporary. */
  _typing() {
    const a = this.shadowRoot?.activeElement;
    return !!a && (a.tagName === 'TEXTAREA' || (a.tagName === 'INPUT' && !['range', 'checkbox', 'radio', 'button'].includes(a.type)));
  }

  _resolve(scr) {
    const p = this._profile;
    return resolveLayout({...scr, layout: p.layout, zoom: p.zoom, deviceType: p.deviceType, scale: uiScale(p, scr, screen)});
  }

  _layout() {
    const pg = this.shadowRoot?.querySelector('.pg');
    if (!pg || !this._profile) return;
    const scr = this._screen();
    let L = this._resolve(scr);
    // The keyboard shrinking a phone's screen mustn't flip it to a landscape layout mid-word: keep the layout until it closes.
    if (this._layoutInfo && L.name !== this._layoutInfo.name && this._typing()) L = {...L, name: this._layoutInfo.name, tiny: this._layoutInfo.tiny};
    pg.toggleAttribute('data-edge-top', scr.top < 1);   // no Home Assistant header above: keep clear of the status bar and notch
    pg.style.setProperty('--pg-h', `${Math.round(scr.height)}px`);
    pg.style.setProperty('--z', L.zoom);
    pg.dataset.layout = L.name;
    const dock = this._profile[dockKey(L.name)];
    pg.dataset.dock = dock;
    pg.toggleAttribute('data-bar', dock === 'top' || dock === 'bottom');   // the navigation lies flat; otherwise it's a column at one side
    pg.toggleAttribute('data-tiny', L.tiny);
    pg.dataset.density = densityFor(this._profile, L);
    const changed = !this._layoutInfo || ['name', 'width', 'height', 'zoom'].some(k => this._layoutInfo[k] !== L[k]);
    this._layoutInfo = L;
    if (changed) this._scene?.sync();
    if (changed && this._view === 'settings' && this._model && !this._inLayout) { this._inLayout = true; this._render(); this._inLayout = false; }
  }

  // \u2500\u2500 actions \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500

  async _call(calls) {
    await Promise.all(calls.map(c => this._hass.callService(c.domain, c.service, c.data)
      .catch(err => {
        this._toast(`Home Assistant said no: ${err?.message || err}`, 'alert', null, 5000);
        for (const id of [].concat(c.data?.entity_id || [])) this._opt.delete(id);   // show how it really is again, not how the tap would have left it
        this._schedule();
      })));
  }

  _optimistic(id, patch) {
    const e = this._model.entities[id];
    if (!e) return;
    this._opt.set(id, {patch, until: Date.now() + 5000, stamp: this._hass.states[id]?.last_updated});
    Object.assign(e, patch);
    this._render();
  }

  /** Shows a speaker group as it's about to be, until Home Assistant reports it. */
  _showGroup(ids, gone) {
    for (const id of gone) this._optimistic(id, {group: []});
    for (const id of ids) this._optimistic(id, {group: ids.length > 1 ? ids : []});
  }

  _toast(msg, ic = 'check', undo, ms) {
    const t = document.createElement('div');
    t.className = 'toast';
    t.innerHTML = `${icon(ic)}<span>${esc(msg)}</span>${undo ? '<button>Undo</button>' : ''}`;
    this.shadowRoot.getElementById('toasts').append(t);
    const kill = () => { t.classList.add('out'); setTimeout(() => t.remove(), 300); };
    if (undo) t.querySelector('button').onclick = () => { undo(); kill(); };
    setTimeout(kill, ms || (undo ? 4500 : 2600));
  }

  _haptic() { try { navigator.vibrate?.(8); } catch { /* not supported */ } }

  _moreInfo(id) {
    this._sheet = null;
    // Home Assistant's dialog adds its own history entry on top of ours: taking ours away now would close the dialog.
    this._keepGuard = true;
    this._render();
    this.dispatchEvent(new CustomEvent('hass-more-info', {detail: {entityId: id}, bubbles: true, composed: true}));
    this._keepGuard = false;
  }

  async _save(patch) {
    this._profile = {...this._profile, ...patch};
    if ('vehicleKinds' in patch) this._healthCache = null;
    if ('unitTemp' in patch) { this._hist.clear(); this._healthCache = null; }   // kept in the old unit
    if (MODEL_SETTINGS.some(k => k in patch)) this._refresh(); else this._render();
    const since = this._replaced, {profile, synced} = await this._store.save(this._profile);
    if (since !== this._replaced) return;   // reset or imported over while this was being saved: that's the newer one
    this._profile = profile;
    this._synced = synced;
    if (MODEL_SETTINGS.some(k => k in patch)) this._refresh(); else this._render();
  }

  _setAlias(id, name) {
    const haName = this._haName(id).trim();
    const aliases = {...this._profile.aliases};
    if (!name || name === haName) delete aliases[id]; else aliases[id] = name;
    this._sheet = this._sheet?.back || null;
    this._toast(aliases[id] ? `Renamed to \u201c${aliases[id]}\u201d on this display` : 'Using the Home Assistant name', 'check');
    return this._save({aliases});
  }

  /**
   * The Home microphone button: mutes or unmutes this display's voice assistant through its VS Mute switch. The
   * icon flips at once and HA's state confirms it; where PG Dash can't reach the switch, a panel says why.
   */
  _toggleMic() {
    const mic = this._ctx().mic;
    if (mic.status === 'none') return;
    if (mic.status === 'unavailable') { this._sheet = {type: 'mic'}; return this._render(); }
    const muted = mic.status === 'live';
    this._micPending = {muted, until: Date.now() + 5000, stamp: this._hass.states[mic.entity]?.last_updated};
    clearTimeout(this._micTimer);
    this._micTimer = setTimeout(() => { this._micPending = null; this._render(); }, 5100);   // HA's state, whatever it says
    this._call(muteMicCalls(mic.entity, muted));
    this._haptic();
    this._toast(muted ? 'Microphone muted \u00b7 the voice assistant stops listening' : 'Microphone on \u00b7 listening for the wake word', muted ? 'micoff' : 'mic');
    this._render();
  }

  /** Opens Kiosk Satellite's own alarm list (its documented ks:// link); elsewhere, the sensor's details. */
  _openAlarms(id) {
    if (window.kioskSatellite) { window.open('ks://alarms', '_blank'); return; }
    if (id) this._moreInfo(id);
  }

  _setColor(e, h, s) {
    if (!e) return;
    this._call(colorCalls(e, h, s));
    this._haptic();
    this._optimistic(e.id, {on: true, hs: [h, s], rgb: hsToRgb(h, s), kelvin: null, colorMode: 'hs'});
  }

  _toggle(e) {
    if (e.kind === 'cover' && !tapCalls(e).length) return this._openCover(e);   // nothing safe to do at a tap: its panel has the buttons
    const calls = tapCalls(e);
    if (!calls.length) return;
    if (e.kind === 'cover') { this._call(calls); this._haptic(); const s = calls[0].service; if (s !== 'stop_cover') this._optimistic(e.id, {state: s === 'open_cover' ? 'opening' : 'closing'}); return; }
    this._call(calls);
    if (['light', 'fan', 'switch', 'input_boolean'].includes(e.domain)) this._optimistic(e.id, {on: !e.on});
    this._haptic();
  }

  /** How far open, as dragged. It moves slowly, so it's shown on its way until Home Assistant says where it is. */
  _setCover(e, pct) {
    this._call(coverPositionCalls(e, pct));
    this._optimistic(e.id, {state: pct < (e.position ?? (e.state === 'closed' ? 0 : 100)) ? 'closing' : 'opening', position: pct});
  }

  _openCover(e) {
    this._haptic();
    this._sheet = {type: 'cover', id: e.id, section: e.room ? `room:${e.room}` : null, back: this._sheet?.type === 'room' ? this._sheet : null};
    this._render();
  }

  /** Changes a saved choice by hand, keyed in a map (`placed`, `roomSensors`, `contactKinds`); null goes back to automatic. `also`: other settings changed along with it. */
  _setChoice(k, key, v, note, also = {}) {
    const rest0 = Object.fromEntries(Object.keys(also).map(x => [x, this._profile[x]]));
    const before = this._profile[k], {[key]: _was, ...rest} = before;
    this._haptic();
    this._toast(note, 'check', () => this._save({[k]: before, ...rest0}));
    return this._save({...also, [k]: v == null ? rest : {...rest, [key]: v}});
  }

  /** What a move in Home Assistant would touch for this entity (see `moveInfo()`). */
  _moveInfo(id) { return moveInfo(id, this._registries.entities, this._registries.devices, this._hass.states); }

  /**
   * Moves an entity, or its whole device, to another area in Home Assistant itself (admins only, after asking). It then drops this display's
   * own room for it, so that doesn't hide the change. If Home Assistant refuses, nothing changes.
   */
  async _moveInHa(s, whole) {
    if (s?.type !== 'room-pick' || !s.ask || s.busy || !this._hass.user?.is_admin) return;
    const id = s.id, room = s.ask, info = this._moveInfo(id), send = msg => this._hass.connection.sendMessagePromise(msg);
    this._sheet = {...s, busy: true};
    this._render();
    try {
      if (whole && info.device) {
        await send({type: 'config/device_registry/update', device_id: info.device.id, area_id: room});
        if (info.own && info.own !== room) await send({type: 'config/entity_registry/update', entity_id: id, area_id: null});   // so it follows its device
      } else await send({type: 'config/entity_registry/update', entity_id: id, area_id: room});
    } catch (err) {
      if (this._sheet?.type === 'room-pick') this._sheet = {...this._sheet, busy: false};
      this._toast(`Home Assistant said no, so nothing moved: ${err?.message || err}`, 'alert', null, 5000);
      return this._render();
    }
    const hidden = this._profile.hidden[`room:${room}`]?.includes(id) ? hidePatch(this._profile, `room:${room}`, id, false) : {};
    const {[id]: _was, ...placed} = this._profile.placed;
    this._sheet = s.back?.type === 'item' ? null : s.back || null;
    this._haptic();
    this._toast(`${this._haName(id)} is in ${this._model.rooms[room]?.name || room} in Home Assistant`, 'check');
    await this._save({...hidden, placed});
    await this._reloadRegistries();
  }

  _setLesson(s) {
    const moved = s?.step !== this._lesson?.step;
    this._lesson = s;
    this._render();
    if (moved && s) { const page = this.shadowRoot.querySelector('.lesson'); if (page) { page.scrollTop = 0; page.querySelector('h1')?.focus({preventScroll: true}); } }
  }

  /** The Media page shows what's playing until a player is picked. Pausing or switching one off there keeps the one on screen, rather than jumping to another that's playing. */
  _keepPlayer() {
    if (this._view === 'media' && !this._selPlayer) this._selPlayer = pickPlayer(this._model, null, this._profile.room, this._profile)?.id || null;
  }

  /** The Home player picker: add or remove (mode 'add'), or swap one player for another (mode 'change'). */
  _pickPlayer(id) {
    const s = this._sheet, e = this._model.entities[id];
    if (!e || s?.type !== 'players') return;
    const now = homePlayers(this._ctx()).ids, undo = this._homePlayersUndo();
    if (s.mode === 'change') {
      // The new player takes the old one's place (if it was already on Home too, it just stays where it was).
      const next = now.includes(s.replace) ? now.map(x => (x === s.replace ? id : x)) : [...now, id];
      const old = this._model.entities[s.replace];
      this._sheet = null;
      if (id !== s.replace) this._toast(`${old ? `${old.name} \u2192 ` : ''}${e.name} on Home`, 'swap', undo);
      return this._save(homePlayersPatch(this._profile, next));
    }
    this._haptic();
    return this._save(homePlayersPatch(this._profile, now.includes(id) ? now.filter(x => x !== id) : [...now, id]));
  }
  /** Puts Home's players back as they are now: for the room they're in, whichever is the Home room by then. */
  _homePlayersUndo() {
    const {room, roomPlayers} = this._profile, before = roomPlayers[room || ''] || null;
    return () => this._save({roomPlayers: homePlayersPatch({room, roomPlayers: this._profile.roomPlayers}, before).roomPlayers});
  }

  /** Opens the media browser on a player, through its first library (more than one shows as tabs). */
  _openBrowse(id) {
    const e = this._model.entities[id], sources = browseSources(e);
    if (!sources.length) return this._toast(`${e?.name || 'This player'} can't browse media`, 'alert');
    const back = this._sheet?.type === 'room' ? this._sheet : null;
    this._sheet = {type: 'browse', id, via: sources[0].id, stack: [], node: null, thumbs: {}, back};
    return this._browseFetch();
  }

  /** Loads the browser's current folder (only while the browser is open; a newer request wins). */
  async _browseFetch() {
    const s = this._sheet, top = s.stack[s.stack.length - 1], req = this._breq = (this._breq || 0) + 1;
    this._sheet = {...s, loading: true, error: null, req};
    this._render();
    let node = null, error = null;
    try {
      node = await this._hass.connection.sendMessagePromise({type: 'media_player/browse_media', entity_id: s.via,
        ...(top ? {media_content_id: top.id, media_content_type: top.type} : {})});
    } catch (err) { error = `Couldn't open this: ${err?.message || err?.code || err}`; }
    if (this._sheet?.type !== 'browse' || this._sheet.req !== req) return;
    this._sheet = {...this._sheet, node, error, loading: false};
    this._render();
    // Thumbnails served by Home Assistant itself need a signed path (as its own media browser does).
    const kids = (node?.children || []).slice(0, BROWSE_LIMIT), have = this._sheet.thumbs || {};
    const paths = [...new Set(kids.map(c => c.thumbnail).filter(t => t && t.startsWith('/') && !have[t]))];
    if (!paths.length) return;
    const signed = await Promise.all(paths.map(t => (/[?&](token|authSig)=/.test(t) ? Promise.resolve([t, t])
      : this._hass.connection.sendMessagePromise({type: 'auth/sign_path', path: t, expires: 3600}).then(r => [t, r.path], () => null))));
    if (this._sheet?.type !== 'browse') return;
    this._sheet = {...this._sheet, thumbs: {...this._sheet.thumbs, ...Object.fromEntries(signed.filter(Boolean))}};
    this._render();
  }

  /** Shows a setup question (or closes setup, with null), from its top. */
  _setSetup(s) {
    const moved = s?.step !== this._setup?.step;
    this._setup = s = withDraft(s, this._profile, this._model);
    this._render();
    if (!moved) return;
    this._setupAt = Date.now();
    const view = this.shadowRoot.getElementById('view');
    view.scrollTop = 0;
    const page = view.querySelector('.setup');
    if (page) page.scrollTop = 0;
  }

  // \u2500\u2500 refresh, backup and reset (Settings) \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500

  /**
   * Keeps this display on the PG Dash Home Assistant has installed (selfupdate.js). At start it reads the dashboard resources,
   * so two copies set up show in Alerts; on every idle check it compares this build with PG Dash's update entity and, when an
   * older copy is running, refreshes the stored copies and reloads once at a quiet moment.
   */
  async _versionCheck(start = false) {
    const installed = installedVersion(this._hass?.states);
    if (start) {
      let last = null;
      try { last = JSON.parse(localStorage.getItem(HEAL_KEY) || 'null'); } catch { /* none */ }
      if (last?.to && compareVersions(PG_DASH_VERSION, last.to) >= 0 && !last.shown) {
        localStorage.setItem(HEAL_KEY, JSON.stringify({...last, shown: true}));
        setTimeout(() => this._toast(`Updated to ${PG_DASH_VERSION}`, 'check', null, 4000), 1500);
      }
      try { this._resources = pgDashResources(await this._hass.connection.sendMessagePromise({type: 'lovelace/resources'})); } catch { this._resources = []; }
      if (this._resources.length > 1) console.warn('PG Dash (Next): set up more than once, so an older copy can load instead:', this._resources.map(r => r.url));
    }
    if (!this._resources || this._healing) return;
    if (installed === this._checkedFor && !start) return;
    let last = null;
    try { last = JSON.parse(localStorage.getItem(HEAL_KEY) || 'null'); } catch { /* none */ }
    const plan = healPlan({running: PG_DASH_VERSION, installed, resources: this._resources, last});
    const key = plan.issues.map(i => i.issue_id).join();
    if (key !== (this._selfIssues || []).map(i => i.issue_id).join()) { this._selfIssues = plan.issues; this._healthCache = null; this._render(); }
    if (!plan.reload) { this._checkedFor = installed; return; }
    // A quiet moment: just loaded and untouched, Clock Mode, or a minute since the last tap with no panel open. Never with a
    // thermostat change still waiting to be sent.
    const now = Date.now(), untouched = !this._touchedAt || now - this._touchedAt > 60000;
    if (this._sendLater.size || !(this._clock || (untouched && !this._sheet))) return;
    this._healing = true;
    try { localStorage.setItem(HEAL_KEY, JSON.stringify({to: installed, at: now})); } catch { /* the gap check then can't hold: still reload once now */ }
    console.info(`PG Dash (Next): running ${PG_DASH_VERSION}, Home Assistant has ${installed}. Refreshing.`);
    let up = true;
    for (const url of healUrls(this._resources, SCRIPT_URL, location.origin)) {
      up = await freshenScript({url, origin: location.origin, fetch: (...a) => fetch(...a), caches: window.caches});
      if (!up) break;
    }
    this._healing = false;
    if (up) return location.reload();
    try { localStorage.removeItem(HEAL_KEY); } catch { /* none */ }   // Home Assistant didn't answer: try again later
  }

  async _refreshPage() {
    if (this._refreshing) return;
    this._refreshing = true;
    this._toast('Refreshing\u2026', 'refresh', null, 8000);
    const up = await freshenScript({url: SCRIPT_URL, origin: location.origin, fetch: (...a) => fetch(...a), caches: window.caches});
    this._refreshing = false;
    if (up) return location.reload();
    this._toast('Home Assistant isn\u2019t answering, so the page was left as it is. Try again in a moment.', 'alert', null, 6000);
  }

  /**
   * Puts a whole new profile on this display: a factory reset or an import. Everything the page remembers about the old one goes
   * too. \u2192 false, with nothing changed, when it couldn't be saved.
   */
  async _replaceProfile(profile) {
    const {ok, profile: saved, synced} = await this._store.replace(profile);
    if (!ok) return false;
    this._replaced = (this._replaced || 0) + 1;
    clearTimeout(this._zoomSave);
    Object.assign(this, {_profile: saved, _synced: synced, _sheet: null, _arrange: null, _selPlayer: null, _setupLater: false, _lesson: null, _scrolls: {}, _html: null});
    this._refresh();
    this._loadEvents();
    this._syncNative();
    if (this._slow === undefined) setTimeout(() => this._checkMotion(), 10000);
    return true;
  }

  async _factoryReset() {
    if (this._sheet?.busy) return;
    this._sheet = {...this._sheet, busy: true};
    this._render();
    this._setup = null;
    const view = this._view;
    this._view = 'home';   // what setup opens onto, and no trace of Settings behind it
    if (await this._replaceProfile(defaultProfile(this._profile.id))) { this._section = null; return this._toast('Dashboard reset \u00b7 set this device up again', 'check'); }
    this._view = view;
    this._sheet = null;
    this._render();
    this._toast('The reset couldn\u2019t be saved, so nothing changed', 'alert', null, 5000);
  }

  /** Can this browser save a file, or hand one to the share menu? Kiosk Satellite only downloads web addresses, not files a page makes. */
  _fileSupport() {
    let share = false;
    try { share = !!navigator.canShare?.({files: [new File(['{}'], 'a.json', {type: 'application/json'})]}); } catch { /* no */ }
    return {save: !window.kioskSatellite, share};
  }

  async _export(how) {
    const p = this._store.all()[this._sheet?.id] || this._profile, name = exportFileName(p);
    const text = exportSettings(p, {version: PG_DASH_VERSION}), type = 'application/json';
    if (how === 'share') {
      try { await navigator.share({files: [new File([text], name, {type})], title: name}); } catch (err) { if (err?.name !== 'AbortError') this._toast('Sharing isn\u2019t available here. Save the file instead.', 'alert'); }
      return;
    }
    if (how === 'copy') {
      const ok = await copyText(text);
      return this._toast(ok ? 'Settings copied \u00b7 paste them somewhere safe' : 'Couldn\u2019t copy here', ok ? 'check' : 'alert');
    }
    const url = URL.createObjectURL(new Blob([text], {type})), a = document.createElement('a');
    Object.assign(a, {href: url, download: name});
    a.style.display = 'none';
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60e3);   // the Companion app reads it after the tap
    this._toast(`Saving ${name}`, 'download', null, 4000);
  }

  /** Opens the device's file picker. No file type filter: some Android pickers gray out .json files otherwise. */
  _chooseFile() {
    this._filePick?.remove();
    const input = this._filePick = document.createElement('input');
    input.type = 'file';
    input.style.display = 'none';
    input.onchange = () => {
      const file = input.files?.[0];
      input.remove();
      if (!file) return;
      if (file.size > EXPORT_MAX_BYTES) return this._readImport('x'.repeat(EXPORT_MAX_BYTES + 1));
      const r = new FileReader();
      r.onload = () => this._readImport(String(r.result));
      r.onerror = () => this._importError('The file couldn\u2019t be read.');
      r.readAsText(file);
    };
    this.shadowRoot.append(input);
    input.click();
  }

  _importError(error) { if (this._sheet?.type === 'import') { this._sheet = {...this._sheet, file: null, error}; this._render(); } }

  _readImport(text) {
    const {file, error} = readSettings(text);
    if (error) return this._importError(error);
    if (this._sheet?.type === 'import') { this._sheet = {type: 'import', file, fit: false}; this._render(); }
  }

  /** What the chosen file would make of this display. Its name comes along unless this display was given one of its own. */
  _importPlan(s) {
    const p = this._profile, m = this._model, {areas, devices, entities} = this._registries;
    const ids = new Set(entities.map(e => e.entity_id)), rooms = new Set(areas.map(a => a.area_id)), devs = new Set(devices.map(d => d.id));
    const given = p.name !== 'New display' && p.name !== `${m.rooms[p.room]?.name} display`;
    return planImport(s.file, p, {entity: id => !!this._hass.states[id] || ids.has(id), area: id => rooms.has(id), device: id => devs.has(id)}, {fit: !!s.fit, keepName: given});
  }

  async _import() {
    const s = this._sheet;
    if (!s?.file || s.busy) return;
    let ok = false;
    try {
      const {profile} = this._importPlan(s);
      this._sheet = {...s, busy: true};
      this._render();
      ok = await this._replaceProfile(profile);
    } catch (err) { console.warn('PG Dash (Next): import failed', err); }
    if (ok) return this._toast('Settings imported', 'check');
    this._sheet = {...s, busy: false};
    this._render();
    this._toast('The import couldn\u2019t be saved. Your settings haven\u2019t changed.', 'alert', null, 5000);
  }

  /** Unlocking, opening the garage, arming or disarming: asks first, unless this display has that switched off. */
  _sensitive(e, what, label) {
    if (!e) return;
    const s = sensitiveAction(e, what, label);
    if (this._profile.confirmSecurity) this._sheet = {type: 'confirm', ...s};
    else this._runSensitive(s);
    this._render();
  }

  _runSensitive(s) { this._call(s.calls); this._toast(s.done, 'check'); }

  async _act(el) {
    const a = el.dataset.act, id = el.dataset.id, m = this._model, e = id && m.entities[id];
    if (this._profile.locked && isLockedAct(a, el.dataset.k)) return this._toast('Interface lock is on \u00b7 turn it off in Settings to change this', 'lock', null, 4000);
    switch (a) {
      case 'nav': return this._go(el.dataset.v);
      // The Dashboard Tutorial. Only its own state changes, until it's finished.
      case 'lesson-open': this._haptic(); return this._setLesson({...this._lesson, step: 'menu'});
      case 'lesson-pick': return this._setLesson({...this._lesson, picked: +el.dataset.v});
      case 'lesson-next': return this._setLesson(lessonNext(this._lesson));
      case 'lesson-dim': return this._setLesson(lessonSlide(this._lesson, 'lamp', 40));
      case 'lesson-brush': return this._setLesson({...this._lesson, brush: !this._lesson.brush});
      case 'lesson-color': this._haptic(); return this._setLesson(lessonColor(this._lesson, +el.dataset.v));
      case 'lesson-back': return this._setLesson(lessonBack(this._lesson) || this._lesson);
      case 'lesson-close': return this._setLesson(null);
      case 'lesson-skip':   // the same as finishing: the tutorial doesn't come back
      case 'lesson-done': {
        const first = !this._profile.learned;
        this._profile = {...this._profile, learned: true};   // before it closes, so it isn't shown again
        this._setLesson(null);
        return first ? this._save({learned: true}) : undefined;
      }
      case 'lesson-open-again': return this._setLesson(startLesson(true));
      case 'cover': {
        if (!e) return;
        const v = el.dataset.v;
        this._haptic();
        this._call(v === 'stop' ? coverStopCalls(e) : coverCalls(e, v === 'open'));
        return v === 'stop' ? undefined : this._optimistic(id, {state: v === 'open' ? 'opening' : 'closing'});
      }
      case 'cover-tilt': if (e) { this._haptic(); this._call(coverTiltCalls(e, el.dataset.v)); } return;
      // Find a Device, and what it and Settings can correct.
      case 'find-open': this._sheet = {type: 'found', id}; return this._render();
      case 'place-open': this._sheet = {type: 'room-pick', id, back: this._sheet}; return this._render();
      case 'place': {
        const room = el.dataset.room, hidden = this._profile.hidden[`room:${room}`]?.includes(id) ? hidePatch(this._profile, `room:${room}`, id, false) : null;
        if (this._sheet?.ha && this._hass.user?.is_admin) { this._sheet = {...this._sheet, ask: room}; return this._render(); }
        this._sheet = this._sheet?.back?.type === 'item' ? null : this._sheet?.back || null;   // from a press-and-hold menu, the move is the end of it
        if (hidden) await this._save(hidden);
        return this._setChoice('placed', id, room, `${this._haName(id)} is in ${m.rooms[room]?.name} on this display`);
      }
      case 'place-ha': if (this._sheet?.type === 'room-pick') { this._haptic(); this._sheet = {...this._sheet, ha: !this._sheet.ha}; } return this._render();
      case 'place-ha-cancel': if (this._sheet?.type === 'room-pick') this._sheet = {...this._sheet, ask: null}; return this._render();
      case 'place-ha-do': return this._moveInHa(this._sheet, el.dataset.v === 'device');
      case 'place-undo': return this._setChoice('placed', id, null, `${this._haName(id)} is back to automatic`);
      case 'reading-rooms': this._sheet = {type: 'room-pick', id, kind: el.dataset.k, back: this._sheet}; return this._render();
      case 'reading-open': this._sheet = {type: 'room-sensor', room: el.dataset.room, kind: el.dataset.k, back: this._sheet?.type === 'room-sensor' ? this._sheet.back : null}; return this._render();
      case 'reading-set': {
        const room = el.dataset.room, kind = el.dataset.k, name = m.rooms[room]?.name;
        if (this._sheet?.type === 'room-pick') this._sheet = this._sheet.back || null;
        const sec = `sensors:${room}`, hidden = this._profile.hidden[sec]?.includes(id);   // a hidden one that's chosen is shown again, so it counts
        return this._setChoice('roomSensors', `${room}|${kind}`, id || null, id ? `${name}\u2019s ${kind} comes from ${this._haName(id)}` : `${name}\u2019s ${kind} is automatic`, hidden ? hidePatch(this._profile, sec, id, false) : {});
      }
      case 'contact-open': this._sheet = {type: 'contact', id, back: ['found', 'item'].includes(this._sheet?.type) ? this._sheet.type === 'found' ? this._sheet : this._sheet.back : null}; return this._render();
      case 'contact-set': {
        const v = el.dataset.v || null, name = m.contacts.find(c => c.id === id)?.name || this._haName(id);
        return this._setChoice('contactKinds', id, v, v ? `${name}: ${CONTACT_WORDS[v][0].toLowerCase()}` : `${name} is automatic`);
      }
      case 'vehicle-set': {
        // Set by hand only when PG Dash would say otherwise by itself.
        const dev = (this._registries.entities || []).find(x => x.entity_id === id)?.device_id, v = el.dataset.v;
        if (!dev) return;
        const {[dev]: _was, ...rest} = this._profile.vehicleKinds, auto = vehicleDevices(this._hass.states, this._registries.entities, rest).has(dev) ? 'car' : 'house';
        return this._setChoice('vehicleKinds', dev, v === auto ? null : v, v === 'car' ? `${this._haName(id)} is part of a car: left out of the house` : `${this._haName(id)} is part of the house`);
      }
      case 'volume-from-open': this._sheet = {type: 'volume-from', id, back: this._sheet?.type === 'player' ? this._sheet : null}; return this._render();
      // A player's card on Home or in a room: its full controls. From a room's panel, closing it goes back to the room.
      case 'player-open': this._sheet = {type: 'player', id, back: this._sheet?.type === 'room' ? this._sheet : null}; return this._render();
      case 'volume-from': {
        const v = el.dataset.v, before = this._profile.volumeFrom, same = k => k === id || m.playerOf[k] === id;
        this._sheet = this._sheet?.back || null;
        if (!e) return this._render();
        this._haptic();
        this._toast(v ? `${e.name} shows the volume of ${m.entities[v]?.fullName || 'that player'}` : `${e.name} shows its own volume`, 'vol', () => this._save({volumeFrom: before}));
        return this._save({volumeFrom: {...Object.fromEntries(Object.entries(before).filter(([k]) => !same(k))), ...(v ? {[id]: v} : {})}});
      }
      case 'nav-more': this._sheet = this._sheet?.type === 'more' ? null : {type: 'more'}; return this._render();
      case 'confirm': {
        const s = this._sheet;
        this._sheet = null;
        if (s?.calls) this._runSensitive(s);
        return this._render();
      }
      case 'open-room': this._sheet = {type: 'room', room: el.dataset.room}; return this._render();
      case 'house-off': {
        const rooms = shownRooms(this._profile, m).flatMap(([, , rs]) => rs), all = rooms.map(r => roomOffCalls(m, r, roomDeviceIds({m, p: this._profile}, r))).filter(r => r.count);
        const ids = all.flatMap(r => r.calls).filter(c => c.domain === 'light').flatMap(c => [].concat(c.data.entity_id));
        if (!ids.length) return;
        this._call([{domain: 'light', service: 'turn_off', data: {entity_id: ids}}]);
        for (const id2 of ids) if (m.entities[id2]?.on) this._optimistic(id2, {on: false});
        const undo = all.flatMap(r => r.undo).filter(c => c.domain === 'light');
        return this._toast(`Turned off ${undo.length} light${undo.length === 1 ? '' : 's'}`, 'power', () => this._call(undo));
      }
      case 'bump': {
        if (!e) return;
        const patch = bumpSetpoint(e, el.dataset.w, +el.dataset.d);
        Object.assign(e, patch);
        const pending = this._sendLater.get(id);
        clearTimeout(pending?.timer);
        const merged = {...pending?.patch, ...patch};
        // Taps are gathered and sent once the finger rests, so the thermostat isn't flooded with changes.
        this._sendLater.set(id, {patch: merged, timer: setTimeout(() => {
          this._sendLater.delete(id);
          const cur = this._model.entities[id];
          if (cur) { this._call(setpointCalls({...cur, ...merged})); this._optimistic(id, merged); }
        }, 900)});
        this._haptic();
        return this._render();
      }
      case 'hvac': this._call(hvacModeCalls(e, el.dataset.v)); return this._optimistic(id, {mode: el.dataset.v});
      case 'fanmode': this._call(fanModeCalls(e, el.dataset.v)); return this._optimistic(id, {fanMode: el.dataset.v});
      case 'sel-player': this._selPlayer = id; return this._render();
      case 'mpower': this._keepPlayer(); this._call(powerCalls(e, el.dataset.v === 'on')); return this._optimistic(id, {state: el.dataset.v === 'on' ? 'on' : 'off'});
      case 'lock': this._call(lockCalls(e, true)); this._toast(`Locking ${e.fullName}\u2026`, 'lock'); return this._optimistic(id, {state: 'locking'});
      case 'ask-unlock':
        return this._sensitive(e, 'unlock');
      case 'garage-close': this._call(coverCalls(e, false)); this._toast(`Closing ${e.fullName}\u2026`, 'garage'); return this._optimistic(id, {state: 'closing'});
      case 'ask-garage-open':
        return this._sensitive(e, 'open');
      case 'ask-alarm': {
        const st = el.dataset.v, label = el.textContent.trim();
        if (!e || e.state === st) return;
        if (alarmNeedsCode(e, st)) return this._moreInfo(id);   // a code is typed in Home Assistant's own keypad
        return this._sensitive(e, st, label);
      }
      case 'cal-month': {
        const mo = this._cal.month;
        this._cal = {...this._cal, month: new Date(mo.getFullYear(), mo.getMonth() + +el.dataset.d, 1), day: null, events: []};
        this._render();
        return this._loadMonth();
      }
      case 'cal-today': {
        const n = new Date(), same = this._cal.month.getMonth() === n.getMonth() && this._cal.month.getFullYear() === n.getFullYear();
        this._cal = {...this._cal, month: new Date(n.getFullYear(), n.getMonth(), 1), day: null, ...(same ? {} : {events: []})};
        this._render();
        return same ? undefined : this._loadMonth();
      }
      case 'cal-day': this._sheet = {type: 'cal-day', day: el.dataset.v}; return this._render();
      case 'cal-event': this._sheet = {type: 'cal-event', key: el.dataset.v, back: this._sheet?.type === 'cal-day' ? this._sheet : null}; return this._render();
      case 'todo-tick': {
        const item = (this._todo[id] || []).find(i => i.uid === el.dataset.uid);
        if (!item) return;
        this._call(todoToggleCalls(id, item));
        this._todo = {...this._todo, [id]: this._todo[id].map(i => (i === item ? {...i, status: i.status === 'completed' ? 'needs_action' : 'completed'} : i))};
        this._haptic();
        return this._render();
      }
      case 'todo-clear': return this._call(todoClearCalls(id));
      case 'close-sheet':
        if (this._sheet?.type === 'hapage') { this._healthCache = null; this._loadRepairs(); }   // a repair or backup may have been dealt with
        this._sheet = this._sheet?.back || null; return this._render();
      case 'more': return this._moreInfo(id);
      case 'toggle': return e && this._toggle(e);
      case 'run': {
        if (!e) return;
        this._toggle(e);
        if (e.domain !== 'input_boolean') this._toast(e.domain === 'scene' ? `${e.name} on` : `${e.name}`, 'sparkle');
        return;
      }
      case 'level': this._call(brightnessCalls(e, +el.dataset.v)); return this._optimistic(id, {on: true, brightness: +el.dataset.v});
      case 'kelvin': this._call(kelvinCalls(e, +el.dataset.k)); return this._optimistic(id, {on: true, kelvin: +el.dataset.k});
      case 'media': this._keepPlayer(); return this._call(mediaCalls(e, el.dataset.cmd));
      case 'media-shuffle': {
        const c = e?.ctl?.shuffle;
        if (!c) return;
        this._keepPlayer(); this._haptic(); this._call(shuffleCalls(e, !c.on));
        return this._optimistic(id, {ctl: {...e.ctl, shuffle: {...c, on: !c.on}}});
      }
      case 'media-repeat': {
        const c = e?.ctl?.repeat;
        if (!c) return;
        const mode = nextRepeat(c.mode);
        this._keepPlayer(); this._haptic(); this._call(repeatCalls(e, mode));
        return this._optimistic(id, {ctl: {...e.ctl, repeat: {...c, mode}}});
      }
      case 'media-stop': this._keepPlayer(); this._haptic(); return this._call(stopCalls(e));
      case 'group-open': this._keepPlayer(); this._sheet = {type: 'group', id, back: this._sheet?.type === 'player' ? this._sheet : null}; return this._render();
      case 'group-toggle': {
        const x = m.entities[el.dataset.v];
        if (!e || !x) return;
        const was = e.group, joined = was.includes(x.id), next = joined ? was.filter(y => y !== x.id) : [...(was.length ? was : [e.id]), x.id];
        const calls = joined ? unjoinCalls(x) : joinCalls(m, e, x);
        if (!calls.length) return;
        this._haptic(); this._call(calls);
        return this._showGroup(next, joined ? [x.id] : []);
      }
      case 'group-clear': {
        if (!e) return;
        // Whoever this display can reach leaves the player that started the group; with nobody to take out, this player leaves.
        const reach = playerOrder(m, this._profile).map(x => x.id), out = e.group.slice(1).filter(x => reach.includes(x)), who = out.length ? out : [e.id];
        this._haptic(); this._call(who.flatMap(x => unjoinCalls(m.entities[x])));
        return this._showGroup(e.group.filter(x => !who.includes(x)), who);
      }
      case 'media-pick-open': this._keepPlayer(); this._sheet = {type: 'media-pick', id, kind: el.dataset.k, back: this._sheet?.type === 'player' ? this._sheet : null}; return this._render();
      case 'media-pick': {
        const k = el.dataset.k, c = e?.ctl?.[k];
        this._sheet = this._sheet?.back || null;
        if (!c) return this._render();
        this._haptic(); this._call(mediaPickCalls(e, k, el.dataset.v));
        return this._optimistic(id, {ctl: {...e.ctl, [k]: {...c, now: el.dataset.v}}});
      }
      case 'vol-step': if (e) { this._call(volumeStepCalls(e, el.dataset.v === 'up')); this._haptic(); } return;
      case 'mute': if (e) { this._call(muteCalls(e, !e.muted)); this._haptic(); this._optimistic(id, {muted: !e.muted}); } return;
      case 'home-add': this._sheet = {type: 'players', mode: 'add'}; return this._render();
      case 'home-change': this._sheet = {type: 'players', mode: 'change', replace: id}; return this._render();
      case 'pick-player': return this._pickPlayer(id);
      case 'home-auto': this._haptic(); this._toast('Home\u2019s speakers and TVs are automatic again', 'check', this._homePlayersUndo()); return this._save(homePlayersPatch(this._profile, null));
      case 'home-room-open': this._sheet = {type: 'home-room'}; return this._render();
      case 'home-room': {
        const before = this._profile.room, room = el.dataset.v || null;
        this._haptic();
        this._sheet = null;
        if (room === before) return this._render();
        this._toast(room ? `Home room is now ${m.rooms[room]?.name}` : 'This display has no Home room now', 'home', () => this._save({room: before}));
        return this._save({room});
      }
      // Settings \u2192 Media: the full list of Home Assistant's players, and adding or removing one from it or from its popup.
      case 'player-add-open': this._sheet = {type: 'add-players', q: ''}; return this._render();
      case 'player-add':
        this._haptic();
        if (this._sheet?.type === 'player-info') this._sheet = null;
        return this._save(addPlayer(this._profile, m, id, el.dataset.v === 'true'));
      case 'home-player-toggle': {
        if (!e) return;
        const before = homePlayers(this._ctx()).ids, had = before.includes(id);
        this._toast(had ? `${e.name} removed from Home` : `${e.name} added to Home`, 'check', this._homePlayersUndo());
        return this._save(homePlayersPatch(this._profile, had ? before.filter(x => x !== id) : [...before, id]));
      }
      case 'browse': return this._openBrowse(id);
      case 'bsource': this._sheet = {...this._sheet, via: el.dataset.v, stack: [], node: null}; return this._browseFetch();
      case 'bopen': {
        const s = this._sheet, c = s?.node?.children?.[+el.dataset.v];
        if (!c) return;
        this._sheet = {...s, stack: [...s.stack, {id: c.media_content_id, type: c.media_content_type, title: c.title, parent: s.node}]};
        return this._browseFetch();
      }
      case 'bback': {
        const s = this._sheet, top = s?.stack?.[s.stack.length - 1];
        if (!top) return;
        // The folder above was already loaded: straight back to it.
        this._sheet = {...s, stack: s.stack.slice(0, -1), node: top.parent, loading: false, error: null, req: ++this._breq};
        return this._render();
      }
      case 'bplay': {
        const s = this._sheet, i = +el.dataset.v, c = i < 0 ? s?.node : s?.node?.children?.[i];
        if (!c?.can_play) return;
        const player = m.entities[s.id];
        this._call(playMediaCalls(s.via, c));
        this._haptic();
        this._toast(`Playing \u201c${c.title || 'media'}\u201d on ${player?.name || 'the player'}`, 'play');
        this._sheet = s.back || null;
        return this._render();
      }
      // The Home weather row's outside half: the expanded forecast. A person's photo: their panel and map.
      case 'weather': this._sheet = {type: 'weather', id}; return this._render();
      case 'person': this._sheet = {type: 'person', id}; return this._render();
      case 'toggle-cal': {
        const off = new Set(this._profile.calendarsOff || []);
        if (off.has(el.dataset.v)) off.delete(el.dataset.v); else off.add(el.dataset.v);
        await this._save({calendarsOff: [...off]});
        this._loadEvents();
        if (this._cal.events.length || this._view === 'calendar') this._loadMonth();
        return;
      }
      case 'source': this._haptic(); this._sheet = null; return this._setSource(el.dataset.k, el.dataset.v);
      // Inside: the Climate page, or the thermostat's own controls on a display without Climate.
      case 'open-climate':
        if (!hasService(this._profile, 'climate')) return this._moreInfo(id);
        return this._go('climate');
      case 'room-off': {
        const room = el.dataset.room || this._profile.room, shown = roomDeviceIds({m, p: this._profile}, room);
        const r = roomOffCalls(m, room, shown);
        if (!r.count) return;
        this._call(r.calls);
        for (const id2 of shown) if (m.entities[id2]?.on && ['light', 'fan'].includes(m.entities[id2].kind)) this._optimistic(id2, {on: false});
        this._haptic();
        return this._toast(`Turned off ${r.count} in ${m.rooms[room].name}`, 'power', () => this._call(r.undo));
      }
      case 'room-sheet': this._sheet = {type: 'room'}; return this._render();
      // A room's sensor history: from a Climate row (tap or hold menu) or a room panel's temperature or humidity.
      case 'sensor-history': {
        const room = el.dataset.room, cur = this._sheet;
        const back = cur?.type === 'room' ? cur : cur?.type === 'item' ? cur.back : null;
        this._sheet = {type: 'history', room, id: defaultSensor(m, room, el.dataset.kind || 'temperature', this._profile), range: '24h', back};
        this._loadHistory();
        return this._render();
      }
      // A Security row, tapped anywhere but its buttons: that device's history. Never locks, unlocks, opens or closes anything.
      case 'state-history': if (!stateKind(e)) return; this._sheet = {type: 'state-history', id, range: '24h', back: null}; this._loadStateHistory(); return this._render();
      case 'sh-range': if (this._sheet?.type === 'state-history') { this._sheet = {...this._sheet, range: el.dataset.v}; this._loadStateHistory(); } return this._render();
      case 'sh-retry': if (this._sheet?.type === 'state-history') this._loadStateHistory(true); return this._render();
      case 'hist-sensor': if (this._sheet?.type === 'history') { this._sheet = {...this._sheet, id}; this._loadHistory(); } return this._render();
      case 'hist-range': if (this._sheet?.type === 'history') { this._sheet = {...this._sheet, range: el.dataset.v}; this._loadHistory(); } return this._render();
      case 'hist-retry': if (this._sheet?.type === 'history') this._loadHistory(true); return this._render();
      case 'room-players': this._sheet = {...this._sheet, showPlayers: !this._sheet?.showPlayers}; return this._render();
      case 'room-offline': this._sheet = {...this._sheet, showOffline: !this._sheet?.showOffline}; return this._render();
      case 'alerts': this._sheet = {type: 'alerts'}; return this._render();
      case 'mic': return this._toggleMic();
      case 'ha-page': return this._haPage(el.dataset.path);
      case 'show-ignored': this._sheet = {type: 'ignored'}; return this._render();
      case 'ignore-issue': {
        const key = el.dataset.issue, i = this._ctx().alerts.all.find(x => x.key === key), before = this._profile.ignored;
        if (before.includes(key)) return;
        this._toast(`${i ? i.name : 'Issue'}: ${i?.type === 'battery' ? 'low battery' : 'offline'} ignored on this display`, 'belloff', () => this._save({ignored: before}));
        return this._save({ignored: [...before, key]});
      }
      case 'restore-issue': {
        const key = el.dataset.issue;
        this._haptic();
        return this._save({ignored: this._profile.ignored.filter(k => k !== key)});
      }
      case 'fix': {
        const issue = this._ctx().issues.find(i => i.key === el.dataset.issue);
        if (!issue) return;
        const calls = fixCalls(issue);
        if (!calls.length) return this._moreInfo(issue.entities[0]);
        this._call(calls);
        return this._toast(issue.action === 'lock' ? 'Locking\u2026' : issue.action === 'close' ? 'Closing\u2026' : 'Turning off\u2026', 'check');
      }
      case 'sc-arrange': this._go('home'); this._arrange = 'shortcuts'; this._html = null; return this._render();
      case 'add-sc': this._sheet = {type: 'picker', group: 'Scripts', q: ''}; return this._render();
      case 'pgroup': this._sheet = {...this._sheet, group: el.dataset.g, q: ''}; return this._render();
      case 'pick': {
        if (this._sheet?.target === 'clock') {
          const acts = clockActionItems(this._ctx()).map(x => x.id), had = acts.includes(id);
          if (!had && acts.length >= CLOCK_MAX_ACTIONS) return this._toast(`Up to ${CLOCK_MAX_ACTIONS} quick actions \u00b7 remove one first`, 'alert');
          return this._save({clock: {...this._profile.clock, actions: had ? acts.filter(x => x !== id) : [...acts, id]}});
        }
        const list = this._profile.shortcuts;
        return this._save({shortcuts: list.includes(id) ? list.filter(x => x !== id) : [...list, id]});
      }
      case 'rename': this._sheet = {type: 'item', id, section: this._sheet?.section || null, back: this._sheet?.back || null, haName: this._haName(id), renaming: true}; return this._render();
      case 'alias-save': return this._setAlias(id, this.shadowRoot.querySelector('[data-alias-input]')?.value.trim());
      case 'alias-reset': return this._setAlias(id, '');
      case 'move': {
        const sec = el.dataset.sec;
        this._sheet = this._sheet?.back || null;
        this._arrange = sec;
        this._html = null;
        this._haptic();
        return this._render();
      }
      case 'home-arrange':
        if (!homeKind(this._layoutInfo.name)) return;
        this._go('home');
        this._arrange = 'home-cards'; this._html = null;
        this._haptic();
        return this._render();
      case 'home-reset': {
        const kind = homeKind(this._layoutInfo.name), before = this._profile.homeLayout, {[kind]: _gone, ...homeLayout} = before;
        if (this._sheet?.type === 'page') this._sheet = null;
        this._toast('Home is back to the standard layout', 'check', () => this._save({homeLayout: before}));
        return this._save({homeLayout});
      }
      case 'page-arrange': {
        const page = el.dataset.v;
        if (!canAdjust(this._ctx(), page)) return;
        this._go(page);
        this._arrange = `page:${page}`; this._html = null;
        this._haptic();
        return this._render();
      }
      case 'page-reset': {
        const page = el.dataset.v, before = this._profile.pageLayouts;
        if (this._sheet?.type === 'page') this._sheet = null;
        this._toast(`${pageName(page)} is back to the standard layout`, 'check', () => this._save({pageLayouts: before}));
        return this._save(pageLayoutPatch(this._profile, page, this._layoutInfo.name, null));
      }
      case 'arrange-done': this._arrange = null; this._html = null; return this._render();
      case 'alarms': return this._openAlarms(id);
      case 'hide-item': {
        const sec = el.dataset.sec, name = itemName(m, id);
        this._sheet = this._sheet?.type === 'hidden' ? this._sheet : this._sheet?.back || null;
        if (sec === 'home-cards') {
          this._toast(`${homeCardName(this._ctx(), id.slice(5))} hidden from Home`, 'eyeoff', () => this._save(hidePatch(this._profile, sec, id, false)));
          return this._save(hidePatch(this._profile, sec, id, true));
        }
        if (sec === 'home-media') {
          const before = homePlayers(this._ctx()).ids, next = before.filter(x => x !== id);
          if (next.length < 2) this._arrange = null;
          this._toast(`${name} removed from Home`, 'check', this._homePlayersUndo());
          return this._save(homePlayersPatch(this._profile, next));
        }
        if (sec === 'shortcuts') {
          const before = this._profile.shortcuts, shortcuts = before.filter(x => x !== id);
          if (!shortcuts.length) this._arrange = null;
          this._toast(`${name} removed from shortcuts`, 'check', () => this._save({shortcuts: before}));
          return this._save({shortcuts});
        }
        this._toast(sec === 'players' ? `${name} is off on this display` : `${name} hidden from ${sectionLabel(m, sec)}`, 'eyeoff', () => this._save(hidePatch(this._profile, sec, id, false)));
        return this._save(hidePatch(this._profile, sec, id, true));
      }
      case 'unhide-item': return this._save(hidePatch(this._profile, el.dataset.sec, id, false));
      case 'show-hidden': this._sheet = {type: 'hidden', section: el.dataset.sec, back: this._sheet?.type === 'history' ? this._sheet : null}; return this._render();
      case 'light-sheet': this._sheet = {type: 'light', id, section: null, back: this._sheet?.back || null}; return this._render();
      case 'color': {
        // The paintbrush: straight to the color controls. From a tile in a room panel, close back to that panel.
        if (!e) return;
        const back = this._sheet?.type === 'room' ? this._sheet : this._sheet?.back || null;
        const sec = el.closest('[data-sec]')?.dataset.sec || null;
        this._sheet = {type: 'light', id, section: sec && sec.startsWith('room:') ? sec : null, back, tab: 'color'};
        this._haptic();
        return this._render();
      }
      case 'ltab': this._sheet = {...this._sheet, tab: el.dataset.v}; return this._render();
      case 'hs': return this._setColor(e, +el.dataset.h, +el.dataset.s);
      case 'effect': this._call(effectCalls(e, el.dataset.v)); this._haptic(); return this._optimistic(id, {on: true, effect: el.dataset.v});
      case 'lpreset': {
        this._call(presetCalls(el.dataset.sel, el.dataset.v));
        this._haptic();
        if (e?.presetSelect) this._optimistic(id, {on: true, presetSelect: {...e.presetSelect, current: el.dataset.v}});
        return;
      }
      case 'fan-sheet': this._sheet = {type: 'fan', id, section: null, back: this._sheet?.back || null}; return this._render();
      case 'fan-speed': {
        const v = +el.dataset.v;
        this._call(fanSpeedCalls(e, v));
        this._haptic();
        return this._optimistic(id, v ? {on: true, preset: null, percentage: e.speeds ? Math.round(v * 100 / e.speeds) : e.percentage} : {on: false});
      }
      case 'fan-preset': this._call(fanPresetCalls(e, el.dataset.v)); this._haptic(); return this._optimistic(id, {on: true, preset: el.dataset.v});
      case 'fan-osc': this._call(fanOscillateCalls(e, !e.oscillating)); this._haptic(); return this._optimistic(id, {oscillating: !e.oscillating});
      case 'fan-dir': this._call(fanDirectionCalls(e, el.dataset.v)); this._haptic(); return this._optimistic(id, {direction: el.dataset.v});
      case 'shortcut-toggle': {
        // One Home Assistant hides has to be read before it can be a shortcut: it's added by hand, in no room.
        if (!e && !this._profile.placed[id] && this._hass.states[id]) await this._save({placed: {...this._profile.placed, [id]: ''}});
        if (!this._model.entities[id]) return;
        const before = this._profile.shortcuts, had = before.includes(id), name = itemName(this._model, id);
        if (!had && before.length >= 24) return this._toast('There\u2019s room for 24 shortcuts. Remove one first.', 'alert');
        this._toast(had ? `${name} removed from shortcuts` : `${name} added to shortcuts`, 'check', () => this._save({shortcuts: before}));
        return this._save({shortcuts: had ? before.filter(x => x !== id) : [...before, id]});
      }
      case 'cam-live': {
        const before = this._profile.liveCameras || [], live = before.includes(id);
        this._haptic();   // the menu stays open: its switch shows the change
        return this._save({liveCameras: live ? before.filter(x => x !== id) : [...before, id]});
      }
      case 'cam-change': this._sheet = {type: 'cam-change', id}; return this._render();
      case 'cam-swap': {
        const to = el.dataset.v, before = this._profile;
        this._sheet = null;
        if (to === id) return this._render();
        this._haptic();
        this._toast(`${itemName(m, to)} is in ${itemName(m, id)}\u2019s spot`, 'camera', () => this._save({order: before.order, hidden: before.hidden, liveCameras: before.liveCameras}));
        return this._save(cameraSwapPatch(this._profile, m.cameras, id, to));
      }
      case 'cam-primary': {
        const ids = arranged(this._profile, 'cameras', m.cameras.filter(c => m.entities[c]?.available));
        this._sheet = null;
        this._toast(`${itemName(m, id)} is now the main view`, 'camera');
        return this._save(orderPatch(this._profile, 'cameras', [id, ...ids.filter(x => x !== id)]));
      }
      case 'unhide': await this._store.setHidden(id, false); return this._refresh();
      case 'set':
        if (el.dataset.k === 'skin' && el.dataset.v !== this._profile.skin) this._slow = undefined;   // each theme's background is its own measure
        if (((el.dataset.k === 'motion' && el.dataset.v === 'auto') || el.dataset.k === 'skin' || (el.dataset.k === 'weatherFx' && el.dataset.v === 'true')) && this._slow === undefined) setTimeout(() => this._checkMotion(), 10000);
        if (el.dataset.k === 'animations') {
          const on = el.dataset.v === 'true';
          if (on && this._slow === undefined) setTimeout(() => this._checkMotion(), 10000);
          return this._save({animations: on});
        }
        if (el.dataset.k === 'statusOpen' && el.dataset.v === 'false') { const c = this._ctx(); this._attn ||= createAttention(); seenAll(this._attn, c.issues, +c.now); }
        if (el.dataset.k === 'locked') {
          const on = el.dataset.v === 'true';
          if (on) { this._arrange = null; this._section = null; }
          this._toast(on ? 'Interface lock is on \u00b7 turn it off here any time' : 'Interface lock is off', on ? 'lock' : 'unlock');
          return this._save({locked: on});
        }
        if (['confirmSecurity', 'showIds', 'accentSliders', 'weatherFx', 'statusCard', 'statusOpen', 'statusAuto', 'agendaOpen', 'shortcutsOpen', 'houseOpen', 'peopleOpen'].includes(el.dataset.k)) return this._save({[el.dataset.k]: el.dataset.v === 'true'});
        return this._save({[el.dataset.k]: el.dataset.k === 'idleHome' ? +el.dataset.v : el.dataset.v});
      case 'clock': this._haptic(); if (this._sheet?.type === 'more') this._sheet = null; return this._openClock({tapped: true});
      case 'clock-exit': return this._closeClock();
      case 'copy-id': {   // the ID at the bottom of the press-and-hold menu
        const ok = await copyText(el.dataset.v);
        if (ok) return this._toast('Copied', 'check', null, 1500);
        const r = document.createRange(), sel = getSelection();   // no clipboard at all: select it, for the device's own Copy
        r.selectNodeContents(el); sel.removeAllRanges(); sel.addRange(r);
        return this._toast('Couldn\u2019t copy here \u00b7 it\u2019s selected', 'alert');
      }
      // Timers (core/timers.js): the Timer popup, its custom length, starting one, and a running timer's buttons.
      case 'timer-open': this._sheet = {type: 'timer', min: this._sheet?.type === 'timer' ? this._sheet.min : 10}; return this._render();
      case 'clock-timer': this._closeClock(); this._sheet = {type: 'timer', min: 10}; return this._render();
      case 'timer-min': if (this._sheet?.type === 'timer') this._sheet = {...this._sheet, min: Math.min(1439, Math.max(1, (this._sheet.min || 10) + +el.dataset.v)), name: this.shadowRoot.querySelector('[data-timer-name]')?.value || ''}; return this._render();
      case 'timer-start': return this._startTimer(+el.dataset.v);
      case 'timer-ctl': return this._timerCtl(id, el.dataset.src, el.dataset.v);
      case 'clock-lights-off': {
        const room = this._profile.room, r = roomOffCalls(m, room, m.rooms[room]?.lights || []);
        this._haptic();
        if (!r.count) return this._toast('The lights are already off', 'power');
        this._call(r.calls);
        for (const id2 of r.calls.flatMap(c => c.data.entity_id)) this._optimistic(id2, {on: false});
        return this._toast(`Turned off ${r.count} light${r.count === 1 ? '' : 's'}`, 'power', () => this._call(r.undo));
      }
      case 'clock-actions': this._sheet = {type: 'picker', target: 'clock', group: 'Scripts', q: ''}; return this._render();
      case 'clock-set': {
        const k = el.dataset.k, v = k === 'idle' ? +el.dataset.v : el.dataset.v === 'true';
        this._save({clock: {...this._profile.clock, [k]: v}});
        return this._syncNative();
      }
      case 'set-open': return this._openSection(el.dataset.v || null);
      // A room, a thermostat, a speaker or a list on its Settings page: the same change as in Quick Setup's review, saved right away.
      case 'show-tap': {
        const before = quickPatch(this._profile), next = quickPatch(quickTap(this._profile, m, el.dataset.k, {id, sec: el.dataset.sec}));
        this._haptic();
        if (el.dataset.k === 'rooms') this._toast('Rooms changed on this display', 'check', () => this._save(before));
        return this._save(next);
      }
      case 'pages-reset': {
        const before = this._profile.pageOrder;
        this._toast('Pages are back in the standard order', 'check', () => this._save({pageOrder: before}));
        return this._save({pageOrder: []});
      }
      case 'toggle-page': {
        const on = !hasService(this._profile, el.dataset.v);
        return this._save({services: togglePage(this._profile, el.dataset.v, on)});
      }
      // Refresh, backup and reset. Both reset prompts always show; a double tap on the first can't answer the second.
      case 'refresh-page': return this._refreshPage();
      case 'reset-ask': this._sheet = {type: 'reset', step: 1}; return this._render();
      case 'reset-next': this._sheet = {type: 'reset', step: 2, at: Date.now()}; return this._render();
      case 'reset-do': if (this._sheet?.type !== 'reset' || this._sheet.step !== 2 || Date.now() - this._sheet.at < 700) return; return this._factoryReset();
      case 'export-open':
        this._sheet = {type: 'export', id: this._profile.id};
        this._render();
        return this._store.load().then(() => this._render());   // the other displays, as they are now
      case 'export-save': return this._export('save');
      case 'export-share': return this._export('share');
      case 'export-copy': return this._export('copy');
      case 'import-open': this._sheet = {type: 'import'}; return this._render();
      case 'import-file': return this._chooseFile();
      case 'import-paste': this._sheet = {type: 'import', paste: true}; this._render(); return this.shadowRoot.querySelector('[data-import-text]')?.focus();
      case 'import-text': return this._readImport(this.shadowRoot.querySelector('[data-import-text]')?.value || '');
      case 'import-fit': this._sheet = {...this._sheet, fit: !!el.dataset.v}; return this._render();
      case 'import-do': return this._import();
      // Device setup. Nothing is saved until Finish (or Save), and then only the answers.
      case 'device-edit': this._detectHw(); return this._setSetup(startSetup(this._profile, {rooms: m.rooms, edit: true}));
      case 'setup-pick':
        if (Date.now() - (this._setupAt || 0) < 300) return;   // the second half of a double tap isn't an answer to the next question
        this._haptic();
        return this._setSetup(setupPick(this._setup, el.dataset.v));
      case 'setup-next': return this._setSetup(setupMove(this._setup, 1));
      case 'setup-back': return this._setSetup(setupMove(this._setup, -1));
      case 'setup-later': this._setupLater = true; return this._setSetup(null);   // until the next reload; Settings has it too
      case 'setup-cancel': return this._setSetup(null);
      case 'setup-finish': {
        const s = this._setup;
        if (!s || !setupDone(s)) return;
        if (s.quick) {
          const patch = quickPatch(s.draft), cals = String(patch.calendarsOff) !== String(this._profile.calendarsOff);
          this._toast('Quick Setup saved \u00b7 your other settings are unchanged', 'check');
          this._profile = {...this._profile, ...patch};
          this._setSetup(null);
          await this._save(patch);
          if (cals) { this._loadEvents(); if (this._cal.events.length) this._loadMonth(); }
          return;
        }
        const patch = {...setupPatch(s), ...(s.draft ? quickPatch(s.draft) : {})}, name = m.rooms[patch.room]?.name;
        if (name && this._profile.name === 'New display') patch.name = `${name} display`;
        this._toast(s.edit ? 'Device updated \u00b7 your other settings are unchanged' : name ? `This is now the ${name} display` : 'This device is set up', 'check');
        this._profile = {...this._profile, ...patch};   // before the questions close, so they aren't asked again
        this._setSetup(null);
        await this._save(patch);
        if (patch.calendarsOff?.length) this._loadEvents();
        return;
      }
      // Quick Setup: each tap changes the draft under review; setup-finish saves it.
      case 'quick-preset': return this._setSetup(startQuick(this._profile));
      case 'quick-adjust': return this._setSetup(startQuick(this._profile, 'adjust'));
      case 'quick-open': {
        const s = this._setup, v = el.dataset.v, open = s?.open || [];
        return s && this._setSetup({...s, open: open.includes(v) ? open.filter(k => k !== v) : [...open, v]});
      }
      case 'quick-tap': {
        if (!this._setup?.draft || Date.now() - (this._setupAt || 0) < 300) return;   // the second half of a double tap on a preset
        this._haptic();
        return this._setSetup({...this._setup, draft: quickTap(this._setup.draft, m, el.dataset.k, {id, sec: el.dataset.sec})});
      }
      default:
    }
  }

  // \u2500\u2500 gestures: a tile is a slider (drag), a switch (tap) and a door to details (hold) \u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500\u2500

  _bindEvents() {
    const root = this.shadowRoot;
    root.addEventListener('click', ev => {
      if (Date.now() - (this._heldAt || 0) < 350) return;   // the click fired by lifting the finger after a hold
      if (this._clock) {   // the first tap only brings up the buttons, so a tap in the dark never presses one
        const ready = !!this._clock.revealAt && Date.now() - this._clock.revealAt > 300;
        const tap = clockTap({tapClose: this._profile.clock.tapClose, inRow: !!ev.target.closest('.ck-ctl'), hasActions: !!this.shadowRoot.querySelector('.ck-ctl button:not(.ck-exit)'), ready});
        if (tap === 'close') return this._closeClock();
        this._revealClock();
        if (tap === 'reveal') return;
      }
      const practice = !ev.target.closest('.cbtn') && ev.target.closest('[data-lesson]');
      if (practice) return this._setLesson(lessonTap(this._lesson, practice.dataset.lesson));   // a tap on the tutorial's lamp or fan, or Enter
      const el = ev.target.closest('[data-act]');
      if (!el || (el.closest('.tile') && !el.classList.contains('rm') && !el.classList.contains('cbtn'))) return;   // tiles handle their own taps
      if (ev.target.closest('.vrow') && !el.closest('.vrow')) return;   // a volume slider inside a card that's a button itself
      // A menu row that acts on the item closes the menu (Rename/Move/Hide manage the sheet themselves).
      if (el.closest('.actions-list') && !el.classList.contains('gsw') && !['rename', 'move', 'hide-item', 'color', 'light-sheet', 'fan-sheet', 'lesson-pick', 'place-open', 'reading-rooms', 'contact-open', 'volume-from-open'].includes(el.dataset.act) && !(this._sheet?.type === 'found' && ['shortcut-toggle', 'unhide-item', 'place-undo'].includes(el.dataset.act))) this._sheet = this._sheet?.back || null;
      this._act(el);
    });
    root.addEventListener('keydown', ev => {
      if ((ev.key === 'Enter' || ev.key === ' ') && ev.target.matches('div[role=button][data-act],.cbtn[data-act]')) { ev.preventDefault(); this._act(ev.target); return; }
      // A page's grip also moves it with the arrow keys.
      if ((ev.key === 'ArrowUp' || ev.key === 'ArrowDown') && ev.target.matches('.grip[data-page]')) {
        ev.preventDefault();
        const id = ev.target.dataset.page, order = orderedPages(this._profile).map(([k]) => k), at = order.indexOf(id), to = at + (ev.key === 'ArrowUp' ? -1 : 1);
        if (to < 0 || to >= order.length) return;
        order.splice(at, 1); order.splice(to, 0, id);
        this._save({pageOrder: order});
        root.querySelector(`.grip[data-page="${id}"]`)?.focus();
        return;
      }
      if (ev.key === 'Enter' && ev.target.matches('[data-alias-input]')) this.shadowRoot.querySelector('[data-act=alias-save]')?.click();
    });
    root.addEventListener('contextmenu', ev => {
      // The lesson's lamp: a right-click, or the keyboard's menu key, opens its menu too (a finger's long press is timed in _down).
      if (ev.target.closest('[data-lesson]')) { ev.preventDefault(); if (!this._g?.lesson && this._lesson?.step === 'hold') this._act({dataset: {act: 'lesson-open'}}); return; }
      if (ev.target.closest('.tile,.sc,[data-hold],[data-move]')) ev.preventDefault();
    });
    root.addEventListener('pointerdown', ev => { this._lastTouch = Date.now(); this._down(ev); });
    root.addEventListener('submit', ev => {
      const f = ev.target.closest('[data-todo-add]');
      if (!f) return;
      ev.preventDefault();
      const input = f.querySelector('input'), calls = todoAddCalls(f.dataset.todoAdd, input.value);
      if (calls.length) { this._call(calls); input.value = ''; this._haptic(); }
    });
    root.addEventListener('pointermove', ev => this._move(ev));
    root.addEventListener('pointerup', ev => this._up(ev));
    root.addEventListener('pointercancel', () => this._cancel());
    root.addEventListener('input', ev => {
      const t = ev.target;
      if (t.matches('[data-picker-search]')) {
        this._sheet = {...this._sheet, q: t.value};
        root.querySelector('[data-picker-list]').innerHTML = (this._sheet.target === 'clock' && !t.value ? clockPicker(this._model, this._profile).lead : '') + pickerList(this._model, this._sheet.target === 'clock' ? clockActions(this._profile.clock) : this._profile.shortcuts, this._sheet.group, t.value, this._profile.showIds);
      } else if (t.matches('[data-player-search]')) {
        this._sheet = {...this._sheet, q: t.value};
        root.querySelector('[data-player-list]').innerHTML = addPlayersList(this._ctx(), t.value);
      } else if (t.matches('[data-find-search]')) {
        this._findQ = t.value;
        root.querySelector('[data-find-list]').innerHTML = findList(this._ctx(), t.value);
      } else if (t.matches('[data-set=zoom]')) {
        this._profile = {...this._profile, zoom: +t.value};
        this._layout();
        clearTimeout(this._zoomSave);
        this._zoomSave = setTimeout(() => this._save({zoom: +t.value}), 400);
      }
    });
    root.addEventListener('change', ev => {
      const t = ev.target;
      if (t.matches('[data-export-id]')) { this._sheet = {...this._sheet, id: t.value}; this._render(); }
      else if (t.matches('[data-timer-helper]') && this._sheet?.type === 'timer') this._sheet = {...this._sheet, helper: t.value};
      else if (t.matches('[data-set=room]')) this._save({room: t.value || null});   // None: a phone with no Home room
      else if (t.matches('[data-set=alarm]')) this._save({alarm: t.value || null});
      else if (t.matches('[data-set=timer]')) this._save({timer: t.value || null});
      else if (t.matches('[data-set=weather],[data-set=inside]')) this._setSource(t.dataset.set, t.value);
      else if (t.matches('[data-set=alarmPanel]')) this._save({alarmPanel: t.value || null});
      else if (t.matches('[data-set=deviceSize]')) this._save({deviceSize: t.value});
      else if (t.matches('[data-set=defaultPage]')) this._save({defaultPage: t.value});
      else if (t.matches('[data-clock]')) { this._save({clock: {...this._profile.clock, [t.dataset.clock]: t.value}}); this._syncNative(); }
      else if (t.matches('[data-set=person]')) this._save({person: t.value || null});
      else if (t.matches('[data-set=name]')) this._save({name: t.value.trim() || 'Display'});
    });
  }

  /**
   * What's being held sinks in a little until the finger lifts or wanders. A quick tap never gets this far, so it moves nothing.
   * An animation rather than a class, so a render in the middle of a hold doesn't undo it.
   */
  _sink(g, el) {
    if (!el?.animate || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    g.press = setTimeout(() => {
      if (g.moved || this._g !== g) return;
      g.sunk = el.animate([{transform: 'none'}, {transform: `scale(${el.matches('.sc,.chip') ? .95 : .97})`}], {duration: 220, easing: 'ease-out', fill: 'forwards'});
    }, PRESS_MS);
  }
  _rise(g) {
    clearTimeout(g?.press);
    if (!g?.sunk) return;
    const a = g.sunk;
    g.sunk = null;
    a.onfinish = () => a.cancel();
    a.reverse();
  }

  _down(ev) {
    this._rise(this._g);   // a second finger takes over
    if (this._clock || Date.now() - (this._clockClosedAt || 0) < 350) return;   // Clock Mode has plain buttons only
    // Phone: a panel's header drags down to close it (once the panel is scrolled to its top).
    const sh = this._layoutInfo?.name === 'phone' && ev.target.closest('#sheet-root .sheet');
    if (sh && ev.target.closest('.sheet-h') && !ev.target.closest('button,input,select,textarea,[data-act]') && sh.scrollTop <= 0) {
      this._g = {sheet: sh, sy: ev.clientY, pid: ev.pointerId, dy: 0};
      return;
    }
    // The history graph: a finger on it reads the value at that time (a vertical swipe still scrolls the panel).
    const hc = ev.target.closest('.hchart');
    if (hc) { this._g = {hc, rect: hc.querySelector('.hc-plot').getBoundingClientRect()}; return this._scrub(this._g, ev.clientX); }
    // Volume, and the place in a track: a sideways drag sets it (a vertical swipe still scrolls the page); the big player also takes a tap.
    const hs = ev.target.closest('.hslider[data-vol],.hslider[data-seek]');
    if (hs) {
      this._g = {hs, id: hs.dataset.vol || hs.dataset.seek, dur: +hs.dataset.dur || 0, rect: hs.getBoundingClientRect(), sx: ev.clientX, sy: ev.clientY, pid: ev.pointerId, tap: hs.dataset.tap === '1' || !!hs.dataset.seek, started: false, moved: false};
      return;
    }
    const vs = ev.target.closest('.vslider');
    if (vs) {
      vs.setPointerCapture(ev.pointerId);
      this._drag = true;
      this._g = {vs, id: vs.dataset.vs, e: this._model.entities[vs.dataset.vs], rect: vs.getBoundingClientRect()};
      return this._move(ev);
    }
    // The color panel's hue and saturation bars.
    const cp = ev.target.closest('[data-cpick]');
    if (cp) {
      cp.setPointerCapture(ev.pointerId);
      this._drag = true;
      this._g = {cp, id: cp.dataset.id, which: cp.dataset.cpick, hue: +cp.dataset.h, sat: +cp.dataset.s, rect: cp.getBoundingClientRect()};
      return this._move(ev);
    }
    if (ev.target.closest('.cbtn')) return;   // the paintbrush is a plain button, not part of the tile's gestures
    // Arranging: drag an item (long-list rows only by their grip, so the rest of the row still scrolls).
    const mv = ev.target.closest('[data-move]');
    if (mv && !ev.target.closest('.rm') && (!mv.classList.contains('by-grip') || ev.target.closest('.grip'))) {
      this._g = {mv, sx: ev.clientX, sy: ev.clientY, pid: ev.pointerId};
      return;
    }
    // A device tile: tap toggles, a sideways drag dims or sets the speed, holding opens its menu.
    const pl = ev.target.closest('[data-lesson]');
    if (pl) {
      if (ev.button > 0) return;   // a right-click opens the menu by itself (contextmenu)
      const g = this._g = {h: pl, lesson: pl.dataset.lesson, rect: pl.getBoundingClientRect(), pid: ev.pointerId, sx: ev.clientX, sy: ev.clientY, moved: false, held: false};
      g.hold = setTimeout(() => { if (g.moved || this._lesson?.step !== 'hold') return; g.held = true; this._act({dataset: {act: 'lesson-open'}}); }, HOLD_MS);
      return this._sink(g, pl);
    }
    const tile = ev.target.closest('.tile[data-tile]');
    if (tile && !tile.classList.contains('unavail')) {
      const e = this._model.entities[tile.dataset.tile];
      if (!e) return;
      const g = {tile, e, sx: ev.clientX, sy: ev.clientY, rect: tile.getBoundingClientRect(), pid: ev.pointerId, moved: false, drag: false, held: false};
      g.hold = setTimeout(() => {
        if (g.moved) return;
        g.held = true;
        this._haptic();
        this._openMenu(e.id, tile.dataset.sec);
      }, HOLD_MS);
      this._g = g;
      this._sink(g, tile);
      return;
    }
    // Anything else that can be held: shortcuts, rooms, players, thermostats, doors, locks, cameras, offline tiles.
    const h = ev.target.closest('[data-hold]'), locked = this._profile.locked;
    if (locked && (!h || isLockedHold(h.dataset.hold))) return;   // Interface lock: nothing here to hold for
    // An open part of a page, around and between its controls, holds for the page's own menu. The days of the month and the tasks fill
    // their cards and have nothing else to hold for, so they count too.
    if (!h && !this._arrange && this._view !== 'settings' && !this._setup && !this._lesson && ev.target.closest('#view') && (ev.target.closest('.month,.task') || !ev.target.closest('button,input,select,textarea,a,label,.vrow,[data-act]'))) {
      const g = {h: ev.target, sx: ev.clientX, sy: ev.clientY, moved: false, held: false};
      g.hold = setTimeout(() => { if (g.moved) return; g.held = true; this._haptic(); this._openMenu(`page.${this._view}`); }, HOLD_MS);
      this._g = g;
      this._sink(g, ev.target.closest('.card,.cam'));
      return;
    }
    if (h && !(h.matches('.card:not(.a-people)') && ev.target.closest('button,input,select')) && !ev.target.closest('.vrow')) {   // a card's own buttons, and volume, get tapped quickly or leaned on: never a hold. Family is nearly all photos, so holding one counts
      const g = {h, sx: ev.clientX, sy: ev.clientY, moved: false, held: false};
      g.hold = setTimeout(() => {
        if (g.moved) return;
        g.held = true;
        this._haptic();
        this._openMenu(h.dataset.hold, h.dataset.sec);
      }, HOLD_MS);
      this._g = g;
      const inner = ev.target.closest('button');
      if (!inner || inner === h || !h.contains(inner) || h.matches('.card')) this._sink(g, h);   // a row's own button shows its own press
    }
  }

  _move(ev) {
    const g = this._g;
    if (!g) return;
    if (g.sheet) {
      g.dy = Math.max(0, ev.clientY - g.sy);
      if (!g.started && g.dy > 6) {
        g.started = true;
        g.sheet.classList.add('dragging');
        try { g.sheet.setPointerCapture(g.pid); } catch { /* pointer already gone */ }
      }
      if (g.started) g.sheet.style.transform = `translateY(${g.dy / (this._layoutInfo?.zoom || 1)}px)`;
      return;
    }
    if (g.mv) return this._moveItem(g, ev.clientX, ev.clientY);
    if (g.hc) return this._scrub(g, ev.clientX);
    if (g.hs) {
      if (!g.started) {
        const dx = Math.abs(ev.clientX - g.sx), dy = Math.abs(ev.clientY - g.sy);
        if (dy > 8 && dy > dx) { g.moved = true; this._g = null; return; }   // a scroll, not a volume change
        if (dx < 6) return;
        g.started = g.moved = true;
        try { g.hs.setPointerCapture(g.pid); } catch { /* pointer already gone */ }
        this._drag = true;
        g.hs.classList.add('dragging');
      }
      g.val = clamp01((ev.clientX - g.rect.left) / g.rect.width);
      g.hs.style.setProperty('--v', g.val);
      if (g.dur) { g.hs.parentElement.firstElementChild.textContent = mmss(g.val * g.dur); return; }
      const pct = g.hs.parentElement.querySelector('.volpct');
      if (pct) pct.textContent = `${Math.round(g.val * 100)}%`;
      return;
    }
    if (g.lesson && this._lessonDrag(g, ev)) return;
    // A finger that wanders (a scroll, a swipe) is not a hold.
    if (g.h) { if (Math.abs(ev.clientX - g.sx) > 10 || Math.abs(ev.clientY - g.sy) > 10) { g.moved = true; clearTimeout(g.hold); this._rise(g); } return; }
    if (g.vs) {
      const v = clamp01(1 - (ev.clientY - g.rect.top) / g.rect.height), pct = Math.round(v * 100);
      g.vs.style.setProperty('--v', v);
      g.val = pct;
      if (g.e?.kind === 'fan') {
        // Fans snap to their steps (or 1% when they have many).
        g.step = pct ? Math.max(1, Math.ceil(v * g.e.speeds)) : 0;
        g.vs.querySelector('.val').textContent = g.step ? speedLabel(g.e, g.step) : 'Off';
      } else if (g.e?.kind === 'cover') g.vs.querySelector('.val').textContent = pct ? `${pct}%` : 'Closed';
      else g.vs.querySelector('.val').textContent = pct ? `${pct}%` : 'Off';
      return;
    }
    if (g.cp) {
      const pad = 18, v = clamp01((ev.clientX - g.rect.left - pad) / (g.rect.width - 2 * pad));
      g.cp.style.setProperty('--v', v.toFixed(3));
      if (g.which === 'hue') {
        g.hue = Math.round(v * 360) % 360;
        g.cp.style.setProperty('--h', g.hue);
        g.cp.parentElement.querySelector('.cpick.sat')?.style.setProperty('--h', g.hue);
      } else g.sat = Math.round(v * 100);
      g.moved = true;
      return;
    }
    const dx = ev.clientX - g.sx, dy = ev.clientY - g.sy;
    if (!g.drag && !g.tile.classList.contains('onoff') && Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(dy)) {
      g.drag = g.moved = true;
      clearTimeout(g.hold);
      this._rise(g);
      g.tile.setPointerCapture(g.pid);
      g.tile.classList.add('dragging', 'on');
      this._drag = true;
    } else if (!g.drag && (Math.abs(dy) > 10 || Math.abs(dx) > 10)) { g.moved = true; clearTimeout(g.hold); this._rise(g); }
    if (!g.drag) return;
    const v = clamp01((ev.clientX - g.rect.left) / g.rect.width);
    g.tile.style.setProperty('--v', v);
    const pct = g.tile.querySelector('.pct');
    if (g.e.kind === 'cover') { g.val = Math.round(v * 100); pct.textContent = g.val ? `${g.val}%` : 'Close'; }
    else if (g.e.kind === 'light') { g.val = Math.max(1, Math.round(v * 100)); pct.textContent = `${g.val}%`; }
    else { g.val = Math.max(1, Math.ceil(v * g.e.speeds)); pct.textContent = speedLabel(g.e, g.val); }
  }

  /** A slide across the tutorial's lamp or fan. It moves as a real tile does, and only its own picture changes. */
  _lessonDrag(g, ev) {
    const dx = ev.clientX - g.sx, dy = ev.clientY - g.sy;
    if (!g.drag) {
      if (g.moved || g.held || Math.abs(dx) <= 8 || Math.abs(dx) <= Math.abs(dy)) return false;
      g.drag = g.moved = this._drag = true;
      clearTimeout(g.hold);
      this._rise(g);
      try { g.h.setPointerCapture(g.pid); } catch { /* pointer already gone */ }
      g.h.classList.add('dragging', 'on');
    }
    const v = clamp01((ev.clientX - g.rect.left) / g.rect.width);
    g.val = lessonAt(g.lesson, v);
    g.h.style.setProperty('--v', v);
    g.h.querySelector('.pct').textContent = lessonText(g.lesson, g.val);
    return true;
  }

  /** Moves the history graph's marker to the reading nearest the finger and names its value and time. */
  _scrub(g, x) {
    const d = g.hc.dataset, entry = this._hist.get(d.hc);
    if (!entry?.points) return;
    const start = +d.start, end = +d.end, lo = +d.lo, hi = +d.hi;
    const f = clamp01((x - g.rect.left) / g.rect.width), p = pointAt(entry.points, start + f * (end - start));
    if (!p) return;
    const cur = g.hc.querySelector('.hc-cur'), read = g.hc.parentElement.querySelector('.hc-read');
    cur.hidden = false;
    cur.style.left = `${((p[0] - start) / (end - start) * 100).toFixed(2)}%`;
    cur.firstElementChild.style.top = `${((hi - p[1]) / (hi - lo) * 100).toFixed(2)}%`;
    if (read) read.textContent = readoutText(p, d.kind, new Date(), this._use24());
  }

  _up() {
    const g = this._g;
    this._g = null;
    if (!g) return;
    this._rise(g);
    if (g.sheet) return this._sheetDrop(g, g.dy > Math.min(120, g.sheet.offsetHeight * 0.25));
    if (g.held) this._heldAt = Date.now();   // the click that follows lifting the finger is not a tap
    if (g.h) {
      clearTimeout(g.hold);
      if (!g.drag) return;
      this._drag = false;
      this._heldAt = Date.now();   // the click after a slide is not a tap
      g.h.classList.remove('dragging');
      this._haptic();
      return this._setLesson(lessonSlide(this._lesson, g.lesson, g.val));
    }
    if (g.mv) return this._dropItem(g);
    if (g.hs) {
      this._drag = false;
      g.hs.classList.remove('dragging');
      if (!g.started) {
        if (!g.tap || g.moved) return;
        g.val = clamp01((g.sx - g.rect.left) / g.rect.width);
      }
      const e = this._model.entities[g.id];
      if (g.dur) {
        if (e && g.val != null) { const at = g.val * g.dur; this._keepPlayer(); this._call(seekCalls(e, at)); this._optimistic(e.id, {position: at, positionAt: Date.now()}); }
        return this._haptic();
      }
      // Turning the volume while muted unmutes too, as on the device itself.
      if (e && g.val != null) { this._call([...volumeCalls(e, g.val), ...(e.muted ? muteCalls(e, false) : [])]); this._optimistic(e.id, {volume: Math.round(g.val * 100) / 100, muted: false}); }
      return this._haptic();
    }
    if (g.vs) {
      this._drag = false;
      const e = this._model.entities[g.id];
      if (e?.kind === 'fan' && g.step != null) {
        this._call(fanSpeedCalls(e, g.step));
        this._optimistic(e.id, g.step ? {on: true, preset: null, percentage: Math.round(g.step * 100 / e.speeds)} : {on: false});
      } else if (e?.kind === 'cover') { if (g.val != null) this._setCover(e, g.val); }
      else if (e && g.val != null) { this._call(brightnessCalls(e, g.val)); this._optimistic(e.id, g.val ? {on: true, brightness: g.val} : {on: false}); }
      return this._haptic();
    }
    if (g.cp) {
      this._drag = false;
      if (g.moved) this._setColor(this._model.entities[g.id], g.hue, g.sat);
      return;
    }
    clearTimeout(g.hold);
    if (g.drag) {
      this._drag = false;
      g.tile.classList.remove('dragging');
      if (g.e.kind === 'cover') this._setCover(g.e, g.val);
      else if (g.e.kind === 'light') { this._call(brightnessCalls(g.e, g.val)); this._optimistic(g.e.id, {on: true, brightness: g.val}); }
      else { this._call(fanSpeedCalls(g.e, g.val)); this._optimistic(g.e.id, {on: true, percentage: Math.round(g.val * 100 / g.e.speeds)}); }
      return this._haptic();
    }
    if (!g.moved && !g.held) this._toggle(g.e);
  }

  /**
   * iPhone-style rearranging, for any section: the held item follows the finger, the others slide out of its
   * way (FLIP) as it passes over them, and a long list scrolls when the finger nears its top or bottom edge.
   * Moves use the `translate` property, so they compose with the wiggle (an animated `transform`) instead of
   * replacing it: items keep wiggling while they slide.
   */
  _moveItem(g, x, y) {
    const el = g.mv, z = this._layoutInfo?.zoom || 1;   // pointer and box positions are screen pixels; `translate` is enlarged with the dashboard
    g.lx = x; g.ly = y;
    if (!g.started) {
      if (Math.abs(x - g.sx) < 6 && Math.abs(y - g.sy) < 6) return;
      g.started = true;
      this._drag = true;
      try { el.setPointerCapture(g.pid); } catch { /* pointer already gone */ }
      el.classList.add('lifting');
      const r = el.getBoundingClientRect();
      g.ox = g.sx - r.left; g.oy = g.sy - r.top;
      g.scroller = scrollerOf(el);
      if (g.scroller) g.raf = requestAnimationFrame(() => this._autoScroll(g));
    }
    const board = el.closest('[data-cards]');   // Home's cards move between columns; everything else within its own list
    const siblings = () => (board ? [...board.querySelectorAll('[data-move]')] : [...el.parentElement.children].filter(c => c.hasAttribute('data-move')));
    const others = siblings().filter(o => o !== el), now = Date.now();
    g.settling = g.settling || new Map();
    // Items still sliding into place are ignored: hit-testing them mid-slide would swap them straight back.
    const over = others.find(o => { if ((g.settling.get(o) || 0) > now) return false; const r = o.getBoundingClientRect(); return x > r.left && x < r.right && y > r.top && y < r.bottom; });
    // Below a column's last card, or in an empty one: the card goes to its end.
    const col = board && !over && [...board.children].find(c => { const r = c.getBoundingClientRect(); return x > r.left && x < r.right && y > r.top && y < r.bottom; });
    const last = col && [...col.children].filter(c => c !== el).pop(), end = col && (col !== el.parentElement || el.nextElementSibling) && (!last || y > last.getBoundingClientRect().bottom) ? col : null;
    if (over || end) {
      const all = siblings(), before = new Map(others.map(o => [o, o.getBoundingClientRect()]));
      if (end) end.append(el);
      else if (over.parentElement !== el.parentElement) { const r = over.getBoundingClientRect(); if (y < r.top + r.height / 2) over.before(el); else over.after(el); }
      else if (all.indexOf(over) < all.indexOf(el)) over.before(el); else over.after(el);
      for (const o of others) {
        const a = before.get(o), b = o.getBoundingClientRect();
        if (a.left === b.left && a.top === b.top) continue;
        if (this._profile.animations) o.animate([{translate: `${(a.left - b.left) / z}px ${(a.top - b.top) / z}px`}, {translate: '0 0'}], {duration: 220, easing: 'cubic-bezier(.2,.8,.2,1)'});
        g.settling.set(o, now + 230);
      }
      // A finger resting over an item that was sliding gets its swap once things settle.
      clearTimeout(g.recheck);
      g.recheck = setTimeout(() => { if (this._g === g) this._moveItem(g, g.lx, g.ly); }, 240);
      this._haptic();
    }
    el.style.translate = 'none';
    const r = el.getBoundingClientRect();
    el.style.translate = `${(x - g.ox - r.left) / z}px ${(y - g.oy - r.top) / z}px`;
  }

  _autoScroll(g) {
    if (!g.started || this._g !== g) return;
    const r = g.scroller.getBoundingClientRect(), edge = 56;
    const d = g.ly < r.top + edge ? -Math.ceil((r.top + edge - g.ly) / 5) : g.ly > r.bottom - edge ? Math.ceil((g.ly - r.bottom + edge) / 5) : 0;
    if (d) {
      const before = g.scroller.scrollTop;
      g.scroller.scrollTop = before + d;
      if (g.scroller.scrollTop !== before) this._moveItem(g, g.lx, g.ly);
    }
    g.raf = requestAnimationFrame(() => this._autoScroll(g));
  }

  _dropItem(g) {
    const el = g.mv;
    cancelAnimationFrame(g.raf);
    clearTimeout(g.recheck);
    if (!g.started) return;
    el.classList.remove('lifting');
    el.style.translate = '';
    this._drag = false;
    const parent = el.parentElement, section = parent.dataset.section;
    const ids = [...parent.children].filter(c => c.hasAttribute('data-move')).map(c => c.dataset.move);
    this._html = null;
    this._sheetHtml = null;
    if (section === 'shortcuts') {
      const rest = this._profile.shortcuts.filter(id => !ids.includes(id));   // ones not on screen keep their place at the end
      return this._save({shortcuts: [...ids, ...rest]});
    }
    if (section === 'home-media') return this._save(homePlayersPatch(this._profile, ids));
    if (section === 'pages') return this._save({pageOrder: ids.map(x => x.slice(5))});
    if (section?.startsWith('page:')) {
      const page = section.slice(5), lists = [...parent.parentElement.children].map(c => [...c.children].map(x => x.dataset.move));
      return this._save(pageLayoutPatch(this._profile, page, this._layoutInfo.name, lists, pageBlocks(this._ctx(), page).std));
    }
    if (section === 'home-cards') {
      const kind = homeKind(this._layoutInfo.name), lists = [...parent.parentElement.children].map(c => [...c.children].map(x => x.dataset.move.slice(5)));
      return this._save({homeLayout: {...this._profile.homeLayout, [kind]: keepHidden(kind, homeArrangement(this._profile, kind), lists)}});
    }
    if (section && section.startsWith('room:')) {
      // The room panel splits a room into Lights and Fans: the moved group takes back the places it held, so the other keeps its order.
      const room = section.slice(5), lines = arranged(this._profile, section, this._model.rooms[room]?.readings || []), all = [...roomDeviceIds({m: this._model, p: this._profile}, room, true), ...lines];
      let k = 0;
      const merged = ids.length < all.length ? all.map(id => (ids.includes(id) ? ids[k++] : id)) : ids;
      return this._save(orderPatch(this._profile, section, merged));
    }
    if (section) return this._save(orderPatch(this._profile, section, ids));
    this._render();
  }

  /** The end of a panel drag: far enough closes it (back to the panel it came from, if any), otherwise it springs back. */
  _sheetDrop(g, close) {
    if (!g.started) return;
    this._heldAt = Date.now();   // lifting the finger isn't a tap on whatever is under it
    g.sheet.classList.remove('dragging');
    if (close) { g.sheet.style.transform = ''; return this._act({dataset: {act: 'close-sheet'}}); }
    g.sheet.classList.add('settle');
    g.sheet.style.transform = '';
    setTimeout(() => g.sheet.classList.remove('settle'), 260);
  }

  _cancel() {
    const g = this._g;
    this._g = null;
    this._rise(g);
    if (g?.sheet) return this._sheetDrop(g, false);
    if (g?.mv) return this._dropItem(g);
    if (g?.hold) clearTimeout(g.hold);
    if (g?.h) { if (g.drag) { g.h.classList.remove('dragging'); this._drag = false; this._html = null; this._render(); } return; }
    g?.hs?.classList.remove('dragging');
    if (g?.cp || g?.vs) { this._drag = false; this._html = null; this._sheetHtml = null; this._render(); return; }
    g?.tile?.classList.remove('dragging');
    if (this._drag) { this._drag = false; this._html = null; this._render(); }
  }
}

if (!customElements.get('pg-dash-next')) customElements.define('pg-dash-next', PgDash);
// Test builds before 1.0 used `custom:pg-dash`; dashboards still set up that way keep working.
if (!customElements.get('pg-dash')) customElements.define('pg-dash', class extends PgDash {});
window.customCards = window.customCards || [];
if (!window.customCards.some(c => c.type === 'pg-dash-next')) window.customCards.push({type: 'pg-dash-next', name: 'PG Dash (Next)', description: 'A room-aware dashboard for wall tablets, smart displays and phones', preview: false, documentationURL: 'https://github.com/power-geek-tech/pg-dash-next'});
offerBoard();
console.info(`%c PG Dash (Next) %c v${PG_DASH_VERSION} `, 'background:#ffb340;color:#2a1a00;font-weight:700', 'background:#222;color:#fff');
})();
