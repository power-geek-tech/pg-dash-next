// Per-display arrangement of each section on the dashboard: the order items appear in and which are hidden.
// A section is one list or grid: a room's devices ("room:kitchen"), the Rooms page floors ("rooms:upstairs"),
// the Media player list ("players"), Security's lists ("doors-out", "cameras"…). Hiding an item in one section
// leaves it everywhere else (a light hidden from its room can still be a shortcut). Home Assistant is never changed.

export const SECTION_ID = /^[a-z]+(-[a-z]+)*(:[\w~-]+)?$/;   // "doors-out", "room:kitchen", "room:pg~s1" (a Custom Home room)
export const ITEM_ID = /^[a-z_]+\.[\w]+$|^card\.ha~[a-z0-9]{1,12}$/;     // entity ids, plus "area.<id>" for rooms, and one of Home's Home Assistant cards, "card.ha~<id>" (item 229)

export const HOME_CARDS = 'home-cards';        // Home's own cards, as "card.<id>" (homelayout.js)

/** `ids` in this display's order for the section, without the hidden ones. New items go after ordered ones. */
export function arranged(p, section, ids) {
  const hidden = new Set((p.hidden || {})[section] || []);
  const order = (p.order || {})[section] || [];
  const at = new Map(order.map((id, i) => [id, i]));
  return ids.filter(id => !hidden.has(id))
    .map((id, i) => [id, at.has(id) ? at.get(id) : order.length + i])
    .sort((a, b) => a[1] - b[1]).map(x => x[0]);
}

/** The marker 4.x reads while every one of Home's Home Assistant cards is hidden (profiles.js withHaHidden): never listed as hidden itself. */
export const HA_HIDDEN_MARK = 'card.hacards';
export function hiddenIn(p, section) {
  const all = (p.hidden || {})[section] || [], list = section === HOME_CARDS && all.some(x => x.startsWith('card.ha~')) ? all.filter(x => x !== HA_HIDDEN_MARK) : all.slice();
  if (section === HOME_CARDS && p.statusCard === false) list.push('card.status');   // has a setting of its own
  return list;
}
export function isHidden(p, section, id) { return hiddenIn(p, section).includes(id); }

/** Profile patch that hides or shows `id` in `section`. */
export function hidePatch(p, section, id, hide) {
  if (section === HOME_CARDS && id === 'card.status') return {statusCard: !hide};
  // Showing one of Home's Home Assistant cards drops 4.x's marker too, or it would read as every one hidden (item 229).
  const list = ((p.hidden || {})[section] || []).filter(x => x !== id && !(section === HOME_CARDS && !hide && id.startsWith('card.ha~') && x === HA_HIDDEN_MARK));
  if (hide) list.push(id);
  const hidden = {...(p.hidden || {})};
  if (list.length) hidden[section] = list; else delete hidden[section];
  return {hidden};
}

/** Profile patch that saves a new order for the section. */
export function orderPatch(p, section, ids) {
  return {order: {...(p.order || {}), [section]: ids.slice(0, 300)}};
}

/** Cleans the hidden/order maps read from storage. */
export function cleanSections(v) {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return {};
  const out = {};
  for (const [k, ids] of Object.entries(v).slice(0, 80)) {
    if (!SECTION_ID.test(k) || !Array.isArray(ids)) continue;
    const list = [...new Set(ids.filter(x => typeof x === 'string' && ITEM_ID.test(x)))].slice(0, 300);
    if (list.length) out[k] = list;
  }
  return out;
}

/**
 * Change device on a camera (Security): `to` takes the spot `from` has, in this display's order. If `to` is already in
 * another spot, the two swap places and nothing is hidden. Otherwise `from` is hidden (it comes back from Hidden Items)
 * and `to` takes its live view or snapshot setting. `cameras` is every camera. Every other spot stays as it was.
 */
export function cameraSwapPatch(p, cameras, from, to) {
  if (from === to || !cameras.includes(from) || !cameras.includes(to)) return {};
  const shown = arranged(p, 'cameras', cameras), at = shown.indexOf(from), there = shown.indexOf(to);
  if (at < 0) return {};
  if (there >= 0) { shown[at] = to; shown[there] = from; return orderPatch(p, 'cameras', shown); }
  shown[at] = to;
  const live = (p.liveCameras || []).filter(id => id !== to), hide = hidePatch({hidden: hidePatch(p, 'cameras', to, false).hidden}, 'cameras', from, true);
  return {...orderPatch(p, 'cameras', shown), ...hide, liveCameras: (p.liveCameras || []).includes(from) ? [...live, to] : live};
}

/**
 * Whether a tap ends move mode (3.0.0, item 56): while items wiggle, a tap on the page's empty background ends it, as on a phone's home
 * screen. Not a tap on an item, a button or a field, not in a popup, and not the dock's own move mode, which has its rule.
 */
export const tapEndsArrange = ({arrange, sheet, inView, onSomething}) => !!arrange && arrange !== 'dock' && !sheet && inView && !onSomething;
