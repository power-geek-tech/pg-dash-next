// Screen Saver (3.0, item 71): which screen saver a display shows, and when. Night Clock is what Clock Mode was. `profile.saver` holds
// the usual saver (`kind`), the Schedule (up to four windows, each with its own saver, which starts by itself inside it, as Clock Mode's
// own schedule did), and each saver's look. Night Clock's look stays in `profile.clock`, with Start by itself and the general choices.
// None leaves the screen to the kiosk app's own screensaver. No DOM here.
import {isUploadedPhoto} from './clock.js';
import {zHour, zMinute} from './zone.js';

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
    .slice(0, SAVER_RULES_MAX).map(r => ({from: r.from, to: r.to, kind: r.kind}));
  const looks = {};
  for (const k of Object.keys(SAVER_FACES)) looks[k] = cleanLook(k, v.looks?.[k], v[k]);
  return {v: 2, kind: svPick(SAVERS, v.kind, 'clock'), rules, looks};
}

const svMinutes = t => +t.slice(0, 2) * 60 + +t.slice(3);
/** Is `now` inside from–to? A window that ends earlier than it starts runs past midnight. */
export const inWindow = (from, to, now) => {
  const a = svMinutes(from), b = svMinutes(to), m = zHour(now) * 60 + zMinute(now);
  return a < b ? m >= a && m < b : m >= a || m < b;
};

/** The Schedule window holding this minute, if any: the first one listed wins. */
export const activeRule = (saver, now = new Date()) => cleanSaver(saver).rules.find(r => inWindow(r.from, r.to, now)) || null;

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
  if (op === 'add') return rules.length >= SAVER_RULES_MAX ? s : cleanSaver({...s, rules: [...rules, nextRule(s)]});
  if (op === 'remove') return cleanSaver({...s, rules: rules.filter((_, i) => i !== a.i)});
  if (op === 'rule' && rules[a.i] && ['from', 'to', 'kind'].includes(a.k)) {
    const r = {...rules[a.i], [a.k]: a.v};
    if (r.from === r.to) return s;   // an empty window: keep what was there
    rules[a.i] = r; return cleanSaver({...s, rules});
  }
  if (op === 'look' && s.looks[a.saver]) {
    const v = a.k === 'textOpacity' ? +a.v : a.k === 'time' || a.k === 'seconds' || a.k === 'videoSound' ? a.v === true || a.v === 'true' : a.v;
    return cleanSaver({...s, looks: {...s.looks, [a.saver]: {...s.looks[a.saver], [a.k]: v}}});
  }
  return s;
}
