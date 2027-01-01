// Item 178: the doorbell popup. A display that's open shows the doorbell's camera when someone rings, over whatever is showing,
// for a while, then goes back. Nothing in Home Assistant is needed for it: no automation, no helper.

/**
 * The doorbell setting of a display: on, which doorbell (null: each one), its camera (null: found), and for how long.
 * Item 243: `custom` is a sensor of the display's choice that rings as a doorbell would (a contact, a motion sensor, a button),
 * for a door without a smart doorbell, and `customCam` its camera (null: found as a doorbell's is).
 */
export const BELL_SECS = [15, 30, 60, 120];
export const BELL_DEFAULT = {on: false, id: null, cam: null, secs: 60, buttons: []};   // 243: `custom` and `customCam` only once chosen
/** Item 179: at most this many buttons under the doorbell's camera. */
export const BELL_MAX = 4;

export function cleanDoorbell(v) {
  const d = v && typeof v === 'object' ? v : {};
  const id = s => (typeof s === 'string' && /^[a-z_]+\.[\w]+$/.test(s) ? s : null);
  const buttons = [...new Set((Array.isArray(d.buttons) ? d.buttons : []).filter(x => id(x)))].slice(0, BELL_MAX);
  const custom = id(d.custom) && /^(binary_sensor|event)\./.test(d.custom) ? d.custom : null;
  return {on: d.on === true, id: id(d.id), cam: id(d.cam), secs: BELL_SECS.includes(d.secs) ? d.secs : 60, buttons, ...(custom ? {custom, customCam: id(d.customCam)} : {})};
}

// GitHub #70: the Aarlo custom integration (hass-aarlo) gives its ding sensor no device class. It is the only one of its
// sensors with `chimes_silenced`, whatever the language or the name, so that and the integration (or its attribution) find it.
const isAarloDing = (id, a, r) => id.startsWith('binary_sensor.') && !a.device_class && 'chimes_silenced' in a
  && (r?.platform === 'aarlo' || /arlo\.com/i.test(String(a.attribution || '')));
// Item 243: Reolink's doorbells ring on a Visitor sensor with no device class either; its translation key is the same in every language.
const isReolinkVisitor = (id, a, r) => id.startsWith('binary_sensor.') && !a.device_class && r?.platform === 'reolink' && r?.translation_key === 'visitor';
const isBell = (id, s, r) => !!s?.attributes && ((s.attributes.device_class === 'doorbell' && (id.startsWith('event.') || id.startsWith('binary_sensor.')))
  || isAarloDing(id, s.attributes, r) || isReolinkVisitor(id, s.attributes, r));

/** Every doorbell Home Assistant has: an `event` or `binary_sensor` with device_class doorbell (a motion event never is one), Aarlo's ding and Reolink's Visitor. */
export function doorbells(states = {}, registry = new Map()) {
  return Object.keys(states).filter(id => isBell(id, states[id], registry.get?.(id))).sort().map(id => {
    const r = registry.get?.(id) || {};
    return {id, name: states[id].attributes.friendly_name || id, device: r.device_id || null, area: r.area_id || null};
  });
}

/**
 * The camera for a doorbell: the display's choice, else a camera of the same device (the first that works), else one in the
 * same room, else none. `cams` are the model's cameras ({id, device, room, available}); `areaOf` turns a device into its area.
 */
export function bellCamera(bell, cams = [], {chosen = null, areaOf = () => null} = {}) {
  if (chosen && cams.some(c => c.id === chosen)) return chosen;
  const ok = list => (list.find(c => c.available) || list[0])?.id || null;
  const same = bell.device ? cams.filter(c => c.device === bell.device) : [];
  if (same.length) return ok(same);
  const area = bell.area || areaOf(bell.device);
  return area ? ok(cams.filter(c => c.room === area)) : null;
}

