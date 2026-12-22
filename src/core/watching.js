// Watching (3.0): things that finish — a washer, a dryer, a dishwasher, a timer. Running, each is a countdown pill on the clock; done, it
// comes forward until someone taps Got it, which clears it on every display (the household record's `watchCleared`, with the cycle that
// was cleared, so the next load still shows). No DOM here.
import {timerLeft, leftText} from './timers.js';

const WATCH_CLEARED_MAX = 60;

/** The household's cleared cycles as saved: {key: finish time}. Old entries are pruned when a new one is added. */
export function cleanWatchCleared(v) {
  const out = {};
  for (const [k, t] of Object.entries(v && typeof v === 'object' && !Array.isArray(v) ? v : {})) if (/^[\w.:-]{1,120}$/.test(k) && Number.isFinite(+t)) out[k] = +t;
  return Object.fromEntries(Object.entries(out).sort((a, b) => b[1] - a[1]).slice(0, WATCH_CLEARED_MAX));
}

/** Which appliances this display watches: `p.watch` null is all of them; a list names the devices. */
export const watches = (p, id) => !Array.isArray(p?.watch) || p.watch.includes(id);

const minsText = ms => { const s = Math.max(0, Math.round(ms / 1000)); return s < 3600 ? `${Math.max(1, Math.round(s / 60))} min` : `${Math.floor(s / 3600)} h ${Math.floor(s / 60) % 60} min`; };

/**
 * What's being watched now, newest done first: {key, card, id, name, icon, state 'running' | 'paused' | 'done' | 'idle', text, sub, endsAt,
 * part (0–1 or null), open (the action a tap runs)}. `all` keeps idle ones too, for a tile of its own.
 */
export function watchingNow(ctx, all = false) {
  const now = +ctx.now, cleared = ctx.watchCleared || {}, out = [];
  for (const a of ctx.m?.laundry || []) {
    if (!watches(ctx.p, a.id)) continue;
    const key = `wash.${a.id}`, done = a.phase === 'finished', gone = done && cleared[key] != null && cleared[key] === (a.since || 0);
    const state = done ? (gone ? 'idle' : 'done') : a.phase === 'running' ? 'running' : a.phase === 'paused' ? 'paused' : 'idle';
    if (state === 'idle' && !all) continue;
    const left = a.endsAt ? a.endsAt - now : null;
    out.push({key, card: key, id: a.status, name: a.name, icon: a.kind === 'dryer' ? 'dryer' : 'washer', state, endsAt: state === 'running' ? a.endsAt : null, at: a.since || 0,
      text: state === 'done' ? 'Done' : state === 'idle' ? 'Not running' : left != null && left > 0 ? (left < 3600e3 ? leftText(left / 1000) : minsText(left)) : a.label,
      sub: state === 'done' ? (a.since ? (now - a.since < 6e4 ? 'Just now' : `${minsText(now - a.since)} ago`) : '') : state === 'idle' ? 'Shows up here when it starts' : state === 'paused' ? 'Paused' : a.label,
      part: null, open: 'laundry-open'});
  }
  for (const t of ctx.timers || []) {
    const key = `timer.${t.src}.${t.id}`, state = t.state === 'ringing' ? 'done' : t.state;
    out.push({key, card: 'timers', id: t.id, name: t.name || 'Timer', icon: 'clock', state, endsAt: t.state === 'running' ? t.endsAt : null, at: t.endsAt || now,
      text: state === 'done' ? 'Done' : leftText(timerLeft(t, now)), sub: state === 'paused' ? 'Paused' : '', part: t.duration ? Math.min(1, 1 - timerLeft(t, now) / t.duration) : null, open: 'timer-open'});
  }
  return out.sort((x, y) => (x.state === 'done') - (y.state === 'done') || 0).sort((x, y) => (y.state === 'done' && x.state === 'done' ? y.at - x.at : 0));
}

/** Got it: the household patch that clears this cycle on every display. */
export function watchClearPatch(household, w) {
  return {watchCleared: cleanWatchCleared({...(household?.watchCleared || {}), [w.key]: w.at})};
}
