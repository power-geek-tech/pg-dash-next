// 4.1.0: every display on every Home Assistant account, without an integration. Home Assistant 2025.12 and later keep "system
// data" for the frontend: any signed-in user can read it and follow it live, and only an administrator can write it (HA refuses a
// standard user's write). PG Dash keeps one key there, a short log of what an administrator applied to every display. Each display
// applies, to its own settings, each entry it hasn't applied yet, with the same per-property patches as the same-login path
// (propsync.js). So it's idempotent: a display that was offline catches up when it's back, one that already matches is left alone,
// and nothing else on it changes. An Undo is an entry too: each display puts back its own earlier value, only where nobody changed
// it since. No DOM here. Older Home Assistant (no system data): none of this is offered, and Every display stays per login.
import {SYNC_PROPS} from './propsync.js';

export const SHARED_KEY = 'pg_dash_shared';
export const SHARED_MAX = 100;   // entries kept; a display offline for longer than that many changes misses the oldest
export const SHARED_DAYS = 60;   // and none older than this

/** The log as stored, made safe: {v: 1, ops: [{id, prop, item, value, at} | {id, undo, at}]}, oldest first. */
export function cleanShared(value) {
  const ops = Array.isArray(value?.ops) ? value.ops : [];
  return {v: 1, ops: ops.filter(o => o && typeof o.id === 'string' && Number.isFinite(o.at) && (typeof o.undo === 'string' || (SYNC_PROPS[o.prop] && typeof o.item === 'string')))};
}

/** The log with `op` added at the end, the oldest and the stale dropped. `op` gets its id and time here. */
export function appendShared(value, op, now = Date.now(), rand = Math.random) {
  const id = `s-${now.toString(36)}-${rand().toString(36).slice(2, 8)}`;
  const ops = cleanShared(value).ops.filter(o => now - o.at < SHARED_DAYS * 864e5);
  return {value: {v: 1, ops: [...ops, {...op, id, at: now}].slice(-SHARED_MAX)}, id};
}

/**
 * Applies to display `p` every entry of `value` not in `applied` ({[opId]: {b: earlier value} | {same: 1}}), in order.
 * `entityOf(id)` gives the model's entity (All Off and Volume from need it). → {patch (the fields to save, or null), applied}.
 * `applied` is pruned to the entries still in the log.
 */
export function applyShared(p, value, applied = {}, entityOf = () => null) {
  const ops = cleanShared(value).ops, done = {...applied}, fields = {};
  let cur = p, changed = false;
  const byId = new Map(ops.map(o => [o.id, o]));
  for (const o of ops) {
    if (done[o.id]) continue;
    if (o.undo) {
      const was = byId.get(o.undo), rec = done[o.undo];
      done[o.id] = {same: 1};
      if (!was || !rec || !('b' in rec)) continue;
      const P = SYNC_PROPS[was.prop], e = entityOf(was.item);
      if (P.get(cur, was.item, e) !== was.value) continue;   // changed here since: that change stays
      const back = P.patch(cur, was.item, rec.b, e);
      if (back && !back.full) { cur = {...cur, ...back}; Object.assign(fields, back); changed = true; }
      continue;
    }
    const P = SYNC_PROPS[o.prop], e = entityOf(o.item), before = P.get(cur, o.item, e), patch = P.patch(cur, o.item, o.value, e);
    if (!patch || patch.full) { done[o.id] = {same: 1}; continue; }   // already so, or its Favorites are full
    done[o.id] = {b: before};
    cur = {...cur, ...patch}; Object.assign(fields, patch); changed = true;
  }
  for (const k of Object.keys(done)) if (!byId.has(k)) delete done[k];
  return {patch: changed ? fields : null, applied: done};
}
