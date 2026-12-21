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
  return {idle: 0, schedule: false, from: '22:00', to: '06:00', date: true, weather: true, events: true, shift: true, dim: true, tapClose: true, tapV: 0, actions: null, photo: null, photoLook: 'clear', shiftWhat: 'both'};
}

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
  const from = minutesOf(clock.from), to = minutesOf(clock.to), m = now.getHours() * 60 + now.getMinutes();
  const inside = from < to ? m >= from && m < to : m >= from || m < to || from === to;
  if (!inside) return null;
  return new Date(now.getFullYear(), now.getMonth(), now.getDate() - (m < from ? 1 : 0), Math.floor(from / 60), from % 60);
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
export function shiftAt(step, range) {
  return [Math.round(range.x * wave(step, 23)) || 0, Math.round(range.y * wave(step, 13)) || 0];
}
