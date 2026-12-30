// The phone layout's navigation: which pages fit in the bottom bar, and what the phone's back button does.
// Pure functions, so they can be tested without a browser.

/** Pages that fit in the phone's bottom bar, More included. Five keeps each button a comfortable thumb target. */
export const PHONE_BAR_SLOTS = 5;

/**
 * Splits the display's pages ([id, label, icon], in bar order) into the bar and the More menu. Everything fits
 * when there are five or fewer; otherwise the first four stay in the bar and the rest move to More.
 */
export function phoneNav(items, slots = PHONE_BAR_SLOTS) {
  if (items.length <= slots) return {bar: items, more: []};
  return {bar: items.slice(0, slots - 1), more: items.slice(slots - 1)};
}

/**
 * How many presses of back it takes to reach the display's default page (`base`, normally Home) with nothing open: any other page, arranging, each panel
 * (a panel opened from another counts once more), each folder opened in Browse media, an open Settings section, and Clock Mode over all of them.
 */
export function backDepth({view = 'home', sheet = null, arrange = null, base = 'home', clock = false, section = null, sub = null} = {}) {
  let n = (view !== base ? 1 : 0) + (clock ? 1 : 0) + (view === 'settings' && section ? 1 + (sub ? 1 : 0) : 0);   // 4.1.0: a page inside a section counts once more
  if (arrange) n++;
  for (let s = sheet; s; s = s.back) n += 1 + (s.type === 'browse' ? s.stack?.length || 0 : 0);
  return n;
}

/**
 * The back level recorded in one of PG Dash's history entries: 1 for the first entry above the dashboard's own,
 * 2 for the next, and so on (`true` is an older build's single entry). 0 for an entry that isn't PG Dash's.
 * null when Home Assistant has rewritten the entry for one of its dialogs and the level can't be read.
 */
export function backLevel(state) {
  if (!state || typeof state !== 'object') return 0;
  if (typeof state.pgDashBack === 'number') return state.pgDashBack;
  if (state.pgDashBack === true) return 1;
  if ('dialog' in state) return state.oldState ? backLevel(state.oldState) || null : null;
  return 0;
}

/**
 * What one press of the phone's back button does, innermost first:
 * close Clock Mode → up a folder in Browse media → close the open panel (returning to the one it came from) → stop arranging → from a Settings section to the overview → back to the default page (`base`).
 * null there with nothing open: the press belongs to the app (Home Assistant or the browser).
 */
export function backStep({view = 'home', sheet = null, arrange = null, base = 'home', clock = false, section = null, sub = null} = {}) {
  if (clock) return 'close-clock';
  if (sheet) return sheet.type === 'browse' && sheet.stack?.length ? 'browse-up' : 'close-sheet';
  if (arrange) return 'end-arrange';
  if (view === 'settings' && section && sub) return 'settings-sub';   // 4.1.0: from a page inside a section back to the section
  if (view === 'settings' && section) return 'settings';
  if (view !== base) return 'base';
  return null;
}

/**
 * Scrolling navigation's indicator: where its thumb starts and how long it is, as fractions of the track, from the row's scroll position (pos),
 * its visible length (size) and its whole length (all). The thumb is never shorter than a sixth, so it stays easy to see. `flagged` holds
 * [offset, length] for buttons that need attention: one wholly out of view marks that end ('start', 'end', 'both' or null).
 */
export function navIndicator({pos = 0, size = 0, all = 0, flagged = []} = {}) {
  if (!(all > size) || size <= 0) return {start: 0, width: 1, flag: null};
  const width = Math.max(1 / 6, size / all), start = Math.min(1 - width, Math.max(0, pos / (all - size)) * (1 - width));
  const before = flagged.some(([a, n]) => a + n <= pos + 1), after = flagged.some(([a]) => a >= pos + size - 1);
  return {start, width, flag: before && after ? 'both' : before ? 'start' : after ? 'end' : null};
}
