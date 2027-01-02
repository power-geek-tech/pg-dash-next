// Builds PG Dash's view of the house from Home Assistant: floors → rooms (areas) → devices.
// Pure function of HA data, so it is unit-tested without a browser or a live HA.
import {humidifierFrom, vacuumFrom, airvacExtras} from './airvac.js';
import {displayName} from './names.js';
import {calendarColors} from './calcolors.js';
import {personStatus} from './people.js';
import {MP} from './actions.js';
import {linkGroups} from './groups.js';
import {convertTemp, tempUnit} from './units.js';
import {vehicleDevices} from './vehicles.js';
import {carList} from './cars.js';
import {attachPtz} from './ptz.js';
import {fxResolver} from './lightfx.js';
import {sensorResolver} from './sensortiles.js';
import {laundryDevices} from './laundry.js';
import {remoteIndex, remoteFor} from './remote.js';
import {usDate} from './time.js';

const UNAVAILABLE = new Set(['unavailable', 'unknown']);
const COLOR_MODES = new Set(['hs', 'xy', 'rgb', 'rgbw', 'rgbww', 'color_temp']);
const HUE_MODES = new Set(['hs', 'xy', 'rgb', 'rgbw', 'rgbww']);   // full color, not only shades of white
// fan supported_features bits.
export const FAN = {speed: 1, oscillate: 2, direction: 4, preset: 8};
/** Helpers that are a Tiles card of their own; toggles and buttons are shortcuts too. Timers belong to Home's timers. */
const HELPER_DOMAINS = new Set(['input_number', 'input_select', 'counter', 'input_text', 'input_datetime']);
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
// Item 118, from solacedesigns/pg-dash-next: a radio station often sends one title, "Song - Artist", with the station as the artist.
// Split it so the song and artist read as they do for any other track, and keep the station's name beside it.
export function radioTrack(a) {
  const title = typeof a.media_title === 'string' ? a.media_title.trim() : '';
  const station = typeof a.media_artist === 'string' ? a.media_artist.trim() : '';
  const radio = /^(radio|channel)$/i.test(a.media_content_type || '') || /^(?:[^:]+:\/\/radio\/|radio:)/i.test(a.media_content_id || '');
  if (!radio || !title || title.toLowerCase() === station.toLowerCase()) return {};
  const spaced = [...title.matchAll(/\s+[-–—]\s+/g)].at(-1);
  if (!spaced) return {};
  const song = title.slice(0, spaced.index).trim(), artist = title.slice(spaced.index + spaced[0].length).trim();
  return song && artist ? {title: song, artist, station: station || null} : {};
}

/** Album, label and year from the player's own attributes (Music Assistant adds label and year); nothing is looked up elsewhere. */
export function mediaRelease(a) {
  const text = v => (typeof v === 'string' ? v.trim() : '');
  const label = text(a.media_record_label || a.media_label);
  const year = String(a.media_release_year || a.media_album_year || a.media_release_date || '').match(/^([12]\d{3})(?:-|$)/)?.[1] || '';
  const r = {album: text(a.media_album_name), label: label.toLowerCase() === '[no label]' ? '' : label, year};
  return r.album || r.label || r.year ? r : null;
}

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
/** Air-quality device classes (GitHub #23): a room's own sensors of these are lines in its panel, and graphs in its sensor history. */
export const AIR_CLASSES = new Set(['carbon_dioxide', 'pm25', 'pm10', 'pm1', 'volatile_organic_compounds', 'volatile_organic_compounds_parts', 'aqi', 'nitrogen_dioxide', 'ozone']);
/** What an air reading is called on its own: "CO₂ 620 ppm". */
export const AIR_SHORT = {carbon_dioxide: 'CO₂', pm25: 'PM2.5', pm10: 'PM10', pm1: 'PM1', volatile_organic_compounds: 'VOC', volatile_organic_compounds_parts: 'VOC', aqi: 'AQI', nitrogen_dioxide: 'NO₂', ozone: 'O₃'};
const NOT_ROOM_SENSOR = /fridge|freezer|refrigerator|cooler|oven|cpu|battery|processor|chip|probe|water|pool|soil|aquarium|tank|nozzle|extruder|hotend|_bed_temp|target_temp|box_temp|body_temp/i;
/** Outdoor-sounding names stay out too, unless the sensor was put in the room by itself (a helper, not a device's own reading). */
const OUTDOOR_SENSOR = /outdoor|outside|weather/i;
/**
 * A sensor's kind of climate reading: its device class, or for one without (a template helper made without one) its unit:
 * °C, °F or K is a temperature, and % with "humid" in its id or name is humidity.
 */