/**
 * Did this doorbell ring between two updates? An event entity rings with every new state (its time), so a second ring
 * counts too; never on first sight, after being unavailable, or for an event type that isn't a ring. A binary sensor rings
 * when it goes from off to on.
 */
export function rang(id, before, after, now = Date.now()) {
  const a = before?.[id], b = after?.[id];
  if (!a || !b || a === b || a.state === b.state) return false;
  if (['unavailable', 'unknown'].includes(b.state)) return false;
  if (id.startsWith('binary_sensor.')) return a.state === 'off' && b.state === 'on';
  // An event's state is the time it happened: back from unavailable (a restart) it's the last ring again, not a new one.
  if (a.state === 'unavailable') return false;   // never rung yet ('unknown') still counts
  const at = Date.parse(b.state);
  if (Number.isFinite(at) && now - at > 60000) return false;
  const type = String(b.attributes?.event_type || 'ring').toLowerCase();
  return !/motion|person|vehicle|animal|package/.test(type);
}

/** Which doorbells this display rings for: the one chosen, else all of them. */
export const watchedBells = (setting, bells) => (!setting?.on ? [] : setting.id ? bells.filter(b => b.id === setting.id) : bells);

// Item 243: the sensors a display can choose as its custom doorbell, by kind. A contact (a door, or a button wired to a contact
// input such as a Shelly's), a motion or presence sensor, a button's event, or any other on/off sensor with no device class.
// Diagnostic and configuration entities are left out, and so is what is already a doorbell.
const CUSTOM_KINDS = [
  ['contact', 'Contacts', (id, dc) => id.startsWith('binary_sensor.') && ['door', 'window', 'opening', 'garage_door'].includes(dc)],
  ['motion', 'Motion', (id, dc) => id.startsWith('binary_sensor.') && ['motion', 'occupancy', 'presence', 'moving'].includes(dc)],
  ['button', 'Buttons', (id, dc) => id.startsWith('event.') && dc === 'button'],
  ['other', 'Other sensors', (id, dc) => id.startsWith('binary_sensor.') && !dc],
];
/** The custom doorbell's choices, grouped: [{kind, title, items: [{id, name}]}], empty groups left out, each sorted by name. */
export function customBellChoices(states = {}, registry = new Map()) {
  const bells = new Set(doorbells(states, registry).map(b => b.id));
  const groups = CUSTOM_KINDS.map(([kind, title]) => ({kind, title, items: []}));
  for (const id of Object.keys(states)) {
    const s = states[id], r = registry.get?.(id);
    if (!s?.attributes || bells.has(id) || r?.entity_category || r?.hidden) continue;
    const i = CUSTOM_KINDS.findIndex(k => k[2](id, s.attributes.device_class || null));
    if (i >= 0) groups[i].items.push({id, name: s.attributes.friendly_name || id});
  }
  for (const g of groups) g.items.sort((a, b) => a.name.localeCompare(b.name) || a.id.localeCompare(b.id));
  return groups.filter(g => g.items.length);
}

/** The display's custom doorbell as a doorbell ({id, name, device, area, custom: true}), or null when none is set or it's gone. */
export function customBell(setting, states = {}, registry = new Map()) {
  const id = setting?.custom;
  if (!id || !states[id]) return null;
  const r = registry.get?.(id) || {};
  return {id, name: states[id].attributes?.friendly_name || id, device: r.device_id || null, area: r.area_id || null, custom: true};
}

/** Every doorbell this display rings for: the smart ones it watches, then its custom one. */
export function ringingBells(setting, states = {}, registry = new Map()) {
  if (!setting?.on) return [];
  const list = watchedBells(setting, doorbells(states, registry)), own = customBell(setting, states, registry);
  return own && !list.some(b => b.id === own.id) ? [...list, own] : list;
}

/** The camera chosen for a doorbell on this display: the custom doorbell's own choice, else the smart doorbells' one. */
export const chosenBellCam = (setting, bell) => (bell?.custom ? setting?.customCam : setting?.cam) || null;
