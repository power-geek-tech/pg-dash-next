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
export function findMuteSwitch({kioskName, devices = [], entities = [], states = {}}) {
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
export function micState({kiosk, kioskName, kioskChecked, devices, entities, states, pending}) {
  const off = (why, fix) => ({status: 'unavailable', entity: null, why, fix});
  // Displays without Kiosk Satellite (a browser, the Companion app) can't have it: the button isn't shown there.
  if (!kiosk) return {status: 'none', entity: null, why: '', fix: ''};
  if (!kioskName) return kioskChecked
    ? off("Kiosk Satellite didn’t say which device this is.", 'Update Kiosk Satellite to a version that reports its device name, then reload this page.')
    : {status: 'none', entity: null, why: '', fix: ''};   // still asking the app; nothing shows yet
  const entity = findMuteSwitch({kioskName, devices, entities, states});
  if (!entity) return off(`Home Assistant has no voice mute switch for “${kioskName}”.`,
    `Add this display to Home Assistant (Settings → Devices & services → ESPHome; Kiosk Satellite joins as an ESPHome device) and turn on its voice assistant in Kiosk Satellite. Its “VS Mute” switch must be enabled, and the device’s name in Home Assistant should match “${kioskName}”.`);
  const st = states[entity]?.state;
  if (st !== 'on' && st !== 'off') return {...off(`${kioskName} isn’t connected to Home Assistant right now.`,
    'Check that Kiosk Satellite is running and on the network. The button comes back when Home Assistant can reach it again.'), entity};
  // A tap shows its result at once; HA's own state wins once it moves or after a few seconds.
  const muted = pending && pending.until > Date.now() && pending.stamp === states[entity].last_updated ? pending.muted : st === 'on';
  return {status: muted ? 'muted' : 'live', entity, why: '', fix: ''};
}

/** The service call that mutes (switch on) or unmutes (switch off) the voice assistant. */
export function muteMicCalls(entity, muted) {
  return [{domain: 'switch', service: muted ? 'turn_on' : 'turn_off', data: {entity_id: entity}}];
}

/** The button's accessible label: what a tap will do. */
export function micLabel(s) {
  return s.status === 'live' ? 'Mute microphone' : s.status === 'muted' ? 'Unmute microphone' : 'Microphone unavailable';
}
