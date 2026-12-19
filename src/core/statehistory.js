// History for things that are open or closed rather than numbers: locks, garage doors, doors and windows, and smoke,
// CO and leak sensors (Security's lists). The requests Home Assistant answers, its states as spans of time, a summary,
// and who or what made each change. Pure functions, so they can be tested without a browser. Numbers are history.js's.

/** Which of Security's kinds a device is: 'lock', 'garage', 'opening' or 'safety'; null for anything else. */
export function stateKind(e) {
  if (!e) return null;
  if (e.kind === 'lock') return 'lock';
  if (e.kind === 'cover' && e.access) return 'garage';
  if (e.kind === 'opening' || e.kind === 'safety') return e.kind;
  return null;
}

/** One device's states over the last `hours`. A lock's attributes come too, for its `changed_by`. */
export function stateHistoryMessage(id, hours, now = Date.now(), attributes = false) {
  return {type: 'history/history_during_period', entity_ids: [id], start_time: new Date(now - hours * 36e5).toISOString(),
    end_time: new Date(now).toISOString(), minimal_response: !attributes, no_attributes: !attributes, significant_changes_only: false};
}

/** The logbook for one device over the last `hours`: it says which person, automation or script made each change. */
export function logbookMessage(id, hours, now = Date.now()) {
  return {type: 'logbook/get_events', entity_ids: [id], start_time: new Date(now - hours * 36e5).toISOString(), end_time: new Date(now).toISOString()};
}

const STATE_OFF = new Set(['unavailable', 'unknown', '']);
/**
 * Home Assistant's compressed history ({[id]: [{s, a, lc, lu}, …]}, times in seconds) → [{t, s, by}], oldest first, one
 * row per change of state (an attribute-only update is not a change). The first row can predate the span: it's pinned to
 * `start`. `by` is a lock's own `changed_by` ("Keypad"), when it reports one.
 */
export function parseStateRows(res, id, start = 0) {
  const rows = res?.[id];
  if (!Array.isArray(rows)) return [];
  const all = rows.map(r => ({t: Math.max(start, (r.lc ?? r.lu ?? 0) * 1000), s: String(r.s ?? r.state ?? ''), by: r.a?.changed_by || r.attributes?.changed_by || ''}))
    .sort((a, b) => a.t - b.t), out = [];
  for (const r of all) {
    const last = out[out.length - 1];
    if (last && last.s === r.s) { if (!last.by && r.by && r.t - last.t < 5e3) last.by = r.by; continue; }
    out.push({t: r.t, s: r.s, by: r.by ? String(r.by) : ''});
  }
  return out;
}

/**
 * How a state reads: 'ok' (locked, closed, clear), 'bad' (unlocked, open, detected, jammed), 'warn' (an inside door
 * open, or a lock or door moving) or 'off' (offline: never shown as locked or closed).
 */
export function stateTone(kind, s, inside = false) {
  if (STATE_OFF.has(s)) return 'off';
  if (kind === 'lock') return s === 'locked' ? 'ok' : s === 'locking' || s === 'unlocking' ? 'warn' : 'bad';
  if (kind === 'garage') return s === 'closed' ? 'ok' : s === 'opening' || s === 'closing' ? 'warn' : 'bad';
  if (kind === 'opening') return s === 'on' ? (inside ? 'warn' : 'bad') : 'ok';
  return s === 'on' ? 'bad' : 'ok';
}

/** A change in words: "Locked", "Unlocked", "Opened", "Closed", "Detected", "Cleared", "Offline". */
export function stateWord(kind, s) {
  if (STATE_OFF.has(s)) return 'Offline';
  if (kind === 'lock') return {locked: 'Locked', unlocked: 'Unlocked', jammed: 'Jammed', locking: 'Locking', unlocking: 'Unlocking', open: 'Opened', opening: 'Opening'}[s] || s;
  if (kind === 'garage') return {closed: 'Closed', open: 'Opened', opening: 'Opening', closing: 'Closing'}[s] || s;
  if (kind === 'safety') return s === 'on' ? 'Detected' : 'Cleared';
  return s === 'on' ? 'Opened' : 'Closed';
}

/** Whether a state is the one the summary counts: unlocked or open, open, or detected (moving and offline aren't). */
const stateActive = (kind, s) => (kind === 'lock' ? s === 'unlocked' || s === 'open' : kind === 'garage' ? s === 'open' : s === 'on');

/** The rows as spans of time from `start` to `end`: [{from, to, s}]. Before the first row, nothing is known. */
export function stateSpans(rows, start, end) {
  return rows.map((r, i) => ({from: Math.max(start, r.t), to: Math.min(end, rows[i + 1]?.t ?? end), s: r.s})).filter(x => x.to > x.from);
}

/** "3 min", "2 h 5 min", "3 days": how long something lasted. */
export function lasted(ms) {
  const min = Math.round(ms / 6e4);
  if (min < 1) return 'under a minute';
  if (min < 60) return `${min} min`;
  const h = Math.floor(min / 60), m = min % 60;
  if (h < 24) return m ? `${h} h ${m} min` : `${h} h`;
  const d = Math.round(h / 24);
  return `${d} day${d === 1 ? '' : 's'}`;
}

/**
 * The line at the top: "Opened 6 times · longest 14 min", "Unlocked once · 3 min", "Locked the whole time",
 * "Clear the whole time". The first row (the state the span started in) only counts toward how long.
 */
export function stateSummary(kind, rows, start, end) {
  const spans = stateSpans(rows, start, end), on = spans.filter(x => stateActive(kind, x.s));
  const times = rows.filter((r, i) => i > 0 && r.t > start && stateActive(kind, r.s)).length;
  const verb = {lock: 'Unlocked', garage: 'Opened', opening: 'Opened', safety: 'Detected'}[kind];
  if (!spans.length) return 'Nothing recorded';
  if (!on.length) {
    const quiet = spans.every(x => !STATE_OFF.has(x.s));
    return quiet ? {lock: 'Locked the whole time', garage: 'Closed the whole time', opening: 'Closed the whole time', safety: 'Clear the whole time'}[kind] : `Not ${verb.toLowerCase()}`;
  }
  const longest = Math.max(...on.map(x => x.to - x.from)), n = Math.max(1, times);
  return `${verb} ${n === 1 ? 'once' : `${n} times`} · ${n === 1 ? '' : 'longest '}${lasted(longest)}`;
}

/**
 * Who or what made each change, from the logbook: a person's name (Home Assistant user → person entity), else the
 * automation, script or device that did it. A lock's own `changed_by` stays when the logbook names no one.
 * `events`: logbook rows [{when (s), state, context_user_id, context_name, context_entity_id_name}]; `people`: {user id: name}.
 */
export function whoDid(rows, events, people = {}) {
  if (!Array.isArray(events) || !events.length) return rows;
  return rows.map(r => {
    const ev = events.find(x => x.state === r.s && Math.abs(x.when * 1000 - r.t) < 3e3);
    const name = ev && (people[ev.context_user_id] || ev.context_name || ev.context_entity_id_name || '');
    return name ? {...r, by: name} : r;
  });
}
