// The stopwatch (3.1.0): one per display, kept in this browser (localStorage) so a reload doesn't lose it. Never in Home Assistant.
// {run: when it last started (ms) or null while stopped, acc: the time counted before that (ms), laps: each lap's total (ms), newest last}.

export const SW_LAPS_MAX = 99;
export const SW_KEY = 'pg-dash-stopwatch';
export const SW_EMPTY = Object.freeze({run: null, acc: 0, laps: []});

const swMs = v => (Number.isFinite(+v) && +v >= 0 ? +v : 0);

export function cleanStopwatch(v) {
  if (!v || typeof v !== 'object') return {...SW_EMPTY, laps: []};
  const run = Number.isFinite(+v.run) && +v.run > 0 ? +v.run : null;
  return {run, acc: swMs(v.acc), laps: Array.isArray(v.laps) ? v.laps.map(swMs).slice(-SW_LAPS_MAX) : []};
}

export const swElapsed = (sw, now = Date.now()) => sw.acc + (sw.run ? Math.max(0, now - sw.run) : 0);
/** Running, or stopped part way: either way it shows on the clock. */
export const swActive = sw => !!sw && (!!sw.run || sw.acc > 0);
export const swStart = (sw, now = Date.now()) => (sw.run ? sw : {...sw, run: now});
export const swPause = (sw, now = Date.now()) => (sw.run ? {...sw, run: null, acc: swElapsed(sw, now)} : sw);
export const swToggle = (sw, now = Date.now()) => (sw.run ? swPause(sw, now) : swStart(sw, now));
export const swLap = (sw, now = Date.now()) => (sw.run ? {...sw, laps: [...sw.laps, swElapsed(sw, now)].slice(-SW_LAPS_MAX)} : sw);
export const swReset = () => ({...SW_EMPTY, laps: []});

/** "4:07", "1:02:09", or with tenths "4:07.3" (the popup's big digits). */
export function swText(ms, tenths = false) {
  const t = Math.floor(Math.max(0, ms) / 100), s = Math.floor(t / 10), h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60, ss = String(s % 60).padStart(2, '0');
  return `${h ? `${h}:${String(m).padStart(2, '0')}` : m}:${ss}${tenths ? `.${t % 10}` : ''}`;
}

/** Each lap's own length, newest first: [{n, split, total}]. */
export const swSplits = sw => sw.laps.map((total, i) => ({n: i + 1, split: total - (sw.laps[i - 1] || 0), total})).reverse();
