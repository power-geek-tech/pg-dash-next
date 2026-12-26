// A room's activity (item 122): what happened in a room, newest first, from Home Assistant's history and logbook.
// Lights, fans and switches on and off, shades and doors opened and closed, locks, motion (bunched), players, the
// thermostat's mode and its heating or cooling runs, and the temperature and humidity when they moved enough.
// Pure functions, so they can be tested without a browser. Loaded only when the popup opens.
import {parseStateRows, stateWord, whoDid, lasted} from './statehistory.js';
import {convertTemp} from './units.js';
import {zStartOfDay} from './zone.js';

export const ACTIVITY_SPANS = [['today', 'Today'], ['yesterday', 'Yesterday'], ['7d', '7 days']];
export const ACTIVITY_PAGE = 40;          // rows shown before Show more
export const MOTION_BUNCH = 5 * 6e4;      // motion from one sensor this close together is one row
export const HEAT_MIN = 10 * 6e4;         // heating or cooling runs shorter than this are left out
export const TEMP_STEP = 1;               // degrees, in the display's unit
export const HUMIDITY_STEP = 5;           // percent

/** The span's start and end: since midnight, yesterday midnight to midnight, or the last seven days with today. */
export function activitySpan(span, now = Date.now()) {
  const today = +zStartOfDay(new Date(now));
  if (span === 'yesterday') return {start: +zStartOfDay(new Date(today - 12 * 36e5)), end: today};
  if (span === '7d') { let d = today; for (let i = 0; i < 6; i++) d = +zStartOfDay(new Date(d - 12 * 36e5)); return {start: d, end: now}; }
  return {start: today, end: now};
}

const RA_KIND_OF = {light: 'light', fan: 'fan', switch: 'switch', cover: 'cover', lock: 'lock', opening: 'opening', media: 'media', climate: 'climate'};

/**
 * What a room's activity watches: [{id, kind, name, access?, unit?, from?}]. `shown` is the device ids the room's popup
 * shows on this display (its lights, fans, switches and shades), `players` its players; the room's locks, doors and
 * windows, thermostats, motion sensors and its temperature and humidity sources come from the model.
 */
export function activityItems(m, roomId, shown = [], players = [], units = {}) {
  const R = m.rooms?.[roomId];
  if (!R) return [];
  const out = [], seen = new Set();
  const add = (id, kind, extra = {}) => { if (!id || seen.has(id)) return; seen.add(id); out.push({id, kind, ...extra}); };
  const ent = id => m.entities?.[id];
  for (const id of [...shown, ...players, ...(R.locks || []), ...(R.climate || [])]) {
    const e = ent(id), kind = e && RA_KIND_OF[e.kind];
    if (kind) add(id, kind, {name: e.name, access: !!e.access});
  }
  for (const e of Object.values(m.entities || {})) if (e.kind === 'opening' && e.room === roomId) add(e.id, 'opening', {name: e.name});
  for (const id of R.motion || []) add(id, 'motion', {name: m.motion?.[id]?.name || id});
  for (const kind of ['temperature', 'humidity']) for (const id of R.sources?.[kind] || []) {
    const x = m.sensors?.[id];
    if (x) add(id, kind, {name: x.name, from: x.from || null, to: units.temp || x.from || null});
  }
  return out;
}

/** The requests: everything's states (no attributes), the thermostats' with attributes (for heating), and the logbook. */
export function activityMessages(items, start, end) {
  const iso = t => new Date(t).toISOString();
  const plain = items.filter(x => x.kind !== 'climate').map(x => x.id), clim = items.filter(x => x.kind === 'climate').map(x => x.id);
  const logged = items.filter(x => x.kind !== 'temperature' && x.kind !== 'humidity').map(x => x.id);
  const hist = (ids, attrs) => ({type: 'history/history_during_period', entity_ids: ids, start_time: iso(start), end_time: iso(end), minimal_response: !attrs, no_attributes: !attrs, significant_changes_only: false});
  return {
    history: plain.length ? hist(plain, false) : null,
    climate: clim.length ? hist(clim, true) : null,
    logbook: logged.length ? {type: 'logbook/get_events', entity_ids: logged, start_time: iso(start), end_time: iso(end)} : null,
  };
}

const RA_GONE = new Set(['unavailable', 'unknown', '']);
const RA_MOVING = new Set(['opening', 'closing', 'locking', 'unlocking']);

/** A change in words for the simple kinds, or '' when it isn't worth a row. */
function raChangeWord(kind, s, prev) {
  if (s === 'unavailable') return 'Offline';
  if (RA_GONE.has(s) || RA_MOVING.has(s)) return '';
  if (kind === 'light' || kind === 'fan' || kind === 'switch') return s === 'on' ? 'Turned on' : s === 'off' ? 'Turned off' : '';
  if (kind === 'cover') return s === 'open' ? 'Opened' : s === 'closed' ? 'Closed' : '';
  if (kind === 'lock') return stateWord('lock', s);
  if (kind === 'opening') return s === 'on' ? 'Opened' : 'Closed';
  if (kind === 'media') {
    if (s === 'playing') return prev === 'paused' ? '' : 'Started playing';
    if (s === 'off' || s === 'standby') return 'Turned off';
    return prev === 'off' || prev === 'standby' || prev === 'unavailable' ? 'Turned on' : '';
  }
  return '';
}

