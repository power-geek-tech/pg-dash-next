// Where Home's cards sit on a display. Each kind of layout keeps its own arrangement, so a display that turns doesn't lose one:
// three columns on a wide screen, one list from top to bottom in portrait and on a phone. Short landscape screens (compact, mini)
// have room for one fixed arrangement only.
const HOME_DEFAULTS = {
  // Shades (since 2.36.0) is the Home room's shades, blinds and drapes, as a card of their own.
  wide: [['clock', 'glance', 'agenda', 'people'], ['room'], ['status', 'shades', 'sc']],
  portrait: ['clock', 'glance', 'status', 'room', 'shades', 'sc', 'agenda', 'people'],
  // The phone's room card shows only a Custom Home room (item 5); phones never show a real room's devices on Home.
  phone: ['glance', 'status', 'room', 'sc', 'agenda', 'people'],
};
/** The kind of arrangement a layout uses, or null when its Home is fixed. */
export const homeKind = name => (HOME_DEFAULTS[name] ? name : null);

/** Cleans a saved arrangement: every card exactly once. One that's missing goes back to where it started (its column, or the end of the list). */
function cleanArrangement(kind, v) {
  const base = HOME_DEFAULTS[kind], all = base.flat(), seen = new Set();
  // People used to be part of Up next, and the weather part of the clock: an arrangement saved before each had its own card keeps it right below.
  const after = (list, id, card) => list.flatMap(x => (Array.isArray(x) ? [after(x, id, card)] : x === id ? [id, card] : [x]));
  // Shades, new in 2.36.0, starts above Shortcuts wherever they were moved to (with no Shortcuts, below the room).
  const scAt = Array.isArray(v) && all.includes('shades') && !v.flat().includes('shades') && v.flat().includes('sc');
  if (scAt) v = (function before(list) { return list.flatMap(x => (Array.isArray(x) ? [before(x)] : x === 'sc' ? ['shades', 'sc'] : [x])); })(v);
  for (const [id, card] of [['agenda', 'people'], ['clock', 'glance'], ['room', 'shades']]) if (Array.isArray(v) && all.includes(card) && !v.flat().includes(card)) v = after(v, id, card);
  const take = list => (Array.isArray(list) ? list : []).filter(x => all.includes(x) && !seen.has(x) && seen.add(x));
  if (kind !== 'wide') { const out = take(v); return [...out, ...all.filter(x => !seen.has(x))]; }
  const cols = base.map((_, i) => take(Array.isArray(v) ? v[i] : null));
  base.forEach((col, i) => cols[i].push(...col.filter(x => !seen.has(x))));
  return cols;
}
const sameAs = (a, b) => JSON.stringify(a) === JSON.stringify(b);

/** {wide, portrait, phone}: only those that differ from the standard arrangement are kept. */
export function normalizeHomeLayout(v) {
  const out = {};
  if (v && typeof v === 'object' && !Array.isArray(v)) for (const kind of Object.keys(HOME_DEFAULTS)) {
    if (!Array.isArray(v[kind])) continue;
    const a = cleanArrangement(kind, v[kind]);
    if (!sameAs(a, HOME_DEFAULTS[kind])) out[kind] = a;
  }
  return out;
}
/** Every card an arrangement can hold. */
export const homeCards = kind => HOME_DEFAULTS[kind].flat();
/** The columns (or the one list) after a drag. Cards hidden from Home weren't on screen: they keep their place for when they're shown again. */
export function keepHidden(kind, before, lists) {
  const old = kind === 'wide' ? before : [before], on = lists.flat();
  const out = lists.map((l, i) => { const next = [...l]; (old[i] || []).forEach((id, at) => { if (!on.includes(id)) next.splice(Math.min(at, next.length), 0, id); }); return next; });
  return kind === 'wide' ? out : out[0];
}
export const homeArrangement = (p, kind) => p.homeLayout?.[kind] || HOME_DEFAULTS[kind];
export const homeMoved = (p, kind) => !!p.homeLayout?.[kind];

/** Column widths for a wide Home: the one with the room's devices gets the most. Columns with no cards are left out. */
export function homeColumns(cols) {
  return cols.filter(c => c.length).map(c => (c.includes('room') ? 'minmax(420px,1.5fr)' : 'minmax(300px,1fr)')).join(' ');
}
/** Grid areas for a portrait Home: full-width rows, except that Shortcuts and Up next, and the clock and the weather, share one when they're neighbors. */
export function homeAreas(list) {
  const PAIRS = ['sc agenda', 'agenda sc', 'clock glance', 'glance clock'], rows = [];
  for (let i = 0; i < list.length; i++) {
    if (PAIRS.includes(`${list[i]} ${list[i + 1]}`)) { rows.push(`"${list[i]} ${list[i + 1]}"`); i++; } else rows.push(`"${list[i]} ${list[i]}"`);
  }
  return rows.join(' ');
}
