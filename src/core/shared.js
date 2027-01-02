// 4.1.0: every display on every Home Assistant account, without an integration. Home Assistant 2025.12 and later keep "system
// data" for the frontend: any signed-in user can read it and follow it live, and only an administrator can write it (HA refuses a
// standard user's write). PG Dash keeps one key there, with two parts:
//   ops:  a short log of what an administrator applied to every display (the newest SHARED_MAX, none older than SHARED_DAYS);
//   last: a snapshot, the newest entry for each setting of each item, kept for good (up to SHARED_KEYS of them). A display that was
//         away for longer than the log reaches still ends with the latest value of every setting, from the snapshot.
// Each display applies, to its own settings, each entry it hasn't applied yet, with the same per-property patches as the same-login
// path (propsync.js). So it's idempotent: a display that already matches is left alone, and nothing else on it changes. An Undo is an
// entry too: each display puts back its own earlier value, only where nobody changed it since.
// Home Assistant has no compare-and-swap, so two administrators writing at the same moment can each read, add and write, and one
// write drops the other's entry. The writer keeps its own recent entries (`mergeShared`) and puts back any the next value lacks, so
// both survive; and `appendShared` reports an entry for the same setting this display hadn't seen, so the toast can say so.
// Only what's checked here is ever applied: known properties, item ids of a safe shape, and values of each property's own type.
// No DOM here. Older Home Assistant (no system data): none of this is offered, and Every display stays per login.
import {SYNC_PROPS} from './propsync.js';

export const SHARED_KEY = 'pg_dash_shared';
export const SHARED_MAX = 100;    // log entries kept
export const SHARED_DAYS = 60;    // and none older than this
export const SHARED_KEYS = 2000;  // snapshot entries kept (the oldest go first)
export const CONFLICT_MS = 10 * 60e3;   // another administrator's change to the same setting this recently is reported

const OP_ID = /^s-[a-z0-9]+-[a-z0-9]{1,8}$/;
const sh_ITEM_RE = /^[\w.:|@~-]{1,300}$/;   // entity ids, area.x, card.x, sections like room:kitchen|light.x; never __proto__ and the like
const sh_BAD_ITEM = /(^|[.|:])(__proto__|prototype|constructor)($|[.|:])/;
const sh_str = (max, re) => v => v === null || (typeof v === 'string' && v.length <= max && (!re || v === '' || re.test(v)));
const sh_bool = v => typeof v === 'boolean';
/** What each property's value may be. Anything else in the stored data is dropped, never applied. */
const sh_VALUE_OK = {
  ask: sh_bool, monitor: sh_bool, watch: sh_bool, safety: sh_bool, alloff: sh_bool, fav: sh_bool, hide: sh_bool,
  icon: sh_str(80, /^[\w:-]+$/), name: sh_str(60), place: sh_str(100, /^[\w-]+$/), contact: sh_str(30, /^[\w-]+$/),
  volume: sh_str(255, /^[a-z_]+\.[\w-]+$/), weather: sh_str(255, /^[a-z_]+\.[\w-]+$/), inside: sh_str(255, /^[a-z_]+\.[\w-]+$/),
};
export const keyOf = o => `${o.prop}\u001f${o.item}`;
const sh_itemOk = item => typeof item === 'string' && sh_ITEM_RE.test(item) && !sh_BAD_ITEM.test(item);
const sh_setOk = o => o && SYNC_PROPS[o.prop] && sh_VALUE_OK[o.prop] && sh_itemOk(o.item);
const sh_opOk = o => o && typeof o.id === 'string' && OP_ID.test(o.id) && Number.isFinite(o.at) && sh_setOk(o)
  && (typeof o.undo === 'string' ? OP_ID.test(o.undo) && sh_VALUE_OK[o.prop](o.was ?? null) : sh_VALUE_OK[o.prop](o.value ?? null));
const sh_pick = o => (typeof o.undo === 'string' ? {id: o.id, at: o.at, prop: o.prop, item: o.item, undo: o.undo, was: o.was ?? null} : {id: o.id, at: o.at, prop: o.prop, item: o.item, value: o.value ?? null});
const sh_newer = (a, b) => !b || a.at > b.at || (a.at === b.at && a.id > b.id);

/**
 * The stored value made safe: {v: 2, ops: [entry], last: {[prop␟item]: entry}}, ops oldest first. An entry is {id, at, prop, item, value}
 * or, for an Undo, {id, at, prop, item, undo: (the entry undone), was: (its value)}. A first-version value (ops only, an Undo without
 * its prop) still reads: the Undo takes its prop from the entry it undoes, and the snapshot is rebuilt from the log.
 */
export function cleanShared(value) {
  const raw = Array.isArray(value?.ops) ? value.ops : [], byId = new Map(raw.filter(o => o && typeof o.id === 'string').map(o => [o.id, o]));
  const ops = raw.map(o => (o && typeof o.undo === 'string' && !o.prop && byId.get(o.undo) ? {...o, prop: byId.get(o.undo).prop, item: byId.get(o.undo).item, was: byId.get(o.undo).value} : o))
    .filter(sh_opOk).map(sh_pick).sort((a, b) => a.at - b.at || (a.id < b.id ? -1 : 1));
  const last = Object.create(null);
  const src = value?.last && typeof value.last === 'object' && !Array.isArray(value.last) ? value.last : {};
  for (const o of Object.values(src)) if (sh_opOk(o)) { const k = keyOf(o); if (sh_newer(o, last[k])) last[k] = sh_pick(o); }
  for (const o of ops) { const k = keyOf(o); if (sh_newer(o, last[k])) last[k] = o; }
  return {v: 2, ops, last: sh_capLast(last)};
}
function sh_capLast(last) {
  const all = Object.entries(last);
  if (all.length <= SHARED_KEYS) return Object.fromEntries(all);
  return Object.fromEntries(all.sort(([, a], [, b]) => b.at - a.at).slice(0, SHARED_KEYS));
}
const sh_trim = (ops, now) => ops.filter(o => now - o.at < SHARED_DAYS * 864e5).slice(-SHARED_MAX);

