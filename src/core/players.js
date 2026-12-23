// Which speakers and TVs this display uses. Settings → Media is the one list: the Media page, Home, the room panels and Around the
// house all read it from here. A player is on when it belongs to this display (its room is shown, or it was added by hand) and isn't switched off.
import {canReachRoom, MAX_HOME_PLAYERS, MAX_ADDED_PLAYERS} from './profiles.js';

const hiddenPlayers = p => (p.hidden || {}).players || [];
const homeKey = p => p.room || '';   // a display with no Home room has a list of its own

/**
 * Does Settings → Media list this speaker or TV? One in a room this display doesn't show is left out, and so is one in no room on a
 * display limited to some rooms. Those added by hand, or chosen for Home, always count.
 */
export function canShowPlayer(p, m, e) {
  if ((p.mediaAdded || []).includes(e.id)) return true;
  if (Object.values(p.roomPlayers || {}).some(ids => ids.some(id => (m.playerOf?.[id] || id) === e.id))) return true;
  return e.room ? canReachRoom(p, e.room) : !Array.isArray(p.rooms);
}

/** Switched off, under its own id or that of another copy of it: the copy shown can change when one goes offline. */
function switchedOff(p, m, id) {
  const off = hiddenPlayers(p);
  return off.includes(id) || (!(p.mediaAdded || []).includes(id) && off.some(x => m.playerOf?.[x] === id));
}

export const playerOn = (p, m, e) => !!e && canShowPlayer(p, m, e) && !switchedOff(p, m, e.id);

/** The players Settings → Media lists, on or off. One added by hand stays listed while it's offline. */
export function listedPlayers(p, m) {
  return [...m.players, ...m.offlinePlayers.filter(id => (p.mediaAdded || []).includes(id))].filter(id => canShowPlayer(p, m, m.entities[id]));
}

/** The players this display uses, for every page. */
export const playersOn = (p, m) => listedPlayers(p, m).filter(id => playerOn(p, m, m.entities[id]));

const withOff = (p, ids) => { const hidden = {...(p.hidden || {})}; if (ids.length) hidden.players = ids; else delete hidden.players; return hidden; };

/** The switch beside a listed player: the patch that turns it on or off everywhere on this display. */
export function switchPlayer(p, m, id, on) {
  const rest = hiddenPlayers(p).filter(x => x !== id && !(on && m.playerOf?.[x] === id));
  return {hidden: withOff(p, on ? rest : [...rest, id])};
}

/**
 * Any of Home Assistant's players, from the full list: the patch that adds or removes it. One PG Dash would show by itself only needs its
 * switch. The rest are added: another copy of a player already shown, one in a room that's off, one that's offline or hidden in Home Assistant.
 */
export function addPlayer(p, m, id, on) {
  const added = (p.mediaAdded || []).filter(x => x !== id), e = m.entities[id], own = e?.kind === 'media' && !e.copyOf;
  if (on) {
    const next = {...p, mediaAdded: added, ...switchPlayer(p, m, id, true)};
    const byItself = own && m.players.includes(id) && !m.mediaAll.find(x => x.id === id)?.hidden && canShowPlayer(next, m, e);
    return {hidden: next.hidden, mediaAdded: byItself ? added : [...added, id].slice(-MAX_ADDED_PLAYERS)};
  }
  // Once removed, another copy folds back into its player by itself; anything else has to be switched off too.
  return {mediaAdded: added, hidden: own ? switchPlayer(p, m, id, false).hidden : withOff(p, hiddenPlayers(p).filter(x => x !== id))};
}

/** This display's players in a room, the busiest first: playing, paused, on, then off. */
export function roomPlayersOn(p, m, roomId) {
  const score = e => (e.state === 'playing' ? 5 : e.state === 'paused' ? 4 : e.title ? 3 : e.state === 'on' ? 2 : ['off', 'standby'].includes(e.state) ? 0 : 1);
  return (m.rooms[roomId]?.media || []).map(id => m.entities[id]).filter(e => e?.available && playerOn(p, m, e)).sort((a, b) => score(b) - score(a));
}

/** A saved player id (any copy of it) → the player shown for it now, or null when it's gone from Home Assistant. */
export function resolvePlayer(m, id) {
  const shown = m.playerOf?.[id] || id;
  return m.entities[shown]?.kind === 'media' ? shown : null;
}

/**
 * The players on Home for the Home room set now, in order. Each Home room keeps its own list; until one is chosen it's automatic,
 * the room's busiest player. `auto` says which case this is. Players switched off in Settings → Media are left out.
 */
export function homePlayers({m, p, layout}) {
  const own = (p.roomPlayers || {})[homeKey(p)];
  // A phone's Home shows only the players it chose (3.1.0), so automatic there is none: the picker starts with nothing ticked.
  if (!own) return {ids: layout?.name === 'phone' ? [] : roomPlayersOn(p, m, p.room).slice(0, 1).map(e => e.id), auto: true};
  return {ids: [...new Set(own.map(id => resolvePlayer(m, id)).filter(id => id && playerOn(p, m, m.entities[id])))], auto: false};
}

/** The patch that saves Home's players for the Home room set now; null goes back to automatic. */
export function homePlayersPatch(p, ids) {
  const roomPlayers = {...(p.roomPlayers || {})};
  if (ids) roomPlayers[homeKey(p)] = [...new Set(ids)].slice(0, MAX_HOME_PLAYERS); else delete roomPlayers[homeKey(p)];
  return {roomPlayers};
}
