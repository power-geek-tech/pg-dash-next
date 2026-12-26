// The room activity popup (item 122): what happened in a room, newest first, under a heading per day. Opened from the
// room popup's clock button; loads only then. Plain HTML.
import {icon} from './icons.js';
import {esc} from './html.js';
import {closeX} from './sheets.js';
import {ACTIVITY_SPANS, ACTIVITY_PAGE} from '../core/roomactivity.js';
import {timeText, usDate} from '../core/time.js';
import {zDayKey, zStartOfDay} from '../core/zone.js';

const RA_ICONS = {light: 'bulb', fan: 'fan', switch: 'plug', cover: 'shade', lock: 'lock', opening: 'door', media: 'speaker', climate: 'thermo', motion: 'people', temperature: 'thermo', humidity: 'droplet'};
const RA_EMPTY = {today: 'Nothing happened in this room today', yesterday: 'Nothing happened in this room yesterday', '7d': 'Nothing happened in this room in the last 7 days'};

/** "Today", "Yesterday", or "Tuesday, Dec 22". */
function raDayTitle(t, now) {
  const today = +zStartOfDay(new Date(now)), d = new Date(t);
  if (zDayKey(d) === zDayKey(new Date(now))) return 'Today';
  if (zDayKey(d) === zDayKey(new Date(today - 12 * 36e5))) return 'Yesterday';
  return usDate(d, {weekday: 'long', month: 'short', day: 'numeric'});
}

/** The popup. `s` is the sheet ({room, span, more}); `data` what's loaded: {status: 'loading' | 'ok' | 'error', rows}. */
export function roomActivitySheet(ctx, s, data) {
  const {m, now, use24} = ctx, R = m.rooms[s.room];
  if (!R) return '';
  const head = `<div class="sheet-h"><span class="iconbtn" style="background:var(--track)">${icon('clock')}</span>
    <div><h2>${esc(R.name)}</h2><span>Room activity</span></div><span class="end">${closeX}</span></div>`;
  const span = s.span || 'today';
  const spans = `<div class="seg hist-range" role="group" aria-label="Time span">${ACTIVITY_SPANS.map(([id, label]) => `<button data-act="ra-span" data-v="${id}" aria-pressed="${id === span}">${label}</button>`).join('')}</div>`;
  let body;
  if (!data || data.status === 'loading') body = '<div class="hist-msg"><span class="spin"></span>Loading activity…</div>';
  else if (data.status === 'error') body = '<div class="hist-msg"><b>Activity isn’t available</b><span>Home Assistant didn’t return this room’s history. The recorder may be off or busy.</span><button class="btn" data-act="ra-retry">Try again</button></div>';
  else if (!data.rows.length) body = `<div class="hist-msg"><b>${esc(RA_EMPTY[span] || RA_EMPTY.today)}</b><span>Nothing in ${esc(R.name)} turned on, opened, moved or changed in this time.</span></div>`;
  else {
    const limit = ACTIVITY_PAGE * (1 + (s.more || 0)), rows = data.rows.slice(0, limit);
    let day = '', html = '';
    for (const r of rows) {
      const key = zDayKey(new Date(r.t));
      if (key !== day) { html += `${day ? '</ul>' : ''}<div class="sect-t ra-day">${esc(raDayTitle(r.t, now))}</div><ul class="ra-list">`; day = key; }
      const when = r.until ? `${timeText(new Date(r.t), use24)}–${timeText(new Date(r.until), use24)}` : timeText(new Date(r.t), use24);
      html += `<li class="ra-row"><span class="ra-ic">${icon(RA_ICONS[r.kind] || 'info')}</span><span class="ra-t num">${esc(when)}</span><span class="ra-w"><b>${esc(r.name)}</b> <span>${esc([r.word, r.by ? `by ${r.by}` : ''].filter(Boolean).join(' · '))}</span></span></li>`;
    }
    html += '</ul>';
    const left = data.rows.length - rows.length;
    body = `<div class="ra-body">${html}</div>${left > 0 ? `<button class="chip ghost more-off" data-act="ra-more">${icon('plus')}Show more (${left})</button>` : ''}`;
  }
  return `${head}<div class="hist-bar">${spans}</div><div class="hist-body">${body}</div>`;
}
