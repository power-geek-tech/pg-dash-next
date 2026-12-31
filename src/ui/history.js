// The sensor history panel: one room's temperature and humidity sensors, a time span, and a line graph of the
// chosen sensor's Home Assistant history. Opened from Climate (tap or hold a room) and from a room panel's
// temperature or humidity. The graph is plain SVG with HTML labels: no chart library, cheap on older tablets.
import {icon} from './icons.js';
import {esc, menuIdLine} from './html.js';
import {HISTORY_RANGES, rangeHours, roomSensors, sensorSection, summarize, niceTicks} from '../core/history.js';
import {itemBits, sectionAttr} from './arrange.js';
import {timeText, usDate} from '../core/time.js';
import {closeX} from './sheets.js';
import {zDate, zDay, zDayKey, zHour, zMonth, zYear} from '../core/zone.js';

const sensorIcon = kind => (kind === 'humidity' ? 'droplet' : kind?.startsWith('u:') ? 'gauge' : 'thermo');

/** "71.2°" or "45%": temperature to a tenth, humidity whole. */
export function reading(v, kind) {
  if (v == null) return '–';
  if (kind?.startsWith('u:')) { const u = kind.slice(2); return `${Math.abs(v) >= 100 ? Math.round(v).toLocaleString('en-US') : +(+v).toFixed(1)}${u ? `${u === '%' ? '' : ' '}${u}` : ''}`; }   // a car's reading, in its own unit
  return kind === 'humidity' ? `${Math.round(v)}%` : `${(Math.round(v * 10) / 10).toFixed(1)}°`;
}

/** Labels along the bottom: every 6 hours over a day, each midnight over several days. [fraction, text]. */
export function timeLabels(start, end, hours, use24 = false) {
  const out = [], span = end - start;
  const at = (d, h, day = 0) => zDate(zYear(d), zMonth(d), zDay(d) + day, h);   // a whole hour, in the zone followed (3.5.0)
  const s0 = new Date(start);
  if (hours <= 24) {
    for (let d = at(s0, Math.ceil(zHour(s0) / 6) * 6); d.getTime() <= end; d = at(d, zHour(d) + 6)) {
      const f = (d.getTime() - start) / span;
      if (f > 0.04 && f < 0.96) out.push([f, use24 ? `${String(zHour(d)).padStart(2, '0')}:00` : `${zHour(d) % 12 || 12} ${zHour(d) < 12 ? 'AM' : 'PM'}`]);
    }
  } else {
    for (let d = at(s0, 0, 1); d.getTime() <= end; d = at(d, 0, 1)) {
      const f = (d.getTime() - start) / span;
      if (f > 0.03 && f < 0.97) out.push([f, usDate(d, {weekday: 'short'})]);
    }
  }
  return out;
}

/**
 * The graph's geometry: y range from round gridlines, and the line (broken at gaps, held flat to now) and the
 * area under it as SVG paths in a 1000×300 box.
 */
export function chartPaths(points, start, end) {
  const nums = points.filter(p => p[1] != null);
  if (!nums.length) return null;
  const ticks = niceTicks(Math.min(...nums.map(p => p[1])), Math.max(...nums.map(p => p[1])));
  const lo = ticks[0], hi = ticks[ticks.length - 1];
  const X = t => ((Math.min(end, Math.max(start, t)) - start) / (end - start) * 1000).toFixed(1);
  const Y = v => ((hi - v) / (hi - lo) * 300).toFixed(1);
  const segs = [];
  let cur = null;
  points.forEach((p, i) => {
    if (p[1] == null) { cur = null; return; }
    if (!cur) segs.push(cur = []);
    cur.push([X(p[0]), Y(p[1])]);
    // A reading holds until the next one: flat to now after the latest, and up to the moment a sensor dropped out.
    const next = points[i + 1];
    if (!next) cur.push([X(end), Y(p[1])]);
    else if (next[1] == null) cur.push([X(next[0]), Y(p[1])]);
  });
  const line = segs.map(s => `M${s.map(q => q.join(' ')).join('L')}`).join('');
  const area = segs.map(s => `M${s[0][0]} 300L${s.map(q => q.join(' ')).join('L')}L${s[s.length - 1][0]} 300Z`).join('');
  return {ticks, lo, hi, line, area};
}

/**
 * The panel. `s` is the sheet ({room, id, range}); `data` is what's loaded for that sensor and span:
 * {status: 'loading' | 'ok' | 'error', points, start, end}.
 */