const RA_MODE_WORDS = {off: 'Turned off', heat: 'Set to Heat', cool: 'Set to Cool', heat_cool: 'Set to Heat & Cool', auto: 'Set to Auto', dry: 'Set to Dry', fan_only: 'Set to Fan only'};

/** Rows of Home Assistant's compressed history with attributes → [{t, s, act}], oldest first. */
function raClimateRows(res, id, start) {
  const rows = res?.[id];
  if (!Array.isArray(rows)) return [];
  let act = null;
  return rows.map(r => ({t: Math.max(start, (r.lu ?? r.lc ?? 0) * 1000), s: String(r.s ?? r.state ?? ''), a: r.a || r.attributes || null}))
    .sort((a, b) => a.t - b.t)
    .map(r => { if (r.a && 'hvac_action' in r.a) act = r.a.hvac_action || null; return {t: r.t, s: r.s, act}; });
}

/** A number from a history row, or null. */
const raNum = s => { const v = parseFloat(s); return Number.isFinite(v) && String(s).trim() !== '' ? v : null; };

/**
 * Every row of the room's activity, newest first: [{t, id, kind, name, word, by, until?}]. `res` is the plain history,
 * `clim` the thermostats' history with attributes, `log` the logbook's events, `people` {Home Assistant user id: name}.
 */
export function activityEvents(items, {res = null, clim = null, log = null, people = {}, start = 0, end = Date.now()} = {}) {
  const out = [], events = Array.isArray(log) ? log : [];
  for (const it of items) {
    const base = {id: it.id, kind: it.kind, name: it.name};
    if (it.kind === 'motion') {
      const ons = parseStateRows(res, it.id, start).filter(r => r.s === 'on' && r.t > start).map(r => r.t);
      let group = null;
      for (const t of ons) {
        if (group && t - group.until <= MOTION_BUNCH) { group.until = t; group.n++; continue; }
        group = {...base, t, until: t, n: 1, by: ''}; out.push(group);
      }
      continue;
    }
    if (it.kind === 'temperature' || it.kind === 'humidity') {
      const temp = it.kind === 'temperature', step = temp ? TEMP_STEP : HUMIDITY_STEP;
      const pts = (Array.isArray(res?.[it.id]) ? res[it.id] : []).map(r => ({t: Math.max(start, (r.lu ?? r.lc ?? 0) * 1000), v: raNum(r.s ?? r.state)}))
        .filter(p => p.v != null).sort((a, b) => a.t - b.t).map(p => ({t: p.t, v: temp && it.from && it.to ? convertTemp(p.v, it.from, it.to) : p.v}));
      const before = pts.filter(p => p.t <= start), after = pts.filter(p => p.t > start);
      let last = (before[before.length - 1] || pts[0])?.v ?? null;
      for (const p of before.length ? after : after.slice(1)) {
        if (Math.abs(p.v - last) < step) continue;
        const up = p.v > last, v = Math.round(p.v);
        out.push({...base, t: p.t, by: '', word: temp ? `${up ? 'Warmed' : 'Cooled'} to ${v}°` : `${up ? 'Rose' : 'Fell'} to ${v}%`});
        last = p.v;
      }
      continue;
    }
    if (it.kind === 'climate') {
      const rows = raClimateRows(clim, it.id, start), logs = events.filter(x => x.entity_id === it.id);
      let prevMode = rows[0]?.s ?? null, run = null;
      const close = t => { if (run && t - run.t >= HEAT_MIN) out.push({...base, t: run.t, by: '', word: `${run.act === 'cooling' ? 'Cooling' : 'Heating'} · ${lasted(t - run.t)}${t >= end ? ' so far' : ''}`}); run = null; };
      for (const [i, r] of rows.entries()) {
        if (i > 0 && r.s !== prevMode && r.t > start && !RA_GONE.has(r.s) && RA_MODE_WORDS[r.s]) {
          const who = whoDid([{t: r.t, s: r.s, by: ''}], logs, people)[0].by;
          out.push({...base, t: r.t, by: who, word: RA_MODE_WORDS[r.s]});
        }
        if (!RA_GONE.has(r.s)) prevMode = r.s;
        const busy = r.act === 'heating' || r.act === 'cooling' ? r.act : null;
        if (run && busy !== run.act) close(r.t);
        if (busy && !run) run = {t: r.t, act: busy};
      }
      close(end);
      continue;
    }
    const rows = whoDid(parseStateRows(res, it.id, start), events.filter(x => x.entity_id === it.id), people);
    let prev = rows[0]?.s ?? null, lastWord = '';
    for (const r of rows) {
      if (r.t <= start) { lastWord = raChangeWord(it.kind, r.s, prev); prev = r.s; continue; }   // the state the span began in, not a change
      const word = raChangeWord(it.kind, r.s, prev);
      if (!RA_GONE.has(r.s) || r.s === 'unavailable') prev = r.s;
      if (!word || word === lastWord) continue;
      lastWord = word;
      out.push({...base, t: r.t, by: r.by || '', word});
    }
  }
  for (const x of out) if (x.kind === 'motion') { x.word = x.n > 1 ? `Detected ${x.n} times` : 'Detected'; if (x.n === 1) delete x.until; delete x.n; }
  return out.sort((a, b) => b.t - a.t);
}
