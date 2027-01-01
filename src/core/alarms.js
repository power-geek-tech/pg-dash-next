// Alarms (3.0, punch list 65). A web page can't set a phone's or a tablet's own alarm clock: Android allows that only to an installed app,
// iOS not at all, and Kiosk Satellite's bridge has no way to set one (its alarms are set in its own screen, ks://alarms). So PG Dash makes
// a Home Assistant alarm: the household keeps the list (household `alarms`, so every display shows them), and each one is a Home Assistant
// automation, written by an administrator through the automation editor's own API, that rings whether or not any dashboard is open.
// It rings on HA-nnounce speakers (61), on Kiosk Satellite tablets (assist_satellite.announce), and on phones through the Home Assistant
// app (a notification on Android's alarm channel, a critical one on iPhone). Pure parts here; the popup is src/ui/alarms.js.

import {cleanVoice, voiceData} from './announce.js';
import {zDate, zDay, zMonth, zWeekday, zYear} from './zone.js';

export const ALARM_MAX = 30;
export const ALARM_PREFIX = 'pg_dash_alarm_';
const WD = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
const TIME = /^([01]\d|2[0-3]):([0-5]\d)$/;
const ids = (v, re, max = 60) => (Array.isArray(v) ? [...new Set(v.filter(x => typeof x === 'string' && re.test(x)))].slice(0, max) : []);

/** One alarm as it's kept: {id, name, time 'HH:MM', days (0 = Sunday; none = once), person, speakers, sats, phones, chime, repeat 1–5, on, voice}. */
/** A typed message's longest length; a recording's longest, in seconds. */
export const ALARM_TEXT_MAX = 300, ALARM_REC_MAX = 60;

/** A new alarm's time (GitHub #83): the time now, rounded up to the next 5 minutes, as "HH:MM" (23:58 → "00:00"). */
export const alarmStartTime = (h, m) => { const t = (h * 60 + Math.floor(m / 5) * 5 + 5) % 1440; return `${String(Math.floor(t / 60)).padStart(2, '0')}:${String(t % 60).padStart(2, '0')}`; };
/** A recording's file name, as PG Dash saves it in the media folder: pg-dash-alarm-<id>-<time>.<ext>. */
const SOUND_NAME = /^pg-dash-alarm-[a-z0-9]{1,20}-[a-z0-9]{1,12}\.(webm|ogg|m4a)$/;
export const alarmSoundName = (id, ext, now = Date.now()) => `pg-dash-alarm-${id}-${now.toString(36)}.${['webm', 'ogg', 'm4a'].includes(ext) ? ext : 'webm'}`;
/** The media-source address of a recording, for the tablets and for playing it back here. */
export const alarmSoundId = sound => `media-source://media_source/local/${sound.name}`;
/**
 * The folder Home Assistant keeps local media in, as a path HA-nnounce may read: Home Assistant allows its media folders for files
 * (allowlist_external_dirs), /media on Home Assistant OS or <config>/media elsewhere. null when there's none, so there's no recording.
 */
export function mediaDir(config) {
  const dirs = Array.isArray(config?.allowlist_external_dirs) ? config.allowlist_external_dirs.filter(d => typeof d === 'string') : [];
  return dirs.find(d => d === '/media') || dirs.find(d => /\/media\/?$/.test(d))?.replace(/\/$/, '') || null;
}
/** Is what it says ready: some text, or a recording kept or made. */
export const alarmSays = (a, hasNewRec = false) => a.say === 'time' || (a.say === 'text' ? !!a.message : !!a.sound || hasNewRec);

