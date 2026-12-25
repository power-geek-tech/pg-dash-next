// The calendar ticker (3.0.0): a strip along the bottom of the dashboard with what's coming up. Off by default; never in Clock Mode.
// Profile `ticker` {on, cals}: cals null follows Up next (the calendars on for this display), or lists its own calendars.

export const TICKER_OFF = {on: false, cals: null};
export const TICKER_MAX = 20;          // events in the strip at most
export const TICKER_STEP = 8000;       // ms per event when it doesn't scroll
export const TICKER_SPEED = 40;        // px a second when it scrolls
const SHIFT = [[0, 0], [3, -1], [-2, 1], [1, 2], [-3, -2], [2, 0]];   // burn-in: a few pixels, a new place every few minutes
export const TICKER_SHIFT_EVERY = 180000;

/** A saved ticker, cleaned: anything unknown falls back to off and Same as Up next. */
export function cleanTicker(t) {
  if (!t || typeof t !== 'object') return {...TICKER_OFF};
  const cals = Array.isArray(t.cals) ? [...new Set(t.cals.filter(s => typeof s === 'string' && /^calendar\.\w+$/.test(s)))].slice(0, 12) : null;
  return {on: t.on === true, cals};
}

/** The calendars the ticker reads, or null when it reads Up next's events. */
export const tickerCals = (t, calendars = []) => (t?.cals ? t.cals.filter(id => calendars.some(c => c.id === id)) : null);

/** What the strip shows: events not over yet, soonest first, at most TICKER_MAX. */
export function tickerEvents(events, now = new Date()) {
  return (events || []).filter(e => e?.start && (e.end || e.start) > now).sort((a, b) => a.start - b.start).slice(0, TICKER_MAX);
}

/** The day word for an event: Now, Today, Tomorrow or a weekday. */
export function tickerDay(e, now = new Date()) {
  if (e.start <= now && (e.end || e.start) > now) return e.allDay ? 'Today' : 'Now';
  const day = d => zDate(zYear(d), zMonth(d), zDay(d)), diff = Math.round((day(e.start) - day(now)) / 864e5);
  return diff <= 0 ? 'Today' : diff === 1 ? 'Tomorrow' : usDate(e.start, {weekday: 'short'});
}

/** The burn-in offset in px for this moment. */
export const tickerShift = (now = Date.now()) => SHIFT[Math.floor(+now / TICKER_SHIFT_EVERY) % SHIFT.length];

/** Which event a stepping ticker shows now. */
export const tickerIndex = (n, now = Date.now()) => (n ? Math.floor(+now / TICKER_STEP) % n : 0);
import {usDate} from './time.js';
import {zDate, zDay, zMonth, zYear} from './zone.js';

