// Motion for this display: one switch, Animation (since 2.25.0). On, everything moves as it was drawn to: themes, weather skies,
// transitions, live icons. Off, nothing moves and nothing is blurred, for older or slower displays.
//   'on'     everything moves
//   'off'    the device asks for reduced motion: nothing moves
//   'static' Animation off (low-power mode): nothing moves and nothing is blurred

/** What this display does: {mode, why}. `reduced` is prefers-reduced-motion. */
export function motionState({animations = true, reduced = false} = {}) {
  if (!animations) return {mode: 'static', why: 'Off · everything holds still: themes, weather, panels and cards'};
  if (reduced) return {mode: 'off', why: 'Still · this device asks for reduced motion in its own settings'};
  return {mode: 'on', why: 'On · themes, weather, panels and cards move · turn off on older or slower displays'};
}
