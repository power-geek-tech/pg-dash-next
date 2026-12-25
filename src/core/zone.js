// The time zone every clock, day and calendar on this display follows (3.5.0, GitHub #38): this device's, or Home Assistant's.
// '' means the device's own, and then each helper is the plain Date getter it replaces, so nothing changes or slows down there.
// In another zone the offset is looked up once per quarter hour of time (every real change of offset falls on one) and the wall
// time is read with the UTC getters, so a month of calendar days costs a handful of Intl calls, not hundreds.

export const TIME_ZONES = ['auto', 'device', 'ha'];

let ZONE = '';
let zoneParts = null;            // Intl formatter for ZONE
const zoneOffsets = new Map();   // quarter hour → offset in ms (wall − UTC)

const deviceZone = () => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch { return ''; } };

/** The zone a display follows. `choice` is profile.timeZone; 'auto' follows the Home Assistant user profile's Time zone setting. */
export function zoneFor(choice, hass) {
  const ha = hass?.config?.time_zone || '';
  const useHa = choice === 'ha' || ((choice ?? 'auto') === 'auto' && hass?.locale?.time_zone === 'server');
  return useHa ? ha : '';
}

/** Follow `tz` ('' or this device's own zone: the device). An unknown zone is ignored. Returns the zone now followed. */
export function setZone(tz) {
  tz = tz && tz !== deviceZone() ? tz : '';
  if (tz === ZONE) return ZONE;
  if (tz) {
    try { zoneParts = new Intl.DateTimeFormat('en-US', {timeZone: tz, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric'}); }
    catch { return ZONE; }
  } else zoneParts = null;
  ZONE = tz; zoneOffsets.clear();
  return ZONE;
}
/** The IANA zone followed, or '' for this device's own. */
export const shownZone = () => ZONE;

function offsetAt(ms) {
  const q = Math.floor(ms / 9e5);
  let off = zoneOffsets.get(q);
  if (off === undefined) {
    const t = q * 9e5, v = {};
    for (const x of zoneParts.formatToParts(new Date(t))) v[x.type] = +x.value;
    off = Date.UTC(v.year, v.month - 1, v.day, v.hour, v.minute, v.second) - t;
    if (zoneOffsets.size > 2000) zoneOffsets.clear();
    zoneOffsets.set(q, off);
  }
  return off;
}
const wall = d => new Date(+d + offsetAt(+d));

export const zHour = d => (ZONE ? wall(d).getUTCHours() : d.getHours());
export const zMinute = d => (ZONE ? wall(d).getUTCMinutes() : d.getMinutes());
export const zSecond = d => (ZONE ? wall(d).getUTCSeconds() : d.getSeconds());
export const zDay = d => (ZONE ? wall(d).getUTCDate() : d.getDate());
export const zWeekday = d => (ZONE ? wall(d).getUTCDay() : d.getDay());
export const zMonth = d => (ZONE ? wall(d).getUTCMonth() : d.getMonth());
export const zYear = d => (ZONE ? wall(d).getUTCFullYear() : d.getFullYear());
/** Minutes east of UTC at that moment (the opposite sign of getTimezoneOffset). */
export const zOffsetMinutes = d => (ZONE ? Math.round(offsetAt(+d) / 6e4) : -d.getTimezoneOffset());
/** Same day in the zone followed, as one comparable string (in place of toDateString()). */
export const zDayKey = d => (Number.isNaN(+d) ? 'Invalid Date' : `${zYear(d)}-${zMonth(d)}-${zDay(d)}`);

/**
 * new Date(y, m, d, h, min, s, ms) read as a wall time in the zone followed: out-of-range parts roll over the same way.
 * A wall time skipped by a change of clocks lands after it, and one that happens twice is the first, as Date does.
 */
export function zDate(y, m, d = 1, h = 0, min = 0, s = 0, ms = 0) {
  if (!ZONE) return new Date(y, m, d, h, min, s, ms);
  const t = Date.UTC(y, m, d, h, min, s, ms);
  if (Number.isNaN(t)) return new Date(NaN);
  const a = t - offsetAt(t - 864e5 / 2), b = t - offsetAt(t + 864e5 / 2);   // the offsets just before and after
  if (a === b) return new Date(a);
  const fits = x => x + offsetAt(x) === t;
  return new Date(fits(a) ? a : fits(b) ? b : Math.max(a, b));   // skipped: the later reading, which is past the gap
}

/** Midnight at the start of `d`'s day, in the zone followed. */
export const zStartOfDay = d => zDate(zYear(d), zMonth(d), zDay(d));

/** For Settings: the zone shown under each choice, by city ("Chicago"), and whether they're the same place. */
export function zoneNames(hass) {
  const city = z => String(z || '').replace(/^.*\//, '').replace(/_/g, ' ');
  const device = deviceZone(), ha = hass?.config?.time_zone || '';
  return {device: city(device), ha: city(ha), same: !ha || ha === device, server: hass?.locale?.time_zone === 'server'};
}
