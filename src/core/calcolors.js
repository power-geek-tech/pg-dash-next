// Each calendar's color, the same on every display. Chosen ones (household calColors, Settings → Calendar) keep theirs; the rest take
// the palette's colors in order of name, skipping those already taken, so up to eight calendars never share one.

export const CAL_PALETTE = ['#3fae7a', '#b07ad6', '#4a9eff', '#f2994a', '#e0679b', '#8a93a6', '#2bb6c4', '#d4b13f'];
export const CAL_COLOR_NAMES = {'#3fae7a': 'Green', '#b07ad6': 'Purple', '#4a9eff': 'Blue', '#f2994a': 'Orange', '#e0679b': 'Pink', '#8a93a6': 'Gray', '#2bb6c4': 'Teal', '#d4b13f': 'Gold'};

/** calendars: [{id}] in their shown order; chosen: {id: color}. → {id: color} for every calendar. */
export function calendarColors(calendars, chosen = {}) {
  const out = {}, used = new Set();
  for (const c of calendars) if (CAL_PALETTE.includes(chosen[c.id])) { out[c.id] = chosen[c.id]; used.add(chosen[c.id]); }
  let i = 0;
  for (const c of calendars) {
    if (out[c.id]) continue;
    const free = CAL_PALETTE.find(x => !used.has(x));
    out[c.id] = free || CAL_PALETTE[i++ % CAL_PALETTE.length];
    if (free) used.add(free);
  }
  return out;
}
