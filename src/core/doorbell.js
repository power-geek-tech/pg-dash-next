// Item 178: the doorbell popup. A display that's open shows the doorbell's camera when someone rings, over whatever is showing,
// for a while, then goes back. Nothing in Home Assistant is needed for it: no automation, no helper.

/** The doorbell setting of a display: on, which doorbell (null: each one), its camera (null: found), and for how long. */
export const BELL_SECS = [15, 30, 60, 120];
export const BELL_DEFAULT = {on: false, id: null, cam: null, secs: 60, buttons: []};
/** Item 179: at most this many buttons under the doorbell's camera. */
export const BELL_MAX = 4;

export function cleanDoorbell(v) {
  const d = v && typeof v === 'object' ? v : {};
  const id = s => (typeof s === 'string' && /^[a-z_]+\.[\w]+$/.test(s) ? s : null);
  const buttons = [...new Set((Array.isArray(d.buttons) ? d.buttons : []).filter(x => id(x)))].slice(0, BELL_MAX);
  return {on: d.on === true, id: id(d.id), cam: id(d.cam), secs: BELL_SECS.includes(d.secs) ? d.secs : 60, buttons};
}

// GitHub #70: the Aarlo custom integration (hass-aarlo) gives its ding sensor no device class. It is the only one of its
// sensors with `chimes_silenced`, whatever the language or the name, so that and the integration (or its attribution) find it.
const isAarloDing = (id, a, r) => id.startsWith('binary_sensor.') && !a.device_class && 'chimes_silenced' in a
  && (r?.platform === 'aarlo' || /arlo\.com/i.test(String(a.attribution || '')));
const isBell = (id, s, r) => !!s?.attributes && ((s.attributes.device_class === 'doorbell' && (id.startsWith('event.') || id.startsWith('binary_sensor.')))
  || isAarloDing(id, s.attributes, r));

/** Every doorbell Home Assistant has: an `event` or `binary_sensor` with device_class doorbell (a motion event never is one), and Aarlo's ding. */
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
