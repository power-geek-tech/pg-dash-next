// Media's Active players (5.1 Media redesign): which speakers and TVs the Media page lists beside its large player, and for how long.
// Playing and buffering players are always there. A paused, idle or "on" player stays for ACTIVE_TTL_MS after its last meaningful
// activity, so a Sonos paused yesterday doesn't sit in the list forever. A player picked with Start Media is listed at once, even
// while it's off, and gets the same window. Nothing here sends a command: leaving the list never pauses, stops, ungroups or turns
// anything off. No DOM, no timers: the clock is passed in, so the rules are tested with a fake one.
//
// Meaningful activity: a change of state (from Home Assistant's last_changed, so a player paused before the dashboard started is
// dated correctly, and every display agrees), of what's on (title, app or input, seen while this dashboard runs), Start Media, and
// a control pressed here. Position and volume reports never count, so a player that reports its position every second doesn't
// keep itself listed.
//
// Kept per display in the profile (`mediaActive`): `added` (Start Media: id → when) and `removed` (Remove from Active Players: id →
// its state, app and input then). A removed player comes back when one of those changes (it pauses, stops, starts again or
// switches app) or it's added by hand. The activity seen in memory is lost on a reload, which then falls back to last_changed.

export const ACTIVE_TTL_MS = 2 * 60 * 60 * 1000;
const MX_LIVE = new Set(['playing', 'buffering']);
const MX_OFF = new Set(['off', 'standby']);

/** What counts as a change of activity: state, and what's on. Not position, volume or artwork. */
export const mediaSig = e => [e.state, e.title || '', e.app || '', e.input || ''].join('|');
/** What a Remove holds back: the state, app and input, not the track, so a playlist moving to its next song doesn't bring it back. */
export const removeSig = e => [e.state, e.app || '', e.input || ''].join('|');

/**
 * The activity seen so far, brought up to date: {seen (id → {sig, at}), changed}. A player seen for the first time is dated by
 * Home Assistant's last_changed (`since`), never later than now; one whose signature changed is dated now.
 */
export function noteActivity(seen, players, now) {
  const out = {...(seen || {})};
  let changed = false;
  for (const e of players) {
    if (!e) continue;
    const sig = mediaSig(e), prev = out[e.id];
    if (!prev) { out[e.id] = {sig, at: Math.min(now, Number.isFinite(e.since) ? e.since : now)}; changed = true; }
    else if (prev.sig !== sig) { out[e.id] = {sig, at: now}; changed = true; }
  }
  return {seen: out, changed};
}

/** The profile's `mediaActive`, cleaned: {added: {id: ms}, removed: {id: sig}}. */
export function cleanActive(v) {
  const ok = id => typeof id === 'string' && /^media_player\.[\w]+$/.test(id);
  const added = {}, removed = {};
  for (const [id, at] of Object.entries(v?.added || {})) if (ok(id) && Number.isFinite(at) && at > 0) added[id] = at;
  for (const [id, sig] of Object.entries(v?.removed || {})) if (ok(id) && typeof sig === 'string' && sig.length < 600) removed[id] = sig;
  return {added, removed};
}

const mxTier = e => (MX_LIVE.has(e.state) ? 0 : e.state === 'paused' ? 1 : 2);

/**
 * The Active players, in order: [{e, at, live}]. `players` are this display's (entities), `seen` from noteActivity(), `store` the
 * profile's mediaActive, `touch` (id → ms) controls pressed here, `keep` ids that mustn't leave right now (the one being set up or
 * used in an open popup), `roomId` this display's room. Playing first (this room's first), then paused, then the rest by most recent activity; members of a group follow its leader,
 * and a group's activity is its busiest member's, so a group leaves together.
 */
