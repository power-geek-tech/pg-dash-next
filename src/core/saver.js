// Screen Saver (3.0, item 71): which screen saver a display shows, and when. Night Clock is what Clock Mode was. `profile.saver` holds
// the usual saver (`kind`), the Schedule (up to four windows, each with its own saver, which starts by itself inside it, as Clock Mode's
// own schedule did), and each saver's look. Night Clock's look stays in `profile.clock`, with Start by itself and the general choices.
// None leaves the screen to the kiosk app's own screensaver. No DOM here.
import {isUploadedPhoto} from './clock.js';
import {zHour, zMinute, zYear, zMonth, zDay} from './zone.js';

/** The screen savers: None, Night Clock (Clock Mode until 3.0) and PG Dash's own, then Custom (your photo and colors). */
export const SAVERS = ['none', 'clock', 'fruit', 'broker', 'pixel', 'custom'];
/** The savers that draw something (all but None). */
export const SHOWN_SAVERS = SAVERS.filter(k => k !== 'none');
export const SAVER_NAMES = {none: 'None', clock: 'Night Clock', fruit: 'Bitten Fruit', broker: 'Data Broker', pixel: 'Pixel Saver', custom: 'Custom'};
export const SAVER_NOTES = {none: 'PG Dash shows none · your kiosk browser’s own screensaver, if it has one', clock: 'The time in dim amber on black, for the night',
  fruit: 'Calm and minimal: thin type over soft, slowly shifting color', broker: 'Bold rounded shapes, strong color and big type',
  pixel: 'A blocky little world whose sky follows the real time of day', custom: 'Your own photo, in the colors you pick'};
export const SAVER_RULES_MAX = 4;

/** Each saver's own colors. Custom's accent colors the time's second half, the icons and the date. */
export const FRUIT_TONES = ['dawn', 'sea', 'moss', 'dusk'];
export const BROKER_TONES = ['sky', 'lime', 'coral', 'grape'];
export const CUSTOM_ACCENTS = ['snow', 'amber', 'mint', 'sky', 'rose', 'violet'];
/** The faces each saver can have, drawn in its own style. Pixel Saver's dial is its own pixel one, with no Bolt. */
export const SAVER_FACES = {fruit: ['digital', 'big', 'analog', 'character'], broker: ['digital', 'big', 'analog', 'character'], pixel: ['digital', 'big', 'analog'], custom: ['digital', 'big', 'analog', 'character']};
const DIALS = ['plain', 'numerals', 'minimal'], SIZES = ['s', 'm', 'l', 'xl'], STRENGTHS = [100, 75, 50, 25], POSES = ['tl', 'tc', 'tr', 'ml', 'c', 'mr', 'bl', 'bc', 'br'];
const sv_PHOTO_LOOKS = ['clear', 'weak', 'medium', 'strong'];
/** Each saver's look until it's changed: where its time sits suits its design. */
const LOOK_BASE = {time: true, face: 'digital', dial: 'plain', seconds: false, timeSize: 'xl', textOpacity: 100};
export const defaultLooks = () => ({fruit: {...LOOK_BASE, pos: 'bl', tone: 'dawn'}, broker: {...LOOK_BASE, pos: 'c', tone: 'sky'}, pixel: {...LOOK_BASE, pos: 'tc'},
  custom: {...LOOK_BASE, pos: 'bl', accent: 'snow', photo: null, photoLook: 'clear', video: null, videoSound: false}});

const svTime = v => typeof v === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(v);
const svPick = (list, v, d) => (list.includes(v) ? v : d);

/** A new display's choice: Data Broker, all day. A display updating to 3.0 has no `saver` yet and keeps Night Clock (fromClock()). */
export const defaultSaver = () => ({v: 2, kind: 'broker', rules: [], looks: defaultLooks()});

/**
 * An older display's saver, from its Clock Mode: Night Clock, and its old Schedule as a Schedule window for Night Clock, so it opens
 * and closes at the same times as before.
 */
export function fromClock(clock) {
  const rules = clock?.schedule && svTime(clock.from) && svTime(clock.to) ? [{from: clock.from, to: clock.to === clock.from ? clock.from : clock.to, kind: 'clock'}] : [];
  return {v: 2, kind: 'clock', rules, looks: defaultLooks()};
}

/**
 * Custom's looping video (3.1.0, GitHub #2): one this display put in Home Assistant's media folder, named for PG Dash. It's kept by
 * its media ID; the file is read when the saver opens (index.js).
 */
