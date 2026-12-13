// Builds PG Dash's view of the house from Home Assistant: floors → rooms (areas) → devices.
// Pure function of HA data, so it is unit-tested without a browser or a live HA.
import {displayName} from './names.js';
import {personStatus} from './people.js';
import {MP} from './actions.js';
import {linkGroups} from './groups.js';

const UNAVAILABLE = new Set(['unavailable', 'unknown']);
const COLOR_MODES = new Set(['hs', 'xy', 'rgb', 'rgbw', 'rgbww', 'color_temp']);
const HUE_MODES = new Set(['hs', 'xy', 'rgb', 'rgbw', 'rgbww']);   // full color, not only shades of white
// fan supported_features bits.
export const FAN = {speed: 1, oscillate: 2, direction: 4, preset: 8};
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
export function hvacActivity(mode, a = {}) {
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
// Lights that are really a kiosk's own screen (Kiosk Satellite, Fully Kiosk, Browser Mod…) must never be
// treated as room lighting — "All off" would black out the dashboard you're standing at.
const SCREEN_LIGHT = /(_screen|_display_screen|_screen_brightness)$/;
// Door and window contacts on things that aren't doors of the house.
const NOT_HOUSE_OPENING = /fridge|freezer|refrigerator|oven|dishwasher|washer|dryer|tank|aquarium|mailbox|cabinet|drawer|holiday|halloween|switch|lid\b|_lock_|lock current/i;
// Doors that lead outside. Anything else with a door sensor is an inside door (bedrooms, closets).
const OUTSIDE_DOOR = /\b(front|back|rear|side|mud ?room|garage|porch|patio|deck|slid\w*|french|exterior|outside|basement|cellar|gate|yard|entry ?way|foyer)\b/i;
const SAFETY_CLASSES = new Set(['smoke', 'carbon_monoxide', 'gas', 'moisture']);

/** "Cellar Door Sensor Window/door is open" → "Cellar Door"; "Patio Door Contact" → "Patio Door". */
export function openingName(name) {
  return String(name).replace(/window\/door is open|current status of the door|\b(sensor|contact|opening|status)\b/gi, ' ')
    .replace(/\s+/g, ' ').trim().replace(/\b(\w+)( \1\b)+/gi, '$1') || name;
}

/** 'outside' (a way into the house), 'window', 'inside' (room doors, closets) or null (not part of the house). */
export function openingKind(id, name, deviceClass) {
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
 * @param {Record<string,string>} [opts.names] entity id → alias
 * @param {string[]} [opts.addPlayers] media players added by hand: each is shown as its own, even one that copies another or is hidden in Home Assistant
 */
export function buildModel(ha, opts = {}) {
  const exclude = new Set([...(opts.exclude || []), ...(opts.hidden || [])]);
  const aliases = opts.names || {}, added = new Set(opts.addPlayers || []);
  const devices = new Map((ha.devices || []).map(d => [d.id, d]));
  const registry = new Map((ha.entities || []).map(e => [e.entity_id, e]));
  const floors = [...(ha.floors || [])].sort((a, b) => (a.level ?? 99) - (b.level ?? 99));

  const rooms = {};
  for (const a of ha.areas || []) rooms[a.area_id] = {
    id: a.area_id, name: a.name, floor: a.floor_id || null, icon: a.icon || null,
    // Renamed areas keep their original id ("office" → "Library"); entity names often still use it.
    names: [...new Set([a.name, idToName(a.area_id), ...(a.aliases || [])])],
    lights: [], fans: [], media: [], climate: [], covers: [], locks: [], cameras: [], scenes: [], alarms: [], temperature: null, humidity: null, sources: {temperature: [], humidity: []}, offline: {temperature: [], humidity: []},
  };

  const entities = {}, shortcuts = [], deviceButtons = [], media = [], groups = [], mediaAll = [];
  const people = [], weather = [], calendars = [], readings = {}, sensors = {};
  const climates = [], cameras = [], openings = [], safety = [], alarmPanels = [], todos = [];
  const fans = [], presetSelects = [];

  for (const [id, s] of Object.entries(ha.states || {})) {
    const reg = registry.get(id) || {};
    const unlisted = !!(reg.hidden || reg.entity_category), domain = id.split('.')[0], a = s.attributes || {};
    if (exclude.has(id) || (unlisted && domain !== 'media_player')) continue;
    const device = devices.get(reg.device_id);
    const roomId = reg.area_id || device?.area_id || null;
    const room = rooms[roomId] || null;
    const name = displayName({
      friendly: a.friendly_name || id, area: room?.names, override: aliases[id],
      entityName: reg.has_entity_name ? (reg.name || '') : '',
    });
    // Buttons and scenes that were never pressed are "unknown" — that's normal, not offline.
    const stateless = domain === 'scene' || domain === 'button' || domain === 'input_button';
    // Shortcuts appear outside their room, so they keep the room in their name ("Guest Room Reading Time").
    const fullName = aliases[id] || displayName({friendly: a.friendly_name || id, entityName: reg.has_entity_name ? (reg.name || '') : ''});
    const base = {id, domain, name, fullName, room: room ? roomId : null, state: s.state, available: stateless ? s.state !== 'unavailable' : !UNAVAILABLE.has(s.state),
      platform: reg.platform || null, device: reg.device_id || null};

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
      // Speeds: from percentage_step (25 → 4 speeds); fans that can't set speed are on/off only.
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
        step: num(a.target_temp_step) || (a.temperature_unit === '°C' ? 0.5 : 1), min: num(a.min_temp) ?? 45, max: num(a.max_temp) ?? 95,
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
      item = {...base, kind: 'cover', deviceClass: a.device_class || null, position: a.current_position ?? null};
      room?.covers.push(id);
    } else if (domain === 'camera') {
      if (/_screenshot$|_screen$|_map$/.test(id)) continue;
      item = {...base, kind: 'camera', picture: a.entity_picture || null, lowRes: /low_res|_low$|_low_/.test(id), aliased: !!aliases[id]};
      cameras.push(item);
    } else if (domain === 'media_player') {
      mediaAll.push({id, name: fullName, room: base.room, platform: base.platform, available: base.available, state: s.state, hidden: unlisted});   // all of them, for Settings → Media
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
      weather.push({id, name: a.friendly_name || id, state: s.state, temperature: num(a.temperature), unit: a.temperature_unit || '°',
        forecast: !!(a.supported_features & 3), hourly: !!(a.supported_features & 2), room: roomId, device: reg.device_id || null});
      continue;
    } else if (domain === 'binary_sensor' && ['door', 'window', 'garage_door', 'opening'].includes(a.device_class)) {
      const kind = openingKind(id, a.friendly_name || id, a.device_class);
      if (!kind) continue;
      const label = aliases[id] || openingName(fullName);
      item = {...base, kind: 'opening', where: kind, name: label, fullName: label, open: s.state === 'on',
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
    } else if (domain === 'sensor' && room && (a.device_class === 'temperature' || a.device_class === 'humidity')) {
      // Room climate: skip appliance and device-internal sensors (fridge, CPU, battery…) and implausible values,
      // then use the median of what's left.
      const v = num(s.state), f = a.unit_of_measurement === '°F';
      const plausible = a.device_class === 'humidity' ? v >= 5 && v <= 95 : f ? v >= 45 && v <= 95 : v >= 7 && v <= 35;
      if (NOT_ROOM_SENSOR.test(`${id} ${a.friendly_name || ''}`)) continue;
      const ok = v != null && plausible, off = !ok && UNAVAILABLE.has(s.state);
      if (ok) (readings[`${roomId}|${a.device_class}`] ||= []).push([v, id]);
      else if (off) room.offline[a.device_class].push(id);   // a room sensor that isn't reporting
      // Each room sensor by id, for its history graph (Climate and the room panel).
      if (ok || off) sensors[id] = {id, room: roomId, kind: a.device_class, name, unit: a.unit_of_measurement || (a.device_class === 'humidity' ? '%' : '°'), value: ok ? v : null, available: ok};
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
  const doors = pickOpenings(openings, entities);
  const {players, offline, playerOf} = mergeMedia(media, entities, rooms, added);

  return {
    floors: floors.map(f => ({id: f.floor_id, name: f.name, rooms: Object.values(rooms).filter(r => r.floor === f.floor_id).map(r => r.id)})),
    unassignedRooms: Object.values(rooms).filter(r => !r.floor || !floors.some(f => f.floor_id === r.floor)).map(r => r.id),
    rooms, entities, players, offlinePlayers: offline, mediaAll: mediaAll.sort((a, b) => a.name.localeCompare(b.name)),
    sensors,    // room temperature and humidity sensors by id (the readings' sources and offline ones)
    playerOf,   // any media_player copy's id → the id of the player shown for it (saved picks survive a copy going offline)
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
  const keep = cameras.filter(c => !(c.device && kioskDevices.has(c.device)))
    .filter(c => !c.lowRes || !cameras.some(o => o !== c && o.device && o.device === c.device && !o.lowRes));
  for (const c of cameras) if (!keep.includes(c)) delete entities[c.id];
  for (const c of keep) {
    if (c.aliased) continue;
    // "Lobby Camera Medium resolution channel" → "Lobby Camera"
    c.name = c.fullName = c.fullName.replace(/\s*(medium|high|low)?\s*resolution channel|\s+(medium|high|low)$/i, '').trim() || c.fullName;
  }
  return keep.sort((a, b) => (b.available - a.available) || a.name.localeCompare(b.name));
}

/** One contact per device (a sensor can publish the same door three ways); outside doors first. */
function pickOpenings(openings, entities) {
  const rank = {outside: 0, window: 1, inside: 2};
  const seen = new Map();
  for (const o of [...openings].sort((a, b) => (b.available - a.available))) {
    const k = o.device || o.id;
    if (seen.has(k)) { delete entities[o.id]; continue; }
    seen.set(k, o);
  }
  return [...seen.values()].sort((a, b) => (rank[a.where] - rank[b.where]) || a.name.localeCompare(b.name));
}

/** Normalizes a media player's name so the same device seen through several integrations groups together. */
export function mediaKey(name) {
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

/** "Sonos|play 5" — maker's first word + model, so "SONOS"/"Sonos" and "Google Inc."/"Google" match. */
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
export function appName(app) {
  if (!app || typeof app !== 'string') return null;
  if (APP_NAMES[app]) return APP_NAMES[app];
  return /^[a-z][\w]*(\.[\w]+){2,}$/i.test(app) ? null : app;
}

const byName = entities => (x, y) => entities[x].name.localeCompare(entities[y].name);
function idToName(id) { return String(id).replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase()).replace(/ S\b/g, "'s"); }
const names = v => (Array.isArray(v) ? v.filter(x => typeof x === 'string' && x) : []);
function num(v) { const n = Number(v); return v === null || v === '' || !Number.isFinite(n) ? null : n; }
