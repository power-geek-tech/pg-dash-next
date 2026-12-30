// Motion for this display: one switch, Animation (since 2.25.0). On, everything moves as it was drawn to: themes, weather skies,
// transitions, live icons. Off, nothing moves and nothing is blurred, for older or slower displays.
//   'on'     everything moves
//   'off'    the device asks for reduced motion: nothing moves
//   'static' Animation off, or Enhanced display effects off (4.1.0, `lite`): nothing moves and nothing is blurred

/** What this display does: {mode, why}. `reduced` is prefers-reduced-motion. */
export function motionState({animations = true, reduced = false, effects = true} = {}) {
  if (!effects) return {mode: 'static', why: 'Held still · Enhanced display effects is off on this display (This Device)', lite: true};
  if (!animations) return {mode: 'static', why: 'Off · everything holds still: themes, weather, panels and cards'};
  if (reduced) return {mode: 'off', why: 'Still · this device asks for reduced motion in its own settings'};
  return {mode: 'on', why: 'On · turn off on older or slower displays'};
}

/** Tile effects as this display shows them (4.1.0): its own choice, kept to Calm (color, no movement) while Enhanced display effects is off. */
export const shownTileFx = (fx, effects = true) => (!effects && fx === 'full' ? 'calm' : fx);