export function activePlayers(players, {seen = {}, store = {}, touch = {}, keep = new Set(), now, ttl = ACTIVE_TTL_MS, roomId = null}) {
  const added = store.added || {}, removed = store.removed || {};
  const own = e => Math.max(seen[e.id]?.at || 0, added[e.id] || 0, touch[e.id] || 0);
  const byId = new Map(players.filter(Boolean).map(e => [e.id, e]));
  // A group's activity: the latest of its members shown here.
  const lastOf = e => Math.max(own(e), ...(e.group || []).map(id => byId.get(id)).filter(Boolean).map(own));
  const liveGroup = e => MX_LIVE.has(e.state) || (e.group || []).some(id => MX_LIVE.has(byId.get(id)?.state));
  const out = [];
  for (const e of byId.values()) {
    const at = lastOf(e), fresh = now - at < ttl, pinned = keep.has(e.id);
    if (!e.available && !pinned) continue;
    if (removed[e.id] != null && removed[e.id] === removeSig(e) && !pinned) continue;
    const live = e.available && liveGroup(e);
    const handAdded = added[e.id] && now - added[e.id] < ttl;
    if (live || pinned || handAdded || (!MX_OFF.has(e.state) && fresh)) out.push({e, at, live});
  }
  // Among those playing, this display's room first.
  const here = x => (mxTier(x.e) === 0 && roomId && x.e.room === roomId ? 0 : 1);
  out.sort((a, b) => mxTier(a.e) - mxTier(b.e) || here(a) - here(b) || b.at - a.at || a.e.name.localeCompare(b.e.name));
  // Members right after their leader (the first of a group that's listed), in the leader's place.
  const placed = new Set(), ordered = [];
  for (const x of out) {
    if (placed.has(x.e.id)) continue;
    const mates = (x.e.group || []).length > 1 ? out.filter(y => y !== x && x.e.group.includes(y.e.id)) : [];
    for (const y of [x, ...mates]) if (!placed.has(y.e.id)) { placed.add(y.e.id); ordered.push(y); }
  }
  return ordered;
}

/**
 * When the list next changes by itself: the soonest moment a listed player that isn't playing reaches the end of its window, or
 * null. One timer for the whole list, set again after each change.
 */
export function nextExpiry(entries, {store = {}, keep = new Set(), now, ttl = ACTIVE_TTL_MS}) {
  let soonest = null;
  for (const {e, at, live} of entries) {
    if (live || keep.has(e.id)) continue;
    const ends = Math.max(at, store.added?.[e.id] || 0) + ttl;
    if (ends > now && (soonest == null || ends < soonest)) soonest = ends;
  }
  return soonest;
}

/** Start Media: the patch for `mediaActive` that lists `id` from now, and forgets an earlier Remove. */
export function addActive(store, id, now) {
  const {added, removed} = cleanActive(store);
  const {[id]: _gone, ...rest} = removed;
  return {added: {...added, [id]: now}, removed: rest};
}

/** Remove from Active Players: hidden until the player's signature changes, or it's added again. Playback isn't touched. */
export function removeActive(store, e) {
  const {added, removed} = cleanActive(store);
  const {[e.id]: _gone, ...rest} = added;
  return {added: rest, removed: {...removed, [e.id]: removeSig(e)}};
}

/**
 * `mediaActive` without what no longer matters: Start Media marks past their window, and removals whose player has moved on (or is
 * gone). Returns null when nothing would change, so the profile isn't written for nothing.
 */
export function pruneActive(store, players, now, ttl = ACTIVE_TTL_MS) {
  const {added, removed} = cleanActive(store), byId = new Map(players.filter(Boolean).map(e => [e.id, e]));
  const a = Object.fromEntries(Object.entries(added).filter(([, at]) => now - at < ttl));
  const r = Object.fromEntries(Object.entries(removed).filter(([id, sig]) => byId.has(id) && removeSig(byId.get(id)) === sig));
  return Object.keys(a).length === Object.keys(added).length && Object.keys(r).length === Object.keys(removed).length ? null : {added: a, removed: r};
}

/**
 * The player shown large: the one chosen, while it's listed; otherwise something playing in this display's room, anything playing,
 * then this room's, then the first listed. Null when nothing is active (the page shows Start Media).
 */
export function pickActive(entries, selected, roomId) {
  const es = entries.map(x => x.e), picked = es.find(e => e.id === selected);
  if (picked) return picked;
  return es.find(e => e.room === roomId && MX_LIVE.has(e.state)) || es.find(e => MX_LIVE.has(e.state)) || es.find(e => e.room === roomId) || es[0] || null;
}
