import {zDate, zDay, zHour, zMinute, zMonth, zSecond, zYear} from './zone.js';
// Clock Mode: a dim, full-screen clock over the dashboard. It opens from the PG logo, on a schedule, or as this
// display's screensaver after a while without a tap. Pure functions here; index.js does the opening and closing.

/** Screensaver choices in seconds without a tap; 0 is off. */
export const CLOCK_IDLE = [0, 60, 120, 300, 600, 900, 1800];
export const CLOCK_MAX_ACTIONS = 4;
/** A built-in quick action: the Home room's lights off. The others are entities, as in Home's shortcuts. */
export const LIGHTS_OFF = 'pg.lights_off';
/** The Timer quick action: leaves Clock Mode and opens the Timer popup (ui/timers.js). */
export const TIMER_ACTION = 'pg.timer';
/** The schedule waits for this long without a tap before it opens, so it doesn't cover a display someone is using. */
export const SCHEDULE_QUIET_MS = 60e3;
/** Closed by hand during the schedule, Clock Mode stays away until the display has been left alone this long. */
export const SCHEDULE_RESUME_MS = 5 * 60e3;

/**
 * Screensaver and schedule are off until chosen, so a display with its own screensaver keeps it. `actions` null: automatic
 * (Lights off). `tapClose` is on unless turned off; `tapV` 1 marks a choice made since 2.39.0, when it became the default, so an
 * older off (or the old automatic null) reads as on.
 */
export function defaultClock() {
  return {idle: 0, schedule: false, from: '22:00', to: '06:00', date: true, weather: true, events: true, shift: true, dim: true, tapClose: true, tapV: 0, actions: null, photo: null, photoLook: 'clear', shiftWhat: 'both', time: true, timeSize: 'xl', textOpacity: 100, pos: 'c', face: 'digital', dial: 'plain', seconds: false};
}

/** The time's size (GitHub #2 follow-up, 3.0): a share of today's size, which is Largest. */
export const TIME_SIZES = {s: .4, m: .6, l: .8, xl: 1};
/** Clock Mode's faces (3.0, item 67): today's digital time, huge numerals, an analog dial, and the dial with Bolt the robot. */
export const CLOCK_FACES = ['digital', 'big', 'analog', 'character'];
/** The analog face's dial (3.0, item 68, shared with the Tiles clock tile): ticks and minute dots, the twelve numbers, or four marks. */
export const CLOCK_DIALS = ['plain', 'numerals', 'minimal'];
export const isDial = face => face === 'analog' || face === 'character';
/** The hands' angles in degrees from 12, for a time: the hour hand creeps with the minutes, the minute hand with the seconds. */
export function handAngles(now) {
  const s = zSecond(now), m = zMinute(now) + s / 60, h = (zHour(now) % 12) + m / 60;
  return {h: h * 30, m: m * 6, s: s * 6};
}
/** The seconds hand sweeps only when this display's motion is fully on: never with Animations off, still or reduced motion. */
export const secondsShown = (clock, motion) => isDial(clock.face) && clock.seconds === true && motion?.mode === 'on';
/** How strongly the clock's text shows, in percent: lower lets the photo through. */
export const TEXT_OPACITY = [100, 75, 50, 25];
/** Where the clock sits on the screen: a 3×3 grid, rows top, middle, bottom; 'c' is the middle, as before 3.0. */
export const CLOCK_POS = ['tl', 'tc', 'tr', 'ml', 'c', 'mr', 'bl', 'bc', 'br'];

/** A background photo uploaded to Home Assistant (2.41.0, issue 2): only its address is kept. */
export const isUploadedPhoto = v => typeof v === 'string' && /^\/api\/image\/serve\/[\w-]{1,64}\/original$/.test(v);
/** How the photo shows behind the clock: as it is, or blurred so the time stands out more. */
export const PHOTO_LOOKS = ['clear', 'weak', 'medium', 'strong'];
/**
 * Each blur's radius as a share of the photo's width (2.41.3): weak just softens it, medium about twice that, strong about two
 * thirds of 2.41.0's blur (2.5%). 'blur', saved by 2.41.0 and 2.41.1, reads as strong.
 */