export function climateClass(id, a) {
  if (a.device_class) return a.device_class === 'temperature' || a.device_class === 'humidity' ? a.device_class : null;
  const u = a.unit_of_measurement;
  return u === '°C' || u === '°F' || u === 'K' ? 'temperature' : u === '%' && /humid/i.test(`${id} ${a.friendly_name || ''}`) ? 'humidity' : null;
}
// Integrations that re-publish other integrations' players under new devices.
const MEDIA_AGGREGATORS = new Set(['music_assistant', 'mass', 'androidtv_ha_bridge']);
// Lights that are really a kiosk's own screen (Kiosk Satellite, Fully Kiosk, Browser Mod…) must never be
// treated as room lighting — "All off" would black out the dashboard you're standing at.
const SCREEN_LIGHT = /(_screen|_display_screen|_screen_brightness)$/;
// A display's own screen as a switch. Only on a kiosk's device, so a projector screen's switch is still an ordinary one.
const SCREEN_SWITCH = /(_screen|_display|_screen_on|_screen_power|_screensaver|_kiosk_mode|_kiosk_lock)$/;
const KIOSK_PLATFORMS = new Set(['fully_kiosk', 'browser_mod', 'wallpanel', 'kiosk_satellite']);
// Switches that set something up rather than turn a thing on: never shown by themselves, but anyone can add one.
const SETUP_SWITCH = /\b(led|indicator|child ?lock|mute|do not disturb|motion detection|record(ing)?|privacy|auto\w*|schedule|notif\w*|firmware|update|debug|overlay|infrared|beep|buzzer|calibrat\w*|identify|vacation|eco mode|power.?on.?behaviou?r)\b/i;
// A switch on one of these is an option of that device (a camera's siren, a purifier's display), not a thing of its own.
const MAIN_DOMAINS = new Set(['light', 'fan', 'climate', 'media_player', 'camera', 'lock', 'cover', 'vacuum', 'humidifier', 'water_heater', 'lawn_mower', 'valve', 'alarm_control_panel', 'siren']);
/** cover supported_features bits. */
export const COVER = {open: 1, close: 2, position: 4, stop: 8, tiltOpen: 16, tiltClose: 32, tiltStop: 64, tiltPosition: 128};
/** Covers that are a way into the house: they belong to Security, and opening one asks first. */
const ACCESS_COVERS = new Set(['garage', 'gate', 'door']);
/** What a contact can be set to (Settings → Security): 'none' is not part of the house, such as a cabinet. */
export const CONTACT_KINDS = ['outside', 'window', 'inside', 'none'];
// Door and window contacts on things that aren't doors of the house.
const NOT_HOUSE_OPENING = /fridge|freezer|refrigerator|oven|dishwasher|washer|dryer|tank|aquarium|mailbox|cabinet|drawer|holiday|halloween|switch|lid\b|_lock_|lock current/i;
// Doors that lead outside. Anything else with a door sensor is an inside door (bedrooms, closets).
const OUTSIDE_DOOR = /\b(front|back|rear|side|mud ?room|garage|porch|patio|deck|slid\w*|french|exterior|outside|basement|cellar|gate|yard|entry ?way|foyer)\b/i;
const HOUSE_CONTACTS = new Set(['door', 'window', 'garage_door', 'opening']);
const SAFETY_CLASSES = new Set(['smoke', 'carbon_monoxide', 'gas', 'moisture']);

/** "Cellar Door Sensor Window/door is open" → "Cellar Door"; "Patio Door Contact" → "Patio Door". */
export function openingName(name) {
  return String(name).replace(/window\/door is open|current status of the door|\b(sensor|contact|opening|status)\b/gi, ' ')
    .replace(/\s+/g, ' ').trim().replace(/\b(\w+)( \1\b)+/gi, '$1') || name;
}

/** Home Assistant labels that say what a door or window sensor is on, for every display: matched by name, any case. */
export const CONTACT_LABELS = {'outside door': 'outside', 'inside door': 'inside', window: 'window', 'not a door': 'none'};