export const SAVER_VIDEO_MAX = 16 * 1024 * 1024;   // what Home Assistant takes in one upload
export const SAVER_VIDEO_SECONDS = 60;   // the longest loop: a short one is lighter to keep in memory and to decode
export const isSaverVideo = v => typeof v === 'string' && /^media-source:\/\/media_source\/local\/pg-dash-saver-[\w-]{1,40}\.(mp4|webm|mov|m4v)$/.test(v);
export const saverVideoName = (file, now = Date.now()) => `pg-dash-saver-${now.toString(36)}.${(/\.(mp4|webm|mov|m4v)$/i.exec(file?.name || '')?.[1] || (/webm/.test(file?.type || '') ? 'webm' : 'mp4')).toLowerCase()}`;

function cleanLook(kind, l, old) {
  const d = defaultLooks()[kind], v = l && typeof l === 'object' ? l : {};
  const out = {time: typeof v.time === 'boolean' ? v.time : d.time, face: svPick(SAVER_FACES[kind], v.face, d.face), dial: svPick(DIALS, v.dial, d.dial),
    seconds: v.seconds === true, timeSize: svPick(SIZES, v.timeSize, d.timeSize), textOpacity: svPick(STRENGTHS, +v.textOpacity, d.textOpacity), pos: svPick(POSES, v.pos, d.pos)};
  if (kind === 'fruit') { out.tone = svPick(FRUIT_TONES, v.tone ?? old?.tone, d.tone); if (!v.pos && old?.spot === 'middle') out.pos = 'c'; }   // 3.0 test builds: fruit {tone, spot}
  if (kind === 'broker') out.tone = svPick(BROKER_TONES, v.tone ?? old?.tone, d.tone);
  if (kind === 'custom') Object.assign(out, {accent: svPick(CUSTOM_ACCENTS, v.accent, d.accent), photo: isUploadedPhoto(v.photo) ? v.photo : null, photoLook: svPick(sv_PHOTO_LOOKS, v.photoLook, d.photoLook), video: isSaverVideo(v.video) ? v.video : null, videoSound: v.videoSound === true});
  return out;
}

/** Cleans the saver part of a profile. Missing (an older display): Night Clock, with its old schedule (`clock`). */
export function cleanSaver(v, clock) {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return fromClock(clock);
  const rules = (Array.isArray(v.rules) ? v.rules : []).filter(r => r && SAVERS.includes(r.kind) && svTime(r.from) && svTime(r.to) && r.from !== r.to)
    .slice(0, SAVER_RULES_MAX).map(cleanRule);
  const looks = {}, np = cleanNowPlaying(v.nowPlaying);
  for (const k of Object.keys(SAVER_FACES)) looks[k] = cleanLook(k, v.looks?.[k], v[k]);
  return {v: 2, kind: svPick(SAVERS, v.kind, 'clock'), rules, looks, ...(np.length ? {nowPlaying: np} : {})};   // saved only once chosen, so a saver from before 5.1.2 reads back as it was
}

/**
 * Now playing (5.1.2): the speakers and TVs whose track every screen saver shows while they play, chosen per display, in the order
 * chosen. None (the default, and every display saved before 5.1.2) shows nothing. Kept by entity ID, so one that's offline stays chosen.
 */
export const NOW_PLAYING_MAX = 12;
const NP_ID = /^media_player\.[a-z0-9_]{1,120}$/;
/** The chosen players, [] when none (the key is left out then). */
export const nowPlayingIds = saver => cleanNowPlaying(saver?.nowPlaying);
const cleanNowPlaying = v => (Array.isArray(v) ? [...new Set(v.filter(id => typeof id === 'string' && NP_ID.test(id)))].slice(0, NOW_PLAYING_MAX) : []);

/**
 * What the screen saver says for each chosen player that's playing now, from Home Assistant's own states (so a player this display
 * hides still shows): where it is (`where(id, name)`, "Bedroom · Sonos") and what's on, the title and the artist (or album), or the app
 * when that's all it reports. Paused, idle, off, unavailable and missing players show nothing; with none playing the list is empty.
 */
export function nowPlayingLines(ids, states, where = (id, name) => name) {
  const out = [], t = v => (typeof v === 'string' ? v.trim() : '');
  for (const id of ids || []) {
    const s = states?.[id];
    if (s?.state !== 'playing') continue;
    const a = s.attributes || {}, name = t(a.friendly_name) || id, title = t(a.media_title), app = t(a.app_name);
    const by = t(a.media_artist) || t(a.media_series_title) || t(a.media_album_name);
    out.push({id, where: where(id, name) || name, title: title || app || 'Playing', by: title && by && by.toLowerCase() !== title.toLowerCase() ? by : ''});
  }
  return out;
}