export const BLUR_SHARE = {weak: .0035, medium: .008, strong: .016};
/** The blurred copy's width: about the screen's, so stretching it adds no blur of its own. */
export const BLUR_WIDTH = 1600;
/** What Reduce burn-in moves while there's a photo: the clock, the photo (a few pixels every 5 minutes), or both. */
export const SHIFT_WHAT = ['text', 'photo', 'both'];
export const PHOTO_SHIFT_MS = 5 * 60e3;
const PHOTO_STEPS = [[0, 0], [3, 2], [-2, 4], [-4, -1], [1, -4], [4, 4], [-3, -3], [2, 1]];

/** What moves to prevent burn-in. Without a photo there's only the clock to move. */
export function burnInParts(clock) {
  if (!clock.shift) return {text: false, photo: false};
  if (!clock.photo) return {text: true, photo: false};
  return {text: clock.shiftWhat !== 'photo', photo: clock.shiftWhat !== 'text'};
}

/** The photo's offset in pixels at a step: never more than 4 either way, so nobody notices, but no pixel stays lit the same. */
export const photoShiftAt = step => PHOTO_STEPS[((step % PHOTO_STEPS.length) + PHOTO_STEPS.length) % PHOTO_STEPS.length];

const isTime = v => typeof v === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(v);

/** Cleans the Clock Mode part of a profile; bad or missing values fall back to the defaults. */
export function normalizeClock(c) {
  const d = defaultClock();
  if (!c || typeof c !== 'object') return d;
  const flag = k => (typeof c[k] === 'boolean' ? c[k] : d[k]);
  return {
    idle: CLOCK_IDLE.includes(+c.idle) ? +c.idle : d.idle,
    schedule: flag('schedule'), from: isTime(c.from) ? c.from : d.from, to: isTime(c.to) ? c.to : d.to,
    date: flag('date'), weather: flag('weather'), events: flag('events'), shift: flag('shift'), dim: flag('dim'), tapClose: c.tapV === 1 && typeof c.tapClose === 'boolean' ? c.tapClose : true, tapV: c.tapV === 1 ? 1 : 0,
    photo: isUploadedPhoto(c.photo) ? c.photo : null, photoLook: c.photoLook === 'blur' ? 'strong' : PHOTO_LOOKS.includes(c.photoLook) ? c.photoLook : d.photoLook, shiftWhat: SHIFT_WHAT.includes(c.shiftWhat) ? c.shiftWhat : d.shiftWhat,
    time: flag('time'), timeSize: Object.hasOwn(TIME_SIZES, c.timeSize) ? c.timeSize : d.timeSize, textOpacity: TEXT_OPACITY.includes(+c.textOpacity) ? +c.textOpacity : d.textOpacity, pos: CLOCK_POS.includes(c.pos) ? c.pos : d.pos,
    face: CLOCK_FACES.includes(c.face) ? c.face : d.face, dial: CLOCK_DIALS.includes(c.dial) ? c.dial : d.dial, seconds: flag('seconds'),
    actions: Array.isArray(c.actions) ? [...new Set(c.actions.filter(x => x === LIGHTS_OFF || x === TIMER_ACTION || (typeof x === 'string' && /^[a-z_]+\.[\w]+$/.test(x))))].slice(0, CLOCK_MAX_ACTIONS) : null,
  };
}

/**
 * What a tap in Clock Mode does: 'close', 'reveal' (bring up the bottom row, pressing nothing) or 'press' (the row is up: the
 * tap goes to what it landed on). `inRow`: the tap is inside the bottom row, gaps and grayed-out buttons included, which never
 * closes. `ready`: the row has been up long enough to take a tap. With Tap anywhere to close, a tap outside the row closes once
 * the row is up, or straight away when the row would only hold Exit (no quick actions).
 */
