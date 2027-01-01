// Timers: Home Assistant's timer.* helpers, and on a Kiosk Satellite display, the kiosk's own timers (window.kioskSatellite:
// getTimers(), startTimer(), controlTimer(); they ring on the kiosk and include voice timers). One shape for both, so Home and
// Clock Mode show them the same way. Pure functions, so they can be tested without a browser.

/** The presets the Timer popup offers, in minutes. */
export const TIMER_PRESETS = [1, 5, 10, 15, 30, 60];

/** "0:05:00" (Home Assistant's form) → 300 seconds; a number of seconds passes through. */
export function durationSeconds(v) {
  if (typeof v === 'number') return Math.max(0, v);
  const parts = String(v ?? '').split(':').map(Number);
  if (!parts.length || parts.some(n => !Number.isFinite(n))) return 0;
  return parts.reduce((n, x) => n * 60 + x, 0);
}
/** 300 → "00:05:00", for timer.start's duration. */
export function hms(sec) {
  const s = Math.max(0, Math.round(sec)), pad = n => String(n).padStart(2, '0');
  return `${pad(Math.floor(s / 3600))}:${pad(Math.floor(s / 60) % 60)}:${pad(s % 60)}`;
}

/**
 * Every timer to show: {id, src: 'ha' | 'ks', name, state: 'running' | 'paused' | 'ringing', endsAt (ms, running only),
 * left (seconds, when not running), duration (seconds), canEdit}. Kiosk timers first (the ringing ones lead), then the
 * helpers that are active or paused. `ks` is getTimers()'s result ({timers: [...]}) or null.
 */
const timersSeen = new WeakMap();   // states → its timer helpers (3.1.1): the list is made on every redraw, from thousands of entities
const timersIn = states => {
  let v = timersSeen.get(states);
  if (!v) timersSeen.set(states, v = Object.entries(states).filter(([id]) => id.startsWith('timer.')));
  return v;
};

export function timerList(states = {}, ks = null, now = Date.now(), hidden = null) {
  const out = [];
  for (const t of ks?.timers || []) {
    if (!t || t.id == null) continue;
    const state = t.finished ? 'ringing' : t.endsAt ? 'running' : 'paused';
    out.push({id: String(t.id), src: 'ks', name: t.name || 'Timer', state, endsAt: state === 'running' ? +t.endsAt : null,
      left: state === 'running' ? null : Math.max(0, +t.remaining || 0), duration: +t.duration || 0, canEdit: !!t.canEdit, origin: t.origin || ''});
  }
  for (const [id, s] of timersIn(states)) {
    if ((s.state !== 'active' && s.state !== 'paused') || hidden?.has(id)) continue;
    const a = s.attributes || {}, ends = Date.parse(a.finishes_at);
    const running = s.state === 'active' && Number.isFinite(ends);
    out.push({id, src: 'ha', name: a.friendly_name || id.slice(6), state: running ? 'running' : 'paused', endsAt: running ? ends : null,
      left: running ? null : durationSeconds(a.remaining), duration: durationSeconds(a.duration), canEdit: true, origin: ''});
  }
  return out;
}

/** Seconds left on a timer at `now`. */
export function timerLeft(t, now = Date.now()) {
  return t.state === 'running' ? Math.max(0, Math.ceil((t.endsAt - now) / 1000)) : t.left || 0;
}

/** 252 → "4:12", 3723 → "1:02:03". */
export function leftText(sec) {
  const s = Math.max(0, Math.round(sec)), h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60, pad = n => String(n).padStart(2, '0');
  return h ? `${h}:${pad(m)}:${pad(s % 60)}` : `${m}:${pad(s % 60)}`;
}

/** How far through a timer is, 0–1 (1 while ringing). */
export function timerDone(t, now = Date.now()) {
  if (t.state === 'ringing') return 1;
  return t.duration ? Math.min(1, Math.max(0, 1 - timerLeft(t, now) / t.duration)) : 0;
}

/**
 * The timer.* helpers a timer can be started on from PG Dash: the ones sitting idle. `hidden` is the set of timer ids hidden in Home
 * Assistant (entity settings → Visible off): those are left out here and in timerList(), as Home Assistant's own UI does (GitHub #83).
 */
export function idleHelpers(states = {}, hidden = null) {
  return timersIn(states).filter(([id, s]) => s.state === 'idle' && !hidden?.has(id))
    .map(([id, s]) => ({id, name: s.attributes?.friendly_name || id.slice(6)})).sort((a, b) => a.name.localeCompare(b.name));
}

/**
 * Where a new timer starts: {src: 'ks'} (the kiosk), {src: 'ha', id} (an idle timer.* helper), or null. `choice` is the display's
 * Timer setting (profile `timer`): null (automatic: the kiosk, else the first idle helper), 'kiosk', or a timer.* helper. A chosen
 * helper that's busy gives way to another idle helper, then the kiosk; a kiosk that can't start timers gives way to a helper.
 */
export function timerTarget(choice, states = {}, ksCanStart = false, hidden = null) {
  const idle = idleHelpers(states, hidden), mine = choice?.startsWith?.('timer.') && states[choice]?.state === 'idle' ? {id: choice} : null;   // chosen by hand: even a hidden one
  const ha = mine || (choice?.startsWith?.('timer.') ? idle[0] : null);
  if (ha) return {src: 'ha', id: ha.id};
  if (ksCanStart) return {src: 'ks'};
  return idle[0] ? {src: 'ha', id: idle[0].id} : null;
}

/**
 * The helper the Timer popup shows and starts (5.0.2, GitHub #83): the one picked in this popup, else the last one picked on this
 * display (profile `timerLast`), each only while it's idle (so a busy, hidden or gone one gives way), else timerTarget()'s, which
 * may be a hidden helper picked by hand in Settings. `helpers`: idleHelpers(). null: none.
 */
export function timerHelperPick(helpers, picked, last, target, states = {}) {
  const t = target?.src === 'ha' ? helpers.find(h => h.id === target.id) || {id: target.id, name: states[target.id]?.attributes?.friendly_name || target.id.slice(6)} : null;
  return helpers.find(h => h.id === picked) || helpers.find(h => h.id === last) || t || helpers[0] || null;
}

/** Home Assistant calls for a helper: pause, resume, cancel, or one more minute ({domain, service, data}); null for anything else. */
export function helperCalls(id, action, t) {
  const target = {entity_id: id}, c = (service, data = target) => [{domain: 'timer', service, data}];
  if (action === 'pause') return c('pause');
  if (action === 'resume') return c('start');
  if (action === 'cancel') return c('cancel');
  if (action === 'add') return t?.state === 'running' ? c('change', {...target, duration: '00:01:00'}) : c('start', {...target, duration: hms(timerLeft(t) + 60)});
  return null;
}

/** Starting a helper for `sec` seconds. */
export function helperStart(id, sec) { return [{domain: 'timer', service: 'start', data: {entity_id: id, duration: hms(sec)}}]; }