export function historySheet(ctx, s, data) {
  const {m} = ctx, R = m.rooms[s.room], sec = sensorSection(s.room);
  // The sensor buttons are an arrangeable section: hold one to rename, move or hide it on this display.
  const all = roomSensors(m, s.room), list = roomSensors(m, s.room, ctx.p), hiddenN = all.length - list.length;
  const sel = list.find(x => x.id === s.id) || null;
  const kind = sel?.kind || 'temperature';
  const head = `<div class="sheet-h"><span class="iconbtn" style="background:var(--track)">${icon(sensorIcon(kind))}</span>
    <div><h2>${esc(R?.name || 'Room')}</h2><span>Sensor history</span></div><span class="end">${closeX}</span></div>`;
  const showHidden = hiddenN ? `<button class="chip ghost hs-hidden" data-act="show-hidden" data-sec="${esc(sec)}">${icon('eyeoff')}Hidden (${hiddenN})</button>` : '';
  if (!all.length) {
    return `${head}<div class="hist-empty">${icon('thermo')}<b>No sensors to show</b><span>${esc(R?.name || 'This room')} has no temperature, humidity or air-quality sensors in Home Assistant. Assign one to this area to see its history here.</span></div>`;
  }
  if (!sel) {
    return `${head}<div class="hist-empty">${icon('eyeoff')}<b>Every sensor here is hidden</b><span>${esc(R?.name || 'This room')}'s sensors are hidden from this panel on this display.</span>${showHidden}</div>`;
  }
  const chip = x => {
    const b = itemBits(ctx, sec, x.id);
    return `<button class="chip hs-pick ${x.kind === 'humidity' ? 'hum' : ''}${x.available ? '' : ' off'}${b.cls}" ${b.on ? '' : `data-act="hist-sensor" data-id="${esc(x.id)}"`} ${b.attrs} aria-pressed="${x.id === sel.id}" data-key="hs-${esc(x.id)}${b.on ? '-mv' : ''}">${b.badge}${icon(sensorIcon(x.kind))}<span class="nm">${esc(x.name)}</span><b class="num">${x.available ? esc(reading(x.value, x.kind)) : 'Offline'}</b></button>`;
  };
  const picker = `<div class="hist-sensors" role="group" aria-label="Sensor" ${sectionAttr(sec)}>${list.map(chip).join('')}${showHidden}</div>`;
  const hours = rangeHours(s.range);
  const ranges = `<div class="seg hist-range" role="group" aria-label="Time span">${HISTORY_RANGES.map(([id, label]) => `<button data-act="hist-range" data-v="${id}" aria-pressed="${id === (s.range || '24h')}">${label}</button>`).join('')}</div>`;
  const note = sel.available ? '' : `<p class="hint hist-note">${icon('alert')}This sensor isn’t reporting right now. Its earlier readings are shown.</p>`;
  let body;
  if (!data || data.status === 'loading') body = `<div class="hist-msg"><span class="spin"></span>Loading history…</div>`;
  else if (data.status === 'error') body = `<div class="hist-msg"><b>History isn’t available</b><span>Home Assistant didn’t return this sensor’s history. The recorder may be off or set to skip it.</span><button class="btn" data-act="hist-retry">Try again</button></div>`;
  else {
    const g = chartPaths(data.points, data.start, data.end), st = summarize(data.points, data.end);
    if (!g || !st) body = `<div class="hist-msg"><b>No readings in the last ${esc(HISTORY_RANGES.find(r => r[2] === hours)[1])}</b><span>Home Assistant has nothing recorded for ${esc(sel.name)} in this time.</span></div>`;
    else {
      const stats = [['Now', sel.available ? reading(sel.value, kind) : 'Offline'], ['Low', reading(st.low, kind)], ['High', reading(st.high, kind)], ['Average', reading(st.avg, kind)]]
        .map(([k, v]) => `<div class="hstat"><span>${k}</span><b class="num">${esc(v)}</b></div>`).join('');
      const grid = g.ticks.map(v => `M0 ${((g.hi - v) / (g.hi - g.lo) * 300).toFixed(1)}H1000`).join('');
      const ylab = g.ticks.map(v => `<span style="top:${((g.hi - v) / (g.hi - g.lo) * 100).toFixed(2)}%">${kind === 'humidity' ? `${v}%` : kind.startsWith('u:') ? esc(v) : `${v}°`}</span>`).join('');
      const xlab = timeLabels(data.start, data.end, hours, ctx.use24).map(([f, t]) => `<span style="left:${(f * 100).toFixed(2)}%">${esc(t)}</span>`).join('');
      body = `<div class="hstats">${stats}</div>
        <div class="hchart ${esc(kind)}" data-hc="${esc(`${sel.id}|${s.range || '24h'}`)}" data-kind="${esc(kind)}" data-start="${data.start}" data-end="${data.end}" data-lo="${g.lo}" data-hi="${g.hi}">
          <div class="hc-y" aria-hidden="true">${ylab}</div>
          <div class="hc-plot"><svg viewBox="0 0 1000 300" preserveAspectRatio="none" aria-hidden="true">
            <path d="${grid}" class="hc-grid" vector-effect="non-scaling-stroke"/><path d="${g.area}" class="hc-area"/><path d="${g.line}" class="hc-line" vector-effect="non-scaling-stroke"/></svg>
            <div class="hc-cur" hidden><i></i></div></div>
          <div class="hc-x" aria-hidden="true">${xlab}</div>
        </div>
        <p class="hc-read" aria-live="polite">Touch the graph to read a value.</p>`;
    }
  }
  return `${head}${picker}<div class="hist-bar">${ranges}</div>${note}<div class="hist-body">${body}</div>${sel && ctx.p.showIds ? menuIdLine(sel.id) : ''}`;
}

/** The readout while a finger is on the graph: "71.4° · Tue 3:20 PM". */
export function readoutText(p, kind, now = new Date(), use24 = false) {
  const d = new Date(p[0]);
  const day = zDayKey(d) === zDayKey(now) ? 'Today' : usDate(d, {weekday: 'short'});
  return `${reading(p[1], kind)} · ${day} ${timeText(d, use24)}`;
}
