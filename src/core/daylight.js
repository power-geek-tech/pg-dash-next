// The light outside, for the clock tile's sky (3.7.0, item 108): night, dawn, day or dusk, and where the sun or moon sits on its arc.
// From Home Assistant's sun.sun where there is one (its elevation for the phase, next_rising and next_setting for the arc), else
// from the hour, with sunrise at 6:30 and sunset at 19:30.
import {zHour, zMinute} from './zone.js';

const DAY = 864e5, TWILIGHT = 40 * 60e3;   // without an elevation, dawn and dusk are the 40 minutes either side of sunrise and sunset

/** The last and next sunrise and sunset around `now` (ms), from sun.sun or the hour. */
function sunTimes(sun, now) {
  const rise = Date.parse(sun?.attributes?.next_rising), set = Date.parse(sun?.attributes?.next_setting);
  if (Number.isFinite(rise) && Number.isFinite(set)) return {rise, set};
  const d = new Date(now), mins = zHour(d) * 60 + zMinute(d), at = m => now + ((m - mins + 1440) % 1440) * 60e3 - (now % 60e3);
  return {rise: at(390), set: at(1170)};
}

/**
 * {phase: 'night'|'dawn'|'day'|'dusk', sun: true while the sun is up (else the moon), f: 0 at the left horizon to 1 at the right}.
 * The sunrise or sunset already past is taken as a day before the next one.
 */
export function daylight(states, now = Date.now()) {
  const t = +now, s = states?.['sun.sun'], {rise, set} = sunTimes(s, t);
  const up = s && (s.state === 'above_horizon' || s.state === 'below_horizon') ? s.state === 'above_horizon' : set < rise;
  const from = up ? rise - DAY : set - DAY, to = up ? set : rise, f = Math.min(1, Math.max(0, (t - from) / (to - from)));
  const el = Number(s?.attributes?.elevation);
  // Nearer a sunrise (the next or the last) than a sunset: that's morning.
  const toRise = Math.min(rise - t, t - (rise - DAY)), toSet = Math.min(set - t, t - (set - DAY)), morning = toRise < toSet;
  let phase;
  if (s?.attributes?.elevation != null && Number.isFinite(el)) phase = el < -5 ? 'night' : el < 7 ? ((s.attributes.rising ?? morning) ? 'dawn' : 'dusk') : 'day';
  else phase = Math.min(toRise, toSet) < TWILIGHT ? (morning ? 'dawn' : 'dusk') : up ? 'day' : 'night';
  return {phase, sun: up, f};
}
