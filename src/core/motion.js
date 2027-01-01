// Motion for this display: one switch, Animation (since 2.25.0). On, everything moves as it was drawn to: themes, weather skies,
// transitions, live icons. Off, nothing moves and nothing is blurred, for older or slower displays.
//   'on'     everything moves
//   'off'    the device asks for reduced motion: nothing moves
//   'static' Animation off, or Performance mode Low power (4.1.0's Enhanced display effects off, `lite`): nothing moves and nothing is blurred
//   'rest'   (5.0) nobody has used the display for its Rest when idle time: decoration holds where it is until the next touch

/** What this display does: {mode, why}. `reduced` is prefers-reduced-motion. */
export function motionState({animations = true, reduced = false, effects = true, rest = false} = {}) {
  if (!effects) return {mode: 'static', why: 'Held still · Performance mode is Low power on this display (This Device)', lite: true};
  if (!animations) return {mode: 'static', why: 'Off · everything holds still: themes, weather, panels and cards'};
  if (reduced) return {mode: 'off', why: 'Still · this device asks for reduced motion in its own settings'};
  if (rest) return {mode: 'rest', why: 'Resting · nobody has used this display for a while; the next touch wakes it'};
  return {mode: 'on', why: 'On · turn off on older or slower displays'};
}

/**
 * Performance mode (232, 5.0), each device's own: 'full' (everything moves as designed), 'balanced' (the same look; decoration rests
 * when nobody has used the display for a while) or 'low' (4.1.0's Enhanced display effects off: still, no blur). `effects` stays the
 * source of truth for Low power, so a 4.x display sharing the sync data and every existing display read the same as before.
 */
export const PERF_MODES = [['full', 'Full effects'], ['balanced', 'Balanced'], ['low', 'Low power']];
export const REST_CHOICES = [0, 5, 10, 30];   // minutes with no touch, click or key before decoration rests; 0 never
export const perfOf = p => (p?.effects === false ? 'low' : p?.perf === 'balanced' ? 'balanced' : 'full');
/** Minutes before this display rests, 0 for never: Low power has nothing to rest, Balanced always rests (10 minutes unless chosen). */
export function restOf(p) {
  const mode = perfOf(p), r = REST_CHOICES.includes(p?.rest) ? p.rest : 0;
  return mode === 'low' ? 0 : mode === 'balanced' ? r || 10 : r;
}
/** The profile change for choosing a mode: Full starts without resting, Balanced at 10 minutes unless 5 or 30 was already chosen. */
export function perfPatch(p, mode) {
  if (mode === 'low') return {perf: 'low', effects: false};
  if (mode === 'balanced') return {perf: 'balanced', effects: true, rest: [5, 30].includes(p?.rest) ? p.rest : 10};
  return {perf: 'full', effects: true, rest: 0};
}
/** Whether it's time to rest: a mode that rests, and nobody has touched, clicked or typed for that long. */
export const restDue = (p, idleMs) => { const m = restOf(p); return m > 0 && idleMs >= m * 60000; };

/** Tile effects as this display shows them (4.1.0): its own choice, kept to Calm (color, no movement) while Performance mode is Low power. */
export const shownTileFx = (fx, effects = true) => (!effects && fx === 'full' ? 'calm' : fx);
