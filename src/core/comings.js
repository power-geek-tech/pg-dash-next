// Who came and went (3.2.0): the family's arrivals and departures over the last day, from the person entities' history.
// No DOM here. Home Assistant keeps each person's state: home, not_home or the name of a zone they're in.

export const COMINGS_HOURS = 24;
const COMINGS_SKIP = new Set(['unknown', 'unavailable', '', null, undefined]);

/** The history request for these people over the last day. Only states, no attributes. */
export function comingsMessage(ids, now = Date.now()) {
  return {type: 'history/history_during_period', entity_ids: ids, start_time: new Date(now - COMINGS_HOURS * 36e5).toISOString(),
    end_time: new Date(now).toISOString(), minimal_response: true, no_attributes: true};
}

/**
 * The changes, newest first: [{id, kind, where, at}]. kind is 'home' (got home), 'left' (left home) or 'zone' (got to a zone,
 * `where`). A step through unknown or unavailable is skipped, so a phone that drops out and back in isn't a trip.
 */
export function comingsFrom(result, ids, max = 12) {
  const out = [];
  for (const id of ids) {
    let was = null;
    for (const r of result?.[id] || []) {
      const s = r?.s, at = (r.lc ?? r.lu) * 1000;
      if (COMINGS_SKIP.has(s) || !Number.isFinite(at)) continue;
      if (was !== null && s !== was) {
        if (s === 'home') out.push({id, kind: 'home', where: 'Home', at});
        else if (was === 'home') out.push({id, kind: 'left', where: s === 'not_home' ? '' : s, at});
        else if (s !== 'not_home') out.push({id, kind: 'zone', where: s, at});
      }
      was = s;
    }
  }
  return out.sort((a, b) => b.at - a.at).slice(0, max);
}

/** What a change says: "got home", "left home", "got to Work". */
export const comingsText = c => (c.kind === 'home' ? 'got home' : c.kind === 'left' ? 'left home' : `got to ${c.where}`);

/** The people's states now, so a new arrival asks for the history again at once. */
export const comingsKey = (ids, states) => ids.map(id => `${id}=${states?.[id]?.state}`).join();