/**
 * The value with `op` added: {prop, item, value} or {undo: (an entry's id)}. `op` gets its id and time here. `seen` is the value this
 * display last read: an entry for the same setting in the fresh value that `seen` lacks, from the last CONFLICT_MS, is returned as
 * `conflict` ({at}) so the toast can say another administrator changed it too. → {value, id, op, conflict}, or null when `op` isn't valid
 * (an Undo of an entry neither the log nor the snapshot has any more).
 */
export function appendShared(value, op, now = Date.now(), rand = Math.random, seen = null) {
  const cur = cleanShared(value), id = `s-${now.toString(36)}-${rand().toString(36).slice(2, 8) || '0'}`;
  let entry;
  if (typeof op.undo === 'string') {
    const was = cur.ops.find(o => o.id === op.undo) || Object.values(cur.last).find(o => o.id === op.undo);
    if (!was || was.undo) return null;
    entry = {id, at: now, prop: was.prop, item: was.item, undo: was.id, was: was.value};
  } else entry = {id, at: now, prop: op.prop, item: op.item, value: op.value ?? null};
  if (!sh_opOk(entry)) return null;
  const k = keyOf(entry), had = cur.last[k], saw = seen ? cleanShared(seen).last[k] : null;
  const conflict = had && !had.undo && had.id !== saw?.id && now - had.at < CONFLICT_MS && !(typeof op.undo === 'string' && had.id === op.undo) ? {at: had.at} : null;
  return {value: {v: 2, ops: sh_trim([...cur.ops, entry], now), last: sh_capLast({...cur.last, [k]: entry})}, id, op: entry, conflict};
}

/**
 * The value with `mine` (entries this display wrote, whole) put back where a concurrent write dropped them: in the log in time order,
 * and in the snapshot where each is still the newest for its setting. → {value, changed}. An entry superseded since is left out of the
 * snapshot, so a later change by anyone still wins.
 */
export function mergeShared(value, mine, now = Date.now()) {
  const cur = cleanShared(value), ids = new Set([...cur.ops.map(o => o.id), ...Object.values(cur.last).map(o => o.id)]);
  const lost = (mine || []).filter(o => sh_opOk(o) && !ids.has(o.id)).map(sh_pick);
  if (!lost.length) return {value: cur, changed: false};
  const last = {...cur.last};
  for (const o of lost) { const k = keyOf(o); if (sh_newer(o, last[k])) last[k] = o; }
  const ops = sh_trim([...cur.ops, ...lost].sort((a, b) => a.at - b.at || (a.id < b.id ? -1 : 1)), now);
  return {value: {v: 2, ops, last: sh_capLast(last)}, changed: true};
}

/** The entries of `mine` that `value` lacks (neither in its log nor its setting's snapshot, nor superseded there by a newer one). */
export function sharedMissing(value, mine) {
  const cur = cleanShared(value), ids = new Set(cur.ops.map(o => o.id));
  return (mine || []).filter(o => !ids.has(o.id) && !(cur.last[keyOf(o)] && !sh_newer(o, cur.last[keyOf(o)])));
}

/**
 * Applies to display `p` every entry of `value` not in `applied` ({[entryId]: {b: earlier value} | {same: 1}}): first the log, in
 * order, then any snapshot entry the log no longer has (a display that was away a long time). `entityOf(id)` gives the model's entity
 * (All Off and Volume from need it). → {patch (the fields to save, or null), applied}. `applied` is pruned to the entries still held.
 */
export function applyShared(p, value, applied = {}, entityOf = () => null) {
  const {ops, last} = cleanShared(value), done = {...applied}, fields = {};
  let cur = p, changed = false;
  const run = o => {
    if (done[o.id]) return;
    const P = SYNC_PROPS[o.prop], e = entityOf(o.item);
    if (o.undo) {
      const rec = done[o.undo];
      done[o.id] = {same: 1};
      if (!rec || !('b' in rec)) return;   // this display never took the change, so there's nothing to put back
      if (P.get(cur, o.item, e) !== o.was) return;   // changed here since: that change stays
      const back = P.patch(cur, o.item, rec.b, e);
      if (back && !back.full) { cur = {...cur, ...back}; Object.assign(fields, back); changed = true; }
      return;
    }
    const before = P.get(cur, o.item, e), patch = P.patch(cur, o.item, o.value, e);
    if (!patch || patch.full) { done[o.id] = {same: 1}; return; }   // already so, or its Favorites are full
    done[o.id] = {b: before};
    cur = {...cur, ...patch}; Object.assign(fields, patch); changed = true;
  };
  ops.forEach(run);
  // The snapshot: only a setting whose newest entry this display hasn't applied, and that the log doesn't hold (it ran just above).
  const inLog = new Set(ops.map(o => o.id));
  Object.values(last).filter(o => !inLog.has(o.id)).sort((a, b) => a.at - b.at).forEach(run);
  const keep = new Set([...inLog, ...Object.values(last).flatMap(o => (o.undo ? [o.id, o.undo] : [o.id]))]);
  for (const k of Object.keys(done)) if (!keep.has(k)) delete done[k];
  return {patch: changed ? fields : null, applied: done};
}
