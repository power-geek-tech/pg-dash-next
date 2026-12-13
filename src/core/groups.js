// Speakers playing together. Home Assistant groups players of one integration (Sonos with Sonos, Music Assistant with Music
// Assistant), so two players can group when both have a reachable copy from the same one that supports it.
import {MP} from './actions.js';

const REPUBLISH = new Set(['music_assistant', 'mass']);   // these show other makers' players as their own

const able = e => (e?.copies || []).filter(c => c.available && c.platform && c.features & MP.group);

/**
 * The copies of two players that can group, {lead, id}, or null. The copy that has the music comes first.
 * Music Assistant lists every make of speaker, but a Sonos and a Google speaker in it still don't play in step. So when one of
 * the two also groups through its maker's own integration, the other has to be in that one as well.
 */
function pairOf(leader, other) {
  const own = e => able(e).filter(c => !REPUBLISH.has(c.platform)).map(c => c.platform), a = own(leader), b = own(other);
  if ((a.length || b.length) && !a.some(x => b.includes(x))) return null;
  const from = able(leader).sort((x, y) => (y.id === leader.source) - (x.id === leader.source));
  for (const c of from) { const o = able(other).find(x => x.platform === c.platform); if (o) return {lead: c.id, id: o.id, platform: c.platform}; }
  return null;
}
const leaderOf = (m, e) => m.entities[e.group?.[0]] || e;

/** Which of `list` can play together with `e` (or already do). */
export function groupable(m, e, list) {
  const lead = leaderOf(m, e);
  return list.filter(x => x.id !== e.id && x.available && (e.group.includes(x.id) || pairOf(lead, x)));
}

/** Adds `other` to the group `e` is in, or starts one. Everyone already in it is named too: some integrations replace the whole group. */
export function joinCalls(m, e, other) {
  const lead = leaderOf(m, e), pair = pairOf(lead, other);
  if (!pair) return [];
  const now = e.group.filter(id => id !== lead.id).map(id => able(m.entities[id]).find(c => c.platform === pair.platform)?.id).filter(Boolean);
  return [{domain: 'media_player', service: 'join', data: {entity_id: pair.lead, group_members: [...new Set([...now, pair.id])]}}];
}

/** Takes a player out of its group. */
export function unjoinCalls(e) {
  const c = able(e).find(x => x.members.length > 1) || able(e)[0];
  return c ? [{domain: 'media_player', service: 'unjoin', data: {entity_id: c.id}}] : [];
}

/** Fills in `group` on every player: the shown players it plays with, itself included and the leader first; empty when it's alone. */
export function linkGroups(entities, players, playerOf) {
  for (const id of players) {
    const e = entities[id];
    const lists = e.copies.filter(c => c.available).map(c => [...new Set(c.members.map(x => playerOf[x]).filter(x => entities[x]?.available))]);
    e.group = lists.filter(l => l.length > 1 && l.includes(id)).sort((a, b) => b.length - a.length)[0] || [];
  }
}
