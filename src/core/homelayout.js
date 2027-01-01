// Where Home's cards sit on a display. Each kind of layout keeps its own arrangement, so a display that turns doesn't lose one:
// three columns on a wide screen, one list from top to bottom in portrait and on a phone. Short landscape screens (compact, mini)
// have room for one fixed arrangement only.
import {homeHaCards, haKey} from './hacards.js';

const HOME_DEFAULTS = {
  // Shades (since 2.36.0) is the Home room's shades, blinds and drapes, as a card of their own. Energy (2.38.0) sits above Family,
  // except on a wide screen, whose first column is full: there it's above Shortcuts, which scroll to make room.
  // Speakers & TVs (2.42.0) is this display's players, under the room they used to be part of; Camera (2.42.0) sits below
  // Around the house, and Sports scores (2.42.0) above Family (wide: above Shortcuts).
  // Home Assistant cards (3.1.2, GitHub #23) were one card that moved like the rest, last, where 3.1.0 drew them. Since 5.0 (item 229,
  // GitHub #52) each is a card of its own, `ha~<id>`, and `hacards` is only a marker: where a new one goes, and where 4.x draws them all.
  // Today's chores and a to-do list (3.2.0) sit below Family (wide: below Speakers & TVs, as the first column is full), hidden until added (profiles.js, homeV 2).
  wide: [['clock', 'glance', 'agenda', 'people'], ['room', 'media', 'chores', 'todo'], ['status', 'camera', 'shades', 'energy', 'sports', 'sc', 'hacards']],
  portrait: ['clock', 'glance', 'status', 'room', 'media', 'shades', 'camera', 'sc', 'agenda', 'energy', 'sports', 'people', 'chores', 'todo', 'hacards'],
  // The phone's room card shows only a Custom Home room (item 5); phones never show a real room's devices on Home. Speakers & TVs
  // (3.1.0) shows only the players this phone chose, and only without a Custom Home room, whose card holds them as before.
  phone: ['glance', 'status', 'camera', 'room', 'media', 'sc', 'agenda', 'energy', 'sports', 'people', 'chores', 'todo', 'hacards'],
};
/** The kind of arrangement a layout uses, or null when its Home is fixed. */
export const homeKind = name => (HOME_DEFAULTS[name] ? name : null);

/** The marker among Home's cards for its Home Assistant cards (item 229): drawn as nothing. */
export const HA_SLOT = 'hacards';
/** Is this one of Home's Home Assistant cards, `ha~<id>`? */
export const isHaCard = id => typeof id === 'string' && id.startsWith('ha~');
/** Home's Home Assistant cards as card ids, in the order they were added. */
export const homeHaIds = p => homeHaCards(p).map(c => haKey(c.id));

/**
 * Cleans a saved arrangement: every card exactly once. One that's missing goes back to where it started (its column, or the end of
 * the list). Home Assistant cards (`haIds`) keep their places; one not placed yet (new, or from before 5.0, when they were one card)
 * goes just before the marker, so they stay in the order they were added, where the one card was. One that's gone is dropped.
 */
