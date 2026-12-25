// The history popup for Security's rows: a lock, garage door, door or window, or a smoke, CO or leak sensor. Opened by
// tapping the row anywhere except its buttons. A summary, a timeline bar for the time span, and the changes, newest first,
// with who or what made each one when Home Assistant knows. Plain HTML: no chart library.
import {icon} from './icons.js';
import {esc, menuIdLine} from './html.js';
import {HISTORY_RANGES, rangeHours} from '../core/history.js';
import {stateKind, stateTone, stateWord, stateSpans, stateSummary, lasted} from '../core/statehistory.js';
import {timeText, usDate} from '../core/time.js';
import {timeLabels} from './history.js';
import {closeX} from './sheets.js';
import {zDayKey} from '../core/zone.js';

const SH_ICONS = {lock: 'lock', garage: 'garage', opening: 'door', safety: 'shield'};
const SH_KEY = {lock: [['ok', 'Locked'], ['bad', 'Unlocked'], ['off', 'Offline']], garage: [['ok', 'Closed'], ['bad', 'Open'], ['off', 'Offline']],
  opening: [['ok', 'Closed'], ['bad', 'Open'], ['off', 'Offline']], safety: [['ok', 'Clear'], ['bad', 'Detected'], ['off', 'Offline']]};

/** "7:42 PM" today, "Tue 7:42 PM" earlier. */
function whenShort(t, now, use24) {
  const d = new Date(t);
  return `${zDayKey(d) === zDayKey(now) ? '' : `${usDate(d, {weekday: 'short'})} `}${timeText(d, use24)}`;
}

/**
 * The popup. `s` is the sheet ({id, range}); `data` is what's loaded: {status: 'loading' | 'ok' | 'error', rows, start, end}.
 */
export function stateHistorySheet(ctx, s, data) {
  const {m, now, use24} = ctx, e = m.entities[s.id], kind = stateKind(e);
  if (!kind) return '';
  const inside = e.where === 'inside', name = e.fullName || e.name;
  const head = `<div class="sheet-h"><span class="iconbtn" style="background:var(--track)">${icon(e.where === 'window' ? 'window' : SH_ICONS[kind])}</span>
    <div><h2>${esc(name)}</h2><span>${esc([m.rooms[e.room]?.name, 'History'].filter(Boolean).join(' · '))}</span></div><span class="end">${closeX}</span></div>`;
  const ranges = `<div class="seg hist-range" role="group" aria-label="Time span">${HISTORY_RANGES.map(([id, label]) => `<button data-act="sh-range" data-v="${id}" aria-pressed="${id === (s.range || '24h')}">${label}</button>`).join('')}</div>`;
  const hours = rangeHours(s.range);
  let body;
  if (!data || data.status === 'loading') body = '<div class="hist-msg"><span class="spin"></span>Loading history…</div>';
  else if (data.status === 'error') body = `<div class="hist-msg"><b>History isn’t available</b><span>Home Assistant didn’t return this device’s history. The recorder may be off or set to skip it.</span><button class="btn" data-act="sh-retry">Try again</button></div>`;
  else if (!data.rows.length) body = `<div class="hist-msg"><b>Nothing recorded in the last ${esc(HISTORY_RANGES.find(r => r[2] === hours)[1])}</b><span>Home Assistant has no history for ${esc(name)} in this time.</span></div>`;
  else {
    const {rows, start, end} = data, span = end - start;
    const bar = stateSpans(rows, start, end).map(x => `<i class="sh-${stateTone(kind, x.s, inside)}" style="left:${((x.from - start) / span * 100).toFixed(2)}%;width:${((x.to - x.from) / span * 100).toFixed(2)}%" title="${esc(`${stateWord(kind, x.s)} · ${lasted(x.to - x.from)}`)}"></i>`).join('');
    const xlab = timeLabels(start, end, hours, use24).map(([f, t]) => `<span style="left:${(f * 100).toFixed(2)}%">${esc(t)}</span>`).join('');
    const key = SH_KEY[kind].map(([tone, word]) => `<span><i class="sh-${tone === 'bad' && inside && kind === 'opening' ? 'warn' : tone}"></i>${word}</span>`).join('');
    // Newest first; the first row is the state the span started in, so it isn't a change.
    const changes = rows.map((r, i) => ({...r, i, to: rows[i + 1]?.t ?? null})).filter(r => r.i > 0 || r.t > start).reverse().slice(0, 60);
    const item = r => {
      const tone = stateTone(kind, r.s, inside), held = r.to ? lasted(r.to - r.t) : '';
      const how = [whenShort(r.t, now, use24), held ? `${stateWord(kind, r.s).toLowerCase()} for ${held}` : `still ${stateWord(kind, r.s).toLowerCase()}`, r.by ? `by ${r.by}` : ''].filter(Boolean).join(' · ');
      return `<li class="sh-row"><i class="sh-dot sh-${tone}"></i><b>${esc(stateWord(kind, r.s))}</b><span>${esc(how)}</span></li>`;
    };
    body = `<p class="sh-sum">${esc(stateSummary(kind, rows, start, end))}</p>
      <div class="sh-time"><div class="sh-bar" role="img" aria-label="${esc(`${name} over the last ${HISTORY_RANGES.find(r => r[2] === hours)[1]}`)}">${bar}</div><div class="hc-x" aria-hidden="true">${xlab}</div></div>
      <div class="sh-key">${key}</div>
      ${changes.length ? `<ul class="sh-list">${changes.map(item).join('')}</ul>` : `<p class="hint">No changes in this time.</p>`}`;
  }
  return `${head}${historyControl(e)}<div class="hist-bar">${ranges}</div><div class="hist-body">${body}</div>
    <div class="sh-foot"><button class="chip ghost" data-act="more" data-id="${esc(e.id)}">${icon('info')}History &amp; details in Home Assistant</button></div>${ctx.p.showIds ? menuIdLine(e.id) : ''}`;
}

/**
 * A lock's Lock or Unlock, a garage door's Close or Open, at the top of its history (3.1.0), so a tap that meant to act needn't
 * go back to the row. The same acts as Security's buttons: unlocking and opening still ask first, and the answer comes back here.
 */
export function historyControl(e) {
  if (!e.available || e.jammed) return '';
  const btn = (act, ic, label, primary, busy) => `<div class="sh-ctl"><button class="btn${primary ? ' primary' : ''}" ${busy ? 'disabled' : `data-act="${act}" data-id="${esc(e.id)}"`}>${icon(ic)}${esc(label)}</button></div>`;
  if (e.kind === 'lock') {
    if (e.state === 'locking' || e.state === 'unlocking') return btn('', 'lock', e.state === 'locking' ? 'Locking…' : 'Unlocking…', false, true);
    return e.locked ? btn('ask-unlock', 'unlock', 'Unlock', false) : btn('lock', 'lock', 'Lock', true);
  }
  if (e.kind === 'cover' && e.access) {
    if (e.state === 'closing') return btn('', 'garage', 'Closing…', false, true);
    return e.state === 'closed' ? btn('ask-garage-open', 'garage', 'Open', false) : btn('garage-close', 'garage', 'Close', true);
  }
  return '';
}
