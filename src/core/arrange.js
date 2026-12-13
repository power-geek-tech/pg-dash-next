// Per-display arrangement of each section on the dashboard: the order items appear in and which are hidden.
// A section is one list or grid: a room's devices ("room:kitchen"), the Rooms page floors ("rooms:upstairs"),
// the Media player list ("players"), Security's lists ("doors-out", "cameras"…). Hiding an item in one section
// leaves it everywhere else (a light hidden from its room can still be a shortcut). Home Assistant is never changed.

export const SECTION_ID = /^[a-z]+(-[a-z]+)*(:[\w-]+)?$/;   // "doors-out", "room:kitchen"
export const ITEM_ID = /^[a-z_]+\.[\w]+$/;     // entity ids, plus "area.<id>" for rooms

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

export function hiddenIn(p, section) {
  const list = ((p.hidden || {})[section] || []).slice();
  if (section === HOME_CARDS && p.statusCard === false) list.push('card.status');   // has a setting of its own
  return list;
}
export function isHidden(p, section, id) { return hiddenIn(p, section).includes(id); }

/** Profile patch that hides or shows `id` in `section`. */
export function hidePatch(p, section, id, hide) {
  if (section === HOME_CARDS && id === 'card.status') return {statusCard: !hide};
  const list = ((p.hidden || {})[section] || []).filter(x => x !== id);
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
