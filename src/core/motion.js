// Motion for this display. Two settings: Animations (on/off) and Background motion (auto/on/off).
//   'on'     the wallpaper drifts; short transitions (page changes, panels, toasts) and live icons (fan spin) run
//   'lite'   Auto found this display too slow: the wallpaper holds still, panels get a plain dim, transitions stay
//   'still'  Background motion is off: the wallpaper holds still, everything else moves
//   'off'    the device asks for reduced motion: nothing moves
//   'static' Animations off (low-power mode): nothing moves and nothing is blurred

export const SLOW_FPS = 30;   // below this, with the wallpaper drifting, Auto stops the drift

/** What this display does: {mode, why}. `reduced` is prefers-reduced-motion; `slow` is the frame check's verdict. */
export function motionState(pref, {animations = true, reduced = false, slow = false} = {}) {
  if (!animations) return {mode: 'static', why: 'Off · everything holds still, for older or slower displays'};
  if (reduced) return {mode: 'off', why: 'Still · the device asks for reduced motion'};
  if (pref === 'off') return {mode: 'still', why: 'The background holds still'};
  if (pref === 'on') return {mode: 'on', why: 'The background moves slowly'};
  if (slow) return {mode: 'lite', why: 'Background held still · this display was slow to animate'};
  return {mode: 'on', why: 'The background moves slowly · stops by itself on slow displays'};
}

/** Frames per second over `ms`, or null if the page was hidden meanwhile (no frames are drawn then). */
export function sampleFps(ms = 2000, raf = requestAnimationFrame, now = () => performance.now(), hidden = () => document.hidden) {
  return new Promise(resolve => {
    let n = 0, t0 = null;
    const tick = t => {
      if (hidden()) return resolve(null);
      if (t0 === null) t0 = now();
      else n++;
      const dt = now() - t0;
      if (dt < ms) raf(tick);
      else resolve(n * 1000 / dt);
    };
    raf(tick);
  });
}

/** Two samples a few seconds apart; the better one counts, so one busy moment (an update, a reload) doesn't decide it. */
export async function isSlow(sample = sampleFps, wait = ms => new Promise(r => setTimeout(r, ms))) {
  const a = await sample();
  await wait(4000);
  const b = await sample();
  const best = Math.max(a ?? -1, b ?? -1);
  return best < 0 ? null : best < SLOW_FPS;   // null: never visible, so no verdict
}
