// Quick Setup: presets, and the review where each page, room and device can be switched on or off before anything is saved.
// The draft under review is a whole profile, changed only through the visibility settings the dashboard already has (pages,
// rooms, hidden items, calendars, shortcuts). These choose what a display shows; they aren't permissions.
import {PRESETS, SERVICES, applyPreset, canReachRoom, hasService, togglePage} from './profiles.js';
import {arranged, hidePatch, isHidden} from './arrange.js';
import {listedPlayers, playerOn, switchPlayer} from './players.js';
import {setupPatch} from './device.js';

const MAX_SHORTCUTS = 24, MAX_SUGGESTED = 8;
/** What Quick Setup saves. Everything else in the display's profile is left alone. */
const QUICK_FIELDS = ['preset', 'services', 'rooms', 'roomsOff', 'hidden', 'calendarsOff', 'shortcuts'];
export const quickPatch = draft => Object.fromEntries(QUICK_FIELDS.map(k => [k, draft[k]]));

/** Security's lists, each in its natural order: garage doors then locks, outside doors and windows, inside doors, smoke/CO/leak sensors. */
export function securityLists(m) {
  const all = Object.values(m.entities), ops = m.openings.map(id => m.entities[id]).filter(Boolean);
  const locks = all.filter(e => e.kind === 'lock').sort((a, b) => a.fullName.localeCompare(b.fullName));
  const garages = all.filter(e => e.kind === 'cover' && e.access);
  return {locks: [...garages, ...locks].map(e => e.id), outside: ops.filter(o => o.where !== 'inside').map(o => o.id),
    inside: ops.filter(o => o.where === 'inside').map(o => o.id), safety: m.safety.filter(id => m.entities[id]),
    // 183 (GitHub #62): shutters, never a garage door, gate or door
    shutters: all.filter(e => e.kind === 'cover' && !e.access && e.deviceClass === 'shutter').sort((a, b) => a.fullName.localeCompare(b.fullName)).map(e => e.id)};
}

/** [floor id, floor name, room ids] for every floor with rooms, then the rooms on no floor ("other"). */
export function floorRooms(m) {
  return [...m.floors.map(f => [f.id, f.name, f.rooms]), ['other', 'Other', m.unassignedRooms]].filter(([, , rs]) => rs.length);
}
const floorOf = (m, roomId) => (floorRooms(m).find(([, , rs]) => rs.includes(roomId)) || ['other'])[0];

/** Is this room on here: one of the display's rooms, and not hidden from its Rooms page by hand? */
export function roomOn(p, m, roomId) { return canReachRoom(p, roomId) && !isHidden(p, `rooms:${floorOf(m, roomId)}`, `area.${roomId}`); }

/**
 * Scripts, scenes and toggles that belong to a room: placed in its area, or named after it. A personal room ("Sam's Room")
 * also matches the person's name ("Sam Sleep Mode").
 */