/** Does a tap anywhere close Clock Mode on this display: on unless turned off. */
export const tapCloses = clock => clock.tapClose !== false;

export function clockTap({tapClose, inRow, hasActions, ready}) {
  if (tapClose && !inRow && (ready || !hasActions)) return 'close';
  return ready ? 'press' : 'reveal';
}

/** The quick actions to show: the chosen ones, or Lights off. */
export function clockActions(clock) { return clock.actions || [LIGHTS_OFF]; }

const minutesOf = t => +t.slice(0, 2) * 60 + +t.slice(3);

/**
 * When the schedule's current window started, or null outside it. A window may cross midnight (22:00–06:00: at 02:00 it
 * started yesterday). The same start and end means all day. The start is included and the end isn't.
 */
export function windowStart(clock, now = new Date()) {
  if (!clock.schedule) return null;
  const from = minutesOf(clock.from), to = minutesOf(clock.to), m = zHour(now) * 60 + zMinute(now);
  const inside = from < to ? m >= from && m < to : m >= from || m < to || from === to;
  if (!inside) return null;
  return zDate(zYear(now), zMonth(now), zDay(now) - (m < from ? 1 : 0), Math.floor(from / 60), from % 60);
}

/**
 * Should Clock Mode open by itself now? 'schedule', 'idle' or null. `quietMs` is the time since the last tap (or since
 * the display woke); `closedAt` is when someone last closed Clock Mode by hand.
 */
export function clockDue(clock, {now = new Date(), quietMs = 0, closedAt = 0} = {}) {
  const start = windowStart(clock, now);
  if (start && quietMs >= (closedAt >= +start ? SCHEDULE_RESUME_MS : SCHEDULE_QUIET_MS)) return 'schedule';
  return clock.idle && quietMs >= clock.idle * 1000 ? 'idle' : null;
}

/**
 * Should Kiosk Satellite's own screensaver wait? Only while Clock Mode is showing or is the one in charge: as this
 * display's screensaver, or during its scheduled hours. Otherwise Kiosk Satellite runs its own exactly as set there.
 */
export function holdsNative(clock, {open = false, now = new Date()} = {}) {
  return open || clock.idle > 0 || !!windowStart(clock, now);
}

// ── burn-in: once a minute the information moves a little further along a path that covers the free space ──

const SHIFT_MAX_X = 110, SHIFT_MAX_Y = 80, SHIFT_EDGE = 14;
/** How far the block can move from the middle each way and stay inside its area, clear of the edges. */
export function shiftRange(area, block) {
  const room = (a, b, max) => Math.max(0, Math.min(max, Math.floor((a - b) / 2) - SHIFT_EDGE));
  return {x: room(area.width, block.width, SHIFT_MAX_X), y: room(area.height, block.height, SHIFT_MAX_Y)};
}
/** A triangle wave from 0 to 1, to -1 and back, over `period` steps. */
const wave = (step, period) => { const t = ((step / period) % 1 + 1) % 1; return t < .25 ? 4 * t : t < .75 ? 2 - 4 * t : 4 * t - 4; };
/** The offset [x, y] at a step. The two periods share no factor, so the path crosses the whole area before it repeats. */
export function shiftAt(step, range, pos = 'c') {
  const [ax, ay] = posAnchor(pos);
  // In the middle it swings both ways; against an edge only inward, over the same distance, so it never leaves the screen.
  const go = (r, w, a) => Math.round(a ? -a * r * (w + 1) / 2 : r * w) || 0;
  return [go(range.x, wave(step, 23), ax), go(range.y, wave(step, 13), ay)];
}
/** A position's anchor on each axis: -1 the start, 0 the middle, 1 the end. */
export function posAnchor(pos) {
  const i = Math.max(0, CLOCK_POS.indexOf(pos));
  return [i % 3 - 1, Math.floor(i / 3) - 1];
}
