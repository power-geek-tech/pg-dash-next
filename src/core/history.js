// Room sensor history: which sensors a room has, the request Home Assistant answers, and the readings as
// chart points. Pure functions, so they can be tested without a browser.
import {arranged} from './arrange.js';

/** The section a room's sensors are arranged in, in the history panel: "sensors:<room>". */
export const sensorSection = roomId => `sensors:${roomId}`;

/** Every room's sensors this display hides: {room: [ids]}. They don't count toward the room's reading either. */
export const hiddenRoomSensors = p => Object.fromEntries(Object.entries(p.hidden || {}).filter(([k]) => k.startsWith('sensors:')).map(([k, ids]) => [k.slice(8), ids]));

/** The time spans the history panel offers: [id, label, hours]. */
export const HISTORY_RANGES = [['24h', '24 hours', 24], ['3d', '3 days', 72], ['7d', '7 days', 168]];
export const rangeHours = id => (HISTORY_RANGES.find(r => r[0] === id) || HISTORY_RANGES[0])[2];

/**
 * A room's temperature and humidity sensors, temperature first. Within each kind: the ones reporting
 * (in the order the room's reading uses them), then the ones that aren't. With a display profile `p`, in that
 * display's order and without the ones it hides from the panel.
 */
export function roomSensors(m, roomId, p = null) {
  const R = m.rooms?.[roomId];
  if (!R) return [];
  const ids = [];
  for (const kind of ['temperature', 'humidity']) {
    for (const id of [...(R.sources?.[kind] || []), ...(R.offline?.[kind] || []), ...(R.aside?.[kind] || [])]) if (m.sensors?.[id]) ids.push(id);
  }
  for (const id of R.air || []) if (m.sensors?.[id]) ids.push(id);   // air quality (3.1.2)
  return (p ? arranged(p, sensorSection(roomId), ids) : ids).map(id => m.sensors[id]);
}

/**
 * The sensor the panel opens on for a room: the one the room's `kind` reading comes from (the median), else
 * any of that kind, else the room's first sensor. null when the room has none.
 */
export function defaultSensor(m, roomId, kind = 'temperature', p = null) {
  const R = m.rooms?.[roomId], list = roomSensors(m, roomId, p), shown = new Set(list.map(s => s.id));
  const src = R?.sources?.[kind] || [], mid = R?.picked?.[kind] || src[Math.floor((src.length - 1) / 2)];
  return shown.has(mid) ? mid : (list.find(s => s.kind === kind) || list[0])?.id || null;
}

/** The websocket message for one sensor's history over the last `hours` (states only, no attributes). */
export function historyMessage(id, hours, now = Date.now()) {
  return {type: 'history/history_during_period', entity_ids: [id], start_time: new Date(now - hours * 36e5).toISOString(),
    end_time: new Date(now).toISOString(), minimal_response: true, no_attributes: true, significant_changes_only: false};
}

/**
 * Home Assistant's compressed history ({[id]: [{s, lu}, …]}, lu in seconds) → [[ms, value]], oldest first.
 * A state that isn't a number (unavailable, unknown) becomes a null value, so the line breaks there.
 */
export function parseHistory(res, id) {
  const rows = res?.[id];
  if (!Array.isArray(rows)) return [];
  const out = [];
  for (const r of rows) {
    const t = (r.lu ?? r.lc ?? 0) * 1000;
    const raw = r.s ?? r.state, v = raw === '' || raw == null ? NaN : Number(raw);
    out.push([t, Number.isFinite(v) ? v : null]);
  }
  return out.sort((a, b) => a[0] - b[0]);
}

/**
 * At most about `max` points for drawing, so a week of a chatty sensor stays cheap on older tablets. Each time
 * bucket keeps its lowest and highest reading (in time order), so peaks and dips survive; gaps stay gaps.
 */
export function downsample(points, max = 240) {
  if (points.length <= max) return points;
  const t0 = points[0][0], span = Math.max(1, points[points.length - 1][0] - t0), n = Math.max(1, Math.floor(max / 2));
  const out = [];
  let b = -1, lo = null, hi = null;
  const flush = () => { if (lo) out.push(...(lo === hi ? [lo] : lo[0] < hi[0] ? [lo, hi] : [hi, lo])); lo = hi = null; };
  for (const p of points) {
    if (p[1] == null) { flush(); if (out.length && out[out.length - 1][1] != null) out.push(p); continue; }   // a gap: one break
    const i = Math.min(n - 1, Math.floor((p[0] - t0) / span * n));
    if (i !== b) { flush(); b = i; }
    if (!lo || p[1] < lo[1]) lo = p;
    if (!hi || p[1] > hi[1]) hi = p;
  }
  flush();
  return out;
}

/** Low, high, average (time-weighted) and latest reading of the numeric points; null when there are none. */
export function summarize(points, end = Date.now()) {
  const nums = points.filter(p => p[1] != null);
  if (!nums.length) return null;
  let lo = Infinity, hi = -Infinity, area = 0, dur = 0;
  for (let i = 0; i < points.length; i++) {
    const [t, v] = points[i];
    if (v == null) continue;
    lo = Math.min(lo, v); hi = Math.max(hi, v);
    const dt = Math.max(0, (i + 1 < points.length ? points[i + 1][0] : end) - t);
    area += v * dt; dur += dt;
  }
  return {low: lo, high: hi, avg: dur ? area / dur : nums.reduce((n, p) => n + p[1], 0) / nums.length, last: nums[nums.length - 1][1]};
}

/** Two to five round gridline values covering lo–hi (steps of 1, 2, 5, 10…). */
export function niceTicks(lo, hi) {
  if (!(hi > lo)) { lo -= 1; hi += 1; }
  const raw = (hi - lo) / 4, mag = 10 ** Math.floor(Math.log10(raw)), step = [1, 2, 5, 10].map(k => k * mag).find(s => s >= raw) || 10 * mag;
  const out = [];
  for (let v = Math.floor(lo / step) * step; v <= hi + step * 1e-9; v += step) out.push(Math.round(v * 1e6) / 1e6);
  if (out[out.length - 1] < hi) out.push(out[out.length - 1] + step);
  return out;
}

/** The point nearest time `t` (by time), or null. */
export function pointAt(points, t) {
  let best = null;
  for (const p of points) if (p[1] != null && (!best || Math.abs(p[0] - t) < Math.abs(best[0] - t))) best = p;
  return best;
}
