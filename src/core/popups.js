// When an open popup closes by itself: after a quiet minute, and when a screensaver starts, so a popup left open
// doesn't keep the display from going back to its default page, or wait behind the screensaver. No DOM here.

/** A popup nobody has touched for this long closes, even with Return to the default page off: the default of the
 * *Close popups* setting (profile `popupClose`, in seconds; 0 leaves them open until closed or a screensaver starts). */
export const POPUP_IDLE_MS = 60000;

/**
 * Popups the quiet minute leaves open: something to watch (a camera's live view), a Home Assistant page inside a panel
 * (taps there aren't reported), and a voice request in progress. The screensaver and Return to the default page still close them.
 */
const WATCHED = new Set(['camera', 'hapage', 'mic', 'ann-voice']);

/**
 * Should the open popup close now?
 * @param {object|null} sheet  the open popup (`_sheet`)
 * @param {object} o
 * @param {'idle'|'saver'} o.why  a quiet minute, or a screensaver starting
 * @param {number} [o.quietMs]  since the last tap, key or wheel (or since it opened, if nobody touched it)
 * @param {boolean} [o.editing]  a text field in it has the focus or has been typed in: half-made work is never thrown away
 * @param {number} [o.idleMs]  this display's *Close popups* time; 0 = only a screensaver closes it
 * @param {boolean} [o.busy]  setting up, the tutorial, arranging, a finger down, or in Settings (which stays put, as for the idle return)
 */
export function popupCloses(sheet, {why, quietMs = 0, idleMs = POPUP_IDLE_MS, editing = false, busy = false} = {}) {
  if (!sheet || editing || busy) return false;
  if (sheet.bell) return false;   // a doorbell's ring has its own time (item 178), and holds the kiosk's screensaver back
  if (why === 'saver') return true;
  return !!idleMs && !WATCHED.has(sheet.type) && quietMs >= idleMs;
}