export function roomShortcuts(m, roomId) {
  const R = m.rooms[roomId];
  if (!R) return [];
  const plain = t => ` ${String(t).toLowerCase().replace(/['’]/g, '').replace(/[^\p{L}\p{N}]+/gu, ' ').trim()} `;
  const owner = /^(.+)['’]s\s/i.exec(R.name)?.[1], keys = [plain(R.name), ...(owner ? [plain(owner), plain(`${owner}s`)] : [])];
  return m.shortcuts.filter(id => { const e = m.entities[id]; return e?.available && (e.room === roomId || keys.some(k => plain(e.fullName).includes(k))); });
}

/** Does this room have a speaker or TV? One that's offline right now counts: it may only be unplugged. */
export function roomHasPlayers(m, roomId) { return !!roomId && [...m.players, ...m.offlinePlayers].some(id => m.entities[id]?.room === roomId); }

/**
 * What a preset suggests for this display. It sets the pages and rooms. Names, order, items hidden by hand, calendars and
 * shortcuts stay as they are, except that a display with no shortcuts is offered its room's (Bedroom and Kids' Room).
 */
export function proposePreset(p, key, m) {
  let next = applyPreset(p, key);
  if (PRESETS[key]?.mediaIfAny && !roomHasPlayers(m, p.room)) next = setPage(next, 'media', false);
  if (!PRESETS[key]?.roomShortcuts || next.shortcuts.length) return next;
  // Scenes are left for the person to add: the Home room's card already shows them.
  return {...next, shortcuts: roomShortcuts(m, p.room).filter(id => m.entities[id].domain !== 'scene').slice(0, MAX_SUGGESTED)};
}

/**
 * Setup's state with a draft to review: the chosen preset's suggestions, or the display as it is (Adjust). One already being
 * reviewed is kept. `open` is the groups showing their items; `offered` the shortcuts it began with, so one switched off stays listed.
 */
export function withDraft(s, profile, m) {
  if (!s || s.step !== 'review' || s.draft) return s;
  const draft = s.quick === 'adjust' ? profile : proposePreset(s.quick ? profile : {...profile, ...setupPatch(s)}, s.preset, m);
  return {...s, draft, open: quickGroups(draft, m).slice(0, 1).map(g => g.key), offered: [...draft.shortcuts]};
}

/**
 * The devices to review, in groups: [{key, title, items: [{sec, id, on}]}]. Only those the draft's pages and rooms can show.
 * `sec` is the section an item is hidden in (arrange.js), or 'calendars' / 'shortcuts', which have their own lists.
 */
export function quickGroups(p, m) {
  const out = [], E = id => m.entities[id];
  const add = (key, title, lists) => {
    const items = lists.flatMap(([sec, ids]) => ids.filter(Boolean).map(id => ({sec, id, on: itemOn(p, sec, id, m)})));
    if (items.length) out.push({key, title, items});
  };
  const wall = p.deviceType !== 'phone' && p.layout !== 'phone';   // a phone's Home shows no room's devices
  const rooms = floorRooms(m).flatMap(([, , rs]) => rs).filter(id => hasService(p, 'rooms') && roomOn(p, m, id) && id !== p.room);
  if (m.rooms[p.room] && (wall || hasService(p, 'rooms'))) rooms.unshift(p.room);
  for (const id of rooms) add(`room:${id}`, m.rooms[id].name, [[`room:${id}`, [...m.rooms[id].lights, ...m.rooms[id].fans, ...(m.rooms[id].switches || []), ...(m.rooms[id].covers || []).filter(x => !E(x).access || Object.hasOwn(p.placed || {}, x))]], [`scenes:${id}`, m.rooms[id].scenes]]);
  if (hasService(p, 'climate')) add('thermostats', 'Thermostats', [['thermostats', m.climates]]);
  if (hasService(p, 'media')) add('players', 'Media Players', [['players', listedPlayers(p, m)]]);
  if (hasService(p, 'security')) {
    const s = securityLists(m);
    add('cameras', 'Cameras', [['cameras', m.cameras]]);
    add('locks', 'Locks & garage', [['locks', s.locks]]);
    add('doors-out', 'Outside doors & windows', [['doors-out', s.outside]]);
    add('doors-in', 'Inside doors', [['doors-in', s.inside]]);
    add('safety', 'Smoke, CO & leaks', [['safety', s.safety]]);
  }
  if (hasService(p, 'calendar')) add('calendars', 'Calendars', [['calendars', m.calendars.map(c => c.id)]]);
  if (hasService(p, 'tasks')) add('todos', 'To-do lists', [['todos', m.todos]]);
  return out;
}

/** The shortcuts to review: the ones chosen, then the rest of the Home room's. `offered`: see withDraft. */
export function quickShortcuts(p, m, offered = []) {
  return [...new Set([...offered, ...p.shortcuts, ...roomShortcuts(m, p.room)])].filter(id => m.entities[id]).map(id => ({sec: 'shortcuts', id, on: p.shortcuts.includes(id)}));
}

function itemOn(p, sec, id, m) {
  return sec === 'players' ? playerOn(p, m, m.entities[id]) : sec === 'calendars' ? !p.calendarsOff.includes(id) : sec === 'shortcuts' ? p.shortcuts.includes(id) : !isHidden(p, sec, id);
}

/** The draft with one item switched on or off. */
export function setItem(p, sec, id, on, m) {
  if (itemOn(p, sec, id, m) === on) return p;
  if (sec === 'players') return {...p, ...switchPlayer(p, m, id, on)};
  if (sec === 'calendars') return {...p, calendarsOff: on ? p.calendarsOff.filter(x => x !== id) : [...p.calendarsOff, id]};
  if (sec === 'shortcuts') return on && p.shortcuts.length >= MAX_SHORTCUTS ? p : {...p, shortcuts: on ? [...p.shortcuts, id] : p.shortcuts.filter(x => x !== id)};
  return {...p, ...hidePatch(p, sec, id, !on)};
}

export function setPage(p, page, on) { return {...p, services: togglePage(p, page, on)}; }

/**
 * The draft with one room switched on or off. A display that shows every room remembers the ones switched off, so a room added to
 * Home Assistant later shows up by itself; one limited to some rooms remembers those. The Home room always stays one of them.
 */
export function setRoom(p, m, roomId, on) {
  const without = list => list.filter(x => x !== roomId);
  let next = p;
  if (on && isHidden(p, `rooms:${floorOf(m, roomId)}`, `area.${roomId}`)) next = {...p, ...hidePatch(p, `rooms:${floorOf(m, roomId)}`, `area.${roomId}`, false)};
  if (roomId === p.room) return next;
  if (p.rooms === 'all') return {...next, roomsOff: on ? without(p.roomsOff) : [...without(p.roomsOff), roomId]};
  return {...next, rooms: on ? [...without(p.rooms), roomId] : without(p.rooms)};
}

/** One tap in the review: `kind` is 'page', 'room', 'item', or 'rooms' / 'group' for everything in a list at once. */
export function quickTap(p, m, kind, {id, sec} = {}) {
  if (kind === 'page') return SERVICES.includes(id) ? setPage(p, id, !hasService(p, id)) : p;
  if (kind === 'room') return m.rooms[id] ? setRoom(p, m, id, !roomOn(p, m, id)) : p;
  if (kind === 'item') return setItem(p, sec, id, !itemOn(p, sec, id, m), m);
  if (kind === 'rooms') {
    const ids = Object.keys(m.rooms), on = !ids.every(r => roomOn(p, m, r));
    return ids.reduce((d, r) => setRoom(d, m, r, on), p);
  }
  const items = quickGroups(p, m).find(g => g.key === id)?.items || [], on = !items.every(i => i.on);
  return items.reduce((d, i) => setItem(d, i.sec, i.id, on, m), p);
}

/** The rooms the Rooms page shows, by floor, in this display's order: [floor id, name, room ids]. */
export function shownRooms(p, m) {
  return floorRooms(m).map(([id, name, rs]) => [id, name, arranged(p, `rooms:${id}`, rs.filter(r => canReachRoom(p, r)).map(r => `area.${r}`)).map(a => a.slice(5))])
    .filter(([, , rs]) => rs.length);
}
