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
export function phoneTracker(person, states, registry) {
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
  // Also by the Companion app's standard names (device_tracker.<phone> → sensor.<phone>_…), so a sensor enabled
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
export function personStatus(id, states, registry = new Map(), now = Date.now()) {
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
    if (SHUTDOWN.test(trig)) Object.assign(phone, {status: 'offline', reason: 'The phone’s last update said it was shutting down'});
    else if (level != null && !phone.charging && (level <= 0 || (level <= 3 && now - seenAt(p.battery) > QUIET_LOW_BATTERY_MS)))
      Object.assign(phone, {status: 'offline', guess: true, reason: `The phone’s battery may have run out: its last reading was ${Math.round(level)}%`});
    else if (tracker.state === 'unknown') Object.assign(phone, {status: 'unknown', reason: 'Phone hasn’t reported a location'});
    else if (!phone.charging && p.newest && now - p.newest > SILENT_MS) Object.assign(phone, {status: 'unknown', reason: 'Phone hasn’t reported in over a day'});
  }

  const ring = phone.status === 'offline' ? 'offline' : !where || phone.status === 'unknown' ? 'unknown' : s.state === 'home' ? 'home' : 'away';
  const label = `${where || 'Location unknown'}${phone.status === 'offline' ? (phone.guess ? ' · phone may be off' : ' · phone offline') : phone.status === 'unknown' && where ? ' · phone status unknown' : ''}`;
  return {
    id, name: a.friendly_name || id, state: s?.state || 'unknown', home: s?.state === 'home', where, picture: a.entity_picture || null,
    location: lat != null && lon != null ? {lat, lon, accuracy: pnum(a.gps_accuracy)} : null,
    changed: Date.parse(s?.last_changed || '') || null, phone, ring, label,
  };
}