/** What an entity's labels say it's on (CONTACT_KINDS), or null. `names` maps label id → name. */
export function labelKind(labelIds, names) {
  for (const l of labelIds || []) { const k = CONTACT_LABELS[String(names.get(l) ?? l).trim().toLowerCase().replace(/[_-]+/g, ' ')]; if (k) return k; }
  return null;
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
 * @param {Record<string,string>} [opts.placed] entity id → area id (or ''): added by hand on this display, so it shows there whatever Home Assistant says
 * @param {Record<string,string>} [opts.roomSensors] "area|temperature" or "area|humidity" → the sensor chosen for that room's reading
 * @param {Record<string,string>} [opts.contactKinds] door or window sensor → what it's on (CONTACT_KINDS), instead of the guess from its name
 * @param {Record<string,string[]>} [opts.hiddenSensors] room → its sensors hidden on this display: they don't count toward the room's reading
 * @param {Record<string,object>} [opts.laundryPicks] device → {kind, status, time}: a washer's or dryer's sensors set by hand (laundry.js)
 * @param {Record<string,string>} [opts.vehicleKinds] device → 'car' or 'house', set by hand (vehicles.js)
 * @param {Record<string,string>} [opts.volumeFrom] player → the player whose volume its card shows and changes
 * @param {string[]} [opts.keep] temperature sensors to read even when Home Assistant hides them (the Inside tile's)
 * @param {{temp: ('F'|'C'|null), ha: ('F'|'C'|null)}} [opts.units] the temperature unit this display shows, and Home Assistant's
 * @param {string[]} [opts.addPlayers] media players added by hand: each is shown as its own, even one that copies another or is hidden in Home Assistant
 */
/** A room's reading chosen as None (GitHub #44): `roomSensors` value for no temperature or humidity on this display. */
export const ROOM_NO_READING = 'none';

export function buildModel(ha, opts = {}) {
  const exclude = new Set([...(opts.exclude || []), ...(opts.hidden || [])]);
  const aliases = opts.names || {}, added = new Set(opts.addPlayers || []);
  const placed = opts.placed || {}, chosenSensors = opts.roomSensors || {}, contactKinds = opts.contactKinds || {}, units = opts.units || {};
  const keep = new Set([...Object.values(chosenSensors), ...(opts.keep || [])]);
  const devices = new Map((ha.devices || []).map(d => [d.id, d]));
  const registry = new Map((ha.entities || []).map(e => [e.entity_id, e])), labelNames = new Map((ha.labels || []).map(l => [l.id, l.name]));
  const cars = vehicleDevices(ha.states || {}, ha.entities, opts.vehicleKinds), vehicles = {};
  const unseen = new Set(Object.entries(opts.hiddenSensors || {}).flatMap(([r, ids]) => ids.map(id => `${r}|${id}`)));
  const floors = [...(ha.floors || [])].sort((a, b) => (a.level ?? 99) - (b.level ?? 99));

  const rooms = {};
  for (const a of ha.areas || []) rooms[a.area_id] = {
    id: a.area_id, name: a.name, floor: a.floor_id || null, icon: a.icon || null,
    // The photo set in the area's settings in Home Assistant (/api/image/serve/…, which needs no sign-in, or an outside link).
    picture: typeof a.picture === 'string' && a.picture ? a.picture : null,
    // Renamed areas keep their original id ("office" → "Library"); entity names often still use it.
    names: [...new Set([a.name, idToName(a.area_id), ...(a.aliases || [])])],
    lights: [], fans: [], media: [], climate: [], covers: [], switches: [], appliances: [], readings: [], motion: [], locks: [], cameras: [], scenes: [], alarms: [], temperature: null, humidity: null, sources: {temperature: [], humidity: []}, offline: {temperature: [], humidity: []}, aside: {temperature: [], humidity: []}, picked: {}, air: [],
  };

  const entities = {}, shortcuts = [], deviceButtons = [], media = [], groups = [], mediaAll = [];
  const people = [], weather = [], calendars = [], readings = {}, sensors = {};
  const climates = [], cameras = [], openings = [], safety = [], alarmPanels = [], todos = [];
  const airvacs = [], fans = [], presetSelects = [], switches = [], contacts = [], extra = {}, motion = {};
  const kiosks = kioskDevices(ha.states || {}, registry), mains = mainDevices(ha.states || {}, registry);

  for (const [id, s] of Object.entries(ha.states || {})) {
    const reg = registry.get(id) || {};
    const unlisted = !!(reg.hidden || reg.entity_category), domain = id.split('.')[0], a = s.attributes || {};
    const byHand = Object.hasOwn(placed, id);   // speakers and TVs too, since 3.2.0 (Move to another room in their hold menu)
    if (exclude.has(id) || (unlisted && domain !== 'media_player' && !byHand && !keep.has(id))) continue;
    const device = devices.get(reg.device_id);
    const roomId = (byHand && rooms[placed[id]] ? placed[id] : null) || reg.area_id || device?.area_id || null;
    const room = rooms[roomId] || null;
    let name = displayName({
      friendly: a.friendly_name || id, area: room?.names, override: aliases[id],
      entityName: reg.has_entity_name ? (reg.name || '') : '',
    });
    // A thermostat's name can come out empty or generic once the room is stripped ("Living Room Thermostat" in Living Room): keep the full one.
    if (domain === 'climate' && !aliases[id] && (!name || name === id || GENERIC_CLIMATE.test(name.trim()))) {
      // A zone placeholder the integration gives every thermostat ("NativeZone", left after "Living Room" is stripped): the room's name.
      name = room?.name && /^(native\s*zone|zone\s*\d*)$/i.test((name || '').trim()) ? `${room.name} Thermostat` : climateFallbackName(a.friendly_name, device, room, id);   // "Gym HVAC" in the Gym stays "Gym HVAC" (item 188)
    }
    // Buttons and scenes that were never pressed are "unknown" — that's normal, not offline.
    const stateless = domain === 'scene' || domain === 'button' || domain === 'input_button';
    // Shortcuts appear outside their room, so they keep the room in their name ("Guest Room Reading Time").
    const fullName = aliases[id] || displayName({friendly: a.friendly_name || id, entityName: reg.has_entity_name ? (reg.name || '') : ''});
    const base = {id, domain, name, fullName, room: room ? roomId : null, state: s.state, available: stateless ? s.state !== 'unavailable' : !UNAVAILABLE.has(s.state),
      platform: reg.platform || null, device: reg.device_id || null};

    // Motion and occupancy sensors, for a room's activity (item 122): kept aside by room, nothing else changes for them.
    if (domain === 'binary_sensor' && room && !unlisted && MOTION_CLASSES.has(a.device_class)) { room.motion.push(id); motion[id] = {id, name, room: roomId}; }
    // A sensor (or, since 3.6.0, a number) added by hand is a line in its room's panel, as well as anything else it counts for. So is a room's own air-quality sensor (3.1.2).
    const air = domain === 'sensor' && AIR_CLASSES.has(a.device_class) && !unlisted && !cars.has(reg.device_id);
    if ((byHand || air) && room && ['sensor', 'binary_sensor', 'number', 'input_number'].includes(domain)) {
      extra[id] = {...base, kind: 'reading', deviceClass: a.device_class || null, ...readingText(s, units), icon: a.icon || null};
      room.readings.push(id);
    }
    if (air && room) {   // and its history graph: kind `u:<unit>`, as a car's readings are drawn
      const v = num(s.state), off = v == null && UNAVAILABLE.has(s.state);
      if (v != null || off) { sensors[id] = {id, room: roomId, kind: `u:${a.unit_of_measurement || ''}`, air: a.device_class, name, fullName, left: null, unit: a.unit_of_measurement || '', value: v, available: v != null}; room.air.push(id); }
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
        presetModes: Array.isArray(a.preset_modes) ? a.preset_modes.filter(x => typeof x === 'string' && x) : [],   // 4.1.0: the Action Menu's Fan & presets
        // Every temperature here is in Home Assistant's unit (`unit`), as it expects them back. `show` is the unit this display shows.
        unit: units.ha || 'F', show: units.temp || units.ha || 'F', pick: units.step || null,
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
        jammed: s.state === 'jammed', since: Date.parse(s.last_changed || '') || null};
      room?.locks.push(id);
    } else if (domain === 'cover') {
      item = {...base, kind: 'cover', deviceClass: a.device_class || null, position: num(a.current_position), tilt: num(a.current_tilt_position),
        features: a.supported_features ?? (COVER.open | COVER.close), access: ACCESS_COVERS.has(a.device_class), icon: a.icon || null,
        since: Date.parse(s.last_changed || '') || null};   // 219: how long a garage door has been open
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
    } else if (domain === 'humidifier' || domain === 'vacuum') {   // item 164 (GitHub #56): an appliance of its room, never touched by All off
      item = {...base, ...(domain === 'vacuum' ? vacuumFrom(s, a) : humidifierFrom(s, a)), icon: a.icon || null};
      airvacs.push(item);
      room?.appliances.push(id);
    } else if (domain === 'camera') {
      if (/_screenshot$|_screen$|_map$/.test(id)) continue;
      item = {...base, kind: 'camera', picture: a.entity_picture || null, lowRes: /low_res|_low$|_low_/.test(id), aliased: !!aliases[id]};
      cameras.push(item);
    } else if (domain === 'media_player') {
      mediaAll.push({id, name: fullName, room: base.room, platform: base.platform, available: base.available, state: s.state, hidden: unlisted});   // all of them, for Settings → Media
      if (unlisted && !added.has(id)) continue;
      item = {...base, kind: 'media', title: a.media_title || null, artist: a.media_artist || appName(a.app_name), station: null, release: mediaRelease(a), ...radioTrack(a),
        picture: a.entity_picture || null, position: num(a.media_position), duration: num(a.media_duration),
        positionAt: Date.parse(a.media_position_updated_at || '') || null, source: null,
        volume: num(a.volume_level), muted: !!a.is_volume_muted, features: a.supported_features || 0, app: appName(a.app_name),
        shuffle: a.shuffle === true, repeat: ['all', 'one'].includes(a.repeat) ? a.repeat : 'off',
        inputs: names(a.source_list), input: a.source || null, soundModes: names(a.sound_mode_list), soundMode: a.sound_mode || null, members: names(a.group_members), group: [],
        deviceClass: a.device_class || null, hardware: hardwareKey(device),
        // 5.1 Media: when its state last changed (Active players' two hours), and its config entry (which Media Favorites can share a library)
        since: Date.parse(s.last_changed || '') || null, entry: device?.primary_config_entry || (device?.config_entries?.length === 1 ? device.config_entries[0] : null)};
      media.push(item);
    } else if (domain === 'person') {
      // A person with no tracker and no location (a service account such as service_login) is never "home" or "away".
      if (!(a.device_trackers || []).length && a.latitude == null && UNAVAILABLE.has(s.state)) continue;
      people.push({...personStatus(id, ha.states, registry, opts.now || Date.now()), name: aliases[id] || a.friendly_name || id});
      continue;
    } else if (domain === 'weather') {
      // Thermostats often expose a weather entity too; prefer real forecast providers (they support forecasts).
      weather.push({id, name: a.friendly_name || id, state: s.state, temperature: convertTemp(num(a.temperature), tempUnit(a.temperature_unit) || units.ha, units.chosen), unit: a.temperature_unit || '°',
        humidity: num(a.humidity),   // item 123's airing tips
        forecast: !!(a.supported_features & 3), hourly: !!(a.supported_features & 2), room: roomId, device: reg.device_id || null});
      continue;
    } else if (domain === 'binary_sensor' && HOUSE_CONTACTS.has(a.device_class)) {
      // This display's choice wins, then a label in Home Assistant (shared by every display), then the guess from the name.
      const guess = openingKind(id, a.friendly_name || id, a.device_class), set = CONTACT_KINDS.includes(contactKinds[id]) ? contactKinds[id] : null;
      const labeled = labelKind(reg.labels, labelNames), pick = set || labeled || guess;
      const kind = pick === 'none' ? null : pick;
      const label = aliases[id] || openingName(fullName);
      contacts.push({id, name: label, room: base.room, device: base.device, available: base.available, guess, labeled, set, kind});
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
      calendars.push({id, name: a.friendly_name || id, features: a.supported_features || 0});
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
    } else if (domain === 'sensor' && climateClass(id, a)) {
      // Room climate: appliance and device-internal sensors (fridge, CPU, battery…), implausible values and ones in no room stay out of
      // the rooms' readings, with the reason in `left`. They can still be chosen for a room, or for the Inside tile.
      const v = num(s.state), kind = climateClass(id, a), unit = kind === 'temperature' ? tempUnit(a.unit_of_measurement) || units.ha : null;
      const plausible = kind === 'humidity' ? v >= 5 && v <= 95 : a.unit_of_measurement === '°F' || (unit === 'F' && a.unit_of_measurement !== '°C') ? v >= 45 && v <= 95 : v >= 7 && v <= 35;
      const left = car ? 'car' : unlisted ? 'hidden' : NOT_ROOM_SENSOR.test(`${id} ${a.friendly_name || ''}`) || (OUTDOOR_SENSOR.test(`${id} ${a.friendly_name || ''}`) && !(byHand || (reg.area_id && !reg.device_id))) ? 'name' : v != null && !plausible ? 'range' : !room ? 'room' : null;
      const off = v == null && UNAVAILABLE.has(s.state), value = kind === 'temperature' ? convertTemp(v, unit, units.temp) : v;
      const aside = unseen.has(`${roomId}|${id}`);   // hidden here: it stays in the room's list, but not in its reading
      if (!left && aside) rooms[roomId].aside[kind].push(id);
      else if (!left && v != null) (readings[`${roomId}|${kind}`] ||= []).push([value, id]);
      else if (!left && off) room.offline[kind].push(id);   // a room sensor that isn't reporting
      // Every one by id, for its history graph (Climate and the room panel) and the lists to choose from.
      if (v != null || off) sensors[id] = {id, room: base.room, kind, name, fullName, left, unit: a.unit_of_measurement || (kind === 'humidity' ? '%' : '°'), from: unit, value, available: v != null};
      continue;
    } else if (HELPER_DOMAINS.has(domain)) {
      // A number, choice list, counter, text or date helper: only a Tiles Home card shows it (3.0), to read it and (but text and dates) change it.
      const n = num(s.state), counter = domain === 'counter';
      item = {...base, kind: 'helper', value: s.state, num: domain === 'input_number' || counter ? n : null, unit: a.unit_of_measurement || '', icon: a.icon || null,
        min: num(counter ? a.minimum : a.min), max: num(counter ? a.maximum : a.max), step: num(a.step) || 1, initial: num(a.initial),
        options: domain === 'input_select' && Array.isArray(a.options) ? a.options.map(String).slice(0, 100) : [], hasDate: !!a.has_date, hasTime: !!a.has_time,
        // 4.1.0: a text helper's own rules, so its Action Menu can edit it (a password one never shows what it holds)
        ...(domain === 'input_text' ? {lenMin: num(a.min) ?? 0, lenMax: num(a.max) ?? 100, pattern: typeof a.pattern === 'string' && a.pattern ? a.pattern.slice(0, 255) : '', secret: a.mode === 'password'} : {})};
    } else if (domain === 'automation') {
      // Only for a Tiles Home card that switches it on or off (3.0). No room, no shortcut, no page: nothing else lists automations.
      item = {...base, kind: 'automation', on: s.state === 'on', icon: a.icon || null};
    } else if (SHORTCUT_DOMAINS[domain]) {
      // Buttons that belong to a device ("Restart", "Identify", "Ping") are maintenance, not shortcuts.
      const deviceButton = domain === 'button' && !!reg.device_id;
      item = {...base, kind: 'action', group: deviceButton ? 'Device buttons' : SHORTCUT_DOMAINS[domain], on: s.state === 'on', icon: a.icon || null};
      (deviceButton ? deviceButtons : shortcuts).push(id);
      // 192: a script, button or toggle helper Home Assistant puts in a room is one of that room's chips, beside its scenes.
      if (room && (!deviceButton || byHand)) room.scenes.push(id);   // 193: or put there on this display
    }
    if (item) entities[id] = item;
  }

  for (const [id, v] of Object.entries(opts.icons || {})) if (entities[id]) entities[id].pgIcon = v;   // item 147: this display's chosen icon
  // A vacuum's battery sensor and a dehumidifier's tank warning are entities of their own on the same device.
  if (airvacs.length) {
    const want = new Set(airvacs.map(x => x.device).filter(Boolean)), byDevice = new Map();
    for (const [id, s] of Object.entries(ha.states || {})) { const d = registry.get(id)?.device_id; if (want.has(d)) (byDevice.get(d) || byDevice.set(d, []).get(d)).push([id, s]); }
    for (const x of airvacs) airvacExtras(x, byDevice, ha.states);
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
    if (R && id === ROOM_NO_READING) {   // None (GitHub #44): no reading for this room on this display; its sensors stay in its history
      R.picked[kind] = id;
      R[kind] = null;
      R.offline[kind] = [];
      continue;
    }
    if (R && id.startsWith('weather.')) {   // the weather's own reading (GitHub #44), for a patio or porch; automatic again while it has none
      const w = ha.states?.[id]?.attributes || {};
      const v = kind === 'temperature' ? convertTemp(num(w.temperature), tempUnit(w.temperature_unit) || units.ha, units.temp) : num(w.humidity);
      if (v == null) continue;
      R.picked[kind] = id;
      R[kind] = v;
      continue;
    }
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
  // Item 195: a TV that can't turn itself on (Samsung's own integration, without a turn-on automation, say): another way through
  // Home Assistant, never from the browser. Another entity of the same device that can (a SmartThings player or switch), else
  // Home Assistant's Wake on LAN action with the device's network address, where that integration is set up.
  for (const e of Object.values(entities)) {
    if (e.kind !== 'media' || e.features & MP.on || !e.device) continue;
    const sib = Object.values(entities).find(x => x !== e && x.device === e.device && x.available && ((x.kind === 'media' && x.features & MP.on) || (x.domain === 'switch' && /power/i.test(`${x.id} ${x.name}`))));
    const mac = devices.get(e.device)?.mac;
    e.powerOn = sib ? {id: sib.id, domain: sib.domain} : mac && ha.wol ? {mac} : null;
    if (e.powerOn) e.features |= MP.on;
  }
  // A room renamed on this display ("area.<id>" alias). Entity names are still cleaned with the real names.
  for (const r of Object.values(rooms)) if (aliases[`area.${r.id}`]) r.name = aliases[`area.${r.id}`];
  nameClimatesApart(climates, entities, rooms, aliases);   // two thermostats both called NativeZone, say
  const cams = pickCameras(cameras, entities, devices, ha.states || {}, registry);
  for (const c of cams) if (c.room) rooms[c.room].cameras.push(c.id);
  const ptzItems = attachPtz(entities, ha.states || {}, registry, opts.ptzPresets, aliases);   // PTZ positions and patrols (ptz.js)
  const doors = pickOpenings(openings, entities, contacts);
  const {players, offline, playerOf} = mergeMedia(media, entities, rooms, added);
  for (const [id, from] of Object.entries(opts.volumeFrom || {})) {
    const e = entities[playerOf[id] || id], v = entities[playerOf[from] || from];
    if (e?.kind === 'media' && v?.kind === 'media' && e !== v) e.volumeFrom = v.id;
  }
  // A remote for each TV or streaming box that has one (remote.js, GitHub #10): the arrows, OK, Back and Home in its popup.
  const remotes = remoteIndex(registry, ha.states || {});
  for (const e of Object.values(entities)) if (e.kind === 'media') e.remote = remoteFor(e.id, registry, remotes);
  // Washers and dryers (laundry.js): their Power switch's tile shows the cycle, and comes into its room by itself.
  const laundry = laundryDevices(ha.states || {}, registry, devices, id => entities[id]?.room || null, opts.now || Date.now(), opts.laundryPicks);
  for (const a of laundry) {
    const area = devices.get(a.id)?.area_id;
    if (!a.room && rooms[area]) a.room = area;
    if (a.power && entities[a.power]?.kind === 'switch') entities[a.power].laundry = a.id;
  }

  return {
    laundry,   // washers and dryers (3.0.0)
    floors: floors.map(f => ({id: f.floor_id, name: f.name, rooms: Object.values(rooms).filter(r => r.floor === f.floor_id).map(r => r.id)})),
    unassignedRooms: Object.values(rooms).filter(r => !r.floor || !floors.some(f => f.floor_id === r.floor)).map(r => r.id),
    ptzItems,   // a PTZ camera's positions and patrols by item id (ptz.js)
    fxItem: fxResolver(entities, aliases),   // a light's effect, preset or color as a shortcut, by item id (lightfx.js)
    ...(r => ({sensorItem: r.item, sensorList: r.list}))(sensorResolver(ha.states || {}, registry, devices, rooms, {aliases, units, exclude, readingText})),   // any sensor as a tile or shortcut (item 167)
    rooms, entities, players, offlinePlayers: offline, mediaAll: mediaAll.sort((a, b) => a.name.localeCompare(b.name)),
    sensors,    // temperature and humidity sensors by id; `left` says why one isn't in its room's reading
    readings: extra,   // sensors added to a room by hand, by id
    motion,   // motion and occupancy sensors by id, with their room (item 122)
    shades: Object.values(entities).filter(e => e.kind === 'cover' && !e.access).length,   // the shades page is in the navigation only while there are some
    cars: carList(ha, cars, {exclude, names: aliases, photos: opts.carPhotos}),   // the Vehicles page: each car and what it reports (cars.js)
    vehicles,   // what belongs to a car and is left out of the house's lists, by id
    contacts,   // every door and window sensor, with what it counts as and what its name suggested
    switches: switches.sort(byName(entities)),
    playerOf,   // any media_player copy's id → the id of the player shown for it (saved picks survive a copy going offline)
    people: people.sort((x, y) => x.name.localeCompare(y.name)),
    // The best forecast source first: one with hourly forecasts, then one that isn't a thermostat's own weather
    // (ecobee and others add a weather entity to the thermostat device: daily only, fewer readings).
    weather: weather.map(w => ({...w, thermostat: !!w.device && climates.some(c => registry.get(c)?.device_id === w.device)}))
      .sort((x, y) => (y.hourly - x.hourly) || (y.forecast - x.forecast) || (x.thermostat - y.thermostat) || (!!x.room - !!y.room)),
    calendars: (cs => { const col = calendarColors(cs, opts.calColors); return cs.map(c => ({...c, color: col[c.id]})); })(calendars.sort((x, y) => x.name.localeCompare(y.name))),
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
    // "Lobby Camera Medium resolution channel" → "Lobby Camera"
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
export function wallDisplays(states, registry, devices = []) {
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
export function isOwnScreen(id, states, registry) {
  if (id.startsWith('light.')) return SCREEN_LIGHT.test(id);
  const r = registry.get(id);
  return id.startsWith('switch.') && SCREEN_SWITCH.test(id) && (KIOSK_PLATFORMS.has(r?.platform) || kioskDevices(states, registry).has(r?.device_id));
}

const MOTION_CLASSES = new Set(['motion', 'occupancy', 'presence']);
const ON_OFF_WORDS = {motion: ['Motion', 'No motion'], occupancy: ['Occupied', 'Empty'], presence: ['Present', 'Away'], moving: ['Moving', 'Still'], vibration: ['Vibration', 'Still'], sound: ['Sound', 'Quiet'],
  door: ['Open', 'Closed'], window: ['Open', 'Closed'], garage_door: ['Open', 'Closed'], opening: ['Open', 'Closed'], lock: ['Unlocked', 'Locked'], moisture: ['Wet', 'Dry'], smoke: ['Smoke', 'Clear'], gas: ['Gas', 'Clear'], carbon_monoxide: ['CO found', 'Clear'],
  battery: ['Low', 'Normal'], battery_charging: ['Charging', 'Not charging'], connectivity: ['Connected', 'Disconnected'], plug: ['Plugged in', 'Unplugged'], power: ['Power', 'No power'], running: ['Running', 'Not running'], problem: ['Problem', 'OK'],
  safety: ['Unsafe', 'Safe'], tamper: ['Tampered', 'Clear'], light: ['Light', 'Dark'], heat: ['Hot', 'Normal'], cold: ['Cold', 'Normal'], update: ['Update available', 'Up to date']};
/** A sensor's state in words: "Motion", "71.2°F", "120 W". `lit` marks a binary sensor that's on. */
export function readingText(s, units = {}) {
  const a = s.attributes || {};
  if (UNAVAILABLE.has(s.state)) return {text: s.state === 'unknown' ? 'No reading yet' : 'Offline', lit: false};
  if (String(s.entity_id || '').startsWith('binary_sensor.') || s.state === 'on' || s.state === 'off') { const on = s.state === 'on'; return {text: (ON_OFF_WORDS[a.device_class] || ['On', 'Off'])[on ? 0 : 1], lit: on}; }
  const v = num(s.state), from = climateClass(s.entity_id || '', a) === 'temperature' ? tempUnit(a.unit_of_measurement) : null;
  if (from) { const to = units.temp || from; return {text: `${Math.round(convertTemp(v, from, to) * 10) / 10}°${to}`, lit: false}; }
  if (v != null) return {text: `${Math.round(v * 100) / 100}${a.unit_of_measurement === '%' ? '%' : a.unit_of_measurement ? ` ${a.unit_of_measurement}` : ''}`, lit: false};
  return {text: cleanState(s.state, a.device_class), lit: false};
}
const cleanState = (v, cls) => {
  if (cls === 'timestamp' && Date.parse(v)) return usDate(new Date(v), {weekday: 'short', month: 'short', day: 'numeric'});
  return String(v).replace(/_/g, ' ').replace(/^\w/, c => c.toUpperCase()).slice(0, 80);
};

/** A light that counts as one: not a group, or a group standing in for bulbs that aren't in any room (GitHub #80). */
export const countsAsLight = e => !e.members || !!e.standsIn;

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
    g.standsIn = !g.members.some(m => entities[m]?.room);   // GitHub #80: bulbs in no room, so the group is counted as one light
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
    best.copies = group.map(m => ({id: m.id, platform: m.platform, features: m.features, available: m.available, members: m.members, entry: m.entry, inputs: m.inputs}));
    for (const m of group) playerOf[m.id] = best.id;
    best.room = best.room || group.find(m => m.room)?.room || null;
    // Show the playing copy's track even when a better integration is the one that's visible.
    const playing = group.find(m => m.available && MEDIA_ACTIVE.has(m.state) && m.title);
    if (playing && !MEDIA_ACTIVE.has(best.state)) Object.assign(best, {title: playing.title, artist: playing.artist, state: playing.state, source: playing.id,
      position: playing.position, duration: playing.duration, positionAt: playing.positionAt, picture: playing.picture || best.picture, since: playing.since});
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

/** A thermostat's name when stripping its room left nothing useful: its own full name, else the room, device or entity id. */
/** A thermostat name that says nothing: Thermostat, Climate, or a zone placeholder such as NativeZone or Zone 1, which some systems give every thermostat. */
const GENERIC_CLIMATE = /^(thermostat|climate|hvac|native\s*zone|zone\s*\d*)$/i;

/**
 * Thermostats that would share a name (two systems that call every zone the same thing): each takes its room's, "<room> Thermostat",
 * so the Climate page tells them apart. A name given on this display, or one with no room, stays; so do two left alike in one room.
 */
function nameClimatesApart(ids, entities, rooms, aliases) {
  const by = new Map();
  for (const id of ids) { const e = entities[id]; if (e && !aliases[id]) { const k = e.name.trim().toLowerCase(); by.set(k, [...(by.get(k) || []), e]); } }
  for (const list of by.values()) {
    if (list.length < 2) continue;
    const named = list.map(e => [e, rooms[e.room]?.name ? `${rooms[e.room].name} Thermostat` : null]);
    for (const [e, n] of named) {
      if (!n || named.filter(([, o]) => o === n).length > 1) continue;
      if (e.fullName === e.name) e.fullName = n;
      e.name = n;
    }
  }
}

export function climateFallbackName(friendly, device, room, id) {
  const clean = t => (t || '').trim();
  const generic = t => !clean(t) || GENERIC_CLIMATE.test(clean(t)) || clean(t) === id;
  if (!generic(friendly)) return clean(friendly);
  if (!generic(device?.name)) return clean(device.name);
  if (room?.name) return `${room.name} Thermostat`;
  const raw = id.split('.')[1].replace(/_/g, ' ').trim();
  return raw.replace(/\b\w/g, c => c.toUpperCase());
}