export function cleanAlarm(a) {
  if (!a || typeof a !== 'object' || typeof a.id !== 'string' || !/^[a-z0-9]{1,20}$/.test(a.id) || !TIME.test(a.time)) return null;
  return {
    id: a.id, name: typeof a.name === 'string' ? a.name.trim().slice(0, 40) : '', time: a.time,
    days: [...new Set((Array.isArray(a.days) ? a.days : []).filter(d => Number.isInteger(d) && d >= 0 && d <= 6))].sort(),
    person: typeof a.person === 'string' && /^person\.\w+$/.test(a.person) ? a.person : null,
    speakers: ids(a.speakers, /^media_player\.\w+$/), sats: ids(a.sats, /^assist_satellite\.\w+$/), phones: ids(a.phones, /^mobile_app_\w+$/, 20),
    chime: typeof a.chime === 'string' && /^\w{1,30}$/.test(a.chime) ? a.chime : null,
    repeat: Math.max(1, Math.min(5, Math.round(+a.repeat) || 1)), on: a.on !== false,
    voice: cleanVoice(a.voice),   // the voice its speakers read it in (3.1.0); null: HA-nnounce's house voice
    // What it says (3.1.0): 'time' (its name and the time), 'text' (typed, read out and sent to phones), or 'rec' (a recording in
    // Home Assistant's media folder, played on speakers and tablets; phones get the time). `sound` is {name, dir} of that file.
    say: ['text', 'rec'].includes(a.say) ? a.say : 'time',
    message: typeof a.message === 'string' ? a.message.replace(/\s+/g, ' ').trim().slice(0, ALARM_TEXT_MAX) : '',
    sound: a.sound && typeof a.sound === 'object' && SOUND_NAME.test(a.sound.name) && /^\/[\w./-]{1,200}$/.test(a.sound.dir) && !a.sound.dir.includes('..') ? {name: a.sound.name, dir: a.sound.dir} : null,
  };
}
export const cleanAlarms = v => (Array.isArray(v) ? v.map(cleanAlarm).filter(Boolean).filter((a, i, all) => all.findIndex(b => b.id === a.id) === i).slice(0, ALARM_MAX) : []);
export const alarmRings = a => a.speakers.length + a.sats.length + a.phones.length > 0;

/** The automation's id in Home Assistant, and its entity (found by the id Home Assistant puts in its attributes). */
export const alarmAutoId = a => `${ALARM_PREFIX}${a.id}`;
export const alarmEntity = (a, states) => Object.keys(states || {}).find(id => id.startsWith('automation.') && states[id].attributes?.id === alarmAutoId(a)) || null;
/** On or off: the automation's own state when Home Assistant has it (a one-time alarm switches itself off once it rang), else as saved. */
export function alarmOn(a, states) {
  const e = alarmEntity(a, states);
  return e ? states[e].state === 'on' : a.on;
}

/** The time in words, for the card and for what's read out: "6:30 AM", or "06:30". */
export function alarmTime(time, use24) {
  const [h, m] = time.split(':').map(Number);
  return use24 ? time : `${h % 12 || 12}:${String(m).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`;
}
/** "Weekdays", "Every day", "Sat, Sun", or "Once". */
export function alarmDays(days) {
  const s = days.join();
  if (!days.length) return 'Once';
  if (days.length === 7) return 'Every day';
  if (s === '1,2,3,4,5') return 'Weekdays';
  if (s === '0,6') return 'Weekends';
  return days.map(d => ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][d]).join(', ');
}
/** What it reads out and sends to phones: a typed message, or its name and the time. */
export const alarmMessage = (a, use24) => (a.say === 'text' && a.message ? a.message : `${a.name ? `${a.name}. ` : ''}It’s ${alarmTime(a.time, use24)}.`);

/** When it rings next (ms), or null when it's off. A one-time alarm rings at the next time it's on. */
export function nextRing(a, now, on = a.on) {
  if (!on) return null;
  const [h, m] = a.time.split(':').map(Number), base = new Date(now);
  for (let d = 0; d < 8; d++) {
    const t = zDate(zYear(base), zMonth(base), zDay(base) + d, h, m, 0, 0);
    if (+t > +now && (!a.days.length || a.days.includes(zWeekday(t)))) return +t;
  }
  return null;
}

/**
 * The automation for an alarm, in the shape the automation editor saves. Each way it rings carries on if another fails (a phone
 * that's off, a speaker that's unavailable). A one-time alarm switches its own automation off after it rang.
 */
