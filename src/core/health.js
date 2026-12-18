// House status for the Alerts page: devices with a low battery and devices that have gone offline.
// One issue per device and type ("battery" or "offline"), keyed `${type}|${deviceId}`, so a display can ignore
// a sensor's low battery and still hear when that sensor goes offline.
//
// (A fridge or freezer reading is shown in the display's own unit; its limits are checked in the sensor's.)
// What counts, and what doesn't (checked against the live house, 2026-12-11):
// - Offline: every main entity of the device is `unavailable` (Zigbee, Z-Wave, ESPHome, Hue, WLED, MQTT, Wi-Fi plugs…),
//   a Z-Wave node reported dead, or the device's own connectivity sensor is off. `unknown` is not offline.
// - A short grace period covers Home Assistant restarts, integration reloads and Wi-Fi blips. Battery devices outside
//   Zigbee and Z-Wave (which apply their own sleep-aware timeouts) get a long one, since they may sleep between reports.
//   A Z-Wave node that's "asleep" is normal and never counts.
// - Left out: phones and watches (the people strip covers them), TVs, speakers and cast groups (they drop off when
//   switched off; the Media page lists them), cars (they sleep, and their batteries aren't ones to replace), Bluetooth beacons, 3D printers, and the Android TV bridge's made-up batteries.
// - Low battery: a battery level at or below 20%, or a "replace battery" sensor that's on, unless it's charging.

export const HEALTH_TYPES = {offline: 'Offline', battery: 'Low battery', temp: 'Too warm', update: 'Update available', repair: 'Repair', backup: 'Backup'};
// Within a room: what's broken first, then what's worth doing.
export const TYPE_RANK = {offline: 0, battery: 1, temp: 2, update: 3, repair: 4, backup: 5};
/** Issues that belong to Home Assistant itself rather than a room: shown under a "Home Assistant" heading. */
export const SYSTEM_ROOM = 'Home Assistant';
// Fridge and freezer air: too warm for this long (a door left open briefly is normal).
export const TEMP_LIMITS = {freezer: {f: 10, c: -12}, fridge: {f: 41, c: 5}};
export const TEMP_GRACE = 20 * 60000;
// Automatic backups: a missed run is worth a mention after a few days; a failed one at once.
export const BACKUP_STALE_DAYS = 3;
export const LOW_BATTERY = 20;
export const OFFLINE_GRACE = 10 * 60000;          // restarts, reloads, a dropped connection
export const SLEEPY_GRACE = 6 * 3600000;          // battery devices that sleep between reports
const SELF_TIMEOUT = new Set(['zha', 'zwave_js']);   // these mark a sleeping device unavailable only after their own timeout
const SKIP_PLATFORMS = new Set(['mobile_app', 'ibeacon', 'private_ble_device', 'bluetooth_le_tracker', 'bluetooth_tracker',
  'cast', 'music_assistant', 'mass', 'androidtv', 'androidtv_remote', 'androidtv_ha_bridge', 'dlna_dmr', 'dlna_dms', 'upnp',
  'webostv', 'samsungtv', 'braviatv', 'roku', 'apple_tv', 'plex', 'jellyfin', 'kodi', 'spotify', 'sonos', 'heos', 'denonavr',
  'yamaha_musiccast', 'bluesound', 'linkplay', 'vizio', 'elegoo_printer', 'octoprint', 'bambu_lab', 'prusalink', 'moonraker']);
// Devices that are only a player (a TV or speaker under any integration).
const MEDIA_DOMAINS = new Set(['media_player', 'remote', 'button', 'camera']);
const OFFLINE_STATES = new Set(['unavailable']);

import {convertTemp} from './units.js';
import {vehicleDevices} from './vehicles.js';

/** The key a display ignores: one device, one kind of problem. */
export const issueKey = (type, device) => `${type}|${device}`;
export const ISSUE_KEY = /^(battery|offline|temp|update|repair|backup)\|[\w.:-]{1,160}$/;
/** A Home Assistant repair's key: `repair|<domain>.<issue id>`, kept to the characters a key allows. */
export const repairKey = r => issueKey('repair', `${r.domain}.${r.issue_id}`.replace(/[^\w.:-]/g, '_').slice(0, 160));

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
export function findHealth(ha, {exclude = [], vehicleKinds = {}, now = Date.now(), repairs = [], seen = new Map(), admin = true, temp = null} = {}) {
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

    // ── offline ──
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

    // ── low battery ──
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
      const versions = a.installed_version && a.latest_version ? `${a.installed_version} → ${a.latest_version}` : a.latest_version || '';
      out.push({...placeOf(r), key: issueKey('update', id), type: 'update', name, severity: 'warn', entity: id, since: null, reading: null,
        detail: a.in_progress ? 'Installing…' : [title && title !== name ? title : '', versions].filter(Boolean).join(' ') || 'A new version is ready'});
    } else if (id.startsWith('sensor.') && a.device_class === 'temperature') {
      const text = `${id} ${a.friendly_name || ''}`;
      const kind = /freez/i.test(text) ? 'freezer' : /fridge|refrigerat/i.test(text) ? 'fridge' : null;
      if (!kind || /target|setpoint|set_point/i.test(text)) continue;
      const v = levelOf(s.state), f = /F/.test(a.unit_of_measurement || '');
      const limit = TEMP_LIMITS[kind][f ? 'f' : 'c'];
      if (v == null || v <= limit) { seen.delete(id); continue; }
      if (!seen.has(id)) seen.set(id, now);
      if (now - seen.get(id) < TEMP_GRACE) continue;
      const show = t => `${Math.round(convertTemp(t, f ? 'F' : 'C', temp || (f ? 'F' : 'C')))}°${temp || (f ? 'F' : 'C')}`;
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
    if (!busy && tried > ok + 10 * 60000) out.push({...base, severity: 'bad', since: tried, detail: `The last automatic backup failed${ok ? ` · last good one ${days === 0 ? 'today' : `${days} day${days === 1 ? '' : 's'} ago`}` : ''}`});
    else if (!busy && ok && days >= BACKUP_STALE_DAYS) out.push({...base, severity: 'warn', since: ok, detail: `No backup for ${days} days`});
  }
  // Repairs Home Assistant suggests (Settings → Repairs). Ignored or dismissed ones are already left out.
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
export function splitIgnored(issues, ignored = []) {
  const set = new Set(ignored);
  return {active: issues.filter(i => !set.has(i.key)), ignored: issues.filter(i => set.has(i.key))};
}

/** A name and type for an ignored key, whether or not it's happening now (the device may even be gone). */
export function describeKey(key, devices = [], states = {}) {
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
