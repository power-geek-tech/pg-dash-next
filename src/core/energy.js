// Home's Energy card (2.38.0): the power the house is using now, and a small graph of the last few hours.
// Where it comes from, per display (`profile.energy`): null is off (every display that had PG Dash before 2.38.0),
// 'auto' reads the power sensors in Home Assistant's Energy dashboard settings (energy/get_prefs: the grid's, the
// solar panels' and the batteries' "stat_rate"), and an entity id is one sensor chosen by hand. No DOM here.

export const ENERGY_HOURS = 6;        // what the graph covers
export const ENERGY_STEP = 5 * 60e3;  // one point every five minutes: 72 points, drawn once per load
export const ENERGY_REFRESH = 5 * 60e3;

const ENERGY_KINDS = ['grid', 'solar', 'battery'];

/**
 * The Energy dashboard's power sensors, by kind: {grid: [{id, sign}], solar: [...], battery: [...]}. Home Assistant has
 * kept these in a few shapes since it added them, so any `stat_rate` under a source counts, wherever it's nested;
 * `stat_rate_negate` flips one, and a pair of `stat_rate_from` and `stat_rate_to` (in and out) counts the second as minus.
 * Grid power is plus while drawing from the grid, battery power plus while discharging, so their sum is what the house uses.
 */
export function energyRates(prefs) {
  const out = {grid: [], solar: [], battery: []};
  const add = (kind, id, sign) => { if (typeof id === 'string' && /^sensor\.\w+$/.test(id) && !out[kind].some(r => r.id === id)) out[kind].push({id, sign}); };
  const walk = (v, kind, depth = 0) => {
    if (depth > 5 || !v || typeof v !== 'object') return;
    if (Array.isArray(v)) { v.forEach(x => walk(x, kind, depth + 1)); return; }
    add(kind, v.stat_rate, v.stat_rate_negate === true ? -1 : 1);
    add(kind, v.stat_rate_from, 1);
    add(kind, v.stat_rate_to, -1);
    for (const x of Object.values(v)) if (x && typeof x === 'object') walk(x, kind, depth + 1);
  };
  for (const src of Array.isArray(prefs?.energy_sources) ? prefs.energy_sources : []) if (ENERGY_KINDS.includes(src?.type)) walk(src, src.type);
  return out;
}
export const hasRates = rates => !!rates && ENERGY_KINDS.some(k => rates[k]?.length);

/** Is this a power sensor (watts or kilowatts)? */
export const isPowerSensor = s => !!s && s.attributes?.device_class === 'power' && /^(m|k|M|G)?W$/.test(s.attributes?.unit_of_measurement || '');

/** A sensor's reading in watts, or null while it has none. */
export function watts(s) {
  const v = Number(s?.state);
  if (s?.state === '' || s?.state == null || !Number.isFinite(v)) return null;
  return v * ({mW: 1e-3, kW: 1e3, MW: 1e6, GW: 1e9}[s.attributes?.unit_of_measurement] || 1);
}

/** What the card reads: [{id, sign, kind}], or null when the display shows no Energy card. */
export function energyParts(p, rates, states) {
  if (!p?.energy) return null;
  if (p.energy === 'auto') { const parts = ENERGY_KINDS.flatMap(kind => (rates?.[kind] || []).map(r => ({...r, kind}))).filter(r => states?.[r.id]); return parts.length ? parts : null; }
  return states?.[p.energy] ? [{id: p.energy, sign: 1, kind: 'use'}] : null;
}

/**
 * Now: {use, by: {grid, solar, battery}, missing} in watts. `use` is the house's total only when every sensor is reporting:
 * with the grid out and solar at 900 W the house isn't using 900 W, so `use` is null and `missing` names the kinds that
 * aren't reporting (the card says so). `by` still has what the others read. Null `use` and no `missing`: nothing set up.
 */
export function energyNow(parts, states) {
  const by = {}, known = [], missing = [];
  for (const r of parts || []) {
    const w = watts(states[r.id]);
    if (w == null) { if (!missing.includes(r.kind)) missing.push(r.kind); continue; }
    known.push(r.sign * w);
    by[r.kind] = (by[r.kind] || 0) + r.sign * w;
  }
  for (const k of missing) delete by[k];   // half a grid pair (in without out) isn't the grid's power either
  return {use: known.length && !missing.length ? known.reduce((a, b) => a + b, 0) : null, by, missing};
}

/**
 * The graph's points from each sensor's history ({id: [[ms, value|null]]}, in its own unit): every five minutes, the sum of
 * each sensor's last reading by then, in watts. A time where any of them had no reading (not yet, or unavailable) is a gap
 * (null), so a partial sum is never drawn as the house's use.
 */
export function energySeries(parts, hist, states, start, end) {
  const scale = id => (watts({state: '1', attributes: states?.[id]?.attributes}) ?? 1);
  const out = [];
  for (let t = start; t <= end; t += ENERGY_STEP) {
    let sum = null;
    for (const r of parts || []) {
      const pts = hist?.[r.id] || [];
      let v = null;
      for (let i = pts.length - 1; i >= 0; i--) if (pts[i][0] <= t) { v = pts[i][1]; break; }
      if (v == null) { sum = null; break; }
      sum = (sum || 0) + r.sign * v * scale(r.id);
    }
    out.push([t, sum]);
  }
  return out;
}

/** "640 W", "1.24 kW", "12.5 kW". */
export function powerText(w) {
  if (w == null || !Number.isFinite(w)) return '–';
  const a = Math.abs(w), sign = w < 0 ? '−' : '';
  if (a < 1000) return `${sign}${Math.round(a)} W`;
  return `${sign}${(a / 1000).toFixed(a < 1e4 ? 2 : 1)} kW`;
}

/** An SVG path for the graph in a `w`×`h` box, from 0 (or the lowest reading, if below 0) to the highest. Gaps break the line. */
export function sparkPath(points, w, h) {
  const vals = points.map(p => p[1]).filter(v => v != null);
  if (vals.length < 2) return {line: '', area: '', hi: null};
  const lo = Math.min(0, ...vals), hi = Math.max(...vals), span = Math.max(1, hi - lo), n = points.length - 1;
  const x = i => (i / n * w).toFixed(1), y = v => (h - 2 - (v - lo) / span * (h - 4)).toFixed(1);
  let line = '', area = '', run = [];
  const close = () => { if (run.length > 1) area += `M${run[0][0]},${h}L${run.map(q => q.join(',')).join('L')}L${run[run.length - 1][0]},${h}Z`; run = []; };
  points.forEach(([, v], i) => {
    if (v == null) { close(); return; }
    line += `${run.length ? 'L' : 'M'}${x(i)},${y(v)}`;
    run.push([x(i), y(v)]);
  });
  close();
  return {line, area, hi};
}