function cleanArrangement(kind, v, haIds = []) {
  const base = HOME_DEFAULTS[kind], all = [...base.flat(), ...haIds], seen = new Set();
  // People used to be part of Up next, and the weather part of the clock: an arrangement saved before each had its own card keeps it right below.
  const after = (list, id, card) => list.flatMap(x => (Array.isArray(x) ? [after(x, id, card)] : x === id ? [id, card] : [x]));
  for (const [id, card] of [['agenda', 'people'], ['clock', 'glance']]) if (Array.isArray(v) && all.includes(card) && !v.flat().includes(card)) v = after(v, id, card);
  // A card added since goes above its neighbor wherever that was moved to: Shades (2.36.0) above Shortcuts (with no Shortcuts, below the room), Energy (2.38.0) above Family (wide: above Shortcuts).
  const before = (list, id, card) => list.flatMap(x => (Array.isArray(x) ? [before(x, id, card)] : x === id ? [card, id] : [x]));
  for (const [card, id] of [['shades', 'sc'], kind === 'wide' ? ['energy', 'sc'] : ['energy', 'people']]) if (Array.isArray(v) && all.includes(card) && !v.flat().includes(card) && v.flat().includes(id)) v = before(v, id, card);
  if (Array.isArray(v) && all.includes('shades') && !v.flat().includes('shades')) v = after(v, 'room', 'shades');
  // 2.42.0's cards: Speakers & TVs below the room, Camera below Around the house, Sports scores above Family (wide: above Shortcuts).
  for (const [id, card] of [['room', 'media'], ['status', 'camera']]) if (Array.isArray(v) && all.includes(card) && !v.flat().includes(card) && v.flat().includes(id)) v = after(v, id, card);
  for (const [card, id] of [['sports', kind === 'wide' ? 'sc' : 'people']]) if (Array.isArray(v) && all.includes(card) && !v.flat().includes(card) && v.flat().includes(id)) v = before(v, id, card);
  // 3.2.0's chores and to-do cards: below Family, wherever it was moved.
  for (const [id, card] of [[kind === 'wide' ? 'media' : 'people', 'chores'], ['chores', 'todo']]) if (Array.isArray(v) && all.includes(card) && !v.flat().includes(card) && v.flat().includes(id)) v = after(v, id, card);
  const take = list => (Array.isArray(list) ? list : []).filter(x => all.includes(x) && !seen.has(x) && seen.add(x));
  const newHa = list => { const add = haIds.filter(x => !seen.has(x)), at = list.indexOf(HA_SLOT); if (add.length && at >= 0) { list.splice(at, 0, ...add); add.forEach(x => seen.add(x)); } return list; };
  if (kind !== 'wide') { const out = take(v); out.push(...base.filter(x => !seen.has(x))); return newHa(out); }
  const cols = base.map((_, i) => take(Array.isArray(v) ? v[i] : null));
  base.forEach((col, i) => cols[i].push(...col.filter(x => !seen.has(x))));
  cols.forEach(newHa);
  return cols;
}
const sameAs = (a, b) => JSON.stringify(a) === JSON.stringify(b);

/** {wide, portrait, phone}: only those that differ from the standard arrangement are kept. `haIds`: Home's Home Assistant cards (homeHaIds). */
export function normalizeHomeLayout(v, haIds = []) {
  const out = {};
  if (v && typeof v === 'object' && !Array.isArray(v)) for (const kind of Object.keys(HOME_DEFAULTS)) {
    if (!Array.isArray(v[kind])) continue;
    const a = cleanArrangement(kind, v[kind], haIds);
    if (!sameAs(a, cleanArrangement(kind, HOME_DEFAULTS[kind], haIds))) out[kind] = a;
  }
  return out;
}
/** Every card an arrangement can hold, the marker included; with a display, its Home Assistant cards too. */
export const homeCards = (kind, p = null) => (p ? homeArrangement(p, kind).flat() : HOME_DEFAULTS[kind].flat());
/** The columns (or the one list) after a drag. Cards hidden from Home weren't on screen: they keep their place for when they're shown again. */
export function keepHidden(kind, before, lists) {
  const old = kind === 'wide' ? before : [before], on = lists.flat();
  const out = lists.map((l, i) => { const next = [...l]; (old[i] || []).forEach((id, at) => { if (!on.includes(id)) next.splice(Math.min(at, next.length), 0, id); }); return next; });
  return kind === 'wide' ? out : out[0];
}
/** Where this display's cards sit, its Home Assistant cards each in its place. */
export const homeArrangement = (p, kind) => cleanArrangement(kind, p.homeLayout?.[kind] || HOME_DEFAULTS[kind], homeHaIds(p));
export const homeMoved = (p, kind) => !!p.homeLayout?.[kind];

/** Column widths for a wide Home: the one with the room's devices gets the most. Columns with no cards are left out. */
export function homeColumns(cols) {
  return cols.filter(c => c.length).map(c => (c.includes('room') ? 'minmax(420px,1.5fr)' : 'minmax(300px,1fr)')).join(' ');
}
/** A card's grid area on a portrait Home: its id, but a Home Assistant card's `~` can't be in a CSS name. */
export const homeArea = id => (isHaCard(id) ? `ha-${id.slice(3)}` : id);
/** Grid areas for a portrait Home: full-width rows, except that Shortcuts and Up next, and the clock and the weather, share one when they're neighbors. */
export function homeAreas(list) {
  const PAIRS = ['sc agenda', 'agenda sc', 'clock glance', 'glance clock'], rows = [];
  for (let i = 0; i < list.length; i++) {
    const a = homeArea(list[i]);
    if (PAIRS.includes(`${list[i]} ${list[i + 1]}`)) { rows.push(`"${a} ${list[i + 1]}"`); i++; } else rows.push(`"${a} ${a}"`);
  }
  return rows.join(' ');
}