/**
 * Dated times (4.1.0): a time can hold every day (as before, and every time saved before 4.1.0), on one date, or over a range of dates,
 * either in one year or every year (Repeat yearly, for holidays, birthdays and seasons). Dates are 'YYYY-MM-DD', as a date field gives
 * them; with Repeat yearly the year is kept but not read. A switched-off time (`on: false`) stays in the list and never holds.
 * An every-day time is stored exactly as before, {from, to, kind}, so nothing changes for one.
 */
export const SAVER_WHEN = ['daily', 'date', 'range'];
const DAYS_IN = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
const leapYear = y => (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
/** A real calendar date: 2027-02-29 isn't one. */
export const svDate = v => {
  const x = typeof v === 'string' && /^(\d{4})-(\d{2})-(\d{2})$/.exec(v);
  if (!x) return false;
  const [y, m, d] = [+x[1], +x[2], +x[3]];
  return y >= 1970 && y <= 9999 && m >= 1 && m <= 12 && d >= 1 && d <= (m === 2 ? (leapYear(y) ? 29 : 28) : DAYS_IN[m - 1]);
};
function cleanRule(r) {
  const out = {from: r.from, to: r.to, kind: r.kind}, when = SAVER_WHEN.includes(r.when) ? r.when : 'daily';
  if (when !== 'daily') {
    out.when = when;
    out.start = svDate(r.start) ? r.start : null;
    if (when === 'range') out.end = svDate(r.end) ? r.end : null;
    if (r.yearly === true) out.yearly = true;
  }
  if (r.on === false) out.on = false;
  return out;
}
/** What's wrong with a dated time, in words, or '' when nothing is: a missing date, or a range that ends before it starts. */
export function ruleProblem(r) {
  if (!r?.when || r.when === 'daily') return '';
  if (!r.start) return 'Choose a date';
  if (r.when !== 'range') return '';
  if (!r.end) return 'Choose the last date';
  return !r.yearly && r.end < r.start ? 'The last date is before the first' : '';
}
const ymd = s => s.split('-').map(Number);
/** Does a time's date part hold on the calendar day [y, m, d]? Ranges count both their dates; a yearly range can run past New Year. */
export function dateHolds(r, [y, m, d]) {
  if (!r.when || r.when === 'daily') return true;
  if (ruleProblem(r)) return false;
  const [sy, sm, sd] = ymd(r.start);
  if (r.when === 'date') return r.yearly ? m === sm && d === sd : y === sy && m === sm && d === sd;
  const [ey, em, ed] = ymd(r.end);
  if (r.yearly) { const k = m * 100 + d, a = sm * 100 + sd, b = em * 100 + ed; return a <= b ? k >= a && k <= b : k >= a || k <= b; }
  const k = y * 1e4 + m * 100 + d;
  return k >= sy * 1e4 + sm * 100 + sd && k <= ey * 1e4 + em * 100 + ed;
}
/** The calendar day of `now` in the dashboard's time zone, and the day before it (calendar arithmetic, so a DST change can't skip one). */
const svToday = now => [zYear(now), zMonth(now) + 1, zDay(now)];
const svDayBefore = ([y, m, d]) => { const t = new Date(Date.UTC(y, m - 1, d - 1)); return [t.getUTCFullYear(), t.getUTCMonth() + 1, t.getUTCDate()]; };
/** Today, as a date field writes it. */
export const svTodayText = (now = new Date()) => svToday(now).map((n, i) => String(n).padStart(i ? 2 : 4, '0')).join('-');

const svMinutes = t => +t.slice(0, 2) * 60 + +t.slice(3);
/** Is `now` inside from–to? A window that ends earlier than it starts runs past midnight. */
export const inWindow = (from, to, now) => {
  const a = svMinutes(from), b = svMinutes(to), m = zHour(now) * 60 + zMinute(now);
  return a < b ? m >= a && m < b : m >= a || m < b;
};

/**
 * Does time `r` hold at `now`? Its window, on a day its dates allow. A window past midnight belongs to the day it starts: Dec 24,
 * 9 PM to 7 AM still holds at 3 AM on Dec 25, and not at 3 AM on Dec 24.
 */
export function ruleHolds(r, now = new Date()) {
  if (!r || r.on === false) return false;
  const a = svMinutes(r.from), b = svMinutes(r.to), mins = zHour(now) * 60 + zMinute(now), today = svToday(now);
  if (a < b) return mins >= a && mins < b && dateHolds(r, today);
  if (mins >= a) return dateHolds(r, today);
  return mins < b && dateHolds(r, svDayBefore(today));
}

/** The Schedule window holding this minute, if any: the first one listed that holds wins. */
export const activeRule = (saver, now = new Date()) => cleanSaver(saver).rules.find(r => ruleHolds(r, now)) || null;

/** The saver due now: the window's, else the usual one. 'none' means PG Dash shows none. */
export const saverDue = (saver, now = new Date()) => activeRule(saver, now)?.kind || cleanSaver(saver).kind;

/**
 * Clock Mode's start-and-close rules (windowStart, clockDue, holdsNative in clock.js) read `clock.schedule`, `from` and `to`. This
 * gives them the Schedule window holding now instead, so a window starts its saver by itself and closes it at its end, as Clock
 * Mode's own schedule did; a None window, and None as the usual saver, start nothing.
 */
export function saverClock(clock, saver, now = new Date()) {
  const r = activeRule(saver, now), none = saverDue(saver, now) === 'none';
  return {...clock, schedule: !!r && r.kind !== 'none', from: r?.from || clock.from, to: r?.to || clock.to, idle: none ? 0 : clock.idle};
}

/** Every saver this display uses (the usual one and the windows'), in SAVERS order, None left out. */
export const saversUsed = saver => { const s = cleanSaver(saver), on = new Set([s.kind, ...s.rules.map(r => r.kind)]); return SHOWN_SAVERS.filter(k => on.has(k)); };

/** A new window, after the last one: Night Clock overnight, unless the usual saver is Night Clock, then Data Broker by day. */
export function nextRule(saver) {
  const s = cleanSaver(saver);
  return s.kind === 'clock' ? {from: '07:00', to: '21:00', kind: 'broker'} : {from: '21:00', to: '07:00', kind: 'clock'};
}

/** The edits Settings makes, each returning the whole cleaned saver: the usual saver, a window's parts, add and remove, a look. */
export function saverPatch(saver, op, a = {}) {
  const s = cleanSaver(saver), rules = s.rules.map(r => ({...r}));
  if (op === 'kind') return cleanSaver({...s, kind: a.kind});
  if (op === 'np' && NP_ID.test(a.v || '')) { const np = nowPlayingIds(s); return cleanSaver({...s, nowPlaying: np.includes(a.v) ? np.filter(x => x !== a.v) : [...np, a.v]}); }   // 5.1.2
  if (op === 'add') return rules.length >= SAVER_RULES_MAX ? s : cleanSaver({...s, rules: [...rules, nextRule(s)]});
  if (op === 'remove') return cleanSaver({...s, rules: rules.filter((_, i) => i !== a.i)});
  if (op === 'rule' && rules[a.i] && ['from', 'to', 'kind', 'when', 'start', 'end', 'yearly', 'on'].includes(a.k)) {
    const flag = a.k === 'yearly' || a.k === 'on', v = flag ? a.v === true || a.v === 'true' : a.v;
    const r = {...rules[a.i], [a.k]: v};
    if (r.from === r.to) return s;   // an empty window: keep what was there
    if (a.k === 'when' && v !== 'daily') {   // 4.1.0: a new dated time starts on today, a range on today alone, until changed
      if (!svDate(r.start)) r.start = a.today || null;
      if (v === 'range' && !svDate(r.end)) r.end = r.start;
    }
    if (a.k === 'start' && r.when === 'range' && svDate(v) && (!svDate(r.end) || (!r.yearly && r.end < v))) r.end = v;   // the range follows a later start
    rules[a.i] = r; return cleanSaver({...s, rules});
  }
  if (op === 'move' && rules[a.i] && rules[a.i + a.by]) {   // 4.1.0: the order is the priority, so it can be changed, one step at a time
    [rules[a.i], rules[a.i + a.by]] = [rules[a.i + a.by], rules[a.i]];
    return cleanSaver({...s, rules});
  }
  if (op === 'look' && s.looks[a.saver]) {
    const v = a.k === 'textOpacity' ? +a.v : a.k === 'time' || a.k === 'seconds' || a.k === 'videoSound' ? a.v === true || a.v === 'true' : a.v;
    return cleanSaver({...s, looks: {...s.looks, [a.saver]: {...s.looks[a.saver], [a.k]: v}}});
  }
  return s;
}
