// Custom Home room (item 5): a space this display names and fills with devices from any room. It's a virtual room, kept out of
// m.rooms so the Rooms page, room pickers and counts never see it; roomOf() finds it wherever the room card and panel look a room up.
// `p.spaces` is a list so a later version can have several named sections; Home uses the first.

export const SPACE_PREFIX = 'pg~';
/** What Add devices offers: lights, fans, switches, covers (shades, blinds, garage doors), locks, and door and window contacts. */
export const SPACE_KINDS = ['light', 'fan', 'switch', 'cover', 'lock', 'opening'];
const MAX_SPACES = 8, MAX_ITEMS = 60;

export const spaceKey = s => `${SPACE_PREFIX}${s.id}`;
export const isSpaceId = id => typeof id === 'string' && id.startsWith(SPACE_PREFIX);
export const spaceAddable = e => !!e && SPACE_KINDS.includes(e.kind);

/** Cleans `p.spaces` read from storage or an import: [{id, name, items}], names trimmed to 60, items unique ids. */
export function normalizeSpaces(v) {
  if (!Array.isArray(v)) return [];
  const seen = new Set();
  return v.filter(s => s && typeof s === 'object' && typeof s.id === 'string' && /^[a-z0-9]{1,12}$/.test(s.id) && !seen.has(s.id) && seen.add(s.id)).slice(0, MAX_SPACES)
    .map(s => ({id: s.id, name: typeof s.name === 'string' ? s.name.slice(0, 60) : '', items: Array.isArray(s.items) ? [...new Set(s.items.filter(x => typeof x === 'string'))].slice(0, MAX_ITEMS) : []}));
}

/** The space Home's room card shows: only with no Home room, and once it has a name or a device. Until then, Home looks as it always did. */
export function homeSpace({m, p}) {
  if (m.rooms[p.room]) return null;
  const s = p.spaces?.[0];
  return s && (s.name.trim() || s.items.some(id => spaceAddable(m.entities[id]))) ? s : null;
}

/** A space drawn as a room: the same lists a room has, filled from its items. */
export function spaceRoom(m, s) {
  const ids = s.items.filter(id => spaceAddable(m.entities[id])), of = (...k) => ids.filter(id => k.includes(m.entities[id].kind));
  return {id: spaceKey(s), name: s.name.trim() || 'Custom', space: true, items: ids, floor: null, icon: null, picture: null, names: [],
    lights: of('light'), fans: of('fan'), switches: of('switch'), covers: of('cover'), locks: of('lock'), openings: of('opening'),
    media: [], climate: [], readings: [], cameras: [], scenes: [], alarms: [], temperature: null, humidity: null};
}

/** A room or a space by its id. */
export function roomOf({m, p}, id) {
  if (m.rooms[id]) return m.rooms[id];
  const s = isSpaceId(id) && (p.spaces || []).find(x => spaceKey(x) === id);
  return s ? spaceRoom(m, s) : null;
}

/** The first space, made when it's first needed. */
const firstSpace = p => p.spaces?.[0] || {id: 's1', name: '', items: []};
const withFirst = (p, s) => ({spaces: [s, ...(p.spaces || []).slice(1)]});

export function spaceNamePatch(p, name) { return withFirst(p, {...firstSpace(p), name: String(name || '').trim().slice(0, 60)}); }

/** Adds a device to the space, or takes it out. */
export function spaceTogglePatch(p, id) {
  const s = firstSpace(p), has = s.items.includes(id);
  return withFirst(p, {...s, items: has ? s.items.filter(x => x !== id) : [...s.items, id].slice(0, MAX_ITEMS)});
}

/** Add devices' kind filters: [id, label, test]. A garage, gate or door is a cover with `access`. */
export const SPACE_FILTERS = [
  ['all', 'All', () => true],
  ['light', 'Lights', e => e.kind === 'light'],
  ['fan', 'Fans', e => e.kind === 'fan'],
  ['switch', 'Switches', e => e.kind === 'switch'],
  ['cover', 'Shades', e => e.kind === 'cover' && !e.access],
  ['lock', 'Locks', e => e.kind === 'lock'],
  ['opening', 'Doors & windows', e => e.kind === 'opening'],
  ['garage', 'Garage doors', e => e.kind === 'cover' && e.access],
];

/**
 * What Add devices lists: [{room, items: [entity]}], by room. `found` is Find a Device's search (findDevices) for a typed query,
 * so the same words match; with nothing typed, every device it can add.
 */
export function spaceChoices(m, {q = '', kind = 'all', found = null} = {}) {
  const test = (SPACE_FILTERS.find(f => f[0] === kind) || SPACE_FILTERS[0])[2];
  const ids = q.trim() && found ? found.groups.flatMap(g => g.items.map(i => i.id)) : Object.keys(m.entities);
  const list = [...new Set(ids)].map(id => m.entities[id]).filter(e => spaceAddable(e) && test(e));
  const rooms = new Map();
  for (const e of list) { const r = m.rooms[e.room]?.name || 'No room'; if (!rooms.has(r)) rooms.set(r, []); rooms.get(r).push(e); }
  const named = [...rooms.keys()].filter(r => r !== 'No room').sort((a, b) => a.localeCompare(b));
  return [...named, ...(rooms.has('No room') ? ['No room'] : [])].map(room => ({room, items: rooms.get(room).sort((a, b) => (a.fullName || a.name).localeCompare(b.fullName || b.name))}));
}