export function alarmAutomation(a, {use24 = false} = {}) {
  const message = alarmMessage(a, use24), title = a.name || 'Alarm', ring = [];
  const rec = a.say === 'rec' && a.sound;   // a recording plays on speakers (HA-nnounce reads the file) and tablets (by its media-source address)
  if (a.speakers.length) ring.push({action: 'hannounce.announce', target: {entity_id: a.speakers}, data: {...(rec ? {file: `${a.sound.dir}/${a.sound.name}`} : {message, ...voiceData(a.voice)}), ...(a.chime ? {chime: a.chime} : {})}, continue_on_error: true});
  if (a.sats.length) ring.push({action: 'assist_satellite.announce', target: {entity_id: a.sats}, data: rec ? {media_id: alarmSoundId(a.sound)} : {message}, continue_on_error: true});
  for (const svc of a.phones) {
    ring.push({action: `notify.${svc}`, continue_on_error: true, data: {title, message, data: {
      tag: `pg-dash-alarm-${a.id}`, ttl: 0, priority: 'high', channel: 'alarm_stream',   // Android: rings on the alarm channel, even on silent
      push: {sound: {name: 'default', critical: 1, volume: 1}},                            // iPhone: a critical alert, once the app is allowed them
    }}});
  }
  const every = a.days.length && a.days.length < 7 ? {weekday: a.days.map(d => WD[d])} : {};
  return {
    alias: `PG Dash alarm: ${title} ${alarmTime(a.time, use24)}`,
    description: 'Made by PG Dash. Change or delete it in PG Dash (tap the clock, then Alarms), so every display keeps the same list.',
    mode: 'single',
    triggers: [{trigger: 'time', at: `${a.time}:00`, ...every}],
    conditions: [],
    actions: [
      ...(a.repeat > 1 ? [{repeat: {count: a.repeat, sequence: [...ring, {delay: {seconds: 30}}]}}] : ring),
      ...(a.days.length ? [] : [{action: 'automation.turn_off', target: {entity_id: '{{ this.entity_id }}'}}]),
    ],
  };
}

export const alarmSlug = s => String(s || '').toLowerCase().normalize('NFKD').replace(/[^\w\s-]/g, '').replace(/[\s-]+/g, '_').replace(/_+/g, '_').replace(/^_|_$/g, '');

/**
 * Companion app devices by their notify service's name. The app names the service from the device's original name
 * (`name`), which a rename in Home Assistant (`name_by_user`) doesn't change, so it's matched on `name` and shown by
 * the name people gave it. 3.1.0: matched `name_by_user` first, so a renamed phone got a made-up name.
 */
export function phoneNames(devices = []) {
  const out = new Map();
  for (const d of devices || []) {
    const label = d.name_by_user || d.name;
    if (!label) continue;
    if (d.name && !out.has(alarmSlug(d.name))) out.set(alarmSlug(d.name), {label, device: d});
  }
  for (const d of devices || []) if (d.name_by_user && !out.has(alarmSlug(d.name_by_user))) out.set(alarmSlug(d.name_by_user), {label: d.name_by_user, device: d});
  return out;
}

/**
 * Where an alarm can ring, found by what's there, never by names: Kiosk Satellite tablets (and any other Assist satellite that can
 * announce), and phones with the Home Assistant app (its notify.mobile_app_* actions, named from their device in the registry).
 */
const satsSeen = new WeakMap();   // states → its voice satellites (3.1.1): asked on every redraw, among thousands of entities
const satellitesIn = st => {
  let v = satsSeen.get(st);
  if (!v) satsSeen.set(st, v = Object.keys(st).filter(id => id.startsWith('assist_satellite.')));
  return v;
};

export function alarmPlaces(hass, devices = []) {
  const st = hass?.states || {};
  const sats = satellitesIn(st).filter(id => (st[id].attributes?.supported_features & 1) && st[id].state !== 'unavailable')
    .map(id => ({id, name: String(st[id].attributes.friendly_name || id).replace(/\s*assist satellite$/i, '')}));
  const named = phoneNames(devices);
  const phones = Object.keys(hass?.services?.notify || {}).filter(s => s.startsWith('mobile_app_'))
    .map(id => ({id, name: named.get(id.slice(11))?.label || id.slice(11).replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase())}));
  return {sats: sats.sort((a, b) => a.name.localeCompare(b.name)), phones: phones.sort((a, b) => a.name.localeCompare(b.name))};
}

/** What an alarm rings on, in a few words: "Kitchen Speaker + 2 more". */
export function alarmWhere(a, names) {
  const all = [...a.speakers, ...a.sats, ...a.phones].map(id => names[id] || id.split('.').pop().replace(/^mobile_app_/, '').replace(/_/g, ' '));
  return !all.length ? 'Rings nowhere yet' : all.length === 1 ? all[0] : `${all[0]} + ${all.length - 1} more`;
}

/** The household's alarms on a display's clock: everyone's, and the ones for this display's person; soonest first. */
export function alarmsComing(alarms, states, now, person) {
  return alarms.filter(a => !a.person || a.person === person).map(a => ({a, at: nextRing(a, now, alarmOn(a, states))})).filter(x => x.at).sort((x, y) => x.at - y.at);
}
